"use client";

import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Flag, Hourglass } from "lucide-react";
import { useEffect, useState } from "react";
import { TourStage } from "@/components/tour/Tour";
import { GlassButton } from "@/components/ui/GlassButton";
import { defineCopy, useCopy } from "@/lib/i18n";
import { playSound } from "@/lib/sound";
import { haptic } from "@/lib/settings";
import { COMMON } from "@/lib/strings";
import type { Team } from "@/lib/games/teams";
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
    } as Record<TurnEndReason, string>,
    ofLeft: (total: number) => `of ${total} left`,
    clue: (team: string) => `${team} clue`,
    waiting: "Waiting",
    guessesLeft: "Guesses left",
    secondsLeft: (n: number) => `${n} seconds left`,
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
    },
    ofLeft: (total: number) => `dari ${total}`,
    clue: (team: string) => `Petunjuk ${team}`,
    waiting: "Menunggu",
    guessesLeft: "Sisa tebakan",
    secondsLeft: (n: number) => `${n} detik lagi`,
    board: "Papan permainan",
    tapTwice: "Ketuk kartu dua kali untuk membuka.",
    guessed: (n: number) => `${n} ditebak`,
    endTurn: "Akhiri giliran",
    endTurnFirst: "Akhiri giliran. Tebak satu kartu dulu.",
  },
});

