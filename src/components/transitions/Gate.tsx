"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useRef, useState, useTransition } from "react";
import { Monogram } from "@/components/brand/Wordmark";
import { playSound } from "@/lib/sound";

type Navigate = (href: string) => void;

const GateContext = createContext<Navigate | null>(null);

/** Navigate with the sliding shoji gate transition. */
export function useGate(): Navigate {
  const ctx = useContext(GateContext);
  const router = useRouter();
  return ctx ?? ((href: string) => router.push(href));
}

const EASE = [0.76, 0, 0.24, 1] as const;

function Panel({ side }: { side: "left" | "right" }) {
  const from = side === "left" ? "-100%" : "100%";
  return (
    <motion.div
      className={`absolute inset-y-0 w-1/2 overflow-hidden ${side === "left" ? "left-0" : "right-0"}`}
      initial={{ x: from }}
      animate={{ x: "0%" }}
      exit={{ x: from }}
      transition={{ duration: 0.6, ease: EASE }}
    >
      <div className="absolute inset-0 bg-gradient-to-b from-plum via-royal to-midnight" />
      <div
        className="absolute inset-0 opacity-[0.16]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(247,241,250,.9) 1px, transparent 1px), linear-gradient(90deg, rgba(247,241,250,.9) 1px, transparent 1px)",
          backgroundSize: "64px 84px",
        }}
      />
      <svg className="absolute inset-0 h-full w-full text-lavender opacity-[0.12]" aria-hidden>
        <rect width="100%" height="100%" fill="url(#nk-asanoha)" />
      </svg>
      <div className={`absolute inset-y-0 w-[3px] bg-gradient-to-b from-gold/0 via-gold/80 to-gold/0 ${side === "left" ? "right-0" : "left-0"}`} />
    </motion.div>
  );
}

export function GateProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<"idle" | "closing" | "closed">("idle");
  const [isPending, startTransition] = useTransition();
  const target = useRef<string | null>(null);

  const go = useCallback<Navigate>(
    (href) => {
      if (phase !== "idle") return;
      if (reduce) {
        router.push(href);
        return;
      }
      target.current = href;
      router.prefetch(href);
      playSound("whoosh");
      setPhase("closing");
    },
    [phase, reduce, router],
  );

  const shut = phase === "closing" || (phase === "closed" && isPending);

  return (
    <GateContext.Provider value={go}>
      {children}
      <AnimatePresence
        onExitComplete={() => {
          setPhase("idle");
          target.current = null;
        }}
      >
        {shut && (
          <motion.div key="gate" className="pointer-events-auto fixed inset-0 z-[100]" aria-hidden>
            <Panel side="left" />
            <Panel side="right" />
            <motion.div
              className="absolute inset-0 flex items-center justify-center"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.15 }}
              transition={{ duration: 0.45, delay: 0.25 }}
              onAnimationComplete={(def) => {
                if (phase === "closing" && def && typeof def === "object" && "opacity" in def && def.opacity === 1) {
                  setPhase("closed");
                  const href = target.current;
                  if (href) startTransition(() => router.push(href));
                }
              }}
            >
              <div className="relative flex h-24 w-24 items-center justify-center rounded-full border border-gold/50 bg-midnight/60 shadow-[0_0_60px_10px_rgba(233,177,210,.25)]">
                <Monogram className="h-10 w-auto text-ivory" />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </GateContext.Provider>
  );
}
