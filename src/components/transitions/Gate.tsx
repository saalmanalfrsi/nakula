"use client";

import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion } from "motion/react";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState, useTransition } from "react";
import { Fox } from "@/components/valley/Fox";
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
      <div className={`shoji ${side === "left" ? "shoji--left" : ""}`} />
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
  const stride = useMotionValue(0);
  useEffect(() => {
    if (!shut) return;
    const walk = animate(stride, stride.get() + 4000, { duration: 8, ease: "linear" });
    return () => walk.stop();
  }, [shut, stride]);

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
              className="absolute inset-x-0 bottom-[24%] flex justify-center"
              initial={{ opacity: 0, x: "-22vw" }}
              animate={{ opacity: 1, x: "0vw" }}
              exit={{ opacity: 0, x: "16vw" }}
              transition={{ duration: 0.5, delay: 0.2, ease: "linear" }}
              onAnimationComplete={(def) => {
                if (phase === "closing" && def && typeof def === "object" && "opacity" in def && def.opacity === 1) {
                  setPhase("closed");
                  const href = target.current;
                  if (href) startTransition(() => router.push(href));
                }
              }}
            >
              <Fox travel={stride} className="shoji-fox" />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </GateContext.Provider>
  );
}
