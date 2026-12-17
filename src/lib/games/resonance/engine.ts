/**
 * RESONANCE game engine.
 *
 * A Seer privately sees a hidden target on a 0 to 100 scale between two ideas,
 * gives a clue, and their team turns the dial. The secret is `target`.
 */

import { shuffle, uid, type Rng } from "@/lib/random";
import { otherTeam, type Team } from "@/lib/games/teams";
import { SPECTRA, type Spectrum } from "./spectra";

export interface ResPlayer {
  id: string;
  name: string;
  team: Team;
}

export interface ResSettings {
  goal: number;
  rivalCall: boolean;
}

export const DEFAULT_RES_SETTINGS: ResSettings = { goal: 10, rivalCall: true };

/** Half widths of the scoring bands, in dial units. */
export const BANDS = [
  { points: 4, half: 2.5 },
  { points: 3, half: 7.5 },
  { points: 2, half: 12.5 },
] as const;

export interface ResTurn {
  turn: number;
  team: Team;
  seerId: string;
  spectrum: Spectrum;
  /** Empty when the clue was said out loud. */
  clue: string;
  target: number;
  dial: number;
  points: number;
  rivalCall: "left" | "right" | null;
  rivalPoint: boolean;
}

export type ResPhase =
  | { kind: "handoff" }
  | { kind: "seer" }
  | { kind: "guess" }
  | { kind: "rival" }
  | { kind: "reveal"; result: ResTurn }
  | { kind: "over"; winner: Team };

export interface ResState {
  version: 1;
  id: string;
  players: ResPlayer[];
  settings: ResSettings;
  scores: Record<Team, number>;
  startingTeam: Team;
  currentTeam: Team;
  seerCursor: Record<Team, number>;
  turn: number;
  /** Cards for this game, in the language it was started in. Older saves fall back to SPECTRA. */
  spectra?: Spectrum[];
  /** Order of play as indexes into the cards. */
  deck: number[];
  deckPos: number;
  spectrum: Spectrum;
  /** SECRET until the reveal. */
  target: number;
  clue: string | null;
  dial: number;
  rivalCall: "left" | "right" | null;
  phase: ResPhase;
  results: ResTurn[];
  startedAt: number;
  endedAt: number | null;
}

export function zonePoints(target: number, dial: number): number {
  const distance = Math.abs(target - dial);
  for (const band of BANDS) if (distance <= band.half) return band.points;
  return 0;
}

export function rivalCallCorrect(call: "left" | "right" | null, target: number, dial: number): boolean {
  if (!call || target === dial) return false;
  return call === "left" ? target < dial : target > dial;
}

export function newTarget(rng: Rng): number {
  return Math.round((4 + rng() * 92) * 10) / 10;
}

export function cardsOf(state: Pick<ResState, "spectra">): Spectrum[] {
  return state.spectra?.length ? state.spectra : SPECTRA;
}

export function createResonance(input: { players: ResPlayer[]; settings: ResSettings; rng: Rng; now: number; spectra?: Spectrum[] }): ResState {
  const { players, settings, rng, now } = input;
  const cards = input.spectra?.length ? input.spectra : SPECTRA;
  const deck = shuffle(
    cards.map((_, i) => i),
    rng,
  );
  const startingTeam: Team = rng() < 0.5 ? "red" : "blue";
  return {
    version: 1,
    id: uid(rng, 12),
    players,
    settings,
    scores: { red: 0, blue: 0 },
    startingTeam,
    currentTeam: startingTeam,
    seerCursor: { red: 0, blue: 0 },
    turn: 1,
    spectra: input.spectra?.length ? cards : undefined,
    deck,
    deckPos: 0,
    spectrum: cards[deck[0]],
    target: newTarget(rng),
    clue: null,
    dial: 50,
    rivalCall: null,
    phase: { kind: "handoff" },
    results: [],
    startedAt: now,
    endedAt: null,
  };
}

export function teamPlayers(state: Pick<ResState, "players">, team: Team): ResPlayer[] {
  return state.players.filter((p) => p.team === team);
}

export function currentSeer(state: Pick<ResState, "players" | "currentTeam" | "seerCursor">): ResPlayer {
  const members = teamPlayers(state, state.currentTeam);
  return members[state.seerCursor[state.currentTeam] % members.length];
}

