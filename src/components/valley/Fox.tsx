"use client";

import { useAnimationFrame, useInView, type MotionValue } from "motion/react";
import { useRef } from "react";
import { useUid } from "@/components/art/useUid";
import { useCalmMotion } from "@/lib/useCalmMotion";

const HIPS = [
  { x: 92, y: 92, far: true, phase: Math.PI },
  { x: 138, y: 92, far: true, phase: 0 },
  { x: 76, y: 92, far: false, phase: 0 },
  { x: 148, y: 92, far: false, phase: Math.PI },
] as const;

/**
 * The NAKULA fox: a white kitsune carrying a lantern. It walks exactly as far
 * as `travel` moves (in pixels), turns around when the road runs backwards and
 * stands still, breathing, when nothing moves.
 */
export function Fox({ travel, className = "" }: { travel?: MotionValue<number>; className?: string }) {
  const u = useUid("fx");
  const calm = useCalmMotion();
  const root = useRef<SVGSVGElement>(null);
  const visible = useInView(root);
  const turn = useRef<SVGGElement>(null);
  const body = useRef<SVGGElement>(null);
  const tail = useRef<SVGGElement>(null);
  const tailTip = useRef<SVGGElement>(null);
  const head = useRef<SVGGElement>(null);
  const lantern = useRef<SVGGElement>(null);
  const upper = useRef<(SVGGElement | null)[]>([]);
  const lower = useRef<(SVGGElement | null)[]>([]);
  const s = useRef({ x: null as number | null, phase: 0, stride: 0, facing: 1, face: 1, swing: 0, swingV: 0 });

  useAnimationFrame((now, delta) => {
    if (!visible || calm) return;
    const m = s.current;
    const dt = Math.min(0.05, delta / 1000);
    const at = travel?.get() ?? 0;
    const moved = m.x === null ? 0 : at - m.x;
    m.x = at;
    const speed = dt > 0 ? moved / dt : 0;
    if (Math.abs(speed) > 30) m.facing = speed > 0 ? 1 : -1;
    m.face += (m.facing - m.face) * Math.min(1, dt * 11);
    m.phase += Math.max(-0.55, Math.min(0.55, Math.abs(moved) * 0.034));
    m.stride += (Math.min(1, Math.abs(speed) / 420) - m.stride) * Math.min(1, dt * 8);
    // The lantern is a pendulum that lags behind the walk.
    const pull = -m.stride * 16 * (1 + 0.4 * Math.sin(m.phase * 2));
    m.swingV += ((pull - m.swing) * 46 - m.swingV * 4.2) * dt;
    m.swing += m.swingV * dt;

    const t = now / 1000;
    const bob = Math.abs(Math.sin(m.phase)) * -5 * m.stride + Math.sin(t * 1.9) * 0.9;
    turn.current?.setAttribute("transform", `translate(125 0) scale(${m.face.toFixed(3)} 1) translate(-125 0)`);
    body.current?.setAttribute("transform", `translate(0 ${bob.toFixed(2)})`);
    tail.current?.setAttribute("transform", `rotate(${(Math.sin(t * 1.35) * 5 + Math.sin(m.phase) * 7 * m.stride + m.stride * 13).toFixed(2)} 70 76)`);
    tailTip.current?.setAttribute("transform", `rotate(${(Math.sin(t * 1.35 - 0.9) * 8 + Math.sin(m.phase - 0.8) * 8 * m.stride).toFixed(2)} 36 52)`);
    head.current?.setAttribute("transform", `rotate(${(Math.sin(t * 0.8) * 1.6 + Math.sin(m.phase * 2) * 2 * m.stride).toFixed(2)} 150 64)`);
    lantern.current?.setAttribute("transform", `rotate(${(m.swing + Math.sin(t * 1.6) * 2.4).toFixed(2)} 213 62)`);
    HIPS.forEach((hip, i) => {
      const a = Math.sin(m.phase + hip.phase) * 30 * m.stride;
      const bend = Math.max(0, Math.cos(m.phase + hip.phase)) * 46 * m.stride;
      upper.current[i]?.setAttribute("transform", `rotate(${(-a).toFixed(2)} ${hip.x} ${hip.y})`);
      lower.current[i]?.setAttribute("transform", `rotate(${bend.toFixed(2)} ${hip.x} ${hip.y + 20})`);
    });
  });

  const leg = (i: number) => {
    const { x, y, far } = HIPS[i];
    const coat = far ? "#cbb4cf" : "#fbf4f1";
    return (
      <g
        key={i}
        ref={(el) => {
          upper.current[i] = el;
        }}
      >
        <path d={`M${x - 9} ${y - 10}C${x - 10} ${y + 6} ${x - 6} ${y + 14} ${x - 5} ${y + 22}H${x + 5}C${x + 8} ${y + 12} ${x + 11} ${y + 4} ${x + 10} ${y - 10}Z`} fill={coat} />
        <g
          ref={(el) => {
            lower.current[i] = el;
          }}
        >
          <path d={`M${x - 5} ${y + 18}L${x - 4} ${y + 40}H${x + 4}L${x + 5} ${y + 18}Z`} fill={coat} />
          <path d={`M${x - 4.6} ${y + 31}L${x - 5} ${y + 42}Q${x - 5} ${y + 45} ${x - 1} ${y + 45}H${x + 6}Q${x + 9} ${y + 45} ${x + 7} ${y + 41}L${x + 4.4} ${y + 37}V${y + 31}Z`} fill={far ? "#7d2740" : "#c4374a"} />
        </g>
      </g>
    );
  };

  return (
    <svg ref={root} viewBox="0 0 250 146" className={`overflow-visible ${className}`} aria-hidden>
      <defs>
        <radialGradient id={`${u}g`}>
          <stop offset="0" stopColor="#ffd58e" stopOpacity="0.95" />
          <stop offset="0.35" stopColor="#ffab5c" stopOpacity="0.35" />
          <stop offset="1" stopColor="#ffab5c" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${u}c`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fffaf6" />
          <stop offset="1" stopColor="#e6cfdc" />
        </linearGradient>
      </defs>
      <ellipse cx="118" cy="138" rx="84" ry="6" fill="#06030e" opacity="0.45" />
      <g ref={turn}>
        <g ref={body}>
          {leg(0)}
          {leg(1)}
          <g ref={tail}>
            <path d="M78 66C58 70 40 64 30 48C26 66 40 88 64 90C76 90 84 80 78 66Z" fill="#e3c9d6" />
            <path d="M80 62C62 64 42 58 32 40C24 58 34 84 62 86C76 86 86 74 80 62Z" fill={`url(#${u}c)`} />
            <g ref={tailTip}>
              <path d="M32 40C18 34 10 20 10 4C24 10 42 20 48 38C50 48 44 58 34 58C28 54 28 46 32 40Z" fill={`url(#${u}c)`} />
              <path d="M10 4C9 16 13 27 22 34C27 29 31 24 31 16C24 11 17 7 10 4Z" fill="#c4374a" />
            </g>
          </g>
          <path d="M62 80C60 60 82 54 106 56C130 56 152 52 162 66C166 80 158 98 142 102C118 106 86 106 74 102C64 98 62 90 62 80Z" fill={`url(#${u}c)`} />
          {leg(2)}
          {leg(3)}
          <g ref={head}>
            <path d="M150 40L145 7L166 26Z" fill="#e3c9d6" />
            <path d="M151 33L149 14L161 26Z" fill="#8f2c44" />
            <path d="M144 62C138 44 146 27 164 24C178 23 187 31 193 42C201 48 211 52 216 57C215 64 203 69 192 69C182 79 152 80 144 62Z" fill={`url(#${u}c)`} />
            <path d="M165 29L174 2L185 34Z" fill="#fffaf6" />
            <path d="M170 27L174.500 11L181 31Z" fill="#c4374a" />
            <path d="M177 47Q184 40 192 47" stroke="#2a1438" strokeWidth="2.6" fill="none" strokeLinecap="round" />
            <path d="M173 44Q183 34 194 43" stroke="#c4374a" strokeWidth="2.2" fill="none" strokeLinecap="round" />
            <path d="M178 57L188 59M177 62L187 62" stroke="#c4374a" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M211 53Q219 54 217 59Q213 61 209 58Z" fill="#2a1438" />
            <path d="M213 62Q206 68 197 66" stroke="#2a1438" strokeWidth="1.8" fill="none" strokeLinecap="round" />
            <g ref={lantern}>
              <path d="M213 62V72" stroke="#2a1438" strokeWidth="1.6" />
              <circle cx="213" cy="88" r="46" fill={`url(#${u}g)`} className="anim-flicker" />
              <rect x="206" y="71" width="14" height="4" rx="1" fill="#2a1438" />
              <path d="M207 75H219C225 79 226 84 226 88C226 93 224 98 219 101H207C202 98 200 93 200 88C200 84 201 79 207 75Z" fill="#ffd69a" />
              <path d="M202 82H224M200 88H226M202 94H224" stroke="#d98c4d" strokeWidth="1" />
              <rect x="206" y="101" width="14" height="4" rx="1" fill="#2a1438" />
            </g>
          </g>
          {/* Bib, like the ones tied on shrine foxes */}
          <path d="M141 56C140 70 150 82 168 80C170 86 166 98 158 104C146 100 134 84 135 66Z" fill="#c4374a" />
          <path d="M141 56C141 70 151 81 168 79" stroke="#e7c58a" strokeWidth="2.4" fill="none" />
          <circle cx="158" cy="83" r="4.600" fill="#e7c58a" />
          <path d="M154.500 84H161.500" stroke="#8a6a35" strokeWidth="1" />
        </g>
      </g>
    </svg>
  );
}
