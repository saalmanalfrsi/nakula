import { ASANOHA_PATH } from "@/components/art/asanoha";

/**
 * Paint for the KITSUNE cards, kept once in the shared sprite so every card on
 * screen points at the same gradients and patterns.
 *
 * Each color has its own old textile pattern under the lacquer: hemp leaf for
 * red, tortoise shell for gold, seven treasures for green and waves for blue.
 * The pattern tells the colors apart even for someone who cannot see them.
 */

export const SUIT_LAC = { red: "#cf3a40", gold: "#e6a72c", green: "#33925a", blue: "#2c5db2" } as const;

/** The dark edge of each lacquer, where night meets it in the window of a special card. */
export const SUIT_DEEP = { red: "#701321", gold: "#7c4c05", green: "#11472a", blue: "#10285e" } as const;

/** The bell shaped window of a special card, on the 100 by 140 card. */
export const CARD_WINDOW =
  "M21 112Q17 112 17 108V60C17 53 21 50 26 46C34 40 41 36 45.5 29.5C47.5 26.6 48.8 24.4 50 22C51.2 24.4 52.5 26.6 54.5 29.5C59 36 66 40 74 46C79 50 83 53 83 60V108Q83 112 79 112Z";

/** Tortoise shell: pointy hexagons, one per tile plus the edge into the next row. */
const KIKKO = "M4.33 0L8.66 2.5V7.5L4.33 10L0 7.5V2.5ZM4.33 10V15";

/** Waves: overlapping fans, each later row laid over the one above it. */
function Seigaiha({ fill, line }: { fill: string; line: string }) {
  const R = 8;
  const centers = [
    [R, -R / 2],
    [0, 0],
    [2 * R, 0],
    [R, R / 2],
    [0, R],
    [2 * R, R],
    [R, 1.5 * R],
  ];
  return (
    <>
      {centers.map(([x, y]) => (
        <g key={`${x}:${y}`}>
          <circle cx={x} cy={y} r={R} fill={fill} />
          {[R - 0.6, R * 0.66, R * 0.34].map((r) => (
            <circle key={r} cx={x} cy={y} r={r} fill="none" stroke={line} strokeWidth="0.75" />
          ))}
        </g>
      ))}
    </>
  );
}

