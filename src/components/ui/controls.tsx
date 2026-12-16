"use client";

import { motion } from "motion/react";
import { useId } from "react";
import { playSound } from "@/lib/sound";
import { useCopy } from "@/lib/i18n";
import { haptic } from "@/lib/settings";
import { COMMON } from "@/lib/strings";

/** One choice out of a few, marked by a paper tile that slides along a lacquer rail. */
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
    <div role="radiogroup" aria-label={label} className="rail relative flex w-full rounded-[6px] bg-[#0b0617] p-1 shadow-[inset_0_0_0_1px_rgba(198,167,242,.2)]">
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
            className={`relative z-10 flex min-h-11 flex-1 flex-col items-center justify-center rounded-[4px] px-1.5 py-1.5 text-center transition-colors duration-200 ${
              active ? "text-sumi" : "text-haze hover:text-ivory"
            }`}
          >
            {active && (
              <motion.span
                layoutId={`seg-${id}`}
                className="absolute inset-0 -z-10 rounded-[4px] bg-washi shadow-[inset_0_-3px_0_#e0525a]"
                transition={{ type: "spring", stiffness: 420, damping: 30 }}
              />
            )}
            <span className="text-[0.9375rem] font-bold leading-tight">{o.label}</span>
            {o.hint && size === "md" && <span className={`mt-0.5 text-xs leading-tight ${active ? "text-sumi/75" : "text-haze/80"}`}>{o.hint}</span>}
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
      className="flex min-h-11 w-full items-center justify-between gap-4 text-left"
    >
      <span>
        <span className="block font-bold text-ivory">{label}</span>
        {description && <span className="mt-0.5 block text-sm text-haze">{description}</span>}
      </span>
      <span
        className={`relative h-8 w-[3.75rem] shrink-0 rounded-[5px] transition-colors duration-300 ${
          checked ? "bg-shu" : "bg-[#0b0617] shadow-[inset_0_0_0_1px_rgba(198,167,242,.25)]"
        }`}
      >
        <motion.span
          className={`knob absolute top-1 h-6 w-6 rounded-[3px] ${checked ? "bg-washi" : "bg-[#7f6ba3]"}`}
          initial={false}
          animate={{ left: checked ? 32 : 4 }}
          transition={{ type: "spring", stiffness: 480, damping: 26 }}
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
  const sign = "block h-[3px] w-4 rounded-full bg-current";
  return (
    <div className="flex items-center gap-2" role="group" aria-label={label}>
      <button type="button" onClick={() => step(-1)} disabled={value <= min} aria-label={t.fewer(label)} className="plate plate--ghost plate--icon">
        <span className={sign} />
      </button>
      <motion.span
        key={value}
        initial={{ y: -8, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="w-11 text-center font-display text-3xl tabular-nums text-washi"
        aria-live="polite"
      >
        {value}
      </motion.span>
      <button type="button" onClick={() => step(1)} disabled={value >= max} aria-label={t.more(label)} className="plate plate--ghost plate--icon">
        <span className={sign} />
        <span className={`${sign} absolute rotate-90`} />
      </button>
    </div>
  );
}

export function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <div className="space-y-2.5">
      <div className="flex items-baseline justify-between gap-3">
        <span className="font-bold text-ivory">{label}</span>
        {hint && <span className="text-sm text-haze">{hint}</span>}
      </div>
      {children}
    </div>
  );
}
