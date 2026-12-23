import { describe, expect, it } from "vitest";
import { mulberry32 } from "@/lib/random";
import { botMove, legalFor, type BotSight } from "./bot";
import {
  buildDeck,
  canPlay,
  dealKitsune,
  DEFAULT_KIT_SETTINGS,
  handPoints,
  topCard,
  kitReducer,
  onTurn,
  openTable,
  playable,
  publicKit,
  standings,
  tableTop,
  type Card,
  type Color,
  type KitSettings,
  type KitState,
} from "./engine";

const rng = mulberry32(5);
const NAMES = ["Ayu", "Budi", "Citra", "Dewi"];

function dealt(count = 4, settings: Partial<KitSettings> = {}, seed = 9): KitState {
  const r = mulberry32(seed);
  const players = NAMES.slice(0, count).map((name, i) => ({ id: `p${i}`, name, mask: i }));
  return dealKitsune(openTable({ players, settings: { ...DEFAULT_KIT_SETTINGS, ...settings }, now: 0, rng: r }), r, 0);
}

let next = 500;
const card = (color: Color | null, face: Card["face"]): Card => ({ id: next++, color, face });

/** A table set by hand: who holds what, what lies on top and whose turn it is. */
function rig(state: KitState, hands: Card[][], top: Card, turn = 0): KitState {
  return {
    ...state,
    hands: Object.fromEntries(state.players.map((p, i) => [p.id, hands[i] ?? [card("blue", 9)]])),
    pile: [top],
    color: top.color ?? "red",
    turn,
    drew: null,
  };
}

const total = (s: KitState) => s.deck.length + s.pile.length + Object.values(s.hands).reduce((n, h) => n + h.length, 0);

describe("kitsune cards", () => {
  it("has 128 cards: 30 per color and eight Foxes", () => {
    const deck = buildDeck();
    expect(deck).toHaveLength(128);
    expect(new Set(deck.map((c) => c.id)).size).toBe(128);
    for (const color of ["red", "gold", "green", "blue"] as const) expect(deck.filter((c) => c.color === color)).toHaveLength(30);
    for (const face of ["switch", "fireworks", "wave", "fan", "again"]) expect(deck.filter((c) => c.face === face)).toHaveLength(4);
    expect(deck.filter((c) => c.face === "wild")).toHaveLength(4);
    expect(deck.filter((c) => c.face === "plus4")).toHaveLength(4);
    expect(deck.filter((c) => c.face === 0)).toHaveLength(4);
  });

  it("deals seven each and opens on a number", () => {
    const s = dealt(4);
    expect(s.phase.kind).toBe("play");
    for (const p of s.players) expect(s.hands[p.id]).toHaveLength(7);
    expect(typeof s.pile[0].face).toBe("number");
    expect(s.color).toBe(s.pile[0].color);
    expect(total(s)).toBe(128);
  });

  it("matches by color or face, and keeps the Fox +4 for when the color is gone", () => {
    const top = card("red", 5);
    const table = { top, color: "red" as Color, pending: 0 };
    const plus4 = card(null, "plus4");
    expect(canPlay(table, [], card("red", 1))).toBe(true);
    expect(canPlay(table, [], card("blue", 5))).toBe(true);
    expect(canPlay(table, [], card("blue", 6))).toBe(false);
    expect(canPlay(table, [], card(null, "wild"))).toBe(true);
    expect(canPlay(table, [plus4, card("red", 2)], plus4)).toBe(false);
    expect(canPlay(table, [plus4, card("blue", 2)], plus4)).toBe(true);
    // A Fox on top asks for the color its player named.
    expect(canPlay({ top: card(null, "wild"), color: "green", pending: 0 }, [], card("green", 3))).toBe(true);
    expect(canPlay({ top: card(null, "wild"), color: "green", pending: 0 }, [], card("red", 3))).toBe(false);
  });
});

