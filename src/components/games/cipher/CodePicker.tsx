"use client";

import { AnimatePresence, motion } from "motion/react";
import { Delete } from "lucide-react";
import { defineCopy, useCopy } from "@/lib/i18n";
import { playSound } from "@/lib/sound";
import { haptic } from "@/lib/settings";

const COPY = defineCopy({
  en: {
    clueSlot: (n: number, clue: string, d: string) => `Clue ${n}, ${clue}: ${d}`,
    slot: (n: number, d: string) => `Slot ${n}: ${d}`,
    empty: "empty",
    digit: (d: number) => `Digit ${d}`,
    clear: "Clear code",
  },
  id: {
    clueSlot: (n: number, clue: string, d: string) => `Petunjuk ${n}, ${clue}: ${d}`,
    slot: (n: number, d: string) => `Slot ${n}: ${d}`,
    empty: "kosong",
    digit: (d: number) => `Angka ${d}`,
    clear: "Hapus kode",
  },
});

/**
 * Pick a three digit code from 1 to 4 without repeats. Tapping a digit fills
 * the next slot; tapping a filled slot clears it.
 */
export function CodePicker({
  value,
  onChange,
  clues,
  tone = "neutral",
}: {
  value: (number | null)[];
  onChange: (next: (number | null)[]) => void;
  clues?: string[];
  tone?: "red" | "blue" | "neutral";
}) {
  const t = useCopy(COPY);
  const used = new Set(value.filter((d): d is number => d != null));
  const accent =
    tone === "red" ? "border-red-team/70 bg-red-team/20" : tone === "blue" ? "border-blue-team/70 bg-blue-team/20" : "border-gold/60 bg-gold/15";

  const put = (d: number) => {
    if (used.has(d)) return;
    const slot = value.findIndex((v) => v == null);
    if (slot < 0) return;
    playSound("select");
    haptic(6);
    const next = value.slice();
    next[slot] = d;
    onChange(next);
  };

  const clear = (slot: number) => {
    if (value[slot] == null) return;
    playSound("tap");
    const next = value.slice();
    next[slot] = null;
    onChange(next);
  };

  return (
    <div data-tour="picker">
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {value.map((d, i) => (
          <button
            key={i}
            type="button"
            onClick={() => clear(i)}
            aria-label={clues ? t.clueSlot(i + 1, clues[i], String(d ?? t.empty)) : t.slot(i + 1, String(d ?? t.empty))}
            className={`relative flex flex-col items-center justify-center gap-1 rounded-2xl border-2 px-2 py-3 transition-colors duration-300 ${
              d != null ? accent : "border-dashed border-lavender/25 bg-ink/40"
            }`}
          >
            {clues && <span className="w-full truncate text-center text-xs text-haze sm:text-sm">{clues[i]}</span>}
            <span className="relative flex h-12 items-center justify-center">
              <AnimatePresence mode="popLayout">
                <motion.span
                  key={d ?? "empty"}
                  initial={{ y: 16, opacity: 0, rotateX: -80 }}
                  animate={{ y: 0, opacity: 1, rotateX: 0 }}
                  exit={{ y: -16, opacity: 0 }}
                  className={`font-display text-4xl ${d != null ? "text-ivory" : "text-dusk"}`}
                >
                  {d ?? "?"}
                </motion.span>
              </AnimatePresence>
            </span>
          </button>
        ))}
      </div>
      <div className="mt-4 grid grid-cols-5 gap-2">
        {[1, 2, 3, 4].map((d) => (
          <button
            key={d}
            type="button"
            disabled={used.has(d) || !value.some((v) => v == null)}
            onClick={() => put(d)}
            className="glass-btn glass-btn--secondary glass-btn--md !h-14 !px-0 font-display !text-2xl"
            aria-label={t.digit(d)}
          >
            {d}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            playSound("tap");
            onChange([null, null, null]);
          }}
          disabled={value.every((v) => v == null)}
          className="glass-btn glass-btn--ghost glass-btn--md !h-14 !px-0"
          aria-label={t.clear}
        >
          <Delete className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}

export function isComplete(value: (number | null)[]): value is number[] {
  return value.length === 3 && value.every((d) => d != null);
}
