"use client";

import { AnimatePresence, motion } from "motion/react";
import { Check, Crosshair, EyeOff, KeyRound, Scroll, Send, ShieldAlert, Sparkles, X } from "lucide-react";
import { useEffect, useState } from "react";
import { DealOverlay } from "@/components/game/DealOverlay";
import { GameShell } from "@/components/game/GameShell";
import { LobbyFrame } from "@/components/game/LobbyFrame";
import { PassScreen } from "@/components/game/PassScreen";
import { formatDuration, ResultsActions, ResultsHero, ResultsSection, Stat } from "@/components/game/ResultsParts";
import { defaultRoster, RosterEditor } from "@/components/game/RosterEditor";
import { useGameSession, usePersistentState } from "@/components/game/useGameSession";
import { useLater } from "@/components/game/useLater";
import { useGate } from "@/components/transitions/Gate";
import { Field, Segmented } from "@/components/ui/controls";
import { GlassButton } from "@/components/ui/GlassButton";
import { cryptoRng } from "@/lib/random";
import { playSound } from "@/lib/sound";
import { recordGame } from "@/lib/stats";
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
  return (
    <span className="flex gap-1" aria-label={`${count} of 2 ${kind === "intercept" ? "interceptions" : "miscommunications"}`}>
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

function Scoreboard({ state }: { state: PublicCipher }) {
  return (
    <div className="flex items-stretch justify-between gap-2">
      {TEAMS.map((t) => (
        <div
          key={t}
          className={`flex min-w-0 flex-1 items-center gap-2 rounded-2xl border px-2.5 py-2 sm:flex-none sm:gap-3 sm:px-4 ${teamBorder(t)} ${t === "blue" ? "flex-row-reverse text-right" : ""} ${
            state.currentTeam === t ? "" : "opacity-70"
          }`}
        >
          <svg viewBox="0 0 100 100" className="hidden h-8 w-8 shrink-0 sm:block" aria-hidden>
            <use href={t === "red" ? "#nk-kitsune" : "#nk-wave"} />
          </svg>
          <div className="min-w-0 space-y-1">
            <p className={`font-condensed text-[0.62rem] font-semibold uppercase tracking-[0.2em] ${teamText(t)}`}>{TEAM_LABEL[t]}</p>
            <div className={`flex items-center gap-1.5 sm:gap-2 ${t === "blue" ? "flex-row-reverse" : ""}`}>
              <Tokens count={state.teams[t].interceptions} kind="intercept" />
              <span className="h-4 w-px bg-lavender/20" />
              <Tokens count={state.teams[t].misses} kind="miss" />
            </div>
          </div>
        </div>
      ))}
      <div className="hidden flex-col items-center justify-center px-3 text-center sm:flex">
        <p className="font-condensed text-[0.62rem] uppercase tracking-[0.3em] text-dusk">Round</p>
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
  return (
    <span className="flex items-center gap-2 rounded-full border border-ember/40 bg-ember/10 px-3 py-1.5 text-xs text-ember">
      <ShieldAlert className="h-3.5 w-3.5" /> Private screen
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Phases                                                              */
/* ------------------------------------------------------------------ */

function WordsPhase({ state, team, onSeen }: { state: CipherState; team: Team; onSeen: () => void }) {
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <PassScreen
        name={TEAM_LABEL[team]}
        team={team}
        eyebrow={team === state.startingTeam ? "Secret words, first team" : "Secret words, second team"}
        title={`${TEAM_LABEL[team]}, gather round`}
        message={`${TEAM_LABEL[otherTeam(team)]}, look away. Only ${TEAM_LABEL[team]} may see its four secret words.`}
        holdLabel="Hold to see your words"
        onReveal={() => {
          playSound("reveal");
          setOpen(true);
        }}
      />
    );
  }
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-5 py-10 text-center">
      <div className="flex justify-center">
        <PrivateBadge />
      </div>
      <p className={`eyebrow mt-6 ${teamText(team)}`}>{TEAM_LABEL[team]}</p>
      <h2 className="mt-2 font-display text-3xl font-semibold sm:text-4xl">Your four sigils</h2>
      <p className="mx-auto mt-3 max-w-md text-haze">Each word has a number. Codes point to these numbers, so remember which word sits where.</p>
      <div className="mt-8">
        <WordCards words={state.teams[team].words} team={team} />
      </div>
      <p className="mt-6 text-sm text-dusk">Your words return on your private screens whenever you encode or decode.</p>
      <div className="mx-auto mt-8 w-full max-w-sm">
        <GlassButton variant="primary" size="lg" className="w-full" icon={<EyeOff className="h-4 w-4" />} onClick={onSeen}>
          Hide and continue
        </GlassButton>
      </div>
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
  const [clues, setClues] = useState(["", "", ""]);
  const [touched, setTouched] = useState(false);
  const notes = slotNotes(state, team);

  const errors = clues.map((c, i) => {
    const v = c.trim();
    if (!v) return "Write a clue.";
    const word = words[code[i] - 1];
    if (word && v.toUpperCase() === word.toUpperCase()) return "The clue cannot be the word itself.";
    if (words.some((w) => v.toUpperCase().split(/\s+/).includes(w.toUpperCase()))) return "Do not use any of your words.";
    return null;
  });
  const valid = errors.every((e) => !e);

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-5 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className={`eyebrow ${teamText(team)}`}>{TEAM_LABEL[team]} Encoder</p>
          <p className="mt-1 font-display text-2xl text-ivory">{encoder.name}, here is your code</p>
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
        <p className="font-condensed text-xs font-semibold uppercase tracking-[0.25em] text-lavender">Give one clue per digit, in order</p>
        <div className="mt-4 space-y-3">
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
                  <span className="block font-condensed text-[0.7rem] uppercase tracking-[0.2em] text-haze">Points to {words[digit - 1]}</span>
                  <input
                    value={clues[i]}
                    maxLength={28}
                    onChange={(e) => setClues((c) => c.map((x, j) => (j === i ? e.target.value : x)))}
                    placeholder={`Clue ${i + 1}`}
                    aria-label={`Clue for digit ${digit}`}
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
          <GlassButton type="submit" variant={team === "red" ? "red" : "blue"} size="lg" className="flex-1" sound={false} icon={<Send className="h-4 w-4" />}>
            Share the clues
          </GlassButton>
          <GlassButton type="button" variant="ghost" size="lg" icon={<EyeOff className="h-4 w-4" />} onClick={onHide}>
            Hide
          </GlassButton>
        </div>
        <p className="mt-3 text-center text-xs text-dusk">Read the clues aloud after sharing. Sharing hides your code at once.</p>
      </form>

      <div className="mt-5">
        <NotesGrid team={team} notes={notes} words={words} />
      </div>
    </div>
  );
}

function CluesList({ clues, team, code }: { clues: string[]; team: Team; code?: number[] }) {
  return (
    <ol className="grid gap-2 sm:grid-cols-3">
      {clues.map((c, i) => (
        <motion.li
          key={i}
          className={`flex items-center gap-3 rounded-2xl border px-4 py-3 ${teamBorder(team)}`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.12 }}
        >
          <span className="font-condensed text-xs uppercase tracking-[0.2em] text-dusk">{["First", "Second", "Third"][i]}</span>
          <span className="min-w-0 flex-1 truncate font-display text-lg text-ivory">{c}</span>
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
  const [guess, setGuess] = useState<(number | null)[]>([null, null, null]);
  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-5 sm:px-6">
      <Scoreboard state={state} />
      <div className="mt-6 text-center">
        <p className={`eyebrow ${teamText(rival)}`}>Interception</p>
        <h2 className="mt-2 font-display text-3xl font-semibold">{TEAM_LABEL[rival]}, crack their code</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-haze">
          {TEAM_LABEL[team]} stays silent. Study the clues and their old notes, then choose the code you believe they were given.
        </p>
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
          Lock interception
        </GlassButton>
      </div>
      <div className="mt-5">
        <NotesGrid team={team} notes={slotNotes(state, team)} />
      </div>
    </div>
  );
}

function DecodePhase({ state, onLock }: { state: CipherState; onLock: (guess: number[]) => void }) {
  const team = state.currentTeam;
  const encoder = currentEncoder(state);
  const [open, setOpen] = useState(false);
  const [guess, setGuess] = useState<(number | null)[]>([null, null, null]);
  if (!open) {
    return (
      <PassScreen
        name={TEAM_LABEL[team]}
        team={team}
        eyebrow={canIntercept(state) ? "Interception locked" : "Decode"}
        title={`${TEAM_LABEL[team]}, decode your clues`}
        message={`${TEAM_LABEL[otherTeam(team)]}, look away. ${encoder.name} stays silent while the team decides.`}
        holdLabel="Hold to decode"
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
          <p className={`eyebrow ${teamText(team)}`}>{TEAM_LABEL[team]} decodes</p>
          <p className="mt-1 font-display text-2xl text-ivory">Which numbers did {encoder.name} mean?</p>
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
          Lock our answer
        </GlassButton>
      </div>
    </div>
  );
}

function Verdict({ ok, label, guess, good, bad }: { ok: boolean; label: string; guess: number[] | null; good: string; bad: string }) {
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
      <span className="font-display text-xl tracking-[0.3em] text-ivory">{guess ? guess.join("") : "None"}</span>
    </motion.div>
  );
}

function RevealView({ state, record, onContinue }: { state: PublicCipher; record: CipherRecord; onContinue: () => void }) {
  const team = record.team;
  const rival = otherTeam(team);
  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-5 sm:px-6">
      <Scoreboard state={state} />
      <div className="mt-6 text-center">
        <p className={`eyebrow ${teamText(team)}`}>
          Round {record.round} · {TEAM_LABEL[team]}
        </p>
        <h2 className="mt-2 font-display text-3xl font-semibold">The code was</h2>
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
            label={`${TEAM_LABEL[rival]} intercepted`}
            guess={record.intercept}
            good="Intercepted. They earn a gold token."
            bad="The interception missed."
          />
        )}
        <Verdict
          ok={record.decoded}
          label={`${TEAM_LABEL[team]} decoded`}
          guess={record.decode}
          good="Message received."
          bad="Miscommunication. They take a dark token."
        />
      </div>
      <motion.div className="mt-8" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.8 }}>
        <GlassButton variant="primary" size="lg" className="w-full" sound="turn" onClick={onContinue}>
          Continue
        </GlassButton>
      </motion.div>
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
        eyebrow="The ciphers are broken"
        title={winner === "draw" ? "A perfect draw" : `${TEAM_LABEL[winner]} wins`}
        titleClass={winner === "draw" ? "text-gold" : teamText(winner)}
        subtitle={reason}
      />
      <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat icon={<Sparkles className="h-5 w-5" />} label="Rounds" value={state.round} />
        <Stat icon={<Scroll className="h-5 w-5" />} label="Time" value={formatDuration(duration)} />
        <Stat icon={<Crosshair className="h-5 w-5" />} label="Red intercepts" value={state.teams.red.interceptions} />
        <Stat icon={<Crosshair className="h-5 w-5" />} label="Blue intercepts" value={state.teams.blue.interceptions} />
      </div>
      <ResultsSection title="The secret words">
        <div className="grid gap-4 sm:grid-cols-2">
          {TEAMS.map((t) => (
            <div key={t}>
              <p className={`mb-2 font-condensed text-xs font-semibold uppercase tracking-[0.25em] ${teamText(t)}`}>
                {TEAM_LABEL[t]}: {teamMembers(state, t).map((p) => p.name).join(", ")}
              </p>
              <WordCards words={state.teams[t].words} team={t} compact />
            </div>
          ))}
        </div>
      </ResultsSection>
      <ResultsSection title="Every transmission">
        <ol className="space-y-2">
          {state.records.map((r, i) => (
            <li key={i} className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border border-lavender/10 bg-ink/40 px-4 py-2.5 text-sm">
              <span className={`font-condensed text-xs uppercase tracking-[0.2em] ${teamText(r.team)}`}>R{r.round}</span>
              <span className="min-w-0 flex-1 text-ivory">{r.clues.join(" / ")}</span>
              <span className="font-display tracking-[0.25em] text-gold">{r.code.join("")}</span>
              {r.intercepted && <Crosshair className="h-4 w-4 text-gold" aria-label="Intercepted" />}
              {!r.decoded && <X className="h-4 w-4 text-ember" aria-label="Miscommunication" />}
            </li>
          ))}
        </ol>
      </ResultsSection>
      <ResultsActions onRematch={onRematch} onLobby={onLobby} onDashboard={onDashboard} rematchLabel="New words, same teams" />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* App                                                                 */