describe("kitsune turns", () => {
  it("skips, turns around and makes the next player draw", () => {
    const base = dealt(4);
    let s = rig(base, [[card("red", 1), card("red", "skip")]], card("red", 3));
    s = kitReducer(s, { type: "play", by: "p0", card: s.hands.p0[1].id, now: 1, rng });
    expect(s.turn).toBe(2);
    expect(s.log.at(-1)).toMatchObject({ kind: "skipped", by: "p1" });

    s = rig(base, [[card("red", 1), card("red", "turn")]], card("red", 3));
    s = kitReducer(s, { type: "play", by: "p0", card: s.hands.p0[1].id, now: 1, rng });
    expect(s.dir).toBe(-1);
    expect(s.turn).toBe(3);

    s = rig(base, [[card("red", 1), card("red", "plus2")]], card("red", 3));
    const before = s.hands.p1.length;
    s = kitReducer(s, { type: "play", by: "p0", card: s.hands.p0[1].id, now: 1, rng });
    expect(s.hands.p1).toHaveLength(before + 2);
    expect(s.turn).toBe(2);
  });

  it("trades whole hands with the player a Switch names", () => {
    const base = dealt(4);
    const mine = [card("red", 1), card("blue", 4), card("red", "switch")];
    const theirs = [card("gold", 2)];
    let s = rig(base, [mine, [card("green", 1), card("green", 2)], theirs], card("red", 3));
    // A Switch with more cards left needs someone to trade with.
    expect(kitReducer(s, { type: "play", by: "p0", card: mine[2].id, now: 1, rng })).toBe(s);
    expect(kitReducer(s, { type: "play", by: "p0", card: mine[2].id, target: "p0", now: 1, rng })).toBe(s);
    expect(kitReducer(s, { type: "play", by: "p0", card: mine[2].id, target: "nobody", now: 1, rng })).toBe(s);
    s = kitReducer(s, { type: "play", by: "p0", card: mine[2].id, target: "p2", now: 1, rng });
    expect(s.hands.p0).toEqual(theirs);
    expect(s.hands.p2.map((c) => c.id)).toEqual([mine[0].id, mine[1].id]);
    expect(s.turn).toBe(1);
    expect(s.log.at(-1)).toMatchObject({ kind: "swap", by: "p0", target: "p2" });
    expect(topCard(s)?.face).toBe("switch");
    // Matched by face like any other sign.
    expect(canPlay(tableTop(s), [], card("blue", "switch"))).toBe(true);
  });

  it("trades with the only other player without asking, and wins outright as the last card", () => {
    let s = rig(
      dealt(2),
      [
        [card("red", 1), card("red", "switch")],
        [card("blue", 1), card("blue", 2), card("blue", 3)],
      ],
      card("red", 3),
    );
    s = kitReducer(s, { type: "play", by: "p0", card: s.hands.p0[1].id, now: 1, rng });
    expect(s.hands.p0).toHaveLength(3);
    expect(s.hands.p1).toHaveLength(1);
    // Down to one card through a trade: nobody can catch either of them for it.
    expect(s.open).toBeNull();

    const last = rig(dealt(3), [[card("red", "switch")]], card("red", 3));
    const won = kitReducer(last, { type: "play", by: "p0", card: last.hands.p0[0].id, now: 1, rng });
    expect(won.phase).toEqual({ kind: "over", winner: "p0", at: 1 });
  });

  it("makes everyone else draw one with Fireworks", () => {
    let s = rig(dealt(4), [[card("red", 1), card("red", "fireworks")]], card("red", 3));
    const before = s.players.map((p) => s.hands[p.id].length);
    s = kitReducer(s, { type: "play", by: "p0", card: s.hands.p0[1].id, now: 1, rng });
    expect(s.players.map((p) => s.hands[p.id].length)).toEqual([before[0] - 1, before[1] + 1, before[2] + 1, before[3] + 1]);
    expect(s.turn).toBe(1);
    expect(s.log.at(-1)).toMatchObject({ kind: "fireworks", by: "p0" });
  });

  it("passes every hand on one seat the way play goes with a Wave", () => {
    const hands = [[card("red", 1), card("red", "wave")], [card("blue", 1), card("blue", 2)], [card("gold", 3)], [card("green", 4), card("green", 5), card("green", 6)]];
    const s = rig(dealt(4), hands, card("red", 3));
    const w = kitReducer(s, { type: "play", by: "p0", card: hands[0][1].id, now: 1, rng });
    expect(w.hands.p1).toEqual([hands[0][0]]);
    expect(w.hands.p2).toEqual(hands[1]);
    expect(w.hands.p3).toEqual(hands[2]);
    expect(w.hands.p0).toEqual(hands[3]);
    expect(w.turn).toBe(1);
    expect(w.log.at(-1)).toMatchObject({ kind: "wave", by: "p0" });
    // Down to one card through a Wave: nobody can be caught for it.
    expect(w.open).toBeNull();
    // Played the other way round, hands go the other way.
    const back = kitReducer({ ...s, dir: -1 }, { type: "play", by: "p0", card: hands[0][1].id, now: 1, rng });
    expect(back.hands.p3).toEqual([hands[0][0]]);
    expect(back.hands.p0).toEqual(hands[1]);
    expect(back.turn).toBe(3);
  });

  it("lays down every number of its color with a Fan", () => {
    const fan = card("red", "fan");
    const mine = [card("red", 2), fan, card("blue", 4), card("red", 7), card("red", "skip")];
    const s = rig(dealt(4), [mine], card("gold", "fan"));
    const f = kitReducer(s, { type: "play", by: "p0", card: fan.id, now: 1, rng });
    expect(f.hands.p0.map((c) => c.id)).toEqual([mine[2].id, mine[4].id]);
    expect(f.pile.slice(-3).map((c) => c.id)).toEqual([mine[0].id, mine[3].id, fan.id]);
    expect(topCard(f)).toEqual(fan);
    expect(f.color).toBe("red");
    expect(f.turn).toBe(1);
    expect(f.log.at(-1)).toMatchObject({ kind: "play", card: fan, also: [mine[0], mine[3]] });
    // Shedding down to one card all at once gives no chance to ring, so nobody can catch it.
    const three = rig(dealt(4), [[fan, card("red", 5), card("blue", 4)]], card("red", 3));
    expect(kitReducer(three, { type: "play", by: "p0", card: fan.id, now: 1, rng }).open).toBeNull();
    // And it can win outright.
    const all = rig(dealt(4), [[fan, card("red", 5), card("red", 6)]], card("red", 3));
    expect(kitReducer(all, { type: "play", by: "p0", card: fan.id, now: 1, rng }).phase).toEqual({ kind: "over", winner: "p0", at: 1 });
  });

  it("gives the same player another turn with Again", () => {
    const again = card("red", "again");
    const s = rig(dealt(4), [[again, card("red", 1), card("blue", 2)]], card("red", 3));
    const a = kitReducer({ ...s, turnAt: 0 }, { type: "play", by: "p0", card: again.id, now: 7, rng });
    expect(a.turn).toBe(0);
    expect(a.turnAt).toBe(7);
    expect(a.log.at(-1)).toMatchObject({ kind: "again", by: "p0" });
    const b = kitReducer(a, { type: "play", by: "p0", card: s.hands.p0[1].id, now: 8, rng });
    expect(b.turn).toBe(1);
    // Matched by face like any other sign.
    expect(canPlay({ top: again, color: "red", pending: 0 }, [], card("green", "again"))).toBe(true);
  });

  it("turning around with two players works like a skip", () => {
    let s = rig(dealt(2), [[card("red", 1), card("red", "turn")]], card("red", 3));
    s = kitReducer(s, { type: "play", by: "p0", card: s.hands.p0[1].id, now: 1, rng });
    expect(onTurn(s)?.id).toBe("p0");
  });

  it("names a color with the Fox and refuses one without", () => {
    let s = rig(dealt(4), [[card("red", 1), card(null, "wild")]], card("red", 3));
    const fox = s.hands.p0[1].id;
    expect(kitReducer(s, { type: "play", by: "p0", card: fox, now: 1, rng })).toBe(s);
    s = kitReducer(s, { type: "play", by: "p0", card: fox, color: "blue", now: 1, rng });
    expect(s.color).toBe("blue");
    expect(s.turn).toBe(1);
  });

  it("refuses moves out of turn and cards that do not fit", () => {
    const s = rig(dealt(4), [[card("red", 1), card("blue", 2)], [card("red", 4)]], card("red", 3));
    expect(kitReducer(s, { type: "play", by: "p1", card: s.hands.p1[0].id, now: 1, rng })).toBe(s);
    expect(kitReducer(s, { type: "play", by: "p0", card: s.hands.p0[1].id, now: 1, rng })).toBe(s);
    expect(kitReducer(s, { type: "play", by: "p0", card: 9999, now: 1, rng })).toBe(s);
  });

  it("draws as many cards as the player likes, one at a time, and stays on turn", () => {
    const s0 = rig(dealt(4), [[card("blue", 1)]], card("red", 3));
    const s = { ...s0, deck: [card("green", 8), card("gold", 2), card("red", 8), ...s0.deck] };
    let d = kitReducer(s, { type: "draw", by: "p0", now: 1, rng });
    expect(d.turn).toBe(0);
    expect(d.drew).toBe(s.deck[0].id);
    expect(playable(d, "p0")).toEqual([]);
    d = kitReducer(d, { type: "draw", by: "p0", now: 2, rng });
    d = kitReducer(d, { type: "draw", by: "p0", now: 3, rng });
    expect(d.turn).toBe(0);
    expect(d.hands.p0).toHaveLength(4);
    expect(d.draws).toBe(3);
    expect(d.drew).toBe(s.deck[2].id);
    // Each card drawn restarts the clock.
    expect(d.turnAt).toBe(3);
    // A run of draws is one line in the log, with the count so far.
    expect(d.log.filter((e) => e.kind === "draw")).toEqual([expect.objectContaining({ kind: "draw", by: "p0", total: 3 })]);
    // Everyone sees how many were drawn; which card came last is the drawer's alone.
    const pub = publicKit(d);
    expect(pub.draws).toBe(3);
    expect("drew" in pub).toBe(false);
    expect(playable(d, "p0").map((c) => c.id)).toEqual([s.deck[2].id]);
    const played = kitReducer(d, { type: "play", by: "p0", card: s.deck[2].id, now: 4, rng });
    expect(played.hands.p0).toHaveLength(3);
    expect(played.turn).toBe(1);
    expect(played.draws).toBe(0);
    expect(played.drew).toBeNull();
  });

  it("may still play a card held from before drawing", () => {
    const s0 = rig(dealt(4), [[card("red", 1), card("blue", 2)]], card("red", 3));
    const d = kitReducer({ ...s0, deck: [card("green", 8), ...s0.deck] }, { type: "draw", by: "p0", now: 1, rng });
    const played = kitReducer(d, { type: "play", by: "p0", card: s0.hands.p0[0].id, now: 2, rng });
    expect(played.hands.p0.map((c) => c.face)).toEqual([2, 8]);
    expect(played.turn).toBe(1);
  });

  it("stops only after drawing, keeping every card drawn", () => {
    const s0 = rig(dealt(4), [[card("blue", 1)]], card("red", 3));
    expect(kitReducer(s0, { type: "keep", by: "p0", now: 1 })).toBe(s0);
    let d = kitReducer(s0, { type: "draw", by: "p0", now: 1, rng });
    d = kitReducer(d, { type: "draw", by: "p0", now: 2, rng });
    expect(kitReducer(d, { type: "keep", by: "p1", now: 3 })).toBe(d);
    const done = kitReducer(d, { type: "keep", by: "p0", now: 3 });
    expect(done.turn).toBe(1);
    expect(done.hands.p0).toHaveLength(3);
    expect(done.draws).toBe(0);
    expect(done.log.at(-1)).toMatchObject({ kind: "keep", by: "p0" });
  });

  it("ends the turn when nothing at all is left to draw", () => {
    const s0 = rig(dealt(4), [[card("blue", 1)]], card("red", 3));
    const bare = { ...s0, deck: [] };
    expect(publicKit(bare).deckCount).toBe(0);
    const stopped = kitReducer(bare, { type: "keep", by: "p0", now: 1 });
    expect(stopped.turn).toBe(1);
    const tried = kitReducer(bare, { type: "draw", by: "p0", now: 1, rng });
    expect(tried.turn).toBe(1);
    expect(tried.hands.p0).toHaveLength(1);
  });

  it("keeps the cards drawn when the clock runs out", () => {
    const s0 = rig(dealt(4), [[card("blue", 1)]], card("red", 3));
    let d = kitReducer(s0, { type: "draw", by: "p0", now: 1, rng });
    d = kitReducer(d, { type: "draw", by: "p0", now: 2, rng });
    const late = kitReducer(d, { type: "timeout", now: 30, rng });
    expect(late.hands.p0).toHaveLength(3);
    expect(late.turn).toBe(1);
  });

  it("stacks draw cards when the table plays that way", () => {
    let s = rig(dealt(3, { stack: true }), [[card("red", 1), card("red", "plus2")], [card("blue", 1), card("blue", "plus2")], [card("green", 1)]], card("red", 3));
    s = kitReducer(s, { type: "play", by: "p0", card: s.hands.p0[1].id, now: 1, rng });
    expect(s.pending).toBe(2);
    expect(canPlay(tableTop(s), s.hands.p1, s.hands.p1[0])).toBe(false);
    s = kitReducer(s, { type: "play", by: "p1", card: s.hands.p1[1].id, now: 2, rng });
    expect(s.pending).toBe(4);
    const before = s.hands.p2.length;
    s = kitReducer(s, { type: "draw", by: "p2", now: 3, rng });
    expect(s.hands.p2).toHaveLength(before + 4);
    expect(s.pending).toBe(0);
    expect(s.turn).toBe(0);
  });

  it("shuffles played cards back in when the draw pile runs out", () => {
    const s0 = rig(dealt(4), [[card("blue", 1)]], card("red", 3));
    const pile = [card("green", 2), card("green", 4), card("red", 3)];
    const s = kitReducer({ ...s0, deck: [], pile }, { type: "draw", by: "p0", now: 1, rng });
    expect(s.pile).toEqual([pile[2]]);
    expect(s.hands.p0).toHaveLength(2);
    expect(s.deck).toHaveLength(1);
  });

  it("runs the clock out with one drawn card when nothing was drawn yet", () => {
    const s = rig(dealt(4), [[card("red", 1)]], card("red", 3));
    const late = kitReducer(s, { type: "timeout", now: 5, rng });
    expect(late.hands.p0).toHaveLength(2);
    expect(late.turn).toBe(1);
    expect(late.log.some((e) => e.kind === "late")).toBe(true);
  });
});

