"use client";

import { CardArt, SUIT } from "@/components/games/kitsune/cards";
import type { Card } from "@/lib/games/kitsune/engine";
import type { GameId } from "@/lib/games/registry";
import { mulberry32 } from "@/lib/random";
import { FAN } from "./fan";
import { Conifers } from "./scene-parts";
import { useUid } from "./useUid";

/**
 * One painted panel per game, 400 by 800, composed around the middle so the
 * same painting works as a tall door, a phone tile and a lobby picture. Each
 * shows the thing you actually handle in that game.
 */

const SKIES: Record<GameId, [string, string, string, string]> = {
  codebreakers: ["#1b1138", "#472a74", "#9a5795", "#e09aa5"],
  cipher: ["#0b142e", "#1a3470", "#3f6fb0", "#93c0da"],
  impostor: ["#1a0712", "#5a1530", "#b3323f", "#ee8f56"],
  resonance: ["#1b1236", "#5a3474", "#bb6885", "#f6bd88"],
  kitsune: ["#140a26", "#40205a", "#a3445f", "#f3a86c"],
};

const GROUND: Record<GameId, [string, string, string]> = {
  codebreakers: ["#3a2160", "#22123f", "#0e081b"],
  cipher: ["#1b3163", "#101c40", "#090d1f"],
  impostor: ["#571a33", "#2c0d20", "#10050d"],
  resonance: ["#4b2c66", "#2a173f", "#100818"],
  kitsune: ["#4a2147", "#29112c", "#100612"],
};

const DISPLAY = { fontFamily: "var(--font-display)" } as const;

