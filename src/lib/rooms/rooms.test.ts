import { describe, expect, it } from "vitest";
import { aliveOrder } from "@/lib/games/impostor/engine";
import { currentEncoder } from "@/lib/games/cipher/engine";
import { currentSeer } from "@/lib/games/resonance/engine";
import { otherTeam } from "@/lib/games/teams";
import type { GameId } from "@/lib/games/registry";
import { mulberry32 } from "@/lib/random";
import { applyOp, createRoom, joinRoom, viewRoom } from "./room";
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
    const spies = () => stateOf(room, "codebreakers").players.filter((p) => p.role === "spymaster").map((p) => p.id);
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
