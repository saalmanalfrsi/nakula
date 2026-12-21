"use client";

/** What every screen inside a room shares: who is here, who runs it, the clock and the words. */

import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { PlateButton } from "@/components/ui/PlateButton";
import type { GameId } from "@/lib/games/registry";
import type { Team } from "@/lib/games/teams";
import { defineCopy, useCopy } from "@/lib/i18n";
import type { RoomLink } from "@/lib/rooms/client";
import { startProblem } from "@/lib/rooms/start";
import { hostOf, isAway, STALL_AFTER, type RoomMember, type RoomView, type ViewOf } from "@/lib/rooms/types";
import { haptic } from "@/lib/settings";
import { playSound } from "@/lib/sound";
import { COMMON } from "@/lib/strings";

export const ROOM_COPY = defineCopy({
  en: {
    own: "Own phones",
    name: "Your name",
    create: "Open a room",
    playNow: "Play now",
    forFriends: "Open a room for friends",
    haveCode: "Got a code from a friend?",
    codeLabel: "Room code, four letters",
    backTo: (code: string) => `Back to room ${code}`,
    offline: "No connection. Try again.",
    busy: "Too many tries. Wait a moment.",
    waitsForYou: (host: string) => `${host} is waiting for you`,
    room: (code: string) => `Room ${code}`,
    join: "Join",
    closed: "This room has closed",
    full: "This room is full",
    newRoom: "Open a new room",
    share: "Send the link",
    copied: "Link copied",
    invite: (game: string, code: string) => `Play ${game} with me on NAKULA. Room ${code}`,
    players: "Players",
    settings: "Settings",
    game: "Game",
    start: "Start",
    rematch: "Play again",
    shuffle: "Shuffle teams",
    you: "you",
    away: "away",
    guesser: "Guesser",
    toTeam: (name: string, team: string) => `Move ${name} to the ${team}`,
    makeLeader: (name: string) => `Make ${name} the Spymaster`,
    kick: (name: string) => `Remove ${name}`,
    hostStarts: (host: string) => `${host} starts the game`,
    youStart: (n: number) => (n === 1 ? "Only you so far" : `${n} people here`),
    needPlayers: (n: number) => `Needs at least ${n} players`,
    needTeam: (team: string) => `${team} needs at least 2 players`,
    leave: "Leave the room",
    leaveTitle: "Leave this room?",
    leaveBody: (code: string) => `You can come back with the code ${code}.`,
    stay: "Stay",
    toLobby: "Back to the lobby",
    reconnecting: "Connecting again",
    chat: "Chat",
    teamChat: (team: string) => `${team} chat`,
    write: "Write something",
    send: "Send",
    quiet: "Nobody has written yet.",
    noTalk: { codebreakers: "Spymasters only speak through their clues.", cipher: "You hold the code, so no writing now.", resonance: "You saw the target, so no writing now.", impostor: "", kitsune: "" } as Record<GameId, string>,
    waitingFor: (who: string) => `Waiting for ${who}`,
    and: "and",
    skip: "Skip",
    next: "Continue",
    hostNext: (host: string) => `${host} continues`,
    startTutorial: "Guide me on my turn",
  },
  id: {
    own: "HP masing-masing",
    name: "Namamu",
    create: "Buka ruang",
    playNow: "Main sekarang",
    forFriends: "Buka ruang untuk teman",
    haveCode: "Dapat kode dari teman?",
    codeLabel: "Kode ruang, empat huruf",
    backTo: (code: string) => `Kembali ke ruang ${code}`,
    offline: "Koneksi terputus. Coba lagi.",
    busy: "Terlalu sering mencoba. Tunggu sebentar.",
    waitsForYou: (host: string) => `${host} sudah menunggu`,
    room: (code: string) => `Ruang ${code}`,
    join: "Ikut main",
    closed: "Ruang ini sudah tutup",
    full: "Ruang ini sudah penuh",
    newRoom: "Buka ruang baru",
    share: "Kirim tautannya",
    copied: "Tautan tersalin",
    invite: (game: string, code: string) => `Main ${game} bareng aku di NAKULA. Ruang ${code}`,
    players: "Pemain",
    settings: "Pengaturan",
    game: "Game",
    start: "Mulai",
    rematch: "Main lagi",
    shuffle: "Acak tim",
    you: "kamu",
    away: "sedang pergi",
    guesser: "Penebak",
    toTeam: (name: string, team: string) => `Pindahkan ${name} ke ${team}`,
    makeLeader: (name: string) => `Jadikan ${name} Spymaster`,
    kick: (name: string) => `Keluarkan ${name}`,
    hostStarts: (host: string) => `${host} yang memulai`,
    youStart: (n: number) => (n === 1 ? "Baru kamu di sini" : `${n} orang di sini`),
    needPlayers: (n: number) => `Butuh minimal ${n} pemain`,
    needTeam: (team: string) => `${team} butuh minimal 2 pemain`,
    leave: "Keluar dari ruang",
    leaveTitle: "Keluar dari ruang ini?",
    leaveBody: (code: string) => `Kamu bisa masuk lagi dengan kode ${code}.`,
    stay: "Tetap di sini",
    toLobby: "Kembali ke lobi",
    reconnecting: "Menyambung lagi",
    chat: "Obrolan",
    teamChat: (team: string) => `Obrolan ${team}`,
    write: "Tulis sesuatu",
    send: "Kirim",
    quiet: "Belum ada yang menulis.",
    noTalk: { codebreakers: "Spymaster hanya bicara lewat petunjuk.", cipher: "Kamu memegang kodenya, jadi jangan menulis dulu.", resonance: "Kamu sudah lihat targetnya, jadi jangan menulis dulu.", impostor: "", kitsune: "" },
    waitingFor: (who: string) => `Menunggu ${who}`,
    and: "dan",
    skip: "Lewati",
    next: "Lanjut",
    hostNext: (host: string) => `${host} yang melanjutkan`,
    startTutorial: "Pandu aku saat giliranku",
  },
});

