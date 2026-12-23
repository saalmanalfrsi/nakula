/**
 * KITSUNE game engine: a shedding card game for two to eight players.
 *
 * Match the top card by color or by face. Skip, Turn and +2 bend the turn
 * order, Switch trades hands with a player of your choice, Fireworks makes
 * everyone else draw one, Wave passes every hand on one seat, Fan lays down
 * every number of its color with it and Again gives you another turn. The Fox
 * changes the color and the Fox +4 also makes the next player draw. Whoever
 * empties their hand first wins. Ring the bell as you play your second to
 * last card, or anyone may catch you and you draw two.
 *
 * On your turn you may draw as many cards as you like, one at a time, then
 * play any card that fits or stop.
 *
 * Secrets: every hand, the draw pile and which card the player on turn drew
 * last. Phones only ever receive `publicKit` plus their own hand.
 */

import { shuffle, uid, type Rng } from "@/lib/random";

export const COLORS = ["red", "gold", "green", "blue"] as const;
export type Color = (typeof COLORS)[number];

export type Action = "skip" | "turn" | "plus2" | "switch" | "fireworks" | "wave" | "fan" | "again";
export type Wild = "wild" | "plus4";
export type Face = number | Action | Wild;

export interface Card {
  id: number;
  /** Null for the two Fox cards: they take the color their player names. */
  color: Color | null;
  face: Face;
}

export interface KitSettings {
  /** Seats at the table. Empty ones are filled before the deal. */
  seats: number;
  /** Seconds per turn. */
  timer: number;
  /** A +2 may be answered with another +2 or a +4, passing the whole pile on. */
  stack: boolean;
}

export const SEATS = [2, 3, 4, 5, 6, 7, 8] as const;
export const TURN_CLOCKS = [15, 20, 30, 60] as const;

export const DEFAULT_KIT_SETTINGS: KitSettings = { seats: 4, timer: 20, stack: false };

export const HAND_SIZE = 7;

export interface KitPlayer {
  id: string;
  name: string;
  /** Which mask this player wears at the table. */
  mask: number;
}

export type KitPhase = { kind: "seating" } | { kind: "play" } | { kind: "over"; winner: string; at: number };

/** Something that happened at the table. Played cards are public; drawn ones are not. */
export type KitEvent = { n: number; by: string } & (
  | { kind: "play"; card: Card; color: Color; also?: Card[] }
  | { kind: "draw"; count: number; total?: number }
  | { kind: "take"; count: number }
  | { kind: "keep" }
  | { kind: "skipped" }
  | { kind: "bell" }
  | { kind: "caught"; target: string }
  | { kind: "swap"; target: string }
  | { kind: "fireworks" }
  | { kind: "wave" }
  | { kind: "again" }
  | { kind: "late" }
  | { kind: "sit" }
  | { kind: "stand" }
);

export interface KitState {
  id: string;
  players: KitPlayer[];
  /** SECRET: each player's cards. */
  hands: Record<string, Card[]>;
  /** SECRET: the face down draw pile. */
  deck: Card[];
  /** Played cards, the top one last. */
  pile: Card[];
  /** The color in force. A Fox on top shows the one its player named. */
  color: Color;
  /** Seat index of the player on turn. */
  turn: number;
  dir: 1 | -1;
  /** Cards waiting for the player on turn when +2 and +4 are stacked. */
  pending: number;
  /** SECRET: the card the player on turn drew last, shown to them as new. */
  drew: number | null;
  /** Cards the player on turn has drawn this turn. They may draw on as long as they like, then play or stop. */
  draws: number;
  /** Rang the bell this turn, before playing down to one card. */
  rang: string | null;
  /** Down to one card without ringing: anyone may catch them until the next move. */
  open: string | null;
  /** Counts every event, so screens know when something new happened. */
  n: number;
  log: KitEvent[];
  settings: KitSettings;
  phase: KitPhase;
  startedAt: number;
  /** When the current turn began. */
  turnAt: number;
}

const LOG_KEPT = 8;

/* ───────── Cards ───────── */

export function isWild(card: Card): boolean {
  return card.face === "wild" || card.face === "plus4";
}

