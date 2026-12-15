"use client";

import { motion } from "motion/react";
import { LayoutGrid, RotateCcw, Settings2 } from "lucide-react";
import { Celebration } from "@/components/game/Celebration";
import { GlassButton } from "@/components/ui/GlassButton";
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

export function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode }) {
  return (
    <div className="panel flex flex-col items-center gap-1 rounded-2xl px-3 py-4 text-center">
      <span className="text-gold">{icon}</span>
      <span className="font-display text-2xl text-ivory tabular-nums">{value}</span>
      <span className="font-condensed text-[0.65rem] uppercase tracking-[0.22em] text-haze">{label}</span>
    </div>
  );
}

/** Animated winner banner used by every results screen. */
export function ResultsHero({
  tone,
  emblem,
  eyebrow,
  title,
  titleClass = "text-ivory",
  subtitle,
}: {
  tone: "gold" | "red" | "blue" | "dark";
  emblem: React.ReactNode;
  eyebrow: string;
  title: string;
  titleClass?: string;
  subtitle: string;
}) {
  return (
    <div className="relative">
      <div aria-hidden className="pointer-events-none absolute -top-32 left-1/2 h-[720px] w-[200vw] -translate-x-1/2">
        <Celebration tone={tone} />
      </div>
      <div className="relative text-center">
        <motion.div
          className="mx-auto flex h-28 w-28 items-center justify-center rounded-full border border-gold/50 bg-gradient-to-b from-plum to-ink shadow-[0_0_60px_-10px_rgba(231,197,138,.6)]"
          initial={{ scale: 0, rotate: -90 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 160, damping: 14, delay: 0.2 }}
        >
          {emblem}
        </motion.div>
        <motion.p className="eyebrow mt-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>
          {eyebrow}
        </motion.p>
        <motion.h2
          className={`text-glow mt-3 text-balance font-display text-[2.6rem] font-semibold leading-[1.05] sm:text-7xl ${titleClass}`}
          initial={{ opacity: 0, y: 30, letterSpacing: "0.3em" }}
          animate={{ opacity: 1, y: 0, letterSpacing: "0.02em" }}
          transition={{ delay: 0.6, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        >
          {title}
        </motion.h2>
        <motion.p className="mx-auto mt-4 max-w-md text-haze" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9 }}>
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
    <div className="mt-12 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
      <GlassButton variant="primary" size="lg" icon={<RotateCcw className="h-4 w-4" />} onClick={onRematch} sound="reveal">
        {rematchLabel ?? t.playAgain}
      </GlassButton>
      <GlassButton variant="secondary" size="lg" icon={<Settings2 className="h-4 w-4" />} onClick={onLobby}>
        {t.toLobby}
      </GlassButton>
      <GlassButton variant="ghost" size="lg" icon={<LayoutGrid className="h-4 w-4" />} onClick={onDashboard}>
        {t.allGames}
      </GlassButton>
    </div>
  );
}

/** A small framed section heading for results pages. */
export function ResultsSection({ title, children, aside }: { title: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <section className="mt-10">
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <h3 className="font-display text-xl">{title}</h3>
        {aside}
      </div>
      {children}
    </section>
  );
}
