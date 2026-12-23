"use client";

import { Field, Segmented, Toggle } from "@/components/ui/controls";
import { SEATS, TURN_CLOCKS, type KitSettings } from "@/lib/games/kitsune/engine";
import type { KitEvent } from "@/lib/games/kitsune/engine";
import { defineCopy, useCopy } from "@/lib/i18n";
import { recordGame } from "@/lib/stats";
import type { KitView } from "@/lib/rooms/kitsune";

/** Mask drawings worn at the table, by the number each player was given. */
export const TABLE_MASKS = ["nk-kitsune", "nk-okame", "nk-hyottoko", "nk-mask", "nk-okina"];

export const maskId = (mask: number) => TABLE_MASKS[mask % TABLE_MASKS.length];

export const PLAY_COPY = defineCopy({
  en: {
    seats: "Seats at the table",
    seatsHint: "Empty seats are filled with other players.",
    turnClock: "Seconds per turn",
    stack: "Stack +2 and +4",
    looking: "Finding players",
    seated: "Everyone is here",
    yourTurn: "Your turn",
    turnOf: (name: string) => `${name}'s turn`,
    draw: "Draw",
    drawMore: "Draw again",
    take: (n: number) => `Draw ${n}`,
    done: "Done",
    pick: "Pick the next color",
    cancel: "Cancel",
    ring: "Ring",
    catchThem: (name: string) => `Catch ${name}`,
    swapWho: "Who do you swap hands with?",
    cards: (n: number) => (n === 1 ? "1 card" : `${n} cards`),
    watching: "You join at the next game. For now, watch the table.",
    you: "You",
    winner: (name: string) => `${name} wins`,
    youWin: "You win",
    points: (n: number) => `${n} points`,
    again: "Find another table",
    leave: "Leave",
    ev: {
      draw: (who: string, me: boolean, n: number) => (me ? `You draw ${n}` : `${who} draws ${n}`),
      take: (who: string, me: boolean, n: number) => (me ? `You draw ${n}` : `${who} draws ${n}`),
      keep: (who: string, me: boolean) => (me ? "You are done" : `${who} is done`),
      skipped: (who: string, me: boolean) => (me ? "You are skipped" : `${who} is skipped`),
      bell: (who: string, me: boolean) => (me ? "You ring the bell" : `${who} rings the bell`),
      caught: (who: string, target: string) => `${who} caught ${target}`,
      late: (who: string, me: boolean) => (me ? "Your time ran out" : `${who} ran out of time`),
      sit: (who: string) => `${who} sat down`,
      stand: (who: string) => `${who} left`,
      turned: "The order turns around",
      swap: (who: string, me: boolean, target: string) => (me ? `You swap hands with ${target}` : `${who} swaps hands with ${target}`),
      fireworks: (who: string, me: boolean) => (me ? "Fireworks! Everyone else draws one" : `Fireworks from ${who}! Everyone else draws one`),
      wave: "Wave! Every hand moves on one seat",
      again: (who: string, me: boolean) => (me ? "You go again" : `${who} goes again`),
      fan: (who: string, me: boolean, n: number) => (me ? `Your Fan lays down ${n} more` : `${who}'s Fan lays down ${n} more`),
    },
  },
  id: {
    seats: "Kursi di meja",
    seatsHint: "Kursi kosong diisi pemain lain.",
    turnClock: "Detik per giliran",
    stack: "Tumpuk +2 dan +4",
    looking: "Mencari pemain",
    seated: "Semua sudah duduk",
    yourTurn: "Giliranmu",
    turnOf: (name: string) => `Giliran ${name}`,
    draw: "Ambil",
    drawMore: "Ambil lagi",
    take: (n: number) => `Ambil ${n}`,
    done: "Selesai",
    pick: "Pilih warna berikutnya",
    cancel: "Batal",
    ring: "Bunyikan",
    catchThem: (name: string) => `Tangkap ${name}`,
    swapWho: "Tukar kartu dengan siapa?",
    cards: (n: number) => `${n} kartu`,
    watching: "Kamu ikut di permainan berikutnya. Sementara ini, tonton dulu.",
    you: "Kamu",
    winner: (name: string) => `${name} menang`,
    youWin: "Kamu menang",
    points: (n: number) => `${n} poin`,
    again: "Cari meja lagi",
    leave: "Keluar",
    ev: {
      draw: (who: string, me: boolean, n: number) => (me ? `Kamu ambil ${n}` : `${who} ambil ${n}`),
      take: (who: string, me: boolean, n: number) => (me ? `Kamu ambil ${n}` : `${who} ambil ${n}`),
      keep: (who: string, me: boolean) => (me ? "Kamu selesai" : `${who} selesai`),
      skipped: (who: string, me: boolean) => (me ? "Giliranmu dilewati" : `${who} dilewati`),
      bell: (who: string, me: boolean) => (me ? "Kamu bunyikan lonceng" : `${who} bunyikan lonceng`),
      caught: (who: string, target: string) => `${who} menangkap ${target}`,
      late: (who: string, me: boolean) => (me ? "Waktumu habis" : `Waktu ${who} habis`),
      sit: (who: string) => `${who} masuk`,
      stand: (who: string) => `${who} keluar`,
      turned: "Arah giliran berbalik",
      swap: (who: string, _me: boolean, target: string) => `${who} tukar kartu dengan ${target}`,
      fireworks: (who: string, me: boolean) => (me ? "Kembang api! Yang lain ambil satu" : `Kembang api dari ${who}! Yang lain ambil satu`),
      wave: "Ombak! Semua kartu pindah satu kursi",
      again: (who: string, me: boolean) => (me ? "Kamu jalan lagi" : `${who} jalan lagi`),
      fan: (who: string, me: boolean, n: number) => (me ? `Kipasmu ikut menurunkan ${n} kartu` : `Kipas ${who} ikut menurunkan ${n} kartu`),
    },
  },
});

