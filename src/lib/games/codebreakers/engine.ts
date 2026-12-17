/**
 * CODEBREAKERS game engine.
 *
 * Pure and framework free: every transition is a function of (state, action).
 * The secret key lives only in `state.key`. UI code must render the public
 * board through `publicBoard()` and may only call `spymasterBoard()` while the
 * phase is "spymaster". That keeps secret identities out of public components.
 */

import { sample, shuffle, uid, type Rng } from "@/lib/random";
import { otherTeam, type Team } from "@/lib/games/teams";
import { WORD_DECKS, type WordDifficulty } from "@/lib/games/words";

export type Identity = Team | "neutral" | "assassin";
export type Role = "spymaster" | "guesser";

export interface CbPlayer {
  id: string;
  name: string;
  team: Team;
  role: Role;
}

export type BoardSize = 20 | 25;

export interface CbSettings {
  difficulty: WordDifficulty;
  boardSize: BoardSize;
  /** Seconds per guessing phase. 0 turns the timer off. */
  timer: number;
  /** Seconds the Spymaster has to give a clue. 0 turns the timer off. */
  clueTimer: number;
  startingTeam: "random" | Team;
}

export const DEFAULT_CB_SETTINGS: CbSettings = {
  difficulty: "normal",
  boardSize: 25,
  timer: 0,
  clueTimer: 90,
  startingTeam: "random",
};

export interface GuessRecord {
  index: number;
  word: string;
  identity: Identity;
}

export interface ClueRecord {
  team: Team;
  /** Empty when the clue was said out loud. */
  word: string;
  /** 0 means unlimited guesses. */
  count: number;
  turn: number;
  guesses: GuessRecord[];
}

export type TurnEndReason = "neutral" | "opponent" | "limit" | "passed" | "timeout" | "clueTimeout";
export type GameOverReason = "complete" | "assassin";

export type CbPhase =
  | { kind: "handoff" }
  | { kind: "spymaster" }
  | { kind: "guessing" }
  | { kind: "turnEnd"; reason: TurnEndReason; lastIndex: number | null }
  | { kind: "over"; winner: Team; reason: GameOverReason; lastIndex: number | null };

export interface CbState {
  version: 1;
  id: string;
  players: CbPlayer[];
  settings: CbSettings;
  words: string[];
  /** SECRET: identity of every card. */
  key: Identity[];
  revealed: boolean[];
  startingTeam: Team;
  currentTeam: Team;
  turn: number;
  phase: CbPhase;
  /** The word is empty when the clue was said out loud. */
  clue: { word: string; count: number } | null;
  guessesMade: number;
  /** Seconds left for the clue or for guessing, whichever is on. */
  timeLeft: number | null;
  history: ClueRecord[];
  startedAt: number;
  endedAt: number | null;
}

export interface BoardLayout {
  starting: number;
  other: number;
  neutral: number;
  assassin: number;
}

export function boardLayout(size: BoardSize): BoardLayout {
  return size === 25
    ? { starting: 9, other: 8, neutral: 7, assassin: 1 }
    : { starting: 8, other: 7, neutral: 4, assassin: 1 };
}

export function buildKey(size: BoardSize, starting: Team, rng: Rng): Identity[] {
  const layout = boardLayout(size);
  const key: Identity[] = [
    ...Array<Identity>(layout.starting).fill(starting),
    ...Array<Identity>(layout.other).fill(otherTeam(starting)),
    ...Array<Identity>(layout.neutral).fill("neutral"),
    ...Array<Identity>(layout.assassin).fill("assassin"),
  ];
  return shuffle(key, rng);
}

export interface CreateGameInput {
  players: CbPlayer[];
  settings: CbSettings;
  rng: Rng;
  now: number;
  /** Board words chosen by the caller, for example fresh words in the player's language. */
  words?: string[];
}

export function createGame({ players, settings, rng, now, words: chosen }: CreateGameInput): CbState {
  const startingTeam: Team =
    settings.startingTeam === "random" ? (rng() < 0.5 ? "red" : "blue") : settings.startingTeam;
  const words =
    chosen && chosen.length === settings.boardSize && new Set(chosen).size === chosen.length
      ? chosen.map((w) => w.toUpperCase())
      : sample(WORD_DECKS[settings.difficulty], settings.boardSize, rng);
  const key = buildKey(settings.boardSize, startingTeam, rng);
  return {
    version: 1,
    id: uid(rng, 12),
    players,
    settings,
    words,
    key,
    revealed: Array(settings.boardSize).fill(false),
    startingTeam,
    currentTeam: startingTeam,
    turn: 1,
    phase: { kind: "handoff" },
    clue: null,
    guessesMade: 0,
    timeLeft: null,
    history: [],
    startedAt: now,
    endedAt: null,
  };
}

