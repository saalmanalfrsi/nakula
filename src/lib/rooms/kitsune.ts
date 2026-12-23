/**
 * KITSUNE as it runs in a room: seats, the wait for players, and the seats
 * the server plays itself.
 *
 * A table is never short of people. When the room has fewer players than
 * seats, others sit down one by one before the deal, and a player who leaves
 * in the middle of a game keeps their seat, played on by the table. Those
 * seats are played by `botMove`, which only sees its own hand and the public
 * table. Which seats they are, who is about to sit down and what they will do
 * next stays on the server: phones receive none of it.
 *
 * The server has no clock of its own. Every view carries `wake`, the moment
 * something is due, and phones nudge the server then. A nudge does one thing
 * at most, so two phones nudging together cannot play a card twice.
 */

import { botMove, catchDelay, lateBellDelay, thinkTime, type BotMove, type BotSight } from "@/lib/games/kitsune/bot";
import {
  COLORS,
  dealKitsune,
  kitReducer,
  onTurn,
  openTable,
  publicKit,
  sortHand,
  type Card,
  type Color,
  type KitPlayer,
  type KitSettings,
  type KitState,
} from "@/lib/games/kitsune/engine";
import { SEAT_NAMES } from "@/lib/games/kitsune/names";
import { pick, uid, type Rng } from "@/lib/random";
import { AWAY_GRACE, isAway, type PlayAction, type Room, type RoomMember } from "./types";

/** Masks at the table, as drawn in the mask shop. */
export const KIT_MASKS = 5;

/** The most players at one table. Anyone beyond watches. */
export const MAX_SEATS = 8;

type Plan = { at: number; by: string } & ({ kind: "turn"; move: BotMove } | { kind: "catch" } | { kind: "bell" });

export interface KitTable {
  /** SECRET: seats the server plays. */
  bots: string[];
  /** SECRET: players who left during the game. Their seat is played on, but never sits down again. */
  left: string[];
  /** SECRET: who sits down next, and when. */
  coming: { at: number; player: KitPlayer }[];
  /** SECRET: what those seats do next, and when. */
  plans: Plan[];
  /** When the cards go out, once every seat is taken. */
  dealAt: number | null;
}

export interface KitPlay {
  game: "kitsune";
  state: KitState;
  table: KitTable;
}

export interface KitView {
  game: "kitsune";
  pub: ReturnType<typeof publicKit>;
  /** My cards, or null for someone who only watches. */
  hand: Card[] | null;
  /** The card I drew last, shown as new in my hand. */
  drew: number | null;
  /** Every hand, once the game is over. */
  full: Record<string, Card[]> | null;
  /** Seats at the table, taken or not. */
  size: number;
  /** When the server expects a nudge. */
  wake: number | null;
}

/** A player whose phone is gone only gets this long on their turn. */
const AWAY_TURN = 4000;

/** Between the last player sitting down and the deal. */
const SETTLE = 1600;

const between = (rng: Rng, low: number, high: number) => Math.round(low + rng() * (high - low));

/* ───────── Seating ───────── */

/** The mask worn least so far, so neighbors rarely look alike. */
function freeMask(taken: KitPlayer[], rng: Rng): number {
  const uses = Array.from({ length: KIT_MASKS }, (_, i) => ({ i, n: taken.filter((p) => p.mask === i).length + rng() * 0.5 }));
  return uses.sort((a, b) => a.n - b.n)[0].i;
}

/** Someone new for an empty seat, with a name nobody at the table has. */
function stranger(room: Pick<Room, "lang">, taken: KitPlayer[], rng: Rng): KitPlayer {
  const used = new Set(taken.map((p) => p.name.toLowerCase()));
  const pool = SEAT_NAMES[room.lang].filter((n) => !used.has(n.toLowerCase()));
  return { id: uid(rng, 10), name: pick(pool, rng), mask: freeMask(taken, rng) };
}

/** Empty seats fill one at a time, a few seconds apart, the way people trickle in. */
function schedule(room: Pick<Room, "lang">, taken: KitPlayer[], count: number, from: number, rng: Rng): KitTable["coming"] {
  const coming: KitTable["coming"] = [];
  let at = from;
  for (let i = 0; i < count; i++) {
    at += i === 0 ? between(rng, 1800, 4200) : between(rng, 1200, 4800);
    const player = stranger(room, [...taken, ...coming.map((c) => c.player)], rng);
    coming.push({ at, player });
  }
  return coming;
}

/**
 * Sets the table for a new game. Everyone in the room sits down, players the
 * table played last time may stay for another, and strangers fill the rest.
 */
