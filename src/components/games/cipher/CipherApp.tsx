"use client";

import { AnimatePresence, motion } from "motion/react";
import { Check, Crosshair, EyeOff, KeyRound, Scroll, Send, ShieldAlert, Sparkles, X } from "lucide-react";
import { useEffect, useState } from "react";
import { DealOverlay } from "@/components/game/DealOverlay";
import { GameShell } from "@/components/game/GameShell";
import { LobbyFrame } from "@/components/game/LobbyFrame";
import { PassScreen } from "@/components/game/PassScreen";
import { ResultsActions, ResultsHero, ResultsSection, Stat, useDuration } from "@/components/game/ResultsParts";
import { defaultRoster, RosterEditor } from "@/components/game/RosterEditor";
import { useGameSession, usePersistentState } from "@/components/game/useGameSession";
import { useLater } from "@/components/game/useLater";
import { useGate } from "@/components/transitions/Gate";
import { TourStage } from "@/components/tour/Tour";
import { Field, Segmented } from "@/components/ui/controls";
import { GlassButton } from "@/components/ui/GlassButton";
import { defineCopy, getLang, useCopy, useLang } from "@/lib/i18n";
import { cryptoRng } from "@/lib/random";
import { cipherReasonText } from "@/lib/records";
import { playSound } from "@/lib/sound";
import { recordGame } from "@/lib/stats";
import { COMMON } from "@/lib/strings";
import { pickFresh } from "@/lib/games/fresh";
import { SIGILS_BY_LANG } from "@/lib/games/words";
import { finalizeNames, otherTeam, TEAM_LABEL, TEAMS, validateTeams, type RosterPlayer, type Team } from "@/lib/games/teams";
import {
  canIntercept,
  cipherReducer,
  createCipher,
  currentEncoder,
  DEFAULT_CIPHER_SETTINGS,
  sanitizeCipher,
  slotNotes,
  teamMembers,
  publicCipher,
  type CipherAction,
  type CipherRecord,
  type CipherSettings,
  type CipherState,
  type PublicCipher,
} from "@/lib/games/cipher/engine";
import { CodePicker, isComplete } from "./CodePicker";
import { NotesGrid } from "./Notes";

interface CipherLobby {
  players: RosterPlayer[];
  settings: CipherSettings;
}