/** 128 cards: per color one 0, two of 1 to 9, two each of Skip, Turn and +2, one each of Switch, Fireworks, Wave, Fan and Again; four of each Fox. */
export function buildDeck(): Card[] {
  const cards: Card[] = [];
  const add = (color: Color | null, face: Face) => cards.push({ id: cards.length, color, face });
  for (const color of COLORS) {
    add(color, 0);
    for (let k = 0; k < 2; k++) {
      for (let face = 1; face <= 9; face++) add(color, face);
      add(color, "skip");
      add(color, "turn");
      add(color, "plus2");
    }
    for (const face of ["switch", "fireworks", "wave", "fan", "again"] as const) add(color, face);
  }
  for (let k = 0; k < 4; k++) {
    add(null, "wild");
    add(null, "plus4");
  }
  return cards;
}

/** What a card left in hand costs at the end: its number, 20 for an action, 50 for a Fox. */
export function cardPoints(card: Card): number {
  if (typeof card.face === "number") return card.face;
  return isWild(card) ? 50 : 20;
}

export const handPoints = (hand: Card[]) => hand.reduce((sum, c) => sum + cardPoints(c), 0);

/** Sorted the way people hold them: by color, then by face. Foxes go last. */
export function sortHand(hand: Card[]): Card[] {
  const rank = (c: Card) =>
    (c.color ? COLORS.indexOf(c.color) : 4) * 100 +
    (typeof c.face === "number" ? c.face : { skip: 10, turn: 11, plus2: 12, switch: 13, fireworks: 14, wave: 15, fan: 16, again: 17, wild: 18, plus4: 19 }[c.face]);
  return [...hand].sort((a, b) => rank(a) - rank(b) || a.id - b.id);
}

/* ───────── Setup ───────── */

/** An empty table that players sit down at before the deal. */
export function openTable(input: { players: KitPlayer[]; settings: KitSettings; now: number; rng: Rng }): KitState {
  return {
    id: uid(input.rng),
    players: input.players,
    hands: {},
    deck: [],
    pile: [],
    color: "red",
    turn: 0,
    dir: 1,
    pending: 0,
    drew: null,
    draws: 0,
    rang: null,
    open: null,
    n: 0,
    log: [],
    settings: input.settings,
    phase: { kind: "seating" },
    startedAt: input.now,
    turnAt: input.now,
  };
}

/** Shuffles, deals seven to everyone and turns a number card face up. */
export function dealKitsune(state: KitState, rng: Rng, now: number): KitState {
  const deck = shuffle(buildDeck(), rng);
  const hands: Record<string, Card[]> = {};
  for (const p of state.players) hands[p.id] = deck.splice(0, HAND_SIZE);
  // The game never opens on an action or a Fox.
  const first = deck.findIndex((c) => typeof c.face === "number");
  const [top] = deck.splice(first, 1);
  return {
    ...state,
    hands,
    deck,
    pile: [top],
    color: top.color ?? "red",
    turn: Math.floor(rng() * state.players.length),
    dir: 1,
    pending: 0,
    drew: null,
    draws: 0,
    rang: null,
    open: null,
    phase: { kind: "play" },
    startedAt: now,
    turnAt: now,
  };
}

/* ───────── Reading the table ───────── */

export const topCard = (state: Pick<KitState, "pile">): Card | undefined => state.pile[state.pile.length - 1];

export const onTurn = (state: Pick<KitState, "players" | "turn">): KitPlayer | undefined => state.players[state.turn];

/** The seat that comes `steps` turns from now in the current direction. */
export function seatAfter(state: Pick<KitState, "players" | "turn" | "dir">, steps = 1): number {
  const n = state.players.length;
  return (((state.turn + state.dir * steps) % n) + n) % n;
}

/** The facts a play is judged on. Public, so bots and screens use the same rule. */
export interface TableTop {
  top: Card | undefined;
  color: Color;
  pending: number;
}

/** Whether this card may go on the pile now. `hand` is the whole hand of the player. */
export function canPlay(table: TableTop, hand: Card[], card: Card): boolean {
  const { top, color, pending } = table;
  if (pending > 0) {
    // Only another draw card answers a stacked draw.
    if (top?.face === "plus4") return card.face === "plus4";
    return card.face === "plus2" || card.face === "plus4";
  }
  if (card.face === "wild") return true;
  // The Fox +4 is for when nothing of the color in force is left.
  if (card.face === "plus4") return !hand.some((c) => c.id !== card.id && c.color === color);
  return card.color === color || (top != null && card.face === top.face);
}

