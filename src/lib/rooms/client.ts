"use client";

/** The browser's side of a room: joining, the open line to the server and sending moves. */

import { useCallback, useEffect, useRef, useState } from "react";
import type { Lang } from "@/lib/copy";
import type { GameId } from "@/lib/games/registry";
import { readJSON, removeKey, writeJSON } from "@/lib/storage";
import type { PlayAction, RoomError, RoomOp, RoomPass, RoomPeek, RoomView } from "./types";

const url = (code: string) => `/api/rooms/${code}`;
const bearer = (pass: RoomPass) => `Bearer ${pass.id}.${pass.token}`;

/* ───────── What this browser remembers ───────── */

const passKey = (code: string) => `room:pass:${code}`;
const LAST = "room:last";
const NAME = "room:name";
/** Rooms are gone from the server by then. */
const PASS_LIFE = 12 * 60 * 60 * 1000;

interface LastRoom {
  code: string;
  at: number;
}

export function savedPass(code: string): RoomPass | null {
  const pass = readJSON<RoomPass | null>(passKey(code), null);
  return pass && typeof pass.id === "string" && typeof pass.token === "string" ? pass : null;
}

/** The room this browser was in last, if it may still be open. */
export function lastRoom(): string | null {
  const last = readJSON<LastRoom | null>(LAST, null);
  return last && Date.now() - last.at < PASS_LIFE && savedPass(last.code) ? last.code : null;
}

function keepPass(code: string, pass: RoomPass): void {
  const last = readJSON<LastRoom | null>(LAST, null);
  if (last && last.code !== code) removeKey(passKey(last.code));
  writeJSON(passKey(code), pass);
  writeJSON(LAST, { code, at: Date.now() } satisfies LastRoom);
}

export function forgetRoom(code: string): void {
  removeKey(passKey(code));
  if (readJSON<LastRoom | null>(LAST, null)?.code === code) removeKey(LAST);
}

export const savedName = () => readJSON<string>(NAME, "");

/* ───────── Single requests ───────── */

type Reply<T> = T | { error: RoomError | "offline" };

async function ask<T>(path: string, init?: RequestInit): Promise<Reply<T>> {
  try {
    const res = await fetch(path, { cache: "no-store", signal: AbortSignal.timeout(12_000), ...init });
    const body = (await res.json().catch(() => null)) as (T & { error?: RoomError }) | null;
    if (body && res.ok) return body;
    return { error: body?.error ?? "offline" };
  } catch {
    return { error: "offline" };
  }
}

const post = <T>(path: string, body: unknown, headers?: HeadersInit) => ask<T>(path, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body) });

type Entered = { code: string; pass: RoomPass };

async function enter(request: Promise<Reply<Entered>>, name: string): Promise<Reply<Entered>> {
  const entered = await request;
  if (!("error" in entered)) {
    keepPass(entered.code, entered.pass);
    writeJSON(NAME, name);
  }
  return entered;
}

export const openRoom = (game: GameId, name: string, lang: Lang) => enter(post<Entered>("/api/rooms", { game, name, lang }), name);
/** A seat at a table with whoever is looking for one right now. */
export const quickMatch = (game: GameId, name: string, lang: Lang) => enter(post<Entered>("/api/rooms", { game, name, lang, quick: true }), name);
export const joinRoom = (code: string, name: string) => enter(post<Entered>(url(code), { op: "join", name }), name);
export const peekRoom = (code: string) => ask<RoomPeek>(url(code));

/* ───────── The open line ───────── */

/** `gone` covers a closed room and a player who was removed from it. */
export type Line = "opening" | "live" | "lost" | "gone";

/** Silence longer than this means the line is dead. The server pings every 15 seconds. */
const SILENCE = 40_000;

export interface RoomLink {
  view: RoomView | null;
  line: Line;
  /** Server time minus the time on this phone. */
  skew: number;
  /** False when the server did not accept it or could not be reached. */
  send: (op: RoomOp) => Promise<boolean>;
  act: (action: PlayAction) => Promise<boolean>;
}

/** Follows a room for as long as the screen is open and reconnects by itself. */
export function useRoom(code: string, pass: RoomPass): RoomLink {
  const [{ view, skew }, setSeen] = useState<{ view: RoomView | null; skew: number }>({ view: null, skew: 0 });
  const [line, setLine] = useState<Line>("opening");
  const { id, token } = pass;
  const latest = useRef(-1);

  const take = useCallback((next: RoomView) => {
    // Answers and live updates can overtake each other.
    if (next.rev <= latest.current) return;
    latest.current = next.rev;
    setSeen({ view: next, skew: next.now - Date.now() });
  }, []);

  useEffect(() => {
    let stopped = false;
    let request: AbortController | null = null;
    let heard = 0;
    let wait = 400;
    let timer: ReturnType<typeof setTimeout>;
    const me = { id, token };

    const listen = async () => {
      const mine = new AbortController();
      request = mine;
      heard = Date.now();
      try {
        const res = await fetch(`${url(code)}/live`, { headers: { Authorization: bearer(me) }, cache: "no-store", signal: mine.signal });
        if (res.status === 404) {
          stopped = true;
          setLine("gone");
          return;
        }
        if (!res.ok || !res.body) throw new Error(String(res.status));
        const reader = res.body.getReader();
        const text = new TextDecoder();
        let rest = "";
        for (;;) {
          const { done, value } = await reader.read();
          if (done || stopped) break;
          heard = Date.now();
          const parts = (rest + text.decode(value, { stream: true })).split("\n\n");
          rest = parts.pop() ?? "";
          for (const part of parts) {
            if (part.startsWith("event: gone")) {
              stopped = true;
              setLine("gone");
              return;
            }
            const data = part.startsWith("data: ") ? part.slice(6) : "";
            if (!data) continue;
            take(JSON.parse(data) as RoomView);
            setLine("live");
            wait = 400;
          }
        }
      } catch {
        if (!stopped && request === mine) setLine((now) => (now === "opening" ? now : "lost"));
      }
      if (stopped || request !== mine) return;
      timer = setTimeout(listen, wait);
      wait = Math.min(wait * 1.8, 8000);
    };

    const again = () => {
      clearTimeout(timer);
      wait = 400;
      request?.abort();
      void listen();
    };

    void listen();
    const watchdog = setInterval(() => {
      if (!stopped && document.visibilityState === "visible" && Date.now() - heard > SILENCE) again();
    }, 5000);

    const onVisibility = () => {
      if (stopped) return;
      if (document.visibilityState === "hidden") {
        navigator.sendBeacon(url(code), JSON.stringify({ op: "away", pass: `${id}.${token}` }));
        return;
      }
      // A phone that slept has a dead line that still looks open.
      again();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("online", again);

    return () => {
      stopped = true;
      clearTimeout(timer);
      clearInterval(watchdog);
      request?.abort();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("online", again);
    };
  }, [code, id, token, take]);

  const send = useCallback(
    async (op: RoomOp) => {
      for (let i = 0; i < 2; i++) {
        const reply = await post<{ room: RoomView | null }>(url(code), op, { Authorization: bearer({ id, token }) });
        if (!("error" in reply)) {
          if (reply.room) take(reply.room);
          return true;
        }
        // Two phones moved at once. Anything else would only repeat a message.
        if (reply.error !== "busy") return false;
      }
      return false;
    },
    [code, id, token, take],
  );

  const act = useCallback((action: PlayAction) => send({ op: "play", action }), [send]);

  return { view, line, skew, send, act };
}
