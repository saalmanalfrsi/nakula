"use client";

import { useSyncExternalStore } from "react";
import { readJSON, writeJSON } from "./storage";

export type MotionPreference = "system" | "reduced" | "full";

export interface Settings {
  sound: boolean;
  volume: number; // 0 to 1
  ambient: boolean;
  haptics: boolean;
  motion: MotionPreference;
}

export const DEFAULT_SETTINGS: Settings = {
  sound: true,
  volume: 0.6,
  ambient: false,
  haptics: true,
  motion: "system",
};

let current: Settings = DEFAULT_SETTINGS;
let loaded = false;
const listeners = new Set<() => void>();

function ensureLoaded() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  const stored = readJSON<Partial<Settings>>("settings", {});
  current = { ...DEFAULT_SETTINGS, ...stored };
}

export function getSettings(): Settings {
  ensureLoaded();
  return current;
}

export function subscribeSettings(listener: () => void): () => void {
  ensureLoaded();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function updateSettings(patch: Partial<Settings>): void {
  ensureLoaded();
  current = { ...current, ...patch };
  writeJSON("settings", current);
  listeners.forEach((l) => l());
}

const serverSnapshot = () => DEFAULT_SETTINGS;

export function useSettings(): Settings {
  return useSyncExternalStore(subscribeSettings, getSettings, serverSnapshot);
}

/** Short vibration on supporting phones, respecting the user's preference. */
export function haptic(pattern: number | number[] = 12): void {
  if (typeof navigator === "undefined" || !("vibrate" in navigator)) return;
  if (!getSettings().haptics) return;
  try {
    navigator.vibrate(pattern);
  } catch {
    // ignore
  }
}