function ScorePill({ team, left, total, active }: { team: Team; left: number; total: number; active: boolean }) {
  const t = useCopy(COPY);
  const c = useCopy(COMMON);
  const red = team === "red";
  return (
    <motion.div
      className={`relative flex min-w-0 flex-1 items-center gap-2 rounded-2xl border px-3 py-2 transition-colors duration-500 sm:flex-none sm:px-4 ${
        red ? "border-red-team/40 bg-red-deep/25" : "border-blue-team/40 bg-blue-deep/25"
      } ${red ? "" : "flex-row-reverse text-right"}`}
      animate={{ scale: active ? 1 : 0.94, opacity: active ? 1 : 0.7 }}
    >
      {active && (
        <motion.span
          layoutId="active-team-glow"
          className={`absolute -inset-px rounded-2xl border-2 ${red ? "border-red-team shadow-[0_0_24px_-4px_rgba(242,112,122,.8)]" : "border-blue-team shadow-[0_0_24px_-4px_rgba(106,180,247,.8)]"}`}
        />
      )}
      <svg viewBox="0 0 100 100" className="h-8 w-8 shrink-0 sm:h-9 sm:w-9" aria-hidden>
        <use href={red ? "#nk-kitsune" : "#nk-wave"} />
      </svg>
      <div className="min-w-0">
        <p className={`font-condensed text-[0.62rem] font-semibold uppercase tracking-[0.2em] ${red ? "text-red-team" : "text-blue-team"}`}>{c.team[team]}</p>
        <p className="font-display text-lg leading-tight text-ivory">
          <motion.span key={left} initial={{ y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="inline-block tabular-nums">
            {left}
          </motion.span>
          <span className="ml-1 text-xs text-haze">{t.ofLeft(total)}</span>
        </p>
      </div>
    </motion.div>
  );
}

function TimerRing({ left, total }: { left: number; total: number }) {
  const t = useCopy(COPY);
  const pct = Math.max(0, left / total);
  const r = 17;
  const c = 2 * Math.PI * r;
  const low = left <= 10;
  return (
    <div className={`relative flex h-12 w-12 items-center justify-center ${low ? "text-red-team" : "text-gold"}`} role="timer" aria-label={t.secondsLeft(left)}>
      <svg viewBox="0 0 40 40" className="absolute inset-0 -rotate-90">
        <circle cx="20" cy="20" r={r} fill="none" stroke="currentColor" strokeOpacity="0.2" strokeWidth="3" />
        <motion.circle
          cx="20"
          cy="20"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={c}
          animate={{ strokeDashoffset: c * (1 - pct) }}
          transition={{ duration: 0.9, ease: "linear" }}
        />
      </svg>
      <motion.span key={left} initial={low ? { scale: 1.4 } : false} animate={{ scale: 1 }} className="font-display text-sm tabular-nums">
        {left}
      </motion.span>
    </div>
  );
}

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
  const timerOn = view.timeLeft != null && guessing;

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
      {/* Scores */}
      <div data-tour="score" className="flex items-stretch justify-between gap-2">
        <ScorePill team="red" left={view.remaining.red} total={view.totals.red} active={view.team === "red"} />
        <div className="hidden flex-col items-center justify-center px-4 text-center sm:flex">
          <p className="font-condensed text-[0.62rem] uppercase tracking-[0.3em] text-dusk">{c.turns}</p>
          <p className="font-display text-2xl text-ivory">{view.turn}</p>
        </div>
        <ScorePill team="blue" left={view.remaining.blue} total={view.totals.blue} active={view.team === "blue"} />
      </div>

      {/* Clue */}
      <motion.div
        key={`${view.turn}-${view.clue?.word}`}
        data-tour="clue-bar"
        initial={{ opacity: 0, y: -10, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        className={`flex items-center gap-3 rounded-2xl border px-4 py-2.5 sm:px-5 sm:py-3 ${
          red ? "border-red-team/30 bg-gradient-to-r from-red-deep/35 to-plum/40" : "border-blue-team/30 bg-gradient-to-r from-blue-deep/35 to-plum/40"
        }`}
      >
        <div className="min-w-0 flex-1">
          <p className={`font-condensed text-[0.62rem] font-semibold uppercase tracking-[0.3em] ${red ? "text-red-team" : "text-blue-team"}`}>
            {t.clue(c.team[view.team])}
          </p>
          <p className="truncate font-display text-2xl font-semibold tracking-wider text-ivory sm:text-3xl">
            {view.clue?.word ?? t.waiting}
            <span
              className={`ml-3 inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-2 align-middle text-lg ${red ? "bg-red-team/30" : "bg-blue-team/30"}`}
            >
              {view.clue ? (view.clue.count === 0 ? "∞" : view.clue.count) : "?"}
            </span>
          </p>
        </div>
        <div className="text-right">
          <p className="font-condensed text-[0.62rem] uppercase tracking-[0.2em] text-dusk">{t.guessesLeft}</p>
          <p className="font-display text-xl text-ivory tabular-nums">{Number.isFinite(view.guessesLeft) ? view.guessesLeft : "∞"}</p>
        </div>
        {timerOn && view.timeLeft != null && <TimerRing left={view.timeLeft} total={view.timerTotal} />}
        {view.timeLeft != null && !guessing && <Hourglass className="h-5 w-5 text-dusk" />}
      </motion.div>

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
              className="absolute -inset-2 z-20 flex items-center justify-center rounded-3xl bg-ink/55 p-4 backdrop-blur-[3px]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ delay: 0.6 }}
            >
              <motion.div
                className="panel w-full max-w-sm rounded-3xl p-6 text-center"
                initial={{ y: 30, scale: 0.95 }}
                animate={{ y: 0, scale: 1 }}
                transition={{ delay: 0.7, type: "spring", stiffness: 240, damping: 24 }}
              >
                {lastCard?.identity && (
                  <svg viewBox="0 0 100 100" className="mx-auto mb-3 h-16 w-16" aria-hidden>
                    <use href={`#${IDENTITY_META[lastCard.identity as Identity].emblem}`} />
                  </svg>
                )}
                <p className="font-display text-2xl text-ivory">{reason}</p>
                <div className="mt-6">
                  <GlassButton
                    variant={view.team === "red" ? "blue" : "red"}
                    size="lg"
                    className="w-full"
                    sound="turn"
                    iconRight={<ArrowRight className="h-4 w-4" />}
                    onClick={onNextTurn}
                  >
                    {c.passTo(view.nextSpymaster)}
                  </GlassButton>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-dusk sm:text-sm">{view.guessesMade === 0 ? t.tapTwice : t.guessed(view.guessesMade)}</p>
        <GlassButton
          data-tour="end-turn"
          variant="ghost"
          size="md"
          icon={<Flag className="h-4 w-4" />}
          disabled={!guessing || view.guessesMade < 1}
          onClick={() => {
            setSelected(null);
            onEndTurn();
          }}
          aria-label={view.guessesMade < 1 ? t.endTurnFirst : t.endTurn}
        >
          {t.endTurn}
        </GlassButton>
      </div>
      {guessing && <TourStage game="codebreakers" stage="guess" />}
    </div>
  );
}
