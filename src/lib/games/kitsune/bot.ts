/**
 * How a seat that nobody holds plays KITSUNE.
 *
 * A bot only ever sees what a person in its seat would see: its own hand and
 * the public table. `BotSight` is built from those two and nothing else, so
 * it cannot peek at other hands or at the draw pile. It plays like a decent
 * player, not a perfect one: it keeps its Foxes for later, attacks a player
 * who is close to winning, now and then forgets the bell, and takes its time.
 */

import type { Rng } from "@/lib/random";
import { canPlay, COLORS, isWild, tableTop, type Card, type Color, type PublicKit } from "./engine";

export interface BotSight {
  me: string;
  hand: Card[];
  /** The card it just drew and may still play. */
  drew: number | null;
  table: PublicKit;
}

export type BotMove = { type: "play"; card: number; color?: Color; bell: boolean } | { type: "draw" } | { type: "keep" };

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

function worth(card: Card, sight: BotSight, rng: Rng): number {
  const { hand, table } = sight;
  const danger = nextCount(sight) <= 2;
  const same = (color: Color | null) => hand.filter((c) => c.color === color).length;
  let score = rng() * 6;
  if (typeof card.face === "number") score += 10 + card.face * 0.8;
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
export function legalFor({ hand, drew, table }: BotSight): Card[] {
  const top = tableTop(table);
  return hand.filter((c) => canPlay(top, hand, c, drew));
}

/** One decision on the bot's own turn. */
export function botMove(sight: BotSight, rng: Rng): BotMove {
  const { hand, drew, table } = sight;
  const legal = legalFor(sight);
  // Two cards now means one after this play: time for the bell, if it remembers.
  const put = (card: Card): BotMove => ({
    type: "play",
    card: card.id,
    color: isWild(card) ? favorite(hand, card.id, rng) : undefined,
    bell: hand.length === 2 && chance(rng, 0.86),
  });

  if (drew != null) {
    const card = legal.find((c) => c.id === drew);
    // People mostly play a card they just drew, but not always a Fox.
    return card && chance(rng, isWild(card) ? 0.75 : 0.93) ? put(card) : { type: "keep" };
  }
  if (!legal.length) return { type: "draw" };
  if (table.pending > 0) {
    // Passing a stacked pile on beats taking it, unless the only answer is a Fox it would rather keep.
    const cheap = legal.find((c) => c.face === "plus2") ?? legal[0];
    return cheap.face === "plus4" && table.pending <= 2 && hand.length > 4 && chance(rng, 0.35) ? { type: "draw" } : put(cheap);
  }
  const best = legal.map((card) => ({ card, score: worth(card, sight, rng) })).sort((a, b) => b.score - a.score)[0].card;
  return put(best);
}

/** How long a person would look at their cards before this move, in milliseconds. */
export function thinkTime(sight: BotSight, move: BotMove, timer: number, rng: Rng): number {
  const options = legalFor(sight).length;
  let ms: number;
  if (move.type === "keep" || sight.drew != null) ms = 700 + rng() * 1000;
  else if (move.type === "draw") ms = 1000 + rng() * 1400;
  else {
    ms = 1100 + rng() * 1500 + Math.min(options, 8) * (60 + rng() * 90);
    const card = sight.hand.find((c) => c.id === move.card);
    if (card && isWild(card)) ms += 500 + rng() * 800;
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
