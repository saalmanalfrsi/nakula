"use client";

import { useSyncExternalStore } from "react";
import type { GameId } from "./games/registry";
import { readJSON, writeJSON } from "./storage";

/**
 * Guided tutorial state. A tour belongs to one game and walks through that
 * game's screens: each screen shows its own steps once, then waits for the
 * next screen. Finished or skipped tours are remembered per game.
 */

export interface TourState {
  game: GameId | null;
  seen: string[];
}

const IDLE: TourState = { game: null, seen: [] };

let state: TourState = IDLE;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

export function subscribeTour(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getTour(): TourState {
  return state;
}

export function useTour(): TourState {
  return useSyncExternalStore(subscribeTour, getTour, () => IDLE);
}

export function startTour(game: GameId): void {
  state = { game, seen: [] };
  writeJSON(`tour:${game}`, "started");
  emit();
}

/** Ends the tour for a game; it will not be offered again on this device. */
export function endTour(game: GameId): void {
  writeJSON(`tour:${game}`, "done");
  if (state.game === game) {
    state = IDLE;
    emit();
  }
}

export function markStage(game: GameId, stage: string, final: boolean): void {
  if (state.game !== game || state.seen.includes(stage)) return;
  if (final) {
    endTour(game);
    return;
  }
  state = { ...state, seen: [...state.seen, stage] };
  emit();
}

/** True when this device has never started or dismissed the tour for a game. */
export function tourIsNew(game: GameId): boolean {
  return readJSON<string | null>(`tour:${game}`, null) == null;
}

export function dismissTour(game: GameId): void {
  writeJSON(`tour:${game}`, "done");
}
