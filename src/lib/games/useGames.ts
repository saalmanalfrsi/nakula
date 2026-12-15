"use client";

import { useLang } from "@/lib/i18n";
import { categoriesIn, gamesIn, getGame, type GameId, type GameMeta } from "./registry";

/** Every game with its copy in the current language. */
export function useGames(): GameMeta[] {
  return gamesIn(useLang());
}

export function useGame(id: GameId): GameMeta {
  return getGame(id, useLang());
}

export function useCategories() {
  return categoriesIn(useLang());
}
