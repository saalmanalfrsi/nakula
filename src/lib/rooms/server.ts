/** Request handling for rooms: reading passes, saving without losing anyone's move, live updates. */

import { cryptoRng } from "@/lib/random";
import { applyOp, createRoom, joinQuick, joinRoom, newCode, startQuick, type Moment, type Outcome } from "./room";
import { roomStore } from "./store";
import type { Lang } from "@/lib/copy";
import type { GameId } from "@/lib/games/registry";
import type { Room, RoomError, RoomOp, RoomPass, StoredMember } from "./types";

const TRIES = 12;

const moment = (): Moment => ({ now: Date.now(), rng: cryptoRng() });

/** Changes a room and saves it, starting over whenever another phone got in between. */
async function change(code: string, fn: (room: Room, at: Moment) => Outcome & { pass?: StoredMember }): Promise<Outcome & { pass?: StoredMember }> {
  const store = roomStore();
  if (!store) return { error: "gone" };
  for (let i = 0; i < TRIES; i++) {
    const room = await store.get(code);
    if (!room) return { error: "gone" };
    const result = fn(room, moment());
    if ("error" in result || result.room === room) return result;
    const next = { ...result.room, rev: room.rev + 1 };
    if (await store.put(next, room.rev)) return { ...result, room: next };
    await new Promise((r) => setTimeout(r, 15 + i * 20));
  }
  return { error: "busy" };
}

export async function openRoom(input: { game: GameId; name: string; lang: Lang }): Promise<{ code: string; pass: RoomPass } | { error: RoomError }> {
  const store = roomStore();
  if (!store) return { error: "gone" };
  for (let i = 0; i < TRIES; i++) {
    const at = moment();
    const made = createRoom({ ...input, code: newCode(at.rng) }, at);
    if ("error" in made || !made.pass) return { error: "error" in made ? made.error : "busy" };
    if (await store.put(made.room, 0)) return { code: made.room.code, pass: passOf(made.pass) };
  }
  return { error: "busy" };
}

/**
 * Finds a table for one player: the one another player opened a moment ago,
 * if it still has a seat, or a new one that starts filling at once.
 */
export async function quickRoom(input: { game: GameId; name: string; lang: Lang }): Promise<{ code: string; pass: RoomPass } | { error: RoomError }> {
  const store = roomStore();
  if (!store) return { error: "gone" };
  const note = `quick:${input.game}:${input.lang}`;
  const open = await store.note(note).catch(() => null);
  if (open) {
    const joined = await change(open, (room, at) => joinQuick(room, input.name, at));
    if (!("error" in joined) && joined.pass) return { code: open, pass: passOf(joined.pass) };
  }
  for (let i = 0; i < TRIES; i++) {
    const at = moment();
    const made = createRoom({ ...input, code: newCode(at.rng), quick: true }, at);
    if ("error" in made || !made.pass) return { error: "error" in made ? made.error : "busy" };
    const room = startQuick(made.room, at);
    if (!(await store.put(room, 0))) continue;
    // Others are sent here until the last seat is about to be taken.
    const seated = room.play?.game === "kitsune" ? room.play.table.coming.at(-1)?.at : null;
    if (seated) await store.setNote(note, room.code, (seated - at.now) / 1000 - 1).catch(() => {});
    return { code: room.code, pass: passOf(made.pass) };
  }
  return { error: "busy" };
}

export async function enterRoom(code: string, name: string): Promise<{ code: string; pass: RoomPass } | { error: RoomError }> {
  const joined = await change(code, (room, at) => joinRoom(room, name, at));
  if ("error" in joined) return joined;
  return joined.pass ? { code, pass: passOf(joined.pass) } : { error: "busy" };
}

const passOf = ({ id, token }: StoredMember): RoomPass => ({ id, token });

/** The member a request speaks for, or null when the pass does not fit. */
export function memberOf(room: Room, pass: RoomPass | null): StoredMember | null {
  if (!pass) return null;
  return room.members.find((m) => m.id === pass.id && m.token === pass.token) ?? null;
}

