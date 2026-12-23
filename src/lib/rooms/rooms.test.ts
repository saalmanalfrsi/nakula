import { describe, expect, it } from "vitest";
import { aliveOrder } from "@/lib/games/impostor/engine";
import { currentEncoder } from "@/lib/games/cipher/engine";
import { currentSeer } from "@/lib/games/resonance/engine";
import { otherTeam } from "@/lib/games/teams";
import type { GameId } from "@/lib/games/registry";
import { mulberry32 } from "@/lib/random";
import { botMove } from "@/lib/games/kitsune/bot";
import { onTurn } from "@/lib/games/kitsune/engine";
import { applyOp, createRoom, joinQuick, joinRoom, startQuick, viewRoom } from "./room";
import { startProblem } from "./start";
import { cleanCode, hostOf, STALL_AFTER, type Play, type PlayAction, type Room, type RoomOp, type ViewOf } from "./types";

const rng = mulberry32(77);
let clock = 1_000_000;
const at = () => ({ now: clock, rng });

function ok(result: { room: Room } | { error: string }): Room {
  if ("error" in result) throw new Error(result.error);
  return result.room;
}

function table(game: GameId, names = ["Ayu", "Budi", "Citra", "Dewi"]): Room {
  let room = ok(createRoom({ code: "KMTR", game, name: names[0], lang: "id" }, at()));
  for (const name of names.slice(1)) room = ok(joinRoom(room, name, at()));
  for (const m of room.members) room = ok(applyOp(room, m.id, { op: "here" }, at()));
  return room;
}

const op = (room: Room, id: string, o: RoomOp) => ok(applyOp(room, id, o, at()));
const play = (room: Room, id: string, action: PlayAction) => op(room, id, { op: "play", action });
const started = (game: GameId, names?: string[]) => {
  const room = table(game, names);
  return op(room, room.members[0].id, { op: "start" });
};
const stateOf = <G extends GameId>(room: Room, game: G): Extract<Play, { game: G }>["state"] => {
  if (room.play?.game !== game) throw new Error("wrong game");
  return room.play.state as never;
};
const see = <G extends GameId>(room: Room, id: string, game: G) => {
  const view = viewRoom(room, id, clock)!;
  expect(view.play?.game).toBe(game);
  return view.play as ViewOf<G>;
};
/** Everything a phone receives, as it goes over the wire. */
const wire = (room: Room, id: string) => JSON.stringify(viewRoom(room, id, clock));

describe("rooms", () => {
  it("fills both teams, keeps names apart and never shares passes", () => {
    const room = table("cipher", ["Ayu", "Budi", "ayu", "Dewi"]);
    expect(room.members.map((m) => m.name)).toEqual(["Ayu", "Budi", "ayu 2", "Dewi"]);
    expect(room.members.filter((m) => m.team === "red")).toHaveLength(2);
    expect(startProblem(room)).toBeNull();
    for (const m of room.members) for (const other of room.members) expect(wire(room, m.id)).not.toContain(other.token);
  });

  it("gives a lost seat back to the same name", () => {
    let room = table("impostor");
    const citra = room.members[2];
    expect(ok(joinRoom(room, "Citra", at())).members).toHaveLength(5);
    room = op(room, citra.id, { op: "away" });
    clock += 60_000;
    const back = joinRoom(room, "citra", at());
    expect(ok(back).members).toHaveLength(4);
    expect(back.pass?.id).toBe(citra.id);
    expect(back.pass?.token).not.toBe(citra.token);
  });

  it("passes the host role on while the first player is away", () => {
    let room = table("impostor");
    const [ayu, budi] = room.members;
    expect(hostOf(room.members, clock)?.id).toBe(ayu.id);
    expect(applyOp(room, budi.id, { op: "start" }, at())).toEqual({ error: "denied" });
    room = op(room, ayu.id, { op: "away" });
    expect(hostOf(room.members, clock + 2000)?.id).toBe(ayu.id);
    clock += 30_000;
    expect(hostOf(room.members, clock)?.id).toBe(budi.id);
    expect(op(room, budi.id, { op: "start" }).play).not.toBeNull();
  });

  it("refuses to start short teams and cleans settings", () => {
    let room = table("resonance", ["Ayu", "Budi", "Citra"]);
    const host = room.members[0].id;
    expect(startProblem(room)).toEqual({ players: 4 });
    expect(applyOp(room, host, { op: "start" }, at())).toEqual({ error: "denied" });
    room = op(room, host, { op: "settings", settings: { goal: 999, rivalCall: "yes", evil: 1 } });
    expect(room.settings).toEqual({ goal: 10, rivalCall: true });
    room = op(room, host, { op: "game", game: "codebreakers" });
    expect(room.settings).toHaveProperty("clueTimer", 90);
    expect(applyOp(room, room.members[1].id, { op: "game", game: "cipher" }, at())).toEqual({ error: "denied" });
  });

  it("reads codes the way people type them", () => {
    expect(cleanCode(" km-tr ")).toBe("KMTR");
    expect(cleanCode("kmtrxx")).toBe("KMTR");
  });
});

