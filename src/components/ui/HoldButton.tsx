"use client";

import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { useCallback, useEffect, useRef } from "react";
import { ignoreRelease } from "@/lib/ghostClick";
import { playSound } from "@/lib/sound";
import { useCopy } from "@/lib/i18n";
import { haptic } from "@/lib/settings";
import { COMMON } from "@/lib/strings";

/**
 * Press and hold to confirm. Used before any screen that shows secret
 * information, so a stray tap while passing the phone never reveals it.
 */
export function HoldButton({
  onComplete,
  label,
  duration = 900,
  variant = "primary",
  className = "",
}: {
  onComplete: () => void;
  label?: string;
  duration?: number;
  variant?: "primary" | "red" | "blue" | "danger";
  className?: string;
}) {
  const t = useCopy(COMMON);
  const text = label ?? t.holdToReveal;
  const progress = useMotionValue(0);
  const clipPath = useTransform(progress, (p) => `inset(0 ${(1 - p) * 100}% 0 0)`);
  const raf = useRef<number | null>(null);
  const start = useRef<number>(0);
  const done = useRef(false);
  const ticks = useRef(0);
  const pointer = useRef(false);

  const stop = useCallback(() => {
    if (raf.current != null) cancelAnimationFrame(raf.current);
    raf.current = null;
    if (!done.current) animate(progress, 0, { duration: 0.35, ease: [0.22, 1, 0.36, 1] });
  }, [progress]);

  const begin = useCallback(() => {
    if (raf.current != null) return;
    done.current = false;
    ticks.current = 0;
    start.current = performance.now() - progress.get() * duration;
    playSound("tap");
    const loop = (now: number) => {
      const p = Math.min(1, (now - start.current) / duration);
      progress.set(p);
      const step = Math.floor(p * 4);
      if (step > ticks.current) {
        ticks.current = step;
        haptic(5);
      }
      if (p >= 1) {
        raf.current = null;
        done.current = true;
        haptic([10, 30, 18]);
        if (pointer.current) ignoreRelease();
        onComplete();
        progress.set(0);
        return;
      }
      raf.current = requestAnimationFrame(loop);
    };
    raf.current = requestAnimationFrame(loop);
  }, [duration, onComplete, progress]);

  useEffect(() => () => stop(), [stop]);

  return (
    <button
      type="button"
      className={`plate plate--${variant} plate--lg relative w-full max-w-sm select-none ${className}`}
      onPointerDown={(e) => {
        (e.currentTarget as HTMLButtonElement).setPointerCapture?.(e.pointerId);
        pointer.current = true;
        begin();
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onLostPointerCapture={stop}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if ((e.key === " " || e.key === "Enter") && !e.repeat) {
          e.preventDefault();
          pointer.current = false;
          begin();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === " " || e.key === "Enter") stop();
      }}
      aria-label={`${text}. ${t.pressAndHold}.`}
      style={{ WebkitTouchCallout: "none", touchAction: "none" }}
    >
      <motion.span
        aria-hidden
        className="hold-fill absolute inset-0 -z-10"
        style={{ clipPath }}
      />
      <span>{text}</span>
    </button>
  );
}