export function seatKitsune(room: Room, rng: Rng, now: number): KitPlay {
  const settings = room.settings as KitSettings;
  const last = room.play?.game === "kitsune" ? room.play : null;
  const humans: KitPlayer[] = [];
  // A phone that has been gone a while watches from the side instead of holding up every turn.
  const here = room.members.filter((m, i) => i === 0 || !isAway(m, now));
  for (const m of here.slice(0, MAX_SEATS)) {
    const before = last?.state.players.find((p) => p.id === m.id);
    humans.push({ id: m.id, name: m.name, mask: before?.mask ?? freeMask(humans, rng) });
  }
  const size = Math.min(MAX_SEATS, Math.max(settings.seats, humans.length));
  // Most of the table stays for another round; some get up and go.
  const stay = (last?.state.players ?? []).filter(
    (p) => last?.table.bots.includes(p.id) && !last.table.left.includes(p.id) && rng() < 0.65 && !humans.some((h) => h.name.toLowerCase() === p.name.toLowerCase()),
  );
  const seated = [...humans, ...stay.slice(0, size - humans.length)];
  const coming = schedule(room, seated, size - seated.length, now, rng);
  const state = openTable({ players: seated, settings, now, rng });
  return {
    game: "kitsune",
    state,
    table: { bots: seated.filter((p) => !humans.includes(p)).map((p) => p.id), left: [], coming, plans: [], dealAt: coming.length ? null : now + SETTLE },
  };
}

/** A player who came into the room while the table is filling takes the next free seat. */
export function kitJoin(play: KitPlay, member: Pick<RoomMember, "id" | "name">, rng: Rng, now: number): KitPlay {
  const { state, table } = play;
  if (state.phase.kind !== "seating" || !table.coming.length || state.players.some((p) => p.id === member.id)) return play;
  const player = { id: member.id, name: member.name, mask: freeMask(state.players, rng) };
  const coming = table.coming.slice(0, -1);
  return {
    ...play,
    state: kitReducer(state, { type: "sit", player }),
    table: { ...table, coming, dealAt: coming.length ? null : now + SETTLE },
  };
}

/** Whether someone arriving now would still get a seat. */
export const hasSeat = (play: KitPlay) => play.state.phase.kind === "seating" && play.table.coming.length > 0;

/**
 * A player left the room. Before the deal their seat goes to someone else;
 * during a game the table plays it on, so nobody else's game breaks.
 */
export function kitLeave(play: KitPlay, room: Pick<Room, "lang">, id: string, rng: Rng, now: number): KitPlay {
  const { state, table } = play;
  if (!state.players.some((p) => p.id === id)) return play;
  if (state.phase.kind === "seating") {
    const left = kitReducer(state, { type: "stand", id });
    const extra = schedule(room, [...left.players, ...table.coming.map((c) => c.player)], 1, table.coming.at(-1)?.at ?? now, rng);
    return { ...play, state: left, table: { ...table, coming: [...table.coming, ...extra], dealAt: null } };
  }
  if (state.phase.kind !== "play" || table.bots.includes(id)) return play;
  return replan(play, { ...play, table: { ...table, bots: [...table.bots, id], left: [...table.left, id] } }, rng, now, true);
}

/* ───────── The seats the table plays ───────── */

/** Exactly what a person in this seat could see. */
function sightOf(state: KitState, id: string): BotSight {
  return { me: id, hand: state.hands[id] ?? [], table: publicKit(state) };
}

/** Decides what the table's seats do next after a change. */
function replan(before: KitPlay, after: KitPlay, rng: Rng, now: number, force = false): KitPlay {
  const { state, table } = after;
  if (!force && state.n === before.state.n) return after;
  if (state.phase.kind !== "play") return { ...after, table: { ...table, plans: [] } };

  let plans = table.plans.filter((p) => p.kind !== "turn" && state.open != null);
  const seat = onTurn(state);
  if (seat && table.bots.includes(seat.id)) {
    const sight = sightOf(state, seat.id);
    const move = botMove(sight, rng);
    plans.push({ kind: "turn", by: seat.id, move, at: now + thinkTime(sight, move, state.settings.timer, rng) });
  }
  if (state.open && state.open !== before.state.open) {
    plans = plans.filter((p) => p.kind === "turn");
    for (const id of table.bots) {
      if (id === state.open) {
        const late = lateBellDelay(rng);
        if (late != null) plans.push({ kind: "bell", by: id, at: now + late });
      } else {
        const notice = catchDelay(rng);
        if (notice != null) plans.push({ kind: "catch", by: id, at: now + notice });
      }
    }
  }
  return { ...after, table: { ...table, plans } };
}

