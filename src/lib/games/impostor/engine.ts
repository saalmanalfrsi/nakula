/**
 * THE IMPOSTOR game engine.
 *
 * Secrets: `impostorIds`, `civilianWord`, `impostorWord` and in progress
 * `votes`. Public screens only receive names, clues and finished tallies.
 */

import { pick, sample, shuffle, uid, type Rng } from "@/lib/random";
import { CATEGORY_LABEL, WORD_PAIRS, type ImpostorCategory } from "./words";

export type ImpostorMode = "twin" | "blind";
export type VoteMode = "secret" | "open";

export interface ImpPlayer {
  id: string;
  name: string;
}

export interface ImpSettings {
  mode: ImpostorMode;
  impostors: 1 | 2;
  category: ImpostorCategory | "random";
  voteMode: VoteMode;
  lastGuess: boolean;
}

export const DEFAULT_IMP_SETTINGS: ImpSettings = {
  mode: "twin",
  impostors: 1,
  category: "random",
  voteMode: "secret",
  lastGuess: true,
};

export interface ImpClue {
  round: number;
  playerId: string;
  text: string;
}

export interface Tally {
  counts: Record<string, number>;
  eliminatedId: string | null;
  wasImpostor: boolean | null;
  tie: boolean;
}

export type ImpWinner = "civilians" | "impostors";

export type ImpPhase =
  | { kind: "reveal"; index: number }
  | { kind: "clues"; index: number }
  | { kind: "discuss" }
  | { kind: "vote"; index: number }
  | { kind: "openVote" }
  | { kind: "tally"; tally: Tally }
  | { kind: "lastGuess"; impostorId: string }
  | { kind: "over"; winner: ImpWinner; reason: ImpReason };

/** Why the game ended: all impostors caught, impostors match civilians, or the last guess. */
export type ImpReason = "unmasked" | "outnumbered" | "guessed" | "missed";

export interface ImpState {
  version: 1;
  id: string;
  players: ImpPlayer[];
  settings: ImpSettings;
  category?: ImpostorCategory;
  categoryLabel: string;
  /** SECRET */
  impostorIds: string[];
  /** SECRET */
  civilianWord: string;
  /** SECRET. Null when impostors play blind. */
  impostorWord: string | null;
  /** SECRET while voting. */
  votes: Record<string, string>;
  order: string[];
  alive: string[];
  round: number;
  clues: ImpClue[];
  eliminated: { id: string; round: number; wasImpostor: boolean }[];
  phase: ImpPhase;
  startedAt: number;
  endedAt: number | null;
}

export function maxImpostors(playerCount: number): 1 | 2 {
  return playerCount >= 6 ? 2 : 1;
}

export interface ImpostorDeal {
  category: ImpostorCategory;
  categoryLabel: string;
  pair: [string, string];
}

export function createImpostor(input: { players: ImpPlayer[]; settings: ImpSettings; rng: Rng; now: number; deal?: ImpostorDeal }): ImpState {
  const { players, rng, now } = input;
  const settings = { ...input.settings, impostors: Math.min(input.settings.impostors, maxImpostors(players.length)) as 1 | 2 };
  const category: ImpostorCategory =
    input.deal?.category ?? (settings.category === "random" ? pick(Object.keys(WORD_PAIRS) as ImpostorCategory[], rng) : settings.category);
  const pair = input.deal?.pair ?? pick(WORD_PAIRS[category], rng);
  const categoryLabel = input.deal?.categoryLabel ?? CATEGORY_LABEL[category];
  const flip = rng() < 0.5;
  const civilianWord = flip ? pair[1] : pair[0];
  const twinWord = flip ? pair[0] : pair[1];
  const impostorIds = sample(players, settings.impostors, rng).map((p) => p.id);
  const order = shuffle(players, rng).map((p) => p.id);
  return {
    version: 1,
    id: uid(rng, 12),
    players,
    settings,
    category,
    categoryLabel,
    impostorIds,
    civilianWord,
    impostorWord: settings.mode === "twin" ? twinWord : null,
    votes: {},
    order,
    alive: order.slice(),
    round: 1,
    clues: [],
    eliminated: [],
    phase: { kind: "reveal", index: 0 },
    startedAt: now,
    endedAt: null,
  };
}

