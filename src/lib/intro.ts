"use client";

import { useSyncExternalStore } from "react";

/** Tracks whether the opening veil has finished, once per browser session. */

const KEY = "nakula:intro";
let state: "pending" | "done" | null = null;
const listeners = new Set<() => void>();

function init() {
  if (state || typeof window === "undefined") return;
  try {
    state = window.sessionStorage.getItem(KEY) ? "done" : "pending";
  } catch {
    state = "done";
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function finishIntro() {
  state = "done";
  try {
    window.sessionStorage.setItem(KEY, "1");
  } catch {
    // ignore
  }
  listeners.forEach((l) => l());
}

export function useIntroDone(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => {
      init();
      return state === "done";
    },
    () => false,
  );
}
