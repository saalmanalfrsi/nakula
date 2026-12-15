"use client";

import { defineCopy, useCopy } from "@/lib/i18n";
import type { GameId } from "@/lib/games/registry";
import { Blossoms } from "./scene-parts";
import { useUid } from "./useUid";

/**
 * Original key art for each game, drawn in the same layered vector style as
 * the hero landscape. Portrait 3:4 frame.
 */

const VB = "0 0 300 400";

const LABELS = defineCopy({
  en: {
    codebreakers: "Codebreakers key art: fanned cards beneath a glowing fox mask",
    cipher: "Cipher key art: an ink scroll with four numbered sigils",
    impostor: "The Impostor key art: a row of masks, one hiding an oni",
    resonance: "Resonance key art: a moon gate dial over the sea",
  } as Record<GameId, string>,
  id: {
    codebreakers: "Ilustrasi Codebreakers: kartu berjajar di bawah topeng rubah bercahaya",
    cipher: "Ilustrasi Cipher: gulungan tinta dengan empat simbol bernomor",
    impostor: "Ilustrasi The Impostor: deretan topeng, salah satunya oni",
    resonance: "Ilustrasi Resonance: dial gerbang bulan di atas laut",
  },
});

function Frame({ children, art }: { children: React.ReactNode; art: GameId }) {
  const label = useCopy(LABELS)[art];
  return (
    <svg viewBox={VB} preserveAspectRatio="xMidYMid slice" className="h-full w-full" role="img" aria-label={label}>
      {children}
    </svg>
  );
}

function CardShape({ x, y, w, h, rot, u, glow = false }: { x: number; y: number; w: number; h: number; rot: number; u: string; glow?: boolean }) {
  return (
    <g transform={`rotate(${rot} ${x + w / 2} ${y + h})`}>
      <rect x={x} y={y} width={w} height={h} rx="8" fill={`url(#${u}card)`} stroke={glow ? "#F7D9A6" : "#C9A6E8"} strokeWidth={glow ? 2 : 1.2} />
      <rect x={x} y={y} width={w} height={h} rx="8" fill="url(#nk-asanoha)" className="text-lavender" opacity="0.22" style={{ color: "#C6A7F2" }} />
      <rect x={x + 6} y={y + 6} width={w - 12} height={h - 12} rx="5" fill="none" stroke="#E7C58A" strokeOpacity="0.55" />
      <g transform={`translate(${x + w / 2 - 14} ${y + h / 2 - 14})`} style={{ color: "#E7C58A" }}>
        <svg width="28" height="28" viewBox="0 0 100 100">
          <use href="#nk-sigil" />
        </svg>
      </g>
    </g>
  );
}