const COPY = defineCopy({
  en: {
    tokens: (n: number, kind: "intercept" | "miss") => `${n} of 2 ${kind === "intercept" ? "interceptions" : "misses"}`,
    wordsEyebrow: "Secret words",
    gather: (team: string) => `${team}, gather round`,
    teamOnly: (other: string) => `${other}, look away.`,
    seeWords: "Hold to see your words",
    yourWords: "Your four words",
    hideContinue: "Hide and continue",
    encoder: (team: string) => `${team} Encoder`,
    yourCode: (name: string) => `${name}, here is your code`,
    perDigit: "One clue per digit, in order",
    pointsTo: (word: string) => `Points to ${word}`,
    clueN: (n: number) => `Clue ${n}`,
    clueFor: (d: number) => `Clue for digit ${d}`,
    errEmpty: "Write a clue.",
    errSame: "Not the word itself.",
    errWord: "Don't use your words.",
    share: "Share the clues",
    interception: "Interception",
    crack: (team: string) => `${team}, crack their code`,
    silent: (team: string) => `${team} stays silent.`,
    lockIntercept: "Lock interception",
    locked: "Interception locked",
    decode: "Decode",
    decodeTitle: (team: string) => `${team}, decode your clues`,
    decodeMsg: (other: string, name: string) => `${other}, look away. ${name} stays silent.`,
    holdDecode: "Hold to decode",
    decodes: (team: string) => `${team} decodes`,
    whichNumbers: (name: string) => `Which numbers did ${name} mean?`,
    lockAnswer: "Lock our answer",
    none: "None",
    codeWas: "The code was",
    intercepted: (team: string) => `${team} intercepted`,
    interceptGood: "Intercepted. Gold token.",
    interceptBad: "Missed.",
    decoded: (team: string) => `${team} decoded`,
    decodeGood: "Message received.",
    decodeBad: "Miscommunication. Dark token.",
    overEyebrow: "Ciphers broken",
    drawTitle: "A perfect draw",
    interceptsOf: (team: string) => `${team} intercepts`,
    secretWords: "The secret words",
    transmissions: "Every transmission",
    roundShort: (n: number) => `R${n}`,
    interceptedAria: "Intercepted",
    missAria: "Miscommunication",
    rematch: "New words, same teams",
    hint: "4 to 12",
    ready: (n: number) => `${n} players ready`,
    length: "Rounds",
    interceptFrom: "Interceptions from",
    roundN: (n: number) => `Round ${n}`,
    handoff: (round: number, team: string) => `Round ${round} · ${team} Encoder`,
    onlyYou: (name: string) => `Only ${name} looks at the next screen.`,
    seeCode: "Hold to see the code",
    dealing: "Sealing the ciphers",
  },
  id: {
    tokens: (n: number, kind: "intercept" | "miss") => `${n} dari 2 ${kind === "intercept" ? "sadapan" : "salah paham"}`,
    wordsEyebrow: "Kata rahasia",
    gather: (team: string) => `${team}, kumpul`,
    teamOnly: (other: string) => `${other}, jangan lihat.`,
    seeWords: "Tahan untuk melihat kata",
    yourWords: "Empat katamu",
    hideContinue: "Tutup dan lanjut",
    encoder: (team: string) => `Penyandi ${team}`,
    yourCode: (name: string) => `${name}, ini kodemu`,
    perDigit: "Satu petunjuk per angka, berurutan",
    pointsTo: (word: string) => `Untuk ${word}`,
    clueN: (n: number) => `Petunjuk ${n}`,
    clueFor: (d: number) => `Petunjuk untuk angka ${d}`,
    errEmpty: "Tulis petunjuk.",
    errSame: "Jangan pakai katanya.",
    errWord: "Jangan pakai kata timmu.",
    share: "Bagikan petunjuk",
    interception: "Penyadapan",
    crack: (team: string) => `${team}, pecahkan kode lawan`,
    silent: (team: string) => `${team} diam dulu.`,
    lockIntercept: "Kunci sadapan",
    locked: "Sadapan terkunci",
    decode: "Pecahkan",
    decodeTitle: (team: string) => `${team}, pecahkan petunjukmu`,
    decodeMsg: (other: string, name: string) => `${other}, jangan lihat. ${name} tetap diam.`,
    holdDecode: "Tahan untuk memecahkan",
    decodes: (team: string) => `${team} memecahkan`,
    whichNumbers: (name: string) => `Angka mana yang dimaksud ${name}?`,
    lockAnswer: "Kunci jawaban",
    none: "Tidak ada",
    codeWas: "Kodenya adalah",
    intercepted: (team: string) => `Sadapan ${team}`,
    interceptGood: "Tersadap. Token emas.",
    interceptBad: "Meleset.",
    decoded: (team: string) => `Jawaban ${team}`,
    decodeGood: "Pesan diterima.",
    decodeBad: "Salah paham. Token gelap.",
    overEyebrow: "Sandi terpecahkan",
    drawTitle: "Seri sempurna",
    interceptsOf: (team: string) => `Sadapan ${team}`,
    secretWords: "Kata rahasia",
    transmissions: "Semua transmisi",
    roundShort: (n: number) => `R${n}`,
    interceptedAria: "Tersadap",
    missAria: "Salah paham",
    rematch: "Kata baru, tim sama",
    hint: "4 sampai 12",
    ready: (n: number) => `${n} pemain siap`,
    length: "Ronde",
    interceptFrom: "Sadapan mulai",
    roundN: (n: number) => `Ronde ${n}`,
    handoff: (round: number, team: string) => `Ronde ${round} · Penyandi ${team}`,
    onlyYou: (name: string) => `Hanya ${name} yang boleh melihat layar berikutnya.`,
    seeCode: "Tahan untuk melihat kode",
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

const teamText = (t: Team) => (t === "red" ? "text-red-team" : "text-blue-team");
const teamBorder = (t: Team) => (t === "red" ? "border-red-team/40 bg-red-deep/20" : "border-blue-team/40 bg-blue-deep/20");

/* ------------------------------------------------------------------ */
/* Small pieces                                                        */
/* ------------------------------------------------------------------ */

function Tokens({ count, kind }: { count: number; kind: "intercept" | "miss" }) {
  const t = useCopy(COPY);
  return (
    <span className="flex gap-1" aria-label={t.tokens(count, kind)}>
      {[0, 1].map((i) => (
        <motion.span
          key={i}
          className={`flex h-5 w-5 items-center justify-center rounded-full border sm:h-6 sm:w-6 ${
            i < count
              ? kind === "intercept"
                ? "border-gold bg-gold/30 text-gold shadow-[0_0_12px_-2px_rgba(231,197,138,.8)]"
                : "border-ember bg-[#2a0f12] text-ember shadow-[0_0_12px_-2px_rgba(255,138,76,.6)]"
              : "border-lavender/20 bg-ink/40 text-transparent"
          }`}
          initial={false}
          animate={{ scale: i < count ? [1.5, 1] : 1 }}
        >
          {kind === "intercept" ? <Crosshair className="h-3 w-3 sm:h-3.5 sm:w-3.5" /> : <X className="h-3 w-3 sm:h-3.5 sm:w-3.5" />}
        </motion.span>
      ))}
    </span>
  );
}

function Scoreboard({ state, tour }: { state: PublicCipher; tour?: boolean }) {
  const c = useCopy(COMMON);
  return (
    <div data-tour={tour ? "score" : undefined} className="flex items-stretch justify-between gap-2">
      {TEAMS.map((side) => (
        <div
          key={side}
          className={`flex min-w-0 flex-1 items-center gap-2 rounded-2xl border px-2.5 py-2 sm:flex-none sm:gap-3 sm:px-4 ${teamBorder(side)} ${side === "blue" ? "flex-row-reverse text-right" : ""} ${
            state.currentTeam === side ? "" : "opacity-70"
          }`}
        >
          <svg viewBox="0 0 100 100" className="hidden h-8 w-8 shrink-0 sm:block" aria-hidden>
            <use href={side === "red" ? "#nk-kitsune" : "#nk-wave"} />
          </svg>
          <div className="min-w-0 space-y-1">
            <p className={`font-condensed text-[0.62rem] font-semibold uppercase tracking-[0.2em] ${teamText(side)}`}>{c.team[side]}</p>
            <div className={`flex items-center gap-1.5 sm:gap-2 ${side === "blue" ? "flex-row-reverse" : ""}`}>
              <Tokens count={state.teams[side].interceptions} kind="intercept" />
              <span className="h-4 w-px bg-lavender/20" />
              <Tokens count={state.teams[side].misses} kind="miss" />
            </div>
          </div>
        </div>
      ))}
      <div className="hidden flex-col items-center justify-center px-3 text-center sm:flex">
        <p className="font-condensed text-[0.62rem] uppercase tracking-[0.3em] text-dusk">{c.rounds}</p>
        <p className="font-display text-2xl text-ivory">
          {state.round}
          <span className="text-sm text-dusk">/{state.settings.maxRounds}</span>
        </p>
      </div>
    </div>
  );
}

function WordCards({ words, team, compact = false }: { words: string[]; team: Team; compact?: boolean }) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
      {words.map((w, i) => (
        <motion.div
          key={w}
          className={`relative overflow-hidden rounded-2xl border-2 text-center ${
            team === "red" ? "border-red-team/50 bg-[linear-gradient(160deg,#5a1a35,#2a0c1d)]" : "border-blue-team/50 bg-[linear-gradient(160deg,#173d70,#0b1d3c)]"
          } ${compact ? "px-2 py-2.5" : "px-3 py-6"}`}
          initial={{ rotateY: 90, opacity: 0 }}
          animate={{ rotateY: 0, opacity: 1 }}
          transition={{ delay: 0.1 + i * 0.1, duration: 0.5 }}
        >
          <svg className="absolute inset-0 h-full w-full text-ivory opacity-[0.07]" aria-hidden>
            <rect width="100%" height="100%" fill="url(#nk-asanoha)" />
          </svg>
          <p className={`relative font-display text-gold ${compact ? "text-lg" : "text-3xl"}`}>{i + 1}</p>
          <p className={`relative font-condensed font-bold uppercase tracking-wider text-ivory ${compact ? "text-sm" : "mt-1 text-xl"}`}>{w}</p>
        </motion.div>
      ))}
    </div>
  );
}

function PrivateBadge() {
  const c = useCopy(COMMON);
  return (
    <span className="flex items-center gap-2 rounded-full border border-ember/40 bg-ember/10 px-3 py-1.5 text-xs text-ember">
      <ShieldAlert className="h-3.5 w-3.5" /> {c.privateScreen}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Phases                                                              */
/* ------------------------------------------------------------------ */

function WordsPhase({ state, team, onSeen }: { state: CipherState; team: Team; onSeen: () => void }) {
  const t = useCopy(COPY);
  const c = useCopy(COMMON);
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <>
        <PassScreen
          name={c.team[team]}
          team={team}
          eyebrow={t.wordsEyebrow}
          title={t.gather(c.team[team])}
          message={t.teamOnly(c.team[otherTeam(team)])}
          holdLabel={t.seeWords}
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
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-4 py-8 text-center sm:px-5 sm:py-10">
      <div className="flex justify-center">
        <PrivateBadge />
      </div>
      <p className={`eyebrow mt-6 ${teamText(team)}`}>{c.team[team]}</p>
      <h2 className="mt-2 font-display text-3xl font-semibold sm:text-4xl">{t.yourWords}</h2>
      <div data-tour="words" className="mt-8">
        <WordCards words={state.teams[team].words} team={team} />
      </div>
      <div className="mx-auto mt-8 w-full max-w-sm">
        <GlassButton variant="primary" size="lg" className="w-full" icon={<EyeOff className="h-4 w-4" />} onClick={onSeen}>
          {t.hideContinue}
        </GlassButton>
      </div>
      <TourStage game="cipher" stage="wordsOpen" />
    </div>
  );
}

function EncodeView({
  state,
  onSubmit,
  onHide,
}: {
  state: CipherState;
  onSubmit: (clues: string[]) => void;
  onHide: () => void;
}) {
  const team = state.currentTeam;
  const words = state.teams[team].words;
  const code = state.code ?? [];
  const encoder = currentEncoder(state);
  const t = useCopy(COPY);
  const c = useCopy(COMMON);
  const [clues, setClues] = useState(["", "", ""]);
  const [touched, setTouched] = useState(false);
  const notes = slotNotes(state, team);

  const errors = clues.map((clue, i) => {
    const v = clue.trim();
    if (!v) return t.errEmpty;
    const word = words[code[i] - 1];
    if (word && v.toUpperCase() === word.toUpperCase()) return t.errSame;
    if (words.some((w) => v.toUpperCase().split(/\s+/).includes(w.toUpperCase()))) return t.errWord;
    return null;
  });
  const valid = errors.every((e) => !e);

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-5 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className={`eyebrow ${teamText(team)}`}>{t.encoder(c.teamShort[team])}</p>
          <p className="mt-1 font-display text-2xl text-ivory">{t.yourCode(encoder.name)}</p>
        </div>
        <PrivateBadge />
      </div>

      <div className="mt-5">
        <WordCards words={words} team={team} compact />
      </div>

      <form
        className="panel mt-5 rounded-3xl p-4 sm:p-6"
        onSubmit={(e) => {
          e.preventDefault();
          setTouched(true);
          if (!valid) {
            playSound("wrong");
            return;
          }
          playSound("reveal");
          onSubmit(clues);
        }}
      >
        <p className="font-condensed text-xs font-semibold uppercase tracking-[0.25em] text-lavender">{t.perDigit}</p>
        <div data-tour="code" className="mt-4 space-y-3">
          {code.map((digit, i) => (
            <div key={i}>
              <label className="flex items-center gap-3">
                <motion.span
                  className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-2xl border-2 border-gold/60 bg-gold/10"
                  initial={{ rotateX: 90 }}
                  animate={{ rotateX: 0 }}
                  transition={{ delay: 0.2 + i * 0.15 }}
                >
                  <span className="font-display text-3xl leading-none text-gold">{digit}</span>
                </motion.span>
                <span className="min-w-0 flex-1">
                  <span className="block font-condensed text-[0.7rem] uppercase tracking-[0.2em] text-haze">{t.pointsTo(words[digit - 1])}</span>
                  <input
                    value={clues[i]}
                    maxLength={28}
                    onChange={(e) => setClues((prev) => prev.map((x, j) => (j === i ? e.target.value : x)))}
                    placeholder={t.clueN(i + 1)}
                    aria-label={t.clueFor(digit)}
                    autoComplete="off"
                    enterKeyHint={i < 2 ? "next" : "send"}
                    className="field mt-1"
                    aria-invalid={touched && !!errors[i]}
                  />
                </span>
              </label>
              {touched && errors[i] && <p className="ml-[4.25rem] mt-1 text-xs text-red-team">{errors[i]}</p>}
            </div>
          ))}
        </div>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <GlassButton
            type="submit"
            data-tour="share"
            variant={team === "red" ? "red" : "blue"}
            size="lg"
            className="flex-1"
            sound={false}
            icon={<Send className="h-4 w-4" />}
          >
            {t.share}
          </GlassButton>
          <GlassButton type="button" variant="ghost" size="lg" icon={<EyeOff className="h-4 w-4" />} onClick={onHide}>
            {c.hide}
          </GlassButton>
        </div>
      </form>

      <div className="mt-5">
        <NotesGrid team={team} notes={notes} words={words} />
      </div>
      <TourStage game="cipher" stage="encode" />
    </div>
  );
}

function CluesList({ clues, team, code }: { clues: string[]; team: Team; code?: number[] }) {
  return (
    <ol data-tour="clues" className="grid gap-2 sm:grid-cols-3">
      {clues.map((clue, i) => (
        <motion.li
          key={i}
          className={`flex items-center gap-3 rounded-2xl border px-4 py-3 ${teamBorder(team)}`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.12 }}
        >
          <span className="font-display text-base text-dusk">{i + 1}</span>
          <span className="min-w-0 flex-1 truncate font-display text-lg text-ivory">{clue}</span>
          {code && (
            <motion.span
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-gold/60 bg-gold/15 font-display text-xl text-gold"
              initial={{ rotateY: 90 }}
              animate={{ rotateY: 0 }}
              transition={{ delay: 0.5 + i * 0.25 }}
            >
              {code[i]}
            </motion.span>
          )}
        </motion.li>
      ))}
    </ol>
  );
}

