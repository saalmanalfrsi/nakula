"use client";

import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { useEffect } from "react";
import { Fox } from "@/components/valley/Fox";
import { STRIPS } from "@/components/valley/tiles";
import { useCalmMotion } from "@/lib/useCalmMotion";

/** Short interlude between the lobby and the first screen: the fox runs the cards over. */
export function DealOverlay({ label }: { label: string }) {
  const calm = useCalmMotion();
  const travel = useMotionValue(0);
  const ground = useTransform(travel, (v) => `${-v}px 0`);

  useEffect(() => {
    if (calm) return;
    const run = animate(travel, 1100, { duration: 1.9, ease: "linear" });
    return () => run.stop();
  }, [travel, calm]);

  return (
    <motion.div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[linear-gradient(#100b20,#2d1a55_46%,#6f3d83_62%)]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      role="status"
      aria-live="polite"
    >
      <motion.div
        aria-hidden
        className="absolute inset-x-0 bottom-0 h-[44%] bg-repeat-x"
        style={{ backgroundImage: STRIPS.road, backgroundSize: "auto 100%", backgroundPosition: ground }}
      />
      <motion.div className="absolute bottom-[15%] w-[min(62vw,270px)]" initial={{ x: "-70vw" }} animate={{ x: 0 }} exit={{ x: "80vw" }} transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}>
        <Fox travel={travel} className="w-full" />
      </motion.div>
      <p className="relative -translate-y-[12svh] px-6 text-center font-display text-3xl text-washi sm:text-5xl">{label}</p>
    </motion.div>
  );
}
