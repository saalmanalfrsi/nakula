/**
 * Where rooms live. On the site that is a small Redis database reached over
 * HTTPS; on a developer's machine it is the memory of the running server.
 * A room disappears by itself a few hours after the last move.
 *
 * Server only: it knows every secret of every game.
 */

import type { Room } from "./types";

/** Seconds a quiet room is kept. */
const KEEP = 3 * 60 * 60;

export interface RoomStore {
  get(code: string): Promise<Room | null>;
  /** Saves a room whose revision follows `from`. False when someone else was faster. */
  put(room: Room, from: number): Promise<boolean>;
  /** Calls back with every saved room until the signal aborts. */
  watch(code: string, onRoom: (room: Room) => void, signal: AbortSignal): Promise<void>;
  /** A short note shared by every server, such as the table a quick match should join. */
  note(name: string): Promise<string | null>;
  /** Leaves a note that disappears by itself after some seconds. */
  setNote(name: string, value: string, seconds: number): Promise<void>;
}

/* ───────── Redis ───────── */

const key = (code: string) => `nakula:room:${code}`;

/** Saves and announces in one step, and only if the revision is still the expected one. */
const PUT = `
local rev = redis.call('HGET', KEYS[1], 'rev') or '0'
if rev ~= ARGV[1] then return 0 end
redis.call('HSET', KEYS[1], 'rev', ARGV[2], 'room', ARGV[3])
redis.call('EXPIRE', KEYS[1], ARGV[4])
redis.call('PUBLISH', KEYS[1], ARGV[3])
return 1`;

class RedisStore implements RoomStore {
  constructor(
    private url: string,
    private token: string,
  ) {}

  private async run<T>(command: (string | number)[]): Promise<T> {
    const res = await fetch(this.url, {
      method: "POST",
      headers: { Authorization: `Bearer ${this.token}`, "Content-Type": "application/json" },
      body: JSON.stringify(command),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    const body = (await res.json()) as { result?: T; error?: string };
    if (!res.ok || body.error) throw new Error(`Room store: ${body.error ?? res.status}`);
    return body.result as T;
  }

  async get(code: string): Promise<Room | null> {
    const raw = await this.run<string | null>(["HGET", key(code), "room"]);
    return raw ? (JSON.parse(raw) as Room) : null;
  }

  async put(room: Room, from: number): Promise<boolean> {
    return (await this.run<number>(["EVAL", PUT, 1, key(room.code), String(from), String(room.rev), JSON.stringify(room), KEEP])) === 1;
  }

  note(name: string): Promise<string | null> {
    return this.run<string | null>(["GET", `nakula:note:${name}`]);
  }

  async setNote(name: string, value: string, seconds: number): Promise<void> {
    await this.run(["SET", `nakula:note:${name}`, value, "EX", Math.max(1, Math.ceil(seconds))]);
  }

  async watch(code: string, onRoom: (room: Room) => void, signal: AbortSignal): Promise<void> {
    const channel = key(code);
    const prefix = `message,${channel},`;
    const res = await fetch(`${this.url}/subscribe/${encodeURIComponent(channel)}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${this.token}`, Accept: "text/event-stream" },
      cache: "no-store",
      signal,
    });
    if (!res.ok || !res.body) throw new Error(`Room store: subscribe ${res.status}`);
    const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
    let rest = "";
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return;
      const lines = (rest + value).split("\n");
      rest = lines.pop() ?? "";
      for (const line of lines) {
        const data = line.startsWith("data:") ? line.slice(5).trim() : "";
        if (data.startsWith(prefix)) onRoom(JSON.parse(data.slice(prefix.length)) as Room);
      }
    }
  }
}

/* ───────── Memory ───────── */

class MemoryStore implements RoomStore {
  private rooms = new Map<string, { raw: string; rev: number; until: number }>();
  private watchers = new Map<string, Set<(raw: string) => void>>();
  private notes = new Map<string, { value: string; until: number }>();

  async note(name: string): Promise<string | null> {
    const entry = this.notes.get(name);
    return entry && entry.until >= Date.now() ? entry.value : null;
  }

  async setNote(name: string, value: string, seconds: number): Promise<void> {
    this.notes.set(name, { value, until: Date.now() + seconds * 1000 });
  }

  async get(code: string): Promise<Room | null> {
    const entry = this.rooms.get(code);
    if (!entry || entry.until < Date.now()) return null;
    return JSON.parse(entry.raw) as Room;
  }

  async put(room: Room, from: number): Promise<boolean> {
    const entry = this.rooms.get(room.code);
    if ((entry && entry.until >= Date.now() ? entry.rev : 0) !== from) return false;
    const raw = JSON.stringify(room);
    this.rooms.set(room.code, { raw, rev: room.rev, until: Date.now() + KEEP * 1000 });
    this.watchers.get(room.code)?.forEach((tell) => tell(raw));
    return true;
  }

  watch(code: string, onRoom: (room: Room) => void, signal: AbortSignal): Promise<void> {
    const tell = (raw: string) => onRoom(JSON.parse(raw) as Room);
    const set = this.watchers.get(code) ?? new Set();
    set.add(tell);
    this.watchers.set(code, set);
    return new Promise((resolve) => {
      signal.addEventListener("abort", () => {
        set.delete(tell);
        resolve();
      });
    });
  }
}

/* ───────── Choice ───────── */

function credentials(): { url: string; token: string } | null {
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url: url.replace(/\/$/, ""), token } : null;
}

const inMemory = () => process.env.NODE_ENV === "development" || process.env.NAKULA_ROOMS === "memory";

/** False on a deployment without a database. The games then offer one phone only. */
export function roomsEnabled(): boolean {
  return credentials() != null || inMemory();
}

// Kept on globalThis: route bundles and dev reloads each get their own copy of this module.
const shared = globalThis as typeof globalThis & { __nakulaRooms?: RoomStore };

export function roomStore(): RoomStore | null {
  if (shared.__nakulaRooms) return shared.__nakulaRooms;
  const redis = credentials();
  if (redis) return (shared.__nakulaRooms = new RedisStore(redis.url, redis.token));
  return inMemory() ? (shared.__nakulaRooms = new MemoryStore()) : null;
}
