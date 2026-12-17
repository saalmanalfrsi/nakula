import { describe, expect, it } from "vitest";
import { mulberry32 } from "@/lib/random";
import { balanceTeams, finalizeNames, makePlayer, resizeRoster, setLeader, validateTeams, type RosterPlayer } from "./teams";
import {
  cipherOutcome,
  cipherReducer,
  createCipher,
  currentEncoder,
  isValidCode,
  newCode,
  pastCodes,
  slotNotes,
  type CipherPlayer,
  type CipherState,
} from "./cipher/engine";
import {
  createImpostor,
  DEFAULT_IMP_SETTINGS,
  impReducer,
  secretFor,
  tallyVotes,
  aliveOrder,
  type ImpPlayer,
  type ImpState,
} from "./impostor/engine";
import { createResonance, DEFAULT_RES_SETTINGS, resReducer, rivalCallCorrect, zonePoints, type ResPlayer } from "./resonance/engine";

describe("team helpers", () => {
  it("balances teams evenly with exactly one leader each", () => {
    const rng = mulberry32(4);
    for (let n = 4; n <= 12; n++) {
      const roster: RosterPlayer[] = Array.from({ length: n }, () => makePlayer(rng, "red"));
      const balanced = balanceTeams(roster, rng);
      const red = balanced.filter((p) => p.team === "red");
      const blue = balanced.filter((p) => p.team === "blue");
      expect(Math.abs(red.length - blue.length)).toBeLessThanOrEqual(1);
      expect(red.filter((p) => p.leader)).toHaveLength(1);
      expect(blue.filter((p) => p.leader)).toHaveLength(1);
      expect(validateTeams(balanced)).toBeNull();
    }
  });

  it("resizes rosters and keeps leaders valid", () => {
    const rng = mulberry32(5);
    let roster = resizeRoster([], 6, rng);
    expect(roster).toHaveLength(6);
    roster = setLeader(roster, roster.find((p) => p.team === "red" && !p.leader)!.id);
    roster = resizeRoster(roster, 4, rng);
    expect(roster).toHaveLength(4);
    expect(roster.filter((p) => p.leader)).toHaveLength(2);
  });

  it("fills empty names and separates duplicates", () => {
    const names = finalizeNames([{ name: "" }, { name: "Raka" }, { name: "raka " }, { name: "  " }]);
    expect(names.map((n) => n.name)).toEqual(["Player 1", "Raka", "raka 2", "Player 4"]);
  });
});

const cipherPlayers: CipherPlayer[] = [
  { id: "a", name: "A", team: "red" },
  { id: "b", name: "B", team: "red" },
  { id: "c", name: "C", team: "blue" },
  { id: "d", name: "D", team: "blue" },
];

function playCipherTurn(s: CipherState, opts: { decodeRight: boolean; interceptRight: boolean }, seed: number): CipherState {
  const rng = mulberry32(seed);
  s = cipherReducer(s, { type: "openEncode", rng });
  expect(s.phase.kind).toBe("encode");
  const code = s.code!;
  s = cipherReducer(s, { type: "submitClues", clues: ["one", "two", "three"] });
  const wrong = code.slice().reverse();
  if (s.phase.kind === "intercept") s = cipherReducer(s, { type: "intercept", guess: opts.interceptRight ? code : wrong });
  s = cipherReducer(s, { type: "decode", guess: opts.decodeRight ? code : wrong });
  expect(s.phase.kind).toBe("reveal");
  return cipherReducer(s, { type: "continue", now: 99 });
}

