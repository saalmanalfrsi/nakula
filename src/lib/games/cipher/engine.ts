/**
 * CIPHER game engine.
 *
 * Each team owns four secret sigil words. Every turn an Encoder receives a
 * three digit code and gives one clue per digit. Rivals may intercept, then
 * the Encoder's own team decodes. Secrets: `teams[*].words` and `code`.
 */

import { sample, uid, type Rng } from "@/lib/random";
import { otherTeam, type Team } from "@/lib/games/teams";
import { SIGIL_WORDS } from "@/lib/games/words";

export interface CipherPlayer {
  id: string;
  name: string;
  team: Team;
}

export interface CipherSettings {
  maxRounds: number;
  /** Round number from which rivals may intercept. */
  interceptFrom: number;
}

export const DEFAULT_CIPHER_SETTINGS: CipherSettings = { maxRounds: 8, interceptFrom: 2 };

export interface CipherTeam {
  words: string[];
  interceptions: number;
  misses: number;
  encoderCursor: number;
}

export interface CipherRecord {
  round: number;
  team: Team;
  encoderId: string;
  /** Three clues, empty strings when they were said out loud. */
  clues: string[];
  code: number[];
  intercept: number[] | null;
  /** Null when the team never answered. */
  decode: number[] | null;
  intercepted: boolean;
  decoded: boolean;
}

export type CipherPhase =
  | { kind: "words"; team: Team }
  | { kind: "handoff" }
  | { kind: "encode" }
  | { kind: "intercept" }
  | { kind: "decode" }
  | { kind: "reveal"; record: CipherRecord }
  | { kind: "over"; winner: Team | "draw"; reason: CipherReason };

/**
 * Why a Cipher game ended: the winner intercepted twice, the loser missed its
 * own code twice, a tie on record, or the better record after the last round
 * (final) or when both teams hit a limit together (edge).
 */
export type CipherReason = "intercepts" | "misses" | "draw" | "final" | "edge";

export interface CipherState {
  version: 1;
  id: string;
  players: CipherPlayer[];
  settings: CipherSettings;
  /** SECRET: each team's words. */
  teams: Record<Team, CipherTeam>;
  startingTeam: Team;
  currentTeam: Team;
  round: number;
  /** SECRET: the active code. */
  code: number[] | null;
  clues: string[] | null;
  interceptGuess: number[] | null;
  phase: CipherPhase;
  records: CipherRecord[];
  startedAt: number;
  endedAt: number | null;
}

export function newCode(rng: Rng): number[] {
  return sample([1, 2, 3, 4], 3, rng);
}

export function isValidCode(code: readonly number[]): boolean {
  return (
    code.length === 3 &&
    code.every((d) => Number.isInteger(d) && d >= 1 && d <= 4) &&
    new Set(code).size === 3
  );
}

export function sameCode(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every((d, i) => d === b[i]);
}

export function createCipher(input: {
  players: CipherPlayer[];
  settings?: CipherSettings;
  rng: Rng;
  now: number;
  /** Eight distinct sigil words chosen by the caller. */
  words?: string[];
}): CipherState {
  const { players, rng, now } = input;
  const settings = input.settings ?? DEFAULT_CIPHER_SETTINGS;
  const words =
    input.words && input.words.length === 8 && new Set(input.words).size === 8 ? input.words.map((w) => w.toUpperCase()) : sample(SIGIL_WORDS, 8, rng);
  const startingTeam: Team = rng() < 0.5 ? "red" : "blue";
  return {
    version: 1,
    id: uid(rng, 12),
    players,
    settings,
    teams: {
      red: { words: words.slice(0, 4), interceptions: 0, misses: 0, encoderCursor: 0 },
      blue: { words: words.slice(4, 8), interceptions: 0, misses: 0, encoderCursor: 0 },
    },
    startingTeam,
    currentTeam: startingTeam,
    round: 1,
    code: null,
    clues: null,
    interceptGuess: null,
    phase: { kind: "words", team: startingTeam },
    records: [],
    startedAt: now,
    endedAt: null,
  };
}