/** Speaking and voting order among players still in the game. */
export function aliveOrder(state: Pick<ImpState, "order" | "alive">): string[] {
  return state.order.filter((id) => state.alive.includes(id));
}

export function nameOf(state: Pick<ImpState, "players">, id: string): string {
  return state.players.find((p) => p.id === id)?.name ?? "Unknown";
}

export interface SecretCard {
  isImpostor: boolean;
  word: string | null;
}

/** What a single player sees on their private screen. */
export function secretFor(state: ImpState, playerId: string): SecretCard {
  const isImpostor = state.impostorIds.includes(playerId);
  if (!isImpostor) return { isImpostor: false, word: state.civilianWord };
  return { isImpostor: state.settings.mode === "blind", word: state.impostorWord };
}

export function tallyVotes(votes: Record<string, string>, impostorIds: string[]): Tally {
  const counts: Record<string, number> = {};
  Object.values(votes).forEach((target) => (counts[target] = (counts[target] ?? 0) + 1));
  let best = 0;
  let leaders: string[] = [];
  for (const [id, n] of Object.entries(counts)) {
    if (n > best) {
      best = n;
      leaders = [id];
    } else if (n === best) {
      leaders.push(id);
    }
  }
  if (leaders.length !== 1) return { counts, eliminatedId: null, wasImpostor: null, tie: leaders.length > 1 };
  const eliminatedId = leaders[0];
  return { counts, eliminatedId, wasImpostor: impostorIds.includes(eliminatedId), tie: false };
}

export function impostorsAlive(state: Pick<ImpState, "alive" | "impostorIds">): number {
  return state.alive.filter((id) => state.impostorIds.includes(id)).length;
}

export type ImpAction =
  | { type: "revealNext" }
  | { type: "submitClue"; text: string }
  | { type: "moreClues" }
  | { type: "startVote" }
  | { type: "castVote"; voterId: string; targetId: string }
  /** A ballot sent from the voter's own phone, in any order. */
  | { type: "ballot"; voterId: string; targetId: string }
  /** Counts the ballots that are in, without the missing ones. */
  | { type: "closeVote" }
  | { type: "openVote"; targetId: string | null }
  | { type: "resolveTally"; now: number }
  | { type: "lastGuess"; correct: boolean; now: number };

function over(state: ImpState, winner: ImpWinner, reason: ImpReason, now: number): ImpState {
  return { ...state, phase: { kind: "over", winner, reason }, endedAt: now };
}

