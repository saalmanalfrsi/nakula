"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { DealOverlay } from "@/components/game/DealOverlay";
import { GameShell } from "@/components/game/GameShell";
import { LobbyFrame } from "@/components/game/LobbyFrame";
import { PassScreen } from "@/components/game/PassScreen";
import { ScreenSwap } from "@/components/game/ScreenSwap";
import { ResultsActions } from "@/components/game/ResultsParts";
import { NameList } from "@/components/game/RosterEditor";
import { useGameSession, usePersistentState } from "@/components/game/useGameSession";
import { useLater } from "@/components/game/useLater";
import { useGate } from "@/components/transitions/Gate";
import { TourStage } from "@/components/tour/Tour";
import { PlateButton } from "@/components/ui/PlateButton";
import { getLang, useCopy, type Lang } from "@/lib/i18n";
import { cryptoRng, pick, type Rng } from "@/lib/random";
import { playSound } from "@/lib/sound";
import { COMMON } from "@/lib/strings";
import { useCloseWhenHidden } from "@/lib/useCloseWhenHidden";
import { pickFresh } from "@/lib/games/fresh";
import { finalizeNames } from "@/lib/games/teams";
import {
  aliveOrder,
  createImpostor,
  DEFAULT_IMP_SETTINGS,
  impReducer,
  maxImpostors,
  nameOf,
  sanitizeImpostor,
  secretFor,
  publicImp,
  type ImpAction,
  type ImpSettings,
  type ImpState,
  type PublicImp,
  type ImpostorDeal,
} from "@/lib/games/impostor/engine";
import { CATEGORIES, CATEGORY_LABELS, PAIRS_BY_LANG, type ImpostorCategory } from "@/lib/games/impostor/words";
import { IMP_COPY, ImpResults, ImpSettingsFields, longest, Mask, maskOf, recordImpostor, SecretScroll, SuspectGrid, TallyView } from "./parts";

interface ImpLobby {
  names: { id: string; name: string }[];
  settings: ImpSettings;
}

/** Pick a category and a pair this device has not dealt lately. */
function dealFor(lang: Lang, setting: ImpSettings["category"], rng: Rng): ImpostorDeal {
  const category: ImpostorCategory = setting === "random" ? pick(CATEGORIES, rng) : setting;
  const [pair] = pickFresh(`imp:${lang}:${category}`, PAIRS_BY_LANG[lang][category], 1, rng, (p) => p.join("|"));
  return { category, categoryLabel: CATEGORY_LABELS[lang][category], pair };
}

const DEFAULT_LOBBY: ImpLobby = {
  names: Array.from({ length: 4 }, (_, i) => ({ id: `n${i + 1}`, name: "" })),
  settings: DEFAULT_IMP_SETTINGS,
};

function safeLobby(v: ImpLobby): ImpLobby {
  const ok =
    v && Array.isArray(v.names) && v.names.length >= 3 && v.names.length <= 12 && v.names.every((p) => p && typeof p.id === "string" && typeof p.name === "string");
  return ok ? { names: v.names, settings: { ...DEFAULT_IMP_SETTINGS, ...(v.settings ?? {}) } } : DEFAULT_LOBBY;
}

const SCREEN = "mx-auto flex w-full flex-1 flex-col justify-center px-5 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-6";

function RevealPhase({ state, index, onNext }: { state: ImpState; index: number; onNext: () => void }) {
  const t = useCopy(IMP_COPY);
  const [open, setOpen] = useState(false);
  useCloseWhenHidden(open, () => setOpen(false));
  const player = state.players[index];
  const next = state.players[index + 1]?.name ?? null;
  if (open) {
    return (
      <SecretScroll card={secretFor(state, player.id)} category={state.categoryLabel}>
        <PlateButton variant="primary" size="lg" className="w-full" onClick={onNext}>
          {next ? t.hidePass(next) : t.hideStart}
        </PlateButton>
      </SecretScroll>
    );
  }
  return (
    <>
      <PassScreen name={player.name} note={t.progress(index + 1, state.players.length)} openLabel={t.openSecret} onReveal={() => setOpen(true)} />
      <TourStage game="impostor" stage="reveal" />
    </>
  );
}

