"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { DealOverlay } from "@/components/game/DealOverlay";
import { GameShell } from "@/components/game/GameShell";
import { HangingScroll } from "@/components/game/HangingScroll";
import { LobbyFrame } from "@/components/game/LobbyFrame";
import { PassScreen } from "@/components/game/PassScreen";
import { ResultsActions, ResultsHero, ResultsSection, Stats, useDuration } from "@/components/game/ResultsParts";
import { NameList } from "@/components/game/RosterEditor";
import { useGameSession, usePersistentState } from "@/components/game/useGameSession";
import { useLater } from "@/components/game/useLater";
import { useGate } from "@/components/transitions/Gate";
import { TourStage } from "@/components/tour/Tour";
import { Field, Segmented, Toggle } from "@/components/ui/controls";
import { PlateButton } from "@/components/ui/PlateButton";
import { defineCopy, getLang, useCopy, useLang, type Lang } from "@/lib/i18n";
import { cryptoRng, pick, type Rng } from "@/lib/random";
import { impReasonText } from "@/lib/records";
import { playSound } from "@/lib/sound";
import { haptic } from "@/lib/settings";
import { recordGame } from "@/lib/stats";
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
  type SecretCard,
  type ImpostorDeal,
  type Tally,
} from "@/lib/games/impostor/engine";
import { CATEGORIES, CATEGORY_LABELS, PAIRS_BY_LANG, type ImpostorCategory } from "@/lib/games/impostor/words";

interface ImpLobby {
  names: { id: string; name: string }[];
  settings: ImpSettings;
}

