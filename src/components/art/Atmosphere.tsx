import { mulberry32 } from "@/lib/random";

/**
 * Lightweight ambient particles built from plain elements and CSS keyframes,
 * so they run on the compositor and never trigger React renders.
 * Layouts come from a seeded generator, keeping server and client output equal.
 */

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
