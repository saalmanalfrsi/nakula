/**
 * The four games as they run in a room. Everything here is pure: the same
 * engines as on one phone, plus who may do what and who may see what.
 */

import { freshPick } from "@/lib/games/fresh";
import {
  cipherReducer,
  createCipher,
  currentEncoder,
  DEFAULT_CIPHER_SETTINGS,
  isValidCode,
  publicCipher,
  type CipherSettings,
  type CipherState,
} from "@/lib/games/cipher/engine";
import {
  CLUE_TIME_STEP,
  createGame,
  DEFAULT_CB_SETTINGS,
  MAX_CLUE_SECONDS,
  publicBoard,
  reducer as cbReducer,
  remaining,
  totalFor,
  type CbSettings,
  type CbState,
} from "@/lib/games/codebreakers/engine";
import {
  aliveOrder,
  createImpostor,
  DEFAULT_IMP_SETTINGS,
  impReducer,
  publicImp,
  sameWord,
  secretFor,
  type ImpSettings,
  type ImpState,
} from "@/lib/games/impostor/engine";
import { CATEGORIES, CATEGORY_LABELS, PAIRS_BY_LANG, type ImpostorCategory } from "@/lib/games/impostor/words";
import { createResonance, currentSeer, DEFAULT_RES_SETTINGS, publicRes, resReducer, type ResSettings, type ResState } from "@/lib/games/resonance/engine";
import { SPECTRA_BY_LANG } from "@/lib/games/resonance/spectra";
import { otherTeam, type Team } from "@/lib/games/teams";
import { SIGILS_BY_LANG, WORD_DECKS_BY_LANG } from "@/lib/games/words";
import type { GameId } from "@/lib/games/registry";
import { pick, type Rng } from "@/lib/random";
import { DEFAULT_KIT_SETTINGS, SEATS, TURN_CLOCKS, type KitSettings } from "@/lib/games/kitsune/engine";
import { moveKitsune, seatKitsune, viewKitsune } from "./kitsune";
import type { Guess, Play, PlayAction, PlayView, Room, RoomMember, SettingsOf } from "./types";

/** Cards dealt per Resonance match. */
const DECK_SIZE = 30;

/* ───────── Settings ───────── */

const oneOf = <T>(value: unknown, allowed: readonly T[], fallback: T): T => (allowed.includes(value as T) ? (value as T) : fallback);

const CLOCKS = [0, 60, 90, 120, 180] as const;

/** Settings come from a phone, so only known values get through. */
export function cleanSettings(game: GameId, raw: unknown): SettingsOf[GameId] {
  const v = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  switch (game) {
    case "codebreakers":
      return {
        difficulty: oneOf(v.difficulty, ["easy", "normal", "hard"], DEFAULT_CB_SETTINGS.difficulty),
        boardSize: oneOf(v.boardSize, [20, 25], DEFAULT_CB_SETTINGS.boardSize),
        timer: oneOf(v.timer, CLOCKS, DEFAULT_CB_SETTINGS.timer),
        clueTimer: oneOf(v.clueTimer, CLOCKS, DEFAULT_CB_SETTINGS.clueTimer),
        startingTeam: oneOf(v.startingTeam, ["random", "red", "blue"], DEFAULT_CB_SETTINGS.startingTeam),
      } satisfies CbSettings;
    case "cipher":
      return {
        maxRounds: oneOf(v.maxRounds, [6, 8, 10], DEFAULT_CIPHER_SETTINGS.maxRounds),
        interceptFrom: oneOf(v.interceptFrom, [1, 2], DEFAULT_CIPHER_SETTINGS.interceptFrom),
      } satisfies CipherSettings;
    case "impostor":
      return {
        mode: oneOf(v.mode, ["twin", "blind"], DEFAULT_IMP_SETTINGS.mode),
        impostors: oneOf(v.impostors, [1, 2], DEFAULT_IMP_SETTINGS.impostors),
        category: oneOf(v.category, ["random", ...CATEGORIES], DEFAULT_IMP_SETTINGS.category),
        // Nobody can point at each other from afar.
        voteMode: "secret",
        lastGuess: oneOf(v.lastGuess, [true, false], DEFAULT_IMP_SETTINGS.lastGuess),
      } satisfies ImpSettings;
    case "resonance":
      return {
        goal: oneOf(v.goal, [7, 10, 15], DEFAULT_RES_SETTINGS.goal),
        rivalCall: oneOf(v.rivalCall, [true, false], DEFAULT_RES_SETTINGS.rivalCall),
      } satisfies ResSettings;
    case "kitsune":
      return {
        seats: oneOf(v.seats, SEATS, DEFAULT_KIT_SETTINGS.seats),
        timer: oneOf(v.timer, TURN_CLOCKS, DEFAULT_KIT_SETTINGS.timer),
        stack: oneOf(v.stack, [true, false], DEFAULT_KIT_SETTINGS.stack),
      } satisfies KitSettings;
  }
}