const COPY = defineCopy({
  en: {
    youAre: "You are",
    yourWord: "Your secret word",
    impostor: "The Impostor",
    category: (c: string) => `Category: ${c}`,
    impNote: "No word for you. Blend in and work out theirs.",
    civNote: "Describe it with one subtle word.",
    hidePass: (name: string) => `Hide and pass to ${name}`,
    hideStart: "Hide and start",
    progress: (n: number, total: number) => `Player ${n} of ${total}`,
    holdSecret: "Hold to see your secret",
    sayOne: "Say one word out loud",
    note: "Note it down, optional",
    next: (name: string) => `Next: ${name}`,
    allSpoke: "Everyone has spoken",
    whoNot: "Who does not belong?",
    another: "Another round",
    startVote: "Start the vote",
    ballotN: (n: number, total: number) => `Ballot ${n} of ${total}`,
    holdVote: "Hold to vote",
    whoImp: (name: string) => `${name}, who is the Impostor?`,
    cast: "Cast my vote",
    pointThree: "Point on three",
    pointNote: "Tap the player most people point at.",
    tie: "It was a tie",
    revealPlayer: "Reveal this player",
    revealedAs: "is",
    anImpostor: "an Impostor",
    aCivilian: "a Civilian",
    tied: "A tied vote",
    tiedNote: "No one leaves this round.",
    nameWord: (name: string) => `${name}, name the secret word`,
    lastNote: (c: string) => `Guess it right to steal the win. Category: ${c}.`,
    yourGuess: "Your guess",
    lockGuess: "Lock the guess",
    civWin: "Civilians win",
    impsWin: "Impostors win",
    impWin: "The Impostor wins",
    civWord: "Civilian word",
    impostors: "Impostors",
    impostorOne: "Impostor",
    theirWord: (w: string) => `Their word was ${w}`,
    noWord: "Played without a word",
    eliminations: "Eliminations",
    civilian: "Civilian",
    everyClue: "Every clue",
    rematch: "New secrets, same table",
    hint: "3 to 12",
    ready: (n: number) => `${n} players ready`,
    mode: "Impostor mode",
    twin: "Twin word",
    blind: "Blind",
    count: "Impostors",
    twoNeed: "Two need 6 players",
    one: "One",
    two: "Two",
    categoryLabel: "Category",
    random: "Random",
    voting: "Voting",
    secret: "Secret ballot",
    open: "Open table",
    lastGuess: "Last chance guess",
    dealing: "Choosing the impostor",
  },
  id: {
    youAre: "Kamu adalah",
    yourWord: "Kata rahasiamu",
    impostor: "Sang Impostor",
    category: (c: string) => `Kategori: ${c}`,
    impNote: "Kamu tidak punya kata. Berbaurlah dan tebak kata mereka.",
    civNote: "Jelaskan dengan satu kata yang halus.",
    hidePass: (name: string) => `Tutup dan oper ke ${name}`,
    hideStart: "Tutup dan mulai",
    progress: (n: number, total: number) => `Pemain ${n} dari ${total}`,
    holdSecret: "Tahan untuk melihat rahasiamu",
    sayOne: "Ucapkan satu kata",
    note: "Catat katanya, boleh kosong",
    next: (name: string) => `Berikutnya: ${name}`,
    allSpoke: "Semua sudah bicara",
    whoNot: "Siapa yang beda sendiri?",
    another: "Satu ronde lagi",
    startVote: "Mulai voting",
    ballotN: (n: number, total: number) => `Suara ${n} dari ${total}`,
    holdVote: "Tahan untuk memilih",
    whoImp: (name: string) => `${name}, siapa Impostornya?`,
    cast: "Kirim pilihanku",
    pointThree: "Tunjuk di hitungan tiga",
    pointNote: "Ketuk pemain yang paling banyak ditunjuk.",
    tie: "Hasilnya seri",
    revealPlayer: "Buka pemain ini",
    revealedAs: "adalah",
    anImpostor: "Impostor",
    aCivilian: "Warga",
    tied: "Suara seri",
    tiedNote: "Tidak ada yang keluar ronde ini.",
    nameWord: (name: string) => `${name}, sebutkan kata rahasianya`,
    lastNote: (c: string) => `Tebak dengan benar untuk mencuri kemenangan. Kategori: ${c}.`,
    yourGuess: "Tebakanmu",
    lockGuess: "Kunci tebakan",
    civWin: "Warga menang",
    impsWin: "Para Impostor menang",
    impWin: "Impostor menang",
    civWord: "Kata warga",
    impostors: "Para Impostor",
    impostorOne: "Impostor",
    theirWord: (w: string) => `Katanya: ${w}`,
    noWord: "Main tanpa kata",
    eliminations: "Tereliminasi",
    civilian: "Warga",
    everyClue: "Semua petunjuk",
    rematch: "Rahasia baru, pemain sama",
    hint: "3 sampai 12",
    ready: (n: number) => `${n} pemain siap`,
    mode: "Mode Impostor",
    twin: "Kata kembar",
    blind: "Buta",
    count: "Jumlah Impostor",
    twoNeed: "Dua butuh 6 pemain",
    one: "Satu",
    two: "Dua",
    categoryLabel: "Kategori",
    random: "Acak",
    voting: "Voting",
    secret: "Rahasia",
    open: "Terbuka",
    lastGuess: "Tebakan terakhir",
    dealing: "Memilih impostor",
  },
});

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

const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]/g, "");

/** Everyone at the table wears a mask. The oni is kept for the reveal. */
const MASKS = ["nk-kitsune", "nk-okame", "nk-hyottoko", "nk-mask", "nk-okina"];
const maskOf = (state: PublicImp, id: string) => MASKS[Math.max(0, state.players.findIndex((p) => p.id === id)) % MASKS.length];

function Mask({ id, className = "h-20 w-20" }: { id: string; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <use href={`#${id}`} />
    </svg>
  );
}

const longest = (text: string) => Math.max(...text.split(" ").map((w) => w.length), 4);

