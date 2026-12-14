import { describe, expect, it } from "vitest";
import { unveil, veil } from "./storage";
import { computeLeaderboard, computeTotals, type GameRecord } from "./stats";

describe("storage veil", () => {
  it("round trips secret data and hides it from plain view", () => {
    const secret = JSON.stringify({ key: ["red", "blue", "assassin"] });
    const encoded = veil(secret, "game123");
    expect(encoded).not.toContain("assassin");
    expect(unveil(encoded, "game123")).toBe(secret);
  });
});

describe("stats", () => {
  const records: GameRecord[] = [
    { id: "1", game: "codebreakers", at: 1, durationSec: 600, winnerLabel: "Red Team", winnerTeam: "red", players: ["Aiko", "Bima", "Chen", "Dewi"], winners: ["Aiko", "Bima"], summary: "", cardsRevealed: 12 },
    { id: "2", game: "codebreakers", at: 2, durationSec: 300, winnerLabel: "Blue Team", winnerTeam: "blue", players: ["aiko", "Bima", "Chen", "Dewi"], winners: ["Chen", "Dewi"], summary: "", assassin: true, cardsRevealed: 5 },
    { id: "3", game: "impostor", at: 3, durationSec: 240, winnerLabel: "Civilians", players: ["Aiko", "Chen", "Eka"], winners: ["Aiko", "Eka"], summary: "" },
  ];

  it("computes totals", () => {
    const t = computeTotals(records);
    expect(t.games).toBe(3);
    expect(t.redWins).toBe(1);
    expect(t.blueWins).toBe(1);
    expect(t.assassinHits).toBe(1);
    expect(t.cardsRevealed).toBe(17);
    expect(t.favorite).toBe("codebreakers");
    expect(t.minutes).toBe(19);
  });

  it("merges names case insensitively and ranks by wins", () => {
    const board = computeLeaderboard(records);
    const aiko = board.find((e) => e.name.toLowerCase() === "aiko")!;
    expect(aiko.games).toBe(3);
    expect(aiko.wins).toBe(2);
    expect(board[0].name.toLowerCase()).toBe("aiko");
  });
});
