"use client";

import type { Action, Card, Color } from "@/lib/games/kitsune/engine";
import { defineCopy, useCopy } from "@/lib/i18n";
import { WindowArt } from "./festival";
import { SUIT_DEEP, SUIT_LAC } from "./paint";

/**
 * KITSUNE cards: lacquered boards in a gilt frame. Number cards carry a washi
 * medallion with the number; every special card opens a bell shaped window
 * onto its own night scene (`festival.tsx`). Each color has its own textile
 * pattern under the lacquer, so colors part even for someone who cannot tell
 * them apart. The Fox cards are black lacquer with four fox fires round the
 * mask. Gradients and patterns live once in the shared sprite (`KitPaint`).
 */

export const KIT_COPY = defineCopy({
  en: {
    colors: { red: "Red", gold: "Gold", green: "Green", blue: "Blue" } as Record<Color, string>,
    faces: {
      skip: "Skip",
      turn: "Turn",
      plus2: "+2",
      switch: "Switch",
      fireworks: "Fireworks",
      wave: "Wave",
      fan: "Fan",
      again: "Again",
      wild: "Fox",
      plus4: "Fox +4",
    } as Record<string, string>,
    back: "Face down card",
  },
  id: {
    colors: { red: "Merah", gold: "Emas", green: "Hijau", blue: "Biru" },
    faces: {
      skip: "Lewati",
      turn: "Putar",
      plus2: "+2",
      switch: "Tukar",
      fireworks: "Kembang Api",
      wave: "Ombak",
      fan: "Kipas",
      again: "Lagi",
      wild: "Rubah",
      plus4: "Rubah +4",
    },
    back: "Kartu tertutup",
  },
});

/** Lacquer, its dark edge, the ink in the medallion, the corner marks with their outline, and the bright core of a fire. */
export const SUIT: Record<Color, { lac: string; deep: string; ink: string; mark: string; halo: string; light: string }> = {
  red: { lac: SUIT_LAC.red, deep: SUIT_DEEP.red, ink: "#a51c2a", mark: "#fff3e2", halo: "#701321", light: "#ffb08a" },
  gold: { lac: SUIT_LAC.gold, deep: SUIT_DEEP.gold, ink: "#92560a", mark: "#2a1438", halo: "#fbe3a0", light: "#fff0b0" },
  green: { lac: SUIT_LAC.green, deep: SUIT_DEEP.green, ink: "#19683a", mark: "#fff3e2", halo: "#11472a", light: "#a6f0bb" },
  blue: { lac: SUIT_LAC.blue, deep: SUIT_DEEP.blue, ink: "#1c4696", mark: "#fff3e2", halo: "#10285e", light: "#aac8ff" },
};

export const FOUR: Color[] = ["red", "gold", "green", "blue"];

const DISPLAY = { fontFamily: "var(--font-display)" } as const;
const GILT = "url(#nk-gilt)";

export function useCardName(): (card: Card) => string {
  const t = useCopy(KIT_COPY);
  return (card) => {
    const face = typeof card.face === "number" ? String(card.face) : t.faces[card.face];
    return card.color ? `${t.colors[card.color]} ${face}` : face;
  };
}

/** A frame with its corners cut in, `inset` from the card edge. */
function notched(inset: number, r: number): string {
  const [x0, y0, x1, y1] = [inset, inset, 100 - inset, 140 - inset];
  return `M${x0 + r} ${y0}H${x1 - r}A${r} ${r} 0 0 0 ${x1} ${y0 + r}V${y1 - r}A${r} ${r} 0 0 0 ${x1 - r} ${y1}H${x0 + r}A${r} ${r} 0 0 0 ${x0} ${y1 - r}V${y0 + r}A${r} ${r} 0 0 0 ${x0 + r} ${y0}Z`;
}
const FRAME = notched(6, 5.5);
const FRAME_IN = notched(8.6, 4);

