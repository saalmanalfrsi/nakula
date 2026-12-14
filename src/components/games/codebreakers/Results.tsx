"use client";

import { motion } from "motion/react";
import { Clock, Crown, MessageSquareQuote, RotateCcw, Skull, Sparkles } from "lucide-react";
import { formatDuration, ResultsActions, ResultsHero, Stat } from "@/components/game/ResultsParts";
import { TEAM_LABEL, type Team } from "@/lib/games/teams";
import { spymasterBoard, summarize, type CbState } from "@/lib/games/codebreakers/engine";
import { BoardCell, BoardGrid } from "./Board";
import { IDENTITY_META, KeyCard } from "./CodeCard";

function TeamColumn({ state, team, winner }: { state: CbState; team: Team; winner: Team }) {
  const members = state.players.filter((p) => p.team === team);
  const red = team === "red";
  return (
    <div
      className={`relative rounded-2xl border p-4 ${red ? "border-red-team/30 bg-red-deep/20" : "border-blue-team/30 bg-blue-deep/20"} ${
        winner === team ? "ring-1 ring-gold/50" : "opacity-80"
      }`}
    >
      <div className="flex items-center gap-2">
        <svg viewBox="0 0 100 100" className="h-7 w-7" aria-hidden>
          <use href={red ? "#nk-kitsune" : "#nk-wave"} />
        </svg>
        <p className={`font-condensed text-xs font-semibold uppercase tracking-[0.22em] ${red ? "text-red-team" : "text-blue-team"}`}>{TEAM_LABEL[team]}</p>
        {winner === team && <Crown className="ml-auto h-4 w-4 text-gold" aria-label="Winner" />}
      </div>
      <ul className="mt-3 space-y-1.5 text-sm">
        {members.map((p) => (
          <li key={p.id} className="flex items-center justify-between gap-2">
            <span className="truncate text-ivory">{p.name}</span>
            <span className="shrink-0 text-xs text-haze">{p.role === "spymaster" ? "Spymaster" : "Guesser"}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Post game screen. The key is shown in full because the game is over. */
export function Results({
  state,
  onRematch,
  onLobby,
  onDashboard,
}: {
  state: CbState;
  onRematch: () => void;
  onLobby: () => void;
  onDashboard: () => void;
}) {
  if (state.phase.kind !== "over") return null;
  const { winner, reason } = state.phase;
  const loser: Team = winner === "red" ? "blue" : "red";
  const summary = summarize(state);
  const board = spymasterBoard(state);
  const red = winner === "red";

  return (
    <div className="relative mx-auto w-full max-w-5xl px-4 pb-[calc(env(safe-area-inset-bottom)+40px)] pt-6 sm:px-8 sm:pt-10">
      <ResultsHero
        tone={reason === "assassin" ? "dark" : winner}
        emblem={
          <svg viewBox="0 0 100 100" className="h-20 w-20" aria-hidden>
            <use href={red ? "#nk-kitsune" : "#nk-wave"} />
          </svg>
        }
        eyebrow={reason === "assassin" ? "The Assassin was found" : "Every agent found"}
        title={`${TEAM_LABEL[winner]} wins`}
        titleClass={red ? "text-red-team" : "text-blue-team"}
        subtitle={
          reason === "assassin"
            ? `${TEAM_LABEL[loser]} woke the Assassin and lost on the spot.`
            : `${TEAM_LABEL[winner]} uncovered all ${summary.totals[winner]} of its agents.`
        }
      />

      <motion.div
        className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1 }}
      >
        <Stat icon={<Clock className="h-5 w-5" />} label="Time" value={formatDuration(summary.durationSec)} />
        <Stat icon={<RotateCcw className="h-5 w-5" />} label="Turns" value={summary.turns} />
        <Stat
          icon={<Sparkles className="h-5 w-5" />}
          label="Red found"
          value={
            <>
              {summary.found.red}
              <span className="text-base text-haze">/{summary.totals.red}</span>
            </>
          }
        />
        <Stat
          icon={<Sparkles className="h-5 w-5" />}
          label="Blue found"
          value={
            <>
              {summary.found.blue}
              <span className="text-base text-haze">/{summary.totals.blue}</span>
            </>
          }
        />
      </motion.div>

      {summary.bestClue && (
        <motion.div
          className="panel mt-4 flex items-center gap-4 rounded-2xl p-4 sm:p-5"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.1 }}
        >
          <MessageSquareQuote className="h-6 w-6 shrink-0 text-gold" aria-hidden />
          <div className="min-w-0">
            <p className="font-condensed text-[0.65rem] uppercase tracking-[0.22em] text-haze">Clue of the game</p>
            <p className="mt-0.5 font-display text-xl text-ivory">
              {summary.bestClue.word} {summary.bestClue.count === 0 ? "∞" : summary.bestClue.count}
              <span className={`ml-2 text-sm ${summary.bestClue.team === "red" ? "text-red-team" : "text-blue-team"}`}>
                by {TEAM_LABEL[summary.bestClue.team]}
              </span>
            </p>
            <p className="mt-0.5 truncate text-sm text-haze">
              Found {summary.bestClue.guesses.filter((g) => g.identity === summary.bestClue?.team).map((g) => g.word).join(", ")}
            </p>
          </div>
        </motion.div>
      )}

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <TeamColumn state={state} team="red" winner={winner} />
        <TeamColumn state={state} team="blue" winner={winner} />
      </div>

      <section className="mt-10" aria-labelledby="key-heading">
        <div className="mb-4 flex items-baseline justify-between">
          <h3 id="key-heading" className="font-display text-xl">The full key</h3>
          <div className="flex gap-3 text-xs text-haze">
            {(["red", "blue", "neutral", "assassin"] as const).map((id) => (
              <span key={id} className="flex items-center gap-1.5">
                <span className={`h-2.5 w-2.5 rounded-full ${IDENTITY_META[id].dot}`} />
                <span className="hidden sm:inline">{IDENTITY_META[id].label}</span>
              </span>
            ))}
          </div>
        </div>
        <BoardGrid size={state.settings.boardSize} label="Full key">
          {board.map((c, i) => (
            <BoardCell key={c.index} size={state.settings.boardSize}>
              <KeyCard word={c.word} identity={c.identity} revealed={false} dealDelay={1.1 + i * 0.02} />
            </BoardCell>
          ))}
        </BoardGrid>
        <p className="mt-3 flex items-center gap-1.5 text-xs text-dusk">
          <Skull className="h-3.5 w-3.5" aria-hidden /> Cards that were never revealed are shown here for the first time.
        </p>
      </section>

      {state.history.length > 0 && (
        <section className="mt-10" aria-labelledby="clues-heading">
          <h3 id="clues-heading" className="mb-4 font-display text-xl">Clue history</h3>
          <ol className="space-y-2">
            {state.history.map((c, i) => (
              <li key={i} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-lavender/10 bg-ink/40 px-4 py-2.5">
                <span className={`h-2 w-2 rounded-full ${c.team === "red" ? "bg-red-team" : "bg-blue-team"}`} aria-hidden />
                <span className="font-display text-ivory">
                  {c.word} {c.count === 0 ? "∞" : c.count}
                </span>
                <span className="flex flex-wrap gap-1.5">
                  {c.guesses.map((g) => (
                    <span key={g.index} className="flex items-center gap-1 rounded-md bg-plum/50 px-2 py-0.5 text-xs text-haze">
                      <span className={`h-1.5 w-1.5 rounded-full ${IDENTITY_META[g.identity].dot}`} aria-hidden />
                      {g.word}
                    </span>
                  ))}
                  {c.guesses.length === 0 && <span className="text-xs text-dusk">No guesses</span>}
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}

      <ResultsActions onRematch={onRematch} onLobby={onLobby} onDashboard={onDashboard} rematchLabel="Rematch with new Spymasters" />
    </div>
  );
}