describe("cipher", () => {
  it("creates valid codes and eight distinct words", () => {
    const rng = mulberry32(1);
    for (let i = 0; i < 50; i++) expect(isValidCode(newCode(rng))).toBe(true);
    expect(isValidCode([1, 1, 2])).toBe(false);
    expect(isValidCode([1, 2, 5])).toBe(false);
    const s = createCipher({ players: cipherPlayers, rng: mulberry32(2), now: 0 });
    expect(new Set([...s.teams.red.words, ...s.teams.blue.words]).size).toBe(8);
  });

  it("runs the word viewing phases before the first handoff", () => {
    let s = createCipher({ players: cipherPlayers, rng: mulberry32(3), now: 0 });
    expect(s.phase).toEqual({ kind: "words", team: s.startingTeam });
    s = cipherReducer(s, { type: "wordsSeen" });
    s = cipherReducer(s, { type: "wordsSeen" });
    expect(s.phase.kind).toBe("handoff");
  });

  it("skips interception in round one and rotates encoders", () => {
    let s = createCipher({ players: cipherPlayers, rng: mulberry32(4), now: 0 });
    s = cipherReducer(cipherReducer(s, { type: "wordsSeen" }), { type: "wordsSeen" });
    const first = currentEncoder(s).id;
    s = cipherReducer(s, { type: "openEncode", rng: mulberry32(9) });
    s = cipherReducer(s, { type: "submitClues", clues: ["a", "b", "c"] });
    expect(s.phase.kind).toBe("decode");
    s = cipherReducer(s, { type: "decode", guess: s.code! });
    s = cipherReducer(s, { type: "continue", now: 1 });
    s = playCipherTurn(s, { decodeRight: true, interceptRight: false }, 10);
    expect(s.round).toBe(2);
    expect(currentEncoder(s).id).not.toBe(first);
    s = cipherReducer(s, { type: "openEncode", rng: mulberry32(11) });
    s = cipherReducer(s, { type: "submitClues", clues: ["a", "b", "c"] });
    expect(s.phase.kind).toBe("intercept");
  });

  it("declares a winner after two interceptions", () => {
    let s = createCipher({ players: cipherPlayers, rng: mulberry32(5), now: 0 });
    s = cipherReducer(cipherReducer(s, { type: "wordsSeen" }), { type: "wordsSeen" });
    const starter = s.startingTeam;
    let seed = 20;
    while (s.phase.kind !== "over") {
      // The starting team keeps getting intercepted by the rivals from round two.
      const isStarter = s.currentTeam === starter;
      s = playCipherTurn(s, { decodeRight: true, interceptRight: isStarter }, seed++);
    }
    expect(s.phase.kind).toBe("over");
    if (s.phase.kind === "over") expect(s.phase.winner).toBe(starter === "red" ? "blue" : "red");
  });

  it("scores outcomes, draws and the round limit", () => {
    expect(cipherOutcome({ red: { interceptions: 0, misses: 0 }, blue: { interceptions: 0, misses: 0 } }, 3, 8)).toBeNull();
    expect(cipherOutcome({ red: { interceptions: 0, misses: 2 }, blue: { interceptions: 0, misses: 0 } }, 3, 8)?.winner).toBe("blue");
    expect(cipherOutcome({ red: { interceptions: 1, misses: 0 }, blue: { interceptions: 0, misses: 1 } }, 8, 8)?.winner).toBe("red");
    expect(cipherOutcome({ red: { interceptions: 1, misses: 1 }, blue: { interceptions: 0, misses: 0 } }, 8, 8)?.winner).toBe("draw");
  });

  it("builds public slot notes only from revealed records", () => {
    let s = createCipher({ players: cipherPlayers, rng: mulberry32(6), now: 0 });
    s = cipherReducer(cipherReducer(s, { type: "wordsSeen" }), { type: "wordsSeen" });
    const team = s.currentTeam;
    s = cipherReducer(s, { type: "openEncode", rng: mulberry32(1) });
    const code = s.code!;
    s = cipherReducer(s, { type: "submitClues", clues: ["x", "y", "z"] });
    expect(slotNotes(s, team).flat()).toHaveLength(0);
    s = cipherReducer(s, { type: "decode", guess: code });
    const notes = slotNotes(s, team);
    expect(notes[code[0] - 1]).toEqual(["x"]);
  });
});

const impPlayers: ImpPlayer[] = ["A", "B", "C", "D", "E", "F"].map((n) => ({ id: n.toLowerCase(), name: n }));

function runToVote(s: ImpState): ImpState {
  while (s.phase.kind === "reveal") s = impReducer(s, { type: "revealNext" });
  while (s.phase.kind === "clues") s = impReducer(s, { type: "submitClue", text: "hint" });
  expect(s.phase.kind).toBe("discuss");
  return impReducer(s, { type: "startVote" });
}