/** The board: lacquer, its pattern, the light on it and the gilt frame. */
function Board({ fill, pattern, edge }: { fill: string; pattern: string; edge: string }) {
  return (
    <>
      <rect x="1" y="1" width="98" height="138" rx="10" fill={fill} />
      <rect x="1" y="1" width="98" height="138" rx="10" fill={`url(#${pattern})`} />
      <rect x="1" y="1" width="98" height="138" rx="10" fill="url(#nk-card-shade)" />
      <path d={FRAME} fill="none" stroke={GILT} strokeWidth="1.7" />
      <path d={FRAME_IN} fill="none" stroke="#f6dfae" strokeOpacity=".32" strokeWidth=".7" />
      <rect x="1" y="1" width="98" height="138" rx="10" fill="none" stroke={edge} strokeWidth="2" />
    </>
  );
}

const BEADS = Array.from({ length: 16 }, (_, i) => (i * Math.PI) / 8);

/** A gilt cord from the frame to the medallion, knotted with a small diamond. */
function Cords({ top, bottom }: { top: number; bottom: number }) {
  return (
    <g fill="#f3d590">
      <path d={`M50 6V${top}M50 ${bottom}V134`} stroke="#f3d590" strokeOpacity=".55" strokeWidth=".9" />
      <path d="M50 14.5L54 19L50 23.5L46 19Z" />
      <path d="M50 116.5L54 121L50 125.5L46 121Z" />
    </g>
  );
}

/** The washi medallion, with a ring of gilt beads round it. */
function Medallion({ cy, r, ink, deep }: { cy: number; r: number; ink: string; deep: string }) {
  return (
    <g transform={`translate(50 ${cy})`}>
      <circle r={r + 3.8} fill={deep} opacity=".55" />
      {BEADS.map((a) => (
        <circle key={a} cx={((r + 1.9) * Math.cos(a)).toFixed(2)} cy={((r + 1.9) * Math.sin(a)).toFixed(2)} r="1.05" fill="#f3d590" />
      ))}
      <circle r={r} fill="url(#nk-card-washi)" stroke={GILT} strokeWidth="2.2" />
      <circle r={r - 4} fill="none" stroke={ink} strokeOpacity=".22" strokeWidth=".8" />
    </g>
  );
}

