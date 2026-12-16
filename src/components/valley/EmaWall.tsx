"use client";

import { motion } from "motion/react";
import { useState } from "react";
import { useLater } from "@/components/game/useLater";
import { defineCopy, useCopy } from "@/lib/i18n";
import { cryptoRng, mulberry32, shuffle } from "@/lib/random";
import { haptic } from "@/lib/settings";
import { playSound } from "@/lib/sound";

type Side = "red" | "blue" | "neutral" | "assassin";

const SIDES: Side[] = ["red", "red", "red", "red", "red", "blue", "blue", "blue", "blue", "neutral", "neutral", "assassin"];
const SYMBOL: Record<Side, string> = { red: "#nk-kitsune", blue: "#nk-wave", neutral: "#nk-lantern", assassin: "#nk-oni" };
const BACK: Record<Side, string> = { red: "#a82f45", blue: "#1f5290", neutral: "#b99a72", assassin: "#1a0610" };

const COPY = defineCopy({
  en: {
    wall: "Word plaques. Tap one to turn it.",
    side: { red: "Red", blue: "Blue", neutral: "Villager", assassin: "Assassin" } as Record<Side, string>,
    words: ["MOON", "SWORD", "TEA", "BRIDGE", "CROWN", "STORM", "MIRROR", "FOX", "SHIP", "SILK", "GHOST", "DRUM", "PEARL", "MASK", "TOWER", "SNOW", "ANCHOR", "FLUTE", "TIGER", "LETTER", "GARDEN", "KNIFE", "CLOUD", "BELL"],
  },
  id: {
    wall: "Papan kata. Ketuk satu untuk membaliknya.",
    side: { red: "Merah", blue: "Biru", neutral: "Warga", assassin: "Assassin" },
    words: ["BULAN", "PEDANG", "TEH", "JEMBATAN", "MAHKOTA", "BADAI", "CERMIN", "RUBAH", "KAPAL", "SUTRA", "HANTU", "GENDANG", "MUTIARA", "TOPENG", "MENARA", "SALJU", "JANGKAR", "SULING", "HARIMAU", "SURAT", "TAMAN", "PISAU", "AWAN", "LONCENG"],
  },
});

const deal = (rng: () => number) => ({
  picks: shuffle(Array.from({ length: 24 }, (_, i) => i), rng).slice(0, 12),
  sides: shuffle(SIDES, rng),
});

/** Codebreakers in miniature: a shrine rack of wooden wish plaques. */
export function EmaWall() {
  const t = useCopy(COPY);
  const later = useLater();
  const [board, setBoard] = useState(() => deal(mulberry32(11)));
  const [open, setOpen] = useState<number[]>([]);
  const [ended, setEnded] = useState<"doom" | "won" | null>(null);

  const turn = (i: number) => {
    if (ended || open.includes(i)) return;
    const side = board.sides[i];
    const next = [...open, i];
    setOpen(next);
    playSound(side === "red" ? "correct" : side === "assassin" ? "assassin" : side === "blue" ? "wrong" : "neutral");
    haptic(side === "assassin" ? [30, 50, 80] : 10);
    const won = next.filter((n) => board.sides[n] === "red").length === 5;
    if (side !== "assassin" && !won) return;
    setEnded(won ? "won" : "doom");
    if (won) later(() => playSound("victory"), 300);
    later(() => setOpen(Array.from({ length: 12 }, (_, n) => n)), 700);
    later(() => setOpen([]), 2600);
    later(() => {
      setBoard(deal(cryptoRng()));
      setEnded(null);
    }, 3050);
  };

  return (
    <div className={`ema-rack ${ended === "doom" ? "anim-shake" : ""}`} role="group" aria-label={t.wall}>
      <svg viewBox="0 0 600 74" className="ema-roof" aria-hidden>
        <path d="M0 62C70 60 120 46 168 14H432C480 46 530 60 600 62L592 74C520 72 470 66 440 58H160C130 66 80 72 8 74Z" fill="#241a44" />
        <path d="M0 62C70 60 120 46 168 14M432 14C480 46 530 60 600 62" stroke="#7a70b8" strokeWidth="2" fill="none" />
        <rect x="160" y="6" width="280" height="10" rx="3" fill="#34265c" />
        <path d="M204 16L176 56M252 16L238 57M300 16V57M348 16L362 57M396 16L424 56" stroke="#3b2d6a" strokeWidth="2.500" />
      </svg>
      <div className="ema-grid">
        {board.picks.map((word, i) => {
          const shown = open.includes(i);
          const side = board.sides[i];
          return (
            <div key={i} className="ema-cell">
              <button
                type="button"
                onClick={() => turn(i)}
                aria-label={shown ? `${t.words[word]}, ${t.side[side]}` : t.words[word]}
                className="ema-plaque"
                style={{ "--lag": `${(i % 4) * 0.07}s` } as React.CSSProperties}
              >
                <motion.span
                  className="preserve-3d absolute inset-0 block"
                  initial={false}
                  animate={{ rotateY: shown ? 180 : 0 }}
                  transition={{ type: "spring", stiffness: 150, damping: 15, delay: ended && !open.includes(i) ? (i % 4) * 0.05 : 0 }}
                >
                  <span className="ema-face backface-hidden">
                    <span>{t.words[word]}</span>
                  </span>
                  <span className="ema-face ema-back backface-hidden" style={{ background: BACK[side] }}>
                    <svg viewBox="0 0 100 100" className="h-[74%] w-auto" aria-hidden>
                      <use href={SYMBOL[side]} />
                    </svg>
                  </span>
                </motion.span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
