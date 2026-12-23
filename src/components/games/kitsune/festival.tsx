/**
 * The pictures on KITSUNE's special cards. Each one is a small night scene
 * seen through a bell shaped window, painted in the card's own color: a gate
 * roped shut for Skip, two koi chasing each other for Turn, two lanterns for
 * +2, masks trading places for Switch, fireworks over a pagoda, a breaking
 * wave, an open fan, and a spinning top for Again.
 *
 * Parts that move while the card is in a hand carry a `kit-art-*` class; the
 * motion itself lives in game.css, so cards on the table and in lists stay
 * still.
 */

import type { Action, Color } from "@/lib/games/kitsune/engine";
import { CARD_WINDOW } from "./paint";

export interface Tones {
  lac: string;
  deep: string;
  light: string;
}

const IVORY = "#fff3e2";
const INK = "#120a16";
const GILT = "url(#nk-gilt)";
const DISPLAY = { fontFamily: "var(--font-display)" } as const;

const f2 = (n: number) => n.toFixed(2);
const polar = (r: number, a: number, cx = 0, cy = 0) => `${f2(cx + r * Math.cos(a))} ${f2(cy + r * Math.sin(a))}`;

/* ───────── Skip: a gate roped shut ───────── */

/** Paper streamers hanging from the rope, zigzagging down. */
const shide = (x: number, y: number) =>
  `M${x - 1.6} ${y}H${x + 1.6}V${y + 3}H${x + 3.2}V${y + 6}H${x}V${y + 9}H${x + 1.6}V${y + 12}H${x - 1.6}V${y + 9}H${x - 3.2}V${y + 6}H${x}V${y + 3}H${x - 1.6}Z`;

function Torii({ t }: { t: Tones }) {
  return (
    <>
      <circle cx="50" cy="43" r="8.5" fill="#f6e6c4" />
      <circle cx="47" cy="41" r="2" fill="#e6d0a4" />
      <circle cx="53" cy="45.5" r="1.3" fill="#e6d0a4" />
      {/* Stones on the path through the gate. */}
      <path d="M17 108H83V112H17Z" fill={t.deep} opacity=".8" />
      <path d="M40 108L43 103H57L60 108Z" fill={t.deep} />
      <g>
        <path d="M31.4 57H36.2L37.4 106H30.2Z" fill={t.lac} />
        <path d="M63.8 57H68.6L69.8 106H62.6Z" fill={t.lac} />
        <path d="M29.6 102H38V107H29.6ZM62 102H70.4V107H62Z" fill={INK} />
        <path d="M26 67.5H74V72H26Z" fill={t.lac} />
        <path d="M47.8 60H52.2V67.5H47.8Z" fill={t.lac} />
        <path d="M23 56H77V60.5H23Z" fill={t.lac} />
        <path d="M18.5 49.5Q34 54 50 54Q66 54 81.5 49.5L80.5 55.5Q66 58.5 50 58.5Q34 58.5 19.5 55.5Z" fill={INK} />
        <path d="M18.5 49.5Q34 54 50 54Q66 54 81.5 49.5" fill="none" stroke={GILT} strokeWidth="1.1" />
        <path d="M31.4 57H32.6L33.8 102H32.4Z M63.8 57H65L66.2 102H64.8Z" fill="#fff" opacity=".22" />
      </g>
      {/* The rope across the way, and its streamers. */}
      <g className="kit-art-sway">
        <path d="M36.4 78Q50 87 63.6 78" fill="none" stroke={GILT} strokeWidth="3.6" strokeLinecap="round" />
        <path d="M40 80.2l1.4-3M44 82.2l1.4-3M48 83.2l1.4-3M52 83.2l1.4-3M56 82.2l1.4-3M60 80.2l1.4-3" stroke="#7a5418" strokeWidth=".8" />
        <path d={`${shide(43, 82.6)}${shide(50, 84.2)}${shide(57, 82.6)}`} fill={IVORY} />
      </g>
    </>
  );
}

