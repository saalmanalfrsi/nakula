/**
 * Language neutral game outcomes. Finished games store a code plus numbers;
 * the text is written at display time, so history reads well in English and
 * Indonesian. Older records without a code fall back to their stored text.
 */

import { defineCopy, type Lang } from "./copy";
import type { CipherReason } from "./games/cipher/engine";
import type { ImpReason } from "./games/impostor/engine";
import type { Team } from "./games/teams";
import { COMMON } from "./strings";

export type WinnerKey = Team | "draw" | "civilians" | "impostors";

export type Outcome =
  | { code: "cb.assassin"; loser: Team; turn: number }
  | { code: "cb.complete"; winner: Team; agents: number; turns: number }
  | { code: "cipher"; reason: CipherReason; winner: Team | "draw" }
  | { code: "imp"; reason: ImpReason }
  | { code: "res"; winner: Team; score: number; rival: number }
  | { code: "kit"; winner: string };

const OUTCOME = defineCopy({
  en: {
    civilians: "Civilians",
    impostors: "Impostors",
    cbAssassin: (loser: string, turn: number) => `${loser} found the Assassin on turn ${turn}.`,
    cbComplete: (winner: string, agents: number, turns: number) => `${winner} found all ${agents} agents in ${turns} turns.`,
    cipher: {
      intercepts: (team: string) => `${team} intercepted two codes.`,
      misses: (team: string) => `${team} missed its own code twice.`,
      draw: () => "Both teams ended with the same record.",
      final: (team: string) => `The last round is done. ${team} has the better record.`,
      edge: (team: string) => `Both teams hit the limit. ${team} has the better record.`,
    } as Record<CipherReason, (team: string) => string>,
    imp: {
      unmasked: "Every Impostor was unmasked.",
      outnumbered: "The Impostors now match the civilians.",
      guessed: "Caught, but the Impostor guessed the word.",
      missed: "The Impostor was caught and missed the word.",
    } as Record<ImpReason, string>,
    res: (winner: string, score: number, rival: number) => `${winner} won ${score} to ${rival}.`,
    kit: (winner: string) => `${winner} was the first to empty their hand.`,
  },
  id: {
    civilians: "Warga",
    impostors: "Impostor",
    cbAssassin: (loser: string, turn: number) => `${loser} membuka Assassin di giliran ${turn}.`,
    cbComplete: (winner: string, agents: number, turns: number) => `${winner} menemukan ${agents} agen dalam ${turns} giliran.`,
    cipher: {
      intercepts: (team: string) => `${team} berhasil menyadap dua kode.`,
      misses: (team: string) => `${team} dua kali gagal memecahkan kodenya sendiri.`,
      draw: () => "Kedua tim berakhir dengan catatan yang sama.",
      final: (team: string) => `Ronde terakhir selesai. ${team} punya catatan lebih baik.`,
      edge: (team: string) => `Kedua tim mencapai batas. ${team} punya catatan lebih baik.`,
    },
    imp: {
      unmasked: "Semua Impostor terbongkar.",
      outnumbered: "Jumlah Impostor kini menyamai warga.",
      guessed: "Tertangkap, tapi Impostor berhasil menebak katanya.",
      missed: "Impostor tertangkap dan salah menebak kata.",
    },
    res: (winner: string, score: number, rival: number) => `${winner} menang ${score} lawan ${rival}.`,
    kit: (winner: string) => `${winner} yang pertama menghabiskan kartu.`,
  },
});

export function winnerText(key: WinnerKey, lang: Lang): string {
  const c = COMMON[lang];
  const o = OUTCOME[lang];
  if (key === "red" || key === "blue") return c.team[key];
  if (key === "draw") return c.draw;
  return key === "civilians" ? o.civilians : o.impostors;
}

const CIPHER_REASONS: CipherReason[] = ["intercepts", "misses", "draw", "final", "edge"];
const IMP_REASONS: ImpReason[] = ["unmasked", "outnumbered", "guessed", "missed"];

export function isCipherReason(value: unknown): value is CipherReason {
  return CIPHER_REASONS.includes(value as CipherReason);
}

export function isImpReason(value: unknown): value is ImpReason {
  return IMP_REASONS.includes(value as ImpReason);
}

/** Text for a Cipher ending. Older saves stored English sentences; those pass through. */
export function cipherReasonText(reason: string, winner: Team | "draw", lang: Lang): string {
  if (!isCipherReason(reason)) return reason;
  const team = COMMON[lang].team;
  // "misses" names the team that lost; the others name the winner.
  const named = winner === "draw" ? "" : reason === "misses" ? team[winner === "red" ? "blue" : "red"] : team[winner];
  return OUTCOME[lang].cipher[reason](named);
}

export function impReasonText(reason: string, lang: Lang): string {
  return isImpReason(reason) ? OUTCOME[lang].imp[reason] : reason;
}

export function outcomeText(outcome: Outcome, lang: Lang): string {
  const o = OUTCOME[lang];
  const team = COMMON[lang].team;
  switch (outcome.code) {
    case "cb.assassin":
      return o.cbAssassin(team[outcome.loser], outcome.turn);
    case "cb.complete":
      return o.cbComplete(team[outcome.winner], outcome.agents, outcome.turns);
    case "cipher":
      return cipherReasonText(outcome.reason, outcome.winner, lang);
    case "imp":
      return impReasonText(outcome.reason, lang);
    case "res":
      return o.res(team[outcome.winner], outcome.score, outcome.rival);
    case "kit":
      return o.kit(outcome.winner);
  }
}