export function teamMembers(state: Pick<CipherState, "players">, team: Team): CipherPlayer[] {
  return state.players.filter((p) => p.team === team);
}

export function currentEncoder(
  state: Pick<CipherState, "players" | "currentTeam"> & { teams: Record<Team, Pick<CipherTeam, "encoderCursor">> },
): CipherPlayer {
  const members = teamMembers(state, state.currentTeam);
  return members[state.teams[state.currentTeam].encoderCursor % members.length];
}

export function canIntercept(state: Pick<CipherState, "round" | "settings">): boolean {
  return state.round >= state.settings.interceptFrom;
}

export function cipherOutcome(
  teams: Record<Team, Pick<CipherTeam, "interceptions" | "misses">>,
  round: number,
  maxRounds: number,
): { winner: Team | "draw"; reason: CipherReason } | null {
  const redWin = teams.red.interceptions >= 2 || teams.blue.misses >= 2;
  const blueWin = teams.blue.interceptions >= 2 || teams.red.misses >= 2;
  if (!redWin && !blueWin && round < maxRounds) return null;

  if (redWin !== blueWin) {
    const winner: Team = redWin ? "red" : "blue";
    return { winner, reason: teams[winner].interceptions >= 2 ? "intercepts" : "misses" };
  }
  const score = (t: Team) => teams[t].interceptions - teams[t].misses;
  const diff = score("red") - score("blue");
  if (diff === 0) return { winner: "draw", reason: "draw" };
  const winner: Team = diff > 0 ? "red" : "blue";
  return { winner, reason: round >= maxRounds && !redWin && !blueWin ? "final" : "edge" };
}

export function normalizeClue(raw: string): string {
  return raw.replace(/\s+/g, " ").trim().slice(0, 28);
}

export type CipherAction =
  | { type: "wordsSeen" }
  | { type: "openEncode"; rng: Rng }
  | { type: "closeEncode" }
  | { type: "submitClues"; clues: string[] }
  /** The Encoder says the three clues out loud. */
  | { type: "sayClues" }
  /** Hands the code to the next teammate, with a new code. */
  | { type: "nextEncoder"; rng: Rng }
  /** A null guess means the team passes. */
  | { type: "intercept"; guess: number[] | null }
  | { type: "decode"; guess: number[] | null }
  | { type: "continue"; now: number };

function withClues(state: CipherState, clues: string[]): CipherState {
  return { ...state, clues, interceptGuess: null, phase: canIntercept(state) ? { kind: "intercept" } : { kind: "decode" } };
}