function SecretView({ card, category, onHide, nextName }: { card: SecretCard; category: string; onHide: () => void; nextName: string | null }) {
  const t = useCopy(COPY);
  const word = card.isImpostor ? t.impostor : (card.word ?? "");
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-5 pb-[calc(env(safe-area-inset-bottom)+20px)] pt-3 text-center">
      <HangingScroll dark={card.isImpostor}>
        {card.isImpostor && <Mask id="nk-oni" className="mx-auto h-28 w-28 sm:h-36 sm:w-36" />}
        <p className="text-sm font-bold opacity-75">{card.isImpostor ? t.youAre : t.yourWord}</p>
        <p className="kake-word" style={{ "--len": longest(word) } as React.CSSProperties}>
          {word}
        </p>
        <p className="mt-3 text-sm opacity-75">{t.category(category)}</p>
      </HangingScroll>
      <p className="mx-auto mt-5 max-w-xs text-balance text-haze">{card.isImpostor ? t.impNote : t.civNote}</p>
      <div className="mt-6 w-full max-w-sm">
        <PlateButton variant="primary" size="lg" className="w-full" onClick={onHide}>
          {nextName ? t.hidePass(nextName) : t.hideStart}
        </PlateButton>
      </div>
    </div>
  );
}

function RevealPhase({ state, index, onNext }: { state: ImpState; index: number; onNext: () => void }) {
  const t = useCopy(COPY);
  const [open, setOpen] = useState(false);
  useCloseWhenHidden(open, () => setOpen(false));
  const player = state.players[index];
  const next = state.players[index + 1]?.name ?? null;
  if (open) return <SecretView card={secretFor(state, player.id)} category={state.categoryLabel} nextName={next} onHide={onNext} />;
  return (
    <>
      <PassScreen
        name={player.name}
        note={t.progress(index + 1, state.players.length)}
        holdLabel={t.holdSecret}
        onReveal={() => {
          playSound("reveal");
          setOpen(true);
        }}
      />
      <TourStage game="impostor" stage="reveal" />
    </>
  );
}

/** Everything said so far, one line per player, so odd words stand out. */
function ClueSheet({ state }: { state: PublicImp }) {
  const said = state.players
    .map((p) => ({ id: p.id, name: p.name, words: state.clues.filter((clue) => clue.playerId === p.id && clue.text).map((clue) => clue.text) }))
    .filter((p) => p.words.length);
  if (!said.length) return null;
  const out = new Set(state.eliminated.map((e) => e.id));
  return (
    <dl className="sheet divide-y divide-sumi/15 !py-1.5">
      {said.map((p) => (
        <motion.div key={p.id} className="flex items-center gap-3 py-2" initial={{ opacity: 0, y: -8 }} animate={{ opacity: out.has(p.id) ? 0.5 : 1, y: 0 }}>
          <Mask id={maskOf(state, p.id)} className="h-9 w-9 shrink-0" />
          <dt className="w-[5.5rem] shrink-0 truncate text-sm sm:w-36 sm:text-base">{p.name}</dt>
          <dd className="min-w-0 flex-1 break-words text-right font-display text-lg leading-tight sm:text-xl">{p.words.join(", ")}</dd>
        </motion.div>
      ))}
    </dl>
  );
}

function CluePhase({ state, index, onSubmit }: { state: PublicImp; index: number; onSubmit: (text: string) => void }) {
  const speakers = aliveOrder(state);
  const speaker = speakers[index];
  const name = nameOf(state, speaker);
  const t = useCopy(COPY);
  const c = useCopy(COMMON);
  const [text, setText] = useState("");
  return (
    <div className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-5 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-4">
      <div data-tour="speaker" className="text-center">
        <motion.div initial={{ y: -120, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 130, damping: 14 }}>
          <Mask id={maskOf(state, speaker)} className="mx-auto h-36 w-36 sm:h-48 sm:w-48 short:h-24 short:w-24" />
        </motion.div>
        <h2 className="[container-type:inline-size]">
          <span className="big-name" style={{ "--len": longest(name) } as React.CSSProperties}>
            {name}
          </span>
        </h2>
        <p className="mt-2 text-lg text-haze">{t.sayOne}</p>
        {state.round > 1 && <p className="mt-1 font-bold text-gold">{c.round(state.round)}</p>}
      </div>
      <form
        data-tour="note"
        className="mt-6 flex flex-col gap-3 sm:flex-row"
        onSubmit={(e) => {
          e.preventDefault();
          playSound("select");
          onSubmit(text);
          setText("");
        }}
      >
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={24}
          placeholder={t.note}
          aria-label={t.note}
          autoComplete="off"
          enterKeyHint="next"
          className="field !h-14 shrink-0 sm:flex-1"
        />
        <PlateButton type="submit" variant="primary" size="lg" sound={false}>
          {index + 1 < speakers.length ? t.next(nameOf(state, speakers[index + 1])) : t.allSpoke}
        </PlateButton>
      </form>
      <div className="mt-7">
        <ClueSheet state={state} />
      </div>
      <TourStage game="impostor" stage="clues" />
    </div>
  );
}