function InterceptView({ state, onLock }: { state: PublicCipher; onLock: (guess: number[]) => void }) {
  const team = state.currentTeam;
  const rival = otherTeam(team);
  const t = useCopy(COPY);
  const c = useCopy(COMMON);
  const [guess, setGuess] = useState<(number | null)[]>([null, null, null]);
  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-5 sm:px-6">
      <Scoreboard state={state} />
      <div className="mt-6 text-center">
        <p className={`eyebrow ${teamText(rival)}`}>{t.interception}</p>
        <h2 className="mt-2 text-balance font-display text-3xl font-semibold">{t.crack(c.team[rival])}</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-haze">{t.silent(c.team[team])}</p>
      </div>
      <div className="mt-6">
        <CluesList clues={state.clues ?? []} team={team} />
      </div>
      <div className="panel mt-5 rounded-3xl p-4 sm:p-6">
        <CodePicker value={guess} onChange={setGuess} clues={state.clues ?? undefined} tone={rival} />
        <GlassButton
          variant={rival === "red" ? "red" : "blue"}
          size="lg"
          className="mt-5 w-full"
          disabled={!isComplete(guess)}
          icon={<Crosshair className="h-4 w-4" />}
          onClick={() => isComplete(guess) && onLock(guess)}
        >
          {t.lockIntercept}
        </GlassButton>
      </div>
      <div className="mt-5">
        <NotesGrid team={team} notes={slotNotes(state, team)} />
      </div>
      <TourStage game="cipher" stage="intercept" />
    </div>
  );
}