describe("impostor in a room", () => {
  it("shows every phone only its own word and runs to the end", () => {
    let room = started("impostor", ["Ayu", "Budi", "Citra", "Dewi", "Eka"]);
    const game = () => stateOf(room, "impostor");
    const imp = game().impostorIds[0];
    const { civilianWord, impostorWord } = game();

    for (const m of room.members) {
      const mine = m.id === imp ? impostorWord! : civilianWord;
      const other = m.id === imp ? civilianWord : impostorWord!;
      expect(see(room, m.id, "impostor").secret?.word).toBe(mine);
      expect(wire(room, m.id)).not.toContain(`"${other}"`);
      expect(wire(room, m.id)).not.toContain("impostorIds");
    }

    const order = aliveOrder(game());
    expect(play(room, order[1], { type: "clue", text: "duluan" })).toBe(room);
    for (const id of order) room = play(room, id, { type: "clue", text: `kata ${room.rev}` });
    expect(game().phase.kind).toBe("discuss");
    expect(game().clues).toHaveLength(5);

    const host = room.members[0].id;
    expect(play(room, room.members[1].id, { type: "startVote" })).toBe(room);
    room = play(room, host, { type: "startVote" });
    const others = order.filter((id) => id !== imp);
    for (const id of others) room = play(room, id, { type: "ballot", target: imp });
    expect(see(room, imp, "impostor").voted).toHaveLength(4);
    expect(wire(room, imp)).not.toContain("votes");
    room = play(room, imp, { type: "ballot", target: others[0] });
    expect(game().phase.kind).toBe("tally");
    room = play(room, host, { type: "next" });
    expect(game().phase).toMatchObject({ kind: "over", winner: "civilians" });
    expect(see(room, host, "impostor").full?.impostorIds).toEqual([imp]);

    const again = op(room, host, { op: "start" });
    expect(stateOf(again, "impostor").id).not.toBe(game().id);
    expect(stateOf(again, "impostor").phase.kind).toBe("clues");
  });

  it("moves on without someone who is gone, but only when it is time", () => {
    let room = started("impostor");
    const host = room.members[0].id;
    const guest = room.members[1].id;
    expect(applyOp(room, guest, { op: "skip" }, at())).toEqual({ error: "denied" });
    room = op(room, host, { op: "skip" });
    expect(stateOf(room, "impostor").phase).toMatchObject({ kind: "clues", index: 1 });
    clock += STALL_AFTER + 1;
    room = op(room, guest, { op: "skip" });
    expect(stateOf(room, "impostor").phase).toMatchObject({ kind: "clues", index: 2 });
  });

  it("lets a late player watch without a secret", () => {
    let room = started("impostor");
    const late = joinRoom(room, "Fajar", at());
    room = ok(late);
    const view = see(room, late.pass!.id, "impostor");
    expect(view.secret).toBeNull();
    const { civilianWord, impostorWord } = stateOf(room, "impostor");
    expect(wire(room, late.pass!.id)).not.toContain(`"${civilianWord}"`);
    expect(wire(room, late.pass!.id)).not.toContain(`"${impostorWord}"`);
  });

  it("compares the last guess on the server", () => {
    let room = table("impostor");
    const host = room.members[0].id;
    room = op(room, host, { op: "settings", settings: { mode: "blind" } });
    room = op(room, host, { op: "start" });
    const game = () => stateOf(room, "impostor");
    const imp = game().impostorIds[0];
    expect(see(room, imp, "impostor").secret).toEqual({ isImpostor: true, word: null });
    for (const id of aliveOrder(game())) room = play(room, id, { type: "clue", text: "x" });
    room = play(room, host, { type: "startVote" });
    for (const id of aliveOrder(game())) room = play(room, id, { type: "ballot", target: id === imp ? room.members.find((m) => m.id !== imp)!.id : imp });
    room = play(room, host, { type: "next" });
    expect(game().phase.kind).toBe("lastGuess");
    expect(wire(room, imp)).not.toContain(`"${game().civilianWord}"`);
    room = play(room, imp, { type: "clue", text: ` ${game().civilianWord.toLowerCase()} ` });
    expect(game().phase).toMatchObject({ kind: "over", winner: "impostors", reason: "guessed" });
  });
});

