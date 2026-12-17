"use client";

import { AnimatePresence, motion } from "motion/react";
import { Incense } from "@/components/game/Incense";
import { ClothNumber, TeamCloth } from "@/components/game/TeamCloth";
import { defineCopy, useCopy } from "@/lib/i18n";
import { TEAMS, type Team } from "@/lib/games/teams";
import type { BoardSize, Identity, PublicCard, TurnEndReason } from "@/lib/games/codebreakers/engine";
import { BoardCell, BoardGrid } from "./Board";
import { CodeCard, IDENTITY_META, KeyCard, type Flash } from "./CodeCard";

const COPY = defineCopy({
  en: {
    reason: {
      neutral: "Just a villager",
      opponent: "Wrong team",
      limit: "Out of guesses",
      passed: "Turn ended",
      timeout: "Time is up",
      clueTimeout: "No clue in time",
    } as Record<TurnEndReason, string>,
    ofLeft: (total: number) => `of ${total}`,
    guessesLeft: "Guesses left",
    spoken: (n: number) => (n === 0 ? "As many as you like" : n === 1 ? "1 card" : `${n} cards`),
    board: "Game board",
  },
  id: {
    reason: {
      neutral: "Cuma warga",
      opponent: "Salah tim",
      limit: "Tebakan habis",
      passed: "Giliran selesai",
      timeout: "Waktu habis",
      clueTimeout: "Petunjuknya kelamaan",
    },
    ofLeft: (total: number) => `dari ${total}`,
    guessesLeft: "Sisa tebakan",
    spoken: (n: number) => (n === 0 ? "Tebak sebanyaknya" : `${n} kartu`),
    board: "Papan permainan",
  },
});

/** Everything the public screen may know. Built from the engine's public projection. */
export interface PublicView {
  cards: PublicCard[];
  size: BoardSize;
  team: Team;
  turn: number;
  clue: { word: string; count: number } | null;
  guessesMade: number;
  guessesLeft: number;
  timeLeft: number | null;
  timerTotal: number;
  remaining: Record<Team, number>;
  totals: Record<Team, number>;
  turnEnd: { reason: TurnEndReason; lastIndex: number | null } | null;
  flash: Flash;
}

/**
 * The board with the score and the clue above it. It only shows; what a tap
 * means is up to the screen around it.
 */
export function BoardStage({
  view,
  selected,
  canPick,
  onPress,
  pointers,
  secretKey,
  notice,
  turnEndAction,
  children,
}: {
  view: PublicView;
  selected: number | null;
  canPick: boolean;
  onPress: (index: number) => void;
  /** Names of the players pointing at each card. */
  pointers?: Record<number, string[]>;
  /** Spymasters see every identity. Never pass this on a shared screen. */
  secretKey?: Identity[];
  /** Stands where the clue will be while there is none. */
  notice?: React.ReactNode;
  /** What follows once a turn is over. */
  turnEndAction: React.ReactNode;
  children: React.ReactNode;
}) {
  const t = useCopy(COPY);
  const red = view.team === "red";
  const last = view.turnEnd?.lastIndex != null ? view.cards[view.turnEnd.lastIndex] : null;

  return (
    <div className="relative mx-auto flex w-full max-w-5xl flex-1 flex-col gap-3 px-3 pb-[calc(env(safe-area-inset-bottom)+12px)] pt-3 sm:gap-4 sm:px-6 sm:pt-5">
      <div className="flex flex-col gap-3 sm:gap-4 short:flex-row short:items-center">
        <div data-tour="score" className="flex gap-2 short:w-[23rem]">
          {TEAMS.map((side) => (
            <TeamCloth key={side} team={side} active={view.team === side}>
              <ClothNumber value={view.remaining[side]} of={t.ofLeft(view.totals[side])} />
            </TeamCloth>
          ))}
        </div>

        {view.clue ? (
          <motion.div
            key={`${view.turn}-${view.clue.word}`}
            data-tour="clue-bar"
            initial={{ opacity: 0, y: -22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 220, damping: 18 }}
            className="relative flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-4 gap-y-1 bg-washi px-4 py-2 text-sumi sm:px-6 short:py-0"
            style={{ borderBlock: `4px solid ${red ? "#b5344b" : "#245a9c"}` }}
          >
            <p className="min-w-0 truncate font-display text-[1.75rem] leading-tight sm:text-4xl">
              {view.clue.word ? (
                <>
                  {view.clue.word} <span className={red ? "text-[#b5344b]" : "text-[#245a9c]"}>{view.clue.count === 0 ? "∞" : view.clue.count}</span>
                </>
              ) : (
                t.spoken(view.clue.count)
              )}
            </p>
            <p className="text-sm font-bold">
              {t.guessesLeft} <span className="font-display text-xl tabular-nums">{Number.isFinite(view.guessesLeft) ? view.guessesLeft : "∞"}</span>
            </p>
          </motion.div>
        ) : (
          notice
        )}
      </div>
      {view.timeLeft != null && !view.turnEnd && <Incense left={view.timeLeft} total={view.timerTotal} className="px-1" />}

      <div className="flex flex-1 items-center">
        <div className={`relative mx-auto w-full board-${view.size}`}>
          <BoardGrid size={view.size} label={t.board} tour="board">
            {view.cards.map((card, i) => (
              <BoardCell key={card.index} size={view.size}>
                {secretKey ? (
                  <KeyCard word={card.word} identity={secretKey[card.index]} revealed={card.revealed} dealDelay={i * 0.012} />
                ) : (
                  <CodeCard
                    index={card.index}
                    word={card.word}
                    identity={card.identity}
                    revealed={card.revealed}
                    selected={selected === card.index}
                    disabled={!canPick}
                    flash={view.flash}
                    onPress={onPress}
                    dealDelay={i * 0.018}
                  />
                )}
                {pointers?.[card.index] && !card.revealed && selected !== card.index && (
                  <motion.span
                    className={`plaque-names ${red ? "bg-[#b5344b]" : "bg-[#245a9c]"}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ type: "spring", stiffness: 400, damping: 24 }}
                  >
                    {pointers[card.index].join(", ")}
                  </motion.span>
                )}
              </BoardCell>
            ))}
          </BoardGrid>

          <AnimatePresence>
            {view.turnEnd && (
              <motion.div
                className="absolute -inset-2 z-20 flex items-center justify-center bg-midnight/75 p-4"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ delay: 0.6 }}
              >
                <motion.div
                  className="panel sticky bottom-24 top-24 w-full max-w-sm p-6 text-center short:bottom-4 short:top-16 short:p-4"
                  initial={{ y: 30, scale: 0.95 }}
                  animate={{ y: 0, scale: 1 }}
                  transition={{ delay: 0.7, type: "spring", stiffness: 240, damping: 24 }}
                >
                  {last?.identity && (
                    <svg viewBox="0 0 100 100" className="mx-auto mb-3 h-24 w-24" aria-hidden>
                      <use href={`#${IDENTITY_META[last.identity].emblem}`} />
                    </svg>
                  )}
                  <p className="font-display text-3xl text-washi">{t.reason[view.turnEnd.reason]}</p>
                  <div className="mt-6">{turnEndAction}</div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {children}
    </div>
  );
}
