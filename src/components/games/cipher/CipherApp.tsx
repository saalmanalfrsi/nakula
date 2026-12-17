"use client";

import { AnimatePresence } from "motion/react";
import { useEffect, useState } from "react";
import { DealOverlay } from "@/components/game/DealOverlay";
import { GameShell } from "@/components/game/GameShell";
import { LobbyFrame } from "@/components/game/LobbyFrame";
import { PassScreen } from "@/components/game/PassScreen";
import { ScreenSwap } from "@/components/game/ScreenSwap";
import { ResultsActions } from "@/components/game/ResultsParts";
import { defaultRoster, RosterEditor } from "@/components/game/RosterEditor";
import { useGameSession, usePersistentState } from "@/components/game/useGameSession";
import { useLater } from "@/components/game/useLater";
import { useGate } from "@/components/transitions/Gate";
import { TourStage } from "@/components/tour/Tour";
import { PlateButton } from "@/components/ui/PlateButton";
import { defineCopy, getLang, useCopy } from "@/lib/i18n";
import { cryptoRng } from "@/lib/random";
import { playSound } from "@/lib/sound";
import { COMMON } from "@/lib/strings";
import { useCloseWhenHidden } from "@/lib/useCloseWhenHidden";
import { pickFresh } from "@/lib/games/fresh";
import { SIGILS_BY_LANG } from "@/lib/games/words";
import { finalizeNames, otherTeam, validateTeams, type RosterPlayer, type Team } from "@/lib/games/teams";
import {
  cipherReducer,
  createCipher,
  currentEncoder,
  DEFAULT_CIPHER_SETTINGS,
  sanitizeCipher,
  publicCipher,
  type CipherAction,
  type CipherSettings,
  type CipherState,
  type PublicCipher,
} from "@/lib/games/cipher/engine";
import {
  CipherResults,
  CipherSettingsFields,
  DecodeView,
  EncodeView,
  InterceptView,
  recordCipher,
  RevealView,
  Scoreboard,
  Sigils,
  type Guess,
} from "./parts";

interface CipherLobby {
  players: RosterPlayer[];
  settings: CipherSettings;
}

const COPY = defineCopy({
  en: {
    gather: (team: string) => `${team}, gather round`,
    teamOnly: (other: string) => `${other}, look away.`,
    seeWords: "See your words",
    yourWords: "Your four words",
    hideContinue: "Hide and continue",
    decodeTitle: (team: string) => `${team}, decode your clues`,
    decodeMsg: (other: string, name: string) => `${other}, look away. ${name} stays silent.`,
    openDecode: "Open your words",
    rematch: "New words, same teams",
    hint: "4 to 12",
    ready: (n: number) => `${n} players ready`,
    handoff: (round: number, team: string) => `Round ${round}, ${team} Encoder`,
    seeCode: "See the code",
    dealing: "Sealing the ciphers",
  },
  id: {
    gather: (team: string) => `${team}, kumpul`,
    teamOnly: (other: string) => `${other}, jangan lihat.`,
    seeWords: "Lihat kata kalian",
    yourWords: "Empat kata kalian",
    hideContinue: "Tutup dan lanjut",
    decodeTitle: (team: string) => `${team}, pecahkan petunjukmu`,
    decodeMsg: (other: string, name: string) => `${other}, jangan lihat. ${name} tetap diam.`,
    openDecode: "Buka kata kalian",
    rematch: "Kata baru, tim sama",
    hint: "4 sampai 12",
    ready: (n: number) => `${n} pemain siap`,
    handoff: (round: number, team: string) => `Ronde ${round}, Penyandi ${team}`,
    seeCode: "Lihat kodenya",
    dealing: "Menyegel sandi",
  },
});

const DEFAULT_LOBBY: CipherLobby = { players: defaultRoster(4), settings: DEFAULT_CIPHER_SETTINGS };

function safeLobby(v: CipherLobby): CipherLobby {
  const ok =
    v &&
    Array.isArray(v.players) &&
    v.players.length >= 4 &&
    v.players.length <= 12 &&
    v.players.every((p) => p && typeof p.id === "string" && typeof p.name === "string" && (p.team === "red" || p.team === "blue"));
  return ok ? { players: v.players, settings: { ...DEFAULT_CIPHER_SETTINGS, ...(v.settings ?? {}) } } : DEFAULT_LOBBY;
}

