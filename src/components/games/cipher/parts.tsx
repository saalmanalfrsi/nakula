"use client";

import { motion } from "motion/react";
import { useState } from "react";
import { ResultsHero, ResultsSection, Stats, useDuration } from "@/components/game/ResultsParts";
import { Field, Segmented } from "@/components/ui/controls";
import { PlateButton } from "@/components/ui/PlateButton";
import { defineCopy, useCopy, useLang } from "@/lib/i18n";
import { cipherReasonText } from "@/lib/records";
import { playSound } from "@/lib/sound";
import { recordGame } from "@/lib/stats";
import { COMMON } from "@/lib/strings";
import { otherTeam, TEAM_LABEL, TEAMS, type Team } from "@/lib/games/teams";
import { pastCodes, slotNotes, teamMembers, type CipherRecord, type CipherSettings, type CipherState, type PublicCipher } from "@/lib/games/cipher/engine";
import { ClueText, CodePicker, isComplete } from "./CodePicker";
import { Drum } from "./Drum";
import { NotesGrid, PastCodes } from "./Notes";

export const CIPHER_COPY = defineCopy({
  en: {
    tokens: (n: number, kind: "intercept" | "miss") => `${n} of 2 ${kind === "intercept" ? "interceptions" : "misses"}`,
    yourCode: (name: string) => `${name}, here is your code`,
    aloud: "Say three clues out loud, from top to bottom.",
    said: "Said it, hide the code",
    clueN: (n: number) => `Clue ${n}`,
    clueFor: (d: number) => `Clue for digit ${d}`,
    errEmpty: "Write a clue.",
    errSame: "Not the word itself.",
    errWord: "Don't use your words.",
    share: "Share the clues",
    crack: (team: string) => `${team}, crack their code`,
    silent: (team: string) => `${team} stays silent.`,
    lockIntercept: "Lock interception",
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
    missNote: "misread",
    pipIntercept: "Intercepts",
    pipMiss: "Misses",
    length: "Rounds",
    interceptFrom: "Interceptions from",
    roundN: (n: number) => `Round ${n}`,
  },
  id: {
    tokens: (n: number, kind: "intercept" | "miss") => `${n} dari 2 ${kind === "intercept" ? "sadapan" : "salah paham"}`,
    yourCode: (name: string) => `${name}, ini kodemu`,
    aloud: "Ucapkan tiga petunjuk, urut dari atas.",
    said: "Sudah disebut, tutup kode",
    clueN: (n: number) => `Petunjuk ${n}`,
    clueFor: (d: number) => `Petunjuk untuk angka ${d}`,
    errEmpty: "Tulis petunjuk.",
    errSame: "Jangan pakai katanya.",
    errWord: "Jangan pakai kata timmu.",
    share: "Bagikan petunjuk",
    crack: (team: string) => `${team}, pecahkan kode lawan`,
    silent: (team: string) => `${team} diam dulu.`,
    lockIntercept: "Kunci sadapan",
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
    missNote: "salah paham",
    pipIntercept: "Sadapan",
    pipMiss: "Salah paham",
    length: "Ronde",
    interceptFrom: "Sadapan mulai",
    roundN: (n: number) => `Ronde ${n}`,
  },
});

export const teamText = (t: Team) => (t === "red" ? "text-red-team" : "text-blue-team");

export type Guess = (number | null)[];

/* ───────── Small pieces ───────── */

