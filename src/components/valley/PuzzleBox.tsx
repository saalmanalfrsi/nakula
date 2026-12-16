"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { useLater } from "@/components/game/useLater";
import { defineCopy, useCopy } from "@/lib/i18n";
import { haptic } from "@/lib/settings";
import { playSound } from "@/lib/sound";

interface Puzzle {
  words: [string, string, string, string];
  clues: [string, string, string];
  code: [number, number, number];
}

const COPY = defineCopy({
  en: {
    box: "Puzzle box. Match each clue to a word's number.",
    drum: (clue: string, n: number) => `${clue}: ${n}. Turn`,
    puzzles: [
      { words: ["SKY", "GOLD", "RIVER", "FIRE"], clues: ["cloud", "coin", "smoke"], code: [1, 2, 4] },
      { words: ["KING", "SNOW", "BREAD", "NIGHT"], clues: ["flour", "crown", "stars"], code: [3, 1, 4] },
      { words: ["FOREST", "CLOCK", "SALT", "DANCE"], clues: ["late", "music", "sea"], code: [2, 4, 3] },
    ] as Puzzle[],
  },
  id: {
    box: "Kotak teka teki. Cocokkan tiap petunjuk dengan nomor katanya.",
    drum: (clue: string, n: number) => `${clue}: ${n}. Putar`,
    puzzles: [
      { words: ["LANGIT", "EMAS", "SUNGAI", "API"], clues: ["awan", "koin", "asap"], code: [1, 2, 4] },
      { words: ["RAJA", "SALJU", "ROTI", "MALAM"], clues: ["tepung", "mahkota", "bintang"], code: [3, 1, 4] },
      { words: ["HUTAN", "JAM", "GARAM", "TARI"], clues: ["telat", "musik", "laut"], code: [2, 4, 3] },
    ],
  },
});

const digit = (turns: number) => (turns % 4) + 1;

/** Cipher in miniature: turn three drums until they answer the three clues. */
export function PuzzleBox() {
  const t = useCopy(COPY);
  const later = useLater();
  const [round, setRound] = useState(0);
  const [turns, setTurns] = useState([0, 0, 0]);
  const [solved, setSolved] = useState(false);
  const puzzle = t.puzzles[round % t.puzzles.length];

  const spin = (i: number) => {
    if (solved) return;
    const next = turns.map((n, k) => (k === i ? n + 1 : n));
    setTurns(next);
    playSound("tick");
    haptic(8);
    if (!next.every((n, k) => digit(n) === puzzle.code[k])) return;
    setSolved(true);
    later(() => playSound("reveal"), 250);
    later(() => playSound("score"), 650);
    later(() => {
      setSolved(false);
      setRound((r) => r + 1);
    }, 3200);
  };

  return (
    <div className="kura" role="group" aria-label={t.box}>
      <div className="kura-pole" aria-hidden />
      <div className="kura-slips">
        {puzzle.words.map((w, i) => (
          <div key={i} className="kura-slip" style={{ "--lag": `${i * 0.4}s` } as React.CSSProperties}>
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span key={w} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ delay: i * 0.06 }} className="flex h-full flex-col items-center justify-center">
                <b>{i + 1}</b>
                <span>{w}</span>
              </motion.span>
            </AnimatePresence>
          </div>
        ))}
      </div>
      <div className="relative">
        <motion.div
          aria-hidden
          className="kura-light"
          initial={false}
          animate={{ opacity: solved ? 1 : 0, scaleY: solved ? 1 : 0.2 }}
          transition={{ duration: solved ? 0.7 : 0.35, ease: [0.22, 1, 0.36, 1] }}
        />
        <motion.div
          aria-hidden
          className="kura-lid"
          initial={false}
          animate={{ y: solved ? "-130%" : "0%" }}
          transition={{ type: "spring", stiffness: solved ? 90 : 300, damping: solved ? 11 : 20 }}
        />
        <div className="kura-box">
          {turns.map((n, i) => (
            <button key={i} type="button" onClick={() => spin(i)} aria-label={t.drum(puzzle.clues[i], digit(n))} className="kura-drum">
              <span className="kura-clue">{puzzle.clues[i]}</span>
              <span className={`kura-window ${solved ? "kura-window--lit" : ""}`}>
                <AnimatePresence initial={false}>
                  <motion.span
                    key={n}
                    className="absolute inset-0 flex items-center justify-center"
                    initial={{ y: "100%" }}
                    animate={{ y: "0%" }}
                    exit={{ y: "-100%" }}
                    transition={{ type: "spring", stiffness: 320, damping: 22 }}
                  >
                    {digit(n)}
                  </motion.span>
                </AnimatePresence>
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
