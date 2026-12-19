"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { useLater } from "@/components/game/useLater";
import { CardFace } from "@/components/games/kitsune/cards";
import { canPlay, type Card } from "@/lib/games/kitsune/engine";
import { playSound } from "@/lib/sound";

/** Three hands, each with one card that fits the top card and two that do not. */
const ROUNDS: { top: Card; hand: Card[] }[] = [
  {
    top: { id: 1, color: "red", face: 7 },
    hand: [
      { id: 2, color: "green", face: 2 },
      { id: 3, color: "blue", face: 7 },
      { id: 4, color: "gold", face: 5 },
    ],
  },
  {
    top: { id: 3, color: "blue", face: 7 },
    hand: [
      { id: 5, color: "red", face: 3 },
      { id: 6, color: "gold", face: 1 },
      { id: 7, color: "blue", face: "skip" },
    ],
  },
  {
    top: { id: 7, color: "blue", face: "skip" },
    hand: [
      { id: 8, color: null, face: "wild" },
      { id: 9, color: "red", face: 8 },
      { id: 10, color: "green", face: 4 },
    ],
  },
];

/** Kitsune in miniature: tap the card that fits on the pile. The others refuse. */
export function CardMatch() {
  const later = useLater();
  const [round, setRound] = useState(0);
  const [played, setPlayed] = useState<Card | null>(null);
  const [miss, setMiss] = useState<number | null>(null);
  const { top, hand } = ROUNDS[round % ROUNDS.length];
  const table = { top, color: top.color ?? "red", pending: 0 };

  const tap = (card: Card) => {
    if (played) return;
    if (!canPlay(table, hand, card, null)) {
      playSound("wrong");
      setMiss(card.id);
      later(() => setMiss(null), 450);
      return;
    }
    playSound("flip");
    setPlayed(card);
    later(() => {
      setPlayed(null);
      setRound((r) => r + 1);
    }, 1500);
  };

  return (
    <div className="card-match">
      <div className="card-match-pile">
        <CardFace card={top} />
        <AnimatePresence>
          {played && (
            <motion.div
              key={played.id}
              className="absolute inset-0"
              initial={{ y: 150, opacity: 0, scale: 0.9 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              transition={{ type: "spring", stiffness: 260, damping: 22 }}
            >
              <CardFace card={played} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <ul className="card-match-hand">
        {hand.map((card) => (
          <li key={`${round}-${card.id}`}>
            <motion.button
              type="button"
              className="card-match-card"
              onClick={() => tap(card)}
              animate={miss === card.id ? { x: [0, -8, 8, -5, 0] } : { x: 0, opacity: played?.id === card.id ? 0 : 1 }}
              transition={{ duration: 0.4 }}
            >
              <CardFace card={card} />
            </motion.button>
          </li>
        ))}
      </ul>
    </div>
  );
}