describe("the impostor", () => {
  it("hands civilians one word and impostors another", () => {
    const s = createImpostor({ players: impPlayers, settings: DEFAULT_IMP_SETTINGS, rng: mulberry32(7), now: 0 });
    const imp = s.impostorIds[0];
    expect(s.impostorIds).toHaveLength(1);
    const civ = impPlayers.find((p) => p.id !== imp)!.id;
    expect(secretFor(s, civ)).toEqual({ isImpostor: false, word: s.civilianWord });
    expect(secretFor(s, imp).word).toBe(s.impostorWord);
    expect(s.impostorWord).not.toBe(s.civilianWord);
    const blind = createImpostor({ players: impPlayers, settings: { ...DEFAULT_IMP_SETTINGS, mode: "blind" }, rng: mulberry32(7), now: 0 });
    expect(secretFor(blind, blind.impostorIds[0])).toEqual({ isImpostor: true, word: null });
  });

  it("caps impostors for small groups", () => {
    const small = createImpostor({ players: impPlayers.slice(0, 4), settings: { ...DEFAULT_IMP_SETTINGS, impostors: 2 }, rng: mulberry32(1), now: 0 });
    expect(small.impostorIds).toHaveLength(1);
  });

  it("tallies votes and detects ties", () => {
    expect(tallyVotes({ a: "b", c: "b", d: "a" }, ["b"])).toMatchObject({ eliminatedId: "b", wasImpostor: true, tie: false });
    expect(tallyVotes({ a: "b", b: "a" }, ["b"])).toMatchObject({ eliminatedId: null, tie: true });
  });

  it("lets civilians win by voting out the impostor", () => {
    let s = createImpostor({ players: impPlayers, settings: DEFAULT_IMP_SETTINGS, rng: mulberry32(8), now: 0 });
    s = runToVote(s);
    const imp = s.impostorIds[0];
    for (const voter of aliveOrder(s)) {
      const target = voter === imp ? aliveOrder(s).find((id) => id !== imp)! : imp;
      s = impReducer(s, { type: "castVote", voterId: voter, targetId: target });
    }
    expect(s.phase).toMatchObject({ kind: "tally", tally: { eliminatedId: imp, wasImpostor: true } });
    s = impReducer(s, { type: "resolveTally", now: 5 });
    expect(s.phase).toMatchObject({ kind: "over", winner: "civilians" });
  });

  it("rejects self votes and out of turn votes", () => {
    let s = createImpostor({ players: impPlayers, settings: DEFAULT_IMP_SETTINGS, rng: mulberry32(9), now: 0 });
    s = runToVote(s);
    const [first, second] = aliveOrder(s);
    expect(impReducer(s, { type: "castVote", voterId: first, targetId: first })).toBe(s);
    expect(impReducer(s, { type: "castVote", voterId: second, targetId: first })).toBe(s);
  });

  it("lets impostors win once they match the civilians", () => {
    const four = impPlayers.slice(0, 4);
    let s = createImpostor({ players: four, settings: { ...DEFAULT_IMP_SETTINGS, voteMode: "open" }, rng: mulberry32(10), now: 0 });
    const imp = s.impostorIds[0];
    for (let round = 0; round < 2 && s.phase.kind !== "over"; round++) {
      s = runToVote(s);
      const civilian = s.alive.find((id) => id !== imp)!;
      s = impReducer(s, { type: "openVote", targetId: civilian });
      s = impReducer(s, { type: "resolveTally", now: 1 });
    }
    expect(s.phase).toMatchObject({ kind: "over", winner: "impostors" });
  });

  it("offers a last guess to a caught blind impostor", () => {
    let s = createImpostor({ players: impPlayers, settings: { ...DEFAULT_IMP_SETTINGS, mode: "blind", voteMode: "open" }, rng: mulberry32(11), now: 0 });
    s = runToVote(s);
    s = impReducer(s, { type: "openVote", targetId: s.impostorIds[0] });
    s = impReducer(s, { type: "resolveTally", now: 1 });
    expect(s.phase.kind).toBe("lastGuess");
    expect(impReducer(s, { type: "lastGuess", correct: true, now: 2 }).phase).toMatchObject({ winner: "impostors" });
  });
});

const resPlayers: ResPlayer[] = [
  { id: "a", name: "A", team: "red" },
  { id: "b", name: "B", team: "red" },
  { id: "c", name: "C", team: "blue" },
  { id: "d", name: "D", team: "blue" },
];

