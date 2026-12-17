import { describe, expect, it } from "vitest";
import { mulberry32 } from "@/lib/random";
import { otherTeam, type Team } from "@/lib/games/teams";
import { WORD_DECKS } from "@/lib/games/words";
import {
  boardLayout,
  createGame,
  DEFAULT_CB_SETTINGS,
  guessesLeft,
  publicBoard,
  reducer,
  remaining,
  sanitizeRestored,
  spymasterBoard,
  validateClue,
  type CbPlayer,
  type CbSettings,
  type CbState,
  MAX_CLUE_SECONDS,
} from "./engine";

const players: CbPlayer[] = [
  { id: "a", name: "Aiko", team: "red", role: "spymaster" },
  { id: "b", name: "Bima", team: "red", role: "guesser" },
  { id: "c", name: "Chen", team: "blue", role: "spymaster" },
  { id: "d", name: "Dewi", team: "blue", role: "guesser" },
];

function start(seed = 1, settings: Partial<CbSettings> = {}): CbState {
  return createGame({
    players,
    settings: { ...DEFAULT_CB_SETTINGS, ...settings },
    rng: mulberry32(seed),
    now: 1000,
  });
}

function toGuessing(state: CbState, count = 2): CbState {
  let s = reducer(state, { type: "openKey" });
  // Pick a clue that is guaranteed not to clash with board words.
  s = reducer(s, { type: "giveClue", word: "Zyzzyva", count });
  expect(s.phase.kind).toBe("guessing");
  return s;
}

const indexOf = (s: CbState, identity: string, skip: number[] = []) =>
  s.key.findIndex((id, i) => id === identity && !s.revealed[i] && !skip.includes(i));

describe("board setup", () => {
  it("deals the correct identity counts for both board sizes", () => {
    for (const size of [25, 20] as const) {
      for (let seed = 1; seed < 40; seed++) {
        const s = start(seed, { boardSize: size });
        const layout = boardLayout(size);
        const count = (id: string) => s.key.filter((k) => k === id).length;
        expect(s.key).toHaveLength(size);
        expect(s.words).toHaveLength(size);
        expect(new Set(s.words).size).toBe(size);
        expect(count(s.startingTeam)).toBe(layout.starting);
        expect(count(otherTeam(s.startingTeam))).toBe(layout.other);
        expect(count("neutral")).toBe(layout.neutral);
        expect(count("assassin")).toBe(1);
        expect(s.currentTeam).toBe(s.startingTeam);
      }
    }
  });

  it("randomizes layouts between games", () => {
    const a = start(11);
    const b = start(12);
    expect(a.key.join()).not.toBe(b.key.join());
    expect(a.words.join()).not.toBe(b.words.join());
  });

  it("uses only words from the chosen deck, each fitting on a card", () => {
    for (const difficulty of ["easy", "normal", "hard"] as const) {
      const s = start(5, { difficulty });
      s.words.forEach((w) => expect(WORD_DECKS[difficulty]).toContain(w));
      expect(WORD_DECKS[difficulty].length).toBeGreaterThanOrEqual(25);
      WORD_DECKS[difficulty].forEach((w) => expect(w.length).toBeLessThanOrEqual(9));
    }
  });

  it("respects a fixed starting team and opens on the first handover", () => {
    const s = createGame({ players, settings: { ...DEFAULT_CB_SETTINGS, startingTeam: "blue" }, rng: mulberry32(3), now: 0 });
    expect(s.startingTeam).toBe("blue");
    expect(s.phase.kind).toBe("handoff");
  });

  it("moves saves from the retired role screen to the handover", () => {
    const s = start(4);
    const { clueTimer: _gone, ...oldSettings } = s.settings;
    void _gone;
    const saved = { ...s, settings: oldSettings, phase: { kind: "roles" }, rolesSeen: ["a"] } as unknown as typeof s;
    const restored = sanitizeRestored(saved);
    expect(restored.phase.kind).toBe("handoff");
    expect(reducer(restored, { type: "openKey" }).timeLeft).toBeNull();
  });
});

describe("privacy", () => {
  it("never exposes identities of unrevealed cards on the public board", () => {
    const s = toGuessing(start(7));
    const board = publicBoard(s);
    board.forEach((card) => {
      expect(card.revealed).toBe(false);
      expect(card.identity).toBeNull();
      expect(Object.keys(card)).toEqual(["index", "word", "revealed", "identity"]);
    });
    const own = indexOf(s, s.currentTeam);
    const after = reducer(s, { type: "guess", index: own, now: 2000 });
    const pub = publicBoard(after);
    expect(pub[own].identity).toBe(s.currentTeam);
    expect(pub.filter((c) => c.identity !== null)).toHaveLength(1);
  });

  it("refuses to read the key outside the spymaster phase", () => {
    const s = start(8);
    expect(() => spymasterBoard(s)).toThrow();
    const open = reducer(s, { type: "openKey" });
    expect(spymasterBoard(open)).toHaveLength(25);
    expect(sanitizeRestored(open).phase.kind).toBe("handoff");
  });
});