function Backdrop({ id, u }: { id: GameId; u: string }) {
  const sky = SKIES[id];
  const [hill, wood, ground] = GROUND[id];
  return (
    <>
      <defs>
        <linearGradient id={`${u}sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sky[0]} />
          <stop offset=".4" stopColor={sky[1]} />
          <stop offset=".66" stopColor={sky[2]} />
          <stop offset=".8" stopColor={sky[3]} />
        </linearGradient>
        <linearGradient id={`${u}ground`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={wood} />
          <stop offset=".55" stopColor={ground} />
        </linearGradient>
      </defs>
      <rect width="400" height="800" fill={`url(#${u}sky)`} />
      <path d="M0 596C60 560 110 548 166 572C214 592 250 560 300 540C342 524 376 540 400 552V800H0Z" fill={hill} opacity=".6" />
      <Conifers seed={id.length * 7} count={17} x0={-10} x1={410} baseAt={() => 652} minH={42} maxH={104} fill={wood} />
      <path d="M0 646C90 632 160 652 240 642C310 634 360 646 400 640V800H0Z" fill={`url(#${u}ground)`} />
    </>
  );
}

/** A wooden prayer plaque hung by its red cord. */
function Plaque({ x, y, w, face, children, lag, far = false }: { x: number; y: number; w: number; face: string; children?: React.ReactNode; lag: number; far?: boolean }) {
  const h = w * 0.76;
  return (
    <g className="art-swing" style={{ transformOrigin: `${x}px ${y - 260}px`, "--lag": `${lag}s` } as React.CSSProperties}>
      <path d={`M${x - w * 0.13} ${y - 1400}V${y + h * 0.12}M${x + w * 0.13} ${y - 1400}V${y + h * 0.12}`} stroke={far ? "#7c2640" : "#d8475a"} strokeWidth={far ? 2 : 4} />
      <path d={`M${x} ${y}L${x + w / 2} ${y + h * 0.22}V${y + h}H${x - w / 2}V${y + h * 0.22}Z`} fill={face} />
      <path d={`M${x} ${y}L${x + w / 2} ${y + h * 0.22}V${y + h * 0.3}L${x} ${y + h * 0.08}L${x - w / 2} ${y + h * 0.3}V${y + h * 0.22}Z`} fill="#fff" opacity=".16" />
      {children}
    </g>
  );
}

function Codebreakers({ u }: { u: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${u}wood`} x1="0" y1="0" x2=".3" y2="1">
          <stop offset="0" stopColor="#f6d8a8" />
          <stop offset="1" stopColor="#d59f60" />
        </linearGradient>
        <linearGradient id={`${u}woodFar`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8a5a6c" />
          <stop offset="1" stopColor="#643c5c" />
        </linearGradient>
      </defs>
      <Plaque far x={200} y={96} w={96} face={`url(#${u}woodFar)`} lag={-1} />
      <Plaque far x={52} y={196} w={118} face="#3a4f92" lag={-2.4} />
      <Plaque far x={348} y={178} w={118} face="#9d2f4a" lag={-3.1} />
      <Plaque far x={40} y={520} w={118} face={`url(#${u}woodFar)`} lag={-0.6} />
      <Plaque far x={362} y={506} w={118} face={`url(#${u}woodFar)`} lag={-4} />
      <Plaque x={200} y={282} w={262} face={`url(#${u}wood)`} lag={0}>
        <path d="M76 362C150 357 250 367 324 360M76 400C160 395 240 405 324 398M76 438C150 433 260 443 324 436M82 466C160 461 240 469 318 464" stroke="#9c6836" strokeOpacity=".28" strokeWidth="2" fill="none" />
        <use href="#nk-kitsune" x="127" y="318" width="146" height="146" />
      </Plaque>
    </>
  );
}

const DRUMS: { digits: number[]; y: number; lag: number }[] = [
  { digits: [3, 1, 4, 2], y: 216, lag: 0 },
  { digits: [1, 4, 2, 3], y: 350, lag: -2.2 },
  { digits: [4, 2, 3, 1], y: 484, lag: -4.4 },
];

function Cipher({ u }: { u: string }) {
  return (
    <>
      <defs>
        <pattern id={`${u}inlay`} width="60" height="103.9" patternUnits="userSpaceOnUse" x="80">
          <rect width="60" height="103.9" fill="#a5633a" />
          <path d="M0 0H60L30 51.95Z" fill="#7a3d22" />
          <path d="M30 51.95L60 103.9H0Z" fill="#dba76a" />
          <path d="M0 0L30 51.95L0 103.9Z" fill="#c58446" />
        </pattern>
        <linearGradient id={`${u}shade`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#1a0a10" stopOpacity=".6" />
          <stop offset=".2" stopColor="#1a0a10" stopOpacity="0" />
          <stop offset=".8" stopColor="#1a0a10" stopOpacity="0" />
          <stop offset="1" stopColor="#1a0a10" stopOpacity=".7" />
        </linearGradient>
        <linearGradient id={`${u}drum`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8d6b49" />
          <stop offset=".3" stopColor="#fbf0dc" />
          <stop offset=".7" stopColor="#fbf0dc" />
          <stop offset="1" stopColor="#8d6b49" />
        </linearGradient>
        {DRUMS.map((d, i) => (
          <clipPath key={i} id={`${u}w${i}`}>
            <rect x="134" y={d.y + 8} width="132" height="100" />
          </clipPath>
        ))}
      </defs>
      <rect x="80" y="-20" width="240" height="700" fill={`url(#${u}inlay)`} />
      <rect x="80" y="-20" width="240" height="700" fill={`url(#${u}shade)`} />
      <path d="M80 -20V680M320 -20V680" stroke="#2b140c" strokeWidth="9" />
      <path d="M62 676H338V700H62Z" fill="#2b140c" />
      {DRUMS.map((d, i) => (
        <g key={i}>
          <rect x="124" y={d.y - 2} width="152" height="120" fill="#2b140c" />
          <rect x="134" y={d.y + 8} width="132" height="100" fill={`url(#${u}drum)`} />
          <g clipPath={`url(#${u}w${i})`}>
            <g className="art-roll" style={{ "--lag": `${d.lag}s` } as React.CSSProperties}>
              {[...d.digits, d.digits[0]].map((n, k) => (
                <text key={k} x="200" y={d.y + 88 + k * 100} textAnchor="middle" fontSize="86" fill="#2a1438" style={DISPLAY}>
                  {n}
                </text>
              ))}
            </g>
          </g>
        </g>
      ))}
    </>
  );
}

function Impostor({ u }: { u: string }) {
  return (
    <>
      <defs>
        <clipPath id={`${u}l`}>
          <rect x="0" y="180" width="200" height="460" />
        </clipPath>
        <clipPath id={`${u}r`}>
          <rect x="200" y="180" width="200" height="460" />
        </clipPath>
      </defs>
      <circle cx="200" cy="392" r="186" fill="#f3c27c" opacity=".16" />
      <circle cx="200" cy="392" r="158" fill="#f0a05c" opacity=".3" />
      <path d="M200 226L207 392L200 556L193 392Z" fill="#fff0c4" className="art-seam" />
      <g className="art-part-l">
        <path d="M120 -20V330" stroke="#1a0712" strokeWidth="4" />
        <g clipPath={`url(#${u}l)`}>
          <use href="#nk-mask" x="30" y="222" width="340" height="340" />
        </g>
      </g>
      <g className="art-part-r">
        <path d="M280 -20V330" stroke="#1a0712" strokeWidth="4" />
        <g clipPath={`url(#${u}r)`}>
          <use href="#nk-oni" x="0" y="158" width="400" height="400" />
        </g>
      </g>
    </>
  );
}

const CX = 200;
const CY = 452;

function fanBlade(i: number, r0: number, r1: number) {
  const a0 = Math.PI - (i / FAN.length) * Math.PI;
  const a1 = Math.PI - ((i + 1) / FAN.length) * Math.PI;
  const at = (a: number, r: number) => `${(CX + Math.cos(a) * r).toFixed(1)} ${(CY - Math.sin(a) * r).toFixed(1)}`;
  return `M${at(a0, r0)}L${at(a0, r1)}L${at((a0 + a1) / 2, r1 + 7)}L${at(a1, r1)}L${at(a1, r0)}Z`;
}

function Resonance({ u }: { u: string }) {
  const rng = mulberry32(12);
  const glints = Array.from({ length: 16 }, () => {
    const y = 474 + rng() * 170;
    const w = 24 + rng() * 90;
    return { x: 200 - w / 2 + (rng() - 0.5) * (380 - w), y, w };
  });
  const fan = (
    <>
      {FAN.map((c, i) => (
        <path key={c} d={fanBlade(i, 44, 176)} fill={c} stroke="#1b1236" strokeWidth="2.5" strokeLinejoin="round" />
      ))}
      <path d={`M${CX - 44} ${CY}A44 44 0 0 1 ${CX + 44} ${CY}Z`} fill="#1b1236" />
    </>
  );
  return (
    <>
      <defs>
        <linearGradient id={`${u}sea`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d98a86" />
          <stop offset=".3" stopColor="#7d4a7d" />
          <stop offset="1" stopColor="#100818" />
        </linearGradient>
        <linearGradient id={`${u}fade`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".5" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id={`${u}m`}>
          <rect y={CY} width="400" height="180" fill={`url(#${u}fade)`} />
        </mask>
      </defs>
      <rect y={CY} width="400" height={800 - CY} fill={`url(#${u}sea)`} />
      <g mask={`url(#${u}m)`}>
        <g transform={`matrix(1 0 0 -1 0 ${CY * 2})`}>{fan}</g>
      </g>
      <g fill="#ffe2c4">
        {glints.map((g, i) => (
          <rect
            key={i}
            className="anim-shimmer"
            x={g.x.toFixed(1)}
            y={g.y.toFixed(1)}
            width={g.w.toFixed(1)}
            height="2.4"
            rx="1.2"
            opacity=".4"
            style={{ "--dur": `${3 + (i % 4)}s`, "--delay": `${-i * 0.7}s` } as React.CSSProperties}
          />
        ))}
      </g>
      {fan}
      <g className="art-needle" style={{ transformOrigin: `${CX}px ${CY}px` }}>
        <path d={`M${CX - 4.5} ${CY}L${CX - 2} ${CY - 190}H${CX + 2}L${CX + 4.5} ${CY}Z`} fill="#fff3dc" />
        <circle cx={CX} cy={CY - 190} r="9" fill="#fff3dc" />
      </g>
      <circle cx={CX} cy={CY} r="15" fill="#fff3dc" />
      <circle cx={CX} cy={CY} r="6" fill="#1b1236" />
    </>
  );
}

/** A hand of five held up, the Fox in front, under a string of lanterns in the four colors. */
const HAND: Card[] = [
  { id: 1, color: "red", face: 7 },
  { id: 2, color: "gold", face: "switch" },
  { id: 3, color: "green", face: "fireworks" },
  { id: 4, color: "blue", face: "turn" },
  { id: 5, color: null, face: "plus4" },
];

function Kitsune() {
  const lanterns = [
    { x: 102, y: 178, c: SUIT.red, lag: 0 },
    { x: 170, y: 198, c: SUIT.gold, lag: -1.6 },
    { x: 230, y: 198, c: SUIT.green, lag: -3.1 },
    { x: 298, y: 178, c: SUIT.blue, lag: -4.4 },
  ];
  return (
    <>
      <path d="M-10 118Q200 196 410 118" stroke="#2a1530" strokeWidth="3" fill="none" />
      {lanterns.map((l) => (
        <g key={l.x} className="art-swing" style={{ transformOrigin: `${l.x}px ${l.y - 60}px`, "--lag": `${l.lag}s` } as React.CSSProperties}>
          <path d={`M${l.x} ${l.y - 46}V${l.y - 26}`} stroke="#2a1530" strokeWidth="2.5" />
          <rect x={l.x - 14} y={l.y - 30} width="28" height="8" rx="2" fill="#2a1530" />
          <ellipse cx={l.x} cy={l.y + 6} rx="26" ry="33" fill={l.c.lac} />
          <path d={`M${l.x - 23} ${l.y - 8}Q${l.x} ${l.y - 13} ${l.x + 23} ${l.y - 8}M${l.x - 26} ${l.y + 6}Q${l.x} ${l.y + 1} ${l.x + 26} ${l.y + 6}M${l.x - 23} ${l.y + 20}Q${l.x} ${l.y + 15} ${l.x + 23} ${l.y + 20}`} stroke={l.c.deep} strokeOpacity=".55" strokeWidth="1.6" fill="none" />
          <rect x={l.x - 14} y={l.y + 38} width="28" height="7" rx="2" fill="#2a1530" />
          <path d={`M${l.x} ${l.y + 45}V${l.y + 60}`} stroke={l.c.deep} strokeWidth="2" />
        </g>
      ))}
      <ellipse cx="200" cy="560" rx="140" ry="14" fill="#0b0412" opacity=".55" />
      {HAND.map((card, i) => (
        <g key={card.id} className="art-nod" style={{ "--lag": `${-i * 0.9}s` } as React.CSSProperties}>
          <g transform={`translate(${64 + i * 40} ${334 + Math.abs(i - 2) * 14}) scale(1.12)`}>
            <CardArt card={card} />
          </g>
        </g>
      ))}
    </>
  );
}

const PAINTINGS: Record<GameId, (p: { u: string }) => React.ReactNode> = {
  codebreakers: Codebreakers,
  cipher: Cipher,
  impostor: Impostor,
  resonance: Resonance,
  kitsune: Kitsune,
};

export function GameArt({ id, className = "h-full w-full" }: { id: GameId; className?: string }) {
  const u = useUid("ga");
  const Painting = PAINTINGS[id];
  return (
    <svg viewBox="0 0 400 800" preserveAspectRatio="xMidYMid slice" className={`game-art ${className}`} aria-hidden>
      <Backdrop id={id} u={u} />
      <Painting u={u} />
    </svg>
  );
}