/** Everyone speaks in turn. The masks below show whose turn has been and whose is next. */
function SpeakPhase({ state, index, onNext }: { state: PublicImp; index: number; onNext: () => void }) {
  const speakers = aliveOrder(state);
  const speaker = speakers[index];
  const name = nameOf(state, speaker);
  const t = useCopy(IMP_COPY);
  const c = useCopy(COMMON);
  return (
    <div className={`${SCREEN} max-w-xl text-center`}>
      <div data-tour="speaker">
        <motion.div initial={{ y: -120, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 130, damping: 14 }}>
          <Mask id={maskOf(state, speaker)} className="mx-auto h-44 w-44 sm:h-56 sm:w-56 short:h-24 short:w-24" />
        </motion.div>
        <h2 className="[container-type:inline-size]">
          <span className="big-name" style={{ "--len": longest(name) } as React.CSSProperties}>
            {name}
          </span>
        </h2>
        <p className="mt-2 text-lg text-haze">{t.sayOne}</p>
        {state.round > 1 && <p className="mt-1 font-bold text-gold">{c.round(state.round)}</p>}
      </div>
      <div aria-hidden className="mt-8 flex flex-wrap justify-center gap-2 short:mt-3">
        {speakers.map((id, i) => (
          <motion.span key={id} initial={false} animate={{ opacity: i <= index ? 1 : 0.32, y: i === index ? -8 : 0 }} transition={{ type: "spring", stiffness: 260, damping: 18 }}>
            <Mask id={maskOf(state, id)} className="h-11 w-11" />
          </motion.span>
        ))}
      </div>
      <div className="mx-auto mt-7 w-full max-w-sm short:mt-3">
        <PlateButton variant="primary" size="lg" className="w-full" onClick={onNext}>
          {index + 1 < speakers.length ? t.next(nameOf(state, speakers[index + 1])) : t.allSpoke}
        </PlateButton>
      </div>
      <TourStage game="impostor" stage="clues" />
    </div>
  );
}

function DiscussPhase({ state, onMore, onVote }: { state: PublicImp; onMore: () => void; onVote: () => void }) {
  const t = useCopy(IMP_COPY);
  return (
    <div className={`${SCREEN} max-w-2xl`}>
      <h2 className="text-balance text-center font-display text-4xl leading-tight sm:text-6xl short:text-4xl">{t.whoNot}</h2>
      <div data-tour="log" className="mt-8 flex flex-wrap justify-center gap-x-4 gap-y-5">
        {aliveOrder(state).map((id, i) => (
          <motion.div
            key={id}
            className="w-24 text-center sm:w-28"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 160, damping: 15, delay: i * 0.06 }}
          >
            <Mask id={maskOf(state, id)} className="mx-auto h-20 w-20 sm:h-24 sm:w-24" />
            <p className="mt-1 truncate font-bold">{nameOf(state, id)}</p>
          </motion.div>
        ))}
      </div>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <PlateButton variant="secondary" size="lg" className="flex-1" onClick={onMore}>
          {t.another}
        </PlateButton>
        <PlateButton data-tour="vote" variant="primary" size="lg" className="flex-1" sound="reveal" onClick={onVote}>
          {t.startVote}
        </PlateButton>
      </div>
      <TourStage game="impostor" stage="discuss" />
    </div>
  );
}

function SecretVote({ state, index, onVote }: { state: PublicImp; index: number; onVote: (voterId: string, targetId: string) => void }) {
  const voters = aliveOrder(state);
  const voter = voters[index];
  const t = useCopy(IMP_COPY);
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState<string | null>(null);
  useCloseWhenHidden(open, () => setOpen(false));
  if (!open) {
    return <PassScreen name={nameOf(state, voter)} note={t.ballotN(index + 1, voters.length)} openLabel={t.openBallot} onReveal={() => setOpen(true)} />;
  }
  return (
    <div className={`${SCREEN} max-w-2xl`}>
      <h2 className="text-balance text-center font-display text-3xl leading-tight sm:text-5xl short:text-3xl">{t.whoImp(nameOf(state, voter))}</h2>
      <div className="mt-7">
        <SuspectGrid state={state} exclude={voter} selected={choice} onSelect={setChoice} />
      </div>
      <PlateButton variant="primary" size="lg" className="mt-6 w-full" disabled={!choice} sound="score" onClick={() => choice && onVote(voter, choice)}>
        {t.cast}
      </PlateButton>
    </div>
  );
}