function CodebreakersArt() {
  const u = useUid("cb");
  return (
    <Frame art="codebreakers">
      <defs>
        <linearGradient id={`${u}bg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1d1038" />
          <stop offset="0.55" stopColor="#4a2a78" />
          <stop offset="1" stopColor="#c27fb6" />
        </linearGradient>
        <linearGradient id={`${u}card`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4b2f7d" />
          <stop offset="1" stopColor="#221440" />
        </linearGradient>
        <radialGradient id={`${u}glow`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffd6ea" stopOpacity="0.85" />
          <stop offset="1" stopColor="#ffd6ea" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${u}lamp`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffc37a" stopOpacity="0.7" />
          <stop offset="1" stopColor="#ffc37a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${u}moon`} cx="0.4" cy="0.4" r="0.7">
          <stop offset="0" stopColor="#fff7f6" />
          <stop offset="1" stopColor="#f1bcd6" />
        </radialGradient>
      </defs>
      <rect width="300" height="400" fill={`url(#${u}bg)`} />
      <circle cx="232" cy="78" r="34" fill={`url(#${u}moon)`} />
      <circle cx="232" cy="78" r="80" fill={`url(#${u}glow)`} opacity="0.5" />
      <path d="M0 300L40 270L80 286L130 248L170 276L220 240L260 268L300 250L300 400L0 400Z" fill="#7b55a8" opacity="0.65" />
      <path d="M0 330L60 300L110 320L170 296L230 318L300 300L300 400L0 400Z" fill="#3a2466" />
      <circle cx="150" cy="150" r="92" fill={`url(#${u}glow)`} opacity="0.55" />
      <CardShape x={66} y={190} w={74} h={104} rot={-16} u={u} />
      <CardShape x={160} y={190} w={74} h={104} rot={16} u={u} />
      <CardShape x={113} y={176} w={74} h={110} rot={0} u={u} glow />
      <g className="anim-float" style={{ transformBox: "fill-box", transformOrigin: "center" }}>
        <svg x="104" y="74" width="92" height="92" viewBox="0 0 100 100">
          <use href="#nk-kitsune" />
        </svg>
      </g>
      <g>
        <line x1="42" y1="0" x2="42" y2="60" stroke="#2b1b30" strokeWidth="1.5" />
        <circle cx="42" cy="76" r="34" fill={`url(#${u}lamp)`} className="anim-flicker" />
        <ellipse cx="42" cy="76" rx="11" ry="15" fill="#ffbe6e" />
        <rect x="35" y="59" width="14" height="4" fill="#2b1b30" />
        <rect x="35" y="89" width="14" height="4" fill="#2b1b30" />
      </g>
      <Blossoms seed={81} centers={[[280, 330], [300, 290], [10, 350]]} spread={26} perCluster={18} />
    </Frame>
  );
}

function CipherArt() {
  const u = useUid("ci");
  const sigils = [
    { x: 72, n: "1" },
    { x: 124, n: "2" },
    { x: 176, n: "3" },
    { x: 228, n: "4" },
  ];
  return (
    <Frame art="cipher">
      <defs>
        <linearGradient id={`${u}bg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0f1636" />
          <stop offset="0.6" stopColor="#25306a" />
          <stop offset="1" stopColor="#6c5fb0" />
        </linearGradient>
        <linearGradient id={`${u}paper`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f6ead6" />
          <stop offset="1" stopColor="#dcc7a6" />
        </linearGradient>
        <radialGradient id={`${u}glow`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#9cc8ff" stopOpacity="0.8" />
          <stop offset="1" stopColor="#9cc8ff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="300" height="400" fill={`url(#${u}bg)`} />
      <path d="M236 52A30 30 0 1 0 262 94A24 24 0 1 1 236 52Z" fill="#e8f1ff" />
      <path d="M0 270L50 220L90 250L140 196L190 240L240 206L300 246L300 400L0 400Z" fill="#3b3f86" opacity="0.8" />
      <path d="M0 310L70 270L130 296L200 262L260 290L300 276L300 400L0 400Z" fill="#1b2250" />
      <circle cx="150" cy="176" r="110" fill={`url(#${u}glow)`} opacity="0.35" />
      <rect x="30" y="140" width="240" height="78" rx="4" fill={`url(#${u}paper)`} />
      <rect x="22" y="134" width="14" height="90" rx="6" fill="#7a3e3e" />
      <rect x="264" y="134" width="14" height="90" rx="6" fill="#7a3e3e" />
      <circle cx="29" cy="132" r="5" fill="#e7c58a" />
      <circle cx="271" cy="132" r="5" fill="#e7c58a" />
      <circle cx="29" cy="226" r="5" fill="#e7c58a" />
      <circle cx="271" cy="226" r="5" fill="#e7c58a" />
      {sigils.map((s) => (
        <g key={s.n}>
          <circle cx={s.x} cy="179" r="20" fill="none" stroke="#1c2350" strokeWidth="2.2" />
          <circle cx={s.x} cy="179" r="15" fill="none" stroke="#b0463f" strokeWidth="1" strokeDasharray="3 3" />
          <text x={s.x} y="186" textAnchor="middle" fontSize="20" fill="#1c2350" style={{ fontFamily: "var(--font-cinzel)", fontWeight: 700 }}>
            {s.n}
          </text>
        </g>
      ))}
      <g transform="translate(150 300)">
        {["3", "1", "4"].map((d, i) => (
          <g key={i} transform={`translate(${(i - 1) * 52} 0)`}>
            <rect x="-20" y="-24" width="40" height="48" rx="8" fill="#141a40" stroke="#9cc8ff" strokeOpacity="0.8" />
            <text y="10" textAnchor="middle" fontSize="26" fill="#d9ebff" style={{ fontFamily: "var(--font-cinzel)", fontWeight: 700 }}>
              {d}
            </text>
          </g>
        ))}
      </g>
      <path d="M58 360C90 350 120 368 150 356C180 344 214 360 250 350" stroke="#9cc8ff" strokeOpacity="0.5" strokeWidth="2" fill="none" />
      <g transform="rotate(-32 236 352)">
        <rect x="200" y="348" width="70" height="7" rx="3" fill="#7a3e3e" />
        <path d="M270 348L292 351.5L270 355Z" fill="#0b0f26" />
      </g>
    </Frame>
  );
}

function Mask({ x, y, s = 1, oni = false }: { x: number; y: number; s?: number; oni?: boolean }) {
  if (oni) {
    return (
      <svg x={x - 34 * s} y={y - 40 * s} width={68 * s} height={80 * s} viewBox="0 0 100 100">
        <use href="#nk-oni" />
      </svg>
    );
  }
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0 -34C20 -34 28 -16 28 2C28 24 16 38 0 38C-16 38 -28 24 -28 2C-28 -16 -20 -34 0 -34Z" fill="#f6eee8" />
      <path d="M0 -34C20 -34 28 -16 28 2C28 24 16 38 0 38C10 30 18 18 18 2C18 -16 12 -30 0 -34Z" fill="#e2d3cc" />
      <path d="M-17 -2Q-11 -8 -5 -2Q-11 1 -17 -2ZM17 -2Q11 -8 5 -2Q11 1 17 -2Z" fill="#2a1530" />
      <path d="M-20 -12Q-11 -18 -3 -12M20 -12Q11 -18 3 -12" stroke="#2a1530" strokeWidth="1.6" fill="none" />
      <path d="M-7 22Q0 26 7 22" stroke="#b0463f" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <circle cx="-14" cy="10" r="4" fill="#f1a7bf" opacity="0.6" />
      <circle cx="14" cy="10" r="4" fill="#f1a7bf" opacity="0.6" />
    </g>
  );
}

function ImpostorArt() {
  const u = useUid("im");
  return (
    <Frame art="impostor">
      <defs>
        <linearGradient id={`${u}bg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#170a1f" />
          <stop offset="0.7" stopColor="#4a1838" />
          <stop offset="1" stopColor="#8a3150" />
        </linearGradient>
        <linearGradient id={`${u}beam`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe0ea" stopOpacity="0.4" />
          <stop offset="1" stopColor="#ffe0ea" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`${u}ember`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ff8a4c" stopOpacity="0.7" />
          <stop offset="1" stopColor="#ff8a4c" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="300" height="400" fill={`url(#${u}bg)`} />
      <path d="M0 0L0 400L26 400C40 260 30 120 50 0Z" fill="#6b1d36" />
      <path d="M300 0L300 400L274 400C260 260 270 120 250 0Z" fill="#6b1d36" />
      <path d="M50 0C40 120 50 260 26 400" stroke="#8f2a48" strokeWidth="3" fill="none" />
      <path d="M250 0C260 120 250 260 274 400" stroke="#8f2a48" strokeWidth="3" fill="none" />
      <path d="M0 0Q150 46 300 0L300 26Q150 70 0 26Z" fill="#8f2a48" />
      <path d="M110 0L60 400L240 400L190 0Z" fill={`url(#${u}beam)`} className="anim-glow" />
      <ellipse cx="150" cy="352" rx="130" ry="22" fill="#2a0c1c" opacity="0.8" />
      <Mask x={70} y={210} s={0.78} />
      <Mask x={230} y={210} s={0.78} />
      <circle cx="150" cy="186" r="62" fill={`url(#${u}ember)`} className="anim-flicker" />
      <Mask x={150} y={188} s={1.25} oni />
      <Mask x={110} y={288} s={0.62} />
      <Mask x={190} y={288} s={0.62} />
      <g fill="#ff8a4c">
        <circle cx="62" cy="120" r="1.5" className="anim-twinkle" />
        <circle cx="244" cy="140" r="1.5" className="anim-twinkle" />
        <circle cx="200" cy="90" r="1" className="anim-twinkle" />
      </g>
    </Frame>
  );
}

function ResonanceArt() {
  const u = useUid("rs");
  const bands = [
    { a0: -16, a1: -8, c: "#E7C58A" },
    { a0: -8, a1: -3, c: "#F2A3C8" },
    { a0: -3, a1: 3, c: "#FFF1D9" },
    { a0: 3, a1: 8, c: "#F2A3C8" },
    { a0: 8, a1: 16, c: "#E7C58A" },
  ];
  const cx = 150;
  const cy = 236;
  const R = 112;
  const center = 18; // target angle offset in degrees from vertical
  const wedge = (a0: number, a1: number) => {
    const t0 = ((a0 + center - 90) * Math.PI) / 180;
    const t1 = ((a1 + center - 90) * Math.PI) / 180;
    return `M${cx} ${cy}L${(cx + R * Math.cos(t0)).toFixed(1)} ${(cy + R * Math.sin(t0)).toFixed(1)}A${R} ${R} 0 0 1 ${(cx + R * Math.cos(t1)).toFixed(1)} ${(cy + R * Math.sin(t1)).toFixed(1)}Z`;
  };
  return (
    <Frame art="resonance">
      <defs>
        <linearGradient id={`${u}bg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1c1033" />
          <stop offset="0.6" stopColor="#5a3570" />
          <stop offset="1" stopColor="#d79a7e" />
        </linearGradient>
        <linearGradient id={`${u}dial`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#3a2466" />
          <stop offset="1" stopColor="#5b3b8f" />
        </linearGradient>
        <radialGradient id={`${u}glow`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffe2a8" stopOpacity="0.7" />
          <stop offset="1" stopColor="#ffe2a8" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="300" height="400" fill={`url(#${u}bg)`} />
      <circle cx={cx} cy={cy - 30} r="150" fill={`url(#${u}glow)`} opacity="0.45" />
      <path d={`M${cx - R - 14} ${cy}A${R + 14} ${R + 14} 0 0 1 ${cx + R + 14} ${cy}`} fill="none" stroke="#E7C58A" strokeWidth="3" />
      <path d={`M${cx - R} ${cy}A${R} ${R} 0 0 1 ${cx + R} ${cy}Z`} fill={`url(#${u}dial)`} />
      {bands.map((b, i) => (
        <path key={i} d={wedge(b.a0, b.a1)} fill={b.c} opacity="0.9" />
      ))}
      {Array.from({ length: 19 }, (_, i) => {
        const t = ((i * 10 - 180) * Math.PI) / 180;
        return (
          <line
            key={i}
            x1={(cx + (R - 8) * Math.cos(t)).toFixed(1)}
            y1={(cy + (R - 8) * Math.sin(t)).toFixed(1)}
            x2={(cx + R * Math.cos(t)).toFixed(1)}
            y2={(cy + R * Math.sin(t)).toFixed(1)}
            stroke="#F7F1FA"
            strokeOpacity="0.5"
          />
        );
      })}
      <g transform={`rotate(${center - 4} ${cx} ${cy})`}>
        <path d={`M${cx - 4} ${cy}L${cx} ${cy - R + 6}L${cx + 4} ${cy}Z`} fill="#F7F1FA" />
      </g>
      <circle cx={cx} cy={cy} r="12" fill="#E7C58A" />
      <circle cx={cx} cy={cy} r="5" fill="#3a2466" />
      <rect x="0" y={cy} width="300" height={400 - cy} fill="#2c1d52" />
      {Array.from({ length: 6 }, (_, row) =>
        Array.from({ length: 9 }, (_, col) => {
          const x = col * 40 - (row % 2 ? 20 : 0);
          const y = cy + 18 + row * 22;
          return (
            <g key={`${row}-${col}`} fill="none" stroke="#7d64b8" strokeOpacity={0.55 - row * 0.06}>
              <path d={`M${x - 20} ${y}A20 20 0 0 1 ${x + 20} ${y}`} />
              <path d={`M${x - 13} ${y}A13 13 0 0 1 ${x + 13} ${y}`} />
              <path d={`M${x - 6} ${y}A6 6 0 0 1 ${x + 6} ${y}`} />
            </g>
          );
        }),
      )}
      <circle cx="58" cy="70" r="2" fill="#fff" className="anim-twinkle" />
      <circle cx="252" cy="54" r="1.5" fill="#fff" className="anim-twinkle" />
      <circle cx="230" cy="110" r="1.2" fill="#fff" className="anim-twinkle" />
    </Frame>
  );
}

export function GameArt({ id }: { id: GameId }) {
  switch (id) {
    case "codebreakers":
      return <CodebreakersArt />;
    case "cipher":
      return <CipherArt />;
    case "impostor":
      return <ImpostorArt />;
    case "resonance":
      return <ResonanceArt />;
  }
}