/* ───────── Start ───────── */

export interface Dealt {
  play: Play;
  recent: Room["recent"];
}

/** Deals a new game to everyone in the room. The caller has checked the teams. */
export function deal(room: Room, rng: Rng, now: number): Dealt {
  const { lang, members } = room;
  const recent = { ...room.recent };
  const fresh = <T>(bucket: string, pool: readonly T[], count: number, keyOf: (item: T) => string = String): T[] => {
    const drawn = freshPick(pool, recent[bucket] ?? [], count, rng, keyOf);
    recent[bucket] = drawn.recent;
    return drawn.picked;
  };
  const seats = members.map(({ id, name, team }) => ({ id, name, team }));

  switch (room.game) {
    case "codebreakers": {
      const settings = room.settings as CbSettings;
      const words = fresh(`cb:${settings.difficulty}`, WORD_DECKS_BY_LANG[lang][settings.difficulty], settings.boardSize);
      const players = members.map(({ id, name, team, leader }) => ({ id, name, team, role: leader ? ("spymaster" as const) : ("guesser" as const) }));
      return { play: openKey(createGame({ players, settings, words, rng, now }), now), recent };
    }
    case "cipher": {
      const words = fresh("cipher", SIGILS_BY_LANG[lang], 8);
      let state = createCipher({ players: seats, settings: room.settings as CipherSettings, words, rng, now });
      // Every phone shows its team's words all along, so nobody has to gather round first.
      state = cipherReducer(cipherReducer(state, { type: "wordsSeen" }), { type: "wordsSeen" });
      return { play: { game: "cipher", state: cipherReducer(state, { type: "openEncode", rng }), draft: BLANK }, recent };
    }
    case "impostor": {
      const settings = room.settings as ImpSettings;
      const category: ImpostorCategory = settings.category === "random" ? pick(CATEGORIES, rng) : settings.category;
      const [pair] = fresh(`imp:${category}`, PAIRS_BY_LANG[lang][category], 1, (p) => p.join("|"));
      const state = createImpostor({
        players: members.map(({ id, name }) => ({ id, name })),
        settings,
        deal: { category, categoryLabel: CATEGORY_LABELS[lang][category], pair },
        rng,
        now,
      });
      return { play: { game: "impostor", state: { ...state, phase: { kind: "clues", index: 0 } } }, recent };
    }
    case "resonance": {
      const spectra = fresh("res", SPECTRA_BY_LANG[lang], DECK_SIZE, (s) => `${s.left}|${s.right}`);
      const state = createResonance({ players: seats, settings: room.settings as ResSettings, spectra, rng, now });
      return { play: { game: "resonance", state: resReducer(state, { type: "openSeer" }) }, recent };
    }
    case "kitsune":
      return { play: seatKitsune(room, rng, now), recent };
  }
}

const BLANK: Guess = [null, null, null];

const after = (now: number, seconds: number) => (seconds > 0 ? now + seconds * 1000 : null);

/** Puts the Spymaster on turn and starts the clue clock. */
function openKey(state: CbState, now: number): Play {
  const open = { ...cbReducer(state, { type: "openKey" }), timeLeft: null };
  return { game: "codebreakers", state: open, marks: {}, deadline: after(now, open.settings.clueTimer) };
}

/* ───────── Moves ───────── */

export interface Mover {
  id: string;
  host: boolean;
  now: number;
  rng: Rng;
  /** Everyone in the room, to know whose phone is gone. */
  members: RoomMember[];
}

/** Who is on which side. Players who joined late only watch. */
function sideOf(state: { players: { id: string; team: Team }[] }, id: string): Team | null {
  return state.players.find((p) => p.id === id)?.team ?? null;
}

