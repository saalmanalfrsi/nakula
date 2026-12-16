"use client";

import { motion } from "motion/react";
import { Celebration } from "@/components/game/Celebration";
import { PlateButton } from "@/components/ui/PlateButton";
import { useCopy } from "@/lib/i18n";
import { COMMON, TIME } from "@/lib/strings";

export function formatDuration(sec: number, fmt: (m: number, s: number) => string = TIME.en.duration): string {
  return fmt(Math.floor(sec / 60), sec % 60);
}

/** Duration formatter in the reader's language. */
export function useDuration(): (sec: number) => string {
  const t = useCopy(TIME);
  return (sec) => formatDuration(sec, t.duration);
}

/** The numbers of a match on one ruled line. */
export function Stats({ items, className = "" }: { items: { label: string; value: React.ReactNode }[]; className?: string }) {
  return (
    <motion.dl
      className={`mx-auto flex max-w-2xl justify-between gap-2 border-y border-lavender/20 py-4 text-center ${className}`}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.9 }}
    >
      {items.map((s) => (
        <div key={s.label} className="flex min-w-0 flex-1 flex-col-reverse">
          <dt className="text-[0.8125rem] leading-tight text-haze sm:text-sm">{s.label}</dt>
          <dd className="whitespace-nowrap font-display text-2xl tabular-nums text-washi sm:text-3xl">{s.value}</dd>
        </div>
      ))}
    </motion.dl>
  );
}

/** Animated winner banner used by every results screen. */
export function ResultsHero({
  tone,
  emblem,
  title,
  titleClass = "text-washi",
  subtitle,
}: {
  tone: "gold" | "red" | "blue" | "dark";
  /** Id of a drawing in the sprite, usually a mask. */
  emblem?: string;
  title: string;
  titleClass?: string;
  subtitle: string;
}) {
  return (
    <div className="relative">
      <div aria-hidden className="pointer-events-none absolute -top-24 left-1/2 h-[calc(100%+9rem)] w-screen -translate-x-1/2 overflow-hidden [mask-image:linear-gradient(#000_70%,transparent)]">
        <Celebration tone={tone} />
      </div>
      <div className="relative text-center">
        {emblem && (
          <motion.svg
            viewBox="0 0 100 100"
            aria-hidden
            className="mx-auto h-36 w-36 drop-shadow-[0_18px_24px_rgba(5,2,12,.6)] sm:h-48 sm:w-48 short:h-28 short:w-28"
            initial={{ y: -260 }}
            animate={{ y: 0 }}
            transition={{ type: "spring", stiffness: 110, damping: 12, delay: 0.15 }}
          >
            <use href={`#${emblem}`} />
          </motion.svg>
        )}
        <motion.h2
          className={`mt-3 text-balance font-display text-[2.8rem] leading-none sm:text-7xl ${titleClass}`}
          initial={{ opacity: 0, y: 40, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: "spring", stiffness: 150, damping: 14, delay: 0.45 }}
        >
          {title}
        </motion.h2>
        <motion.p className="mx-auto mt-4 max-w-md text-lg text-haze" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }}>
          {subtitle}
        </motion.p>
      </div>
    </div>
  );
}

export function ResultsActions({
  onRematch,
  onLobby,
  onDashboard,
  rematchLabel,
}: {
  onRematch: () => void;
  onLobby: () => void;
  onDashboard: () => void;
  rematchLabel?: string;
}) {
  const t = useCopy(COMMON);
  return (
    <div className="relative mt-12 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
      <PlateButton variant="primary" size="lg" onClick={onRematch} sound="reveal">
        {rematchLabel ?? t.playAgain}
      </PlateButton>
      <PlateButton variant="secondary" size="lg" onClick={onLobby}>
        {t.toLobby}
      </PlateButton>
      <PlateButton variant="ghost" size="lg" onClick={onDashboard}>
        {t.allGames}
      </PlateButton>
    </div>
  );
}

/** A titled block on a results page. */
export function ResultsSection({ title, children, aside }: { title: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <section className="relative mt-12">
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <h3 className="font-display text-2xl text-washi">{title}</h3>
        {aside}
      </div>
      {children}
    </section>
  );
}
