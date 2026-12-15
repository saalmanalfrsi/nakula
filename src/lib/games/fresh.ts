/**
 * Fresh picks: every match draws content the table has not seen lately.
 * Recently used items are remembered per bucket on this device and skipped
 * until the pool runs low, so words, pairs and spectra keep rotating.
 */

import { sample, type Rng } from "@/lib/random";
import { readJSON, writeJSON } from "@/lib/storage";

export interface FreshResult<T> {
  picked: T[];
  recent: string[];
}

/** Pure core: choose `count` items avoiding `recent`, and return the updated memory. */
export function freshPick<T>(pool: readonly T[], recent: readonly string[], count: number, rng: Rng, keyOf: (item: T) => string): FreshResult<T> {
  const n = Math.min(count, pool.length);
  const used = new Set(recent);
  let available = pool.filter((item) => !used.has(keyOf(item)));
  let memory = recent.slice();
  if (available.length < n) {
    // The pool is nearly spent. Start a new cycle, but still avoid the very last picks.
    const last = new Set(recent.slice(-n));
    available = pool.filter((item) => !last.has(keyOf(item)));
    if (available.length < n) available = pool.slice();
    memory = [];
  }
  const picked = sample(available, n, rng);
  // Keep enough items out of memory that the next draw always has room.
  const cap = Math.max(0, pool.length - n);
  const next = [...memory, ...picked.map(keyOf)].slice(-cap || pool.length);
  return { picked, recent: cap === 0 ? [] : next };
}

/** Stored variant used by the game screens. Call it from event handlers only. */
export function pickFresh<T>(bucket: string, pool: readonly T[], count: number, rng: Rng, keyOf: (item: T) => string = String): T[] {
  const key = `fresh:${bucket}`;
  const stored = readJSON<unknown>(key, []);
  const recent = Array.isArray(stored) ? stored.filter((x): x is string => typeof x === "string") : [];
  const { picked, recent: next } = freshPick(pool, recent, count, rng, keyOf);
  writeJSON(key, next);
  return picked;
}
