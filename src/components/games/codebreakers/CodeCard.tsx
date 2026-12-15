"use client";

import { motion } from "motion/react";
import { Check } from "lucide-react";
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

export const IDENTITY_META: Record<
  Identity,
  { emblem: string; face: string; ring: string; text: string; band: string; key: string; dot: string }
> = {
  red: {
    emblem: "nk-kitsune",
    face: "bg-[linear-gradient(160deg,#e15b70_0%,#a32a45_55%,#5e1129_100%)]",
    ring: "border-[#ffc0c8]/70",
    text: "text-ivory",
    band: "bg-[#3d0a1c]/55",
    key: "bg-[linear-gradient(160deg,#b33a52,#5e1129)] border-red-team/70",
    dot: "bg-red-team",
  },
  blue: {
    emblem: "nk-wave",
    face: "bg-[linear-gradient(160deg,#4f98ea_0%,#245fae_55%,#0f2a57_100%)]",
    ring: "border-[#cfe6ff]/70",
    text: "text-ivory",
    band: "bg-[#081a3a]/55",
    key: "bg-[linear-gradient(160deg,#2f6fc0,#0f2a57)] border-blue-team/70",
    dot: "bg-blue-team",
  },
  neutral: {
    emblem: "nk-lantern",
    face: "bg-[linear-gradient(160deg,#f6ecd8_0%,#dccaa6_60%,#b49d74_100%)]",
    ring: "border-[#fff6e2]/80",
    text: "text-[#3a2633]",
    band: "bg-[#fff8ea]/55",
    key: "bg-[linear-gradient(160deg,#9b8a70,#5d503e)] border-parchment/60",
    dot: "bg-parchment",
  },
  assassin: {
    emblem: "nk-oni",
    face: "bg-[linear-gradient(160deg,#3a1020_0%,#16060d_60%,#050206_100%)]",
    ring: "border-ember/80",
    text: "text-ember",
    band: "bg-black/50",
    key: "bg-[linear-gradient(160deg,#1c0a12,#050206)] border-ember/80",
    dot: "bg-ink ring-1 ring-ember",
  },
};

function wordSize(word: string): string {
  if (word.length <= 5) return "text-[13px] sm:text-[17px] md:text-[19px]";
  if (word.length <= 7) return "text-[11.5px] sm:text-[15px] md:text-[17px]";
  return "text-[10px] sm:text-[13px] md:text-[15px]";
}

function Emblem({ id, className }: { id: string; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <use href={`#${id}`} />
    </svg>
  );
}

function Back({ word, selected }: { word: string; selected: boolean }) {
  return (
    <div
      className={`backface-hidden absolute inset-0 overflow-hidden rounded-[10px] border bg-[linear-gradient(160deg,#3d2768_0%,#25173f_55%,#190f2e_100%)] shadow-[0_8px_18px_-10px_rgba(0,0,0,.9)] transition-[border-color,box-shadow] duration-300 sm:rounded-xl ${
        selected ? "border-blush shadow-[0_0_0_2px_rgba(233,177,210,.6),0_0_26px_4px_rgba(233,177,210,.45)]" : "border-lavender/25"
      }`}
    >
      <svg className="absolute inset-0 h-full w-full text-lavender opacity-[0.13]" aria-hidden>
        <rect width="100%" height="100%" fill="url(#nk-asanoha)" />
      </svg>
      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,.12),transparent_42%)]" />
      <div aria-hidden className="absolute inset-[3px] rounded-[7px] border border-gold/25 sm:inset-1 sm:rounded-lg" />
      {[
        "left-[1px] top-[1px] sm:left-0.5 sm:top-0.5",
        "right-[1px] top-[1px] sm:right-0.5 sm:top-0.5",
        "bottom-[1px] left-[1px] sm:bottom-0.5 sm:left-0.5",
        "bottom-[1px] right-[1px] sm:bottom-0.5 sm:right-0.5",
      ].map((pos) => (
        <span key={pos} aria-hidden className={`absolute h-1.5 w-1.5 rotate-45 bg-gold/70 sm:h-2 sm:w-2 ${pos}`} />
      ))}
      <svg viewBox="0 0 100 100" className="absolute left-1/2 top-[14%] h-[30%] -translate-x-1/2 text-gold opacity-25" aria-hidden>
        <use href="#nk-sigil" />
      </svg>
      <span
        className={`absolute inset-x-1 bottom-[14%] text-center font-condensed font-bold uppercase leading-none tracking-[0.06em] text-ivory sm:bottom-[16%] ${wordSize(word)}`}
      >
        {word}
      </span>
    </div>
  );
}