function DiscussPhase({ state, onMore, onVote }: { state: PublicImp; onMore: () => void; onVote: () => void }) {
  const t = useCopy(COPY);
  const alive = aliveOrder(state);
  const spoken = state.clues.some((clue) => clue.text);
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-5 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-6">
      <h2 className="text-balance text-center font-display text-4xl leading-tight sm:text-6xl short:text-4xl">{t.whoNot}</h2>
      <div data-tour="log" className="mt-7">
        {spoken ? (
          <ClueSheet state={state} />
        ) : (
          <div className="flex flex-wrap justify-center gap-x-4 gap-y-5">
            {alive.map((id, i) => (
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
        )}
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

function SuspectGrid({ state, exclude, selected, onSelect }: { state: PublicImp; exclude?: string; selected: string | null; onSelect: (id: string) => void }) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
      {aliveOrder(state)
        .filter((id) => id !== exclude)
        .map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              playSound("select");
              haptic(8);
              onSelect(id);
            }}
            aria-pressed={selected === id}
            className="suspect"
          >
            <Mask id={maskOf(state, id)} className="suspect-mask" />
            <span className="block w-full truncate">{nameOf(state, id)}</span>
          </button>
        ))}
    </div>
  );
}

function SecretVote({ state, index, onVote }: { state: PublicImp; index: number; onVote: (voterId: string, targetId: string) => void }) {
  const voters = aliveOrder(state);
  const voter = voters[index];
  const t = useCopy(COPY);
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState<string | null>(null);
  useCloseWhenHidden(open, () => setOpen(false));
  if (!open) {
    return (
      <PassScreen
        name={nameOf(state, voter)}
        note={t.ballotN(index + 1, voters.length)}
        holdLabel={t.holdVote}
        onReveal={() => setOpen(true)}
      />
    );
  }
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-5 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-6">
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
  const t = useCopy(COPY);
  const [choice, setChoice] = useState<string | null>(null);
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-5 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-6">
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

function TallyView({ state, tally, onContinue }: { state: PublicImp; tally: Tally; onContinue: () => void }) {
  const later = useLater();
  const t = useCopy(COPY);
  const c = useCopy(COMMON);
  const [unmasked, setUnmasked] = useState(false);
  const entries = Object.entries(tally.counts).sort((a, b) => b[1] - a[1]);
  const max = Math.max(1, ...entries.map((e) => e[1]));
  const out = tally.eliminatedId;

  useEffect(() => {
    if (!tally.eliminatedId) {
      playSound("neutral");
      return;
    }
    playSound("whoosh");
    later(() => {
      setUnmasked(true);
      playSound(tally.wasImpostor ? "correct" : "wrong");
      haptic(tally.wasImpostor ? 30 : [20, 40, 20]);
    }, 2000);
  }, [tally, later]);

  return (
    <div className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-5 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-4 text-center">
      {out ? (
        <div>
          <div className="relative mx-auto h-52 w-52 sm:h-64 sm:w-64 short:h-32 short:w-32">
            {unmasked && (
              <motion.div className="absolute inset-0" initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 220, damping: 13 }}>
                <Mask id={tally.wasImpostor ? "nk-oni" : "nk-okame"} className="h-full w-full" />
              </motion.div>
            )}
            {/* The player's own mask lifts off. */}
            <motion.div
              className="absolute inset-0"
              initial={{ y: -200, opacity: 0 }}
              animate={unmasked ? { y: -170, opacity: 0 } : { y: [-200, 0, 0, -6, 0], opacity: 1 }}
              transition={unmasked ? { duration: 0.55, ease: [0.5, 0, 0.8, 0.4] } : { duration: 1.9, times: [0, 0.3, 0.75, 0.88, 1] }}
            >
              <Mask id={maskOf(state, out)} className="h-full w-full" />
            </motion.div>
          </div>
          <p className="mt-4 text-lg text-haze">
            <span className="font-bold text-washi">{nameOf(state, out)}</span> {t.revealedAs}
          </p>
          <motion.p
            key={String(unmasked)}
            className={`mt-1 min-h-[1.2em] font-display text-5xl leading-tight sm:text-6xl ${tally.wasImpostor ? "text-ember" : "text-gold"}`}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 180, damping: 14 }}
            aria-live="polite"
          >
            {unmasked && (tally.wasImpostor ? t.anImpostor : t.aCivilian)}
          </motion.p>
        </div>
      ) : (
        <div>
          <h2 className="font-display text-5xl leading-tight sm:text-6xl">{t.tied}</h2>
          <p className="mx-auto mt-2 max-w-sm text-lg text-haze">{t.tiedNote}</p>
        </div>
      )}

      {entries.length > 1 && (
        <div className="mx-auto mt-7 w-full max-w-md space-y-1.5 text-left">
          {entries.map(([id, n], i) => (
            <div key={id} className="flex items-center gap-3">
              <span className="w-24 truncate text-sm font-bold">{nameOf(state, id)}</span>
              <span className="flex-1">
                <motion.span
                  className="flex h-7 origin-left items-center justify-end rounded-[2px] bg-[#b5344b] pr-2 font-display text-washi"
                  style={{ width: `${(n / max) * 100}%` }}
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ delay: 0.2 + i * 0.12, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                >
                  {n}
                </motion.span>
              </span>
            </div>
          ))}
        </div>
      )}

      <motion.div initial={{ opacity: 0 }} animate={{ opacity: !out || unmasked ? 1 : 0 }} className="mx-auto mt-8 w-full max-w-sm">
        <PlateButton variant="primary" size="lg" className="w-full" disabled={!!out && !unmasked} onClick={onContinue}>
          {c.continue}
        </PlateButton>
      </motion.div>
    </div>
  );
}

