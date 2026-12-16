"use client";

import { motion } from "motion/react";
import { useId } from "react";
import { LANGS, setLang, useLang, type Lang } from "@/lib/i18n";
import { playSound } from "@/lib/sound";

const NAMES: Record<Lang, string> = { en: "English", id: "Bahasa Indonesia" };

/** EN and ID side by side; a vermilion stroke slides under the one in use. */
export function LangToggle({ className = "inline-flex" }: { className?: string }) {
  const lang = useLang();
  const id = useId();
  return (
    <div role="radiogroup" aria-label={lang === "id" ? "Bahasa" : "Language"} className={`shrink-0 items-center ${className}`}>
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
            className={`relative h-10 min-w-10 px-2 font-display text-[0.95rem] transition-colors duration-300 ${active ? "text-washi" : "text-dusk hover:text-washi"}`}
          >
            {l.toUpperCase()}
            {active && <motion.span layoutId={`lang-${id}`} className="absolute inset-x-2 bottom-1 h-[3px] bg-shu" transition={{ type: "spring", stiffness: 420, damping: 30 }} />}
          </button>
        );
      })}
    </div>
  );
}