/* ------------------------------------------------------------------ */
/* Phases                                                              */
/* ------------------------------------------------------------------ */

function WordsPhase({ state, team, onSeen }: { state: CipherState; team: Team; onSeen: () => void }) {
  const t = useCopy(COPY);
  const c = useCopy(COMMON);
  const [open, setOpen] = useState(false);
  useCloseWhenHidden(open, () => setOpen(false));
  if (!open) {
    return (
      <>
        <PassScreen
          name={c.team[team]}
          team={team}
          title={t.gather(c.team[team])}
          message={t.teamOnly(c.team[otherTeam(team)])}
          openLabel={t.seeWords}
          onReveal={() => {
            playSound("reveal");
            setOpen(true);
          }}
        />
        <TourStage game="cipher" stage="words" />
      </>
    );
  }
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 py-8 text-center sm:px-5 sm:py-10">
      <h2 className="font-display text-4xl sm:text-5xl">{t.yourWords}</h2>
      <div data-tour="words" className="mt-8">
        <Sigils words={state.teams[team].words} team={team} large />
      </div>
      <div className="mx-auto mt-9 w-full max-w-sm">
        <PlateButton variant="primary" size="lg" className="w-full" onClick={onSeen}>
          {t.hideContinue}
        </PlateButton>
      </div>
      <TourStage game="cipher" stage="wordsOpen" />
    </div>
  );
}

function InterceptPhase({ state, onLock }: { state: PublicCipher; onLock: (guess: number[]) => void }) {
  const [guess, setGuess] = useState<Guess>([null, null, null]);
  return (
    <InterceptView state={state} value={guess} onChange={setGuess} onLock={onLock}>
      <TourStage game="cipher" stage="intercept" />
    </InterceptView>
  );
}

function DecodePhase({ state, onLock }: { state: CipherState; onLock: (guess: number[]) => void }) {
  const team = state.currentTeam;
  const encoder = currentEncoder(state);
  const t = useCopy(COPY);
  const c = useCopy(COMMON);
  const [open, setOpen] = useState(false);
  const [guess, setGuess] = useState<Guess>([null, null, null]);
  useCloseWhenHidden(open, () => setOpen(false));
  if (!open) {
    return (
      <PassScreen
        name={c.team[team]}
        team={team}
        title={t.decodeTitle(c.team[team])}
        message={t.decodeMsg(c.team[otherTeam(team)], encoder.name)}
        openLabel={t.openDecode}
        onReveal={() => {
          playSound("reveal");
          setOpen(true);
        }}
      />
    );
  }
  return (
    <DecodeView state={publicCipher(state)} words={state.teams[team].words} name={encoder.name} value={guess} onChange={setGuess} onLock={onLock}>
      <TourStage game="cipher" stage="decode" />
    </DecodeView>
  );
}

/* ------------------------------------------------------------------ */
/* App                                                                 */
/* ------------------------------------------------------------------ */