/* ───────── Turn: two koi chasing each other ───────── */

const KOI_R = 15;
const KOI_LEN = 2.35;

/** A koi swimming round 0,0 the way the clock goes: nose at the top, body along the circle, tail fanned. */
function koiPath(): string {
  const width = (t: number) => (t < 0.18 ? 2 + (t / 0.18) * 3.4 : 5.4 * (1 - (t - 0.18) / 0.82) + 0.7);
  const angle = (t: number) => -Math.PI / 2 - t * KOI_LEN;
  const side = (s: 1 | -1, rev: boolean) => {
    const pts: string[] = [];
    for (let i = 0; i <= 18; i++) {
      const t = ((rev ? 18 - i : i) / 18) * 0.86;
      pts.push(polar(KOI_R + s * width(t), angle(t)));
    }
    return pts;
  };
  const end = angle(0.86);
  const nose = polar(KOI_R, -Math.PI / 2 + 0.13);
  const outer = side(1, false);
  const inner = side(-1, true);
  // The tail fans out in two lobes with a notch between them.
  const tail = `Q${polar(KOI_R + 3.5, end - 0.18)} ${polar(KOI_R + 7, end - 0.46)}Q${polar(KOI_R + 1.5, end - 0.36)} ${polar(KOI_R, end - 0.28)}Q${polar(KOI_R - 1.5, end - 0.36)} ${polar(KOI_R - 7, end - 0.46)}Q${polar(KOI_R - 3.5, end - 0.18)} ${inner[0]}`;
  return `M${nose}L${outer.join("L")}${tail}L${inner.slice(1).join("L")}Z`;
}
const KOI = koiPath();
/** Side fins just behind the head. */
const KOI_FINS = (() => {
  const a = -Math.PI / 2 - 0.3;
  const back = a - 0.32;
  return `M${polar(KOI_R + 4.6, a)}L${polar(KOI_R + 8.6, back)}L${polar(KOI_R + 4.4, a - 0.2)}ZM${polar(KOI_R - 4.6, a)}L${polar(KOI_R - 8.6, back)}L${polar(KOI_R - 4.4, a - 0.2)}Z`;
})();
const KOI_SPOTS = [0.28, 0.5].map((t, i) => {
  const a = -Math.PI / 2 - t * KOI_LEN;
  return { cx: f2(KOI_R * Math.cos(a)), cy: f2(KOI_R * Math.sin(a)), r: i ? 2.6 : 3.4 };
});
const KOI_EYES = [1, -1].map((s) => {
  const a = -Math.PI / 2 - 0.02;
  return { cx: f2((KOI_R + s * 2) * Math.cos(a)), cy: f2((KOI_R + s * 2) * Math.sin(a)) };
});

function Koi({ fill, spot }: { fill: string; spot: string | null }) {
  return (
    <>
      <path d={KOI_FINS} fill={fill} opacity=".85" />
      <path d={KOI} fill={fill} stroke={INK} strokeOpacity=".35" strokeWidth=".5" />
      {spot && KOI_SPOTS.map((p) => <circle key={p.cx} {...p} fill={spot} />)}
      {KOI_EYES.map((p) => (
        <circle key={p.cx} {...p} r=".75" fill={INK} />
      ))}
    </>
  );
}

function KoiPond({ t }: { t: Tones }) {
  return (
    <>
      <g fill="none" stroke={t.light} strokeOpacity=".22" strokeWidth=".8">
        <circle cx="50" cy="72" r="28" />
        <circle cx="50" cy="72" r="33" strokeOpacity=".14" />
      </g>
      <ellipse cx="30" cy="102" rx="9" ry="3.6" fill={t.deep} />
      <path d="M30 102L36 99.6" stroke="#0a0614" strokeWidth="1" />
      <ellipse cx="72" cy="40" rx="6" ry="2.4" fill={t.deep} opacity=".8" />
      <g transform="translate(50 72)">
        <g className="kit-art-spin">
          <Koi fill={IVORY} spot={t.lac} />
          <g transform="rotate(180)">
            <Koi fill={GILT} spot={null} />
          </g>
        </g>
      </g>
    </>
  );
}