function LastGuess({ state, impostorId, onGuess }: { state: PublicImp; impostorId: string; onGuess: (text: string) => void }) {
  const t = useCopy(COPY);
  const [text, setText] = useState("");
  return (
    <div className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-5 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-4 text-center">
      <motion.div initial={{ y: -140 }} animate={{ y: 0 }} transition={{ type: "spring", stiffness: 120, damping: 13 }}>
        <Mask id="nk-oni" className="mx-auto h-36 w-36 sm:h-44 sm:w-44" />
      </motion.div>
      <h2 className="mt-3 text-balance font-display text-3xl leading-tight sm:text-5xl">{t.nameWord(nameOf(state, impostorId))}</h2>
      <p className="mx-auto mt-3 max-w-md text-haze">{t.lastNote(state.categoryLabel)}</p>
      <form
        className="mt-7 flex flex-col gap-3 sm:flex-row"
        onSubmit={(e) => {
          e.preventDefault();
          if (text.trim()) onGuess(text);
        }}
      >
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={32}
          autoComplete="off"
          placeholder={t.yourGuess}
          aria-label={t.yourGuess}
          className="field !h-14 shrink-0 sm:flex-1"
        />
        <PlateButton type="submit" variant="danger" size="lg" disabled={!text.trim()} sound={false}>
          {t.lockGuess}
        </PlateButton>
      </form>
    </div>
  );
}

