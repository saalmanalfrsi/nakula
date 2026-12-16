"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { DealOverlay } from "@/components/game/DealOverlay";
import { GameShell } from "@/components/game/GameShell";
import { LobbyFrame } from "@/components/game/LobbyFrame";
import { PassScreen } from "@/components/game/PassScreen";
import { ResultsActions, ResultsHero, ResultsSection, Stats, useDuration } from "@/components/game/ResultsParts";
import { defaultRoster, RosterEditor } from "@/components/game/RosterEditor";
import { useGameSession, usePersistentState } from "@/components/game/useGameSession";
import { useLater } from "@/components/game/useLater";
import { useGate } from "@/components/transitions/Gate";
import { TourStage } from "@/components/tour/Tour";
import { Field, Segmented } from "@/components/ui/controls";
import { PlateButton } from "@/components/ui/PlateButton";
import { defineCopy, getLang, useCopy, useLang } from "@/lib/i18n";
import { cryptoRng } from "@/lib/random";
import { cipherReasonText } from "@/lib/records";
import { playSound } from "@/lib/sound";
import { recordGame } from "@/lib/stats";
import { COMMON } from "@/lib/strings";
import { useCloseWhenHidden } from "@/lib/useCloseWhenHidden";
import { pickFresh } from "@/lib/games/fresh";
import { SIGILS_BY_LANG } from "@/lib/games/words";
import { finalizeNames, otherTeam, TEAM_LABEL, TEAMS, validateTeams, type RosterPlayer, type Team } from "@/lib/games/teams";
import {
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
import { ClueText, CodePicker, isComplete } from "./CodePicker";
import { Drum } from "./Drum";
import { NotesGrid } from "./Notes";

interface CipherLobby {
  players: RosterPlayer[];
  settings: CipherSettings;
}

const COPY = defineCopy({
  en: {
    tokens: (n: number, kind: "intercept" | "miss") => `${n} of 2 ${kind === "intercept" ? "interceptions" : "misses"}`,
    gather: (team: string) => `${team}, gather round`,
    teamOnly: (other: string) => `${other}, look away.`,
    seeWords: "Hold to see your words",
    yourWords: "Your four words",
    hideContinue: "Hide and continue",
    yourCode: (name: string) => `${name}, here is your code`,
    clueN: (n: number) => `Clue ${n}`,
    clueFor: (d: number) => `Clue for digit ${d}`,
    errEmpty: "Write a clue.",
    errSame: "Not the word itself.",
    errWord: "Don't use your words.",
    share: "Share the clues",
    crack: (team: string) => `${team}, crack their code`,
    silent: (team: string) => `${team} stays silent.`,
    lockIntercept: "Lock interception",
    decodeTitle: (team: string) => `${team}, decode your clues`,
    decodeMsg: (other: string, name: string) => `${other}, look away. ${name} stays silent.`,
    holdDecode: "Hold to decode",
    whichNumbers: (name: string) => `Which numbers did ${name} mean?`,
    lockAnswer: "Lock our answer",
    none: "None",
    codeWas: "The code was",
    intercepted: (team: string) => `${team} listened in`,
    interceptGood: "Intercepted",
    interceptBad: "Not quite",
    decoded: (team: string) => `${team} answered`,
    decodeGood: "Message received",
    decodeBad: "Misread",
    drawTitle: "A perfect draw",
    interceptsOf: (team: string) => `${team} intercepts`,
    secretWords: "The secret words",
    transmissions: "Every transmission",
    interceptedNote: "intercepted",
    pipIntercept: "Intercepts",
    pipMiss: "Misses",
    missNote: "misread",
    rematch: "New words, same teams",
    hint: "4 to 12",
    ready: (n: number) => `${n} players ready`,
    length: "Rounds",
    interceptFrom: "Interceptions from",
    roundN: (n: number) => `Round ${n}`,
    handoff: (round: number, team: string) => `Round ${round}, ${team} Encoder`,
    seeCode: "Hold to see the code",
    dealing: "Sealing the ciphers",
  },
  id: {
    tokens: (n: number, kind: "intercept" | "miss") => `${n} dari 2 ${kind === "intercept" ? "sadapan" : "salah paham"}`,
    gather: (team: string) => `${team}, kumpul`,
    teamOnly: (other: string) => `${other}, jangan lihat.`,
    seeWords: "Tahan untuk melihat kata",
    yourWords: "Empat katamu",
    hideContinue: "Tutup dan lanjut",
    yourCode: (name: string) => `${name}, ini kodemu`,
    clueN: (n: number) => `Petunjuk ${n}`,
    clueFor: (d: number) => `Petunjuk untuk angka ${d}`,
    errEmpty: "Tulis petunjuk.",
    errSame: "Jangan pakai katanya.",
    errWord: "Jangan pakai kata timmu.",
    share: "Bagikan petunjuk",
    crack: (team: string) => `${team}, pecahkan kode lawan`,
    silent: (team: string) => `${team} diam dulu.`,
    lockIntercept: "Kunci sadapan",
    decodeTitle: (team: string) => `${team}, pecahkan petunjukmu`,
    decodeMsg: (other: string, name: string) => `${other}, jangan lihat. ${name} tetap diam.`,
    holdDecode: "Tahan untuk memecahkan",
    whichNumbers: (name: string) => `Angka mana yang dimaksud ${name}?`,
    lockAnswer: "Kunci jawaban",
    none: "Tidak ada",
    codeWas: "Kodenya adalah",
    intercepted: (team: string) => `Sadapan ${team}`,
    interceptGood: "Tersadap",
    interceptBad: "Meleset",
    decoded: (team: string) => `Jawaban ${team}`,
    decodeGood: "Pesan sampai",
    decodeBad: "Salah paham",
    drawTitle: "Seri sempurna",
    interceptsOf: (team: string) => `Sadapan ${team}`,
    secretWords: "Kata rahasia",
    transmissions: "Semua transmisi",
    interceptedNote: "tersadap",
    pipIntercept: "Sadapan",
    pipMiss: "Salah paham",
    missNote: "salah paham",
    rematch: "Kata baru, tim sama",
    hint: "4 sampai 12",
    ready: (n: number) => `${n} pemain siap`,
    length: "Ronde",
    interceptFrom: "Sadapan mulai",
    roundN: (n: number) => `Ronde ${n}`,
    handoff: (round: number, team: string) => `Ronde ${round}, Penyandi ${team}`,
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

/* ------------------------------------------------------------------ */
/* Small pieces                                                        */
/* ------------------------------------------------------------------ */

/** Two pips per count: gold for interceptions, black for misunderstandings. */
function Pips({ label, count, kind }: { label: string; count: number; kind: "intercept" | "miss" }) {
  const t = useCopy(COPY);
  return (
    <span className="flex items-center justify-between gap-2" aria-label={t.tokens(count, kind)}>
      <span aria-hidden className="whitespace-nowrap text-xs leading-4 sm:text-sm">
        {label}
      </span>
      <span aria-hidden className="flex gap-1">
        {[0, 1].map((i) => (
          <motion.span
            key={i}
            className={`h-3 w-3 rounded-[2px] sm:h-3.5 sm:w-3.5 ${
              i < count ? (kind === "intercept" ? "bg-[#ffd98a]" : "bg-[#14060f]") : "shadow-[inset_0_0_0_1.5px_rgba(246,234,216,.45)]"
            }`}
            initial={false}
            animate={{ scale: i < count ? [1.9, 1] : 1 }}
          />
        ))}
      </span>
    </span>
  );
}

function Scoreboard({ state, tour }: { state: PublicCipher; tour?: boolean }) {
  const t = useCopy(COPY);
  const c = useCopy(COMMON);
  return (
    <div data-tour={tour ? "score" : undefined} className="flex items-stretch gap-2 sm:gap-3">
      {TEAMS.map((side) => (
        <div
          key={side}
          className={`min-w-0 flex-1 rounded-[4px] px-3 py-1.5 text-washi transition-opacity duration-500 sm:px-4 ${side === "red" ? "bg-[#b5344b]" : "order-last bg-[#245a9c]"} ${
            state.currentTeam === side ? "" : "opacity-55"
          }`}
        >
          <p className="text-sm font-bold sm:text-base">{c.teamShort[side]}</p>
          <Pips label={t.pipIntercept} count={state.teams[side].interceptions} kind="intercept" />
          <Pips label={t.pipMiss} count={state.teams[side].misses} kind="miss" />
        </div>
      ))}
      <p className="flex shrink-0 flex-col items-center justify-center px-1 text-center">
        <span className="text-xs text-haze sm:text-sm">{c.rounds}</span>
        <span className="whitespace-nowrap font-display text-2xl text-washi">
          {state.round}
          <span className="text-sm text-haze">/{state.settings.maxRounds}</span>
        </span>
      </p>
    </div>
  );
}

/** The team's four numbered words. */
function Sigils({ words, team, large = false }: { words: string[]; team: Team; large?: boolean }) {
  return (
    <div className={`grid grid-cols-2 gap-2 ${large ? "sm:gap-4 short:grid-cols-4 short:gap-2" : "sm:grid-cols-4"}`}>
      {words.map((w, i) => (
        <motion.div
          key={w}
          className={`sigil ${large ? "sigil--large" : ""}`}
          data-team={team}
          initial={{ opacity: 0, y: -24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 200, damping: 17, delay: 0.08 + i * 0.07 }}
        >
          <span className="sigil-no">{i + 1}</span>
          <span className="sigil-word">
            <span style={{ "--len": Math.max(w.length, 4) } as React.CSSProperties}>{w}</span>
          </span>
        </motion.div>
      ))}
    </div>
  );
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
      <h2 className={`font-display text-2xl leading-tight sm:text-3xl ${teamText(team)}`}>{t.yourCode(encoder.name)}</h2>
      <div className="mt-4">
        <Sigils words={words} team={team} />
      </div>

      <form
        className="panel mt-5 p-4 sm:p-6"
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
        <div data-tour="code" className="space-y-4">
          {code.map((digit, i) => (
            <div key={i}>
              <label className="flex items-end gap-3">
                <Drum digit={digit} delay={0.15 + i * 0.18} className="drum--small" />
                <span className="min-w-0 flex-1">
                  <span className="block font-bold text-ivory">{words[digit - 1]}</span>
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
              {touched && errors[i] && <p className="ml-[4.75rem] mt-1 text-sm text-red-team">{errors[i]}</p>}
            </div>
          ))}
        </div>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <PlateButton type="submit" data-tour="share" variant={team} size="lg" className="flex-1" sound={false}>
            {t.share}
          </PlateButton>
          <PlateButton type="button" variant="ghost" size="lg" onClick={onHide}>
            {c.hide}
          </PlateButton>
        </div>
      </form>

      <div className="mt-5">
        <NotesGrid team={team} notes={slotNotes(state, team)} />
      </div>
      <TourStage game="cipher" stage="encode" />
    </div>
  );
}

function InterceptView({ state, onLock }: { state: PublicCipher; onLock: (guess: number[]) => void }) {
  const team = state.currentTeam;
  const rival = otherTeam(team);
  const t = useCopy(COPY);
  const c = useCopy(COMMON);
  const [guess, setGuess] = useState<(number | null)[]>([null, null, null]);
  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-4 sm:px-6">
      <Scoreboard state={state} />
      <div className="mt-6 text-center">
        <h2 className={`text-balance font-display text-3xl leading-tight sm:text-4xl ${teamText(rival)}`}>{t.crack(c.team[rival])}</h2>
        <p className="mt-1.5 text-haze">{t.silent(c.team[team])}</p>
      </div>
      <div className="panel mt-6 p-4 sm:p-6">
        <CodePicker value={guess} onChange={setGuess} clues={state.clues ?? []} />
        <PlateButton variant={rival} size="lg" className="mt-5 w-full" disabled={!isComplete(guess)} onClick={() => isComplete(guess) && onLock(guess)}>
          {t.lockIntercept}
        </PlateButton>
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
  useCloseWhenHidden(open, () => setOpen(false));
  if (!open) {
    return (
      <PassScreen
        name={c.team[team]}
        team={team}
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
      <h2 className={`font-display text-2xl leading-tight sm:text-3xl ${teamText(team)}`}>{t.whichNumbers(encoder.name)}</h2>
      <div className="mt-4">
        <Sigils words={state.teams[team].words} team={team} />
      </div>
      <div className="panel mt-5 p-4 sm:p-6">
        <CodePicker value={guess} onChange={setGuess} clues={state.clues ?? []} />
        <PlateButton variant={team} size="lg" className="mt-5 w-full" disabled={!isComplete(guess)} onClick={() => isComplete(guess) && onLock(guess)}>
          {t.lockAnswer}
        </PlateButton>
      </div>
      <TourStage game="cipher" stage="decode" />
    </div>
  );
}

/** One team's guess against the code. Digits in the right place light up. */
function Verdict({ ok, label, guess, code, good, bad }: { ok: boolean; label: string; guess: number[] | null; code: number[]; good: string; bad: string }) {
  const t = useCopy(COPY);
  return (
    <motion.div
      className="flex items-center justify-between gap-4 border-t border-lavender/20 py-3.5"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 1.5 }}
    >
      <div className="min-w-0">
        <p className="text-sm text-haze">{label}</p>
        <p className={`font-display text-xl leading-tight sm:text-2xl ${ok ? "text-gold" : "text-washi"}`}>{ok ? good : bad}</p>
      </div>
      <p className="flex shrink-0 gap-2.5 font-display text-3xl" aria-label={guess ? guess.join(" ") : t.none}>
        {guess ? (
          guess.map((d, i) => (
            <span key={i} aria-hidden className={d === code[i] ? "text-gold" : "text-dusk line-through decoration-2"}>
              {d}
            </span>
          ))
        ) : (
          <span className="text-lg text-haze">{t.none}</span>
        )}
      </p>
    </motion.div>
  );
}

function RevealView({ state, record, onContinue }: { state: PublicCipher; record: CipherRecord; onContinue: () => void }) {
  const team = record.team;
  const rival = otherTeam(team);
  const t = useCopy(COPY);
  const c = useCopy(COMMON);
  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-4 sm:px-6">
      <Scoreboard state={state} tour />
      <h2 className={`mt-7 text-center font-display text-3xl sm:text-4xl ${teamText(team)}`}>{t.codeWas}</h2>
      <div className="mt-5 grid grid-cols-3 gap-2 sm:gap-4" role="img" aria-label={record.code.map((d, i) => `${record.clues[i]}: ${d}`).join(", ")}>
        {record.code.map((d, i) => (
          <div key={i} className="flex min-w-0 flex-col justify-end gap-2.5">
            <ClueText clue={record.clues[i]} />
            <Drum digit={d} delay={0.35 + i * 0.35} />
          </div>
        ))}
      </div>
      <div className="mt-7 border-b border-lavender/20">
        {record.intercept && (
          <Verdict ok={record.intercepted} label={t.intercepted(c.team[rival])} guess={record.intercept} code={record.code} good={t.interceptGood} bad={t.interceptBad} />
        )}
        <Verdict ok={record.decoded} label={t.decoded(c.team[team])} guess={record.decode} code={record.code} good={t.decodeGood} bad={t.decodeBad} />
      </div>
      <motion.div className="mt-7" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.9 }}>
        <PlateButton variant="primary" size="lg" className="w-full" sound="turn" onClick={onContinue}>
          {c.continue}
        </PlateButton>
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
        emblem={winner === "draw" ? "nk-okina" : winner === "red" ? "nk-kitsune" : "nk-wave"}
        title={winner === "draw" ? t.drawTitle : c.wins(c.team[winner])}
        titleClass={winner === "draw" ? "text-gold" : teamText(winner)}
        subtitle={cipherReasonText(reason, winner, lang)}
      />
      <Stats
        className="mt-10"
        items={[
          { label: c.rounds, value: state.round },
          { label: c.time, value: formatDuration(duration) },
          { label: t.interceptsOf(c.teamShort.red), value: state.teams.red.interceptions },
          { label: t.interceptsOf(c.teamShort.blue), value: state.teams.blue.interceptions },
        ]}
      />
      <ResultsSection title={t.secretWords}>
        <div className="space-y-5">
          {TEAMS.map((side) => (
            <div key={side}>
              <p className="mb-2 text-haze">
                <span className={`font-bold ${teamText(side)}`}>{c.team[side]}</span> {teamMembers(state, side).map((p) => p.name).join(", ")}
              </p>
              <Sigils words={state.teams[side].words} team={side} />
            </div>
          ))}
        </div>
      </ResultsSection>
      <ResultsSection title={t.transmissions}>
        <ol className="border-b border-lavender/15">
          {state.records.map((r, i) => (
            <li key={i} className="flex flex-wrap items-baseline gap-x-4 border-t border-lavender/15 py-3">
              <span className={`font-display text-xl tracking-[0.15em] ${teamText(r.team)}`}>{r.code.join("")}</span>
              <span className="min-w-0 flex-1 text-ivory">{r.clues.join(", ")}</span>
              {(r.intercepted || !r.decoded) && (
                <span className="text-sm font-bold text-gold">{[r.intercepted && t.interceptedNote, !r.decoded && t.missNote].filter(Boolean).join(", ")}</span>
              )}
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
              note={t.handoff(state.round, c.teamShort[state.currentTeam])}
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
