"use client";

import { motion } from "motion/react";
import { mulberry32 } from "@/lib/random";

const rng = mulberry32(99);
const BURST = Array.from({ length: 34 }, () => ({
  angle: rng() * Math.PI * 2,
  dist: 140 + rng() * 320,
  size: 7 + rng() * 11,
  spin: (rng() - 0.5) * 720,
  delay: rng() * 0.25,
  color: ["#F6B3D2", "#FBD0E3", "#F2A3C8", "#FFE4EF"][Math.floor(rng() * 4)],
}));
const LANTERNS = Array.from({ length: 11 }, (_, i) => ({
  left: 4 + ((i * 37) % 92) + rng() * 4,
  size: 20 + rng() * 30,
  dur: 10 + rng() * 9,
  delay: -rng() * 14,
  sway: (rng() - 0.5) * 120,
}));

/** Sky lanterns rising over a win, with a burst of petals. A dark ending only keeps the lanterns. */
export function Celebration({ tone = "gold" }: { tone?: "gold" | "red" | "blue" | "dark" }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <motion.div className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.6 }}>
        {LANTERNS.map((l, i) => (
          <span
            key={i}
            className="sky-lantern anim-rise"
            style={{ left: `${l.left}%`, width: l.size, "--dur": `${l.dur}s`, "--delay": `${l.delay}s`, "--sway": `${l.sway}px` } as React.CSSProperties}
          />
        ))}
      </motion.div>
      {tone !== "dark" && (
        <div className="absolute left-1/2 top-40">
          {BURST.map((p, i) => (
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
              transition={{ duration: 2.8, delay: p.delay, ease: [0.16, 1, 0.3, 1] }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
