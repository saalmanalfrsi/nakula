"use client";

import { ResultsHero, ResultsSection, Stats, useDuration } from "@/components/game/ResultsParts";
import { defineCopy, useCopy } from "@/lib/i18n";
import { recordGame } from "@/lib/stats";
import { COMMON } from "@/lib/strings";
import { otherTeam, TEAM_LABEL, type Team } from "@/lib/games/teams";
import { spymasterBoard, summarize, type CbState } from "@/lib/games/codebreakers/engine";
import { BoardCell, BoardGrid } from "./Board";
import { CARD_COPY, IDENTITY_META, KeyCard } from "./CodeCard";

const COPY = defineCopy({
  en: {
    assassinSub: (loser: string) => `${loser} opened the Assassin.`,
    completeSub: (winner: string, n: number) => `${winner} found all ${n} agents.`,
    found: (team: string) => `${team} found`,
    bestClue: "Clue of the game",
    bestTurn: "Turn of the game",
    foundWords: (words: string) => `Found ${words}`,
    key: "The full key",
    history: "Turn by turn",
    none: "No guesses",
  },
  id: {
    assassinSub: (loser: string) => `${loser} membuka Assassin.`,
    completeSub: (winner: string, n: number) => `${winner} menemukan semua ${n} agen.`,
    found: (team: string) => `${team} temukan`,
    bestClue: "Petunjuk terbaik",
    bestTurn: "Giliran terbaik",
    foundWords: (words: string) => `Menemukan ${words}`,
    key: "Kunci lengkap",
    history: "Dari giliran ke giliran",
    none: "Tidak ada tebakan",
  },
});

/** Everyone on one team, with the Spymaster first and in larger type. */
function TeamLine({ state, team }: { state: CbState; team: Team }) {
  const c = useCopy(COMMON);
  const members = state.players.filter((p) => p.team === team).sort((a, b) => (a.role === b.role ? 0 : a.role === "spymaster" ? -1 : 1));
  return (
    <div className={`border-t-4 pt-3 ${team === "red" ? "border-[#b5344b]" : "border-[#245a9c]"}`}>
      <p className={`font-bold ${team === "red" ? "text-red-team" : "text-blue-team"}`}>{c.team[team]}</p>
      <p className="mt-1 font-display text-2xl text-washi [overflow-wrap:anywhere]">{members[0]?.name}</p>
      <p className="mt-1 text-haze [overflow-wrap:anywhere]">{members.slice(1).map((p) => p.name).join(", ")}</p>
    </div>
  );
}