/** The sign of an action card, drawn round 0,0 on a 30 unit grid and scaled to `size`. */
export function Sign({ face, size, color }: { face: Card["face"]; size: number; color: string }) {
  const k = size / 30;
  switch (face) {
    case "skip":
      return (
        <g transform={`scale(${k})`}>
          <circle r="12.5" fill="none" stroke={color} strokeWidth="4.6" />
          <rect x="-8.5" y="-2.6" width="17" height="5.2" rx="1.2" fill={color} />
        </g>
      );
    case "turn":
      // Two arrows chasing each other round a circle.
      return (
        <g transform={`scale(${k})`}>
          <g fill="none" stroke={color} strokeWidth="4" strokeLinecap="round">
            <path d="M-12 -2A12 12 0 0 1 7 -10" />
            <path d="M12 2A12 12 0 0 1 -7 10" />
          </g>
          <path d="M9.9 -14.1L12.7 -6L4.1 -5.9Z" fill={color} />
          <path d="M-9.9 14.1L-12.7 6L-4.1 5.9Z" fill={color} />
        </g>
      );
    case "switch":
      // Two arrows passing each other: what you hold goes one way, theirs comes back.
      return (
        <g transform={`scale(${k})`}>
          <path d="M-15 -6.5H6" stroke={color} strokeWidth="4.6" strokeLinecap="round" />
          <path d="M4 -14L16 -6.5L4 1Z" fill={color} strokeLinejoin="round" stroke={color} strokeWidth="1.5" />
          <path d="M15 6.5H-6" stroke={color} strokeWidth="4.6" strokeLinecap="round" />
          <path d="M-4 14L-16 6.5L-4 -1Z" fill={color} strokeLinejoin="round" stroke={color} strokeWidth="1.5" />
        </g>
      );
    case "fireworks":
      // A burst: long and short rays, each ending in a spark.
      return (
        <g transform={`scale(${k})`}>
          {Array.from({ length: 12 }, (_, i) => {
            const a = (i * Math.PI) / 6 - Math.PI / 2;
            const long = i % 2 === 0;
            const r1 = long ? 15.5 : 11.5;
            const c = Math.cos(a);
            const s = Math.sin(a);
            return (
              <g key={i}>
                <path d={`M${(5.5 * c).toFixed(2)} ${(5.5 * s).toFixed(2)}L${(r1 * c).toFixed(2)} ${(r1 * s).toFixed(2)}`} stroke={color} strokeWidth="2.6" strokeLinecap="round" />
                <circle cx={((r1 + 4) * c).toFixed(2)} cy={((r1 + 4) * s).toFixed(2)} r={long ? 2.3 : 1.6} fill={color} />
              </g>
            );
          })}
          <circle r="3.4" fill={color} />
        </g>
      );
    case "wave":
      // A crest curling over, with the sea under it.
      return (
        <g transform={`scale(${k})`} fill="none" stroke={color} strokeLinecap="round">
          <path d="M-15 9C-11 -2 -4 -11 6 -11C12 -11 15.5 -7 15 -2.5C14.5 1.5 10.5 3 8 1C6 -0.6 6.8 -3.6 9.4 -3.4" strokeWidth="4" />
          <path d="M-15 15.5C-8 12 -1 12 6 15.5S12 17 15 15" strokeWidth="3" />
        </g>
      );
    case "fan": {
      // An open folding fan: the leaf and the sticks meeting at the rivet.
      const a0 = -Math.PI + 0.42;
      const a1 = -0.42;
      const at = (r: number, a: number) => `${(r * Math.cos(a)).toFixed(2)} ${(9 + r * Math.sin(a)).toFixed(2)}`;
      return (
        <g transform={`scale(${k})`}>
          <path d={`M${at(7.5, a0)}L${at(19, a0)}A19 19 0 0 1 ${at(19, a1)}L${at(7.5, a1)}A7.5 7.5 0 0 0 ${at(7.5, a0)}Z`} fill={color} />
          <g stroke={color} strokeWidth="1.8" strokeLinecap="round">
            {[0, 1, 2, 3, 4].map((i) => {
              const a = a0 + ((a1 - a0) * i) / 4;
              return <path key={i} d={`M0 9L${at(8, a)}`} />;
            })}
          </g>
          <circle cy="9" r="2.6" fill={color} />
        </g>
      );
    }
    case "again":
      // A loop that comes back round to where it began.
      return (
        <g transform={`scale(${k})`}>
          <path d="M9.2 -9.6A13 13 0 1 0 13 1.5" fill="none" stroke={color} strokeWidth="4.2" strokeLinecap="round" />
          <path d="M3.4 -15.6L15.6 -13.6L10.6 -2.6Z" fill={color} strokeLinejoin="round" stroke={color} strokeWidth="1.2" />
          <circle r="3.4" fill={color} />
        </g>
      );
    default: {
      const text = face === "plus2" ? "+2" : face === "plus4" ? "+4" : String(face);
      return (
        <text y={size * 0.36} textAnchor="middle" fontSize={size} fill={color} style={DISPLAY}>
          {text}
        </text>
      );
    }
  }
}

/** The small marks for crowded corners, simpler than the signs they stand for. */
function CornerSign({ face, color }: { face: Card["face"]; color: string }) {
  if (face === "switch") {
    return (
      <g fill="none" stroke={color} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M-6 -3H5M2 -6L5.5 -3L2 0" />
        <path d="M6 3H-5M-2 0L-5.5 3L-2 6" />
      </g>
    );
  }
  if (face === "fireworks") {
    return (
      <g stroke={color} strokeWidth="1.8" strokeLinecap="round">
        {Array.from({ length: 8 }, (_, i) => {
          const a = (i * Math.PI) / 4;
          const r = i % 2 ? 4.6 : 6.6;
          return <path key={i} d={`M${(2 * Math.cos(a)).toFixed(2)} ${(2 * Math.sin(a)).toFixed(2)}L${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`} />;
        })}
      </g>
    );
  }
  return <Sign face={face} size={15} color={color} />;
}

