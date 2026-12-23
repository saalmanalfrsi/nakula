/**
 * How a seat that nobody holds plays KITSUNE.
 *
 * A bot only ever sees what a person in its seat would see: its own hand and
 * the public table. `BotSight` is built from those two and nothing else, so
 * it cannot peek at other hands or at the draw pile. It plays like a decent
 * player, not a perfect one: it keeps its Foxes for later, attacks a player
 * who is close to winning, trades or passes hands on only when that leaves it
 * with fewer cards, draws for a while when nothing fits and then gives up,
 * now and then forgets the bell, and takes its time.
 */

import type { Rng } from "@/lib/random";
import { canPlay, COLORS, isWild, tableTop, type Card, type Color, type PublicKit } from "./engine";

export interface BotSight {
  me: string;
  hand: Card[];
  table: PublicKit;
}

export type BotMove = { type: "play"; card: number; color?: Color; target?: string; bell: boolean } | { type: "draw" } | { type: "keep" };

const chance = (rng: Rng, p: number) => rng() < p;

/** The color it holds most of, leaving out one card. Ties go to chance. */
function favorite(hand: Card[], except: number, rng: Rng): Color {
  const counts = COLORS.map((color) => ({ color, n: hand.filter((c) => c.id !== except && c.color === color).length + rng() * 0.5 }));
  return counts.sort((a, b) => b.n - a.n)[0].color;
}

/** Cards left in the hand of whoever plays after this bot. */
function nextCount(sight: BotSight): number {
  const { players, turn, dir, counts } = sight.table;
  const n = players.length;
  const next = players[(((turn + dir) % n) + n) % n];
  return next ? (counts[next.id] ?? 7) : 7;
}

/** Cards left in the hand of whoever played before this bot: the hand a Wave would bring it. */
function prevCount(sight: BotSight): number {
  const { players, turn, dir, counts } = sight.table;
  const n = players.length;
  const prev = players[(((turn - dir) % n) + n) % n];
  return prev ? (counts[prev.id] ?? 7) : 7;
}

/** How many cards a Wave would save: the hand it gives on against the one it gets. */
const waveGain = (sight: BotSight) => sight.hand.length - 1 - prevCount(sight);

/** The other player holding the fewest cards, as anyone at the table can count them. Ties go to chance. */
function shortest(sight: BotSight, rng: Rng): { id: string; count: number } | null {
  const { players, counts } = sight.table;
  const others = players.filter((p) => p.id !== sight.me).map((p) => ({ id: p.id, count: counts[p.id] ?? 7, tie: rng() }));
  others.sort((a, b) => a.count - b.count || a.tie - b.tie);
  return others[0] ?? null;
}

/** How many cards a Switch would save: positive when the hand it takes is smaller than the one it gives. */
function switchGain(sight: BotSight, rng: Rng): number {
  const them = shortest(sight, rng);
  return them ? sight.hand.length - 1 - them.count : -99;
}

/** Whether playing this card now would only hurt: a Switch or a Wave that brings a bigger hand than it gives. */
const harmful = (card: Card, sight: BotSight, rng: Rng) =>
  sight.hand.length > 1 && ((card.face === "switch" && switchGain(sight, rng) < 0) || (card.face === "wave" && waveGain(sight) < 0));

function worth(card: Card, sight: BotSight, rng: Rng): number {
  const { hand, table } = sight;
  const danger = nextCount(sight) <= 2;
  const same = (color: Color | null) => hand.filter((c) => c.color === color).length;
  let score = rng() * 6;
  if (hand.length === 1) return 100;
  if (typeof card.face === "number") score += 10 + card.face * 0.8;
  else if (card.face === "switch") {
    const gain = switchGain(sight, rng);
    // Taking a winner's last cards is the whole point of the card.
    score += gain <= 0 ? -30 : 16 + gain * 7 + ((shortest(sight, rng)?.count ?? 9) <= 2 ? 30 : 0);
  } else if (card.face === "fireworks") {
    const low = table.players.some((p) => p.id !== sight.me && (table.counts[p.id] ?? 7) <= 2);
    score += 15 + (low ? 26 : 0) + (table.players.length - 2) * 1.5;
  } else if (card.face === "wave") {
    const gain = waveGain(sight);
    score += gain <= 0 ? -30 : 14 + gain * 6;
  } else if (card.face === "fan") {
    // The more numbers of its color go down with it, the better.
    score += 8 + hand.filter((c) => c.id !== card.id && c.color === card.color && typeof c.face === "number").length * 9;
  } else if (card.face === "again") score += 16 + (hand.length > 2 ? 4 : 0);
  else if (card.face === "wild") score += hand.length <= 2 ? 40 : -18;
  else if (card.face === "plus4") score += (hand.length <= 3 ? 34 : -24) + (danger ? 46 : 0);
  else score += 14 + (danger ? 30 : 0);
  if (card.color) {
    score += same(card.color) * 2.5;
    // Switching color is good when it lands on a color it is long in.
    if (card.color !== table.color) score += (same(card.color) - same(table.color)) * 2;
  }
  return score;
}