/** Applies a move, or returns null when this player may not make it now. */
export function act(play: Play, by: Mover, a: PlayAction): Play | null {
  switch (play.game) {
    case "codebreakers":
      return moveCb(play, by, a);
    case "cipher":
      return moveCipher(play, by, a);
    case "impostor":
      return moveImp(play, by, a);
    case "resonance":
      return moveRes(play, by, a);
    case "kitsune":
      return moveKitsune(play, by, a);
  }
}

type CbPlay = Extract<Play, { game: "codebreakers" }>;
type CipherPlay = Extract<Play, { game: "cipher" }>;
type ImpPlay = Extract<Play, { game: "impostor" }>;
type ResPlay = Extract<Play, { game: "resonance" }>;

function moveCb(play: CbPlay, by: Mover, a: PlayAction): Play | null {
  const { state } = play;
  const phase = state.phase.kind;
  const me = state.players.find((p) => p.id === by.id);
  const onTurn = me?.team === state.currentTeam;
  const put = (next: CbState): Play | null => {
    if (next === state) return null;
    const open = next.phase.kind === "guessing";
    return { ...play, state: { ...next, timeLeft: null }, marks: open ? play.marks : {}, deadline: open ? play.deadline : null };
  };

  switch (a.type) {
    case "clue": {
      if (phase !== "spymaster" || !onTurn || me?.role !== "spymaster") return null;
      const next = cbReducer(state, { type: "giveClue", word: String(a.text), count: Number(a.count) || 0 });
      const put1 = put(next);
      return put1 && put1.game === "codebreakers" ? { ...put1, marks: {}, deadline: after(by.now, state.settings.timer) } : null;
    }
    case "moreTime": {
      if (phase !== "spymaster" || !onTurn || me?.role !== "spymaster" || play.deadline == null) return null;
      const most = by.now + MAX_CLUE_SECONDS * 1000;
      return { ...play, deadline: Math.min(most, Math.max(play.deadline, by.now) + CLUE_TIME_STEP * 1000) };
    }
    case "timeout":
      // Any phone may report it; the server's clock decides. A little slack covers rounding.
      return play.deadline != null && by.now >= play.deadline - 300 ? put(cbReducer(state, { type: "timeUp" })) : null;
    case "mark": {
      if (phase !== "guessing" || !onTurn || me?.role !== "guesser") return null;
      const marks = { ...play.marks };
      if (a.index == null) delete marks[by.id];
      else if (Number.isInteger(a.index) && a.index >= 0 && a.index < state.words.length && !state.revealed[a.index]) marks[by.id] = a.index;
      else return null;
      return { ...play, marks };
    }
    case "open": {
      if (phase !== "guessing" || !onTurn || me?.role !== "guesser") return null;
      const done = put(cbReducer(state, { type: "guess", index: Number(a.index), now: by.now }));
      if (!done || done.game !== "codebreakers") return null;
      // Fingers on the opened card move off it.
      const marks = Object.fromEntries(Object.entries(done.marks).filter(([, i]) => i !== a.index));
      return { ...done, marks };
    }
    case "endTurn":
      return onTurn && me?.role === "guesser" ? put(cbReducer(state, { type: "endTurn" })) : null;
    case "next":
      return by.host && phase === "turnEnd" ? openKey(cbReducer(state, { type: "nextTurn" }), by.now) : null;
    default:
      return null;
  }
}

/** The team that is picking digits right now. */
export function pickingTeam(state: Pick<CipherState, "phase" | "currentTeam">): Team | null {
  if (state.phase.kind === "intercept") return otherTeam(state.currentTeam);
  return state.phase.kind === "decode" ? state.currentTeam : null;
}

function cleanGuess(raw: unknown): Guess | null {
  if (!Array.isArray(raw) || raw.length !== 3) return null;
  const guess = raw.map((d) => (d === 1 || d === 2 || d === 3 || d === 4 ? d : null));
  const set = guess.filter((d) => d != null);
  return new Set(set).size === set.length ? guess : null;
}

