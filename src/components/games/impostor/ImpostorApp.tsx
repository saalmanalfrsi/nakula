"use client";

import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Check, EyeOff, Gavel, Hand, MessageCircle, Repeat, Sparkles, Users, Vote } from "lucide-react";
import { useEffect, useState } from "react";
import { DealOverlay } from "@/components/game/DealOverlay";
import { GameShell } from "@/components/game/GameShell";
import { LobbyFrame } from "@/components/game/LobbyFrame";
import { Avatar, PassScreen } from "@/components/game/PassScreen";
import { ResultsActions, ResultsHero, ResultsSection, Stat, useDuration } from "@/components/game/ResultsParts";
import { NameList } from "@/components/game/RosterEditor";
import { useGameSession, usePersistentState } from "@/components/game/useGameSession";
import { useLater } from "@/components/game/useLater";
import { useGate } from "@/components/transitions/Gate";
import { TourStage } from "@/components/tour/Tour";
import { Field, Segmented, Toggle } from "@/components/ui/controls";
import { GlassButton } from "@/components/ui/GlassButton";
import { defineCopy, getLang, useCopy, useLang, type Lang } from "@/lib/i18n";
import { cryptoRng, pick, type Rng } from "@/lib/random";
import { impReasonText } from "@/lib/records";
import { playSound } from "@/lib/sound";
import { haptic } from "@/lib/settings";
import { recordGame } from "@/lib/stats";
import { COMMON } from "@/lib/strings";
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
  type ImpClue,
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
    secretN: (n: number, total: number) => `Secret ${n} of ${total}`,
    holdSecret: "Hold to see your secret",
    clueOf: (round: number, n: number, total: number) => `Round ${round} · Clue ${n} of ${total}`,
    yourClue: (name: string) => `${name}, your clue`,
    sayOne: "Say one word out loud.",
    note: "Note",
    optional: "Optional",
    next: (name: string) => `Next: ${name}`,
    allSpoke: "Everyone has spoken",
    whoNot: "Who does not belong?",
    noClues: "No clues noted.",
    another: "Another round",
    startVote: "Start the vote",
    out: (names: string) => `Out: ${names}`,
    ballotN: (n: number, total: number) => `Ballot ${n} of ${total}`,
    holdVote: "Hold to vote",
    ballot: "Secret ballot",
    whoImp: (name: string) => `${name}, who is the Impostor?`,
    cast: "Cast my vote",
    openVote: "Open vote",
    pointThree: "Point on three",
    pointNote: "Tap the player most people point at.",
    tie: "It was a tie",
    revealPlayer: "Reveal this player",
    verdict: "The verdict",
    revealedAs: "is revealed as...",
    anImpostor: "An Impostor",
    aCivilian: "A Civilian",
    leaves: (name: string) => `${name} leaves the game`,
    tied: "A tied vote",
    tiedNote: "No one leaves this round.",
    lastChance: "One last chance",
    nameWord: (name: string) => `${name}, name the secret word`,
    lastNote: (c: string) => `Guess it right to steal the win. Category: ${c}.`,
    yourGuess: "Your guess",
    lockGuess: "Lock the guess",
    masksFall: "The masks fall",
    shadows: "The shadows prevail",
    civWin: "Civilians win",
    impsWin: "Impostors win",
    impWin: "The Impostor wins",
    clues: "Clues",
    secrets: "The secrets",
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
    secretN: (n: number, total: number) => `Rahasia ${n} dari ${total}`,
    holdSecret: "Tahan untuk melihat rahasiamu",
    clueOf: (round: number, n: number, total: number) => `Ronde ${round} · Petunjuk ${n} dari ${total}`,
    yourClue: (name: string) => `${name}, giliranmu`,
    sayOne: "Ucapkan satu kata dengan lantang.",
    note: "Catatan",
    optional: "Opsional",
    next: (name: string) => `Berikutnya: ${name}`,
    allSpoke: "Semua sudah bicara",
    whoNot: "Siapa yang beda sendiri?",
    noClues: "Tidak ada catatan.",
    another: "Satu ronde lagi",
    startVote: "Mulai voting",
    out: (names: string) => `Keluar: ${names}`,
    ballotN: (n: number, total: number) => `Suara ${n} dari ${total}`,
    holdVote: "Tahan untuk memilih",
    ballot: "Voting rahasia",
    whoImp: (name: string) => `${name}, siapa Impostornya?`,
    cast: "Kirim pilihanku",
    openVote: "Voting terbuka",
    pointThree: "Tunjuk di hitungan tiga",
    pointNote: "Ketuk pemain yang paling banyak ditunjuk.",
    tie: "Hasilnya seri",
    revealPlayer: "Buka pemain ini",
    verdict: "Putusan",
    revealedAs: "ternyata adalah...",
    anImpostor: "Impostor",
    aCivilian: "Warga",
    leaves: (name: string) => `${name} keluar dari permainan`,
    tied: "Suara seri",
    tiedNote: "Tidak ada yang keluar ronde ini.",
    lastChance: "Kesempatan terakhir",
    nameWord: (name: string) => `${name}, sebutkan kata rahasianya`,
    lastNote: (c: string) => `Tebak dengan benar untuk mencuri kemenangan. Kategori: ${c}.`,
    yourGuess: "Tebakanmu",
    lockGuess: "Kunci tebakan",
    masksFall: "Topeng terbuka",
    shadows: "Bayangan menang",
    civWin: "Warga menang",
    impsWin: "Para Impostor menang",
    impWin: "Impostor menang",
    clues: "Petunjuk",
    secrets: "Rahasianya",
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