/** Post game screen. The key is shown in full because the game is over. */
export function Results({ state, children }: { state: CbState; children: React.ReactNode }) {
  const t = useCopy(COPY);
  const c = useCopy(COMMON);
  const card = useCopy(CARD_COPY);
  const duration = useDuration();
  if (state.phase.kind !== "over") return null;
  const { winner, reason } = state.phase;
  const loser: Team = winner === "red" ? "blue" : "red";
  const summary = summarize(state);
  const board = spymasterBoard(state);
  const red = winner === "red";
  const best = summary.bestClue;
  const hits = best ? best.guesses.filter((g) => g.identity === best.team).map((g) => g.word).join(", ") : "";

  return (
    <div className="relative mx-auto w-full max-w-5xl px-4 pb-[calc(env(safe-area-inset-bottom)+40px)] pt-6 sm:px-8 sm:pt-10">
      <ResultsHero
        tone={reason === "assassin" ? "dark" : winner}
        emblem={reason === "assassin" ? "nk-oni" : red ? "nk-kitsune" : "nk-wave"}
        title={c.wins(c.team[winner])}
        titleClass={red ? "text-red-team" : "text-blue-team"}
        subtitle={reason === "assassin" ? t.assassinSub(c.team[loser]) : t.completeSub(c.team[winner], summary.totals[winner])}
      />

      <Stats
        className="mt-10"
        items={[
          { label: c.time, value: duration(summary.durationSec) },
          { label: c.turns, value: summary.turns },
          { label: t.found(c.teamShort.red), value: `${summary.found.red}/${summary.totals.red}` },
          { label: t.found(c.teamShort.blue), value: `${summary.found.blue}/${summary.totals.blue}` },
        ]}
      />

      <div className="relative mt-8 grid grid-cols-2 gap-5">
        <TeamLine state={state} team="red" />
        <TeamLine state={state} team="blue" />
      </div>

      {best && (
        <ResultsSection title={best.word ? t.bestClue : t.bestTurn}>
          <p className={`text-balance font-display text-4xl leading-tight [overflow-wrap:anywhere] sm:text-5xl ${best.team === "red" ? "text-red-team" : "text-blue-team"}`}>
            {best.word ? `${best.word} ${best.count === 0 ? "∞" : best.count}` : hits}
          </p>
          {best.word && <p className="mt-2 text-haze">{t.foundWords(hits)}</p>}
        </ResultsSection>
      )}

      <ResultsSection
        title={t.key}
        aside={
          <span className="flex flex-wrap justify-end gap-x-3 text-sm text-haze">
            {(["red", "blue", "neutral", "assassin"] as const).map((id) => (
              <span key={id} className="flex items-center gap-1.5">
                <span className={`h-3 w-3 rounded-[2px] ${IDENTITY_META[id].dot}`} />
                <span className="hidden sm:inline">{card.identity[id]}</span>
              </span>
            ))}
          </span>
        }
      >
        <BoardGrid size={state.settings.boardSize} label={t.key}>
          {board.map((cell, i) => (
            <BoardCell key={cell.index} size={state.settings.boardSize}>
              <KeyCard word={cell.word} identity={cell.identity} revealed={false} dealDelay={0.4 + i * 0.02} />
            </BoardCell>
          ))}
        </BoardGrid>
      </ResultsSection>

      {state.history.length > 0 && (
        <ResultsSection title={t.history}>
          <ol>
            {state.history.map((h, i) => (
              <li key={i} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 border-t border-lavender/15 py-3">
                <span className={`font-display text-xl ${h.team === "red" ? "text-red-team" : "text-blue-team"}`}>
                  {h.word || c.teamShort[h.team]} {h.count === 0 ? "∞" : h.count}
                </span>
                <span className="flex flex-wrap gap-x-3 gap-y-1">
                  {h.guesses.map((g) => (
                    <span key={g.index} className="flex items-center gap-1.5 text-sm text-ivory">
                      <span className={`h-2.5 w-2.5 rounded-[2px] ${IDENTITY_META[g.identity].dot}`} aria-hidden />
                      {g.word}
                    </span>
                  ))}
                  {h.guesses.length === 0 && <span className="text-sm text-haze">{t.none}</span>}
                </span>
              </li>
            ))}
          </ol>
        </ResultsSection>
      )}

      {children}
    </div>
  );
}

/** Saves a finished game on this device. Counted once, however often it is called. */
export function recordCodebreakers(state: CbState): void {
  if (state.phase.kind !== "over") return;
  const s = summarize(state);
  const { winner, reason } = state.phase;
  const assassin = reason === "assassin";
  const loser = otherTeam(winner);
  recordGame({
    id: state.id,
    game: "codebreakers",
    at: state.endedAt ?? Date.now(),
    durationSec: s.durationSec,
    winnerLabel: TEAM_LABEL[winner],
    winnerTeam: winner,
    winnerKey: winner,
    outcome: assassin ? { code: "cb.assassin", loser, turn: s.turns } : { code: "cb.complete", winner, agents: s.totals[winner], turns: s.turns },
    players: state.players.map((p) => p.name),
    winners: state.players.filter((p) => p.team === winner).map((p) => p.name),
    summary: assassin ? `${TEAM_LABEL[loser]} found the Assassin on turn ${s.turns}.` : `${TEAM_LABEL[winner]} found all ${s.totals[winner]} agents in ${s.turns} turns.`,
    assassin,
    cardsRevealed: state.revealed.filter(Boolean).length,
  });
}