export const tableTop = (state: Pick<KitState, "pile" | "color" | "pending">): TableTop => ({ top: topCard(state), color: state.color, pending: state.pending });

export function playable(state: KitState, id: string): Card[] {
  const hand = state.hands[id] ?? [];
  return hand.filter((c) => canPlay(tableTop(state), hand, c));
}

/** Cards that could still be drawn: the draw pile, and the played cards under the top one that would be shuffled in. */
export const drawable = (state: Pick<KitState, "deck" | "pile">) => state.deck.length + Math.max(0, state.pile.length - 1);

/* ───────── Moves ───────── */

export type KitAction =
  | { type: "play"; by: string; card: number; color?: Color; target?: string; now: number; rng: Rng }
  | { type: "draw"; by: string; now: number; rng: Rng }
  | { type: "keep"; by: string; now: number }
  | { type: "bell"; by: string }
  | { type: "catch"; by: string; rng: Rng }
  | { type: "timeout"; now: number; rng: Rng }
  | { type: "sit"; player: KitPlayer }
  | { type: "stand"; id: string };

type Event = KitEvent extends infer E ? (E extends KitEvent ? Omit<E, "n"> : never) : never;

function record(state: KitState, events: Event[]): KitState {
  let n = state.n;
  const log = [...state.log, ...events.map((e) => ({ ...e, n: ++n }) as KitEvent)].slice(-LOG_KEPT);
  return { ...state, n, log };
}

/** Takes cards from the draw pile, shuffling the played cards back in when it runs out. */
function drawCards(state: KitState, id: string, count: number, rng: Rng): { state: KitState; cards: Card[] } {
  let deck = state.deck;
  let pile = state.pile;
  const cards: Card[] = [];
  for (let i = 0; i < count; i++) {
    if (!deck.length && pile.length > 1) {
      deck = shuffle(pile.slice(0, -1), rng);
      pile = pile.slice(-1);
    }
    const card = deck[0];
    if (!card) break;
    deck = deck.slice(1);
    cards.push(card);
  }
  const hands = { ...state.hands, [id]: [...(state.hands[id] ?? []), ...cards] };
  return { state: { ...state, deck, pile, hands }, cards };
}

/** Hands the turn on. The bell and the cards drawn belong to the turn that ends. */
function pass(state: KitState, steps: number, now: number): KitState {
  return { ...state, turn: seatAfter(state, steps), drew: null, draws: 0, rang: null, turnAt: now };
}

/** A move by anyone but the player left open ends the chance to catch them. */
const closeOpen = (state: KitState, by: string): KitState => (state.open && state.open !== by ? { ...state, open: null } : state);