describe("codebreakers in a room", () => {
  it("sends the key to Spymasters only and keeps the clock on the server", () => {
    let room = started("codebreakers");
    const game = () => stateOf(room, "codebreakers");
    for (const p of game().players) {
      const view = see(room, p.id, "codebreakers");
      if (p.role === "spymaster") expect(view.full?.key).toHaveLength(25);
      else {
        expect(view.full).toBeNull();
        expect(wire(room, p.id)).not.toContain('"key"');
        expect(wire(room, p.id)).not.toContain("assassin");
      }
    }
    const spy = () => game().players.find((p) => p.team === game().currentTeam && p.role === "spymaster")!.id;
    const guesser = () => game().players.find((p) => p.team === game().currentTeam && p.role === "guesser")!.id;

    expect(play(room, guesser(), { type: "clue", text: "LAUT", count: 2 })).toBe(room);
    room = play(room, spy(), { type: "clue", text: "petunjukku", count: 2 });
    expect(game().phase.kind).toBe("guessing");

    const good = game().key.findIndex((k) => k === game().currentTeam);
    expect(play(room, spy(), { type: "open", index: good })).toBe(room);
    room = play(room, guesser(), { type: "mark", index: good });
    expect(Object.values(see(room, spy(), "codebreakers").marks)).toEqual([good]);
    room = play(room, guesser(), { type: "open", index: good });
    expect(game().revealed[good]).toBe(true);
    expect(see(room, spy(), "codebreakers").marks).toEqual({});
    room = play(room, guesser(), { type: "endTurn" });
    expect(game().phase.kind).toBe("turnEnd");
    const before = game().currentTeam;
    room = play(room, room.members[0].id, { type: "next" });
    expect(game().currentTeam).toBe(otherTeam(before));
    expect(game().phase.kind).toBe("spymaster");

    expect(play(room, guesser(), { type: "timeout" })).toBe(room);
    room = play(room, spy(), { type: "moreTime" });
    clock += 91_000;
    expect(play(room, guesser(), { type: "timeout" })).toBe(room);
    clock += 30_000;
    room = play(room, guesser(), { type: "timeout" });
    expect(game().phase).toMatchObject({ kind: "turnEnd", reason: "clueTimeout" });
  });

  it("silences Spymasters and keeps team talk inside the team", () => {
    let room = started("codebreakers");
    const game = stateOf(room, "codebreakers");
    const red = game.players.filter((p) => p.team === "red");
    const blue = game.players.find((p) => p.team === "blue")!;
    const spy = red.find((p) => p.role === "spymaster")!;
    const mate = red.find((p) => p.role === "guesser")!;
    expect(applyOp(room, spy.id, { op: "chat", text: "kartu pojok" }, at())).toEqual({ error: "denied" });
    room = op(room, mate.id, { op: "chat", text: "yang atas?" });
    expect(wire(room, spy.id)).toContain("yang atas?");
    expect(wire(room, blue.id)).not.toContain("yang atas?");
  });

  it("gives the next game new Spymasters", () => {
    let room = started("codebreakers");
    const spies = () =>
      stateOf(room, "codebreakers")
        .players.filter((p) => p.role === "spymaster")
        .map((p) => p.id);
    const first = spies();
    const game = stateOf(room, "codebreakers");
    const team = game.currentTeam;
    room = play(room, game.players.find((p) => p.team === team && p.role === "spymaster")!.id, { type: "clue", text: "bebas", count: 1 });
    room = play(room, game.players.find((p) => p.team === team && p.role === "guesser")!.id, { type: "open", index: game.key.indexOf("assassin") });
    room = op(room, room.members[0].id, { op: "start" });
    expect(spies().some((id) => first.includes(id))).toBe(false);
  });
});

