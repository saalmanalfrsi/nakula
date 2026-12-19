"use client";

import type { Card, Color } from "@/lib/games/kitsune/engine";
import { defineCopy, useCopy } from "@/lib/i18n";

/**
 * KITSUNE cards: lacquered boards with a paper talisman down the middle.
 * The lacquer says the color from any corner of a crowded hand, the talisman
 * carries the number or the sign. The two Fox cards are black lacquer with
 * the fox mask over the four colors.
 */

export const KIT_COPY = defineCopy({
  en: {
    colors: { red: "Red", gold: "Gold", green: "Green", blue: "Blue" } as Record<Color, string>,
    faces: { skip: "Skip", turn: "Turn", plus2: "+2", wild: "Fox", plus4: "Fox +4" } as Record<string, string>,
    back: "Face down card",
  },
  id: {
    colors: { red: "Merah", gold: "Emas", green: "Hijau", blue: "Biru" },
    faces: { skip: "Lewati", turn: "Putar", plus2: "+2", wild: "Rubah", plus4: "Rubah +4" },
    back: "Kartu tertutup",
  },
});

/** Lacquer, its dark edge, the ink on the talisman and the corner marks. */
export const SUIT: Record<Color, { lac: string; deep: string; ink: string; mark: string }> = {
  red: { lac: "#c6383f", deep: "#7c1a27", ink: "#a8222d", mark: "#fbeedd" },
  gold: { lac: "#e2a52c", deep: "#8a5909", ink: "#96600a", mark: "#2a1438" },
  green: { lac: "#3b8a57", deep: "#1b4e30", ink: "#25683f", mark: "#fbeedd" },
  blue: { lac: "#2f5ca9", deep: "#162f69", ink: "#22488f", mark: "#fbeedd" },
};

export const FOUR: Color[] = ["red", "gold", "green", "blue"];

const DISPLAY = { fontFamily: "var(--font-display)" } as const;

export function useCardName(): (card: Card) => string {
  const t = useCopy(KIT_COPY);
  return (card) => {
    const face = typeof card.face === "number" ? String(card.face) : t.faces[card.face];
    return card.color ? `${t.colors[card.color]} ${face}` : face;
  };
}

/** The sign of an action card, drawn around 0,0 at the given size. */
function Sign({ face, size, color }: { face: Card["face"]; size: number; color: string }) {
  const k = size / 30;
  if (face === "skip") {
    return (
      <g transform={`scale(${k})`}>
        <circle r="12.5" fill="none" stroke={color} strokeWidth="4.6" />
        <rect x="-8.5" y="-2.6" width="17" height="5.2" rx="1.2" fill={color} />
      </g>
    );
  }
  if (face === "turn") {
    // Two arrows chasing each other round a circle.
    return (
      <g transform={`scale(${k})`} fill="none" stroke={color} strokeWidth="4" strokeLinecap="round">
        <path d="M-11 -3A11.5 11.5 0 0 1 8.5 -8" />
        <path d="M11 3A11.5 11.5 0 0 1 -8.5 8" />
        <path d="M3.5 -12.5L9.5 -8L4 -2.5" strokeLinejoin="round" />
        <path d="M-3.5 12.5L-9.5 8L-4 2.5" strokeLinejoin="round" />
      </g>
    );
  }
  const text = face === "plus2" ? "+2" : face === "plus4" ? "+4" : String(face);
  return (
    <text y={size * 0.36} textAnchor="middle" fontSize={size} fill={color} style={DISPLAY}>
      {text}
    </text>
  );
}

/** Four colors in a ring, the mark of the Fox cards. */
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
  const suit = card.color ? SUIT[card.color] : null;
  const number = typeof card.face === "number";
  const cy = card.face === "plus4" ? 57 : 66;
  const corner = (x: number, y: number, anchor: "start" | "end") =>
    suit ? (
      number || card.face === "plus2" ? (
        <text x={x} y={y} textAnchor={anchor} fontSize="17" fill={suit.mark} style={DISPLAY}>
          {number ? card.face : "+2"}
        </text>
      ) : (
        <g transform={`translate(${anchor === "start" ? x + 8 : x - 8} ${y - 6})`}>
          <Sign face={card.face} size={15} color={suit.mark} />
        </g>
      )
    ) : card.face === "plus4" ? (
      <text x={x} y={y} textAnchor={anchor} fontSize="14" fill="#f6ead8" style={DISPLAY}>
        +4
      </text>
    ) : (
      <g transform={`translate(${anchor === "start" ? x + 7 : x - 7} ${y - 6})`}>
        <Quarters r={6.5} />
      </g>
    );

  return (
    <>
      <rect x="1" y="1" width="98" height="138" rx="9" fill={suit?.lac ?? "#1d1330"} stroke={suit?.deep ?? "#0b0615"} strokeWidth="2" />
      <rect x="6" y="6" width="88" height="128" rx="6" fill="none" stroke="#f6dfae" strokeOpacity=".5" strokeWidth="1.2" />
      {suit ? (
        <>
          <rect x="26" y="17" width="48" height="106" rx="2.5" fill="#f6ead8" />
          <rect x="26" y="17" width="48" height="7" fill={suit.deep} opacity=".22" />
          <rect x="26" y="116" width="48" height="7" fill={suit.deep} opacity=".22" />
          <g transform="translate(50 70)">
            {number ? (
              <text y="19" textAnchor="middle" fontSize="54" fill={suit.ink} style={DISPLAY}>
                {card.face}
              </text>
            ) : (
              <Sign face={card.face} size={card.face === "plus2" ? 34 : 38} color={suit.ink} />
            )}
          </g>
        </>
      ) : (
        <>
          <g transform={`translate(50 ${cy})`}>
            <circle r="31" fill="#0b0615" />
            <Quarters r={28} />
          </g>
          <use href="#nk-kitsune" x="27" y={cy - 25} width="46" height="46" />
          {card.face === "plus4" && (
            <text x="50" y="111" textAnchor="middle" fontSize="22" fill="#f6ead8" style={DISPLAY}>
              +4
            </text>
          )}
        </>
      )}
      {corner(12, 25, "start")}
      {/* The Fox +4 carries its number large at the foot already. */}
      {card.face !== "plus4" && corner(88, 127, "end")}
    </>
  );
}

/** A card face down: plum lacquer with gold hemp leaf lines. */
export function CardBack({ className = "" }: { className?: string }) {
  const t = useCopy(KIT_COPY);
  return (
    <span className={`kit-back ${className}`} role="img" aria-label={t.back}>
      <svg viewBox="0 0 100 100" aria-hidden>
        <use href="#nk-kitsune" />
      </svg>
    </span>
  );
}
