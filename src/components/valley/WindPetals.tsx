"use client";

import { useInView } from "motion/react";
import { useEffect, useRef } from "react";
import { useCalmMotion } from "@/lib/useCalmMotion";
import { mulberry32 } from "@/lib/random";

interface Petal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  turn: number;
  spin: number;
  phase: number;
  depth: number;
  tone: string;
}

const TONES = ["#F6B8D4", "#F2A3C8", "#FCD3E4", "#FFE6F0"];

/**
 * Petals that fall through real wind: a slow breeze, gusts from the pointer
 * and a push from scrolling. Drawn on one canvas and paused off screen.
 */
export function WindPetals({ density = 1, className = "" }: { density?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const visible = useInView(ref);
  const calm = useCalmMotion();

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || !visible || calm) return;
    const rng = mulberry32(29);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0;
    let h = 0;
    const fit = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    fit();
    const spawn = (anywhere: boolean): Petal => {
      const depth = 0.45 + rng() * 0.9;
      return {
        x: rng() * (w + 260),
        y: anywhere ? rng() * h : -20 - rng() * 80,
        vx: 0,
        vy: 0,
        size: (5 + rng() * 6) * depth,
        turn: rng() * Math.PI * 2,
        spin: (rng() - 0.5) * 2.4,
        phase: rng() * Math.PI * 2,
        depth,
        tone: TONES[Math.floor(rng() * TONES.length)],
      };
    };
    const count = Math.round(Math.min(46, 14 + w / 46) * density);
    const petals = Array.from({ length: count }, () => spawn(true));

    const pointer = { x: -999, y: -999, vx: 0, vy: 0 };
    let scrollPush = 0;
    let lastScroll = window.scrollY;
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      if (pointer.x > -900) {
        pointer.vx = pointer.vx * 0.6 + (x - pointer.x) * 0.4;
        pointer.vy = pointer.vy * 0.6 + (y - pointer.y) * 0.4;
      }
      pointer.x = x;
      pointer.y = y;
    };
    const onScroll = () => {
      scrollPush += (window.scrollY - lastScroll) * 0.05;
      scrollPush = Math.max(-9, Math.min(9, scrollPush));
      lastScroll = window.scrollY;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", fit);

    let frame = 0;
    let last = performance.now();
    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const time = now / 1000;
      const breeze = -26 - Math.sin(time * 0.35) * 22 - Math.sin(time * 0.9 + 1) * 8;
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < petals.length; i++) {
        const p = petals[i];
        const dx = p.x - pointer.x;
        const dy = p.y - pointer.y;
        const near = Math.exp(-(dx * dx + dy * dy) / 16000);
        const targetX = breeze * p.depth + Math.sin(time * 1.3 + p.phase) * 24 + pointer.vx * near * 42;
        const targetY = (30 + Math.cos(time * 1.7 + p.phase) * 13) * p.depth + pointer.vy * near * 34 - scrollPush * 26 * p.depth;
        p.vx += (targetX - p.vx) * Math.min(1, dt * 3.2);
        p.vy += (targetY - p.vy) * Math.min(1, dt * 3.2);
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.turn += (p.spin + p.vx * 0.012) * dt;
        if (p.y > h + 30 || p.x < -50) petals[i] = { ...spawn(false), x: rng() * (w + 260) };
        if (p.y < -140) p.y = h + 20;
        // A petal seen edge on is thin, so the flutter reads as a real tumble.
        const flat = 0.35 + 0.65 * Math.abs(Math.cos(time * (0.9 + p.depth) + p.phase));
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.turn);
        ctx.scale(1, flat);
        ctx.globalAlpha = 0.55 + p.depth * 0.35;
        ctx.fillStyle = p.tone;
        ctx.beginPath();
        ctx.moveTo(-p.size, 0);
        ctx.bezierCurveTo(-p.size * 0.5, -p.size * 0.85, p.size * 0.6, -p.size * 0.75, p.size, -p.size * 0.12);
        ctx.lineTo(p.size * 0.72, 0);
        ctx.lineTo(p.size, p.size * 0.12);
        ctx.bezierCurveTo(p.size * 0.6, p.size * 0.75, -p.size * 0.5, p.size * 0.85, -p.size, 0);
        ctx.fill();
        ctx.restore();
      }
      pointer.vx *= 0.92;
      pointer.vy *= 0.92;
      scrollPush *= 0.93;
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", fit);
    };
  }, [visible, calm, density]);

  return <canvas ref={ref} aria-hidden className={`pointer-events-none absolute inset-0 h-full w-full ${className}`} />;
}