function DecodePhase({ state, onLock }: { state: CipherState; onLock: (guess: number[]) => void }) {
  const team = state.currentTeam;
  const encoder = currentEncoder(state);
  const t = useCopy(COPY);
  const c = useCopy(COMMON);
  const [open, setOpen] = useState(false);
  const [guess, setGuess] = useState<(number | null)[]>([null, null, null]);
  if (!open) {
    return (
      <PassScreen
        name={c.team[team]}
        team={team}
        eyebrow={canIntercept(state) ? t.locked : t.decode}
        title={t.decodeTitle(c.team[team])}
        message={t.decodeMsg(c.team[otherTeam(team)], encoder.name)}
        holdLabel={t.holdDecode}
        onReveal={() => {
          playSound("reveal");
          setOpen(true);
        }}
      />
    );
  }
  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-5 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className={`eyebrow ${teamText(team)}`}>{t.decodes(c.team[team])}</p>
          <p className="mt-1 font-display text-2xl text-ivory">{t.whichNumbers(encoder.name)}</p>
        </div>
        <PrivateBadge />
      </div>
      <div className="mt-5">
        <WordCards words={state.teams[team].words} team={team} compact />
      </div>
      <div className="panel mt-5 rounded-3xl p-4 sm:p-6">
        <CodePicker value={guess} onChange={setGuess} clues={state.clues ?? undefined} tone={team} />
        <GlassButton
          variant={team === "red" ? "red" : "blue"}
          size="lg"
          className="mt-5 w-full"
          disabled={!isComplete(guess)}
          icon={<KeyRound className="h-4 w-4" />}
          onClick={() => isComplete(guess) && onLock(guess)}
        >
          {t.lockAnswer}
        </GlassButton>
      </div>
      <TourStage game="cipher" stage="decode" />
    </div>
  );
}

