"use client";

import { AnimatePresence, motion, type MotionValue } from "motion/react";
import { useState } from "react";
import { useLater } from "@/components/game/useLater";
import { Dial } from "@/components/games/resonance/Dial";
import { zonePoints } from "@/lib/games/resonance/engine";
import { defineCopy, useCopy } from "@/lib/i18n";
import { playSound } from "@/lib/sound";

const COPY = defineCopy({
  en: {
    points: (n: number) => (n === 0 ? "Miss" : `+${n}`),
    cards: [
      { left: "Cold", right: "Hot", clue: "Morning shower", target: 28 },
      { left: "Boring", right: "Fun", clue: "Karaoke night", target: 84 },
      { left: "Quiet", right: "Loud", clue: "Library cat", target: 12 },
    ],
  },
  id: {
    points: (n: number) => (n === 0 ? "Meleset" : `+${n}`),
    cards: [
      { left: "Dingin", right: "Panas", clue: "Mandi pagi", target: 28 },
      { left: "Bosan", right: "Seru", clue: "Karaoke bareng", target: 84 },
      { left: "Sepi", right: "Ramai", clue: "Kucing perpustakaan", target: 12 },
    ],
  },
});

/** Resonance in miniature. Turning the dial also turns night into day. */
export function MoonDial({ day }: { day: MotionValue<number> }) {
  const t = useCopy(COPY);
  const later = useLater();
  const [round, setRound] = useState(0);
  const [value, setValue] = useState(50);
  const [shown, setShown] = useState(false);
  const card = t.cards[round % t.cards.length];

  const release = () => {
    if (shown) return;
    setShown(true);
    later(() => playSound(zonePoints(card.target, value) > 0 ? "score" : "neutral"), 350);
    later(() => {
      setShown(false);
      setRound((r) => r + 1);
      setValue(50);
      day.set(0.5);
    }, 3000);
  };

  return (
    <div className="moon-dial">
      <div className="moon-dial-clue">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.p key={shown ? "points" : card.clue} initial={{ y: 22, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -22, opacity: 0 }} transition={{ type: "spring", stiffness: 260, damping: 20 }}>
            {shown ? t.points(zonePoints(card.target, value)) : card.clue}
          </motion.p>
        </AnimatePresence>
      </div>
      <Dial
        value={value}
        interactive={!shown}
        onChange={(v) => {
          setValue(v);
          day.set(v / 100);
        }}
        onRelease={release}
        scrollable
        target={shown ? card.target : undefined}
        left={card.left}
        right={card.right}
      />
    </div>
  );
}
