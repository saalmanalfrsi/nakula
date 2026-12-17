"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect } from "react";

/** Put inside a screen that replaces another one: it starts at its top, however far the last one was scrolled. */
export function FromTop() {
  useEffect(() => {
    if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: "instant" });
  }, []);
  return null;
}

/** One screen leaves before the next comes in. A new `name` means a new screen. */
export function ScreenSwap({ name, className = "", children }: { name: string; className?: string; children: React.ReactNode }) {
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={name}
        className={`flex flex-1 flex-col ${className}`}
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -14 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      >
        <FromTop />
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
