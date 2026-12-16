"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { Incense } from "@/components/game/Incense";
import { ClothNumber, TeamCloth } from "@/components/game/TeamCloth";
import { TourStage, useTourHolds } from "@/components/tour/Tour";
import { PlateButton } from "@/components/ui/PlateButton";
import { defineCopy, useCopy } from "@/lib/i18n";
import { playSound } from "@/lib/sound";
import { haptic } from "@/lib/settings";
import { COMMON } from "@/lib/strings";
import { TEAMS, type Team } from "@/lib/games/teams";
import type { BoardSize, Identity, PublicCard, TurnEndReason } from "@/lib/games/codebreakers/engine";
import { BoardCell, BoardGrid } from "./Board";
import { CodeCard, IDENTITY_META, type Flash } from "./CodeCard";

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
  nextSpymaster: string;
  flash: Flash;
  /** True while the final card animates before the results screen. */
  locked?: boolean;
}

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
    board: "Game board",
    tapTwice: "Tap a card twice to reveal it.",
    guessed: (n: number) => `${n} guessed`,
    endTurn: "End turn",
    endTurnFirst: "End turn. Make one guess first.",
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
    board: "Papan permainan",
    tapTwice: "Ketuk kartu dua kali untuk membuka.",
    guessed: (n: number) => `${n} ditebak`,
    endTurn: "Akhiri giliran",
    endTurnFirst: "Akhiri giliran. Tebak satu kartu dulu.",
  },
});

export function GuessView({
  view,
  onGuess,
  onEndTurn,
  onNextTurn,
  onTick,
}: {
  view: PublicView;
  onGuess: (index: number) => void;
  onEndTurn: () => void;
  onNextTurn: () => void;
  onTick: () => void;
}) {
  const t = useCopy(COPY);
  const c = useCopy(COMMON);
  const [selected, setSelected] = useState<number | null>(null);
  const guessing = !view.turnEnd && !view.locked;
  const explained = !useTourHolds("codebreakers", "guess");
  const timerOn = view.timeLeft != null && guessing && explained;

  useEffect(() => {
    if (!timerOn) return;
    const id = setInterval(onTick, 1000);
    return () => clearInterval(id);
  }, [timerOn, onTick]);

  useEffect(() => {
    if (timerOn && view.timeLeft != null && view.timeLeft <= 10 && view.timeLeft > 0) playSound("tick");
  }, [timerOn, view.timeLeft]);

  const press = (index: number) => {
    if (!guessing) return;
    if (selected === index) {
      setSelected(null);
      onGuess(index);
      return;
    }
    playSound("select");
    haptic(8);
    setSelected(index);
  };

  const red = view.team === "red";
  const lastCard = view.turnEnd?.lastIndex != null ? view.cards[view.turnEnd.lastIndex] : null;
  const reason = view.turnEnd ? t.reason[view.turnEnd.reason] : null;

  return (
    <div className="relative mx-auto flex w-full max-w-5xl flex-1 flex-col gap-3 px-3 pb-[calc(env(safe-area-inset-bottom)+12px)] pt-3 sm:gap-4 sm:px-6 sm:pt-5">
      <div className="flex flex-col gap-3 sm:gap-4 short:flex-row short:items-center">
        <div data-tour="score" className="flex gap-2 short:w-80">
          {TEAMS.map((side) => (
            <TeamCloth key={side} team={side} active={view.team === side}>
              <ClothNumber value={view.remaining[side]} of={t.ofLeft(view.totals[side])} />
            </TeamCloth>
          ))}
        </div>

        {view.clue && (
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
              {view.clue.word} <span className={red ? "text-[#b5344b]" : "text-[#245a9c]"}>{view.clue.count === 0 ? "∞" : view.clue.count}</span>
            </p>
            <p className="text-sm font-bold">
              {t.guessesLeft} <span className="font-display text-xl tabular-nums">{Number.isFinite(view.guessesLeft) ? view.guessesLeft : "∞"}</span>
            </p>
          </motion.div>
        )}
      </div>
      {view.timeLeft != null && guessing && <Incense left={view.timeLeft} total={view.timerTotal} className="px-1" />}

      {/* Board */}
      <div className="flex flex-1 items-center">
        <div className={`relative mx-auto w-full board-${view.size}`}>
          <BoardGrid size={view.size} label={t.board} tour="board">
            {view.cards.map((card, i) => (
              <BoardCell key={card.index} size={view.size}>
                <CodeCard
                  index={card.index}
                  word={card.word}
                  identity={card.identity}
                  revealed={card.revealed}
                  selected={selected === card.index}
                  disabled={!guessing}
                  flash={view.flash}
                  onPress={press}
                  dealDelay={i * 0.018}
                />
              </BoardCell>
            ))}
          </BoardGrid>

          <AnimatePresence>
            {view.turnEnd && reason && (
              <motion.div
                className="absolute -inset-2 z-20 flex items-center justify-center bg-midnight/75 p-4"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ delay: 0.6 }}
              >
                <motion.div
                  className="panel w-full max-w-sm p-6 text-center"
                  initial={{ y: 30, scale: 0.95 }}
                  animate={{ y: 0, scale: 1 }}
                  transition={{ delay: 0.7, type: "spring", stiffness: 240, damping: 24 }}
                >
                  {lastCard?.identity && (
                    <svg viewBox="0 0 100 100" className="mx-auto mb-3 h-24 w-24" aria-hidden>
                      <use href={`#${IDENTITY_META[lastCard.identity as Identity].emblem}`} />
                    </svg>
                  )}
                  <p className="font-display text-3xl text-washi">{reason}</p>
                  <div className="mt-6">
                    <PlateButton variant={view.team === "red" ? "blue" : "red"} size="lg" className="w-full" sound="turn" onClick={onNextTurn}>
                      {c.passTo(view.nextSpymaster)}
                    </PlateButton>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-haze">{view.guessesMade === 0 ? t.tapTwice : t.guessed(view.guessesMade)}</p>
        <PlateButton
          data-tour="end-turn"
          variant="ghost"
          size="md"
          disabled={!guessing || view.guessesMade < 1}
          onClick={() => {
            setSelected(null);
            onEndTurn();
          }}
          aria-label={view.guessesMade < 1 ? t.endTurnFirst : t.endTurn}
        >
          {t.endTurn}
        </PlateButton>
      </div>
      {guessing && <TourStage game="codebreakers" stage="guess" />}
    </div>
  );
}