/** Four colors in a ring, the corner mark of the Fox. */
function Quarters({ r }: { r: number }) {
  const arc = (i: number) => {
    const a0 = (i * Math.PI) / 2 - Math.PI / 2;
    const a1 = a0 + Math.PI / 2;
    return `M0 0L${(r * Math.cos(a0)).toFixed(2)} ${(r * Math.sin(a0)).toFixed(2)}A${r} ${r} 0 0 1 ${(r * Math.cos(a1)).toFixed(2)} ${(r * Math.sin(a1)).toFixed(2)}Z`;
  };
  return (
    <>
      {FOUR.map((c, i) => (
        <path key={c} d={arc(i)} fill={SUIT[c].lac} />
      ))}
    </>
  );
}

/** A fox fire pointing up from 0,0: a flame in one color with a bright core. */
export function FoxFire({ color }: { color: Color }) {
  const s = SUIT[color];
  return (
    <>
      <path
        d="M0 10C-5.8 10 -9 5.6 -8.6 1.2C-8.2 -3.6 -4.6 -6.4 -2.6 -9.6C-1.2 -12 0.6 -15.2 3.6 -17.6C2.6 -13.6 4.4 -10.6 6.4 -7.4C8.6 -3.8 9.2 -0.4 8.6 2.6C7.8 7 4.4 10 0 10Z"
        fill={s.lac}
        stroke="#0b0615"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <path d="M0 7C-3.4 7 -5.4 4.4 -5.1 1.6C-4.8 -1.2 -2.6 -2.8 -1.2 -5C-0.4 -6.4 0.6 -8 2 -9.4C1.8 -7 2.8 -5.2 4 -3.4C5.4 -1.4 5.8 0.6 5.4 2.4C4.9 5 2.8 7 0 7Z" fill={s.light} />
    </>
  );
}

/** The Fox: four fires round the mask, one in each color. */
function FoxCrest({ cy, spread }: { cy: number; spread: number }) {
  const fires: { color: Color; x: number; y: number; a: number }[] = [
    { color: "red", x: -spread, y: -spread * 1.08, a: -40 },
    { color: "gold", x: spread, y: -spread * 1.08, a: 40 },
    { color: "green", x: spread, y: spread * 1.08, a: 140 },
    { color: "blue", x: -spread, y: spread * 1.08, a: -140 },
  ];
  return (
    <g className="kit-art" transform={`translate(50 ${cy})`}>
      {fires.map((f) => (
        <g key={f.color} transform={`translate(${f.x} ${f.y}) rotate(${f.a})`}>
          <g className="kit-art-flicker">
            <FoxFire color={f.color} />
          </g>
        </g>
      ))}
      <circle r="21.5" fill="#0b0615" stroke={GILT} strokeWidth="2" />
      <circle r="18" fill="none" stroke="#e7c58a" strokeOpacity=".35" strokeWidth=".7" />
      <use href="#nk-kitsune" x="-16" y="-16" width="32" height="32" />
    </g>
  );
}

/** One card, face up. Scales with its width; the height follows at 7 to 5. */
export function CardFace({ card, className = "" }: { card: Card; className?: string }) {
  const name = useCardName()(card);
  return (
    <svg viewBox="0 0 100 140" className={`kit-card ${className}`} role="img" aria-label={name}>
      <CardArt card={card} />
    </svg>
  );
}

