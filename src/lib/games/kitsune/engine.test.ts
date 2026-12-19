import { describe, expect, it } from "vitest";
import { mulberry32 } from "@/lib/random";
import { botMove, legalFor, type BotSight } from "./bot";
import {
  buildDeck,
  canPlay,
  dealKitsune,
  DEFAULT_KIT_SETTINGS,
  handPoints,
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
  it("has 108 cards: 25 per color and eight Foxes", () => {
    const deck = buildDeck();
    expect(deck).toHaveLength(108);
    expect(new Set(deck.map((c) => c.id)).size).toBe(108);
    for (const color of ["red", "gold", "green", "blue"] as const) expect(deck.filter((c) => c.color === color)).toHaveLength(25);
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
    expect(total(s)).toBe(108);
  });

  it("matches by color or face, and keeps the Fox +4 for when the color is gone", () => {
    const top = card("red", 5);
    const table = { top, color: "red" as Color, pending: 0 };
    const plus4 = card(null, "plus4");
    expect(canPlay(table, [], card("red", 1), null)).toBe(true);
    expect(canPlay(table, [], card("blue", 5), null)).toBe(true);
    expect(canPlay(table, [], card("blue", 6), null)).toBe(false);
    expect(canPlay(table, [], card(null, "wild"), null)).toBe(true);
    expect(canPlay(table, [plus4, card("red", 2)], plus4, null)).toBe(false);
    expect(canPlay(table, [plus4, card("blue", 2)], plus4, null)).toBe(true);
    // A Fox on top asks for the color its player named.
    expect(canPlay({ top: card(null, "wild"), color: "green", pending: 0 }, [], card("green", 3), null)).toBe(true);
    expect(canPlay({ top: card(null, "wild"), color: "green", pending: 0 }, [], card("red", 3), null)).toBe(false);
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

  it("lets a fitting card just drawn go down, and nothing else", () => {
    const s0 = rig(dealt(4), [[card("blue", 1)]], card("red", 3));
    const s = { ...s0, deck: [card("red", 8), ...s0.deck] };
    const drawn = kitReducer(s, { type: "draw", by: "p0", now: 1, rng });
    expect(drawn.drew).toBe(s.deck[0].id);
    expect(playable(drawn, "p0").map((c) => c.id)).toEqual([s.deck[0].id]);
    expect(publicKit(drawn).drew).toBe(true);
    const kept = kitReducer(drawn, { type: "keep", by: "p0", now: 2 });
    expect(kept.turn).toBe(1);
    expect(kept.hands.p0).toHaveLength(2);
    const played = kitReducer(drawn, { type: "play", by: "p0", card: s.deck[0].id, now: 2, rng });
    expect(played.hands.p0).toHaveLength(1);
  });

  it("passes the turn after drawing a card that does not fit", () => {
    const s0 = rig(dealt(4), [[card("blue", 1)]], card("red", 3));
    const s = kitReducer({ ...s0, deck: [card("green", 8), ...s0.deck] }, { type: "draw", by: "p0", now: 1, rng });
    expect(s.drew).toBeNull();
    expect(s.turn).toBe(1);
  });

  it("stacks draw cards when the table plays that way", () => {
    let s = rig(dealt(3, { stack: true }), [[card("red", 1), card("red", "plus2")], [card("blue", 1), card("blue", "plus2")], [card("green", 1)]], card("red", 3));
    s = kitReducer(s, { type: "play", by: "p0", card: s.hands.p0[1].id, now: 1, rng });
    expect(s.pending).toBe(2);
    expect(canPlay(tableTop(s), s.hands.p1, s.hands.p1[0], null)).toBe(false);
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

  it("runs the clock out with one drawn card", () => {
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
  const sightOf = (s: KitState, id: string): BotSight => ({ me: id, hand: s.hands[id], drew: onTurn(s)?.id === id ? s.drew : null, table: publicKit(s) });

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
          s = kitReducer(s, { type: "play", by: me, card: move.card, color: move.color, now: moves, rng: r });
        } else if (move.type === "keep") s = kitReducer(s, { type: "keep", by: me, now: moves });
        else s = kitReducer(s, { type: "draw", by: me, now: moves, rng: r });
        expect(s).not.toBe(before);
        if (s.open && r() < 0.3) s = kitReducer(s, { type: "catch", by: s.players.find((p) => p.id !== s.open)!.id, rng: r });
        expect(total(s)).toBe(108);
        moves++;
      }
      expect(s.phase.kind).toBe("over");
    }
  });
});