function moveCipher(play: CipherPlay, by: Mover, a: PlayAction): Play | null {
  const { state } = play;
  const side = sideOf(state, by.id);
  const encoder = currentEncoder(state).id;
  const picks = side != null && side === pickingTeam(state) && by.id !== encoder;
  const put = (next: CipherState): Play | null => (next === state ? null : { game: "cipher", state: next, draft: BLANK });

  switch (a.type) {
    case "clues": {
      if (by.id !== encoder || !Array.isArray(a.clues)) return null;
      const clues = a.clues.map(String);
      const words = state.teams[state.currentTeam].words;
      if (clues.some((c) => c.toUpperCase().split(/\s+/).some((w) => words.includes(w)))) return null;
      return put(cipherReducer(state, { type: "submitClues", clues }));
    }
    case "draft": {
      const draft = cleanGuess(a.guess);
      return picks && draft ? { ...play, draft } : null;
    }
    case "lock": {
      const guess = cleanGuess(a.guess);
      if (!picks || !guess || !isValidCode(guess as number[])) return null;
      return put(cipherReducer(state, { type: state.phase.kind === "intercept" ? "intercept" : "decode", guess: guess as number[] }));
    }
    case "next": {
      if (!by.host || state.phase.kind !== "reveal") return null;
      const next = cipherReducer(state, { type: "continue", now: by.now });
      return put(cipherReducer(next, { type: "openEncode", rng: by.rng }));
    }
    default:
      return null;
  }
}

function moveImp(play: ImpPlay, by: Mover, a: PlayAction): Play | null {
  const { state } = play;
  const { phase } = state;
  const put = (next: ImpState): Play | null => (next === state ? null : { game: "impostor", state: next });
  switch (a.type) {
    case "clue": {
      const text = String(a.text).trim();
      if (phase.kind === "lastGuess") {
        if (by.id !== phase.impostorId || !text) return null;
        return put(impReducer(state, { type: "lastGuess", correct: sameWord(text, state.civilianWord), now: by.now }));
      }
      if (phase.kind !== "clues" || aliveOrder(state)[phase.index] !== by.id || !text) return null;
      return put(impReducer(state, { type: "submitClue", text }));
    }
    case "moreClues":
      return by.host ? put(impReducer(state, { type: "moreClues" })) : null;
    case "startVote":
      return by.host ? put(impReducer(state, { type: "startVote" })) : null;
    case "ballot":
      return state.votes[by.id] ? null : put(impReducer(state, { type: "ballot", voterId: by.id, targetId: String(a.target) }));
    case "next":
      return by.host ? put(impReducer(state, { type: "resolveTally", now: by.now })) : null;
    default:
      return null;
  }
}

function moveRes(play: ResPlay, by: Mover, a: PlayAction): Play | null {
  const { state } = play;
  const phase = state.phase.kind;
  const side = sideOf(state, by.id);
  const seer = currentSeer(state).id;
  const turns = side === state.currentTeam && by.id !== seer;
  const put = (next: ResState): Play | null => (next === state ? null : { game: "resonance", state: next });
  const dial = (raw: unknown) => (typeof raw === "number" && Number.isFinite(raw) ? Math.round(raw * 10) / 10 : state.dial);
  switch (a.type) {
    case "clue":
      return by.id === seer ? put(resReducer(state, { type: "giveClue", clue: String(a.text) })) : null;
    case "redraw":
      return by.id === seer ? put(resReducer(state, { type: "redraw", rng: by.rng })) : null;
    case "dial":
      return turns ? put(resReducer(state, { type: "setDial", value: dial(a.value) })) : null;
    case "lockDial":
      return turns && phase === "guess" ? put(resReducer(resReducer(state, { type: "setDial", value: dial(a.value) }), { type: "lockDial" })) : null;
    case "call":
      return side != null && side !== state.currentTeam ? put(resReducer(state, { type: "rivalCall", call: a.side === "left" || a.side === "right" ? a.side : null })) : null;
    case "next": {
      if (!by.host || phase !== "reveal") return null;
      return put(resReducer(resReducer(state, { type: "continue", rng: by.rng, now: by.now }), { type: "openSeer" }));
    }
    default:
      return null;
  }
}

/* ───────── Passing over someone who is gone ───────── */

