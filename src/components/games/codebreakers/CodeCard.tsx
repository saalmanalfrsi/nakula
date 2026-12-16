"use client";

import { motion } from "motion/react";
import type { Identity } from "@/lib/games/codebreakers/engine";
import { defineCopy, useCopy } from "@/lib/i18n";

export const CARD_COPY = defineCopy({
  en: {
    identity: { red: "Red agent", blue: "Blue agent", neutral: "Villager", assassin: "Assassin" } as Record<Identity, string>,
    tapAgain: "Tap again",
    revealedAs: (word: string, who: string) => `${word}, revealed as ${who}`,
    selected: (word: string) => `${word}. Selected. Tap again to reveal.`,
    found: "already found",
  },
  id: {
    identity: { red: "Agen Merah", blue: "Agen Biru", neutral: "Warga", assassin: "Assassin" },
    tapAgain: "Ketuk lagi",
    revealedAs: (word: string, who: string) => `${word}, ternyata ${who}`,
    selected: (word: string) => `${word}. Terpilih. Ketuk lagi untuk membuka.`,
    found: "sudah ditemukan",
  },
});

export const IDENTITY_META: Record<Identity, { emblem: string; dot: string }> = {
  red: { emblem: "nk-kitsune", dot: "bg-[#d2475d]" },
  blue: { emblem: "nk-wave", dot: "bg-[#3f86d6]" },
  neutral: { emblem: "nk-lantern", dot: "bg-parchment" },
  assassin: { emblem: "nk-oni", dot: "bg-ink ring-1 ring-ember" },
};

/** Longer words take smaller type, so every word fits its plaque. */
const fit = (word: string) => ({ "--len": Math.max(5, word.length) }) as React.CSSProperties;

function Emblem({ id, className }: { id: string; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <use href={`#${id}`} />
    </svg>
  );
}

/** The public side of a plaque: bare wood and one word. */
function Back({ word }: { word: string }) {
  return (
    <span className="plaque plaque--wood backface-hidden">
      <span className="plaque-word" style={fit(word)}>
        {word}
      </span>
    </span>
  );
}

function Face({ word, identity }: { word: string; identity: Identity }) {
  return (
    <span className={`plaque plaque--${identity} plaque--open backface-hidden [transform:rotateY(180deg)]`}>
      <Emblem id={IDENTITY_META[identity].emblem} className="plaque-emblem" />
      <span className="plaque-word" style={fit(word)}>
        {word}
      </span>
    </span>
  );
}

export type Flash = { index: number; kind: "good" | "bad" | "doom" } | null;

/**
 * A Codebreakers card, hung like a wooden prayer plaque. In public mode it only knows its identity once
 * revealed; the face is not rendered at all before that.
 */
export function CodeCard({
  index,
  word,
  identity,
  revealed,
  selected = false,
  disabled = false,
  flash,
  onPress,
  dealDelay = 0,
}: {
  index: number;
  word: string;
  identity: Identity | null;
  revealed: boolean;
  selected?: boolean;
  disabled?: boolean;
  flash?: Flash;
  onPress?: (index: number) => void;
  dealDelay?: number;
}) {
  const t = useCopy(CARD_COPY);
  const showFace = revealed && identity !== null;
  const myFlash = flash && flash.index === index ? flash.kind : null;
  return (
    <motion.button
      type="button"
      onClick={() => onPress?.(index)}
      disabled={disabled || revealed}
      aria-pressed={selected}
      aria-label={revealed && identity ? t.revealedAs(word, t.identity[identity]) : selected ? t.selected(word) : word}
      className={`plaque-slot perspective ${selected ? "plaque-slot--picked" : ""} ${myFlash === "bad" ? "anim-shake" : ""} ${revealed ? "cursor-default" : disabled ? "cursor-not-allowed" : "cursor-pointer"}`}
      initial={{ opacity: 0, y: -30 }}
      animate={{ opacity: 1, y: selected ? -5 : 0, scale: selected ? 1.05 : 1 }}
      whileHover={!revealed && !disabled ? { y: -3 } : undefined}
      whileTap={!revealed && !disabled ? { scale: 0.96 } : undefined}
      transition={{ type: "spring", stiffness: 300, damping: 24, delay: dealDelay }}
    >
      <motion.div
        className="preserve-3d absolute inset-0"
        initial={false}
        animate={{ rotateY: showFace ? 180 : 0 }}
        transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
      >
        <Back word={word} />
        {showFace && identity && <Face word={word} identity={identity} />}
      </motion.div>

      {selected && (
        <motion.span
          className="pointer-events-none absolute -bottom-2.5 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-[3px] bg-shu px-2 py-0.5 text-[0.6875rem] font-bold text-white sm:text-sm"
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {t.tapAgain}
        </motion.span>
      )}

      {myFlash === "good" && (
        <motion.span
          aria-hidden
          className="pointer-events-none absolute -inset-1 rounded-[4px] border-2 border-gold"
          initial={{ opacity: 1, scale: 1 }}
          animate={{ opacity: 0, scale: 1.25 }}
          transition={{ duration: 1.1, delay: 0.5 }}
        />
      )}
      {myFlash === "doom" && (
        <motion.span
          aria-hidden
          className="pointer-events-none absolute -inset-6 rounded-full bg-[radial-gradient(circle,rgba(255,110,60,.55),transparent_70%)]"
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: [0, 1, 0], scale: 2 }}
          transition={{ duration: 1.4, delay: 0.4 }}
        />
      )}
    </motion.button>
  );
}

/** Spymaster key card: colored by identity, never flipped. */
export function KeyCard({ word, identity, revealed, dealDelay = 0 }: { word: string; identity: Identity; revealed: boolean; dealDelay?: number }) {
  const t = useCopy(CARD_COPY);
  return (
    <motion.div
      className="plaque-slot"
      initial={{ opacity: 0, y: -16 }}
      animate={{ opacity: revealed ? 0.32 : 1, y: 0 }}
      transition={{ delay: dealDelay, duration: 0.35 }}
      aria-label={`${word}: ${t.identity[identity]}${revealed ? `, ${t.found}` : ""}`}
      role="img"
    >
      <span className={`plaque plaque--${identity}`}>
        <Emblem id={IDENTITY_META[identity].emblem} className="plaque-emblem" />
        <span className={`plaque-word ${revealed ? "line-through" : ""}`} style={fit(word)}>
          {word}
        </span>
      </span>
    </motion.div>
  );
}