describe("kitsune bell", () => {
  const twoLeft = () =>
    rig(dealt(4), [[card("red", 1), card("red", 2)], [card("blue", 3), card("red", 9), card("green", 1)], [card("blue", 4)], [card("blue", 5)]], card("red", 3));

  it("is safe after ringing first", () => {
    let s = kitReducer(twoLeft(), { type: "bell", by: "p0" });
    expect(s.rang).toBe("p0");
    s = kitReducer(s, { type: "play", by: "p0", card: s.hands.p0[0].id, now: 1, rng });
    expect(s.open).toBeNull();
    expect(kitReducer(s, { type: "catch", by: "p2", rng })).toBe(s);
  });

  it("can be caught when forgotten, until the next move", () => {
    const start = twoLeft();
    const s = kitReducer(start, { type: "play", by: "p0", card: start.hands.p0[0].id, now: 1, rng });
    expect(s.open).toBe("p0");
    const caught = kitReducer(s, { type: "catch", by: "p2", rng });
    expect(caught.hands.p0).toHaveLength(3);
    expect(caught.open).toBeNull();
    expect(caught.log.at(-1)).toMatchObject({ kind: "caught", by: "p2", target: "p0" });
    // Ringing late still counts if nobody was quicker.
    expect(kitReducer(s, { type: "bell", by: "p0" }).open).toBeNull();
    // The next player's move closes the window.
    const moved = kitReducer(s, { type: "play", by: "p1", card: s.hands.p1[1].id, now: 2, rng });
    expect(moved.open).toBeNull();
    expect(kitReducer(s, { type: "catch", by: "p0", rng })).toBe(s);
  });

  it("ends the game with the last card and ranks the rest by points", () => {
    let s = rig(dealt(3), [[card("red", 1)], [card("blue", 9), card(null, "wild")], [card("green", "skip")]], card("red", 3));
    s = kitReducer(s, { type: "play", by: "p0", card: s.hands.p0[0].id, now: 1, rng });
    expect(s.phase).toEqual({ kind: "over", winner: "p0", at: 1 });
    expect(standings(s).map((r) => r.id)).toEqual(["p0", "p2", "p1"]);
    expect(handPoints(s.hands.p1)).toBe(59);
  });
});

