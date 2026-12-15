import { shuffle, uid, type Rng } from "@/lib/random";

export type Team = "red" | "blue";

export const TEAMS: Team[] = ["red", "blue"];

export const TEAM_LABEL: Record<Team, string> = {
  red: "Red Team",
  blue: "Blue Team",
};

export const TEAM_SHORT: Record<Team, string> = {
  red: "Red",
  blue: "Blue",
};

export function otherTeam(team: Team): Team {
  return team === "red" ? "blue" : "red";
}

/** A player as configured in a lobby. `leader` marks the team's special role. */
export interface RosterPlayer {
  id: string;
  name: string;
  team: Team;
  leader: boolean;
}

export const MAX_NAME_LENGTH = 16;

export function cleanName(raw: string): string {
  return raw.replace(/\s+/g, " ").trim().slice(0, MAX_NAME_LENGTH);
}

/** Fallback name for an empty field, given the 1 based seat number. */
export type NameFallback = (seat: number) => string;

const englishFallback: NameFallback = (seat) => `Player ${seat}`;

export function displayName(name: string, index: number, fallback: NameFallback = englishFallback): string {
  return cleanName(name) || fallback(index + 1);
}

/** Final names: defaults for empty fields and numbered suffixes for duplicates. */
export function finalizeNames<T extends { name: string }>(players: T[], fallback: NameFallback = englishFallback): T[] {
  const seen = new Map<string, number>();
  return players.map((p, i) => {
    const base = displayName(p.name, i, fallback);
    const key = base.toLowerCase();
    const count = (seen.get(key) ?? 0) + 1;
    seen.set(key, count);
    return { ...p, name: count > 1 ? `${base} ${count}` : base };
  });
}

export function makePlayer(rng: Rng, team: Team, name = ""): RosterPlayer {
  return { id: uid(rng, 8), name, team, leader: false };
}

/** Shuffle players into two even teams and crown the first of each as leader. */
export function balanceTeams(players: RosterPlayer[], rng: Rng): RosterPlayer[] {
  const mixed = shuffle(players, rng);
  const startTeam: Team = rng() < 0.5 ? "red" : "blue";
  const assigned = mixed.map((p, i) => ({
    ...p,
    team: (i % 2 === 0 ? startTeam : otherTeam(startTeam)) as Team,
    leader: false,
  }));
  for (const team of TEAMS) {
    const first = assigned.find((p) => p.team === team);
    if (first) first.leader = true;
  }
  // Keep the original seating order so names do not jump around.
  return players.map((p) => assigned.find((a) => a.id === p.id)!);
}

/** Grow or shrink the roster while keeping teams as even as possible. */
export function resizeRoster(players: RosterPlayer[], count: number, rng: Rng): RosterPlayer[] {
  let next = players.slice();
  while (next.length < count) {
    const red = next.filter((p) => p.team === "red").length;
    const blue = next.length - red;
    next.push(makePlayer(rng, red <= blue ? "red" : "blue"));
  }
  while (next.length > count) {
    // Remove from the larger team, preferring the last added non leader.
    const red = next.filter((p) => p.team === "red").length;
    const blue = next.length - red;
    const team: Team = red >= blue ? "red" : "blue";
    let idx = -1;
    for (let i = next.length - 1; i >= 0; i--) {
      if (next[i].team === team && !next[i].leader) {
        idx = i;
        break;
      }
    }
    if (idx === -1) idx = next.length - 1;
    next = next.filter((_, i) => i !== idx);
  }
  return ensureLeaders(next);
}

/** Every team with players gets exactly one leader. */
export function ensureLeaders(players: RosterPlayer[]): RosterPlayer[] {
  const next = players.map((p) => ({ ...p }));
  for (const team of TEAMS) {
    const members = next.filter((p) => p.team === team);
    const leaders = members.filter((p) => p.leader);
    if (members.length && leaders.length === 0) members[0].leader = true;
    if (leaders.length > 1) leaders.slice(1).forEach((p) => (p.leader = false));
  }
  return next;
}

export function moveToTeam(players: RosterPlayer[], id: string, team: Team): RosterPlayer[] {
  return ensureLeaders(players.map((p) => (p.id === id ? { ...p, team, leader: false } : p)));
}

export function setLeader(players: RosterPlayer[], id: string): RosterPlayer[] {
  const target = players.find((p) => p.id === id);
  if (!target) return players;
  return players.map((p) => (p.team === target.team ? { ...p, leader: p.id === id } : p));
}

/** Returns the first team that is too small, or null when both teams can play. */
export function validateTeams(players: RosterPlayer[], minPerTeam = 2): { team: Team; min: number } | null {
  for (const team of TEAMS) {
    const count = players.filter((p) => p.team === team).length;
    if (count < minPerTeam) return { team, min: minPerTeam };
  }
  return null;
}
