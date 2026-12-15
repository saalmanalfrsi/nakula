"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect } from "react";
import { WORDMARK_PATH, WORDMARK_VIEWBOX } from "@/components/brand/paths";
import { defineCopy, useCopy } from "@/lib/i18n";
import { finishIntro, useIntroDone } from "@/lib/intro";

const COPY = defineCopy({ en: { line: "ENTERING THE VALLEY" }, id: { line: "MEMASUKI LEMBAH" } });

/** Opening ink stroke reveal of the wordmark, shown once per session. */
export function IntroVeil() {
  const done = useIntroDone();
  const t = useCopy(COPY);

  useEffect(() => {
    if (done) return;
    const t = setTimeout(finishIntro, 2500);
    return () => clearTimeout(t);
  }, [done]);

  return (
    <AnimatePresence>
      {!done && (
        <motion.div
          key="veil"
          className="intro-veil fixed inset-0 z-[120] flex cursor-pointer flex-col items-center justify-center bg-midnight"
          exit={{ clipPath: "inset(0 0 100% 0)" }}
          transition={{ duration: 0.9, ease: [0.76, 0, 0.24, 1] }}
          onClick={finishIntro}
          role="presentation"
        >
          <div aria-hidden className="absolute inset-0 bg-[radial-gradient(50%_40%_at_50%_50%,rgba(118,84,184,.35),transparent)]" />
          <svg viewBox={WORDMARK_VIEWBOX} className="relative w-[72vw] max-w-[520px] overflow-visible" aria-label="NAKULA">
            <motion.path
              d={WORDMARK_PATH}
              fillRule="evenodd"
              stroke="#F7F1FA"
              strokeWidth={2}
              initial={{ pathLength: 0, fill: "rgba(247,241,250,0)" }}
              animate={{ pathLength: 1, fill: "rgba(247,241,250,1)" }}
              transition={{ pathLength: { duration: 1.6, ease: "easeInOut" }, fill: { duration: 0.6, delay: 1.3 } }}
            />
          </svg>
          <motion.span
            aria-hidden
            className="relative mt-8 h-px bg-gradient-to-r from-transparent via-gold to-transparent"
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 240, opacity: 1 }}
            transition={{ duration: 1, delay: 1.2 }}
          />
          <motion.p
            className="relative mt-5 font-display text-[0.65rem] tracking-[0.6em] text-haze"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.6 }}
          >
            {t.line}
          </motion.p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