export function KitPaint() {
  return (
    <>
      {/* Light falling on lacquer from the top left. Laid over every card body. */}
      <linearGradient id="nk-card-shade" x1="0" y1="0" x2="0.55" y2="1">
        <stop offset="0" stopColor="#fff" stopOpacity=".26" />
        <stop offset=".36" stopColor="#fff" stopOpacity="0" />
        <stop offset=".68" stopColor="#000" stopOpacity="0" />
        <stop offset="1" stopColor="#000" stopOpacity=".32" />
      </linearGradient>
      <linearGradient id="nk-gilt" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fff1c8" />
        <stop offset=".32" stopColor="#dcab52" />
        <stop offset=".55" stopColor="#fbe1a0" />
        <stop offset="1" stopColor="#ad7a2c" />
      </linearGradient>
      <radialGradient id="nk-card-washi" cx=".42" cy=".36" r=".72">
        <stop offset="0" stopColor="#fffbf1" />
        <stop offset=".7" stopColor="#f4e7cf" />
        <stop offset="1" stopColor="#dfcaa6" />
      </radialGradient>
      <linearGradient id="nk-card-fox" x1="0" y1="0" x2=".4" y2="1">
        <stop offset="0" stopColor="#2f1d4b" />
        <stop offset="1" stopColor="#0e0719" />
      </linearGradient>
      <linearGradient id="nk-card-back" x1="0" y1="0" x2=".4" y2="1">
        <stop offset="0" stopColor="#4a2368" />
        <stop offset="1" stopColor="#1d0d34" />
      </linearGradient>

      {/* The people at the table: lantern light from the front and above, night behind them. */}
      <linearGradient id="nk-fig-shade" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffd6a0" stopOpacity=".26" />
        <stop offset=".42" stopColor="#ffd6a0" stopOpacity="0" />
        <stop offset="1" stopColor="#05020c" stopOpacity=".6" />
      </linearGradient>
      <linearGradient id="nk-fig-side" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#05020c" stopOpacity=".42" />
        <stop offset=".35" stopColor="#05020c" stopOpacity="0" />
        <stop offset=".65" stopColor="#05020c" stopOpacity="0" />
        <stop offset="1" stopColor="#05020c" stopOpacity=".42" />
      </linearGradient>
      <linearGradient id="nk-fig-skin" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#8a5e4a" />
        <stop offset="1" stopColor="#d9a685" />
      </linearGradient>
      <radialGradient id="nk-fig-hair" cx=".45" cy=".25" r=".8">
        <stop offset="0" stopColor="#3a2a3c" />
        <stop offset="1" stopColor="#120a16" />
      </radialGradient>

      {/* The night seen through the window of a special card, deepening into its color. */}
      {Object.entries(SUIT_DEEP).map(([c, deep]) => (
        <linearGradient key={c} id={`nk-night-${c}`} x1="0" y1="0" x2=".25" y2="1">
          <stop offset="0" stopColor="#0a0614" />
          <stop offset=".5" stopColor="#140b22" />
          <stop offset="1" stopColor={deep} />
        </linearGradient>
      ))}
      <clipPath id="nk-card-window">
        <path d={CARD_WINDOW} />
      </clipPath>
      <linearGradient id="nk-wood" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#3a2214" />
        <stop offset=".5" stopColor="#7a4a28" />
        <stop offset="1" stopColor="#3a2214" />
      </linearGradient>
      {/* Soft light round a fox fire, one for each color. */}
      {Object.entries(SUIT_LAC).map(([c, lac]) => (
        <radialGradient key={c} id={`nk-halo-${c}`}>
          <stop offset="0" stopColor={lac} stopOpacity=".55" />
          <stop offset=".5" stopColor={lac} stopOpacity=".16" />
          <stop offset="1" stopColor={lac} stopOpacity="0" />
        </radialGradient>
      ))}
      {/* The room: shoji paper in lamp light, the night outside, tatami, the lacquer table. */}
      <linearGradient id="nk-room-paper" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#6e4c34" />
        <stop offset=".55" stopColor="#b88c5c" />
        <stop offset="1" stopColor="#e0b47c" />
      </linearGradient>
      <linearGradient id="nk-room-night" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#090821" />
        <stop offset=".5" stopColor="#191340" />
        <stop offset=".8" stopColor="#3b1c45" />
        <stop offset="1" stopColor="#6a2d3a" />
      </linearGradient>
      <linearGradient id="nk-room-mat" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#05020c" stopOpacity=".55" />
        <stop offset=".5" stopColor="#05020c" stopOpacity=".15" />
        <stop offset="1" stopColor="#05020c" stopOpacity=".5" />
      </linearGradient>
      <linearGradient id="nk-room-rim" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#c62f37" />
        <stop offset=".6" stopColor="#8e1a25" />
        <stop offset="1" stopColor="#4e0b14" />
      </linearGradient>
      <radialGradient id="nk-room-lacquer" cx=".5" cy=".42" r=".66">
        <stop offset="0" stopColor="#33181d" />
        <stop offset=".55" stopColor="#170a0d" />
        <stop offset="1" stopColor="#080305" />
      </radialGradient>
      <radialGradient id="nk-room-gleam">
        <stop offset="0" stopColor="#ffe8c8" stopOpacity=".2" />
        <stop offset=".6" stopColor="#ffe8c8" stopOpacity=".05" />
        <stop offset="1" stopColor="#ffe8c8" stopOpacity="0" />
      </radialGradient>

      <pattern id="nk-pat-red" width="24" height="41.569" patternUnits="userSpaceOnUse" patternTransform="scale(.46)">
        <path d={ASANOHA_PATH} fill="none" stroke="#ffe2cf" strokeOpacity=".2" strokeWidth="1.5" />
      </pattern>
      <pattern id="nk-pat-gold" width="8.66" height="15" patternUnits="userSpaceOnUse" patternTransform="scale(1.05)">
        <path d={KIKKO} fill="none" stroke="#6b3f02" strokeOpacity=".2" strokeWidth=".8" />
      </pattern>
      <pattern id="nk-pat-green" width="12" height="12" patternUnits="userSpaceOnUse">
        {[
          [0, 0],
          [12, 0],
          [0, 12],
          [12, 12],
          [6, 6],
        ].map(([x, y]) => (
          <circle key={`${x}:${y}`} cx={x} cy={y} r="6" fill="none" stroke="#e5ffe9" strokeOpacity=".17" strokeWidth=".8" />
        ))}
      </pattern>
      <pattern id="nk-pat-blue" width="16" height="8" patternUnits="userSpaceOnUse" patternTransform="scale(.8)">
        <Seigaiha fill={SUIT_LAC.blue} line="rgb(225 238 255 / .22)" />
      </pattern>
      <pattern id="nk-pat-fox" width="24" height="41.569" patternUnits="userSpaceOnUse" patternTransform="scale(.46)">
        <path d={ASANOHA_PATH} fill="none" stroke="#e7c58a" strokeOpacity=".16" strokeWidth="1.5" />
      </pattern>
      <pattern id="nk-pat-back" width="8.66" height="15" patternUnits="userSpaceOnUse" patternTransform="scale(1.1)">
        <path d={KIKKO} fill="none" stroke="#e7c58a" strokeOpacity=".24" strokeWidth=".7" />
      </pattern>
    </>
  );
}
