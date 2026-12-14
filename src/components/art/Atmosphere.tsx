import { mulberry32 } from "@/lib/random";

/**
 * Lightweight ambient particles built from plain elements and CSS keyframes,
 * so they run on the compositor and never trigger React renders.
 * Layouts come from a seeded generator, keeping server and client output equal.
 */

interface PetalSpec {
  left: number;
  size: number;
  dur: number;
  delay: number;
  drift: number;
  spin: number;
  hue: number;
}

function petals(count: number, seed: number): PetalSpec[] {
  const rng = mulberry32(seed);
  return Array.from({ length: count }, () => ({
    left: rng() * 115,
    size: 7 + rng() * 9,
    dur: 11 + rng() * 12,
    delay: -rng() * 22,
    drift: -(12 + rng() * 38),
    spin: 300 + rng() * 600,
    hue: rng(),
  }));
}

const PETAL_COLORS = ["#F6B8D4", "#F2A3C8", "#FCD3E4", "#E994BF"];

export function Petals({ count = 18, seed = 7, className = "" }: { count?: number; seed?: number; className?: string }) {
  const list = petals(count, seed);
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      {list.map((p, i) => (
        <span
          key={i}
          className="anim-petal absolute top-0 block"
          style={
            {
              left: `${p.left}%`,
              width: p.size,
              height: p.size * 0.72,
              background: `linear-gradient(135deg, ${PETAL_COLORS[Math.floor(p.hue * PETAL_COLORS.length)]}, #fff0f6)`,
              borderRadius: "100% 0 100% 0",
              opacity: 0,
              boxShadow: "0 0 6px rgba(255, 190, 220, .35)",
              "--dur": `${p.dur}s`,
              "--delay": `${p.delay}s`,
              "--drift": `${p.drift}vw`,
              "--spin": `${p.spin}deg`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

export function Fireflies({
  count = 14,
  seed = 3,
  className = "",
  color = "#FFD99A",
}: {
  count?: number;
  seed?: number;
  className?: string;
  color?: string;
}) {
  const rng = mulberry32(seed);
  const list = Array.from({ length: count }, () => ({
    left: rng() * 100,
    top: 20 + rng() * 75,
    size: 3 + rng() * 5,
    dur: 6 + rng() * 8,
    delay: -rng() * 10,
    fx: (rng() - 0.5) * 120,
    fy: -20 - rng() * 70,
  }));
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      {list.map((f, i) => (
        <span
          key={i}
          className="anim-firefly absolute block rounded-full"
          style={
            {
              left: `${f.left}%`,
              top: `${f.top}%`,
              width: f.size,
              height: f.size,
              background: color,
              boxShadow: `0 0 ${f.size * 3}px ${f.size}px ${color}66`,
              opacity: 0,
              "--dur": `${f.dur}s`,
              "--delay": `${f.delay}s`,
              "--fx": `${f.fx}px`,
              "--fy": `${f.fy}px`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

export function Stars({ count = 40, seed = 11, className = "" }: { count?: number; seed?: number; className?: string }) {
  const rng = mulberry32(seed);
  const list = Array.from({ length: count }, () => ({
    left: rng() * 100,
    top: rng() * 100,
    size: rng() < 0.85 ? 1 + rng() * 1.2 : 2 + rng() * 1.5,
    dur: 2.4 + rng() * 4,
    delay: -rng() * 6,
  }));
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 ${className}`}>
      {list.map((s, i) => (
        <span
          key={i}
          className="anim-twinkle absolute block rounded-full bg-ivory"
          style={
            {
              left: `${s.left}%`,
              top: `${s.top}%`,
              width: s.size,
              height: s.size,
              boxShadow: s.size > 2 ? "0 0 6px 1px rgba(255,240,250,.6)" : undefined,
              "--dur": `${s.dur}s`,
              "--delay": `${s.delay}s`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

/** Gold hairline with a small diamond, used as a section divider. */
export function Ornament({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden className={`flex items-center gap-3 ${className}`}>
      <span className="hairline flex-1" />
      <svg viewBox="0 0 20 20" className="h-3 w-3 text-gold">
        <path d="M10 0L20 10L10 20L0 10Z" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <path d="M10 6L14 10L10 14L6 10Z" fill="currentColor" />
      </svg>
      <span className="hairline flex-1" />
    </div>
  );
}

export function Sparkle({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 100 100" className={className}>
      <use href="#nk-sparkle" />
    </svg>
  );
}