/* ───────── +2: two lanterns ───────── */

function Lantern({ x, t }: { x: number; t: Tones }) {
  return (
    <g className="kit-art-swing" style={{ transformOrigin: `${x}px 38px` }}>
      <path d={`M${x} 38V48`} stroke={GILT} strokeWidth=".9" />
      <rect x={x - 6} y="47" width="12" height="3.2" rx=".8" fill={INK} />
      <path d={`M${x - 6.5} 50C${x - 12.5} 53 ${x - 12.5} 67 ${x - 6.5} 70H${x + 6.5}C${x + 12.5} 67 ${x + 12.5} 53 ${x + 6.5} 50Z`} fill={t.lac} />
      <path d={`M${x - 3} 51C${x - 7.5} 55 ${x - 7.5} 65 ${x - 3} 69H${x + 3}C${x + 7.5} 65 ${x + 7.5} 55 ${x + 3} 51Z`} fill={t.light} opacity=".5" />
      <g fill="none" stroke={t.deep} strokeOpacity=".55" strokeWidth=".6">
        <path d={`M${x - 10.4} 55H${x + 10.4}M${x - 11.3} 60H${x + 11.3}M${x - 10.4} 65H${x + 10.4}`} />
      </g>
      <rect x={x - 6} y="69.6" width="12" height="3.2" rx=".8" fill={INK} />
      <path d={`M${x} 72.8V79M${x - 1.3} 73V78M${x + 1.3} 73V78`} stroke={t.lac} strokeWidth=".9" />
    </g>
  );
}

function Lanterns({ t }: { t: Tones }) {
  return (
    <>
      <path d="M17 36Q50 44 83 36" fill="none" stroke={GILT} strokeWidth="1" />
      <Lantern x={36} t={t} />
      <Lantern x={64} t={t} />
      <text x="50" y="106" textAnchor="middle" fontSize="27" fill={IVORY} stroke={t.deep} strokeWidth="3" paintOrder="stroke" style={DISPLAY}>
        +2
      </text>
    </>
  );
}

/* ───────── Switch: masks trading places ───────── */

function Masks() {
  return (
    <>
      <g className="kit-art-bob">
        <use href="#nk-okame" x="21" y="43" width="28" height="28" />
      </g>
      <g className="kit-art-bob kit-art-bob--late">
        <use href="#nk-hyottoko" x="51" y="73" width="28" height="28" />
      </g>
      <g fill="none" stroke={GILT} strokeWidth="2.6" strokeLinecap="round">
        <path d="M45 42.5Q66 38 70.5 62" />
        <path d="M55 101.5Q34 106 29.5 82" />
      </g>
      <path d="M65.8 59.6L71 67.4L75 58.8Z" fill="#f3d590" />
      <path d="M34.2 84.4L29 76.6L25 85.2Z" fill="#f3d590" />
    </>
  );
}

/* ───────── Fireworks: a burst over a pagoda ───────── */

function Burst({ x, y, r, color, core, n = 12 }: { x: number; y: number; r: number; color: string; core: string; n?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2;
        const long = i % 2 === 0;
        const r1 = r * (long ? 1 : 0.74);
        return (
          <g key={i}>
            <path d={`M${polar(r * 0.3, a)}L${polar(r1, a)}`} stroke={color} strokeWidth={long ? 1.5 : 1.1} strokeLinecap="round" />
            <circle cx={f2((r1 + 2.4) * Math.cos(a))} cy={f2((r1 + 2.4) * Math.sin(a))} r={long ? 1.3 : 0.9} fill={core} />
          </g>
        );
      })}
      <circle r={r * 0.18} fill={core} />
    </g>
  );
}