/** The drawing of a card on a 100 by 140 board, to place inside any picture. */
export function CardArt({ card }: { card: Card }) {
  if (!card.color) {
    const plus = card.face === "plus4";
    return (
      <>
        <Board fill="url(#nk-card-fox)" pattern="nk-pat-fox" edge="#07030f" />
        <FoxCrest cy={plus ? 61 : 70} spread={plus ? 21 : 24} />
        {plus ? (
          <>
            <rect x="31" y="101" width="38" height="23" rx="4" fill="#0b0615" stroke={GILT} strokeWidth="1.6" />
            <text x="50" y="119.5" textAnchor="middle" fontSize="19" fill="#f6d991" style={DISPLAY}>
              +4
            </text>
            <text x="12" y="25" fontSize="14" fill="#f6d991" style={DISPLAY}>
              +4
            </text>
          </>
        ) : (
          <>
            <g transform="translate(19 19)">
              <Quarters r={6.5} />
            </g>
            <g transform="translate(81 121)">
              <Quarters r={6.5} />
            </g>
          </>
        )}
      </>
    );
  }

  const suit = SUIT[card.color];
  const number = typeof card.face === "number";
  const textual = number || card.face === "plus2";
  const label = number ? String(card.face) : "+2";
  const corner = (x: number, y: number, anchor: "start" | "end") =>
    textual ? (
      <text x={x} y={y} textAnchor={anchor} fontSize="17" fill={suit.mark} stroke={suit.halo} strokeWidth="3" paintOrder="stroke" strokeLinejoin="round" style={DISPLAY}>
        {label}
      </text>
    ) : (
      <g transform={`translate(${anchor === "start" ? x + 7.5 : x - 7.5} ${y - 6})`}>
        <CornerSign face={card.face} color={suit.mark} />
      </g>
    );

  // Every card that is not a number opens its own window.
  if (!number) {
    return (
      <>
        <Board fill={suit.lac} pattern={`nk-pat-${card.color}`} edge={suit.deep} />
        <WindowArt face={card.face as Action} color={card.color} tones={suit} />
        {corner(12, 25, "start")}
        {corner(88, 127, "end")}
      </>
    );
  }

  return (
    <>
      <Board fill={suit.lac} pattern={`nk-pat-${card.color}`} edge={suit.deep} />
      <Cords top={35} bottom={105} />
      <Medallion cy={70} r={31} ink={suit.ink} deep={suit.deep} />
      <g transform="translate(50 70)">
        <text x="1.3" y="19.6" textAnchor="middle" fontSize="50" fill={suit.deep} opacity=".2" style={DISPLAY}>
          {label}
        </text>
        <text y="18" textAnchor="middle" fontSize="50" fill={suit.ink} style={DISPLAY}>
          {label}
        </text>
      </g>
      {corner(12, 25, "start")}
      {corner(88, 127, "end")}
    </>
  );
}

/** A card face down: plum lacquer, a gilt tortoise shell crest with the fox inside. */
export function CardBack({ className = "" }: { className?: string }) {
  const t = useCopy(KIT_COPY);
  return (
    <svg viewBox="0 0 100 140" className={`kit-back ${className}`} role="img" aria-label={t.back}>
      <BackArt />
    </svg>
  );
}

const HEX = Array.from({ length: 6 }, (_, i) => {
  const a = (i * Math.PI) / 3 - Math.PI / 2;
  return [(50 + 30 * Math.cos(a)).toFixed(2), (70 + 30 * Math.sin(a)).toFixed(2)];
});

export function BackArt() {
  return (
    <>
      <Board fill="url(#nk-card-back)" pattern="nk-pat-back" edge="#10071d" />
      <Cords top={40} bottom={100} />
      <circle cx="50" cy="70" r="36" fill="none" stroke="#e7c58a" strokeOpacity=".3" strokeWidth=".8" strokeDasharray="1.2 3" />
      <path d={`M${HEX.map(([x, y]) => `${x} ${y}`).join("L")}Z`} fill="#1a0c2e" stroke={GILT} strokeWidth="2" strokeLinejoin="round" />
      {HEX.map(([x, y]) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r="2" fill="#f3d590" />
      ))}
      <circle cx="50" cy="70" r="19.5" fill="#0d0619" stroke="#e7c58a" strokeOpacity=".55" strokeWidth="1" />
      <use href="#nk-kitsune" x="34" y="54" width="32" height="32" />
    </>
  );
}