function ImpResults({
  state,
  onRematch,
  onLobby,
  onDashboard,
}: {
  state: ImpState;
  onRematch: () => void;
  onLobby: () => void;
  onDashboard: () => void;
}) {
  const t = useCopy(COPY);
  const c = useCopy(COMMON);
  const lang = useLang();
  const formatDuration = useDuration();
  if (state.phase.kind !== "over") return null;
  const { winner, reason } = state.phase;
  const impostors = state.impostorIds.map((id) => nameOf(state, id));
  const duration = Math.round(((state.endedAt ?? state.startedAt) - state.startedAt) / 1000);
  const pub = publicImp(state);
  return (
    <div className="relative mx-auto w-full max-w-3xl px-4 pb-[calc(env(safe-area-inset-bottom)+40px)] pt-6 sm:px-8 sm:pt-10">
      <ResultsHero
        tone={winner === "civilians" ? "gold" : "dark"}
        emblem={winner === "civilians" ? "nk-okame" : "nk-oni"}
        title={winner === "civilians" ? t.civWin : impostors.length > 1 ? t.impsWin : t.impWin}
        titleClass={winner === "civilians" ? "text-gold" : "text-ember"}
        subtitle={impReasonText(reason, lang)}
      />
      <div className="relative mt-10 grid gap-8 text-center sm:grid-cols-2 sm:gap-0 sm:divide-x sm:divide-lavender/20">
        <div className="sm:px-5">
          <p className="text-haze">{t.civWord}</p>
          <p className="mt-1 break-words font-display text-4xl leading-tight text-gold sm:text-5xl">{state.civilianWord}</p>
        </div>
        <div className="sm:px-5">
          <p className="text-haze">{impostors.length > 1 ? t.impostors : t.impostorOne}</p>
          <p className="mt-1 break-words font-display text-4xl leading-tight text-ember sm:text-5xl">{impostors.join(" & ")}</p>
          <p className="mt-1 text-haze">{state.impostorWord ? t.theirWord(state.impostorWord) : t.noWord}</p>
        </div>
      </div>
      <Stats
        className="mt-10"
        items={[
          { label: c.rounds, value: state.round },
          { label: c.players, value: state.players.length },
          { label: c.time, value: formatDuration(duration) },
        ]}
      />
      {state.eliminated.length > 0 && (
        <ResultsSection title={t.eliminations}>
          <ol className="border-b border-lavender/15">
            {state.eliminated.map((e, i) => (
              <li key={i} className="flex items-baseline gap-4 border-t border-lavender/15 py-3">
                <span className="min-w-0 flex-1 truncate font-bold text-ivory">{nameOf(state, e.id)}</span>
                <span className={e.wasImpostor ? "text-ember" : "text-gold"}>{e.wasImpostor ? t.impostorOne : t.civilian}</span>
                <span className="text-sm text-haze">{c.round(e.round)}</span>
              </li>
            ))}
          </ol>
        </ResultsSection>
      )}
      {state.clues.some((clue) => clue.text) && (
        <ResultsSection title={t.everyClue}>
          <ClueSheet state={pub} />
        </ResultsSection>
      )}
      <ResultsActions onRematch={onRematch} onLobby={onLobby} onDashboard={onDashboard} rematchLabel={t.rematch} />
    </div>
  );
}

/* ------------------------------------------------------------------ */

