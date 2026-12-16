"use client";

import { defineCopy, useCopy } from "@/lib/i18n";
import { playSound } from "@/lib/sound";
import { haptic } from "@/lib/settings";
import { Drum } from "./Drum";

const COPY = defineCopy({
  en: {
    wheel: (n: number, clue: string, d: string) => `Wheel ${n}, ${clue}: ${d}`,
    empty: "empty",
    digit: (d: number) => `Digit ${d}`,
    clear: "Clear",
  },
  id: {
    wheel: (n: number, clue: string, d: string) => `Roda ${n}, ${clue}: ${d}`,
    empty: "kosong",
    digit: (d: number) => `Angka ${d}`,
    clear: "Hapus",
  },
});

/**
 * Pick a three digit code from 1 to 4 without repeats, on a lock with one
 * wheel under each clue. A digit rolls the next free wheel; tapping a set
 * wheel frees it again.
 */
export function CodePicker({ value, onChange, clues }: { value: (number | null)[]; onChange: (next: (number | null)[]) => void; clues: string[] }) {
  const t = useCopy(COPY);
  const used = new Set(value.filter((d): d is number => d != null));
  const full = !value.some((v) => v == null);

  const put = (d: number) => {
    const slot = value.findIndex((v) => v == null);
    if (used.has(d) || slot < 0) return;
    playSound("select");
    haptic(6);
    onChange(value.map((v, i) => (i === slot ? d : v)));
  };

  const clear = (slot: number) => {
    if (value[slot] == null) return;
    playSound("tap");
    onChange(value.map((v, i) => (i === slot ? null : v)));
  };

  return (
    <div>
      <div data-tour="clues" className="grid grid-cols-3 gap-2 sm:gap-4">
        {value.map((d, i) => (
          <button key={i} type="button" onClick={() => clear(i)} aria-label={t.wheel(i + 1, clues[i], String(d ?? t.empty))} className="flex min-w-0 flex-col justify-end gap-2.5">
            <ClueText clue={clues[i]} />
            <Drum digit={d} />
          </button>
        ))}
      </div>
      <div data-tour="picker" className="mt-5 grid grid-cols-[repeat(4,1fr)_1.15fr] gap-2">
        {[1, 2, 3, 4].map((d) => (
          <button key={d} type="button" disabled={used.has(d) || full} onClick={() => put(d)} className="digit-key" aria-label={t.digit(d)}>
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
          className="min-h-12 text-sm font-bold text-haze underline-offset-4 hover:text-washi hover:underline disabled:opacity-35"
        >
          {t.clear}
        </button>
      </div>
    </div>
  );
}

/** A clue above its wheel. Long clues wrap and shrink instead of being cut off. */
export function ClueText({ clue }: { clue: string }) {
  const longest = Math.max(...clue.split(/\s+/).map((w) => w.length), 4);
  return (
    <span className="block text-center [container-type:inline-size]">
      <span className="clue-text" style={{ "--len": longest } as React.CSSProperties}>
        {clue}
      </span>
    </span>
  );
}

export function isComplete(value: (number | null)[]): value is number[] {
  return value.length === 3 && value.every((d) => d != null);
}
