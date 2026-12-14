"use client";

import { motion } from "motion/react";
import { Monogram } from "@/components/brand/Wordmark";

/** Short animated interlude between the lobby and the first screen of a game. */
export function DealOverlay({ label = "Dealing the cards" }: { label?: string }) {
  return (
    <motion.div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-midnight/90 backdrop-blur-md"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      role="status"
      aria-live="polite"
    >
      <div className="relative h-44 w-72">
        {Array.from({ length: 7 }, (_, i) => (
          <motion.div
            key={i}
            className="absolute left-1/2 top-1/2 h-32 w-24 overflow-hidden rounded-xl border border-gold/50 bg-[linear-gradient(160deg,#4a2d78,#1b1230)] shadow-[0_20px_40px_-15px_rgba(0,0,0,.8)]"
            style={{ marginLeft: -48, marginTop: -64 }}
            initial={{ x: 0, y: 220, rotate: 0, opacity: 0 }}
            animate={{ x: (i - 3) * 30, y: Math.abs(i - 3) * 8, rotate: (i - 3) * 9, opacity: 1 }}
            transition={{ delay: 0.05 * i, type: "spring", stiffness: 140, damping: 16 }}
          >
            <svg className="absolute inset-0 h-full w-full text-lavender opacity-15" aria-hidden>
              <rect width="100%" height="100%" fill="url(#nk-asanoha)" />
            </svg>
            <svg viewBox="0 0 100 100" className="absolute inset-0 m-auto h-14 w-14 text-gold/80" aria-hidden>
              <use href="#nk-sigil" />
            </svg>
          </motion.div>
        ))}
      </div>
      <Monogram className="mt-10 h-8 w-auto text-ivory/80" />
      <p className="mt-4 font-condensed text-sm uppercase tracking-[0.4em] text-gold">{label}</p>
    </motion.div>
  );
}