function Face({ word, identity }: { word: string; identity: Identity }) {
  const m = IDENTITY_META[identity];
  return (
    <div
      className={`backface-hidden absolute inset-0 overflow-hidden rounded-[10px] border sm:rounded-xl ${m.face} ${m.ring} [transform:rotateY(180deg)]`}
    >
      <svg className={`absolute inset-0 h-full w-full opacity-[0.12] ${identity === "neutral" ? "text-[#7a5a3a]" : "text-ivory"}`} aria-hidden>
        <rect width="100%" height="100%" fill="url(#nk-asanoha)" />
      </svg>
      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,.22),transparent_45%)]" />
      {identity === "assassin" && <div aria-hidden className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(255,110,60,.35),transparent_60%)]" />}
      <Emblem id={m.emblem} className="absolute left-1/2 top-[8%] h-[58%] -translate-x-1/2 drop-shadow-[0_4px_8px_rgba(0,0,0,.35)]" />
      <span
        className={`absolute inset-x-0 bottom-0 flex h-[30%] items-center justify-center px-1 font-condensed font-bold uppercase leading-none tracking-[0.06em] ${m.band} ${m.text} ${wordSize(word)}`}
      >
        {word}
      </span>
    </div>
  );
}

export type Flash = { index: number; kind: "good" | "bad" | "doom" } | null;

/**
 * A Codebreakers card. In public mode it only knows its identity once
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
      className={`perspective group relative block h-full w-full rounded-[10px] outline-none focus-visible:ring-2 focus-visible:ring-blush sm:rounded-xl ${
        myFlash === "bad" ? "anim-shake" : ""
      } ${revealed ? "cursor-default" : disabled ? "cursor-not-allowed" : "cursor-pointer"}`}
      initial={{ opacity: 0, y: 24, rotate: (index % 5) - 2, scale: 0.9 }}
      animate={{ opacity: 1, y: selected ? -4 : 0, rotate: 0, scale: selected ? 1.04 : 1 }}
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
        <Back word={word} selected={selected} />
        {showFace && identity && <Face word={word} identity={identity} />}
      </motion.div>

      {selected && (
        <motion.span
          className="pointer-events-none absolute -bottom-2 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-full bg-blush px-2 py-0.5 font-condensed text-[9px] font-bold uppercase tracking-[0.12em] text-ink shadow-lg sm:text-[11px]"
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {t.tapAgain}
        </motion.span>
      )}

      {myFlash === "good" && (
        <motion.span
          aria-hidden
          className="pointer-events-none absolute -inset-1 rounded-xl border-2 border-gold"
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
  const m = IDENTITY_META[identity];
  const t = useCopy(CARD_COPY);
  return (
    <motion.div
      className={`relative h-full w-full overflow-hidden rounded-[10px] border-2 sm:rounded-xl ${m.key} ${revealed ? "opacity-35" : ""}`}
      initial={{ opacity: 0, scale: 0.85 }}
      animate={{ opacity: revealed ? 0.35 : 1, scale: 1 }}
      transition={{ delay: dealDelay, duration: 0.35 }}
      aria-label={`${word}: ${t.identity[identity]}${revealed ? `, ${t.found}` : ""}`}
      role="img"
    >
      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,.16),transparent_45%)]" />
      <Emblem id={m.emblem} className="absolute right-1 top-1 h-[34%] opacity-90" />
      <span
        className={`absolute inset-x-1 bottom-[14%] text-center font-condensed font-bold uppercase leading-none tracking-[0.06em] ${
          identity === "neutral" ? "text-[#f6ecd8]" : identity === "assassin" ? "text-ember" : "text-ivory"
        } ${wordSize(word)} ${revealed ? "line-through" : ""}`}
      >
        {word}
      </span>
      {revealed && (
        <span className="absolute left-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-ink/70">
          <Check className="h-3 w-3 text-ivory" />
        </span>
      )}
    </motion.div>
  );
}
