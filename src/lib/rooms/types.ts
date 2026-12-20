/**
 * Shapes shared by the server and the browser for rooms: one game played from
 * everyone's own phone. The server keeps the full `Room`; a phone only ever
 * receives a `RoomView`, which holds nothing its owner may not know.
 */

import type { CipherSettings, CipherState, PublicCipher } from "@/lib/games/cipher/engine";
import type { CbSettings, CbState, PublicCard } from "@/lib/games/codebreakers/engine";
import type { ImpSettings, ImpState, PublicImp, SecretCard } from "@/lib/games/impostor/engine";
import type { KitSettings } from "@/lib/games/kitsune/engine";
import type { GameId } from "@/lib/games/registry";
import type { PublicRes, ResSettings, ResState } from "@/lib/games/resonance/engine";
import type { Team } from "@/lib/games/teams";
import type { Lang } from "@/lib/copy";
import type { KitPlay, KitView } from "./kitsune";

export interface SettingsOf {
  codebreakers: CbSettings;
  cipher: CipherSettings;
  impostor: ImpSettings;
  resonance: ResSettings;
  kitsune: KitSettings;
}

export interface RoomMember {
  id: string;
  name: string;
  team: Team;
  /** Spymaster in Codebreakers. Unused elsewhere. */
  leader: boolean;
  /** When this phone left the game screen, or 0 while it is there. */
  away: number;
}

export interface ChatLine {
  id: number;
  /** Member id of the writer. */
  from: string;
  name: string;
  text: string;
  /** Null when everyone may read it. */
  team: Team | null;
}

/* ───────── What the server keeps ───────── */

export interface StoredMember extends RoomMember {
  /** SECRET: proves that a request comes from this member. */
  token: string;
  /** The live connection of this phone, so an old one closing late changes nothing. */
  conn: string;
}

export type Guess = (number | null)[];

export type Play =
  | { game: "codebreakers"; state: CbState; marks: Record<string, number>; deadline: number | null }
  | { game: "cipher"; state: CipherState; draft: Guess }
  | { game: "impostor"; state: ImpState }
  | { game: "resonance"; state: ResState }
  | KitPlay;

export interface Room {
  code: string;
  /** Grows by one with every change. Two changes at once cannot both win. */
  rev: number;
  lang: Lang;
  game: GameId;
  settings: SettingsOf[GameId];
  members: StoredMember[];
  play: Play | null;
  /** When the current step of the game began. */
  since: number;
  chat: ChatLine[];
  chatSeq: number;
  /** Words dealt lately, so rematches stay fresh. */
  recent: Record<string, string[]>;
  /** Opened by a quick match: strangers sit together, so nobody writes and nobody leads. */
  quick?: boolean;
}

/* ───────── What a phone receives ───────── */

/** The part of a Codebreakers game every player may see. */
export type PublicCb = Omit<CbState, "key" | "words" | "revealed"> & {
  cards: PublicCard[];
  remaining: Record<Team, number>;
  totals: Record<Team, number>;
};

export type PlayView =
  | {
      game: "codebreakers";
      pub: PublicCb;
      /** The full game: Spymasters need the key, and nothing is secret once it is over. */
      full: CbState | null;
      /** Which card each guesser is pointing at. */
      marks: Record<string, number>;
      deadline: number | null;
    }
  | {
      game: "cipher";
      pub: PublicCipher;
      full: CipherState | null;
      /** My team's four words. */
      words: string[] | null;
      /** Only for the Encoder whose turn it is. */
      code: number[] | null;
      /** The digits my team is trying out, only while it is our guess. */
      draft: Guess | null;
    }
  | {
      game: "impostor";
      pub: PublicImp;
      full: ImpState | null;
      secret: SecretCard | null;
      /** Who has voted, never for whom. */
      voted: string[];
      ballot: string | null;
    }
  | {
      game: "resonance";
      pub: Omit<PublicRes, "spectra" | "deck">;
      full: ResState | null;
      /** Only for the Seer whose turn it is. */
      target: number | null;
    }
  | KitView;

export type ViewOf<G extends GameId> = Extract<PlayView, { game: G }>;

export interface RoomView {
  code: string;
  rev: number;
  /** Server clock when this was sent, to line up countdowns. */
  now: number;
  game: GameId;
  settings: SettingsOf[GameId];
  members: RoomMember[];
  me: string;
  host: string;
  since: number;
  play: PlayView | null;
  chat: ChatLine[];
  /** False while a word from this player would give a secret away. */
  canTalk: boolean;
  /** A table found by quick match. */
  quick: boolean;
}

/** What someone with the link sees before joining. */
export interface RoomPeek {
  game: GameId;
  host: string;
  players: number;
  full: boolean;
}

/* ───────── What a phone may ask for ───────── */

export type PlayAction =
  | { type: "clue"; text: string; count?: number }
  | { type: "clues"; clues: string[] }
  | { type: "moreTime" }
  | { type: "timeout" }
  | { type: "mark"; index: number | null }
  | { type: "open"; index: number }
  | { type: "endTurn" }
  | { type: "draft"; guess: Guess }
  | { type: "lock"; guess: number[] }
  | { type: "moreClues" }
  | { type: "startVote" }
  | { type: "ballot"; target: string }
  | { type: "redraw" }
  | { type: "dial"; value: number }
  | { type: "lockDial"; value: number }
  | { type: "call"; side: "left" | "right" | null }
  | { type: "next" }
  | { type: "card"; card: number; color?: string; target?: string }
  | { type: "draw" }
  | { type: "keep" }
  | { type: "bell" }
  | { type: "catch" }
  | { type: "nudge" };

export type RoomOp =
  | { op: "here" }
  | { op: "away" }
  | { op: "leave" }
  | { op: "team"; member: string; team: Team }
  | { op: "leader"; member: string }
  | { op: "shuffle" }
  | { op: "kick"; member: string }
  | { op: "game"; game: GameId }
  | { op: "settings"; settings: unknown }
  | { op: "start" }
  | { op: "lobby" }
  | { op: "skip" }
  | { op: "chat"; text: string }
  | { op: "play"; action: PlayAction };

export type RoomError = "gone" | "full" | "name" | "busy" | "denied";

/** Credentials of this phone in one room, kept in its own browser. */
export interface RoomPass {
  id: string;
  token: string;
}

/* ───────── Rules both sides agree on ───────── */

/** No vowels, L or digits: easy to read out over a call, and never a rude word. */
export const CODE_LETTERS = "BCDFGHJKMNPQRSTVWXYZ";
export const CODE_LENGTH = 4;

export function cleanCode(raw: string): string {
  return [...raw.toUpperCase()].filter((c) => CODE_LETTERS.includes(c)).join("").slice(0, CODE_LENGTH);
}

/** A phone that looked away for a moment still counts as present. */
export const AWAY_GRACE = 12_000;

export function isAway(member: Pick<RoomMember, "away">, now: number): boolean {
  return member.away > 0 && now - member.away > AWAY_GRACE;
}

/** The first member still in front of their screen runs the room. */
export function hostOf<T extends RoomMember>(members: T[], now: number): T | undefined {
  return members.find((m) => !isAway(m, now)) ?? members[0];
}

/** After this long without a move, anyone may pass over the player everyone waits for. */
export const STALL_AFTER = 120_000;

export const CHAT_LENGTH = 160;