export function KitSettingsFields({ settings, onChange }: { settings: KitSettings; onChange: (next: KitSettings) => void }) {
  const t = useCopy(PLAY_COPY);
  return (
    <>
      <Field label={t.seats} hint={t.seatsHint}>
        <Segmented label={t.seats} value={settings.seats} onChange={(v) => onChange({ ...settings, seats: v })} options={SEATS.map((n) => ({ value: n, label: String(n) }))} />
      </Field>
      <Field label={t.turnClock}>
        <Segmented
          label={t.turnClock}
          value={settings.timer}
          onChange={(v) => onChange({ ...settings, timer: v })}
          options={TURN_CLOCKS.map((n) => ({ value: n, label: String(n) }))}
        />
      </Field>
      <Toggle checked={settings.stack} onChange={(v) => onChange({ ...settings, stack: v })} label={t.stack} />
    </>
  );
}

/** One line about something that just happened at the table. */
export function useEventLine(): (e: KitEvent, nameOf: (id: string) => string, me: string) => string | null {
  const t = useCopy(PLAY_COPY);
  return (e, nameOf, me) => {
    const who = e.by === me ? t.you : nameOf(e.by);
    const mine = e.by === me;
    switch (e.kind) {
      case "draw":
        return t.ev.draw(who, mine, e.total ?? e.count);
      case "take":
        return t.ev.take(who, mine, e.count);
      case "keep":
        return t.ev.keep(who, mine);
      case "skipped":
        return t.ev.skipped(who, mine);
      case "bell":
        return t.ev.bell(who, mine);
      case "caught":
        return t.ev.caught(who, e.target === me ? t.you : nameOf(e.target));
      case "swap":
        return t.ev.swap(who, mine, e.target === me ? t.you.toLowerCase() : nameOf(e.target));
      case "fireworks":
        return t.ev.fireworks(who, mine);
      case "wave":
        return t.ev.wave;
      case "again":
        return t.ev.again(who, mine);
      case "late":
        return t.ev.late(who, mine);
      case "sit":
        return t.ev.sit(who);
      case "stand":
        return t.ev.stand(who);
      case "play":
        if (e.also?.length) return t.ev.fan(who, mine, e.also.length);
        return e.card.face === "turn" ? t.ev.turned : null;
    }
    return null;
  };
}

/** Saves a finished game on this device. Counted once, however often it is called. */
export function recordKitsune(play: KitView): void {
  const { pub } = play;
  if (pub.phase.kind !== "over") return;
  const { winner, at } = pub.phase;
  const name = pub.players.find((p) => p.id === winner)?.name ?? "";
  recordGame({
    id: pub.id,
    game: "kitsune",
    at,
    durationSec: Math.round((at - pub.startedAt) / 1000),
    winnerLabel: name,
    winnerTeam: null,
    outcome: { code: "kit", winner: name },
    players: pub.players.map((p) => p.name),
    winners: [name],
    summary: `${name} was the first to empty their hand.`,
  });
}
