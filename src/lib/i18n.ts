"use client";

import { useSyncExternalStore } from "react";
import type { Copy, Lang } from "./copy";
import { readJSON, writeJSON } from "./storage";

export { defineCopy, LANGS, type Copy, type Lang } from "./copy";

/**
 * Two languages: English and Indonesian. The choice is stored on this device;
 * first visits follow the browser language. The server always renders English
 * and the boot script in `boot.ts` hides an Indonesian page until the client
 * has switched, so readers never see a flash of English.
 */

let current: Lang = "en";
let loaded = false;
const listeners = new Set<() => void>();

export function detectLang(): Lang {
  const stored = readJSON<string | null>("lang", null);
  if (stored === "en" || stored === "id") return stored;
  const prefs = typeof navigator === "undefined" ? [] : navigator.languages?.length ? navigator.languages : [navigator.language];
  return prefs.some((l) => /^(id|in)\b/i.test(l ?? "")) ? "id" : "en";
}

function ensureLoaded() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  current = detectLang();
}

export function getLang(): Lang {
  ensureLoaded();
  return current;
}

export function subscribeLang(listener: () => void): () => void {
  ensureLoaded();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setLang(lang: Lang): void {
  ensureLoaded();
  if (lang === current) return;
  current = lang;
  writeJSON("lang", lang);
  applyLangToDocument(lang);
  listeners.forEach((l) => l());
}

export function applyLangToDocument(lang: Lang): void {
  if (typeof document === "undefined") return;
  document.documentElement.lang = lang;
  document.documentElement.dataset.lang = lang;
}

const serverSnapshot = (): Lang => "en";

export function useLang(): Lang {
  return useSyncExternalStore(subscribeLang, getLang, serverSnapshot);
}

export function useCopy<T>(copy: Copy<T>): T {
  return copy[useLang()];
}
