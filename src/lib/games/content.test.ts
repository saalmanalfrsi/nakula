import { describe, expect, it } from "vitest";
import { mulberry32 } from "@/lib/random";
import { cipherReasonText, impReasonText, outcomeText, winnerText } from "@/lib/records";
import { COMMON } from "@/lib/strings";
import { freshPick } from "./fresh";
import { SIGILS_BY_LANG, WORD_DECKS_BY_LANG } from "./words";
import { CATEGORIES, PAIRS_BY_LANG } from "./impostor/words";
import { SPECTRA_BY_LANG } from "./resonance/spectra";
import { createGame, DEFAULT_CB_SETTINGS, validateClue, type CbPlayer } from "./codebreakers/engine";
import { cipherOutcome, createCipher, DEFAULT_CIPHER_SETTINGS } from "./cipher/engine";
import { createImpostor, DEFAULT_IMP_SETTINGS } from "./impostor/engine";
import { createResonance, DEFAULT_RES_SETTINGS, resReducer } from "./resonance/engine";
import { finalizeNames } from "./teams";

const LANGS = ["en", "id"] as const;

describe("fresh picks", () => {
  const pool = Array.from({ length: 40 }, (_, i) => `W${i}`);

  it("never repeats a word until the pool runs low", () => {
    const rng = mulberry32(3);
    let recent: string[] = [];
    const seen = new Set<string>();
    // 40 words, 10 per match: four matches use every word exactly once.
    for (let match = 0; match < 4; match++) {
      const { picked, recent: next } = freshPick(pool, recent, 10, rng, String);
      expect(new Set(picked).size).toBe(10);
      for (const w of picked) {
        expect(seen.has(w)).toBe(false);
        seen.add(w);
      }
      recent = next;
    }
    expect(seen.size).toBe(40);
  });

  it("starts a new cycle without reusing the previous match", () => {
    const rng = mulberry32(9);
    let recent: string[] = [];
    let last: string[] = [];
    for (let match = 0; match < 30; match++) {
      const { picked, recent: next } = freshPick(pool, recent, 12, rng, String);
      expect(picked).toHaveLength(12);
      expect(picked.some((w) => last.includes(w))).toBe(false);
      expect(next.length).toBeLessThanOrEqual(pool.length - 12);
      last = picked;
      recent = next;
    }
  });

  it("copes with a pool smaller than the request", () => {
    const { picked } = freshPick(["A", "B"], ["A"], 5, mulberry32(1), String);
    expect(picked.sort()).toEqual(["A", "B"]);
  });
});

describe("word content", () => {
  it.each(LANGS)("has large, clean Codebreakers decks in %s", (lang) => {
    for (const deck of Object.values(WORD_DECKS_BY_LANG[lang])) {
      expect(deck.length).toBeGreaterThanOrEqual(180);
      expect(new Set(deck).size).toBe(deck.length);
      for (const word of deck) expect(word).toMatch(/^[A-Z]{2,9}$/);
    }
  });

  it.each(LANGS)("has enough sigils, pairs and spectra in %s", (lang) => {
    expect(SIGILS_BY_LANG[lang].length).toBeGreaterThanOrEqual(300);
    for (const category of CATEGORIES) {
      const pairs = PAIRS_BY_LANG[lang][category];
      expect(pairs.length).toBeGreaterThanOrEqual(15);
      for (const [a, b] of pairs) {
        expect(a.trim()).not.toBe("");
        expect(a.toLowerCase()).not.toBe(b.toLowerCase());
      }
    }
    const spectra = SPECTRA_BY_LANG[lang];
    expect(spectra.length).toBeGreaterThanOrEqual(90);
    expect(new Set(spectra.map((s) => `${s.left}|${s.right}`)).size).toBe(spectra.length);
  });
});

