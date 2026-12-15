"use client";

import { useSyncExternalStore } from "react";
import { TIME } from "./strings";

/**
 * Current time rounded to the minute, safe for rendering: the server and the
 * hydration pass see 0, then the client ticks once a minute.
 */
let now = 0;
const listeners = new Set<() => void>();
let timer: number | null = null;

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (timer == null) {
    timer = window.setInterval(() => {
      now = Math.floor(Date.now() / 60000) * 60000;
      listeners.forEach((l) => l());
    }, 30000);
  }
  return () => {
    listeners.delete(listener);
    if (!listeners.size && timer != null) {
      window.clearInterval(timer);
      timer = null;
    }
  };
}

function getSnapshot() {
  const fresh = Math.floor(Date.now() / 60000) * 60000;
  if (fresh !== now) now = fresh;
  return now;
}

export function useNow(): number {
  return useSyncExternalStore(subscribe, getSnapshot, () => 0);
}

type TimeCopy = (typeof TIME)['en'];

export function timeAgo(at: number, current: number, t: TimeCopy = TIME.en): string {
  if (!current) return "";
  const min = Math.max(0, Math.round((current - at) / 60000));
  if (min < 1) return t.justNow;
  if (min < 60) return t.minutesAgo(min);
  const h = Math.round(min / 60);
  if (h < 24) return t.hoursAgo(h);
  const d = Math.round(h / 24);
  if (d < 7) return d === 1 ? t.yesterday : t.daysAgo(d);
  return new Date(at).toLocaleDateString(t.locale, { month: "short", day: "numeric" });
}

export type GreetingKey = keyof TimeCopy["greeting"];

export function greetingFor(hour: number): GreetingKey {
  if (hour < 4) return "night";
  if (hour < 11) return "morning";
  if (hour < 15) return "midday";
  if (hour < 18) return "afternoon";
  return "evening";
}