function Pagoda({ t }: { t: Tones }) {
  const roof = (y: number, half: number, up: number) =>
    `M${50 - half} ${y}Q${50 - half * 0.55} ${y - 1.5} ${50 - half * 0.35} ${y - up}H${50 + half * 0.35}Q${50 + half * 0.55} ${y - 1.5} ${50 + half} ${y}Z`;
  return (
    <>
      <g className="kit-art-twinkle">
        <Burst x={57} y={44} r={12} color={t.lac} core={IVORY} n={14} />
      </g>
      <g className="kit-art-twinkle kit-art-twinkle--late">
        <Burst x={31} y={58} r={7.5} color={t.light} core={IVORY} />
      </g>
      <g className="kit-art-twinkle kit-art-twinkle--later">
        <Burst x={72} y={70} r={5.5} color={IVORY} core={t.light} n={10} />
      </g>
      <g fill={INK}>
        <path d="M17 108Q50 101 83 108V112H17Z" />
        <path d="M49.3 60H50.7V72H49.3Z" />
        <path d="M45.5 72H54.5V79H45.5ZM44 84H56V91H44ZM42.5 96H57.5V106H42.5Z" />
        <path d={roof(79, 13, 5)} />
        <path d={roof(91, 16, 6)} />
        <path d={roof(103, 19, 6.5)} />
      </g>
      <g fill="none" stroke={GILT} strokeWidth=".7">
        <path d="M37 79Q50 77.4 63 79M34 91Q50 89 66 91M31 103Q50 100.6 69 103" />
        <path d="M48 63H52M48 66H52M48 69H52" />
      </g>
      <path d="M47.8 98H52.2V106H47.8Z" fill={t.lac} opacity=".7" />
    </>
  );
}

/* ───────── Wave: the sea rising into a crest ───────── */

const SEA_ROWS = [92, 97, 102, 107, 112, 117].flatMap((y, row) => Array.from({ length: 9 }, (_, i) => ({ x: 12 + i * 10.4 + (row % 2 ? 5.2 : 0), y })));

function Wave({ t }: { t: Tones }) {
  return (
    <>
      <circle cx="28" cy="52" r="4.6" fill={IVORY} opacity=".9" />
      <g>
        {SEA_ROWS.map((c) => (
          <g key={`${c.x}:${c.y}`}>
            <circle cx={c.x} cy={c.y} r="5.2" fill={t.deep} />
            <circle cx={c.x} cy={c.y} r="3.6" fill="none" stroke={t.light} strokeOpacity=".35" strokeWidth=".6" />
            <circle cx={c.x} cy={c.y} r="2" fill="none" stroke={t.light} strokeOpacity=".35" strokeWidth=".6" />
          </g>
        ))}
      </g>
      <g className="kit-art-rock">
        <path
          d="M17 112V94C24 89 30 81 33 71C37 56 48 43 62 42C73 41 81 48 81 57C81 64 76 69 70 68C65 67 63 62 66 59C68 57 71 58 71 60C71 57 68 54 64 55C58 57 55 64 55 73C55 85 62 96 76 104L83 107V112Z"
          fill={t.lac}
        />
        <path d="M21 104C30 94 36 82 39 71C43 58 51 50 62 49" fill="none" stroke={t.light} strokeOpacity=".55" strokeWidth="1.1" />
        <path d="M28 110C38 99 43 87 46 76C49 65 55 59 63 58" fill="none" stroke={t.light} strokeOpacity=".4" strokeWidth="1.1" />
        <path d="M33 71C37 56 48 43 62 42C73 41 81 48 81 57C81 64 76 69 70 68" fill="none" stroke={IVORY} strokeWidth="2.2" strokeLinecap="round" />
        <g fill={IVORY}>
          <circle cx="77.5" cy="70" r="1.7" />
          <circle cx="73.5" cy="72.6" r="1.3" />
          <circle cx="69.8" cy="74.2" r="1" />
          <circle cx="84" cy="56" r="1.2" />
          <circle cx="83" cy="62.5" r="1.5" />
          <circle cx="59" cy="38" r="1.2" />
          <circle cx="66" cy="37.2" r=".9" />
        </g>
      </g>
    </>
  );
}

