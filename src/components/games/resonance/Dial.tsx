"use client";

import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { useEffect, useRef } from "react";
import { useUid } from "@/components/art/useUid";
import { defineCopy, useCopy } from "@/lib/i18n";
import { BANDS } from "@/lib/games/resonance/engine";

const COPY = defineCopy({
  en: {
    between: (l: string, r: string) => `Dial between ${l} and ${r}`,
    setTo: (l: string, r: string, v: number) => `Dial between ${l} and ${r}, set to ${v}`,
    toward: (v: number, r: string) => `${v} percent toward ${r}`,
  },
  id: {
    between: (l: string, r: string) => `Dial antara ${l} dan ${r}`,
    setTo: (l: string, r: string, v: number) => `Dial antara ${l} dan ${r}, di ${v}`,
    toward: (v: number, r: string) => `${v} persen ke arah ${r}`,
  },
});
import { haptic } from "@/lib/settings";
import { playSound } from "@/lib/sound";

const W = 400;
const H = 232;
const CX = 200;
const CY = 208;
const R = 182;

const angleOf = (v: number) => Math.PI - (v / 100) * Math.PI;
const point = (v: number, r = R) => {
  const a = angleOf(v);
  return { x: CX + r * Math.cos(a), y: CY - r * Math.sin(a) };
};

function wedge(from: number, to: number, r = R): string {
  const a = point(Math.max(0, from), r);
  const b = point(Math.min(100, to), r);
  const large = 0;
  return `M ${CX} ${CY} L ${a.x.toFixed(2)} ${a.y.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${b.x.toFixed(2)} ${b.y.toFixed(2)} Z`;
}

const BAND_FILL = ["#E7C58A", "#E9B1D2", "#7654B8"];

/**
 * Half moon dial from 0 (left idea) to 100 (right idea). When `target` is
 * given the scoring bands are drawn; only private or reveal screens pass it.
 */