describe("kitsune seats played by the table", () => {
  const sightOf = (s: KitState, id: string): BotSight => ({ me: id, hand: s.hands[id], table: publicKit(s) });

  it("only sees its own hand and the public table", () => {
    const s = dealt(4);
    const sight = sightOf(s, "p0");
    const wire = JSON.stringify(sight);
    for (const other of ["p1", "p2", "p3"]) for (const c of s.hands[other]) expect(sight.hand.some((h) => h.id === c.id)).toBe(false);
    expect(wire).not.toContain('"deck"');
    expect(wire).not.toContain('"hands"');
  });

  it("plays a legal card, names its longest color and keeps its Foxes", () => {
    const s = rig(dealt(4), [[card(null, "wild"), card("red", 7), card("blue", 2), card("green", 5)]], card("red", 3));
    const move = botMove(sightOf(s, "p0"), mulberry32(1));
    expect(move).toMatchObject({ type: "play", card: s.hands.p0[1].id });
    const fox = rig(dealt(4), [[card(null, "wild"), card("blue", 2), card("blue", 3), card("green", 1)]], card("red", 5));
    const named = botMove(sightOf(fox, "p0"), mulberry32(1));
    expect(named).toMatchObject({ type: "play", color: "blue" });
  });

  it("trades with whoever holds the fewest cards, and never into a bigger hand", () => {
    const base = dealt(4);
    const good = rig(
      base,
      [
        [card("red", 1), card("blue", 2), card("blue", 5), card("green", 7), card("red", "switch")],
        [card("gold", 1), card("gold", 2), card("gold", 4)],
        [card("gold", 3)],
        [card("gold", 5), card("gold", 6)],
      ],
      card("red", 3),
    );
    expect(botMove(sightOf(good, "p0"), mulberry32(3))).toMatchObject({ type: "play", card: good.hands.p0[4].id, target: "p2" });
    // Only a Switch fits, but every other hand is bigger: it draws instead.
    const bad = rig(
      base,
      [
        [card("blue", 2), card("red", "switch")],
        [card("gold", 1), card("gold", 2), card("gold", 4)],
        [card("gold", 3), card("gold", 7)],
        [card("gold", 5), card("gold", 6)],
      ],
      card("red", 3),
    );
    for (let seed = 1; seed < 20; seed++) expect(botMove(sightOf(bad, "p0"), mulberry32(seed))).toEqual({ type: "draw" });
  });

  it("draws on for a while when nothing fits, then stops", () => {
    const s = rig(dealt(4), [[card("blue", 2), card("gold", 5)]], card("red", 3));
    // Nothing drawn yet: it always draws first.
    for (let seed = 1; seed < 20; seed++) expect(botMove(sightOf(s, "p0"), mulberry32(seed))).toEqual({ type: "draw" });
    const moves = (draws: number) => Array.from({ length: 200 }, (_, seed) => botMove(sightOf({ ...s, draws }, "p0"), mulberry32(seed)).type);
    const early = moves(1).filter((t) => t === "draw").length;
    const late = moves(7).filter((t) => t === "draw").length;
    expect(early).toBeGreaterThan(late);
    expect(moves(1)).toContain("keep");
    // With nothing left to draw it stops.
    const bare = { ...s, deck: [], draws: 1 };
    for (let seed = 1; seed < 20; seed++) expect(botMove(sightOf(bare, "p0"), mulberry32(seed))).toEqual({ type: "keep" });
  });

  it("plays a card that fits after drawing it", () => {
    const s = { ...rig(dealt(4), [[card("blue", 2), card("red", 8)]], card("red", 3)), draws: 2 };
    const plays = Array.from({ length: 50 }, (_, seed) => botMove(sightOf(s, "p0"), mulberry32(seed)));
    expect(plays.every((m) => m.type === "play" && m.card === s.hands.p0[1].id)).toBe(true);
  });

  it("sends a Wave on only when the hand it gets is smaller", () => {
    const wave = card("red", "wave");
    const mine = [wave, card("blue", 2), card("gold", 5), card("blue", 7), card("green", 1)];
    // The player before it is p3: two cards against the four it would give.
    const good = rig(dealt(4), [mine, [card("gold", 1)], [card("gold", 2)], [card("gold", 3), card("gold", 4)]], card("red", 3));
    expect(botMove(sightOf(good, "p0"), mulberry32(2))).toMatchObject({ type: "play", card: wave.id });
    const bad = rig(dealt(4), [mine, [card("gold", 1)], [card("gold", 2)], Array.from({ length: 9 }, (_, i) => card("gold", i))], card("red", 3));
    for (let seed = 1; seed < 20; seed++) expect(botMove(sightOf(bad, "p0"), mulberry32(seed))).toEqual({ type: "draw" });
  });

  it("likes a Fan that sheds many cards", () => {
    const fan = card("red", "fan");
    const s = rig(dealt(4), [[card("red", 2), card("red", 5), card("red", 7), fan, card("blue", 3)]], card("red", 3));
    const picks = Array.from({ length: 30 }, (_, seed) => botMove(sightOf(s, "p0"), mulberry32(seed)));
    expect(picks.filter((m) => m.type === "play" && m.card === fan.id).length).toBeGreaterThan(20);
  });

  it("finishes hundreds of games without an illegal move or a lost card", () => {
    for (let game = 0; game < 300; game++) {
      const r = mulberry32(1000 + game);
      const players = 2 + (game % 7);
      let s = dealt(Math.min(players, 4), { stack: game % 2 === 0 }, 2000 + game);
      if (players > 4) {
        const many = Array.from({ length: players }, (_, i) => ({ id: `p${i}`, name: `P${i}`, mask: i % 5 }));
        s = dealKitsune(openTable({ players: many, settings: { ...DEFAULT_KIT_SETTINGS, stack: game % 2 === 0 }, now: 0, rng: r }), r, 0);
      }
      let moves = 0;
      while (s.phase.kind === "play" && moves < 3000) {
        const me = onTurn(s)!.id;
        const sight = sightOf(s, me);
        const move = botMove(sight, r);
        const before = s;
        if (move.type === "play") {
          expect(legalFor(sight).some((c) => c.id === move.card)).toBe(true);
          if (move.bell) s = kitReducer(s, { type: "bell", by: me });
          s = kitReducer(s, { type: "play", by: me, card: move.card, color: move.color, target: move.target, now: moves, rng: r });
        } else if (move.type === "keep") s = kitReducer(s, { type: "keep", by: me, now: moves });
        else s = kitReducer(s, { type: "draw", by: me, now: moves, rng: r });
        expect(s).not.toBe(before);
        if (s.open && r() < 0.3) s = kitReducer(s, { type: "catch", by: s.players.find((p) => p.id !== s.open)!.id, rng: r });
        expect(total(s)).toBe(128);
        moves++;
      }
      expect(s.phase.kind).toBe("over");
    }
  }, 30_000);
});