export function cipherReducer(state: CipherState, action: CipherAction): CipherState {
  switch (action.type) {
    case "wordsSeen": {
      if (state.phase.kind !== "words") return state;
      if (state.phase.team === state.startingTeam) {
        return { ...state, phase: { kind: "words", team: otherTeam(state.startingTeam) } };
      }
      return { ...state, phase: { kind: "handoff" } };
    }
    case "openEncode": {
      if (state.phase.kind !== "handoff") return state;
      return { ...state, code: state.code ?? newCode(action.rng), phase: { kind: "encode" } };
    }
    case "closeEncode": {
      if (state.phase.kind !== "encode") return state;
      return { ...state, phase: { kind: "handoff" } };
    }
    case "submitClues": {
      if (state.phase.kind !== "encode") return state;
      const clues = action.clues.map(normalizeClue);
      if (clues.length !== 3 || clues.some((c) => !c)) return state;
      return withClues(state, clues);
    }
    case "sayClues":
      return state.phase.kind === "encode" ? withClues(state, ["", "", ""]) : state;
    case "nextEncoder": {
      if (state.phase.kind !== "encode") return state;
      const team = state.currentTeam;
      const teams = { ...state.teams, [team]: { ...state.teams[team], encoderCursor: state.teams[team].encoderCursor + 1 } } as Record<Team, CipherTeam>;
      return { ...state, teams, code: newCode(action.rng) };
    }
    case "intercept": {
      if (state.phase.kind !== "intercept" || (action.guess && !isValidCode(action.guess))) return state;
      return { ...state, interceptGuess: action.guess?.slice() ?? null, phase: { kind: "decode" } };
    }
    case "decode": {
      if (state.phase.kind !== "decode" || (action.guess && !isValidCode(action.guess)) || !state.code || !state.clues) return state;
      const team = state.currentTeam;
      const rival = otherTeam(team);
      const decoded = !!action.guess && sameCode(action.guess, state.code);
      const intercepted = !!state.interceptGuess && sameCode(state.interceptGuess, state.code);
      const record: CipherRecord = {
        round: state.round,
        team,
        encoderId: currentEncoder(state).id,
        clues: state.clues,
        code: state.code,
        intercept: state.interceptGuess,
        decode: action.guess?.slice() ?? null,
        intercepted,
        decoded,
      };
      const teams = {
        ...state.teams,
        [team]: { ...state.teams[team], misses: state.teams[team].misses + (decoded ? 0 : 1) },
        [rival]: { ...state.teams[rival], interceptions: state.teams[rival].interceptions + (intercepted ? 1 : 0) },
      } as Record<Team, CipherTeam>;
      return { ...state, teams, records: [...state.records, record], phase: { kind: "reveal", record } };
    }
    case "continue": {
      if (state.phase.kind !== "reveal") return state;
      const team = state.currentTeam;
      const teams = {
        ...state.teams,
        [team]: { ...state.teams[team], encoderCursor: state.teams[team].encoderCursor + 1 },
      } as Record<Team, CipherTeam>;
      const roundComplete = team !== state.startingTeam;
      if (roundComplete) {
        const outcome = cipherOutcome(teams, state.round, state.settings.maxRounds);
        if (outcome) {
          return { ...state, teams, code: null, phase: { kind: "over", ...outcome }, endedAt: action.now };
        }
      }
      return {
        ...state,
        teams,
        currentTeam: otherTeam(team),
        round: roundComplete ? state.round + 1 : state.round,
        code: null,
        clues: null,
        interceptGuess: null,
        phase: { kind: "handoff" },
      };
    }
    default:
      return state;
  }
}

export function sanitizeCipher(state: CipherState): CipherState {
  if (state.phase.kind === "encode") return { ...state, phase: { kind: "handoff" } };
  return state;
}

/** Public clue history per slot, built only from revealed records. */
export function slotNotes(state: Pick<CipherState, "records">, team: Team): string[][] {
  const slots: string[][] = [[], [], [], []];
  for (const r of state.records) {
    if (r.team !== team) continue;
    r.code.forEach((digit, i) => r.clues[i] && slots[digit - 1].push(r.clues[i]));
  }
  return slots;
}

/** Codes a team has used so far, oldest first. All a table has to go on when clues are spoken. */
export function pastCodes(state: Pick<CipherState, "records">, team: Team): { round: number; code: number[] }[] {
  return state.records.filter((r) => r.team === team).map(({ round, code }) => ({ round, code }));
}

/** Team record without the secret words. */
export type PublicTeam = Omit<CipherTeam, "words">;

/** Everything a public screen may know: no words, no active code, no pending interception. */
export interface PublicCipher extends Omit<CipherState, "teams" | "code" | "interceptGuess"> {
  teams: Record<Team, PublicTeam>;
}

export function publicCipher(state: CipherState): PublicCipher {
  const { teams, code, interceptGuess, ...rest } = state;
  void code;
  void interceptGuess;
  const strip = ({ interceptions, misses, encoderCursor }: CipherTeam): PublicTeam => ({ interceptions, misses, encoderCursor });
  return { ...rest, teams: { red: strip(teams.red), blue: strip(teams.blue) } };
}