export function Dial({
  value,
  onChange,
  target,
  interactive = false,
  revealDelay = 0,
  left,
  right,
}: {
  value: number;
  onChange?: (v: number) => void;
  target?: number;
  interactive?: boolean;
  revealDelay?: number;
  left: string;
  right: string;
}) {
  const u = useUid();
  const t = useCopy(COPY);
  const svgRef = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);
  const lastTick = useRef(Math.round(value / 5));
  const mv = useMotionValue(value);
  const tipX = useTransform(mv, (v) => point(v, R - 6).x);
  const tipY = useTransform(mv, (v) => point(v, R - 6).y);
  const knobX = useTransform(mv, (v) => point(v, R - 16).x);
  const knobY = useTransform(mv, (v) => point(v, R - 16).y);

  useEffect(() => {
    if (dragging.current) {
      mv.set(value);
      return;
    }
    const c = animate(mv, value, { type: "spring", stiffness: 260, damping: 26 });
    return () => c.stop();
  }, [value, mv]);

  const fromPointer = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return value;
    const rect = svg.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * W - CX;
    const y = CY - ((clientY - rect.top) / rect.height) * H;
    let a = Math.atan2(Math.max(y, 0), x);
    if (y < 0) a = x < 0 ? Math.PI : 0;
    const v = 100 - (a / Math.PI) * 100;
    return Math.round(Math.max(0, Math.min(100, v)) * 2) / 2;
  };

  const emit = (v: number) => {
    const tick = Math.round(v / 5);
    if (tick !== lastTick.current) {
      lastTick.current = tick;
      playSound("tick");
      haptic(4);
    }
    onChange?.(v);
  };

  return (
    <div className="relative mx-auto w-full max-w-xl select-none">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className={`w-full touch-none overflow-visible rounded-3xl focus-visible:outline-offset-4 ${interactive ? "cursor-grab active:cursor-grabbing" : ""}`}
        role={interactive ? "slider" : "img"}
        aria-label={interactive ? t.between(left, right) : t.setTo(left, right, Math.round(value))}
        aria-valuemin={interactive ? 0 : undefined}
        aria-valuemax={interactive ? 100 : undefined}
        aria-valuenow={interactive ? Math.round(value) : undefined}
        aria-valuetext={interactive ? t.toward(Math.round(value), right) : undefined}
        tabIndex={interactive ? 0 : undefined}
        onKeyDown={
          interactive
            ? (e) => {
                const step = e.shiftKey || e.key === "PageUp" || e.key === "PageDown" ? 5 : 1;
                let v = value;
                if (e.key === "ArrowRight" || e.key === "ArrowUp" || e.key === "PageUp") v = value + step;
                else if (e.key === "ArrowLeft" || e.key === "ArrowDown" || e.key === "PageDown") v = value - step;
                else if (e.key === "Home") v = 0;
                else if (e.key === "End") v = 100;
                else return;
                e.preventDefault();
                emit(Math.max(0, Math.min(100, v)));
              }
            : undefined
        }
        onPointerDown={
          interactive
            ? (e) => {
                dragging.current = true;
                (e.currentTarget as SVGSVGElement).setPointerCapture(e.pointerId);
                emit(fromPointer(e.clientX, e.clientY));
              }
            : undefined
        }
        onPointerMove={interactive ? (e) => dragging.current && emit(fromPointer(e.clientX, e.clientY)) : undefined}
        onPointerUp={
          interactive
            ? (e) => {
                dragging.current = false;
                (e.currentTarget as SVGSVGElement).releasePointerCapture(e.pointerId);
              }
            : undefined
        }
        onPointerCancel={
          interactive
            ? () => {
                dragging.current = false;
              }
            : undefined
        }
      >
        <defs>
          <linearGradient id={`${u}sky`} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#1c2a5c" />
            <stop offset="0.5" stopColor="#39235C" />
            <stop offset="1" stopColor="#7a2f5a" />
          </linearGradient>
          <radialGradient id={`${u}glow`} cx="0.5" cy="1" r="0.9">
            <stop offset="0" stopColor="#E9B1D2" stopOpacity="0.35" />
            <stop offset="1" stopColor="#E9B1D2" stopOpacity="0" />
          </radialGradient>
          <clipPath id={`${u}half`}>
            <path d={wedge(0, 100, R)} />
          </clipPath>
        </defs>

        {/* Face */}
        <path d={wedge(0, 100, R + 10)} fill="#100B20" stroke="#E7C58A" strokeOpacity="0.5" strokeWidth="2" />
        <path d={wedge(0, 100, R)} fill={`url(#${u}sky)`} />
        <g clipPath={`url(#${u}half)`} className="text-lavender" opacity="0.12">
          <rect x="0" y="0" width={W} height={H} fill="url(#nk-asanoha)" />
        </g>
        <path d={wedge(0, 100, R)} fill={`url(#${u}glow)`} />

        {/* Ticks */}
        {Array.from({ length: 21 }, (_, i) => {
          const v = i * 5;
          const a = point(v, R - 2);
          const b = point(v, i % 2 === 0 ? R - 16 : R - 9);
          return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#F7F1FA" strokeOpacity={i % 2 === 0 ? 0.45 : 0.2} strokeWidth="1.5" />;
        })}

        {/* Scoring bands */}
        {target != null && (
          <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: revealDelay, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}>
            {[...BANDS].reverse().map((b, i) => (
              <path key={b.points} d={wedge(target - b.half, target + b.half, R - 4)} fill={BAND_FILL[2 - i]} opacity={0.88} stroke="#100B20" strokeWidth="1" />
            ))}
            {[
              { v: target, label: "4" },
              { v: target - 5, label: "3" },
              { v: target + 5, label: "3" },
              { v: target - 10, label: "2" },
              { v: target + 10, label: "2" },
            ]
              .filter((m) => m.v >= 1 && m.v <= 99)
              .map((m, i) => {
                const p = point(m.v, R - 24);
                return (
                  <text key={i} x={p.x} y={p.y} textAnchor="middle" dominantBaseline="middle" fontSize="13" fontWeight="800" fill="#100B20">
                    {m.label}
                  </text>
                );
              })}
          </motion.g>
        )}

        {/* Needle */}
        <motion.line x1={CX} y1={CY} x2={tipX} y2={tipY} stroke="#E7C58A" strokeWidth="4" strokeLinecap="round" />
        <motion.line x1={CX} y1={CY} x2={tipX} y2={tipY} stroke="#FFF4D8" strokeWidth="1.5" strokeLinecap="round" />
        <motion.circle cx={knobX} cy={knobY} r="9" fill="#100B20" stroke="#E7C58A" strokeWidth="3" />
        <motion.circle cx={knobX} cy={knobY} r="3.5" fill="#E9B1D2" />
        <circle cx={CX} cy={CY} r="16" fill="#1B1230" stroke="#E7C58A" strokeWidth="2.5" />
        <circle cx={CX} cy={CY} r="6" fill="#E7C58A" />

        {/* Moon and sun marks */}
        <g transform={`translate(${CX - R + 6} ${CY + 12})`}>
          <circle r="9" fill="#C6A7F2" />
          <circle r="8" cx="4" cy="-3" fill="#100B20" />
        </g>
        <g transform={`translate(${CX + R - 6} ${CY + 12})`}>
          <circle r="7" fill="#E7C58A" />
          {Array.from({ length: 8 }, (_, i) => {
            const a = (i / 8) * Math.PI * 2;
            return <line key={i} x1={Math.cos(a) * 10} y1={Math.sin(a) * 10} x2={Math.cos(a) * 13} y2={Math.sin(a) * 13} stroke="#E7C58A" strokeWidth="2" strokeLinecap="round" />;
          })}
        </g>
      </svg>
      <div className="mt-2 flex items-start justify-between gap-6 text-center">
        <p className="max-w-[45%] font-display text-lg leading-tight text-lavender sm:text-2xl">{left}</p>
        <p className="max-w-[45%] font-display text-lg leading-tight text-gold sm:text-2xl">{right}</p>
      </div>
    </div>
  );
}
