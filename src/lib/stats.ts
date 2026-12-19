"use client";

import { useSyncExternalStore } from "react";
import type { Lang } from "./copy";
import type { GameId } from "./games/registry";
import { outcomeText, winnerText, type Outcome, type WinnerKey } from "./records";
import { readJSON, writeJSON } from "./storage";

/** One finished game, stored locally on this device. */
export interface GameRecord {
  id: string;
  game: GameId;
  at: number;
  durationSec: number;
  /** Human readable winner, for example "Red Team" or "Civilians". */
  winnerLabel: string;
  winnerTeam?: "red" | "blue" | null;
  players: string[];
  winners: string[];
  summary: string;
  /** Language neutral winner and outcome; newer records carry these. */
  winnerKey?: WinnerKey;
  outcome?: Outcome;
  assassin?: boolean;
  cardsRevealed?: number;
}

/** Winner and summary in the reader's language, falling back to the stored text. */
export function describeRecord(record: GameRecord, lang: Lang): { winner: string; summary: string } {
  return {
    winner: record.winnerKey ? winnerText(record.winnerKey, lang) : record.winnerLabel,
    summary: record.outcome ? outcomeText(record.outcome, lang) : record.summary,
  };
}

const KEY = "history";
const LIMIT = 300;
const EMPTY: GameRecord[] = [];

let history: GameRecord[] = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function ensureLoaded() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  const stored = readJSON<GameRecord[]>(KEY, []);
  history = Array.isArray(stored) ? stored : [];
}

function emit() {
  listeners.forEach((l) => l());
}

export function getHistory(): GameRecord[] {
  ensureLoaded();
  return history;
}

export function subscribeHistory(listener: () => void): () => void {
  ensureLoaded();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function recordGame(record: GameRecord): void {
  ensureLoaded();
  if (history.some((r) => r.id === record.id)) return; // never double count
  history = [record, ...history].slice(0, LIMIT);
  writeJSON(KEY, history);
  emit();
}

export function clearHistory(): void {
  ensureLoaded();
  history = [];
  writeJSON(KEY, history);
  emit();
}

const serverSnapshot = () => EMPTY;

export function useHistory(): GameRecord[] {
  return useSyncExternalStore(subscribeHistory, getHistory, serverSnapshot);
}

export interface Totals {
  games: number;
  byGame: Record<GameId, number>;
  redWins: number;
  blueWins: number;
  assassinHits: number;
  cardsRevealed: number;
  minutes: number;
  favorite: GameId | null;
}

export function computeTotals(records: GameRecord[]): Totals {
  const byGame: Record<GameId, number> = { codebreakers: 0, cipher: 0, impostor: 0, resonance: 0, kitsune: 0 };
  let redWins = 0;
  let blueWins = 0;
  let assassinHits = 0;
  let cardsRevealed = 0;
  let seconds = 0;
  for (const r of records) {
    if (r.game in byGame) byGame[r.game]++;
    if (r.winnerTeam === "red") redWins++;
    if (r.winnerTeam === "blue") blueWins++;
    if (r.assassin) assassinHits++;
    cardsRevealed += r.cardsRevealed ?? 0;
    seconds += r.durationSec;
  }
  let favorite: GameId | null = null;
  let best = 0;
  (Object.keys(byGame) as GameId[]).forEach((g) => {
    if (byGame[g] > best) {
      best = byGame[g];
      favorite = g;
    }
  });
  return {
    games: records.length,
    byGame,
    redWins,
    blueWins,
    assassinHits,
    cardsRevealed,
    minutes: Math.round(seconds / 60),
    favorite,
  };
}

export interface LeaderEntry {
  name: string;
  games: number;
  wins: number;
  rate: number;
  favorite: GameId | null;
  lastPlayed: number;
}

export function computeLeaderboard(records: GameRecord[]): LeaderEntry[] {
  const map = new Map<string, { name: string; games: number; wins: number; per: Partial<Record<GameId, number>>; last: number }>();
  for (const r of records) {
    const winners = new Set(r.winners.map((w) => w.trim().toLowerCase()));
    for (const raw of r.players) {
      const name = raw.trim();
      if (!name) continue;
      const key = name.toLowerCase();
      const entry = map.get(key) ?? { name, games: 0, wins: 0, per: {}, last: 0 };
      entry.games++;
      if (winners.has(key)) entry.wins++;
      entry.per[r.game] = (entry.per[r.game] ?? 0) + 1;
      entry.last = Math.max(entry.last, r.at);
      map.set(key, entry);
    }
  }
  return [...map.values()]
    .map((e) => {
      let favorite: GameId | null = null;
      let best = 0;
      (Object.keys(e.per) as GameId[]).forEach((g) => {
        if ((e.per[g] ?? 0) > best) {
          best = e.per[g] ?? 0;
          favorite = g;
        }
      });
      return { name: e.name, games: e.games, wins: e.wins, rate: e.games ? e.wins / e.games : 0, favorite, lastPlayed: e.last };
    })
    .sort((a, b) => b.wins - a.wins || b.rate - a.rate || b.games - a.games || a.name.localeCompare(b.name));
}