describe("clues", () => {
  it("rejects clues that break the rules", () => {
    const s = start(9);
    expect(validateClue(s, "")).toBeTruthy();
    expect(validateClue(s, "two words")).toBeTruthy();
    expect(validateClue(s, s.words[0].toLowerCase())).toBeTruthy();
    expect(validateClue(s, `${s.words[0]}S`)).toBeTruthy();
    expect(validateClue(s, "Zyzzyva")).toBeNull();
    const open = reducer(s, { type: "openKey" });
    const blocked = reducer(open, { type: "giveClue", word: s.words[3], count: 2 });
    expect(blocked.phase.kind).toBe("spymaster");
  });

  it("allows guesses up to the number plus one, or unlimited for zero", () => {
    const s = toGuessing(start(10), 1);
    expect(guessesLeft(s)).toBe(2);
    const unlimited = toGuessing(start(10), 0);
    expect(guessesLeft(unlimited)).toBe(Infinity);
  });
});

describe("clue timer", () => {
  const open = (clueTimer: number) => reducer(start(31, { clueTimer, timer: 45 }), { type: "openKey" });

  it("starts with the key and passes the turn when it runs out", () => {
    let s = open(2);
    const team = s.currentTeam;
    expect(s.timeLeft).toBe(2);
    s = reducer(s, { type: "tick", now: 1 });
    expect(s.phase.kind).toBe("spymaster");
    s = reducer(s, { type: "tick", now: 2 });
    expect(s.phase).toMatchObject({ kind: "turnEnd", reason: "clueTimeout" });
    expect(s.clue).toBeNull();
    expect(s.history).toHaveLength(0);
    expect(() => spymasterBoard(s)).toThrow();
    s = reducer(s, { type: "nextTurn" });
    expect(s.currentTeam).toBe(otherTeam(team));
    expect(reducer(s, { type: "openKey" }).timeLeft).toBe(2);
  });

  it("adds time on request, up to a ceiling", () => {
    let s = open(60);
    s = reducer(s, { type: "addClueTime" });
    expect(s.timeLeft).toBe(90);
    for (let i = 0; i < 40; i++) s = reducer(s, { type: "addClueTime" });
    expect(s.timeLeft).toBe(MAX_CLUE_SECONDS);
    const off = open(0);
    expect(off.timeLeft).toBeNull();
    expect(reducer(off, { type: "addClueTime" })).toBe(off);
    expect(reducer(off, { type: "tick", now: 1 })).toBe(off);
  });

  it("does not refill when the key is closed and opened again", () => {
    let s = open(60);
    s = reducer(s, { type: "tick", now: 1 });
    s = reducer(s, { type: "closeKey" });
    expect(reducer(s, { type: "tick", now: 2 })).toBe(s);
    s = reducer(s, { type: "openKey" });
    expect(s.timeLeft).toBe(59);
  });

  it("hands over to the guessing timer once the clue is given", () => {
    const s = reducer(open(60), { type: "giveClue", word: "Zyzzyva", count: 1 });
    expect(s.phase.kind).toBe("guessing");
    expect(s.timeLeft).toBe(45);
  });
});