function Verdict({ ok, label, guess, good, bad }: { ok: boolean; label: string; guess: number[] | null; good: string; bad: string }) {
  const t = useCopy(COPY);
  return (
    <motion.div
      className={`flex items-center gap-3 rounded-2xl border px-4 py-3 ${ok ? "border-gold/40 bg-gold/10" : "border-lavender/15 bg-ink/40"}`}
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 1.4 }}
    >
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${ok ? "bg-gold/25 text-gold" : "bg-ink/60 text-haze"}`}>
        {ok ? <Check className="h-5 w-5" /> : <X className="h-5 w-5" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm text-haze">{label}</p>
        <p className="font-display text-lg text-ivory">{ok ? good : bad}</p>
      </div>
      <span className="font-display text-xl tracking-[0.3em] text-ivory">{guess ? guess.join("") : t.none}</span>
    </motion.div>
  );
}

function RevealView({ state, record, onContinue }: { state: PublicCipher; record: CipherRecord; onContinue: () => void }) {
  const team = record.team;
  const rival = otherTeam(team);
  const t = useCopy(COPY);
  const c = useCopy(COMMON);
  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-5 sm:px-6">
      <Scoreboard state={state} tour />
      <div className="mt-6 text-center">
        <p className={`eyebrow ${teamText(team)}`}>
          {c.round(record.round)} · {c.team[team]}
        </p>
        <h2 className="mt-2 font-display text-3xl font-semibold">{t.codeWas}</h2>
        <div className="mt-4 flex justify-center gap-3">
          {record.code.map((d, i) => (
            <motion.span
              key={i}
              className="flex h-20 w-16 items-center justify-center rounded-2xl border-2 border-gold/70 bg-gradient-to-b from-plum to-ink font-display text-5xl text-gold shadow-[0_0_30px_-8px_rgba(231,197,138,.7)]"
              initial={{ rotateY: 180, opacity: 0 }}
              animate={{ rotateY: 0, opacity: 1 }}
              transition={{ delay: 0.3 + i * 0.25, duration: 0.6 }}
            >
              {d}
            </motion.span>
          ))}
        </div>
      </div>
      <div className="mt-6">
        <CluesList clues={record.clues} team={team} code={record.code} />
      </div>
      <div className="mt-5 space-y-2">
        {record.intercept && (
          <Verdict
            ok={record.intercepted}
            label={t.intercepted(c.team[rival])}
            guess={record.intercept}
            good={t.interceptGood}
            bad={t.interceptBad}
          />
        )}
        <Verdict
          ok={record.decoded}
          label={t.decoded(c.team[team])}
          guess={record.decode}
          good={t.decodeGood}
          bad={t.decodeBad}
        />
      </div>
      <motion.div className="mt-8" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.8 }}>
        <GlassButton variant="primary" size="lg" className="w-full" sound="turn" onClick={onContinue}>
          {c.continue}
        </GlassButton>
      </motion.div>
      <TourStage game="cipher" stage="reveal" />
    </div>
  );
}

function CipherResults({
  state,
  onRematch,
  onLobby,
  onDashboard,
}: {
  state: CipherState;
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
  const duration = Math.round(((state.endedAt ?? state.startedAt) - state.startedAt) / 1000);
  return (
    <div className="relative mx-auto w-full max-w-4xl px-4 pb-[calc(env(safe-area-inset-bottom)+40px)] pt-6 sm:px-8 sm:pt-10">
      <ResultsHero
        tone={winner === "draw" ? "gold" : winner}
        emblem={
          winner === "draw" ? (
            <Scroll className="h-12 w-12 text-gold" />
          ) : (
            <svg viewBox="0 0 100 100" className="h-20 w-20" aria-hidden>
              <use href={winner === "red" ? "#nk-kitsune" : "#nk-wave"} />
            </svg>
          )
        }
        eyebrow={t.overEyebrow}
        title={winner === "draw" ? t.drawTitle : c.wins(c.team[winner])}
        titleClass={winner === "draw" ? "text-gold" : teamText(winner)}
        subtitle={cipherReasonText(reason, winner, lang)}
      />
      <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat icon={<Sparkles className="h-5 w-5" />} label={c.rounds} value={state.round} />
        <Stat icon={<Scroll className="h-5 w-5" />} label={c.time} value={formatDuration(duration)} />
        <Stat icon={<Crosshair className="h-5 w-5" />} label={t.interceptsOf(c.teamShort.red)} value={state.teams.red.interceptions} />
        <Stat icon={<Crosshair className="h-5 w-5" />} label={t.interceptsOf(c.teamShort.blue)} value={state.teams.blue.interceptions} />
      </div>
      <ResultsSection title={t.secretWords}>
        <div className="grid gap-4 sm:grid-cols-2">
          {TEAMS.map((side) => (
            <div key={side}>
              <p className={`mb-2 font-condensed text-xs font-semibold uppercase tracking-[0.25em] ${teamText(side)}`}>
                {c.team[side]}: {teamMembers(state, side).map((p) => p.name).join(", ")}
              </p>
              <WordCards words={state.teams[side].words} team={side} compact />
            </div>
          ))}
        </div>
      </ResultsSection>
      <ResultsSection title={t.transmissions}>
        <ol className="space-y-2">
          {state.records.map((r, i) => (
            <li key={i} className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border border-lavender/10 bg-ink/40 px-4 py-2.5 text-sm">
              <span className={`font-condensed text-xs uppercase tracking-[0.2em] ${teamText(r.team)}`}>{t.roundShort(r.round)}</span>
              <span className="min-w-0 flex-1 text-ivory">{r.clues.join(" / ")}</span>
              <span className="font-display tracking-[0.25em] text-gold">{r.code.join("")}</span>
              {r.intercepted && <Crosshair className="h-4 w-4 text-gold" aria-label={t.interceptedAria} />}
              {!r.decoded && <X className="h-4 w-4 text-ember" aria-label={t.missAria} />}
            </li>
          ))}
        </ol>
      </ResultsSection>
      <ResultsActions onRematch={onRematch} onLobby={onLobby} onDashboard={onDashboard} rematchLabel={t.rematch} />
    </div>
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
    if (!state || state.phase.kind !== "over") return;
    const { winner, reason } = state.phase;
    recordGame({
      id: state.id,
      game: "cipher",
      at: state.endedAt ?? Date.now(),
      durationSec: Math.round(((state.endedAt ?? state.startedAt) - state.startedAt) / 1000),
      winnerLabel: winner === "draw" ? "Draw" : TEAM_LABEL[winner],
      winnerTeam: winner === "draw" ? null : winner,
      winnerKey: winner,
      outcome: { code: "cipher", reason, winner },
      players: state.players.map((p) => p.name),
      winners: winner === "draw" ? [] : state.players.filter((p) => p.team === winner).map((p) => p.name),
      summary: cipherReasonText(reason, winner, "en"),
    });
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
        settings={
          <>
            <Field label={t.length}>
              <Segmented
                label={t.length}
                value={lobby.settings.maxRounds}
                onChange={(v) => setLobby({ ...lobby, settings: { ...lobby.settings, maxRounds: v } })}
                options={[
                  { value: 6, label: "6" },
                  { value: 8, label: "8" },
                  { value: 10, label: "10" },
                ]}
              />
            </Field>
            <Field label={t.interceptFrom}>
              <Segmented
                label={t.interceptFrom}
                value={lobby.settings.interceptFrom}
                onChange={(v) => setLobby({ ...lobby, settings: { ...lobby.settings, interceptFrom: v } })}
                options={[
                  { value: 1, label: t.roundN(1) },
                  { value: 2, label: t.roundN(2) },
                ]}
              />
            </Field>
          </>
        }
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
              eyebrow={t.handoff(state.round, c.teamShort[state.currentTeam])}
              message={t.onlyYou(enc.name)}
              holdLabel={t.seeCode}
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
            state={state}
            onSubmit={(clues) => dispatch({ type: "submitClues", clues })}
            onHide={() => dispatch({ type: "closeEncode" })}
          />
        );
        break;
      case "intercept":
        key = `intercept-${state.round}-${state.currentTeam}`;
        tint = otherTeam(state.currentTeam);
        screen = <InterceptView state={publicCipher(state)} onLock={(guess) => dispatch({ type: "intercept", guess })} />;
        break;
      case "decode":
        key = `decode-${state.round}-${state.currentTeam}`;
        screen = <DecodePhase state={state} onLock={(guess) => dispatch({ type: "decode", guess })} />;
        break;
      case "reveal": {
        const record = state.phase.record;
        key = `reveal-${state.round}-${state.currentTeam}`;
        screen = (
          <RevealView
            state={publicCipher(state)}
            record={record}
            onContinue={() => {
              const next = cipherReducer(state, { type: "continue", now: Date.now() });
              if (next.phase.kind === "over") playSound(next.phase.winner === "draw" ? "score" : "victory");
              dispatch({ type: "continue", now: Date.now() });
            }}
          />
        );
        break;
      }
      default:
        key = `over-${state.id}`;
        screen = (
          <CipherResults
            state={state}
            onRematch={() => launch(lobby.players, state.settings)}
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
    <GameShell game="cipher" tint={tint} inProgress={!!state && phase !== "over"} onQuit={clear}>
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
