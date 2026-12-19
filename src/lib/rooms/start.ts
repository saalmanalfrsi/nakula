import { getGame, type GameId } from "@/lib/games/registry";
import { validateTeams, type Team } from "@/lib/games/teams";

/** Why the game cannot start yet, or null when it can. */
export function startProblem(room: { game: GameId; members: { team: Team }[] }): { players: number } | { team: Team } | null {
  // Empty seats at a Kitsune table fill by themselves.
  if (room.game === "kitsune") return null;
  const { minPlayers } = getGame(room.game);
  if (room.members.length < minPlayers) return { players: minPlayers };
  const short = room.game === "impostor" ? null : validateTeams(room.members);
  return short ? { team: short.team } : null;
}