function drawSpectrum(state: ResState, rng: Rng): Pick<ResState, "deck" | "deckPos" | "spectrum" | "target"> {
  let deck = state.deck;
  let deckPos = state.deckPos + 1;
  if (deckPos >= deck.length) {
    deck = shuffle(deck, rng);
    deckPos = 0;
  }
  return { deck, deckPos, spectrum: cardsOf(state)[deck[deckPos]], target: newTarget(rng) };
}

export type ResAction =
  | { type: "openSeer" }
  | { type: "closeSeer" }
  | { type: "redraw"; rng: Rng }
  | { type: "giveClue"; clue: string }
  /** The Seer says the clue out loud. */
  | { type: "sayClue" }
  /** Hands the card to the next teammate, with a new card and target. */
  | { type: "nextSeer"; rng: Rng }
  | { type: "setDial"; value: number }
  | { type: "lockDial" }
  | { type: "rivalCall"; call: "left" | "right" | null }
  | { type: "continue"; rng: Rng; now: number };

export function resReducer(state: ResState, action: ResAction): ResState {
  switch (action.type) {
    case "openSeer":
      return state.phase.kind === "handoff" ? { ...state, phase: { kind: "seer" } } : state;
    case "closeSeer":
      return state.phase.kind === "seer" ? { ...state, phase: { kind: "handoff" } } : state;
    case "redraw":
      return state.phase.kind === "seer" ? { ...state, ...drawSpectrum(state, action.rng) } : state;
    case "giveClue": {
      if (state.phase.kind !== "seer") return state;
      const clue = action.clue.replace(/\s+/g, " ").trim().slice(0, 40);
      if (!clue) return state;
      return { ...state, clue, dial: 50, phase: { kind: "guess" } };
    }
    case "sayClue":
      return state.phase.kind === "seer" ? { ...state, clue: "", dial: 50, phase: { kind: "guess" } } : state;
    case "nextSeer": {
      if (state.phase.kind !== "seer") return state;
      const team = state.currentTeam;
      return { ...state, ...drawSpectrum(state, action.rng), seerCursor: { ...state.seerCursor, [team]: state.seerCursor[team] + 1 } };
    }
    case "setDial": {
      if (state.phase.kind !== "guess") return state;
      return { ...state, dial: Math.max(0, Math.min(100, action.value)) };
    }
    case "lockDial": {
      if (state.phase.kind !== "guess") return state;
      if (state.settings.rivalCall) return { ...state, rivalCall: null, phase: { kind: "rival" } };
      return resolve(state, null);
    }
    case "rivalCall": {
      if (state.phase.kind !== "rival") return state;
      return resolve(state, action.call);
    }
    case "continue": {
      if (state.phase.kind !== "reveal") return state;
      const team = state.currentTeam;
      const { red, blue } = state.scores;
      const goal = state.settings.goal;
      if ((red >= goal || blue >= goal) && red !== blue) {
        return { ...state, phase: { kind: "over", winner: red > blue ? "red" : "blue" }, endedAt: action.now };
      }
      return {
        ...state,
        ...drawSpectrum(state, action.rng),
        seerCursor: { ...state.seerCursor, [team]: state.seerCursor[team] + 1 },
        currentTeam: otherTeam(team),
        turn: state.turn + 1,
        clue: null,
        dial: 50,
        rivalCall: null,
        phase: { kind: "handoff" },
      };
    }
    default:
      return state;
  }
}

function resolve(state: ResState, call: "left" | "right" | null): ResState {
  const team = state.currentTeam;
  const rival = otherTeam(team);
  const points = zonePoints(state.target, state.dial);
  const rivalPoint = state.settings.rivalCall && points < 4 && rivalCallCorrect(call, state.target, state.dial);
  const result: ResTurn = {
    turn: state.turn,
    team,
    seerId: currentSeer(state).id,
    spectrum: state.spectrum,
    clue: state.clue ?? "",
    target: state.target,
    dial: state.dial,
    points,
    rivalCall: call,
    rivalPoint,
  };
  return {
    ...state,
    rivalCall: call,
    scores: { ...state.scores, [team]: state.scores[team] + points, [rival]: state.scores[rival] + (rivalPoint ? 1 : 0) } as Record<Team, number>,
    results: [...state.results, result],
    phase: { kind: "reveal", result },
  };
}

export function sanitizeResonance(state: ResState): ResState {
  if (state.phase.kind === "seer") return { ...state, phase: { kind: "handoff" } };
  return state;
}

/** Everything a public screen may know: the hidden target is removed. */
export type PublicRes = Omit<ResState, "target">;

export function publicRes(state: ResState): PublicRes {
  const { target, ...rest } = state;
  void target;
  return rest;
}
