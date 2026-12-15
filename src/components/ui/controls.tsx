"use client";

import { motion } from "motion/react";
import { Minus, Plus } from "lucide-react";
import { useId } from "react";
import { playSound } from "@/lib/sound";
import { useCopy } from "@/lib/i18n";
import { haptic } from "@/lib/settings";
import { COMMON } from "@/lib/strings";

/** Segmented choice with a gliding highlight. */
export function Segmented<T extends string | number>({
  value,
  options,
  onChange,
  label,
  size = "md",
}: {
  value: T;
  options: { value: T; label: string; hint?: string }[];
  onChange: (value: T) => void;
  label: string;
  size?: "sm" | "md";
}) {
  const id = useId();
  return (
    <div role="radiogroup" aria-label={label} className="relative flex w-full rounded-2xl border border-lavender/15 bg-ink/50 p-1">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => {
              if (!active) {
                playSound("tap");
                haptic(6);
                onChange(o.value);
              }
            }}
            className={`relative z-10 flex flex-1 flex-col items-center justify-center rounded-xl px-2 text-center transition-colors duration-300 ${
              size === "sm" ? "min-h-9 py-1.5" : "min-h-12 py-2"
            } ${active ? "text-ivory" : "text-haze hover:text-ivory"}`}
          >
            {active && (
              <motion.span
                layoutId={`seg-${id}`}
                className="absolute inset-0 -z-10 rounded-xl border border-blush/40 bg-gradient-to-b from-mystic/60 to-royal/70 shadow-[0_6px_20px_-8px_rgba(233,177,210,.6),inset_0_1px_0_rgba(255,255,255,.2)]"
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
              />
            )}
            <span className="font-condensed text-[0.82rem] font-semibold uppercase tracking-[0.14em]">{o.label}</span>
            {o.hint && size === "md" && <span className="mt-0.5 text-[0.68rem] leading-tight text-haze/80">{o.hint}</span>}
          </button>
        );
      })}
    </div>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => {
        playSound("tap");
        haptic(6);
        onChange(!checked);
      }}
      className="group flex w-full items-center justify-between gap-4 rounded-2xl px-1 py-2 text-left"
    >
      <span>
        <span className="block text-[0.95rem] font-semibold text-ivory">{label}</span>
        {description && <span className="mt-0.5 block text-sm text-haze">{description}</span>}
      </span>
      <span
        className={`relative h-7 w-12 shrink-0 rounded-full border transition-colors duration-300 ${
          checked ? "border-blush/60 bg-gradient-to-r from-mystic to-blush/80" : "border-lavender/20 bg-ink/60"
        }`}
      >
        <motion.span
          className="absolute top-[3px] h-5 w-5 rounded-full bg-ivory shadow-[0_2px_8px_rgba(0,0,0,.4)]"
          animate={{ left: checked ? 24 : 4 }}
          transition={{ type: "spring", stiffness: 500, damping: 32 }}
        />
      </span>
    </button>
  );
}

export function Stepper({
  value,
  min,
  max,
  onChange,
  label,
}: {
  value: number;
  min: number;
  max: number;
  onChange: (next: number) => void;
  label: string;
}) {
  const t = useCopy(COMMON);
  const step = (delta: number) => {
    const next = Math.max(min, Math.min(max, value + delta));
    if (next !== value) {
      playSound("tap");
      haptic(6);
      onChange(next);
    }
  };
  return (
    <div className="flex items-center gap-3" role="group" aria-label={label}>
      <button
        type="button"
        onClick={() => step(-1)}
        disabled={value <= min}
        aria-label={t.fewer(label)}
        className="glass-btn glass-btn--ghost glass-btn--icon"
      >
        <Minus className="h-4 w-4" />
      </button>
      <motion.span
        key={value}
        initial={{ y: -8, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="w-10 text-center font-display text-2xl font-semibold tabular-nums"
        aria-live="polite"
      >
        {value}
      </motion.span>
      <button
        type="button"
        onClick={() => step(1)}
        disabled={value >= max}
        aria-label={t.more(label)}
        className="glass-btn glass-btn--ghost glass-btn--icon"
      >
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}

export function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-3">
        <span className="font-condensed text-[0.78rem] font-semibold uppercase tracking-[0.22em] text-lavender">{label}</span>
        {hint && <span className="text-xs text-haze/80">{hint}</span>}
      </div>
      {children}
    </div>
  );
}
