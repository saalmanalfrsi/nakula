"use client";

import { useSyncExternalStore } from "react";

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

export function timeAgo(at: number, current: number): string {
  if (!current) return "";
  const min = Math.max(0, Math.round((current - at) / 60000));
  if (min < 1) return "Just now";
  if (min < 60) return `${min} min ago`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  if (d < 7) return d === 1 ? "Yesterday" : `${d} days ago`;
  return new Date(at).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function greetingFor(hour: number): string {
  if (hour < 5) return "Still awake";
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}
