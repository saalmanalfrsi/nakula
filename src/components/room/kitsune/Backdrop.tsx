"use client";

import { memo, useMemo } from "react";
import { useUid } from "@/components/art/useUid";
import { mulberry32 } from "@/lib/random";
import { circlePath, polyPath, toScreen, type Scene } from "./scene";

/**
 * A tatami room at night. Shoji walls glow in the lamp light and the middle of
 * the far wall stands open onto the festival: lanterns strung over the garden,
 * a pagoda on the hill, the moon. Fireworks go up in that opening.
 */

/** Where the open doors are on screen. */
export function openingOf(sc: Scene) {
  const sW = sc.P / (sc.P - sc.zW);
  const yL = sc.yF - 3.05 * sc.R;
  const half = 1.05 * sc.R * sW;
  return { x0: sc.w / 2 - half, x1: sc.w / 2 + half, y0: sc.hz + (yL - sc.hz) * sW, y1: sc.hz + (sc.yF - sc.hz) * sW };
}

function Shoji({ x0, x1, yTop, yF, R }: { x0: number; x1: number; yTop: number; yF: number; R: number }) {
  const frame = 0.05 * R;
  const kick = yF - 0.42 * R;
  const cols = 3;
  const rows = 6;
  const px0 = x0 + frame;
  const px1 = x1 - frame;
  const py0 = yTop + frame;
  const py1 = kick;
  const bars: string[] = [];
  for (let i = 1; i < cols; i++) {
    const x = px0 + ((px1 - px0) * i) / cols;
    bars.push(`M${x} ${py0}V${py1}`);
  }
  for (let j = 1; j < rows; j++) {
    const y = py0 + ((py1 - py0) * j) / rows;
    bars.push(`M${px0} ${y}H${px1}`);
  }
  return (
    <g>
      <rect x={x0} y={yTop} width={x1 - x0} height={yF - yTop} fill="#2a170e" />
      <rect x={px0} y={py0} width={px1 - px0} height={py1 - py0} fill="url(#nk-room-paper)" />
      <path d={bars.join("")} stroke="#3a2214" strokeWidth={0.022 * R} />
      <rect x={px0} y={kick} width={px1 - px0} height={yF - kick - frame} fill="#4a2a17" />
      <path d={`M${px0} ${kick + 0.03 * R}H${px1}`} stroke="#6d4226" strokeWidth={0.012 * R} />
    </g>
  );
}

