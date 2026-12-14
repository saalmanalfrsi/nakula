"use client";

import { motion } from "motion/react";
import { mulberry32 } from "@/lib/random";

const rng = mulberry32(99);
const BURST = Array.from({ length: 38 }, () => ({
  angle: rng() * Math.PI * 2,
  dist: 140 + rng() * 320,
  size: 6 + rng() * 10,
  spin: (rng() - 0.5) * 720,
  delay: rng() * 0.25,
  color: ["#F6B3D2", "#FBD0E3", "#E7C58A", "#C6A7F2", "#FFE4EF"][Math.floor(rng() * 5)],
}));

/** Sakura and gold burst with light rays, used on victory screens. */
export function Celebration({ tone = "gold" }: { tone?: "gold" | "red" | "blue" | "dark" }) {
  const ray = tone === "red" ? "rgba(242,112,122,.35)" : tone === "blue" ? "rgba(106,180,247,.35)" : tone === "dark" ? "rgba(255,138,76,.25)" : "rgba(231,197,138,.35)";
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
      <motion.div
        className="anim-spin-slow absolute h-[160vmax] w-[160vmax]"
        style={{ background: `repeating-conic-gradient(from 0deg, ${ray} 0deg 6deg, transparent 6deg 24deg)`, maskImage: "radial-gradient(circle, black 0%, transparent 55%)", WebkitMaskImage: "radial-gradient(circle, black 0%, transparent 55%)" }}
        initial={{ opacity: 0, scale: 0.6 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.4 }}
      />
      {tone !== "dark" &&
        BURST.map((p, i) => (
          <motion.span
            key={i}
            className="absolute block"
            style={{ width: p.size, height: p.size * 0.72, background: p.color, borderRadius: "100% 0 100% 0" }}
            initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 0.4 }}
            animate={{
              x: Math.cos(p.angle) * p.dist,
              y: Math.sin(p.angle) * p.dist + 160,
              opacity: [1, 1, 0],
              rotate: p.spin,
              scale: 1,
            }}
            transition={{ duration: 2.6, delay: p.delay, ease: [0.16, 1, 0.3, 1] }}
          />
        ))}
    </div>
  );
}