/** The cards it may put down now. */
export function legalFor({ hand, table }: BotSight): Card[] {
  const top = tableTop(table);
  return hand.filter((c) => canPlay(top, hand, c));
}

/** One decision on the bot's own turn. */
export function botMove(sight: BotSight, rng: Rng): BotMove {
  const { hand, table } = sight;
  const legal = legalFor(sight);
  const drawn = table.draws ?? 0;
  // Two cards now means one after this play: time for the bell, if it remembers.
  const put = (card: Card): BotMove => ({
    type: "play",
    card: card.id,
    color: isWild(card) ? favorite(hand, card.id, rng) : undefined,
    target: card.face === "switch" && hand.length > 1 ? shortest(sight, rng)?.id : undefined,
    bell: hand.length === 2 && chance(rng, 0.86),
  });

  // A Switch or a Wave that would hand it more cards stays in the hand.
  const useful = table.pending > 0 ? legal : legal.filter((c) => !harmful(c, sight, rng));
  if (!useful.length) {
    if (table.pending > 0 || drawn === 0) return { type: "draw" };
    // Nothing fits yet: it keeps drawing for a while, the way people hope for a match, then stops.
    const goOn = table.deckCount <= 0 ? 0 : drawn < 3 ? 0.8 : drawn < 6 ? 0.45 : 0.1;
    return chance(rng, goOn) ? { type: "draw" } : { type: "keep" };
  }
  if (table.pending > 0) {
    // Passing a stacked pile on beats taking it, unless the only answer is a Fox it would rather keep.
    const cheap = useful.find((c) => c.face === "plus2") ?? useful[0];
    return cheap.face === "plus4" && table.pending <= 2 && hand.length > 4 && chance(rng, 0.35) ? { type: "draw" } : put(cheap);
  }
  const best = useful.map((card) => ({ card, score: worth(card, sight, rng) })).sort((a, b) => b.score - a.score)[0].card;
  // After drawing, people mostly play what fits, though not always a Fox.
  if (drawn > 0 && isWild(best) && hand.length > 2 && !chance(rng, 0.75)) return { type: "keep" };
  return put(best);
}

/** How long a person would look at their cards before this move, in milliseconds. */
export function thinkTime(sight: BotSight, move: BotMove, timer: number, rng: Rng): number {
  const options = legalFor(sight).length;
  let ms: number;
  const drawn = sight.table.draws ?? 0;
  if (move.type === "keep") ms = 600 + rng() * 900;
  else if (move.type === "draw") ms = drawn > 0 ? 550 + rng() * 800 : 1000 + rng() * 1400;
  else if (drawn > 0) ms = 700 + rng() * 1000;
  else {
    ms = 1100 + rng() * 1500 + Math.min(options, 8) * (60 + rng() * 90);
    const card = sight.hand.find((c) => c.id === move.card);
    if (card && (isWild(card) || card.face === "switch" || card.face === "wave")) ms += 500 + rng() * 800;
    if (move.bell) ms += 250 + rng() * 400;
  }
  // Sometimes people just take a while.
  if (chance(rng, 0.07)) ms += 1500 + rng() * 2500;
  return Math.round(Math.min(ms, timer * 1000 - 2500));
}

/** Whether a bot notices someone who forgot the bell, and how fast. Null when it does not. */
export function catchDelay(rng: Rng): number | null {
  return chance(rng, 0.5) ? Math.round(1100 + rng() * 2400) : null;
}

/** A bot that forgot its own bell sometimes remembers. */
export function lateBellDelay(rng: Rng): number | null {
  return chance(rng, 0.45) ? Math.round(900 + rng() * 1800) : null;
}