/** Moves the game on without the player everyone is waiting for. */
export function skip(play: Play, { now, rng }: Mover): Play | null {
  switch (play.game) {
    case "codebreakers": {
      const next = cbReducer(play.state, { type: "timeUp" });
      return next === play.state ? null : { ...play, state: { ...next, timeLeft: null }, marks: {}, deadline: null };
    }
    case "cipher": {
      const { state } = play;
      const kind = state.phase.kind;
      if (kind === "encode") return { ...play, state: cipherReducer(state, { type: "nextEncoder", rng }) };
      if (kind === "intercept" || kind === "decode") return { game: "cipher", state: cipherReducer(state, { type: kind, guess: null }), draft: BLANK };
      return null;
    }
    case "impostor": {
      const { state } = play;
      const kind = state.phase.kind;
      if (kind === "clues") return { ...play, state: impReducer(state, { type: "submitClue", text: "" }) };
      if (kind === "vote") return { ...play, state: impReducer(state, { type: "closeVote" }) };
      if (kind === "lastGuess") return { ...play, state: impReducer(state, { type: "lastGuess", correct: false, now }) };
      return null;
    }
    case "resonance": {
      const { state } = play;
      const kind = state.phase.kind;
      if (kind === "seer") return { ...play, state: resReducer(state, { type: "nextSeer", rng }) };
      if (kind === "guess") return { ...play, state: resReducer(state, { type: "lockDial" }) };
      if (kind === "rival") return { ...play, state: resReducer(state, { type: "rivalCall", call: null }) };
      return null;
    }
    case "kitsune":
      // Its own clock moves every turn on.
      return null;
  }
}

/** Names the current step. It changes exactly when everyone has to look at something new. */
export function stepOf(play: Play | null): string {
  if (!play) return "lobby";
  if (play.game === "kitsune") return [play.game, play.state.id, play.state.phase.kind, play.state.n].join(":");
  const { state } = play;
  const turn = "turn" in state ? state.turn : state.round;
  const at = "index" in state.phase ? state.phase.index : "";
  const who = play.game === "cipher" ? `${play.state.currentTeam}${play.state.teams[play.state.currentTeam].encoderCursor}` : play.game === "resonance" ? play.state.seerCursor[play.state.currentTeam] : "";
  return [play.game, state.id, turn, state.phase.kind, at, who].join(":");
}

/* ───────── What each phone may see ───────── */

export function viewOf(play: Play, me: string, members: RoomMember[] = []): PlayView {
  const over = play.state.phase.kind === "over";
  switch (play.game) {
    case "codebreakers": {
      const { state } = play;
      const { key, words, revealed, ...rest } = state;
      void key;
      void words;
      void revealed;
      const spymaster = state.players.some((p) => p.id === me && p.role === "spymaster");
      return {
        game: "codebreakers",
        pub: {
          ...rest,
          cards: publicBoard(state),
          remaining: { red: remaining(state, "red"), blue: remaining(state, "blue") },
          totals: { red: totalFor(state, "red"), blue: totalFor(state, "blue") },
        },
        full: spymaster || over ? state : null,
        marks: play.marks,
        deadline: play.deadline,
      };
    }
    case "cipher": {
      const { state } = play;
      const side = sideOf(state, me);
      const encoder = currentEncoder(state).id === me;
      return {
        game: "cipher",
        pub: publicCipher(state),
        full: over ? state : null,
        words: side ? state.teams[side].words : null,
        code: encoder && !over ? state.code : null,
        draft: side != null && side === pickingTeam(state) ? play.draft : null,
      };
    }
    case "impostor": {
      const { state } = play;
      return {
        game: "impostor",
        pub: publicImp(state),
        full: over ? state : null,
        secret: state.players.some((p) => p.id === me) ? secretFor(state, me) : null,
        voted: state.phase.kind === "vote" ? Object.keys(state.votes) : [],
        ballot: state.votes[me] ?? null,
      };
    }
    case "resonance": {
      const { state } = play;
      const { spectra, deck, ...rest } = publicRes(state);
      void spectra;
      void deck;
      const seer = currentSeer(state).id === me;
      return { game: "resonance", pub: rest, full: over ? { ...state, spectra: undefined, deck: [] } : null, target: seer && !over ? state.target : null };
    }
    case "kitsune":
      return viewKitsune(play, me, members);
  }
}

/** Someone who holds the secret their own team is guessing must not write to them. */
export function mayTalk(play: Play | null, me: string): boolean {
  if (!play || play.state.phase.kind === "over") return true;
  switch (play.game) {
    case "codebreakers":
      return !play.state.players.some((p) => p.id === me && p.role === "spymaster");
    case "cipher":
      return play.state.phase.kind === "reveal" || currentEncoder(play.state).id !== me;
    case "resonance":
      return play.state.phase.kind === "reveal" || currentSeer(play.state).id !== me;
    case "impostor":
    case "kitsune":
      return true;
  }
}