export function ImpostorApp() {
  const t = useCopy(COPY);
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
  const lang = useLang();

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
    if (!state || state.phase.kind !== "over") return;
    const { winner, reason } = state.phase;
    const impostors = state.players.filter((p) => state.impostorIds.includes(p.id)).map((p) => p.name);
    recordGame({
      id: state.id,
      game: "impostor",
      at: state.endedAt ?? Date.now(),
      durationSec: Math.round(((state.endedAt ?? state.startedAt) - state.startedAt) / 1000),
      winnerLabel: winner === "civilians" ? "Civilians" : "Impostors",
      winnerTeam: null,
      winnerKey: winner,
      outcome: { code: "imp", reason },
      players: state.players.map((p) => p.name),
      winners: winner === "civilians" ? state.players.map((p) => p.name).filter((n) => !impostors.includes(n)) : impostors,
      summary: impReasonText(reason, "en"),
    });
  }, [state]);

  const maxImp = maxImpostors(lobby.names.length);
  const categoryNames = CATEGORY_LABELS[lang];
  const set = (patch: Partial<ImpSettings>) => setLobby({ ...lobby, settings: { ...lobby.settings, ...patch } });

  let screen: React.ReactNode;
  let key: string;
  if (!loaded) {
    key = "loading";
    screen = <div className="flex-1" />;
  } else if (!state) {
    key = "lobby";
    screen = (
      <LobbyFrame
        gameId="impostor"
        playersHint={t.hint}
        error={null}
        ready={t.ready(lobby.names.length)}
        onStart={() => launch(lobby.names, { ...lobby.settings, impostors: Math.min(lobby.settings.impostors, maxImp) as 1 | 2 })}
        players={<NameList names={lobby.names} onChange={(names) => setLobby({ ...lobby, names })} min={3} max={12} />}
        settings={
          <>
            <div data-tour="mode">
              <Field label={t.mode}>
                <Segmented
                  label={t.mode}
                  value={lobby.settings.mode}
                  onChange={(v) => set({ mode: v })}
                  options={[
                    { value: "twin" as const, label: t.twin },
                    { value: "blind" as const, label: t.blind },
                  ]}
                />
              </Field>
            </div>
            <Field label={t.count} hint={maxImp < 2 ? t.twoNeed : undefined}>
              <Segmented
                label={t.count}
                size="sm"
                value={Math.min(lobby.settings.impostors, maxImp) as 1 | 2}
                onChange={(v) => set({ impostors: v })}
                options={maxImp >= 2 ? [{ value: 1 as const, label: t.one }, { value: 2 as const, label: t.two }] : [{ value: 1 as const, label: t.one }]}
              />
            </Field>
            <Field label={t.categoryLabel}>
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t.categoryLabel}>
                {(["random", ...CATEGORIES] as (ImpostorCategory | "random")[]).map((cat) => {
                  const active = lobby.settings.category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => {
                        playSound("tap");
                        set({ category: cat });
                      }}
                      className={`min-h-11 rounded-[4px] px-3.5 text-[0.9375rem] font-bold transition-colors duration-200 ${
                        active ? "bg-washi text-sumi shadow-[inset_0_-3px_0_#e0525a]" : "bg-[#2b1b4c] text-haze hover:text-ivory"
                      }`}
                    >
                      {cat === "random" ? t.random : categoryNames[cat]}
                    </button>
                  );
                })}
              </div>
            </Field>
            <Field label={t.voting}>
              <Segmented
                label={t.voting}
                value={lobby.settings.voteMode}
                onChange={(v) => set({ voteMode: v })}
                options={[
                  { value: "secret" as const, label: t.secret },
                  { value: "open" as const, label: t.open },
                ]}
              />
            </Field>
            {lobby.settings.mode === "blind" && (
              <Toggle checked={lobby.settings.lastGuess} onChange={(v) => set({ lastGuess: v })} label={t.lastGuess} />
            )}
          </>
        }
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
        screen = <CluePhase state={publicImp(state)} index={p.index} onSubmit={(text) => dispatch({ type: "submitClue", text })} />;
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
          <TallyView
            state={publicImp(state)}
            tally={p.tally}
            onContinue={() => {
              const next = impReducer(state, { type: "resolveTally", now: Date.now() });
              if (next.phase.kind === "over") playSound(next.phase.winner === "civilians" ? "victory" : "defeat");
              dispatch({ type: "resolveTally", now: Date.now() });
            }}
          />
        );
        break;
      case "lastGuess":
        key = "lastGuess";
        screen = (
          <LastGuess
            state={publicImp(state)}
            impostorId={p.impostorId}
            onGuess={(text) => {
              const correct = normalize(text) === normalize(state.civilianWord);
              playSound(correct ? "defeat" : "victory");
              dispatch({ type: "lastGuess", correct, now: Date.now() });
            }}
          />
        );
        break;
      default:
        key = `over-${state.id}`;
        screen = (
          <ImpResults
            state={state}
            onRematch={() => launch(lobby.names, state.settings)}
            onLobby={clear}
            onDashboard={() => {
              clear();
              gate("/play");
            }}
          />
        );
    }
  }

  return (
    <GameShell game="impostor" inProgress={!!state && state.phase.kind !== "over"} onQuit={clear}>
      <AnimatePresence mode="wait">
        <motion.div
          key={key}
          className="flex flex-1 flex-col"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -14 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        >
          {screen}
        </motion.div>
      </AnimatePresence>
      <AnimatePresence>{dealing && <DealOverlay label={t.dealing} />}</AnimatePresence>
    </GameShell>
  );
}