/* ───────── Fan: an open folding fan ───────── */

const FAN = { cx: 50, cy: 96, r0: 13, r1: 34, from: -Math.PI + 0.38, to: -0.38, pleats: 10 };

function Fan({ t, color }: { t: Tones; color: Color }) {
  const { cx, cy, r0, r1, from, to, pleats } = FAN;
  const step = (to - from) / pleats;
  const sector = (a0: number, a1: number, ri: number, ro: number) =>
    `M${polar(ri, a0, cx, cy)}L${polar(ro, a0, cx, cy)}A${ro} ${ro} 0 0 1 ${polar(ro, a1, cx, cy)}L${polar(ri, a1, cx, cy)}A${ri} ${ri} 0 0 0 ${polar(ri, a0, cx, cy)}Z`;
  return (
    <>
      <circle cx="63" cy="44" r="6" fill="#f6e6c4" />
      <circle cx="61" cy="42.6" r="1.4" fill="#e6d0a4" />
      <g className="kit-art-flutter" style={{ transformOrigin: `${cx}px ${cy}px` }}>
        {Array.from({ length: pleats + 1 }, (_, i) => {
          const a = from + i * step;
          return <path key={i} d={`M${polar(2, a, cx, cy)}L${polar(r0 + 1, a, cx, cy)}`} stroke="url(#nk-wood)" strokeWidth="1.8" />;
        })}
        {Array.from({ length: pleats }, (_, i) => (
          <path key={i} d={sector(from + i * step, from + (i + 1) * step, r0, r1)} fill={i % 2 ? "#e9d5ae" : "url(#nk-card-washi)"} />
        ))}
        <path d={sector(from, to, r0, r1 - 6)} fill={`url(#nk-pat-${color})`} opacity=".45" />
        <path d={sector(from, to, r1 - 6, r1)} fill={t.lac} />
        <path d={sector(from, to, r0, r0 + 2.4)} fill={t.deep} opacity=".55" />
        {Array.from({ length: pleats - 1 }, (_, i) => {
          const a = from + (i + 1) * step;
          return <path key={i} d={`M${polar(r0, a, cx, cy)}L${polar(r1, a, cx, cy)}`} stroke={INK} strokeOpacity=".18" strokeWidth=".5" />;
        })}
        <path d={`M${polar(r1 - 6, from, cx, cy)}A${r1 - 6} ${r1 - 6} 0 0 1 ${polar(r1 - 6, to, cx, cy)}`} fill="none" stroke={GILT} strokeWidth=".9" />
        {[from, to].map((a) => (
          <path key={a} d={`M${polar(1, a, cx, cy)}L${polar(r1 + 0.6, a, cx, cy)}`} stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
        ))}
        <circle cx={cx} cy={cy} r="2.6" fill={GILT} stroke={INK} strokeWidth=".6" />
      </g>
      <path d={`M${cx} ${cy + 2.6}V${cy + 10}`} stroke={t.lac} strokeWidth="1" />
      <circle cx={cx} cy={cy + 11} r="1.4" fill={t.lac} />
    </>
  );
}

/* ───────── Again: a spinning top ───────── */

const RINGS_TOP = [
  { rx: 22, ry: 7.4, k: "lac" },
  { rx: 16.5, ry: 5.5, k: "ivory" },
  { rx: 11.5, ry: 3.9, k: "deep" },
  { rx: 6.5, ry: 2.2, k: "gilt" },
] as const;

