"use client";

import { useAnimationFrame, useInView, type MotionValue } from "motion/react";
import { useRef } from "react";
import { useUid } from "@/components/art/useUid";
import { useCalmMotion } from "@/lib/useCalmMotion";

export interface Dye {
  body: string;
  scale: string;
  belly: string;
  ink: string;
}

const f = (n: number) => Math.round(n * 10) / 10;

/** Half height of the cloth along its length, as a share of the full height. */
const PROFILE: [number, number][] = [
  [0, 0.35],
  [0.07, 0.45],
  [0.2, 0.5],
  [0.45, 0.46],
  [0.7, 0.33],
  [0.86, 0.23],
  [1, 0.44],
];
function half(p: number): number {
  const i = Math.max(1, PROFILE.findIndex(([at]) => at >= p));
  const [x0, y0] = PROFILE[i - 1];
  const [x1, y1] = PROFILE[i];
  const k = (p - x0) / (x1 - x0);
  return y0 + (y1 - y0) * k * k * (3 - 2 * k);
}

const STEPS = 22;
const PARTS = ["body", "head", "belly", "fin", "tail", "scales", "line"] as const;

/**
 * Every path of one windsock at time t. A wave runs from the mouth to the
 * tail and grows on the way; with little wind the cloth also sags.
 */
export function carpPaths(length: number, height: number, t: number, phase: number, wind: number) {
  const mid = (q: number) => {
    // Rounding can land a hair below zero, which has no fractional power.
    const p = Math.max(0, q);
    const wave = Math.sin(p * 6.6 - t * 2.5 + phase) * 0.72 + Math.sin(p * 12.4 - t * 3.9 + phase * 2) * 0.22;
    return height * (0.5 + p ** 1.25 * (wave * (0.16 + wind * 0.1) + (1 - wind) * 0.32));
  };
  const at = (p: number, k: number) => `${f(p * length)} ${f(mid(p) + half(p) * height * k)}`;
  const run = (from: number, to: number, k: number) =>
    Array.from({ length: STEPS + 1 }, (_, i) => at(from + ((to - from) * i) / STEPS, k)).join("L");

  let scales = "";
  const size = height * 0.2;
  const columns = Math.floor((0.56 * length) / size);
  for (let c = 0; c < columns; c++) {
    const p = 0.27 + (c * size) / length;
    const rows = c % 2 ? [-0.6, 0, 0.6] : [-0.9, -0.3, 0.3, 0.9];
    for (const r of rows) {
      const x = p * length;
      const y = mid(p) + r * half(p) * height * 0.92;
      scales += `M${f(x)} ${f(y - size * 0.5)}q${f(size * 0.62)} ${f(size * 0.5)} 0 ${f(size)}`;
    }
  }
  const eye = { x: f(length * 0 + height * 0.36), y: 0 };
  eye.y = f(mid(eye.x / length) - height * 0.12);
  const fin = 0.3 + (height * 0.5) / length;
  return {
    body: `M${run(0, 1, -1)}L${at(0.91, 0)}L${run(1, 0, 1)}Z`,
    head: `M${run(0, Math.min(0.24, (height * 0.72) / length), -1)}Q${f(Math.min(0.24, (height * 0.72) / length) * length + height * 0.16)} ${f(mid(0.15))} ${run(Math.min(0.24, (height * 0.72) / length), 0, 1)}Z`,
    belly: `M${run(0.05, 0.86, 1)}L${run(0.86, 0.05, 0.62)}Z`,
    fin: `M${at(0.3, 0.5)}Q${at((0.3 + fin) / 2, 0.75)} ${f(fin * length)} ${f(mid(fin) + height * 0.78 + Math.sin(t * 3 + phase) * height * 0.04)}Q${at(0.31, 1.1)} ${at(0.27, 0.72)}Z`,
    tail: `M${at(0.88, -0.2)}L${at(0.985, -0.75)}M${at(0.88, 0)}L${at(0.9, 0)}M${at(0.88, 0.2)}L${at(0.985, 0.75)}`,
    scales,
    // The baseline of the name sits just under the middle of the cloth.
    line: `M${Array.from({ length: 13 }, (_, i) => {
      const p = 0.2 + (i / 12) * 0.68;
      return `${f(p * length)} ${f(mid(p) + height * 0.13)}`;
    }).join("L")}`,
    eye,
    mouth: f(mid(0)),
  };
}