/* ------------------------------------------------------------------ */

export function CipherApp() {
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
      const players = finalizeNames(roster).map((p) => ({ id: p.id, name: p.name, team: p.team }));
      start(createCipher({ players, settings, rng: cryptoRng(), now: Date.now() }));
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
      players: state.players.map((p) => p.name),
      winners: winner === "draw" ? [] : state.players.filter((p) => p.team === winner).map((p) => p.name),
      summary: reason,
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
    screen = (
      <LobbyFrame
        gameId="cipher"
        playersHint="4 to 12 players"
        footnote="Tap a team badge to switch teams. The Encoder role rotates through each team automatically."
        error={validateTeams(lobby.players)}
        ready={`${lobby.players.length} players ready. Two teams, eight secret words.`}
        onStart={() => launch(lobby.players, lobby.settings)}
        players={<RosterEditor players={lobby.players} onChange={(p) => setLobby({ ...lobby, players: p })} min={4} max={12} />}
        settings={
          <>
            <Field label="Game length" hint="Rounds">
              <Segmented
                label="Game length"
                value={lobby.settings.maxRounds}
                onChange={(v) => setLobby({ ...lobby, settings: { ...lobby.settings, maxRounds: v } })}
                options={[
                  { value: 6, label: "Short", hint: "6 rounds" },
                  { value: 8, label: "Classic", hint: "8 rounds" },
                  { value: 10, label: "Long", hint: "10 rounds" },
                ]}
              />
            </Field>
            <Field label="Interceptions begin">
              <Segmented
                label="Interceptions begin"
                value={lobby.settings.interceptFrom}
                onChange={(v) => setLobby({ ...lobby, settings: { ...lobby.settings, interceptFrom: v } })}
                options={[
                  { value: 1, label: "Round one", hint: "Bold" },
                  { value: 2, label: "Round two", hint: "Recommended" },
                ]}
              />
            </Field>
            <div className="rounded-2xl border border-lavender/10 bg-ink/40 p-4 text-sm text-haze">
              Two gold tokens win. Two dark tokens lose. If neither happens, the better record after the last round wins.
            </div>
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
          <PassScreen
            name={enc.name}
            team={state.currentTeam}
            eyebrow={`Round ${state.round} · ${TEAM_LABEL[state.currentTeam]} Encoder`}
            message={`Only ${enc.name} may see the next screen. Everyone else, eyes off the phone.`}
            holdLabel="Hold to see the code"
            onReveal={() => dispatch({ type: "openEncode", rng: cryptoRng() })}
            footer={<Scoreboard state={publicCipher(state)} />}
          />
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
      <AnimatePresence>{dealing && <DealOverlay label="Sealing the ciphers" />}</AnimatePresence>
    </GameShell>
  );
}
