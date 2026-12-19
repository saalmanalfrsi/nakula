import type { GameId } from "@/lib/games/registry";
import { readJSON } from "@/lib/storage";

/** Where each game keeps an unfinished match on one shared phone. */
const SESSION_KEYS: Record<GameId, string> = {
  codebreakers: "cb:session",
  cipher: "cipher:session",
  impostor: "imp:session",
  resonance: "res:session",
  // Played in rooms only, so nothing is ever left on one phone.
  kitsune: "kit:session",
};

export interface SavedMatch {
  step: { kind: "turn" | "round"; n: number } | null;
}

/** The match left in progress on this device, if any. Only public fields are read. */
export function savedMatch(game: GameId): SavedMatch | null {
  const s = readJSON<{ phase?: { kind?: string }; turn?: number; round?: number } | null>(SESSION_KEYS[game], null);
  if (!s?.phase || s.phase.kind === "over") return null;
  return { step: typeof s.turn === "number" ? { kind: "turn", n: s.turn } : typeof s.round === "number" ? { kind: "round", n: s.round } : null };
}
