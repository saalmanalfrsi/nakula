"use client";

import { motion } from "motion/react";
import { useId } from "react";
import { LANGS, setLang, useLang, type Lang } from "@/lib/i18n";
import { playSound } from "@/lib/sound";

const NAMES: Record<Lang, string> = { en: "English", id: "Bahasa Indonesia" };

/** EN / ID switch with a gliding highlight. */
export function LangToggle({ className = "inline-flex" }: { className?: string }) {
  const lang = useLang();
  const id = useId();
  return (
    <div
      role="radiogroup"
      aria-label={lang === "id" ? "Bahasa" : "Language"}
      className={`relative h-10 shrink-0 items-center rounded-full border border-ivory/15 bg-ink/40 p-1 ${className}`}
    >
      {LANGS.map((l) => {
        const active = l === lang;
        return (
          <button
            key={l}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={NAMES[l]}
            lang={l}
            onClick={() => {
              if (active) return;
              playSound("tap");
              setLang(l);
            }}
            className={`relative z-10 h-8 min-w-9 rounded-full px-2 font-condensed text-[0.78rem] font-semibold uppercase tracking-[0.12em] transition-colors duration-300 ${
              active ? "text-ink" : "text-haze hover:text-ivory"
            }`}
          >
            {active && (
              <motion.span
                layoutId={`lang-${id}`}
                className="absolute inset-0 -z-10 rounded-full bg-gradient-to-b from-ivory to-lavender shadow-[0_4px_14px_-4px_rgba(233,177,210,.8)]"
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
              />
            )}
            {l}
          </button>
        );
      })}
    </div>
  );
}