describe("engines accept fresh content", () => {
  const players: CbPlayer[] = [
    { id: "a", name: "A", team: "red", role: "spymaster" },
    { id: "b", name: "B", team: "red", role: "guesser" },
    { id: "c", name: "C", team: "blue", role: "spymaster" },
    { id: "d", name: "D", team: "blue", role: "guesser" },
  ];

  it("deals the Codebreakers words it is given", () => {
    const words = WORD_DECKS_BY_LANG.id.normal.slice(0, 25);
    const s = createGame({ players, settings: DEFAULT_CB_SETTINGS, words, rng: mulberry32(2), now: 0 });
    expect([...s.words].sort()).toEqual([...words].sort());
  });

  it("falls back to its own deck when the words do not fit", () => {
    const s = createGame({ players, settings: DEFAULT_CB_SETTINGS, words: ["ONE", "TWO"], rng: mulberry32(2), now: 0 });
    expect(s.words).toHaveLength(25);
    expect(new Set(s.words).size).toBe(25);
  });

  it("reports clue problems as codes", () => {
    const s = createGame({ players, settings: DEFAULT_CB_SETTINGS, rng: mulberry32(5), now: 0 });
    expect(validateClue(s, "")).toEqual({ code: "empty" });
    expect(validateClue(s, "two words")).toEqual({ code: "spaces" });
    expect(validateClue(s, s.words[0])).toEqual({ code: "onBoard", word: s.words[0] });
  });

  it("splits the injected sigils between both Cipher teams", () => {
    const words = SIGILS_BY_LANG.id.slice(0, 8);
    const s = createCipher({
      players: players.map(({ id, name, team }) => ({ id, name, team })),
      settings: DEFAULT_CIPHER_SETTINGS,
      words,
      rng: mulberry32(7),
      now: 0,
    });
    expect([...s.teams.red.words, ...s.teams.blue.words].sort()).toEqual([...words].sort());
  });

  it("uses the Impostor deal it is given", () => {
    const s = createImpostor({
      players: players.map(({ id, name }) => ({ id, name })),
      settings: DEFAULT_IMP_SETTINGS,
      deal: { category: "food", categoryLabel: "Makanan", pair: ["Nasi goreng", "Mie goreng"] },
      rng: mulberry32(4),
      now: 0,
    });
    expect(s.categoryLabel).toBe("Makanan");
    expect(["Nasi goreng", "Mie goreng"]).toContain(s.civilianWord);
  });

  it("only draws Resonance cards from the given slice", () => {
    const spectra = SPECTRA_BY_LANG.id.slice(0, 3);
    let s = createResonance({
      players: players.map(({ id, name, team }) => ({ id, name, team })),
      settings: DEFAULT_RES_SETTINGS,
      spectra,
      rng: mulberry32(8),
      now: 0,
    });
    const rng = mulberry32(11);
    s = resReducer(s, { type: "openSeer" });
    for (let i = 0; i < 10; i++) {
      expect(spectra).toContainEqual(s.spectrum);
      s = resReducer(s, { type: "redraw", rng });
    }
  });
});

describe("language neutral outcomes", () => {
  it("returns codes from cipherOutcome and writes them in both languages", () => {
    const out = cipherOutcome({ red: { interceptions: 0, misses: 2 }, blue: { interceptions: 0, misses: 0 } }, 3, 8);
    expect(out).toEqual({ winner: "blue", reason: "misses" });
    // "misses" names the team that slipped, not the winner.
    expect(cipherReasonText("misses", "blue", "en")).toContain("Red Team");
    expect(cipherReasonText("misses", "blue", "id")).toContain("Tim Merah");
    // Older saves stored a sentence; it passes through untouched.
    expect(cipherReasonText("Old text.", "red", "id")).toBe("Old text.");
  });

  it("writes every outcome in both languages", () => {
    expect(outcomeText({ code: "cb.assassin", loser: "red", turn: 4 }, "id")).toBe("Tim Merah membuka Assassin di giliran 4.");
    expect(outcomeText({ code: "res", winner: "blue", score: 10, rival: 7 }, "en")).toBe("Blue Team won 10 to 7.");
    expect(impReasonText("unmasked", "id")).toBe("Semua Impostor terbongkar.");
    expect(winnerText("civilians", "id")).toBe("Warga");
  });

  it("names empty seats in the chosen language", () => {
    const names = finalizeNames([{ name: "" }, { name: "Sari" }, { name: "" }], COMMON.id.player);
    expect(names.map((p) => p.name)).toEqual(["Pemain 1", "Sari", "Pemain 3"]);
  });
});