/** A koinobori: a cloth carp on a mast, with a name that rides its wave. */
export function Carp({
  name,
  count,
  length,
  height,
  dye,
  phase,
  wind,
}: {
  name: string;
  count?: string;
  length: number;
  height: number;
  dye: Dye;
  phase: number;
  wind: MotionValue<number>;
}) {
  const u = useUid("koi");
  const calm = useCalmMotion();
  const svg = useRef<SVGSVGElement>(null);
  const visible = useInView(svg, { margin: "120px" });
  const eye = useRef<SVGGElement>(null);
  const rest = carpPaths(length, height, 0, phase, 0.8);

  useAnimationFrame((now) => {
    if (!visible || calm || !svg.current) return;
    const next = carpPaths(length, height, now / 1000, phase, wind.get());
    for (const part of PARTS) svg.current.querySelector(`[data-part="${part}"]`)?.setAttribute("d", next[part]);
    eye.current?.setAttribute("transform", `translate(${next.eye.x} ${next.eye.y})`);
  });

  const room = length * (count ? 0.42 : 0.6);
  const size = Math.min(height * 0.4, room / (Math.max(3, name.length) * 0.66));
  const m = rest.mouth;
  return (
    <svg ref={svg} width={length} height={height} viewBox={`0 0 ${f(length)} ${f(height)}`} className="carp" aria-hidden>
      <path d={`M${f(-height * 0.42)} ${m}L0 ${f(m - height * 0.34)}M${f(-height * 0.42)} ${m}L0 ${f(m + height * 0.34)}`} stroke="#f6ead8" strokeWidth="1.6" />
      <path data-part="body" d={rest.body} fill={dye.body} strokeLinejoin="round" />
      <path data-part="belly" d={rest.belly} fill={dye.belly} />
      <path data-part="scales" d={rest.scales} fill="none" stroke={dye.scale} strokeWidth={Math.max(1.6, height * 0.026)} strokeLinecap="round" />
      <path data-part="tail" d={rest.tail} fill="none" stroke={dye.scale} strokeWidth={Math.max(2, height * 0.03)} strokeLinecap="round" />
      <path data-part="fin" d={rest.fin} fill={dye.scale} stroke={dye.body} strokeWidth="2" strokeLinejoin="round" />
      <path data-part="head" d={rest.head} fill="#f6ead8" />
      <ellipse cx="0" cy={m} rx={f(height * 0.07)} ry={f(height * 0.35)} fill="#1b0f2a" stroke="#f6ead8" strokeWidth={Math.max(2, height * 0.03)} />
      <g ref={eye} transform={`translate(${rest.eye.x} ${rest.eye.y})`}>
        <circle r={f(height * 0.155)} fill="#fff" stroke={dye.body} strokeWidth={Math.max(2, height * 0.03)} />
        <circle r={f(height * 0.085)} fill="#1b0f2a" />
        <circle cx={f(-height * 0.03)} cy={f(-height * 0.03)} r={f(height * 0.026)} fill="#fff" />
      </g>
      <path data-part="line" id={`${u}line`} d={rest.line} fill="none" />
      <g fontFamily="var(--font-display)" fill={dye.ink} stroke={dye.body} strokeWidth={f(height * 0.1)} strokeLinejoin="round" style={{ paintOrder: "stroke" }}>
        <text fontSize={f(size)}>
          <textPath href={`#${u}line`} startOffset="11%">
            {name}
          </textPath>
        </text>
        {count && (
          <text fontSize={f(height * 0.36)} textAnchor="end">
            <textPath href={`#${u}line`} startOffset="97%">
              {count}
            </textPath>
          </text>
        )}
      </g>
    </svg>
  );
}