function OpenVote({ state, onPick }: { state: PublicImp; onPick: (id: string | null) => void }) {
  const t = useCopy(IMP_COPY);
  const [choice, setChoice] = useState<string | null>(null);
  return (
    <div className={`${SCREEN} max-w-2xl`}>
      <div className="text-center">
        <h2 className="text-balance font-display text-4xl leading-tight sm:text-6xl">{t.pointThree}</h2>
        <p className="mx-auto mt-2 max-w-md text-haze">{t.pointNote}</p>
      </div>
      <div className="mt-7">
        <SuspectGrid state={state} selected={choice} onSelect={setChoice} />
      </div>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <PlateButton variant="ghost" size="lg" className="flex-1" onClick={() => onPick(null)}>
          {t.tie}
        </PlateButton>
        <PlateButton variant="primary" size="lg" className="flex-1" disabled={!choice} onClick={() => choice && onPick(choice)}>
          {t.revealPlayer}
        </PlateButton>
      </div>
    </div>
  );
}

/** The caught Impostor says the word out loud, then the table checks it. */
function LastGuess({ state, impostorId, word, onJudge }: { state: PublicImp; impostorId: string; word: () => string; onJudge: (correct: boolean) => void }) {
  const t = useCopy(IMP_COPY);
  const [shown, setShown] = useState<string | null>(null);
  return (
    <div className={`${SCREEN} max-w-xl text-center`}>
      <motion.div initial={{ y: -140 }} animate={{ y: 0 }} transition={{ type: "spring", stiffness: 120, damping: 13 }}>
        <Mask id="nk-oni" className="mx-auto h-36 w-36 sm:h-44 sm:w-44 short:h-20 short:w-20" />
      </motion.div>
      {shown == null ? (
        <>
          <h2 className="mt-3 text-balance font-display text-3xl leading-tight sm:text-5xl">{t.nameWord(nameOf(state, impostorId))}</h2>
          <p className="mx-auto mt-3 max-w-md text-haze">{t.lastNote(state.categoryLabel)}</p>
          <div className="mx-auto mt-8 w-full max-w-sm">
            <PlateButton variant="primary" size="lg" className="w-full" sound="reveal" onClick={() => setShown(word())}>
              {t.showWord}
            </PlateButton>
          </div>
        </>
      ) : (
        <>
          <p className="mt-4 text-lg text-haze">{t.wordWas}</p>
          <motion.p
            className="big-name"
            style={{ "--len": longest(shown) } as React.CSSProperties}
            initial={{ opacity: 0, scale: 0.8, y: 30 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 180, damping: 13 }}
          >
            {shown}
          </motion.p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <PlateButton variant="danger" size="lg" className="flex-1" sound={false} onClick={() => onJudge(true)}>
              {t.guessedIt}
            </PlateButton>
            <PlateButton variant="secondary" size="lg" className="flex-1" sound={false} onClick={() => onJudge(false)}>
              {t.missedIt}
            </PlateButton>
          </div>
        </>
      )}
    </div>
  );
}