export function CipherApp() {
  const t = useCopy(COPY);
  const c = useCopy(COMMON);
  const gate = useGate();
  const later = useLater();
  const [stored, setLobby] = usePersistentState<CipherLobby>("cipher:lobby", DEFAULT_LOBBY);
  const lobby = safeLobby(stored);
  const { state, loaded, dispatch, start, clear } = useGameSession<CipherState, CipherAction>({
    key: "cipher:session",
    reducer: cipherReducer,
    secretFields: ["teams", "code", "interceptGuess"],
    sanitize: sanitizeCipher,
  });
  const [dealing, setDealing] = useState(false);

  const launch = (roster: RosterPlayer[], settings: CipherSettings) => {
    setDealing(true);
    playSound("whoosh");
    later(() => {
      const rng = cryptoRng();
      const lang = getLang();
      const players = finalizeNames(roster, COMMON[lang].player).map((p) => ({ id: p.id, name: p.name, team: p.team }));
      // Eight words this device has not dealt lately.
      const words = pickFresh(`cipher:${lang}`, SIGILS_BY_LANG[lang], 8, rng);
      start(createCipher({ players, settings, words, rng, now: Date.now() }));
      setDealing(false);
    }, 1300);
  };

  useEffect(() => {
    if (state) recordCipher(state);
  }, [state]);

  const phase = state?.phase.kind;
  useEffect(() => {
    if (phase !== "encode") return;
    const onHide = () => document.visibilityState === "hidden" && dispatch({ type: "closeEncode" });
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [phase, dispatch]);

  let screen: React.ReactNode;
  let key: string;
  let tint: "neutral" | "red" | "blue" = "neutral";

  if (!loaded) {
    key = "loading";
    screen = <div className="flex-1" />;
  } else if (!state) {
    key = "lobby";
    const lobbyProblem = validateTeams(lobby.players);
    screen = (
      <LobbyFrame
        gameId="cipher"
        playersHint={t.hint}
        error={lobbyProblem ? c.needPlayers(c.team[lobbyProblem.team], lobbyProblem.min) : null}
        ready={t.ready(lobby.players.length)}
        onStart={() => launch(lobby.players, lobby.settings)}
        players={<RosterEditor players={lobby.players} onChange={(p) => setLobby({ ...lobby, players: p })} min={4} max={12} />}
        settings={<CipherSettingsFields settings={lobby.settings} onChange={(settings) => setLobby({ ...lobby, settings })} />}
      />
    );
  } else {
    tint = state.phase.kind === "over" ? (state.phase.winner === "draw" ? "neutral" : state.phase.winner) : state.currentTeam;
    switch (state.phase.kind) {
      case "words":
        key = `words-${state.phase.team}`;
        tint = state.phase.team;
        screen = <WordsPhase state={state} team={state.phase.team} onSeen={() => dispatch({ type: "wordsSeen" })} />;
        break;
      case "handoff": {
        const enc = currentEncoder(state);
        key = `handoff-${state.round}-${state.currentTeam}`;
        screen = (
          <>
            <PassScreen
              name={enc.name}
              team={state.currentTeam}
              note={t.handoff(state.round, c.teamShort[state.currentTeam])}
              openLabel={t.seeCode}
              onReveal={() => dispatch({ type: "openEncode", rng: cryptoRng() })}
              footer={<Scoreboard state={publicCipher(state)} />}
            />
            <TourStage game="cipher" stage="handoff" />
          </>
        );
        break;
      }
      case "encode":
        key = `encode-${state.round}-${state.currentTeam}`;
        screen = (
          <EncodeView
            state={publicCipher(state)}
            words={state.teams[state.currentTeam].words}
            code={state.code ?? []}
            name={currentEncoder(state).name}
            spoken
            onSubmit={() => dispatch({ type: "sayClues" })}
          >
            <TourStage game="cipher" stage="encode" />
          </EncodeView>
        );
        break;
      case "intercept":
        key = `intercept-${state.round}-${state.currentTeam}`;
        tint = otherTeam(state.currentTeam);
        screen = <InterceptPhase state={publicCipher(state)} onLock={(guess) => dispatch({ type: "intercept", guess })} />;
        break;
      case "decode":
        key = `decode-${state.round}-${state.currentTeam}`;
        screen = <DecodePhase state={state} onLock={(guess) => dispatch({ type: "decode", guess })} />;
        break;
      case "reveal": {
        const record = state.phase.record;
        key = `reveal-${state.round}-${state.currentTeam}`;
        screen = (
          <RevealView state={publicCipher(state)} record={record}>
            <PlateButton
              variant="primary"
              size="lg"
              className="w-full"
              sound="turn"
              onClick={() => {
                const next = cipherReducer(state, { type: "continue", now: Date.now() });
                if (next.phase.kind === "over") playSound(next.phase.winner === "draw" ? "score" : "victory");
                dispatch({ type: "continue", now: Date.now() });
              }}
            >
              {c.continue}
            </PlateButton>
            <TourStage game="cipher" stage="reveal" />
          </RevealView>
        );
        break;
      }
      default:
        key = `over-${state.id}`;
        screen = (
          <CipherResults state={state}>
            <ResultsActions
              rematchLabel={t.rematch}
              onRematch={() => launch(lobby.players, state.settings)}
              onLobby={clear}
              onDashboard={() => {
                clear();
                gate("/play");
              }}
            />
          </CipherResults>
        );
    }
  }

  return (
    <GameShell game="cipher" tint={tint} inProgress={!!state && phase !== "over"} onQuit={clear}>
      <ScreenSwap name={key}>{screen}</ScreenSwap>
      <AnimatePresence>{dealing && <DealOverlay label={t.dealing} />}</AnimatePresence>
    </GameShell>
  );
}
