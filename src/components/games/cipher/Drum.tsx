"use client";

import { motion } from "motion/react";

const FACES = ["?", "1", "2", "3", "4"];

/** One wheel of the puzzle box lock. It rolls to the digit it is given. */
export function Drum({ digit, delay = 0, className = "" }: { digit: number | null; delay?: number; className?: string }) {
  return (
    <span aria-hidden className={`drum ${digit == null ? "drum--empty" : ""} ${className}`}>
      <motion.span
        className="drum-faces"
        initial={{ y: "0%" }}
        animate={{ y: `${(digit ?? 0) * -20}%` }}
        transition={{ type: "spring", stiffness: 120, damping: 15, delay }}
      >
        {FACES.map((f) => (
          <span key={f} className="drum-face">
            {f}
          </span>
        ))}
      </motion.span>
    </span>
  );
}