function play(state: KitState, a: Extract<KitAction, { type: "play" }>): KitState {
  const me = onTurn(state);
  if (!me || me.id !== a.by) return state;
  const hand = state.hands[a.by] ?? [];
  const card = hand.find((c) => c.id === a.card);
  if (!card || !canPlay(tableTop(state), hand, card)) return state;
  if (isWild(card) && !COLORS.includes(a.color as Color)) return state;
  // A Fan lays every number of its color down with it.
  const also = card.face === "fan" ? hand.filter((c) => c.id !== card.id && c.color === card.color && typeof c.face === "number") : [];
  const left = hand.filter((c) => c.id !== card.id && !also.includes(c));
  // A Switch names who to trade with, unless it is the last card or only one other player is left.
  const target = card.face === "switch" && left.length ? switchTarget(state, a.by, a.target) : null;
  if (card.face === "switch" && left.length && !target) return state;

  const color = card.color ?? (a.color as Color);
  let next: KitState = {
    ...closeOpen(state, a.by),
    hands: { ...state.hands, [a.by]: left },
    pile: [...state.pile, ...also, card],
    color,
  };
  next = record(next, [also.length ? { kind: "play", by: a.by, card, color, also } : { kind: "play", by: a.by, card, color }]);

  if (!left.length) {
    return { ...next, drew: null, draws: 0, rang: null, open: null, phase: { kind: "over", winner: a.by, at: a.now } };
  }
  // Down to the last card from two without the bell. A Fan that sheds several at once gave no chance to ring, so it is safe.
  if (left.length === 1 && hand.length === 2 && state.rang !== a.by) next = { ...next, open: a.by };

  const count = next.players.length;
  switch (card.face) {
    case "skip":
      return skipNext(next, a.now);
    case "turn":
      next = { ...next, dir: next.dir === 1 ? -1 : 1 };
      // With two players turning around is the same as skipping.
      return count === 2 ? skipNext(next, a.now) : pass(next, 1, a.now);
    case "plus2":
    case "plus4": {
      const add = card.face === "plus2" ? 2 : 4;
      if (next.settings.stack) return pass({ ...next, pending: next.pending + add }, 1, a.now);
      const victim = next.players[seatAfter(next)].id;
      const drawn = drawCards(next, victim, add, a.rng).state;
      return pass(
        record(drawn, [
          { kind: "take", by: victim, count: add },
          { kind: "skipped", by: victim },
        ]),
        2,
        a.now,
      );
    }
    case "switch": {
      // Both players start the new hand fresh: neither can be caught for a card count they did not choose.
      const hands = { ...next.hands, [a.by]: next.hands[target!] ?? [], [target!]: left };
      return pass(record({ ...next, hands, open: null }, [{ kind: "swap", by: a.by, target: target! }]), 1, a.now);
    }
    case "fireworks": {
      let lit = next;
      for (let step = 1; step < count; step++) lit = drawCards(lit, next.players[seatAfter(next, step)].id, 1, a.rng).state;
      return pass(record(lit, [{ kind: "fireworks", by: a.by }]), 1, a.now);
    }
    case "wave": {
      // Every hand moves on one seat the way play goes: you get the hand of whoever plays before you.
      const hands: Record<string, Card[]> = {};
      next.players.forEach((p, i) => {
        hands[next.players[(((i + next.dir) % count) + count) % count].id] = next.hands[p.id] ?? [];
      });
      // Like a Switch, nobody can be caught for a count they did not choose.
      return pass(record({ ...next, hands, open: null }, [{ kind: "wave", by: a.by }]), 1, a.now);
    }
    case "again":
      // The same player goes again, with a fresh clock and a fresh chance to draw.
      return record({ ...next, drew: null, draws: 0, rang: null, turnAt: a.now }, [{ kind: "again", by: a.by }]);
    default:
      return pass(next, 1, a.now);
  }
}

/** Who a Switch trades with: the one named, or the only other player there is. */
function switchTarget(state: KitState, by: string, named: string | undefined): string | null {
  const others = state.players.filter((p) => p.id !== by);
  if (named != null) return others.some((p) => p.id === named) ? named : null;
  return others.length === 1 ? others[0].id : null;
}

function skipNext(state: KitState, now: number): KitState {
  const victim = state.players[seatAfter(state)].id;
  return pass(record(state, [{ kind: "skipped", by: victim }]), 2, now);
}

/**
 * Draws one card, as often in a turn as the player likes, or takes the
 * stacked pile. After drawing they may play any card that fits, or stop.
 */
function draw(state: KitState, by: string, now: number, rng: Rng): KitState {
  const me = onTurn(state);
  if (!me || me.id !== by) return state;
  const open = closeOpen(state, by);
  if (state.pending > 0) {
    const taken = drawCards(open, by, state.pending, rng).state;
    return pass(record({ ...taken, pending: 0 }, [{ kind: "take", by, count: state.pending }]), 1, now);
  }
  const { state: after, cards } = drawCards(open, by, 1, rng);
  // Nothing left anywhere to draw: the turn simply ends.
  if (!cards.length) return pass(record(open, [{ kind: "keep", by }]), 1, now);
  const draws = (state.draws ?? 0) + 1;
  // One line in the log for a whole run of draws.
  const last = after.log.at(-1);
  const log = draws > 1 && last?.kind === "draw" && last.by === by ? after.log.slice(0, -1) : after.log;
  // Each card drawn gives a fresh clock, so taking many is never a race.
  return record({ ...after, log, drew: cards[0].id, draws, turnAt: now }, [{ kind: "draw", by, count: 1, total: draws }]);
}