/** What a seat played by the table does when its plan comes due. */
function carryOut(state: KitState, plan: Plan, rng: Rng, now: number): KitState {
  switch (plan.kind) {
    case "catch":
      return kitReducer(state, { type: "catch", by: plan.by, rng });
    case "bell":
      return kitReducer(state, { type: "bell", by: plan.by });
    case "turn": {
      if (onTurn(state)?.id !== plan.by) return state;
      const { move } = plan;
      if (move.type === "play") {
        const rung = move.bell ? kitReducer(state, { type: "bell", by: plan.by }) : state;
        const played = kitReducer(rung, { type: "play", by: plan.by, card: move.card, color: move.color, target: move.target, now, rng });
        if (played !== rung) return played;
      }
      if (move.type === "keep") {
        const kept = kitReducer(state, { type: "keep", by: plan.by, now });
        if (kept !== state) return kept;
      }
      // A plan the table no longer allows falls back on drawing, which always moves the game on.
      return kitReducer(state, { type: "draw", by: plan.by, now, rng });
    }
  }
}

/** When the player on turn runs out of time, sooner if their phone is gone. */
function turnEnds(play: KitPlay, members: RoomMember[]): number | null {
  const { state, table } = play;
  const seat = onTurn(state);
  if (state.phase.kind !== "play" || !seat || table.bots.includes(seat.id)) return null;
  const end = state.turnAt + state.settings.timer * 1000;
  const member = members.find((m) => m.id === seat.id);
  if (!member) return Math.min(end, state.turnAt + AWAY_TURN);
  return member.away ? Math.min(end, Math.max(state.turnAt + AWAY_TURN, member.away + AWAY_GRACE + 100)) : end;
}

/** The next moment something is due at this table. */
export function wakeOf(play: KitPlay, members: RoomMember[]): number | null {
  const { state, table } = play;
  if (state.phase.kind === "seating") return table.coming[0]?.at ?? table.dealAt;
  const times = table.plans.map((p) => p.at);
  const end = turnEnds(play, members);
  if (end != null) times.push(end);
  return times.length ? Math.min(...times) : null;
}

/** Does the one thing that is due, if any. Null when nothing is. */
function advance(play: KitPlay, members: RoomMember[], rng: Rng, now: number): KitPlay | null {
  const { state, table } = play;
  if (state.phase.kind === "seating") {
    const next = table.coming[0];
    if (next && next.at <= now) {
      const coming = table.coming.slice(1);
      const bots = [...table.bots, next.player.id];
      return { ...play, state: kitReducer(state, { type: "sit", player: next.player }), table: { ...table, bots, coming, dealAt: coming.length ? null : now + SETTLE } };
    }
    if (!next && table.dealAt != null && table.dealAt <= now && state.players.length >= 2) {
      return replan(play, { ...play, state: dealKitsune(state, rng, now), table: { ...table, dealAt: null } }, rng, now, true);
    }
    return null;
  }
  if (state.phase.kind !== "play") return null;

  const due = table.plans.filter((p) => p.at <= now).sort((a, b) => a.at - b.at)[0];
  const end = turnEnds(play, members);
  if (end != null && end <= now && (!due || end <= due.at)) {
    return replan(play, { ...play, state: kitReducer(state, { type: "timeout", now, rng }) }, rng, now, true);
  }
  if (!due) return null;
  const rest = { ...table, plans: table.plans.filter((p) => p !== due) };
  const next = carryOut(state, due, rng, now);
  return replan({ ...play, table: rest }, { ...play, state: next, table: rest }, rng, now, next.n !== state.n);
}

/* ───────── Moves from phones ───────── */

export interface KitMover {
  id: string;
  now: number;
  rng: Rng;
  members: RoomMember[];
}

export function moveKitsune(play: KitPlay, by: KitMover, a: PlayAction): KitPlay | null {
  const { id, now, rng } = by;
  const { state } = play;
  const put = (next: KitState) => (next === state ? null : replan(play, { ...play, state: next }, rng, now));
  switch (a.type) {
    case "nudge":
      return advance(play, by.members, rng, now);
    case "card": {
      const color = COLORS.includes(a.color as Color) ? (a.color as Color) : undefined;
      const target = typeof a.target === "string" ? a.target : undefined;
      return put(kitReducer(state, { type: "play", by: id, card: Number(a.card), color, target, now, rng }));
    }
    case "draw":
      return put(kitReducer(state, { type: "draw", by: id, now, rng }));
    case "keep":
      return put(kitReducer(state, { type: "keep", by: id, now }));
    case "bell":
      return put(kitReducer(state, { type: "bell", by: id }));
    case "catch":
      return put(kitReducer(state, { type: "catch", by: id, rng }));
    default:
      return null;
  }
}

/* ───────── What each phone may see ───────── */

export function viewKitsune(play: KitPlay, me: string, members: RoomMember[]): KitView {
  const { state, table } = play;
  const over = state.phase.kind === "over";
  const mine = state.players.some((p) => p.id === me);
  return {
    game: "kitsune",
    pub: publicKit(state),
    hand: mine && state.phase.kind !== "seating" ? sortHand(state.hands[me] ?? []) : null,
    drew: onTurn(state)?.id === me ? state.drew : null,
    full: over ? state.hands : null,
    size: state.players.length + table.coming.length,
    wake: over ? null : wakeOf(play, members),
  };
}