interface RoomValue {
  view: RoomView;
  me: RoomMember;
  host: RoomMember;
  amHost: boolean;
  /** Members whose phone has been away for a while. */
  away: ReadonlySet<string>;
  skew: number;
  send: RoomLink["send"];
  act: RoomLink["act"];
}

const RoomContext = createContext<RoomValue | null>(null);

export function useRoomValue(): RoomValue {
  const value = useContext(RoomContext);
  if (!value) throw new Error("Used outside a room");
  return value;
}

/**
 * The room together with the match this screen was opened for. The screen
 * keeps its last picture while it fades out, even if the next match has begun.
 */
export function usePlay<G extends GameId>(game: G): RoomValue & { play: ViewOf<G> } {
  const value = useRoomValue();
  const [kept, setKept] = useState(value.view.play);
  const fresh = value.view.play;
  const same = fresh && kept && fresh.game === kept.game && fresh.pub.id === kept.pub.id;
  if (same && fresh !== kept) setKept(fresh);
  if (kept?.game !== game) throw new Error(`Not playing ${game}`);
  return { ...value, play: (same ? fresh : kept) as ViewOf<G> };
}

/** The server's clock, as this phone knows it. */
function useServerNow(since: number, skew: number, every: number): number {
  const [now, setNow] = useState(since);
  useEffect(() => {
    const tick = () => setNow(Date.now() + skew);
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, every);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [skew, every]);
  return Math.max(now, since);
}

export function RoomProvider({ view, skew, send, act, children }: { view: RoomView; skew: number; send: RoomLink["send"]; act: RoomLink["act"]; children: React.ReactNode }) {
  // Nobody announces that a phone has been away too long, so each one looks for itself.
  const now = useServerNow(view.now, skew, 3000);
  const me = view.members.find((m) => m.id === view.me) ?? view.members[0];
  const host = hostOf(view.members, now) ?? me;
  const gone = view.members.filter((m) => isAway(m, now)).map((m) => m.id).join(" ");
  const value = useMemo(
    () => ({ view, me, host, amHost: host.id === me.id, away: new Set(gone.split(" ")), skew, send, act }),
    [view, me, host, gone, skew, send, act],
  );
  return <RoomContext value={value}>{children}</RoomContext>;
}