describe("guessing rules", () => {
  it("continues after a correct guess and ends at the guess limit", () => {
    let s = toGuessing(start(21), 1);
    const team = s.currentTeam;
    const first = indexOf(s, team);
    s = reducer(s, { type: "guess", index: first, now: 1 });
    expect(s.phase.kind).toBe("guessing");
    const second = indexOf(s, team);
    s = reducer(s, { type: "guess", index: second, now: 2 });
    expect(s.phase).toMatchObject({ kind: "turnEnd", reason: "limit" });
    s = reducer(s, { type: "nextTurn" });
    expect(s.currentTeam).toBe(otherTeam(team));
    expect(s.turn).toBe(2);
    expect(s.phase.kind).toBe("handoff");
  });

  it("ends the turn on a neutral card", () => {
    let s = toGuessing(start(22));
    s = reducer(s, { type: "guess", index: indexOf(s, "neutral"), now: 1 });
    expect(s.phase).toMatchObject({ kind: "turnEnd", reason: "neutral" });
  });

  it("ends the turn on an opponent card", () => {
    let s = toGuessing(start(23));
    s = reducer(s, { type: "guess", index: indexOf(s, otherTeam(s.currentTeam)), now: 1 });
    expect(s.phase).toMatchObject({ kind: "turnEnd", reason: "opponent" });
  });

  it("loses instantly on the assassin", () => {
    let s = toGuessing(start(24));
    const team = s.currentTeam;
    s = reducer(s, { type: "guess", index: indexOf(s, "assassin"), now: 5000 });
    expect(s.phase).toMatchObject({ kind: "over", winner: otherTeam(team), reason: "assassin" });
    expect(s.endedAt).toBe(5000);
  });

  it("ignores repeated or invalid guesses", () => {
    const s = toGuessing(start(25));
    const idx = indexOf(s, s.currentTeam);
    const once = reducer(s, { type: "guess", index: idx, now: 1 });
    expect(reducer(once, { type: "guess", index: idx, now: 2 })).toBe(once);
    expect(reducer(once, { type: "guess", index: 99, now: 2 })).toBe(once);
    // Guessing is impossible outside the guessing phase.
    const fresh = start(25);
    expect(reducer(fresh, { type: "guess", index: 0, now: 1 })).toBe(fresh);
  });

  it("requires at least one guess before passing", () => {
    const s = toGuessing(start(26));
    expect(reducer(s, { type: "endTurn" })).toBe(s);
    const guessed = reducer(s, { type: "guess", index: indexOf(s, s.currentTeam), now: 1 });
    expect(reducer(guessed, { type: "endTurn" }).phase).toMatchObject({ kind: "turnEnd", reason: "passed" });
  });

  it("ends the turn when the timer runs out", () => {
    let s = toGuessing(start(27, { timer: 2 }));
    expect(s.timeLeft).toBe(2);
    s = reducer(s, { type: "tick", now: 1 });
    expect(s.timeLeft).toBe(1);
    s = reducer(s, { type: "tick", now: 2 });
    expect(s.phase).toMatchObject({ kind: "turnEnd", reason: "timeout" });
  });

  it("awards the win to a team that finds all of its cards", () => {
    let s = toGuessing(start(28), 0);
    const team = s.currentTeam;
    while (s.phase.kind === "guessing") {
      s = reducer(s, { type: "guess", index: indexOf(s, team), now: 9 });
    }
    expect(s.phase).toMatchObject({ kind: "over", winner: team, reason: "complete" });
    expect(remaining(s, team)).toBe(0);
  });

  it("gives the win to the rival when their last card is revealed for them", () => {
    let s = toGuessing(start(29), 0);
    const team = s.currentTeam;
    const rival: Team = otherTeam(team);
    // Reveal all but one rival card through rival turns, then the current team flips the last one.
    const rivalCards = s.key.map((id, i) => (id === rival ? i : -1)).filter((i) => i >= 0);
    const revealed = s.revealed.slice();
    rivalCards.slice(0, -1).forEach((i) => (revealed[i] = true));
    s = { ...s, revealed };
    s = reducer(s, { type: "guess", index: rivalCards[rivalCards.length - 1], now: 1 });
    expect(s.phase).toMatchObject({ kind: "over", winner: rival, reason: "complete" });
  });
});

describe("full simulated games", () => {
  it("always terminates with a single winner across many seeds", () => {
    for (let seed = 100; seed < 160; seed++) {
      const rng = mulberry32(seed);
      let s = start(seed, { boardSize: seed % 2 ? 25 : 20 });
      let guard = 0;
      while (s.phase.kind !== "over" && guard++ < 500) {
        if (s.phase.kind === "handoff") s = reducer(s, { type: "openKey" });
        else if (s.phase.kind === "spymaster") s = reducer(s, { type: "giveClue", word: "Qwxyz", count: 1 + Math.floor(rng() * 3) });
        else if (s.phase.kind === "guessing") {
          const hidden = s.revealed.map((r, i) => (r ? -1 : i)).filter((i) => i >= 0);
          s = reducer(s, { type: "guess", index: hidden[Math.floor(rng() * hidden.length)], now: guard });
        } else if (s.phase.kind === "turnEnd") s = reducer(s, { type: "nextTurn" });
      }
      expect(s.phase.kind).toBe("over");
      if (s.phase.kind === "over") {
        const w = s.phase.winner;
        if (s.phase.reason === "complete") expect(remaining(s, w)).toBe(0);
        else expect(s.key[s.phase.lastIndex!]).toBe("assassin");
      }
    }
  });
});

describe("clues said out loud", () => {
  it("only needs the number of cards and allows one guess more", () => {
    const s = reducer(reducer(start(5), { type: "openKey" }), { type: "sayClue", count: 2 });
    expect(s.phase.kind).toBe("guessing");
    expect(s.clue).toEqual({ word: "", count: 2 });
    expect(guessesLeft(s)).toBe(3);
    expect(s.history[s.history.length - 1]).toMatchObject({ team: s.currentTeam, word: "", count: 2 });
  });

  it("does nothing while the key is still covered", () => {
    const s = start(5);
    expect(reducer(s, { type: "sayClue", count: 2 })).toBe(s);
  });

  it("ends a turn at once when a deadline has passed", () => {
    const thinking = reducer(start(6), { type: "openKey" });
    expect(reducer(thinking, { type: "timeUp" }).phase).toMatchObject({ kind: "turnEnd", reason: "clueTimeout" });
    expect(reducer(toGuessing(start(6)), { type: "timeUp" }).phase).toMatchObject({ kind: "turnEnd", reason: "timeout" });
  });
});
