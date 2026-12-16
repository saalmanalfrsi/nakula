"use client";

import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { useEffect, useRef } from "react";
import { FAN } from "@/components/art/fan";
import { defineCopy, useCopy } from "@/lib/i18n";
import { BANDS } from "@/lib/games/resonance/engine";
import { haptic } from "@/lib/settings";
import { playSound } from "@/lib/sound";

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

const W = 400;
const H = 228;
const CX = 200;
const CY = 208;
const R = 182;

const angleOf = (v: number) => Math.PI - (v / 100) * Math.PI;
// Two decimals: server and browser can disagree on the last digits of a cosine.
const round = (n: number) => Math.round(n * 100) / 100;
const point = (v: number, r = R) => {
  const a = angleOf(v);
  return { x: round(CX + r * Math.cos(a)), y: round(CY - r * Math.sin(a)) };
};

const HUB = 44;

/** A slice of the fan between two values, from the hub out to radius r. */
function wedge(from: number, to: number, r = R, r0 = HUB): string {
  const [lo, hi] = [Math.max(0, from), Math.min(100, to)];
  const p = [point(lo, r0), point(lo, r), point(hi, r), point(hi, r0)];
  return `M${p[0].x} ${p[0].y}L${p[1].x} ${p[1].y}A${r} ${r} 0 0 1 ${p[2].x} ${p[2].y}L${p[3].x} ${p[3].y}A${r0} ${r0} 0 0 0 ${p[0].x} ${p[0].y}Z`;
}

/** One pleat: two folds that meet at a raised tip. */
const PLEATS = FAN.map((fill, i) => {
  const step = 100 / FAN.length;
  const [lo, mid, hi] = [i * step, (i + 0.5) * step, (i + 1) * step];
  const [a, b, c, d, e, f] = [point(lo, HUB), point(lo, R - 6), point(mid, R + 4), point(hi, R - 6), point(hi, HUB), point(mid, HUB)];
  return {
    fill,
    all: `M${a.x} ${a.y}L${b.x} ${b.y}L${c.x} ${c.y}L${d.x} ${d.y}L${e.x} ${e.y}Z`,
    shade: `M${f.x} ${f.y}L${c.x} ${c.y}L${d.x} ${d.y}L${e.x} ${e.y}Z`,
  };
});

/** A tapered stick from the hub to the rim. */
function needle(v: number): string {
  const a = angleOf(v);
  const side = (r: number, w: number) => `${round(CX + r * Math.cos(a) - w * Math.sin(a))} ${round(CY - r * Math.sin(a) - w * Math.cos(a))}`;
  return `M${side(0, 5)}L${side(R - 8, 2)}L${side(R - 8, -2)}L${side(0, -5)}Z`;
}

const BAND_FILL: Record<number, string> = { 4: "#fffaf0", 3: "#ffd27d", 2: "#f0825c" };

/**
 * A folding fan read from 0 (left idea) to 100 (right idea). When `target` is
 * given the scoring bands are drawn; only private or reveal screens pass it.
 */
export function Dial({
  value,
  onChange,
  onRelease,
  scrollable = false,
  target,
  interactive = false,
  revealDelay = 0,
  left,
  right,
  className = "",
  bare = false,
}: {
  value: number;
  onChange?: (v: number) => void;
  /** Called when a drag ends, or on Enter. */
  onRelease?: () => void;
  /** Let vertical swipes that start on the dial scroll the page. */
  scrollable?: boolean;
  target?: number;
  interactive?: boolean;
  revealDelay?: number;
  left: string;
  right: string;
  className?: string;
  /** Show only the target, without a needle over its numbers. */
  bare?: boolean;
}) {
  const t = useCopy(COPY);
  const svgRef = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);
  const lastTick = useRef(Math.round(value / 5));
  const mv = useMotionValue(value);
  const stick = useTransform(mv, needle);
  const knobX = useTransform(mv, (v) => point(v, R - 12).x);
  const knobY = useTransform(mv, (v) => point(v, R - 12).y);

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
    <div className={`relative mx-auto w-full max-w-xl select-none ${className}`}>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className={`w-full ${scrollable ? "touch-pan-y" : "touch-none"} overflow-visible rounded-3xl focus-visible:outline-offset-4 ${interactive ? "cursor-grab active:cursor-grabbing" : ""}`}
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
                else if (e.key === "Enter" && onRelease) return onRelease();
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
                onRelease?.();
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
        {PLEATS.map((p) => (
          <g key={p.fill}>
            <path d={p.all} fill={p.fill} stroke="#1b1236" strokeWidth="2" strokeLinejoin="round" />
            <path d={p.shade} fill="#1b1236" opacity="0.16" />
          </g>
        ))}

        {/* The scoring slices light up on a dimmed fan. */}
        {target != null && (
          <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: revealDelay, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}>
            <path d={wedge(0, 100, R + 6, HUB - 2)} fill="#150d2a" opacity="0.72" />
            {[...BANDS].reverse().map((b) => (
              <path key={b.points} d={wedge(target - b.half, target + b.half, R)} fill={BAND_FILL[b.points]} stroke="#1b1236" strokeWidth="2" strokeLinejoin="round" />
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
                const p = point(m.v, R - 40);
                return (
                  <text key={i} x={p.x} y={p.y} textAnchor="middle" dominantBaseline="central" fontSize="15" className="font-display" fill="#1b1236">
                    {m.label}
                  </text>
                );
              })}
          </motion.g>
        )}

        <path d={`M${CX - HUB} ${CY}A${HUB} ${HUB} 0 0 1 ${CX + HUB} ${CY}Z`} fill="#1b1236" />
        {!bare && (
          <>
            <motion.path d={stick} fill="#fff3dc" stroke="#1b1236" strokeWidth="1.5" strokeLinejoin="round" />
            <motion.circle cx={knobX} cy={knobY} r="12" fill="#fff3dc" stroke="#1b1236" strokeWidth="2" />
            <motion.circle cx={knobX} cy={knobY} r="4.5" fill="#e0525a" />
          </>
        )}
        <circle cx={CX} cy={CY} r="17" fill="#fff3dc" />
        <circle cx={CX} cy={CY} r="7" fill="#1b1236" />
      </svg>
      <div className="mt-2 flex items-start justify-between gap-6 text-center">
        <p className="max-w-[45%] font-display text-lg leading-tight text-lavender sm:text-2xl">{left}</p>
        <p className="max-w-[45%] font-display text-lg leading-tight text-gold sm:text-2xl">{right}</p>
      </div>
    </div>
  );
}