/** The Impostor on one shared phone. Clues are spoken, so the phone only keeps the order. */
export function ImpostorApp() {
  const t = useCopy(IMP_COPY);
  const c = useCopy(COMMON);
  const gate = useGate();
  const later = useLater();
  const [stored, setLobby] = usePersistentState<ImpLobby>("imp:lobby", DEFAULT_LOBBY);
  const lobby = safeLobby(stored);
  const { state, loaded, dispatch, start, clear } = useGameSession<ImpState, ImpAction>({
    key: "imp:session",
    reducer: impReducer,
    secretFields: ["impostorIds", "civilianWord", "impostorWord", "votes"],
    sanitize: sanitizeImpostor,
  });
  const [dealing, setDealing] = useState(false);

  const launch = (names: { id: string; name: string }[], settings: ImpSettings) => {
    setDealing(true);
    playSound("whoosh");
    later(() => {
      const rng = cryptoRng();
      const lang = getLang();
      const deal = dealFor(lang, settings.category, rng);
      start(createImpostor({ players: finalizeNames(names, COMMON[lang].player), settings, deal, rng, now: Date.now() }));
      setDealing(false);
    }, 1300);
  };

  useEffect(() => {
    if (state) recordImpostor(state);
  }, [state]);

  let screen: React.ReactNode;
  let key: string;
  if (!loaded) {
    key = "loading";
    screen = <div className="flex-1" />;
  } else if (!state) {
    key = "lobby";
    const impostors = Math.min(lobby.settings.impostors, maxImpostors(lobby.names.length)) as 1 | 2;
    screen = (
      <LobbyFrame
        gameId="impostor"
        playersHint={t.hint}
        error={null}
        ready={t.ready(lobby.names.length)}
        onStart={() => launch(lobby.names, { ...lobby.settings, impostors })}
        players={<NameList names={lobby.names} onChange={(names) => setLobby({ ...lobby, names })} min={3} max={12} />}
        settings={<ImpSettingsFields settings={lobby.settings} players={lobby.names.length} onChange={(settings) => setLobby({ ...lobby, settings })} />}
      />
    );
  } else {
    const p = state.phase;
    switch (p.kind) {
      case "reveal":
        key = `reveal-${p.index}`;
        screen = <RevealPhase state={state} index={p.index} onNext={() => dispatch({ type: "revealNext" })} />;
        break;
      case "clues":
        key = `clues-${state.round}-${p.index}`;
        screen = <SpeakPhase state={publicImp(state)} index={p.index} onNext={() => dispatch({ type: "submitClue", text: "" })} />;
        break;
      case "discuss":
        key = `discuss-${state.round}`;
        screen = <DiscussPhase state={publicImp(state)} onMore={() => dispatch({ type: "moreClues" })} onVote={() => dispatch({ type: "startVote" })} />;
        break;
      case "vote":
        key = `vote-${state.round}-${p.index}`;
        screen = <SecretVote state={publicImp(state)} index={p.index} onVote={(voterId, targetId) => dispatch({ type: "castVote", voterId, targetId })} />;
        break;
      case "openVote":
        key = `open-${state.round}`;
        screen = <OpenVote state={publicImp(state)} onPick={(targetId) => dispatch({ type: "openVote", targetId })} />;
        break;
      case "tally":
        key = `tally-${state.round}`;
        screen = (
          <TallyView state={publicImp(state)} tally={p.tally}>
            <PlateButton
              variant="primary"
              size="lg"
              className="w-full"
              onClick={() => {
                const next = impReducer(state, { type: "resolveTally", now: Date.now() });
                if (next.phase.kind === "over") playSound(next.phase.winner === "civilians" ? "victory" : "defeat");
                dispatch({ type: "resolveTally", now: Date.now() });
              }}
            >
              {c.continue}
            </PlateButton>
          </TallyView>
        );
        break;
      case "lastGuess":
        key = "lastGuess";
        screen = (
          <LastGuess
            state={publicImp(state)}
            impostorId={p.impostorId}
            word={() => state.civilianWord}
            onJudge={(correct) => {
              playSound(correct ? "defeat" : "victory");
              dispatch({ type: "lastGuess", correct, now: Date.now() });
            }}
          />
        );
        break;
      default:
        key = `over-${state.id}`;
        screen = (
          <ImpResults state={state}>
            <ResultsActions
              rematchLabel={t.rematch}
              onRematch={() => launch(lobby.names, state.settings)}
              onLobby={clear}
              onDashboard={() => {
                clear();
                gate("/play");
              }}
            />
          </ImpResults>
        );
    }
  }

  return (
    <GameShell game="impostor" inProgress={!!state && state.phase.kind !== "over"} onQuit={clear}>
      <ScreenSwap name={key}>{screen}</ScreenSwap>
      <AnimatePresence>{dealing && <DealOverlay label={t.dealing} />}</AnimatePresence>
    </GameShell>
  );
}