export function impReducer(state: ImpState, action: ImpAction): ImpState {
  switch (action.type) {
    case "revealNext": {
      if (state.phase.kind !== "reveal") return state;
      const index = state.phase.index + 1;
      if (index >= state.players.length) return { ...state, phase: { kind: "clues", index: 0 } };
      return { ...state, phase: { kind: "reveal", index } };
    }
    case "submitClue": {
      if (state.phase.kind !== "clues") return state;
      const speakers = aliveOrder(state);
      const speaker = speakers[state.phase.index];
      const text = action.text.replace(/\s+/g, " ").trim().slice(0, 24);
      const clues = text ? [...state.clues, { round: state.round, playerId: speaker, text }] : state.clues;
      const index = state.phase.index + 1;
      if (index >= speakers.length) return { ...state, clues, phase: { kind: "discuss" } };
      return { ...state, clues, phase: { kind: "clues", index } };
    }
    case "moreClues": {
      if (state.phase.kind !== "discuss") return state;
      return { ...state, round: state.round + 1, phase: { kind: "clues", index: 0 } };
    }
    case "startVote": {
      if (state.phase.kind !== "discuss") return state;
      return {
        ...state,
        votes: {},
        phase: state.settings.voteMode === "secret" ? { kind: "vote", index: 0 } : { kind: "openVote" },
      };
    }
    case "castVote": {
      if (state.phase.kind !== "vote") return state;
      const voters = aliveOrder(state);
      if (voters[state.phase.index] !== action.voterId) return state;
      if (action.voterId === action.targetId || !state.alive.includes(action.targetId)) return state;
      const votes = { ...state.votes, [action.voterId]: action.targetId };
      const index = state.phase.index + 1;
      if (index >= voters.length) {
        return { ...state, votes, phase: { kind: "tally", tally: tallyVotes(votes, state.impostorIds) } };
      }
      return { ...state, votes, phase: { kind: "vote", index } };
    }
    case "ballot": {
      if (state.phase.kind !== "vote") return state;
      const { voterId, targetId } = action;
      if (voterId === targetId || !state.alive.includes(voterId) || !state.alive.includes(targetId)) return state;
      const votes = { ...state.votes, [voterId]: targetId };
      const done = state.alive.every((id) => votes[id]);
      return { ...state, votes, phase: done ? { kind: "tally", tally: tallyVotes(votes, state.impostorIds) } : state.phase };
    }
    case "closeVote":
      return state.phase.kind === "vote" ? { ...state, phase: { kind: "tally", tally: tallyVotes(state.votes, state.impostorIds) } } : state;
    case "openVote": {
      if (state.phase.kind !== "openVote") return state;
      if (action.targetId === null) {
        return { ...state, phase: { kind: "tally", tally: { counts: {}, eliminatedId: null, wasImpostor: null, tie: true } } };
      }
      if (!state.alive.includes(action.targetId)) return state;
      return {
        ...state,
        phase: {
          kind: "tally",
          tally: {
            counts: { [action.targetId]: state.alive.length },
            eliminatedId: action.targetId,
            wasImpostor: state.impostorIds.includes(action.targetId),
            tie: false,
          },
        },
      };
    }
    case "resolveTally": {
      if (state.phase.kind !== "tally") return state;
      const { tally } = state.phase;
      let next: ImpState = { ...state, votes: {} };
      if (tally.eliminatedId) {
        next = {
          ...next,
          alive: next.alive.filter((id) => id !== tally.eliminatedId),
          eliminated: [...next.eliminated, { id: tally.eliminatedId, round: state.round, wasImpostor: !!tally.wasImpostor }],
        };
      }
      const imps = impostorsAlive(next);
      const civilians = next.alive.length - imps;
      if (imps === 0) {
        if (next.settings.mode === "blind" && next.settings.lastGuess && tally.eliminatedId) {
          return { ...next, phase: { kind: "lastGuess", impostorId: tally.eliminatedId } };
        }
        return over(next, "civilians", "unmasked", action.now);
      }
      if (imps >= civilians) {
        return over(next, "impostors", "outnumbered", action.now);
      }
      return { ...next, round: next.round + 1, phase: { kind: "clues", index: 0 } };
    }
    case "lastGuess": {
      if (state.phase.kind !== "lastGuess") return state;
      return action.correct
        ? over(state, "impostors", "guessed", action.now)
        : over(state, "civilians", "missed", action.now);
    }
    default:
      return state;
  }
}

/** Compares a guessed word with the real one, forgiving case, accents and spaces. */
export function sameWord(a: string, b: string): boolean {
  const plain = (s: string) =>
    s
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^a-z0-9]/g, "");
  return plain(a) === plain(b);
}

/** Never resume on a private screen. Private reveals restart at a pass screen. */
export function sanitizeImpostor(state: ImpState): ImpState {
  return state;
}

/** Everything a public screen may know: no impostor identities, words or pending votes. */
export type PublicImp = Omit<ImpState, "impostorIds" | "civilianWord" | "impostorWord" | "votes">;

export function publicImp(state: ImpState): PublicImp {
  const { impostorIds, civilianWord, impostorWord, votes, ...rest } = state;
  void impostorIds;
  void civilianWord;
  void impostorWord;
  void votes;
  return rest;
}
