"use client";

import { motion } from "motion/react";
import type { Team } from "@/lib/games/teams";
import { useCopy } from "@/lib/i18n";
import { COMMON } from "@/lib/strings";

/**
 * A team's corner of the scoreboard: a cloth in its color. The team on turn
 * stands wide, the other steps back. `fill` (0 to 1) dyes the cloth like a
 * progress bar.
 */
export function TeamCloth({ team, active, fill, children }: { team: Team; active: boolean; fill?: number; children: React.ReactNode }) {
  const c = useCopy(COMMON);
  const red = team === "red";
  const dye = red ? "bg-[#b5344b]" : "bg-[#245a9c]";
  const undyed = red ? "bg-[#6b1f31]" : "bg-[#17365f]";
  return (
    <motion.div
      className={`relative flex min-w-0 flex-1 items-baseline gap-2 overflow-hidden rounded-[4px] px-3 py-1.5 text-washi sm:px-4 ${red ? "" : "flex-row-reverse"} ${fill == null ? dye : undyed}`}
      initial={false}
      animate={{ opacity: active ? 1 : 0.5, flexGrow: active ? 1.6 : 1 }}
      transition={{ type: "spring", stiffness: 180, damping: 22 }}
    >
      {fill != null && (
        <motion.span
          aria-hidden
          className={`absolute inset-0 ${dye} ${red ? "origin-left" : "origin-right"}`}
          initial={false}
          animate={{ scaleX: Math.min(1, fill) }}
          transition={{ type: "spring", stiffness: 90, damping: 18 }}
        />
      )}
      <span className="sr-only">{c.team[team]}</span>
      <span aria-hidden className="relative truncate text-sm font-bold sm:text-base">
        {c.teamShort[team]}
      </span>
      <span className={`relative flex items-baseline gap-1 ${red ? "ml-auto" : "mr-auto"}`}>{children}</span>
    </motion.div>
  );
}

/** A score that drops in when it changes, with a quiet "of 9" beside it. */
export function ClothNumber({ value, of }: { value: number; of: string }) {
  return (
    <>
      <motion.span key={value} initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="font-display text-2xl tabular-nums sm:text-3xl">
        {value}
      </motion.span>
      <span className="whitespace-nowrap text-xs opacity-75 sm:text-sm">{of}</span>
    </>
  );
}