describe("cipher in a room", () => {
  it("keeps words in the team, the code with the Encoder and picks private", () => {
    let room = started("cipher");
    const game = () => stateOf(room, "cipher");
    const host = room.members[0].id;

    for (let turn = 0; turn < 4; turn++) {
      const team = game().currentTeam;
      const rival = otherTeam(team);
      const encoder = currentEncoder(game()).id;
      const mate = game().players.find((p) => p.team === team && p.id !== encoder)!.id;
      const foe = game().players.find((p) => p.team === rival)!.id;

      expect(see(room, encoder, "cipher").code).toEqual(game().code);
      expect(see(room, mate, "cipher").code).toBeNull();
      expect(see(room, mate, "cipher").words).toEqual(game().teams[team].words);
      for (const w of game().teams[team].words) expect(wire(room, foe)).not.toContain(`"${w}"`);

      expect(play(room, encoder, { type: "clues", clues: [game().teams[team].words[0], "b", "c"] })).toBe(room);
      room = play(room, encoder, { type: "clues", clues: ["satu", "dua", "tiga"] });
      const code = game().code!;
      if (game().phase.kind === "intercept") {
        room = play(room, foe, { type: "draft", guess: [code[0], null, null] });
        expect(see(room, foe, "cipher").draft).toEqual([code[0], null, null]);
        expect(see(room, mate, "cipher").draft).toBeNull();
        expect(play(room, mate, { type: "lock", guess: code })).toBe(room);
        room = play(room, foe, { type: "lock", guess: [code[1], code[0], code[2]] });
      }
      expect(wire(room, mate)).not.toContain("interceptGuess");
      expect(play(room, encoder, { type: "lock", guess: code })).toBe(room);
      room = play(room, mate, { type: "lock", guess: code });
      expect(game().phase.kind).toBe("reveal");
      room = play(room, host, { type: "next" });
      expect(game().phase.kind).toBe("encode");
    }
  });

  it("finds another Encoder when one is gone", () => {
    let room = started("cipher");
    const before = currentEncoder(stateOf(room, "cipher")).id;
    room = op(room, room.members[0].id, { op: "skip" });
    expect(currentEncoder(stateOf(room, "cipher")).id).not.toBe(before);
    expect(stateOf(room, "cipher").code).toHaveLength(3);
  });
});

describe("resonance in a room", () => {
  it("shows the target to the Seer only, until the reveal", () => {
    let room = started("resonance");
    const game = () => stateOf(room, "resonance");
    const host = room.members[0].id;
    for (let turn = 0; turn < 3; turn++) {
      const seer = currentSeer(game()).id;
      const team = game().currentTeam;
      const mate = game().players.find((p) => p.team === team && p.id !== seer)!.id;
      const foe = game().players.find((p) => p.team !== team)!.id;
      expect(see(room, seer, "resonance").target).toBe(game().target);
      for (const id of [mate, foe]) {
        expect(see(room, id, "resonance").target).toBeNull();
        expect(Object.keys(see(room, id, "resonance").pub)).not.toContain("target");
      }
      room = play(room, seer, { type: "clue", text: "Kopi" });
      expect(play(room, seer, { type: "dial", value: 90 })).toBe(room);
      room = play(room, mate, { type: "dial", value: 81.234 });
      expect(see(room, foe, "resonance").pub.dial).toBe(81.2);
      room = play(room, mate, { type: "lockDial", value: 70 });
      expect(game().phase.kind).toBe("rival");
      expect(play(room, mate, { type: "call", side: "left" })).toBe(room);
      room = play(room, foe, { type: "call", side: "left" });
      expect(game().phase.kind).toBe("reveal");
      room = play(room, host, { type: "next" });
      if (game().phase.kind === "over") return;
      expect(game().phase.kind).toBe("seer");
    }
  });
});

