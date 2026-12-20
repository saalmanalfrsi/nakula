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