/** The night through the open doors, drawn into the opening on screen. */
function Night({ x0, x1, y0, y1, clip, top }: { x0: number; x1: number; y0: number; y1: number; clip: string; top: number }) {
  const W = x1 - x0;
  const H = y1 - y0;
  // The moon hangs in the part of the opening that shows below the words.
  const seen = Math.max(y0, top);
  const moon = { x: x0 + 0.7 * W, y: seen + (y1 - seen) * 0.36, r: Math.min(W * 0.065, (y1 - seen) * 0.09) };
  const stars = useMemo(() => {
    const rng = mulberry32(11);
    return Array.from({ length: 46 }, () => ({ x: rng(), y: rng() * 0.62, r: 0.5 + rng() * 1.1, o: 0.25 + rng() * 0.6 }));
  }, []);
  const X = (f: number) => x0 + f * W;
  const Y = (f: number) => y0 + f * H;
  // Lanterns strung on two ropes over the garden.
  const rope = (ya: number, sag: number, n: number, size: number) => {
    const pts = Array.from({ length: n }, (_, i) => {
      const t = (i + 0.5) / n;
      return { x: X(t), y: Y(ya + sag * 4 * t * (1 - t)) };
    });
    return (
      <g>
        <path d={`M${X(0)} ${Y(ya)}Q${X(0.5)} ${Y(ya + sag * 2)} ${X(1)} ${Y(ya)}`} stroke="#120a1c" strokeWidth="1" fill="none" />
        {pts.map((p, i) => (
          <g key={i}>
            <circle cx={p.x} cy={p.y + size} r={size * 2.6} fill="#ff9a4a" opacity=".12" />
            <ellipse cx={p.x} cy={p.y + size} rx={size * 0.8} ry={size} fill={i % 3 === 1 ? "#ffd27a" : "#ff6a3d"} />
          </g>
        ))}
      </g>
    );
  };
  return (
    <g clipPath={`url(#${clip})`}>
      <rect x={x0} y={y0} width={W} height={H} fill="url(#nk-room-night)" />
      {stars.map((s, i) => (
        <circle key={i} cx={X(s.x)} cy={Y(s.y)} r={s.r} fill="#fff6e0" opacity={s.o} />
      ))}
      {/* The moon, low over the hills where the words at the top leave it alone. */}
      <circle cx={moon.x} cy={moon.y} r={moon.r * 3} fill="#f6ecd6" opacity=".05" />
      <circle cx={moon.x} cy={moon.y} r={moon.r} fill="#f7eedb" />
      <circle cx={moon.x + moon.r * 0.22} cy={moon.y - moon.r * 0.12} r={moon.r * 0.92} fill="#e9dcc0" opacity=".35" />
      {/* Hills, a pagoda and the garden pines. */}
      <path d={`M${X(0)} ${Y(0.72)}Q${X(0.22)} ${Y(0.6)} ${X(0.42)} ${Y(0.7)}T${X(0.8)} ${Y(0.66)}T${X(1)} ${Y(0.7)}V${Y(1)}H${X(0)}Z`} fill="#271a45" />
      <g transform={`translate(${X(0.26)} ${Y(0.64)}) scale(${W / 260})`} fill="#1f1438">
        <path d="M-1 -70V-52M-14 -52H14L10 -47H-10ZM-9 -47H9V-40H-9ZM-18 -40H18L13 -34H-13ZM-11 -34H11V-27H-11ZM-22 -27H22L16 -20H-16ZM-13 -20H13V-12H-13ZM-26 -12H26L19 -5H-19ZM-15 -5H15V6H-15Z" />
      </g>
      {rope(0.42, 0.08, 7, Math.max(2, W * 0.012))}
      {rope(0.55, 0.06, 9, Math.max(1.6, W * 0.008))}
      <path d={`M${X(0)} ${Y(0.8)}Q${X(0.3)} ${Y(0.74)} ${X(0.55)} ${Y(0.8)}T${X(1)} ${Y(0.78)}V${Y(1)}H${X(0)}Z`} fill="#150d2a" />
      <path
        d={`M${X(-0.02)} ${Y(1)}V${Y(0.5)}L${X(0.06)} ${Y(0.56)}L${X(0.02)} ${Y(0.6)}L${X(0.1)} ${Y(0.66)}L${X(0.04)} ${Y(0.7)}L${X(0.13)} ${Y(0.78)}L${X(0.05)} ${Y(0.8)}L${X(0.15)} ${Y(1)}Z`}
        fill="#0d081b"
      />
      <path
        d={`M${X(1.02)} ${Y(1)}V${Y(0.46)}L${X(0.93)} ${Y(0.53)}L${X(0.98)} ${Y(0.57)}L${X(0.89)} ${Y(0.64)}L${X(0.96)} ${Y(0.68)}L${X(0.86)} ${Y(0.77)}L${X(0.95)} ${Y(0.8)}L${X(0.84)} ${Y(1)}Z`}
        fill="#0d081b"
      />
    </g>
  );
}