/** Whole seconds until the deadline. Reports the end to the server, which has the last word. */
export function useCountdown(deadline: number | null): number | null {
  const { view, skew, act, amHost } = useRoomValue();
  const [now, setNow] = useState(0);
  const told = useRef(0);
  useEffect(() => {
    if (deadline == null) return;
    // One phone speaks first; the others only step in if it does not.
    const slack = amHost ? 0 : 2500;
    const tick = () => {
      const at = Date.now() + skew;
      setNow(at);
      if (at >= deadline + slack && Date.now() - told.current > 3000) {
        told.current = Date.now();
        void act({ type: "timeout" });
      }
    };
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [deadline, skew, act, amHost]);
  return deadline == null ? null : Math.max(0, Math.ceil((deadline - Math.max(now, view.now)) / 1000));
}

/** Names in a sentence: "Budi", "Budi and Sari", "Budi, Sari and Tono". */
export function useNames(): (names: string[]) => string {
  const t = useCopy(ROOM_COPY);
  return (names) => (names.length < 2 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} ${t.and} ${names[names.length - 1]}`);
}

/** The host may pass over someone after this long, or at once when their phone is gone. */
const HOST_PATIENCE = 45_000;

/**
 * Says who everyone is waiting for. When that takes too long, or they have
 * left, it offers to go on without them.
 */
export function Waiting({ ids, label, className = "" }: { ids: string[]; label?: string; className?: string }) {
  const t = useCopy(ROOM_COPY);
  const names = useNames();
  const { view, amHost, skew, send } = useRoomValue();
  const now = useServerNow(view.now, skew, 1000);
  const [busy, setBusy] = useState(false);
  const here = view.members.filter((m) => ids.includes(m.id));
  const gone = here.every((m) => isAway(m, now));
  const waited = now - view.since;
  const maySkip = amHost ? gone || waited > HOST_PATIENCE : waited > STALL_AFTER;
  return (
    <div className={`flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-center ${className}`} role="status">
      <p className="text-balance font-bold text-haze">
        {label ?? t.waitingFor(names(here.map((m) => m.name)))}
        <span className="dots" aria-hidden />
      </p>
      {maySkip && (
        <button
          type="button"
          disabled={busy}
          className="plate plate--ghost plate--sm"
          onClick={async () => {
            setBusy(true);
            await send({ op: "skip" });
            setBusy(false);
          }}
        >
          {t.skip}
        </button>
      )}
    </div>
  );
}

/** Shows a change at once and falls back to the server's value when that has settled. */
export function useEcho<T>(value: T, send: (next: T) => void): [T, (next: T) => void] {
  const [local, setLocal] = useState<{ value: T; at: number } | null>(null);
  const key = JSON.stringify(value);
  const mine = local ? JSON.stringify(local.value) : null;
  useEffect(() => {
    if (!local) return;
    // Once the server agrees there is nothing left to bridge.
    const id = setTimeout(() => setLocal(null), key === mine ? 0 : 1800);
    return () => clearTimeout(id);
  }, [local, key, mine]);
  return [
    local ? local.value : value,
    (next) => {
      setLocal({ value: next, at: Date.now() });
      send(next);
    },
  ];
}

/** A sound and a tap on the hand when this phone's owner is up. */
export function useTurnCue(mine: boolean): void {
  useEffect(() => {
    if (!mine) return;
    playSound("turn");
    haptic([18, 60, 18]);
  }, [mine]);
}

/** Moves everyone on from a result. Only the host's phone has the button. */
export function HostNext() {
  const t = useCopy(ROOM_COPY);
  const { amHost, host, act } = useRoomValue();
  const [busy, setBusy] = useState(false);
  if (!amHost) return <p className="text-center font-bold text-haze">{t.hostNext(host.name)}</p>;
  return (
    <PlateButton
      variant="primary"
      size="lg"
      className="w-full"
      sound="turn"
      loading={busy}
      onClick={async () => {
        setBusy(true);
        await act({ type: "next" });
        setBusy(false);
      }}
    >
      {t.next}
    </PlateButton>
  );
}

/** Why the host cannot start yet, in words. */
export function useStartProblem(): string | null {
  const t = useCopy(ROOM_COPY);
  const c = useCopy(COMMON);
  const { view } = useRoomValue();
  const problem = startProblem(view);
  if (!problem) return null;
  return "players" in problem ? t.needPlayers(problem.players) : t.needTeam(c.team[problem.team]);
}

/** What follows a finished match. */
/** What happens after a game. `stack` keeps the buttons one above the other on any screen. */
export function ResultActions({ className = "mt-12", stack = false }: { className?: string; stack?: boolean } = {}) {
  const t = useCopy(ROOM_COPY);
  const { amHost, host, send } = useRoomValue();
  const problem = useStartProblem();
  const [busy, setBusy] = useState(false);
  if (!amHost) return <p className={`relative ${className} text-center font-bold text-haze`}>{t.hostNext(host.name)}</p>;
  const run = async (op: "start" | "lobby") => {
    setBusy(true);
    await send({ op });
    setBusy(false);
  };
  return (
    <div className={`relative ${className} flex flex-col items-stretch justify-center gap-3 ${stack ? "" : "sm:flex-row sm:items-center"}`}>
      {!problem && (
        <PlateButton variant="primary" size="lg" sound="reveal" loading={busy} onClick={() => void run("start")}>
          {t.rematch}
        </PlateButton>
      )}
      <PlateButton variant={problem ? "primary" : "secondary"} size="lg" disabled={busy} onClick={() => void run("lobby")}>
        {t.toLobby}
      </PlateButton>
    </div>
  );
}

export const idsOf = (members: { id: string; team: Team }[], team: Team, except?: string) => members.filter((m) => m.team === team && m.id !== except).map((m) => m.id);