export function remaining(state: Pick<CbState, "key" | "revealed">, team: Team): number {
  let count = 0;
  state.key.forEach((id, i) => {
    if (id === team && !state.revealed[i]) count++;
  });
  return count;
}

export function totalFor(state: Pick<CbState, "key">, team: Team): number {
  return state.key.filter((id) => id === team).length;
}

export function spymasterOf(state: Pick<CbState, "players">, team: Team): CbPlayer | undefined {
  return state.players.find((p) => p.team === team && p.role === "spymaster");
}

/** Unlimited when the clue number is 0, otherwise the number plus one. */
export function guessesAllowed(count: number): number {
  return count === 0 ? Infinity : count + 1;
}

export function guessesLeft(state: CbState): number {
  if (!state.clue) return 0;
  return guessesAllowed(state.clue.count) - state.guessesMade;
}

export const MAX_CLUE_LENGTH = 24;

/** Seconds the Spymaster gains with one tap, and the most the clock can hold. */
export const CLUE_TIME_STEP = 30;
export const MAX_CLUE_SECONDS = 600;

export type ClueError =
  | { code: "empty" | "spaces" | "long" | "chars" }
  | { code: "onBoard" | "close"; word: string };

/** Returns why a clue breaks the rules, or null when it is fine. */
export function validateClue(state: Pick<CbState, "words" | "revealed">, raw: string): ClueError | null {
  const word = raw.trim();
  if (!word) return { code: "empty" };
  if (/\s/.test(word)) return { code: "spaces" };
  if (word.length > MAX_CLUE_LENGTH) return { code: "long" };
  if (!/^[\p{L}\p{N}']+$/u.test(word)) return { code: "chars" };
  const upper = word.toUpperCase();
  for (let i = 0; i < state.words.length; i++) {
    if (state.revealed[i]) continue;
    const boardWord = state.words[i];
    if (upper === boardWord) return { code: "onBoard", word: boardWord };
    if (boardWord.length >= 3 && upper.length >= 3 && (upper.startsWith(boardWord) || boardWord.startsWith(upper))) {
      return { code: "close", word: boardWord };
    }
  }
  return null;
}

export type CbAction =
  | { type: "openKey" }
  | { type: "closeKey" }
  | { type: "addClueTime" }
  | { type: "giveClue"; word: string; count: number }
  /** The Spymaster says the word out loud and only sets the number. */
  | { type: "sayClue"; count: number }
  | { type: "guess"; index: number; now: number }
  | { type: "endTurn" }
  | { type: "tick"; now: number }
  /** Ends the running clock at once, for games that count down to a deadline. */
  | { type: "timeUp" }
  | { type: "nextTurn" };

function finish(state: CbState, winner: Team, reason: GameOverReason, lastIndex: number | null, now: number): CbState {
  return { ...state, phase: { kind: "over", winner, reason, lastIndex }, endedAt: now, timeLeft: null };
}

function startGuessing(state: CbState, word: string, rawCount: number): CbState {
  const count = Math.max(0, Math.min(9, Math.floor(rawCount)));
  return {
    ...state,
    phase: { kind: "guessing" },
    clue: { word, count },
    guessesMade: 0,
    timeLeft: state.settings.timer > 0 ? state.settings.timer : null,
    history: [...state.history, { team: state.currentTeam, word, count, turn: state.turn, guesses: [] }],
  };
}

export function reducer(state: CbState, action: CbAction): CbState {
  switch (action.type) {
    case "openKey": {
      if (state.phase.kind !== "handoff") return state;
      // Closing the key and opening it again keeps the clock where it was.
      return { ...state, phase: { kind: "spymaster" }, timeLeft: state.timeLeft ?? (state.settings.clueTimer > 0 ? state.settings.clueTimer : null) };
    }
    case "closeKey": {
      if (state.phase.kind !== "spymaster") return state;
      return { ...state, phase: { kind: "handoff" } };
    }
    case "addClueTime": {
      if (state.phase.kind !== "spymaster" || state.timeLeft == null) return state;
      return { ...state, timeLeft: Math.min(MAX_CLUE_SECONDS, state.timeLeft + CLUE_TIME_STEP) };
    }
    case "giveClue": {
      if (state.phase.kind !== "spymaster") return state;
      if (validateClue(state, action.word)) return state;
      return startGuessing(state, action.word.trim().toUpperCase(), action.count);
    }
    case "sayClue":
      return state.phase.kind === "spymaster" ? startGuessing(state, "", action.count) : state;
    case "guess": {
      if (state.phase.kind !== "guessing") return state;
      const { index } = action;
      if (index < 0 || index >= state.words.length || state.revealed[index]) return state;
      const identity = state.key[index];
      const revealed = state.revealed.slice();
      revealed[index] = true;
      const history = state.history.slice();
      const last = history[history.length - 1];
      if (last) {
        history[history.length - 1] = {
          ...last,
          guesses: [...last.guesses, { index, word: state.words[index], identity }],
        };
      }
      const next: CbState = { ...state, revealed, history, guessesMade: state.guessesMade + 1 };
      const team = state.currentTeam;
      const rival = otherTeam(team);

      if (identity === "assassin") return finish(next, rival, "assassin", index, action.now);
      if (remaining(next, rival) === 0) return finish(next, rival, "complete", index, action.now);
      if (remaining(next, team) === 0) return finish(next, team, "complete", index, action.now);

      if (identity === team) {
        if (next.guessesMade >= guessesAllowed(state.clue?.count ?? 0)) {
          return { ...next, phase: { kind: "turnEnd", reason: "limit", lastIndex: index }, timeLeft: null };
        }
        return next;
      }
      const reason: TurnEndReason = identity === "neutral" ? "neutral" : "opponent";
      return { ...next, phase: { kind: "turnEnd", reason, lastIndex: index }, timeLeft: null };
    }
    case "endTurn": {
      if (state.phase.kind !== "guessing" || state.guessesMade < 1) return state;
      return { ...state, phase: { kind: "turnEnd", reason: "passed", lastIndex: null }, timeLeft: null };
    }
    case "timeUp": {
      const { kind } = state.phase;
      if (kind !== "guessing" && kind !== "spymaster") return state;
      return { ...state, timeLeft: 0, phase: { kind: "turnEnd", reason: kind === "spymaster" ? "clueTimeout" : "timeout", lastIndex: null } };
    }
    case "tick": {
      const { kind } = state.phase;
      if ((kind !== "guessing" && kind !== "spymaster") || state.timeLeft == null) return state;
      const timeLeft = state.timeLeft - 1;
      if (timeLeft <= 0) {
        return { ...state, timeLeft: 0, phase: { kind: "turnEnd", reason: kind === "spymaster" ? "clueTimeout" : "timeout", lastIndex: null } };
      }
      return { ...state, timeLeft };
    }
    case "nextTurn": {
      if (state.phase.kind !== "turnEnd") return state;
      return {
        ...state,
        currentTeam: otherTeam(state.currentTeam),
        turn: state.turn + 1,
        phase: { kind: "handoff" },
        clue: null,
        guessesMade: 0,
        timeLeft: null,
      };
    }
    default:
      return state;
  }
}

/** After a reload, never land on a screen that shows the key. Also moves older saves past the retired role screen. */
export function sanitizeRestored(saved: CbState): CbState {
  const state = saved.settings.clueTimer == null ? { ...saved, settings: { ...saved.settings, clueTimer: 0 } } : saved;
  const kind: string = state.phase.kind;
  if (kind === "spymaster" || kind === "roles") return { ...state, phase: { kind: "handoff" } };
  return state;
}

export interface PublicCard {
  index: number;
  word: string;
  revealed: boolean;
  /** Only present once the card has been revealed. */
  identity: Identity | null;
}

/** The only board data public components may receive. */
export function publicBoard(state: Pick<CbState, "words" | "revealed" | "key">): PublicCard[] {
  return state.words.map((word, index) => ({
    index,
    word,
    revealed: state.revealed[index],
    identity: state.revealed[index] ? state.key[index] : null,
  }));
}

export interface KeyCard {
  index: number;
  word: string;
  identity: Identity;
  revealed: boolean;
}

/** Full key. Throws unless the game is in the private spymaster phase or over. */
export function spymasterBoard(state: CbState): KeyCard[] {
  if (state.phase.kind !== "spymaster" && state.phase.kind !== "over") {
    throw new Error("The key may only be read in the spymaster phase.");
  }
  return state.words.map((word, index) => ({
    index,
    word,
    identity: state.key[index],
    revealed: state.revealed[index],
  }));
}

export interface CbSummary {
  turns: number;
  clues: number;
  durationSec: number;
  found: Record<Team, number>;
  totals: Record<Team, number>;
  bestClue: ClueRecord | null;
}

export function summarize(state: CbState): CbSummary {
  const found = { red: totalFor(state, "red") - remaining(state, "red"), blue: totalFor(state, "blue") - remaining(state, "blue") };
  let bestClue: ClueRecord | null = null;
  let bestHits = 0;
  for (const clue of state.history) {
    const hits = clue.guesses.filter((g) => g.identity === clue.team).length;
    if (hits > bestHits) {
      bestHits = hits;
      bestClue = clue;
    }
  }
  return {
    turns: state.turn,
    clues: state.history.length,
    durationSec: Math.max(0, Math.round(((state.endedAt ?? state.startedAt) - state.startedAt) / 1000)),
    found,
    totals: { red: totalFor(state, "red"), blue: totalFor(state, "blue") },
    bestClue,
  };
}