/** Everything behind the people at the table. Redrawn only when the screen changes size. */
export const RoomArt = memo(function RoomArt({ sc }: { sc: Scene }) {
  const uid = useUid("kr");
  const { w, h, R, yF, zW, hz, P } = sc;
  const sW = P / (P - zW);
  const xW = 4.2 * R;
  const yC = yF - 4.4 * R;
  const yL = yF - 3.05 * R;
  const zN = P * 0.55;
  const open = openingOf(sc);
  const art = useMemo(() => {
    const posts = [-xW, -2.65 * R, -1.15 * R, 1.15 * R, 2.65 * R, xW];
    const bays: [number, number][] = [
      [-xW, -2.65 * R],
      [-2.65 * R, -1.15 * R],
      [1.15 * R, 2.65 * R],
      [2.65 * R, xW],
    ];
    // Tatami: long mats side by side, their black edged seams running across the room.
    const seams: string[] = [];
    for (let z = zW; z < zN; z += 1.55 * R)
      seams.push(
        polyPath(sc, [
          [-xW, yF, z],
          [xW, yF, z],
          [xW, yF, z + 0.05 * R],
          [-xW, yF, z + 0.05 * R],
        ]),
      );
    const joints: string[] = [];
    let row = 0;
    for (let z = zW; z < zN; z += 1.55 * R, row++) {
      for (let x = -xW + (row % 2 ? 1.55 * R : 0); x < xW; x += 3.1 * R) {
        const a = toScreen(sc, x, yF, z);
        const b = toScreen(sc, x, yF, Math.min(z + 1.55 * R, zN));
        joints.push(`M${a.x.toFixed(1)} ${a.y.toFixed(1)}L${b.x.toFixed(1)} ${b.y.toFixed(1)}`);
      }
    }
    return {
      floor: polyPath(sc, [
        [-xW, yF, zW],
        [xW, yF, zW],
        [xW, yF, zN],
        [-xW, yF, zN],
      ]),
      left: polyPath(sc, [
        [-xW, yC, zW],
        [-xW, yF, zW],
        [-xW, yF, zN],
        [-xW, yC, zN],
      ]),
      right: polyPath(sc, [
        [xW, yC, zW],
        [xW, yF, zW],
        [xW, yF, zN],
        [xW, yC, zN],
      ]),
      ceiling: polyPath(sc, [
        [-xW, yC, zW],
        [xW, yC, zW],
        [xW, yC, zN],
        [-xW, yC, zN],
      ]),
      seams: seams.join(""),
      joints: joints.join(""),
      posts,
      bays,
      shadow: circlePath(sc, 0, yF, sc.zc, sc.R * 1.12),
    };
  }, [sc, xW, yC, zW, zN, yF, R]);

  return (
    <svg className="kit-room-art" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden>
      <defs>
        <clipPath id={`${uid}o`}>
          <rect x={open.x0} y={open.y0} width={open.x1 - open.x0} height={open.y1 - open.y0} />
        </clipPath>
        <radialGradient id={`${uid}l`} cx=".5" cy=".62" r=".62">
          <stop offset="0" stopColor="#ffb466" stopOpacity=".2" />
          <stop offset=".55" stopColor="#ff9a4a" stopOpacity=".05" />
          <stop offset="1" stopColor="#ff9a4a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={w} height={h} fill="#1c1020" />
      <path d={art.ceiling} fill="#1a0f12" />
      <path d={art.left} fill="#24161c" />
      <path d={art.right} fill="#24161c" />

      {/* The far wall, drawn in world units. */}
      <g transform={`translate(${w / 2} ${hz}) scale(${sW}) translate(0 ${-hz})`}>
        <rect x={-xW} y={yC} width={2 * xW} height={yF - yC} fill="#2e1c22" />
        {art.bays.map(([a, b]) => (
          <g key={a}>
            <Shoji x0={a} x1={(a + b) / 2} yTop={yL} yF={yF} R={R} />
            <Shoji x0={(a + b) / 2} x1={b} yTop={yL} yF={yF} R={R} />
          </g>
        ))}
        {/* Transom above the doors: slats with the night between them. */}
        <rect x={-xW} y={yL - 0.9 * R} width={2 * xW} height={0.9 * R} fill="#24130b" />
        <path d={Array.from({ length: 41 }, (_, i) => `M${-xW + (i * 2 * xW) / 40} ${yL - 0.84 * R}V${yL - 0.22 * R}`).join("")} stroke="#3b2214" strokeWidth={0.05 * R} />
        <rect x={-xW} y={yL - 0.2 * R} width={2 * xW} height={0.2 * R} fill="#4a2a16" />
        <rect x={-xW} y={yL - 0.2 * R} width={2 * xW} height={0.035 * R} fill="#7a4a28" />
        {art.posts.map((x) => (
          <g key={x}>
            <rect x={x - 0.1 * R} y={yC} width={0.2 * R} height={yF - yC} fill="#3a2214" />
            <rect x={x - 0.1 * R} y={yC} width={0.05 * R} height={yF - yC} fill="#5a3620" />
          </g>
        ))}
      </g>
      <Night {...open} clip={`${uid}o`} top={sc.top + 24} />

      <path d={art.floor} fill="#5c5630" />
      <path d={art.floor} fill="url(#nk-room-mat)" />
      <path d={art.joints} stroke="#2e2a16" strokeOpacity=".7" strokeWidth="1" />
      <path d={art.seams} fill="#141a12" />
      <path d={art.shadow} fill="#05020c" opacity=".55" />
      <rect width={w} height={h} fill={`url(#${uid}l)`} />
    </svg>
  );
});