function Top({ t }: { t: Tones }) {
  const paint = { lac: t.lac, ivory: IVORY, deep: t.deep, gilt: GILT };
  return (
    <>
      <ellipse cx="50" cy="101" rx="16" ry="2.6" fill="#05020c" opacity=".55" />
      <g className="kit-art-orbit" fill="none" stroke={t.light} strokeWidth="1.3" strokeLinecap="round">
        <path d="M22 72A29 10 0 0 0 78 72" strokeOpacity=".8" />
        <path d="M78 66A29 10 0 0 0 22 66" strokeOpacity=".45" />
      </g>
      <path d="M77.2 70.2L80.2 75.4L74.4 75.6Z" fill={t.light} />
      <path d="M22.8 67.8L19.8 62.6L25.6 62.4Z" fill={t.light} opacity=".6" />
      <g className="kit-art-wobble" style={{ transformOrigin: "50px 99px" }}>
        <path d="M30 71.5C33 80 44 84 47.6 94.5L50 99L52.4 94.5C56 84 67 80 70 71.5Z" fill={t.lac} />
        <path d="M30 71.5C33 80 44 84 47.6 94.5L50 99L52.4 94.5C56 84 67 80 70 71.5Z" fill="#05020c" opacity=".22" />
        <path d="M34 75.5C39 80.5 45 83 50 83.4C55 83 61 80.5 66 75.5" fill="none" stroke={IVORY} strokeOpacity=".75" strokeWidth="1.3" />
        <path d="M30 71.5C33 80 44 84 47.6 94.5" fill="none" stroke="#fff" strokeOpacity=".16" strokeWidth="1.6" />
        <path d="M28 64V68.5A22 7.4 0 0 0 72 68.5V64Z" fill={t.deep} />
        <path d="M28 68.5A22 7.4 0 0 0 72 68.5" fill="none" stroke={GILT} strokeWidth="1" />
        <path d="M30 66.6V69.6M70 66.6V69.6" stroke="#fff" strokeOpacity=".2" strokeWidth="1" />
        {RINGS_TOP.map((r) => (
          <ellipse key={r.rx} cx="50" cy="64" rx={r.rx} ry={r.ry} fill={paint[r.k]} />
        ))}
        <path d="M48.4 47H51.6V64H48.4Z" fill="url(#nk-wood)" />
        <circle cx="50" cy="46.6" r="2.2" fill={GILT} />
      </g>
    </>
  );
}

/* ───────── The window and its frame ───────── */

const SCENES: Record<Action, (p: { t: Tones; color: Color }) => React.ReactNode> = {
  skip: Torii,
  turn: KoiPond,
  plus2: Lanterns,
  switch: Masks,
  fireworks: Pagoda,
  wave: Wave,
  fan: Fan,
  again: Top,
};

/** A special card's picture: the window, its night, the scene and the gilt frame round it. */
export function WindowArt({ face, color, tones }: { face: Action; color: Color; tones: Tones }) {
  const Scene = SCENES[face];
  return (
    <g className={`kit-art kit-art--${face}`}>
      <path d={CARD_WINDOW} fill={tones.deep} transform="translate(0 1.6)" opacity=".6" />
      <path d={CARD_WINDOW} fill={`url(#nk-night-${color})`} />
      <g clipPath="url(#nk-card-window)">
        <g fill={IVORY} opacity=".7">
          <circle cx="27" cy="62" r=".55" />
          <circle cx="73" cy="54" r=".7" />
          <circle cx="62" cy="33" r=".5" />
          <circle cx="38" cy="38" r=".45" />
        </g>
        <Scene t={tones} color={color} />
      </g>
      <path d={CARD_WINDOW} fill="none" stroke={GILT} strokeWidth="2.2" />
      <path d={CARD_WINDOW} fill="none" stroke="#f6dfae" strokeOpacity=".35" strokeWidth=".6" transform="translate(50 67) scale(.94) translate(-50 -67)" />
      <g fill="#f3d590">
        <path d="M50 6V11.5M50 112V134" stroke="#f3d590" strokeOpacity=".55" strokeWidth=".9" />
        <path d="M50 11.5L53.4 15.4L50 19.3L46.6 15.4Z" />
        <path d="M50 119L53.4 123L50 127L46.6 123Z" />
      </g>
    </g>
  );
}
