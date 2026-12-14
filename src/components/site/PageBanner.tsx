"use client";

import { motion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { Fireflies, Petals, Stars } from "@/components/art/Atmosphere";
import { useUid } from "@/components/art/useUid";

type Mood = "dusk" | "night" | "dawn";

const SKY: Record<Mood, [string, string, string]> = {
  dusk: ["#1a0f33", "#4a2a6e", "#b8678f"],
  night: ["#0d0a1e", "#221944", "#4b3a7a"],
  dawn: ["#22173f", "#6b3f78", "#e8a27f"],
};

/**
 * Illustrated header for inner pages: layered ridges, a moon and drifting
 * petals with gentle scroll parallax. Each page passes its own mood.
 */
export function PageBanner({
  eyebrow,
  title,
  lead,
  mood = "dusk",
  children,
}: {
  eyebrow: string;
  title: React.ReactNode;
  lead?: string;
  mood?: Mood;
  children?: React.ReactNode;
}) {
  const u = useUid();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const far = useTransform(scrollYProgress, [0, 1], [0, 60]);
  const near = useTransform(scrollYProgress, [0, 1], [0, 20]);
  const moonY = useTransform(scrollYProgress, [0, 1], [0, 110]);
  const textY = useTransform(scrollYProgress, [0, 1], [0, 80]);
  const [a, b, c] = SKY[mood];

  return (
    <section ref={ref} className="relative overflow-hidden pt-28 sm:pt-32" style={{ background: `linear-gradient(180deg, ${a} 0%, ${b} 55%, ${c} 100%)` }}>
      <Stars count={50} seed={mood.length * 7} className="opacity-80" />
      <motion.div aria-hidden className="pointer-events-none absolute right-4 top-[4.6rem] sm:right-[14%] sm:top-24" style={{ y: moonY }}>
        <div className="relative h-14 w-14 sm:h-36 sm:w-36">
          <div className="absolute -inset-10 rounded-full bg-[#ffe9f2]/15 blur-3xl" />
          <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_38%_35%,#fff8f2,#f4d7e6_55%,#d6a9c8)] shadow-[0_0_80px_10px_rgba(255,220,235,.35)]" />
          <div className="absolute left-[22%] top-[30%] h-[18%] w-[18%] rounded-full bg-[#e2b9cf]/50" />
          <div className="absolute left-[55%] top-[55%] h-[12%] w-[12%] rounded-full bg-[#e2b9cf]/40" />
        </div>
      </motion.div>

      <motion.div style={{ y: textY }} className="relative z-10 mx-auto max-w-6xl px-6 pb-36 sm:px-10 sm:pb-44">
        <motion.p className="eyebrow" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          {eyebrow}
        </motion.p>
        <motion.h1
          className="title-xl mt-4 max-w-3xl"
          initial={{ opacity: 0, y: 24, filter: "blur(8px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ delay: 0.2, duration: 1 }}
        >
          {title}
        </motion.h1>
        {lead && (
          <motion.p className="lead mt-5 max-w-xl" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
            {lead}
          </motion.p>
        )}
        {children && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.55 }}>
            {children}
          </motion.div>
        )}
      </motion.div>

      <svg aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-40 w-full sm:h-56" viewBox="0 0 1440 220" preserveAspectRatio="none">
        <defs>
          <linearGradient id={`${u}r1`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#5a3d8c" />
            <stop offset="1" stopColor="#2b1b4c" />
          </linearGradient>
          <linearGradient id={`${u}r2`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#2e1d52" />
            <stop offset="1" stopColor="#100B20" />
          </linearGradient>
        </defs>
        <motion.path
          style={{ y: far }}
          d="M0 120 L80 96 L150 112 L240 70 L320 104 L400 84 L470 110 L560 60 L640 98 L720 80 L800 108 L900 66 L980 100 L1060 76 L1140 104 L1230 58 L1320 96 L1440 78 L1440 220 L0 220 Z"
          fill={`url(#${u}r1)`}
          opacity="0.75"
        />
        <motion.g style={{ y: near }}>
          <path d="M0 160 C120 130 220 150 320 140 C440 128 520 160 640 150 C760 140 860 118 980 138 C1100 158 1200 132 1320 140 C1380 144 1420 150 1440 152 L1440 220 L0 220 Z" fill={`url(#${u}r2)`} />
          {/* Small torii on the ridge */}
          <g transform="translate(1330 112)" fill="#100B20">
            <rect x="-30" y="0" width="60" height="5" rx="2" />
            <rect x="-24" y="10" width="48" height="3" />
            <rect x="-20" y="5" width="4" height="34" />
            <rect x="16" y="5" width="4" height="34" />
          </g>
          {/* Lanterns */}
          {[90, 124, 1390].map((x) => (
            <g key={x} transform={`translate(${x} 128)`}>
              <circle r="10" fill="#E7C58A" opacity="0.25" />
              <rect x="-3" y="-4" width="6" height="8" rx="2" fill="#E7C58A" />
            </g>
          ))}
        </motion.g>
        <rect y="200" width="1440" height="20" fill="#100B20" />
      </svg>
      <Fireflies count={10} seed={3} className="opacity-70" />
      <Petals count={10} seed={5} />
    </section>
  );
}