/** The heavy round table: black lacquer on a thick vermilion rim, a gilt ring inlaid near the edge. */
export const TableArt = memo(function TableArt({ sc }: { sc: Scene }) {
  const { R, zc, yT, w, h } = sc;
  const art = useMemo(() => {
    const thick = 0.16 * R;
    const ring = (y: number) =>
      Array.from({ length: 96 }, (_, i) => {
        const t = (i / 96) * Math.PI * 2;
        return toScreen(sc, R * Math.sin(t), y, zc - R * Math.cos(t));
      });
    const top = ring(yT);
    const low = ring(yT + thick);
    // The rim shows below the near half of the top, from its leftmost point round to its rightmost.
    const lo = (pts: typeof top) => pts.reduce((m, p, i) => (p.x < pts[m].x ? i : m), 0);
    const hi = (pts: typeof top) => pts.reduce((m, p, i) => (p.x > pts[m].x ? i : m), 0);
    const near = (pts: typeof top) => {
      const a = hi(pts);
      const b = lo(pts);
      const out: typeof top = [];
      // From the rightmost point the indices run through the near side (angle pi) to the leftmost.
      for (let i = a; ; i = (i + 1) % pts.length) {
        out.push(pts[i]);
        if (i === b) break;
      }
      return out;
    };
    const nt = near(top);
    const nl = near(low).reverse();
    const band = [...nt, ...nl].map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join("") + "Z";
    const edge = nt.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join("");
    return {
      band,
      edge,
      top: circlePath(sc, 0, yT, zc, R, 96),
      gilt: circlePath(sc, 0, yT, zc, R * 0.93, 96),
      inner: circlePath(sc, 0, yT, zc, R * 0.9, 96),
      gleam: circlePath(sc, R * 0.08, yT, zc - R * 0.42, R * 0.34, 48),
    };
  }, [sc, R, zc, yT]);
  return (
    <svg className="kit-room-art" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden>
      <path d={art.band} fill="url(#nk-room-rim)" />
      <path d={art.top} fill="url(#nk-room-lacquer)" />
      <path d={art.gleam} fill="url(#nk-room-gleam)" />
      <path d={art.gilt} fill="none" stroke="#e7c58a" strokeOpacity=".75" strokeWidth="1.6" />
      <path d={art.inner} fill="none" stroke="#e7c58a" strokeOpacity=".3" strokeWidth=".8" />
      <path d={art.edge} fill="none" stroke="#ff8a7a" strokeOpacity=".55" strokeWidth="1.2" />
    </svg>
  );
});