describe("kitsune in a room", () => {
  const kit = (room: Room) => {
    if (room.play?.game !== "kitsune") throw new Error("not kitsune");
    return room.play;
  };
  const nudge = (room: Room, id: string) => play(room, id, { type: "nudge" });
  /** Lets the clock run to the moment the server asked for, then nudges it. */
  const wait = (room: Room, id: string) => {
    const wake = see(room, id, "kitsune").wake;
    if (wake != null) clock = Math.max(clock, wake);
    return nudge(room, id);
  };
  const SECRET = ['"bots"', '"coming"', '"plans"', '"left"', '"deck"', '"hands"', "token"];
  /** A person on their own phone: what the view shows, and nothing else. */
  const person = (room: Room, id: string): Room => {
    const v = see(room, id, "kitsune");
    const move = botMove({ me: id, hand: v.hand ?? [], table: v.pub }, rng);
    if (move.type === "play") {
      if (move.bell) room = play(room, id, { type: "bell" });
      return play(room, id, { type: "card", card: move.card, color: move.color, target: move.target });
    }
    return play(room, id, { type: move.type });
  };

  it("fills empty seats one by one, deals, and keeps every hand and every stranger secret", () => {
    let room = table("kitsune", ["Ayu", "Budi"]);
    const [ayu, budi] = room.members;
    room = op(room, ayu.id, { op: "start" });
    expect(kit(room).state.phase.kind).toBe("seating");
    expect(see(room, budi.id, "kitsune").size).toBe(4);
    expect(see(room, budi.id, "kitsune").pub.players.map((p) => p.name)).toEqual(["Ayu", "Budi"]);
    expect(nudge(room, ayu.id)).toBe(room);
    for (const { player } of kit(room).table.coming) expect(wire(room, ayu.id)).not.toContain(`"${player.name}"`);

    room = wait(room, ayu.id);
    expect(see(room, ayu.id, "kitsune").pub.players).toHaveLength(3);
    room = wait(room, budi.id);
    room = wait(room, ayu.id);
    const s = kit(room).state;
    expect(s.phase.kind).toBe("play");
    expect(s.players).toHaveLength(4);

    for (const m of room.members) {
      const v = see(room, m.id, "kitsune");
      expect(v.hand?.map((c) => c.id).sort()).toEqual(s.hands[m.id].map((c) => c.id).sort());
      expect(Object.values(v.pub.counts)).toEqual([7, 7, 7, 7]);
      for (const word of SECRET) expect(wire(room, m.id)).not.toContain(word);
      for (const p of s.players) if (p.id !== m.id) for (const c of s.hands[p.id]) expect(wire(room, m.id)).not.toContain(`{"id":${c.id},`);
    }

    // The strangers play when their moment comes; the two friends play from their phones.
    const strangers = kit(room).table.bots;
    expect(strangers).toHaveLength(2);
    let seen = kit(room).state.n;
    let theirs = 0;
    for (let i = 0; i < 4000 && kit(room).state.phase.kind === "play"; i++) {
      const turn = onTurn(kit(room).state)!.id;
      room = room.members.some((m) => m.id === turn) ? person(room, turn) : wait(room, ayu.id);
      for (const word of SECRET) expect(wire(room, budi.id)).not.toContain(word);
      for (const e of kit(room).state.log.filter((e) => e.n > seen && strangers.includes(e.by))) {
        // A stranger never lets the clock run out: they play or draw in their own time.
        expect(e.kind).not.toBe("late");
        if (e.kind === "play") theirs++;
      }
      seen = kit(room).state.n;
    }
    expect(theirs).toBeGreaterThan(0);
    const over = see(room, ayu.id, "kitsune");
    expect(over.pub.phase.kind).toBe("over");
    expect(over.full).not.toBeNull();
    expect(over.wake).toBeNull();
  });

  it("shows the card just drawn to the one who drew it, and only the count to everyone else", () => {
    let room = table("kitsune", ["Ayu", "Budi"]);
    room = op(room, room.members[0].id, { op: "settings", settings: { seats: 2, timer: 30 } });
    room = op(room, room.members[0].id, { op: "start" });
    room = wait(room, room.members[0].id);
    const turn = onTurn(kit(room).state)!.id;
    const other = room.members.find((m) => m.id !== turn)!.id;
    room = play(room, turn, { type: "draw" });
    room = play(room, turn, { type: "draw" });
    const s = kit(room).state;
    expect(onTurn(s)!.id).toBe(turn);
    const mine = see(room, turn, "kitsune");
    expect(mine.drew).toBe(s.drew);
    expect(mine.pub.draws).toBe(2);
    const theirs = see(room, other, "kitsune");
    expect(theirs.drew).toBeNull();
    expect(theirs.pub.draws).toBe(2);
    expect(wire(room, other)).not.toContain(`{"id":${s.drew},`);
    room = play(room, turn, { type: "keep" });
    expect(onTurn(kit(room).state)!.id).toBe(other);
    expect(kit(room).state.hands[turn]).toHaveLength(9);
  });

  it("lets the clock play a turn nobody takes, sooner when the phone is gone", () => {
    let room = table("kitsune", ["Ayu", "Budi"]);
    room = op(room, room.members[0].id, { op: "settings", settings: { seats: 2, timer: 30 } });
    room = op(room, room.members[0].id, { op: "start" });
    room = wait(room, room.members[0].id);
    const s = kit(room).state;
    const turn = onTurn(s)!.id;
    const other = room.members.find((m) => m.id !== turn)!.id;
    expect(see(room, other, "kitsune").wake).toBe(s.turnAt + 30_000);
    room = op(room, turn, { op: "away" });
    const wake = see(room, other, "kitsune").wake!;
    expect(wake).toBeLessThan(s.turnAt + 30_000);
    clock = wake;
    room = nudge(room, other);
    expect(kit(room).state.hands[turn]).toHaveLength(8);
    expect(onTurn(kit(room).state)!.id).toBe(other);
  });

  it("seats a friend who arrives while the table fills, and plays on for one who leaves", () => {
    let room = table("kitsune", ["Ayu"]);
    const ayu = room.members[0];
    room = op(room, ayu.id, { op: "start" });
    expect(kit(room).table.coming).toHaveLength(3);
    room = ok(joinRoom(room, "Budi", at()));
    const budi = room.members[1];
    expect(kit(room).state.players.map((p) => p.name)).toEqual(["Ayu", "Budi"]);
    expect(kit(room).table.coming).toHaveLength(2);
    while (kit(room).state.phase.kind === "seating") room = wait(room, ayu.id);
    expect(see(room, budi.id, "kitsune").hand).toHaveLength(7);
    // Friends at one table talk to the whole table, whatever team the lobby gave them.
    room = op(room, ayu.id, { op: "chat", text: "siap semua" });
    expect(wire(room, budi.id)).toContain("siap semua");

    const late = ok(joinRoom(room, "Citra", at()));
    expect(see(late, late.members[2].id, "kitsune").hand).toBeNull();

    room = op(room, budi.id, { op: "leave" });
    expect(kit(room).table.bots).toContain(budi.id);
    expect(kit(room).state.players.some((p) => p.id === budi.id)).toBe(true);
    for (let i = 0; i < 4000 && kit(room).state.phase.kind === "play"; i++) {
      room = onTurn(kit(room).state)!.id === ayu.id ? person(room, ayu.id) : wait(room, ayu.id);
    }
    expect(kit(room).state.phase.kind).toBe("over");

    // Another game: the one who left does not sit down again.
    room = op(room, ayu.id, { op: "start" });
    const next = kit(room);
    expect([...next.state.players, ...next.table.coming.map((c) => c.player)].some((p) => p.id === budi.id || p.name === "Budi")).toBe(false);
  });

  it("sits strangers together on a quick match and keeps them from writing", () => {
    const made = createRoom({ code: "QKMT", game: "kitsune", name: "Ayu", lang: "en", quick: true }, at());
    let room = startQuick(ok(made), at());
    const ayu = room.members[0];
    expect(kit(room).state.phase.kind).toBe("seating");
    expect(viewRoom(room, ayu.id, clock)?.quick).toBe(true);
    const joined = joinQuick(room, "Budi", at());
    room = ok(joined);
    expect(kit(room).state.players).toHaveLength(2);
    for (const o of [{ op: "chat", text: "hi" }, { op: "start" }, { op: "lobby" }, { op: "kick", member: room.members[1].id }] as RoomOp[]) {
      expect(applyOp(room, ayu.id, o, at())).toEqual({ error: "denied" });
    }
    expect(viewRoom(room, ayu.id, clock)?.canTalk).toBe(false);
    while (kit(room).table.coming.length) room = wait(room, ayu.id);
    expect(joinQuick(room, "Citra", at())).toEqual({ error: "full" });
    expect(joinQuick(table("kitsune"), "Citra", at())).toEqual({ error: "full" });
  });
});