/** Two pips per count: gold for interceptions, black for misunderstandings. */
function Pips({ label, count, kind }: { label: string; count: number; kind: "intercept" | "miss" }) {
  const t = useCopy(CIPHER_COPY);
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

export function Scoreboard({ state, tour }: { state: PublicCipher; tour?: boolean }) {
  const t = useCopy(CIPHER_COPY);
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
export function Sigils({ words, team, large = false }: { words: string[]; team: Team; large?: boolean }) {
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

/** What earlier turns gave away about a team: its clues, or only its codes when clues were spoken. */
export function History({ state, team }: { state: PublicCipher; team: Team }) {
  const notes = slotNotes(state, team);
  return notes.some((n) => n.length) ? <NotesGrid team={team} notes={notes} /> : <PastCodes team={team} codes={pastCodes(state, team)} />;
}

/* ───────── Steps ───────── */

const FRAME = "mx-auto w-full max-w-3xl px-4 pb-[calc(env(safe-area-inset-bottom)+24px)] sm:px-6";

/** Private: the Encoder's code, and three clues typed or said out loud. */
export function EncodeView({
  state,
  words,
  code,
  name,
  spoken = false,
  onSubmit,
  children,
}: {
  state: PublicCipher;
  words: string[];
  code: number[];
  name: string;
  spoken?: boolean;
  onSubmit: (clues: string[]) => void;
  children?: React.ReactNode;
}) {
  const team = state.currentTeam;
  const t = useCopy(CIPHER_COPY);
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

  return (
    <div className={`${FRAME} pt-5`}>
      <h2 className={`font-display text-2xl leading-tight sm:text-3xl ${teamText(team)}`}>{t.yourCode(name)}</h2>
      {!spoken && (
        <div className="mt-4">
          <Sigils words={words} team={team} />
        </div>
      )}

      <form
        className="panel mt-5 p-4 sm:p-6"
        onSubmit={(e) => {
          e.preventDefault();
          setTouched(true);
          if (!spoken && errors.some(Boolean)) {
            playSound("wrong");
            return;
          }
          playSound("reveal");
          onSubmit(clues);
        }}
      >
        <div data-tour="code" className="space-y-4">
          {code.map((digit, i) =>
            spoken ? (
              <p key={i} className="flex items-center gap-4 sm:gap-6">
                <Drum digit={digit} delay={0.15 + i * 0.18} className="drum--small" />
                <span className="min-w-0 flex-1 [container-type:inline-size]">
                  <span className="code-word" style={{ "--len": Math.max(words[digit - 1].length, 6) } as React.CSSProperties}>
                    {words[digit - 1]}
                  </span>
                </span>
              </p>
            ) : (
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
            ),
          )}
        </div>
        {spoken && <p className="mt-6 text-balance text-center text-lg font-bold leading-snug text-ivory">{t.aloud}</p>}
        <PlateButton type="submit" data-tour="share" variant={team} size="lg" className={`w-full ${spoken ? "mt-4" : "mt-6"}`} sound={false}>
          {spoken ? t.said : t.share}
        </PlateButton>
      </form>

      <div className="mt-5">
        <History state={state} team={team} />
      </div>
      {children}
    </div>
  );
}

interface PickProps {
  state: PublicCipher;
  value: Guess;
  onChange: (next: Guess) => void;
  onLock: (guess: number[]) => void;
  children?: React.ReactNode;
}

/** The lock the guessing team turns. */
function PickPanel({ state, value, onChange, onLock, lockLabel, variant }: Omit<PickProps, "children"> & { lockLabel: string; variant: Team }) {
  const t = useCopy(CIPHER_COPY);
  return (
    <div className="panel mt-5 p-4 sm:p-6">
      <CodePicker value={value} onChange={onChange} clues={(state.clues ?? ["", "", ""]).map((clue, i) => clue || t.clueN(i + 1))} />
      <PlateButton variant={variant} size="lg" className="mt-5 w-full" disabled={!isComplete(value)} onClick={() => isComplete(value) && onLock(value)}>
        {lockLabel}
      </PlateButton>
    </div>
  );
}

/** The rivals try to read the code. */
export function InterceptView({ children, ...pick }: PickProps) {
  const team = pick.state.currentTeam;
  const rival = otherTeam(team);
  const t = useCopy(CIPHER_COPY);
  const c = useCopy(COMMON);
  return (
    <div className={`${FRAME} pt-4`}>
      <Scoreboard state={pick.state} />
      <div className="mt-6 text-center">
        <h2 className={`text-balance font-display text-3xl leading-tight sm:text-4xl ${teamText(rival)}`}>{t.crack(c.team[rival])}</h2>
        <p className="mt-1.5 text-haze">{t.silent(c.team[team])}</p>
      </div>
      <PickPanel {...pick} variant={rival} lockLabel={t.lockIntercept} />
      <div className="mt-5">
        <History state={pick.state} team={team} />
      </div>
      {children}
    </div>
  );
}

/** Private to the Encoder's team: their words beside the lock. */
export function DecodeView({ words, name, children, ...pick }: PickProps & { words: string[]; name: string }) {
  const team = pick.state.currentTeam;
  const t = useCopy(CIPHER_COPY);
  return (
    <div className={`${FRAME} pt-5`}>
      <h2 className={`font-display text-2xl leading-tight sm:text-3xl ${teamText(team)}`}>{t.whichNumbers(name)}</h2>
      <div className="mt-4">
        <Sigils words={words} team={team} />
      </div>
      <PickPanel {...pick} variant={team} lockLabel={t.lockAnswer} />
      {children}
    </div>
  );
}

/** One team's guess against the code. Digits in the right place light up. */
function Verdict({ ok, label, guess, code, good, bad }: { ok: boolean; label: string; guess: number[] | null; code: number[]; good: string; bad: string }) {
  const t = useCopy(CIPHER_COPY);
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

export function RevealView({ state, record, children }: { state: PublicCipher; record: CipherRecord; children: React.ReactNode }) {
  const team = record.team;
  const t = useCopy(CIPHER_COPY);
  const c = useCopy(COMMON);
  const clue = (i: number) => record.clues[i] || t.clueN(i + 1);
  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-4 sm:px-6">
      <Scoreboard state={state} tour />
      <h2 className={`mt-7 text-center font-display text-3xl sm:text-4xl ${teamText(team)}`}>{t.codeWas}</h2>
      <div className="mt-5 grid grid-cols-3 gap-2 sm:gap-4" role="img" aria-label={record.code.map((d, i) => `${clue(i)}: ${d}`).join(", ")}>
        {record.code.map((d, i) => (
          <div key={i} className="flex min-w-0 flex-col justify-end gap-2.5">
            <ClueText clue={clue(i)} />
            <Drum digit={d} delay={0.35 + i * 0.35} />
          </div>
        ))}
      </div>
      <div className="mt-7 border-b border-lavender/20">
        {record.intercept && (
          <Verdict ok={record.intercepted} label={t.intercepted(c.team[otherTeam(team)])} guess={record.intercept} code={record.code} good={t.interceptGood} bad={t.interceptBad} />
        )}
        <Verdict ok={record.decoded} label={t.decoded(c.team[team])} guess={record.decode} code={record.code} good={t.decodeGood} bad={t.decodeBad} />
      </div>
      <motion.div className="mt-7" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.9 }}>
        {children}
      </motion.div>
    </div>
  );
}

export function CipherResults({ state, children }: { state: CipherState; children: React.ReactNode }) {
  const t = useCopy(CIPHER_COPY);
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
          {state.records.map((r, i) => {
            const notes = [r.intercepted && t.interceptedNote, !r.decoded && t.missNote].filter(Boolean).join(", ");
            // Spoken clues leave no trace, so the words behind the code stand in for them.
            const said = r.clues.some(Boolean) ? r.clues : r.code.map((d) => state.teams[r.team].words[d - 1]);
            return (
              <li key={i} className="flex flex-wrap items-baseline gap-x-4 border-t border-lavender/15 py-3">
                <span className={`font-display text-xl tracking-[0.15em] ${teamText(r.team)}`}>{r.code.join("")}</span>
                <span className="min-w-0 flex-1 text-ivory">{said.join(", ")}</span>
                {notes && <span className="text-sm font-bold text-gold">{notes}</span>}
              </li>
            );
          })}
        </ol>
      </ResultsSection>
      {children}
    </div>
  );
}

/** The rules a table can change, shared by both ways of playing. */
export function CipherSettingsFields({ settings, onChange }: { settings: CipherSettings; onChange: (next: CipherSettings) => void }) {
  const t = useCopy(CIPHER_COPY);
  return (
    <>
      <Field label={t.length}>
        <Segmented
          label={t.length}
          value={settings.maxRounds}
          onChange={(v) => onChange({ ...settings, maxRounds: v })}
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
          value={settings.interceptFrom}
          onChange={(v) => onChange({ ...settings, interceptFrom: v })}
          options={[
            { value: 1, label: t.roundN(1) },
            { value: 2, label: t.roundN(2) },
          ]}
        />
      </Field>
    </>
  );
}

/** Saves a finished game on this device. Counted once, however often it is called. */
export function recordCipher(state: CipherState): void {
  if (state.phase.kind !== "over") return;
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
}