describe("resonance", () => {
  it("scores bands correctly", () => {
    expect(zonePoints(50, 50)).toBe(4);
    expect(zonePoints(50, 52.5)).toBe(4);
    expect(zonePoints(50, 55)).toBe(3);
    expect(zonePoints(50, 61)).toBe(2);
    expect(zonePoints(50, 70)).toBe(0);
    expect(rivalCallCorrect("left", 30, 50)).toBe(true);
    expect(rivalCallCorrect("right", 30, 50)).toBe(false);
  });

  it("plays turns until a team reaches the goal", () => {
    const rng = mulberry32(12);
    let s = createResonance({ players: resPlayers, settings: { ...DEFAULT_RES_SETTINGS, goal: 7 }, rng, now: 0 });
    let guard = 0;
    while (s.phase.kind !== "over" && guard++ < 200) {
      s = resReducer(s, { type: "openSeer" });
      s = resReducer(s, { type: "giveClue", clue: "something" });
      // Red aims perfectly, blue guesses wildly.
      s = resReducer(s, { type: "setDial", value: s.currentTeam === "red" ? s.target : (s.target + 50) % 100 });
      s = resReducer(s, { type: "lockDial" });
      s = resReducer(s, { type: "rivalCall", call: "left" });
      expect(s.phase.kind).toBe("reveal");
      s = resReducer(s, { type: "continue", rng, now: guard });
    }
    expect(s.phase).toMatchObject({ kind: "over", winner: "red" });
    expect(s.scores.red).toBeGreaterThanOrEqual(7);
  });

  it("does not move the dial outside the guessing phase", () => {
    const s = createResonance({ players: resPlayers, settings: DEFAULT_RES_SETTINGS, rng: mulberry32(13), now: 0 });
    expect(resReducer(s, { type: "setDial", value: 10 })).toBe(s);
  });
});

describe("public projections", () => {
  it("strip every secret field", async () => {
    const { createCipher, publicCipher } = await import("./cipher/engine");
    const { createImpostor, publicImp, DEFAULT_IMP_SETTINGS } = await import("./impostor/engine");
    const { createResonance, publicRes, DEFAULT_RES_SETTINGS } = await import("./resonance/engine");
    const { mulberry32 } = await import("@/lib/random");
    const players = [
      { id: "a", name: "A", team: "red" as const },
      { id: "b", name: "B", team: "red" as const },
      { id: "c", name: "C", team: "blue" as const },
      { id: "d", name: "D", team: "blue" as const },
    ];
    const cipher = createCipher({ players, rng: mulberry32(1), now: 0 });
    const pc = JSON.stringify(publicCipher(cipher));
    for (const w of [...cipher.teams.red.words, ...cipher.teams.blue.words]) expect(pc).not.toContain(`"${w}"`);
    expect(publicCipher(cipher)).not.toHaveProperty("code");

    const imp = createImpostor({ players, settings: DEFAULT_IMP_SETTINGS, rng: mulberry32(2), now: 0 });
    const pi = JSON.stringify(publicImp(imp));
    expect(pi).not.toContain(imp.civilianWord);
    expect(publicImp(imp)).not.toHaveProperty("impostorIds");

    const res = createResonance({ players, settings: DEFAULT_RES_SETTINGS, rng: mulberry32(3), now: 0 });
    expect(publicRes(res)).not.toHaveProperty("target");
  });
});

describe("clues said out loud", () => {
  it("lets Cipher go on without words and keeps the codes that were shown", () => {
    let s = createCipher({ players: cipherPlayers, rng: mulberry32(21), now: 0 });
    s = cipherReducer(cipherReducer(s, { type: "wordsSeen" }), { type: "wordsSeen" });
    const team = s.currentTeam;
    s = cipherReducer(s, { type: "openEncode", rng: mulberry32(22) });
    const code = s.code!;
    s = cipherReducer(s, { type: "sayClues" });
    expect(s.phase.kind).toBe("decode");
    expect(pastCodes(s, team)).toEqual([]);
    s = cipherReducer(s, { type: "decode", guess: code });
    expect(pastCodes(s, team)).toEqual([{ round: 1, code }]);
  });

  it("moves Resonance from the Seer to the dial", () => {
    const players: ResPlayer[] = cipherPlayers;
    let s = createResonance({ players, settings: DEFAULT_RES_SETTINGS, rng: mulberry32(23), now: 0 });
    expect(resReducer(s, { type: "sayClue" })).toBe(s);
    s = resReducer(resReducer(s, { type: "openSeer" }), { type: "sayClue" });
    expect(s).toMatchObject({ phase: { kind: "guess" }, clue: "", dial: 50 });
  });
});