/* ------------------------------------------------------------------ */

function MaskEmblem({ kind, className = "h-20 w-20" }: { kind: "oni" | "lantern" | "sparkle"; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <use href={kind === "oni" ? "#nk-oni" : kind === "lantern" ? "#nk-lantern" : "#nk-sparkle"} />
    </svg>
  );
}

function SecretView({ card, category, onHide, nextName }: { card: SecretCard; category: string; onHide: () => void; nextName: string | null }) {
  const t = useCopy(COPY);
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 py-10 text-center">
      <div className="perspective">
        <motion.div
          className={`relative flex h-80 w-60 flex-col items-center justify-center overflow-hidden rounded-[26px] border-2 p-6 shadow-[0_40px_80px_-30px_rgba(0,0,0,.9)] ${
            card.isImpostor ? "border-ember/60 bg-[linear-gradient(160deg,#3b1020,#12060c)]" : "border-gold/50 bg-[linear-gradient(160deg,#4a2d78,#1b1230)]"
          }`}
          initial={{ rotateY: 180, scale: 0.8 }}
          animate={{ rotateY: 0, scale: 1 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        >
          <svg className="absolute inset-0 h-full w-full text-ivory opacity-[0.07]" aria-hidden>
            <rect width="100%" height="100%" fill="url(#nk-asanoha)" />
          </svg>
          <div aria-hidden className="absolute inset-2 rounded-[20px] border border-ivory/20" />
          <MaskEmblem kind={card.isImpostor ? "oni" : "lantern"} className="relative h-20 w-20" />
          <p className="relative mt-5 font-condensed text-xs font-semibold uppercase tracking-[0.3em] text-haze">
            {card.isImpostor ? t.youAre : t.yourWord}
          </p>
          <p className={`relative mt-2 font-display text-3xl font-semibold ${card.isImpostor ? "text-ember" : "text-ivory"}`}>
            {card.isImpostor ? t.impostor : card.word}
          </p>
          <p className="relative mt-4 rounded-full border border-lavender/20 bg-ink/40 px-3 py-1 text-xs text-haze">{t.category(category)}</p>
        </motion.div>
      </div>
      <p className="mx-auto mt-8 max-w-xs text-balance text-haze">{card.isImpostor ? t.impNote : t.civNote}</p>
      <div className="mt-8 w-full max-w-sm">
        <GlassButton variant="primary" size="lg" className="w-full" icon={<EyeOff className="h-4 w-4" />} onClick={onHide}>
          {nextName ? t.hidePass(nextName) : t.hideStart}
        </GlassButton>
      </div>
    </div>
  );
}

function RevealPhase({
  state,
  index,
  onNext,
}: {
  state: ImpState;
  index: number;
  onNext: () => void;
}) {
  const t = useCopy(COPY);
  const [open, setOpen] = useState(false);
  const player = state.players[index];
  const next = state.players[index + 1]?.name ?? null;
  return (
    <div className="flex flex-1 flex-col">
      <div className="flex justify-center gap-1.5 pt-6" aria-label={t.progress(index + 1, state.players.length)}>
        {state.players.map((p, i) => (
          <span key={p.id} className={`h-1.5 rounded-full transition-all duration-500 ${i < index ? "w-4 bg-gold/70" : i === index ? "w-8 bg-blush" : "w-4 bg-lavender/20"}`} />
        ))}
      </div>
      {open ? (
        <SecretView card={secretFor(state, player.id)} category={state.categoryLabel} nextName={next} onHide={onNext} />
      ) : (
        <>
          <PassScreen
            name={player.name}
            eyebrow={t.secretN(index + 1, state.players.length)}
            holdLabel={t.holdSecret}
            onReveal={() => {
              playSound("reveal");
              setOpen(true);
            }}
          />
          <TourStage game="impostor" stage="reveal" />
        </>
      )}
    </div>
  );
}

function ClueLog({ state, clues }: { state: PublicImp; clues: ImpClue[] }) {
  const c = useCopy(COMMON);
  if (!clues.length) return null;
  const rounds = Array.from(new Set(clues.map((clue) => clue.round)));
  return (
    <div className="space-y-3">
      {rounds.map((r) => (
        <div key={r}>
          <p className="mb-2 font-condensed text-[0.68rem] font-semibold uppercase tracking-[0.25em] text-lavender">{c.round(r)}</p>
          <div className="flex flex-wrap gap-2">
            {clues
              .filter((clue) => clue.round === r)
              .map((clue, i) => (
                <motion.span
                  key={`${clue.playerId}-${i}`}
                  className="flex items-center gap-2 rounded-full border border-lavender/15 bg-ink/50 py-1 pl-1 pr-3 text-sm"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                >
                  <Avatar name={nameOf(state, clue.playerId)} size="sm" />
                  <span className="text-haze">{nameOf(state, clue.playerId)}</span>
                  <span className="font-semibold text-ivory">{clue.text}</span>
                </motion.span>
              ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function CluePhase({ state, index, onSubmit }: { state: PublicImp; index: number; onSubmit: (text: string) => void }) {
  const speakers = aliveOrder(state);
  const speaker = speakers[index];
  const t = useCopy(COPY);
  const [text, setText] = useState("");
  return (
    <div className="mx-auto w-full max-w-2xl px-5 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-8">
      <div className="text-center">
        <p className="eyebrow">{t.clueOf(state.round, index + 1, speakers.length)}</p>
        <div data-tour="speaker">
          <motion.div key={speaker} className="mt-6 flex justify-center" initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
            <Avatar name={nameOf(state, speaker)} size="xl" />
          </motion.div>
          <h2 className="mt-5 text-balance font-display text-3xl font-semibold sm:text-4xl">{t.yourClue(nameOf(state, speaker))}</h2>
          <p className="mx-auto mt-2 max-w-md text-haze">{t.sayOne}</p>
        </div>
      </div>
      <form
        data-tour="note"
        className="panel mt-8 rounded-3xl p-4 sm:p-6"
        onSubmit={(e) => {
          e.preventDefault();
          playSound("select");
          onSubmit(text);
          setText("");
        }}
      >
        <label htmlFor="imp-clue" className="font-condensed text-xs font-semibold uppercase tracking-[0.25em] text-lavender">
          {t.note}
        </label>
        <input
          id="imp-clue"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={24}
          placeholder={t.optional}
          autoComplete="off"
          enterKeyHint="next"
          className="field mt-2"
        />
        <GlassButton type="submit" variant="primary" size="lg" className="mt-4 w-full" sound={false} iconRight={<ArrowRight className="h-4 w-4" />}>
          {index + 1 < speakers.length ? t.next(nameOf(state, speakers[index + 1])) : t.allSpoke}
        </GlassButton>
      </form>
      <div className="mt-8">
        <ClueLog state={state} clues={state.clues} />
      </div>
      <TourStage game="impostor" stage="clues" />
    </div>
  );
}

function DiscussPhase({ state, onMore, onVote }: { state: PublicImp; onMore: () => void; onVote: () => void }) {
  const t = useCopy(COPY);
  const c = useCopy(COMMON);
  return (
    <div className="mx-auto w-full max-w-3xl px-5 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-8">
      <div className="text-center">
        <motion.div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-blush/40 bg-plum/60" animate={{ rotate: [0, -6, 6, 0] }} transition={{ duration: 3, repeat: Infinity }}>
          <MessageCircle className="h-9 w-9 text-blush" />
        </motion.div>
        <p className="eyebrow mt-6">{c.round(state.round)}</p>
        <h2 className="mt-2 text-balance font-display text-3xl font-semibold sm:text-4xl">{t.whoNot}</h2>
      </div>
      <div data-tour="log" className="panel mt-8 rounded-3xl p-4 sm:p-6">
        {state.clues.length ? <ClueLog state={state} clues={state.clues} /> : <p className="text-center text-sm text-dusk">{t.noClues}</p>}
      </div>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <GlassButton variant="secondary" size="lg" className="flex-1" icon={<Repeat className="h-4 w-4" />} onClick={onMore}>
          {t.another}
        </GlassButton>
        <GlassButton data-tour="vote" variant="primary" size="lg" className="flex-1" icon={<Vote className="h-4 w-4" />} sound="reveal" onClick={onVote}>
          {t.startVote}
        </GlassButton>
      </div>
      {state.eliminated.length > 0 && (
        <p className="mt-6 text-center text-sm text-dusk">{t.out(state.eliminated.map((e) => nameOf(state, e.id)).join(", "))}</p>
      )}
      <TourStage game="impostor" stage="discuss" />
    </div>
  );
}

function SuspectGrid({ state, exclude, selected, onSelect }: { state: PublicImp; exclude?: string; selected: string | null; onSelect: (id: string) => void }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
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
            className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition-all duration-300 ${
              selected === id ? "border-blush bg-blush/15 shadow-[0_0_24px_-6px_rgba(233,177,210,.8)]" : "border-lavender/15 bg-ink/40 hover:border-lavender/40"
            }`}
          >
            <Avatar name={nameOf(state, id)} size="md" />
            <span className="min-w-0 flex-1 truncate font-semibold text-ivory">{nameOf(state, id)}</span>
            {selected === id && <Check className="h-4 w-4 text-blush" />}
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
  if (!open) {
    return (
      <PassScreen
        name={nameOf(state, voter)}
        eyebrow={t.ballotN(index + 1, voters.length)}
        holdLabel={t.holdVote}
        onReveal={() => setOpen(true)}
      />
    );
  }
  return (
    <div className="mx-auto w-full max-w-2xl px-5 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-8">
      <div className="text-center">
        <p className="eyebrow">{t.ballot}</p>
        <h2 className="mt-2 text-balance font-display text-3xl font-semibold">{t.whoImp(nameOf(state, voter))}</h2>
      </div>
      <div className="mt-8">
        <SuspectGrid state={state} exclude={voter} selected={choice} onSelect={setChoice} />
      </div>
      <GlassButton
        variant="primary"
        size="lg"
        className="mt-6 w-full"
        disabled={!choice}
        icon={<Gavel className="h-4 w-4" />}
        sound="score"
        onClick={() => choice && onVote(voter, choice)}
      >
        {t.cast}
      </GlassButton>
    </div>
  );
}

function OpenVote({ state, onPick }: { state: PublicImp; onPick: (id: string | null) => void }) {
  const t = useCopy(COPY);
  const [choice, setChoice] = useState<string | null>(null);
  return (
    <div className="mx-auto w-full max-w-2xl px-5 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-8">
      <div className="text-center">
        <motion.div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-gold/40 bg-plum/60" animate={{ y: [0, -6, 0] }} transition={{ duration: 1.6, repeat: Infinity }}>
          <Hand className="h-9 w-9 text-gold" />
        </motion.div>
        <p className="eyebrow mt-6">{t.openVote}</p>
        <h2 className="mt-2 text-balance font-display text-3xl font-semibold">{t.pointThree}</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-haze">{t.pointNote}</p>
      </div>
      <div className="mt-8">
        <SuspectGrid state={state} selected={choice} onSelect={setChoice} />
      </div>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <GlassButton variant="ghost" size="lg" className="flex-1" onClick={() => onPick(null)}>
          {t.tie}
        </GlassButton>
        <GlassButton variant="primary" size="lg" className="flex-1" disabled={!choice} icon={<Gavel className="h-4 w-4" />} onClick={() => choice && onPick(choice)}>
          {t.revealPlayer}
        </GlassButton>
      </div>
    </div>
  );
}

function TallyView({ state, tally, onContinue }: { state: PublicImp; tally: Tally; onContinue: () => void }) {
  const later = useLater();
  const t = useCopy(COPY);
  const c = useCopy(COMMON);
  const [flipped, setFlipped] = useState(false);
  const entries = Object.entries(tally.counts).sort((a, b) => b[1] - a[1]);
  const max = Math.max(1, ...entries.map((e) => e[1]));

  useEffect(() => {
    if (!tally.eliminatedId) {
      playSound("neutral");
      return;
    }
    playSound("whoosh");
    later(() => {
      setFlipped(true);
      playSound(tally.wasImpostor ? "correct" : "wrong");
      haptic(tally.wasImpostor ? 30 : [20, 40, 20]);
    }, 1800);
  }, [tally, later]);

  return (
    <div className="mx-auto w-full max-w-2xl px-5 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-8 text-center">
      <p className="eyebrow">{t.verdict}</p>
      {entries.length > 1 && (
        <div className="panel mx-auto mt-6 max-w-md space-y-2 rounded-3xl p-4 text-left">
          {entries.map(([id, n], i) => (
            <div key={id} className="flex items-center gap-3">
              <span className="w-24 truncate text-sm text-ivory">{nameOf(state, id)}</span>
              <div className="h-3 flex-1 overflow-hidden rounded-full bg-ink/60">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-mystic to-blush"
                  initial={{ width: 0 }}
                  animate={{ width: `${(n / max) * 100}%` }}
                  transition={{ delay: 0.2 + i * 0.12, duration: 0.6 }}
                />
              </div>
              <span className="w-6 text-right font-display text-ivory">{n}</span>
            </div>
          ))}
        </div>
      )}

      {tally.eliminatedId ? (
        <>
          <div className="perspective mt-8 flex justify-center">
            <motion.div
              className="preserve-3d relative h-72 w-56"
              animate={{ rotateY: flipped ? 180 : 0 }}
              transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="backface-hidden absolute inset-0 flex flex-col items-center justify-center rounded-[24px] border-2 border-lavender/40 bg-[linear-gradient(160deg,#4a2d78,#1b1230)]">
                <Avatar name={nameOf(state, tally.eliminatedId)} size="xl" />
                <p className="mt-4 font-display text-2xl text-ivory">{nameOf(state, tally.eliminatedId)}</p>
                <motion.p className="mt-2 text-sm text-haze" animate={{ opacity: [0.4, 1, 0.4] }} transition={{ duration: 1.2, repeat: Infinity }}>
                  {t.revealedAs}
                </motion.p>
              </div>
              <div
                className={`backface-hidden absolute inset-0 flex flex-col items-center justify-center rounded-[24px] border-2 [transform:rotateY(180deg)] ${
                  tally.wasImpostor ? "border-ember/70 bg-[linear-gradient(160deg,#3b1020,#12060c)]" : "border-gold/60 bg-[linear-gradient(160deg,#5a4a2a,#1b1230)]"
                }`}
              >
                {flipped && (
                  <>
                    <MaskEmblem kind={tally.wasImpostor ? "oni" : "lantern"} />
                    <p className={`mt-4 font-display text-2xl ${tally.wasImpostor ? "text-ember" : "text-gold"}`}>{tally.wasImpostor ? t.anImpostor : t.aCivilian}</p>
                    <p className="mt-1 px-3 text-sm text-haze">{t.leaves(nameOf(state, tally.eliminatedId))}</p>
                  </>
                )}
              </div>
            </motion.div>
          </div>
        </>
      ) : (
        <div className="mt-10">
          <MaskEmblem kind="sparkle" className="mx-auto h-16 w-16 text-gold" />
          <h2 className="mt-4 font-display text-3xl font-semibold">{t.tied}</h2>
          <p className="mx-auto mt-2 max-w-sm text-haze">{t.tiedNote}</p>
        </div>
      )}

      <motion.div initial={{ opacity: 0 }} animate={{ opacity: !tally.eliminatedId || flipped ? 1 : 0 }} className="mx-auto mt-8 max-w-sm">
        <GlassButton variant="primary" size="lg" className="w-full" disabled={!!tally.eliminatedId && !flipped} iconRight={<ArrowRight className="h-4 w-4" />} onClick={onContinue}>
          {c.continue}
        </GlassButton>
      </motion.div>
    </div>
  );
}

function LastGuess({ state, impostorId, onGuess }: { state: PublicImp; impostorId: string; onGuess: (text: string) => void }) {
  const t = useCopy(COPY);
  const [text, setText] = useState("");
  return (
    <div className="mx-auto w-full max-w-xl px-5 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-10 text-center">
      <MaskEmblem kind="oni" className="mx-auto h-24 w-24" />
      <p className="eyebrow mt-6">{t.lastChance}</p>
      <h2 className="mt-2 text-balance font-display text-3xl font-semibold">{t.nameWord(nameOf(state, impostorId))}</h2>
      <p className="mx-auto mt-3 max-w-md text-haze">{t.lastNote(state.categoryLabel)}</p>
      <form
        className="panel mt-8 rounded-3xl p-4 text-left sm:p-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (text.trim()) onGuess(text);
        }}
      >
        <label htmlFor="last-guess" className="font-condensed text-xs font-semibold uppercase tracking-[0.25em] text-lavender">
          {t.yourGuess}
        </label>
        <input id="last-guess" value={text} onChange={(e) => setText(e.target.value)} maxLength={32} autoComplete="off" className="field mt-2" />
        <GlassButton type="submit" variant="danger" size="lg" className="mt-4 w-full" disabled={!text.trim()} sound={false}>
          {t.lockGuess}
        </GlassButton>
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
  return (
    <div className="relative mx-auto w-full max-w-3xl px-4 pb-[calc(env(safe-area-inset-bottom)+40px)] pt-6 sm:px-8 sm:pt-10">
      <ResultsHero
        tone={winner === "civilians" ? "gold" : "dark"}
        emblem={<MaskEmblem kind={winner === "civilians" ? "lantern" : "oni"} className="h-20 w-20" />}
        eyebrow={winner === "civilians" ? t.masksFall : t.shadows}
        title={winner === "civilians" ? t.civWin : impostors.length > 1 ? t.impsWin : t.impWin}
        titleClass={winner === "civilians" ? "text-gold" : "text-ember"}
        subtitle={impReasonText(reason, lang)}
      />
      <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat icon={<Sparkles className="h-5 w-5" />} label={c.rounds} value={state.round} />
        <Stat icon={<Users className="h-5 w-5" />} label={c.players} value={state.players.length} />
        <Stat icon={<MessageCircle className="h-5 w-5" />} label={t.clues} value={state.clues.length} />
        <Stat icon={<Gavel className="h-5 w-5" />} label={c.time} value={formatDuration(duration)} />
      </div>
      <ResultsSection title={t.secrets}>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-gold/30 bg-gold/5 p-5 text-center">
            <MaskEmblem kind="lantern" className="mx-auto h-12 w-12" />
            <p className="mt-2 font-condensed text-xs uppercase tracking-[0.25em] text-haze">{t.civWord}</p>
            <p className="mt-1 font-display text-3xl text-gold">{state.civilianWord}</p>
          </div>
          <div className="rounded-2xl border border-ember/30 bg-ember/5 p-5 text-center">
            <MaskEmblem kind="oni" className="mx-auto h-12 w-12" />
            <p className="mt-2 font-condensed text-xs uppercase tracking-[0.25em] text-haze">{impostors.length > 1 ? t.impostors : t.impostorOne}</p>
            <p className="mt-1 font-display text-3xl text-ember">{impostors.join(" & ")}</p>
            <p className="mt-1 text-sm text-haze">{state.impostorWord ? t.theirWord(state.impostorWord) : t.noWord}</p>
          </div>
        </div>
      </ResultsSection>
      {state.eliminated.length > 0 && (
        <ResultsSection title={t.eliminations}>
          <ol className="space-y-2">
            {state.eliminated.map((e, i) => (
              <li key={i} className="flex items-center gap-3 rounded-xl border border-lavender/10 bg-ink/40 px-4 py-2.5">
                <span className="font-condensed text-xs uppercase tracking-[0.2em] text-dusk">{c.round(e.round)}</span>
                <span className="flex-1 text-ivory">{nameOf(state, e.id)}</span>
                <span className={e.wasImpostor ? "text-ember" : "text-gold"}>{e.wasImpostor ? t.impostorOne : t.civilian}</span>
              </li>
            ))}
          </ol>
        </ResultsSection>
      )}
      {state.clues.length > 0 && (
        <ResultsSection title={t.everyClue}>
          <ClueLog state={state} clues={state.clues} />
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
                      className={`min-h-10 rounded-full border px-3.5 py-1.5 font-condensed text-[0.8rem] font-semibold uppercase tracking-[0.12em] transition-all duration-300 ${
                        active ? "border-blush/60 bg-gradient-to-b from-mystic/60 to-royal/70 text-ivory" : "border-lavender/15 bg-ink/40 text-haze hover:text-ivory"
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
