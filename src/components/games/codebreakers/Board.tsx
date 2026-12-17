"use client";

import type { BoardSize } from "@/lib/games/codebreakers/engine";

/** Responsive card grid sized so the full board fits the screen. */
export function BoardGrid({ size, children, label, tour }: { size: BoardSize; children: React.ReactNode; label: string; tour?: string }) {
  const cols = size === 25 ? "grid-cols-5" : "grid-cols-4 md:grid-cols-5";
  return (
    <div role="grid" aria-label={label} data-tour={tour} className={`board-${size} mx-auto grid w-full ${cols} gap-1.5 sm:gap-2.5 md:gap-3`}>
      {children}
    </div>
  );
}

export function BoardCell({ size, children }: { size: BoardSize; children: React.ReactNode }) {
  return (
    <div role="gridcell" className={`relative ${size === 25 ? "aspect-[5/6]" : "aspect-square"} md:aspect-[3/2] short:aspect-[3/1]`}>
      {children}
    </div>
  );
}
