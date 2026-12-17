"use client";

import { useEffect, useState } from "react";
import { TourStage, useTourHolds } from "@/components/tour/Tour";
import { PlateButton } from "@/components/ui/PlateButton";
import { defineCopy, useCopy } from "@/lib/i18n";
import { playSound } from "@/lib/sound";
import { haptic } from "@/lib/settings";
import { COMMON } from "@/lib/strings";
import { BoardStage, type PublicView } from "./BoardStage";

const COPY = defineCopy({
  en: {
    tapTwice: "Tap a card twice to reveal it.",
    guessed: (n: number) => `${n} guessed`,
    endTurn: "End turn",
    endTurnFirst: "End turn. Make one guess first.",
  },
  id: {
    tapTwice: "Ketuk kartu dua kali untuk membuka.",
    guessed: (n: number) => `${n} ditebak`,
    endTurn: "Akhiri giliran",
    endTurnFirst: "Akhiri giliran. Tebak satu kartu dulu.",
  },
});

/** The board on one shared phone, while a team is guessing. */
export function GuessView({
  view,
  locked,
  nextSpymaster,
  onGuess,
  onEndTurn,
  onNextTurn,
  onTick,
}: {
  view: PublicView;
  /** True while the final card animates before the results screen. */
  locked: boolean;
  nextSpymaster: string;
  onGuess: (index: number) => void;
  onEndTurn: () => void;
  onNextTurn: () => void;
  onTick: () => void;
}) {
  const t = useCopy(COPY);
  const c = useCopy(COMMON);
  const [selected, setSelected] = useState<number | null>(null);
  const guessing = !view.turnEnd && !locked;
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

  return (
    <BoardStage
      view={locked ? { ...view, timeLeft: null } : view}
      selected={selected}
      canPick={guessing}
      onPress={press}
      turnEndAction={
        <PlateButton variant={view.team === "red" ? "blue" : "red"} size="lg" className="w-full" sound="turn" onClick={onNextTurn}>
          {c.passTo(nextSpymaster)}
        </PlateButton>
      }
    >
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
    </BoardStage>
  );
}