/** Stops after drawing and ends the turn. Without drawing first that is only allowed when nothing is left to draw. */
function keep(state: KitState, by: string, now: number): KitState {
  const me = onTurn(state);
  if (!me || me.id !== by) return state;
  const stuck = drawable(state) === 0;
  if (!stuck && (state.pending > 0 || !((state.draws ?? 0) > 0))) return state;
  return pass(record({ ...closeOpen(state, by), pending: 0 }, [{ kind: "keep", by }]), 1, now);
}

/** Ringing on turn with two cards announces the last one; ringing late still counts if nobody caught you. */
function bell(state: KitState, by: string): KitState {
  const hand = state.hands[by] ?? [];
  if (state.open === by && hand.length === 1) return record({ ...state, open: null }, [{ kind: "bell", by }]);
  if (onTurn(state)?.id !== by || hand.length !== 2 || state.rang === by) return state;
  return record({ ...state, rang: by }, [{ kind: "bell", by }]);
}

function caught(state: KitState, by: string, rng: Rng): KitState {
  const target = state.open;
  if (!target || target === by || !state.players.some((p) => p.id === by)) return state;
  const drawn = drawCards({ ...state, open: null }, target, 2, rng).state;
  return record(drawn, [{ kind: "caught", by, target }]);
}

/** The clock ran out: a stacked pile is taken, cards already drawn are kept, otherwise one card is drawn. */
function timeout(state: KitState, now: number, rng: Rng): KitState {
  const me = onTurn(state);
  if (!me) return state;
  const late = record(closeOpen(state, me.id), [{ kind: "late", by: me.id }]);
  if ((state.draws ?? 0) > 0) return pass(late, 1, now);
  const drawn = draw(late, me.id, now, rng);
  // A card drawn on a late turn is kept.
  return drawn.draws > 0 ? pass(drawn, 1, now) : drawn;
}

function sit(state: KitState, player: KitPlayer): KitState {
  if (state.phase.kind !== "seating" || state.players.some((p) => p.id === player.id)) return state;
  return record({ ...state, players: [...state.players, player] }, [{ kind: "sit", by: player.id }]);
}

function stand(state: KitState, id: string): KitState {
  if (state.phase.kind !== "seating" || !state.players.some((p) => p.id === id)) return state;
  return record({ ...state, players: state.players.filter((p) => p.id !== id) }, [{ kind: "stand", by: id }]);
}

export function kitReducer(state: KitState, action: KitAction): KitState {
  if (action.type === "sit") return sit(state, action.player);
  if (action.type === "stand") return stand(state, action.id);
  if (state.phase.kind !== "play") return state;
  switch (action.type) {
    case "play":
      return play(state, action);
    case "draw":
      return draw(state, action.by, action.now, action.rng);
    case "keep":
      return keep(state, action.by, action.now);
    case "bell":
      return bell(state, action.by);
    case "catch":
      return caught(state, action.by, action.rng);
    case "timeout":
      return timeout(state, action.now, action.rng);
  }
}

/* ───────── What everyone may see ───────── */

export type PublicKit = Omit<KitState, "hands" | "deck" | "pile" | "drew"> & {
  counts: Record<string, number>;
  /** Cards that could still be drawn. */
  deckCount: number;
  /** The top few played cards. */
  pile: Card[];
};

export function publicKit(state: KitState): PublicKit {
  const { hands, deck, pile, drew, ...rest } = state;
  // Which card was drawn last is the drawer's alone; everyone sees how many they drew.
  void drew;
  return {
    ...rest,
    draws: state.draws ?? 0,
    counts: Object.fromEntries(state.players.map((p) => [p.id, hands[p.id]?.length ?? 0])),
    deckCount: drawable({ deck, pile }),
    pile: pile.slice(-6),
  };
}

/** Everyone's place at the end: the winner first, then fewest points left in hand. */
export function standings(state: Pick<KitState, "players" | "hands" | "phase">): { id: string; points: number; cards: number }[] {
  const winner = state.phase.kind === "over" ? state.phase.winner : null;
  return state.players
    .map((p) => ({ id: p.id, points: handPoints(state.hands[p.id] ?? []), cards: state.hands[p.id]?.length ?? 0 }))
    .sort((a, b) => Number(b.id === winner) - Number(a.id === winner) || a.points - b.points || a.cards - b.cards);
}