export function sendOp(code: string, pass: RoomPass | null, op: RoomOp): Promise<Outcome> {
  return change(code, (room, at) => (memberOf(room, pass) ? applyOp(room, pass!.id, op, at) : { error: "gone" }));
}

/** Marks a phone as present on a new connection. */
export function arrive(code: string, pass: RoomPass, conn: string): Promise<Outcome> {
  return change(code, (room) => {
    if (!memberOf(room, pass)) return { error: "gone" };
    return { room: { ...room, members: room.members.map((m) => (m.id === pass.id ? { ...m, conn, away: 0 } : m)) } };
  });
}

/** Marks a phone as away, unless it has already connected again. */
export function depart(code: string, pass: RoomPass, conn: string): Promise<Outcome> {
  return change(code, (room, { now }) => {
    const me = memberOf(room, pass);
    if (!me || me.conn !== conn || me.away) return { room };
    return { room: { ...room, members: room.members.map((m) => (m.id === me.id ? { ...m, away: now } : m)) } };
  });
}

/* ───────── Live updates ───────── */

interface Hub {
  listeners: Set<(room: Room) => void>;
  latest: Room | null;
  stop: AbortController;
}

/** One subscription per room in this server, shared by every phone connected to it. */
const hubs = new Map<string, Hub>();

/** How often a hub looks for a change it may have missed. */
const RECHECK = 30_000;

function openHub(code: string): Hub {
  const store = roomStore();
  const hub: Hub = { listeners: new Set(), latest: null, stop: new AbortController() };
  const { signal } = hub.stop;
  const tell = (room: Room) => {
    if (hub.latest && room.rev <= hub.latest.rev) return;
    hub.latest = room;
    hub.listeners.forEach((listener) => listener(room));
  };
  const check = async () => {
    const room = await store?.get(code).catch(() => null);
    if (room && !signal.aborted) tell(room);
  };
  const timer = setInterval(check, RECHECK);
  signal.addEventListener("abort", () => clearInterval(timer));
  void (async () => {
    while (!signal.aborted && store) {
      // The subscription may take a moment, so look once more after it stands.
      const late = setTimeout(check, 400);
      try {
        await store.watch(code, tell, signal);
      } catch {
        // Lost the database for a moment. Try again below.
      }
      clearTimeout(late);
      if (!signal.aborted) await new Promise((r) => setTimeout(r, 700));
    }
  })();
  return hub;
}

/** Calls back with the room now and after every change. Returns a function that stops it. */
export function follow(code: string, first: Room, onRoom: (room: Room) => void): () => void {
  const hub = hubs.get(code) ?? openHub(code);
  hubs.set(code, hub);
  if (!hub.latest || first.rev > hub.latest.rev) hub.latest = first;
  hub.listeners.add(onRoom);
  onRoom(hub.latest);
  return () => {
    hub.listeners.delete(onRoom);
    if (hub.listeners.size === 0 && hubs.get(code) === hub) {
      hubs.delete(code);
      hub.stop.abort();
    }
  };
}

/* ───────── Requests ───────── */

const STATUS: Record<RoomError, number> = { gone: 404, full: 409, name: 400, busy: 503, denied: 403 };

export function refusal(error: RoomError): Response {
  return Response.json({ error }, { status: STATUS[error] });
}

/** Reads a small JSON body. Anything odd becomes an empty object. */
export async function readBody(request: Request): Promise<Record<string, unknown>> {
  try {
    const text = await request.text();
    const body: unknown = text.length <= 4000 ? JSON.parse(text) : null;
    return body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export function readPass(value: unknown): RoomPass | null {
  const [id, token] = typeof value === "string" ? value.replace(/^Bearer /, "").split(".") : [];
  return id && token ? { id, token } : null;
}

const visits = new Map<string, { n: number; until: number }>();

/** A brake on opening and guessing rooms: thirty tries a minute per address on each server. */
export function tooMany(request: Request): boolean {
  const now = Date.now();
  const from = request.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  const seen = visits.get(from);
  if (!seen || seen.until < now) {
    if (visits.size > 5000) visits.clear();
    visits.set(from, { n: 1, until: now + 60_000 });
    return false;
  }
  return ++seen.n > 30;
}
