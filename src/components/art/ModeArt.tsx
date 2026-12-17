"use client";

import { mulberry32 } from "@/lib/random";
import { Conifers } from "./scene-parts";
import { useUid } from "./useUid";

/**
 * The two ways to play, painted like the game doors: 400 by 800 with
 * everything that matters between 220 and 560, so wide crops work too.
 */

function Sky({ u, stops }: { u: string; stops: [string, string, string, string] }) {
  return (
    <>
      <defs>
        <linearGradient id={`${u}sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset=".1" stopColor={stops[0]} />
          <stop offset=".42" stopColor={stops[1]} />
          <stop offset=".62" stopColor={stops[2]} />
          <stop offset=".76" stopColor={stops[3]} />
        </linearGradient>
      </defs>
      <rect width="400" height="800" fill={`url(#${u}sky)`} />
    </>
  );
}

const AROUND = [
  { mask: "nk-okame", x: 54, y: 352, s: 92 },
  { mask: "nk-kitsune", x: 124, y: 286, s: 104 },
  { mask: "nk-okina", x: 276, y: 286, s: 104 },
  { mask: "nk-hyottoko", x: 346, y: 352, s: 92 },
];

/** Friends around one lit phone that goes from one to the next. */
function OnePhone({ u }: { u: string }) {
  return (
    <>
      <Sky u={u} stops={["#1a0a1c", "#4a1c3a", "#93405a", "#d98a5c"]} />
      <defs>
        <radialGradient id={`${u}glow`}>
          <stop offset="0" stopColor="#ffe2a0" stopOpacity=".95" />
          <stop offset=".45" stopColor="#ffb765" stopOpacity=".4" />
          <stop offset="1" stopColor="#ffb765" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${u}mat`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7a3a3a" />
          <stop offset=".5" stopColor="#2c0f20" />
        </linearGradient>
        <linearGradient id={`${u}screen`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fffbe9" />
          <stop offset="1" stopColor="#ffcf7d" />
        </linearGradient>
      </defs>
      {/* The room: a round window behind, the table in front. */}
      <circle cx="200" cy="316" r="176" fill="#2a0f24" opacity=".55" />
      <circle cx="200" cy="316" r="160" fill="#ffc98a" opacity=".2" />
      <ellipse cx="200" cy="640" rx="300" ry="172" fill={`url(#${u}mat)`} />
      <ellipse cx="200" cy="640" rx="300" ry="172" fill="none" stroke="#e7b27a" strokeOpacity=".35" strokeWidth="3" />
      {AROUND.map((f, i) => (
        <g key={f.mask}>
          <use href={`#${f.mask}`} x={f.x - f.s / 2} y={f.y - f.s / 2} width={f.s} height={f.s} />
          <use
            href={`#${f.mask}`}
            x={f.x - f.s / 2}
            y={f.y - f.s / 2}
            width={f.s}
            height={f.s}
            className="art-dim"
            style={{ filter: "brightness(.32)", "--lag": `${i * -2}s` } as React.CSSProperties}
          />
        </g>
      ))}
      <g className="art-hand">
        <circle cy="4" r="120" fill={`url(#${u}glow)`} />
        <rect x="-27" y="-48" width="54" height="96" rx="9" fill="#1b0a18" />
        <rect x="-21.5" y="-41" width="43" height="82" rx="4" fill={`url(#${u}screen)`} />
        <path d="M-8 35H8" stroke="#1b0a18" strokeOpacity=".5" strokeWidth="2.5" strokeLinecap="round" />
      </g>
    </>
  );
}

const WINDOWS = [
  { mask: "nk-kitsune", x: 96, y: 282, r: 54, lag: 0 },
  { mask: "nk-okina", x: 292, y: 264, r: 46, lag: -1.6 },
  { mask: "nk-okame", x: 322, y: 396, r: 56, lag: -3.1 },
  { mask: "nk-hyottoko", x: 126, y: 432, r: 48, lag: -4.4 },
];

const CORDS = ["M146 264C186 220 214 226 250 256", "M306 306C330 320 336 328 330 344", "M268 412C226 448 206 452 174 444", "M100 336C86 366 88 378 102 396", "M142 312C206 330 236 350 268 378"];

/** Lit windows far apart in the night, tied together by cords that carry light. */
function OwnPhones({ u }: { u: string }) {
  const rng = mulberry32(31);
  const stars = Array.from({ length: 34 }, () => ({ x: rng() * 400, y: 60 + rng() * 420, r: 0.8 + rng() * 1.5 }));
  return (
    <>
      <Sky u={u} stops={["#080d24", "#14265a", "#2f5a94", "#7fb0c8"]} />
      <defs>
        <radialGradient id={`${u}lit`} cy=".7">
          <stop offset="0" stopColor="#fff2c8" />
          <stop offset=".6" stopColor="#ffc670" />
          <stop offset="1" stopColor="#d9803f" />
        </radialGradient>
        {WINDOWS.map((w, i) => (
          <clipPath key={i} id={`${u}c${i}`}>
            <circle cx={w.x} cy={w.y} r={w.r} />
          </clipPath>
        ))}
      </defs>
      <g fill="#e6f0ff">
        {stars.map((s, i) => (
          <circle key={i} cx={s.x.toFixed(1)} cy={s.y.toFixed(1)} r={s.r.toFixed(1)} opacity=".6" />
        ))}
      </g>
      <path d="M0 560C70 500 120 520 180 548C250 580 300 500 400 526V800H0Z" fill="#1a3264" />
      <Conifers seed={5} count={19} x0={-10} x1={410} baseAt={(x) => 610 + Math.sin(x / 60) * 12} minH={46} maxH={108} fill="#0e1c40" />
      <path d="M0 604C110 586 280 620 400 598V800H0Z" fill="#080d20" />
      {CORDS.map((d, i) => (
        <g key={d} fill="none" strokeLinecap="round">
          <path d={d} stroke="#d8475a" strokeWidth="4" />
          <path d={d} stroke="#ffe7b0" strokeWidth="5" pathLength="100" strokeDasharray="7 93" className="art-pulse" style={{ "--lag": `${i * -0.9}s` } as React.CSSProperties} />
        </g>
      ))}
      {WINDOWS.map((w, i) => (
        <g key={w.mask}>
          <circle cx={w.x} cy={w.y} r={w.r + 16} fill="#ffc670" opacity=".16" />
          <circle cx={w.x} cy={w.y} r={w.r} fill={`url(#${u}lit)`} />
          <g clipPath={`url(#${u}c${i})`}>
            <use
              href={`#${w.mask}`}
              x={w.x - w.r * 0.82}
              y={w.y - w.r * 0.7}
              width={w.r * 1.64}
              height={w.r * 1.64}
              className="art-nod"
              style={{ "--lag": `${w.lag}s` } as React.CSSProperties}
            />
          </g>
          <circle cx={w.x} cy={w.y} r={w.r} fill="none" stroke="#3a1a14" strokeWidth="8" />
          <circle cx={w.x} cy={w.y} r={w.r + 4.5} fill="none" stroke="#e7c58a" strokeOpacity=".5" strokeWidth="1.5" />
        </g>
      ))}
    </>
  );
}

export function ModeArt({ mode, className = "h-full w-full" }: { mode: "one" | "own"; className?: string }) {
  const u = useUid("ma");
  return (
    <svg viewBox="0 0 400 800" preserveAspectRatio="xMidYMid slice" className={`game-art ${className}`} aria-hidden>
      {mode === "one" ? <OnePhone u={u} /> : <OwnPhones u={u} />}
    </svg>
  );
}
