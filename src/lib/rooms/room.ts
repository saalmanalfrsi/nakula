/** Everything that can happen to a room, as pure functions of the room. */

import { GAMES, type GameId } from "@/lib/games/registry";
import { balanceTeams, cleanName, ensureLeaders, moveToTeam, setLeader, TEAMS, type Team } from "@/lib/games/teams";
import type { Lang } from "@/lib/copy";
import { uid, type Rng } from "@/lib/random";
import { hasSeat, kitJoin, kitLeave } from "./kitsune";
import { act, cleanSettings, deal, mayTalk, skip, stepOf, viewOf } from "./plays";
import { startProblem } from "./start";
import {
  CHAT_LENGTH,
  CODE_LENGTH,
  CODE_LETTERS,
  hostOf,
  isAway,
  STALL_AFTER,
  type Room,
  type RoomError,
  type RoomOp,
  type RoomPeek,
  type RoomView,
  type StoredMember,
} from "./types";

export const MAX_MEMBERS = 12;
const CHAT_KEPT = 60;

export interface Moment {
  now: number;
  rng: Rng;
}

export type Outcome = { room: Room } | { error: RoomError };

const refuse = (error: RoomError): Outcome => ({ error });

export function isGameId(value: unknown): value is GameId {
  return GAMES.some((g) => g.id === value);
}

export function newCode(rng: Rng): string {
  return Array.from({ length: CODE_LENGTH }, () => CODE_LETTERS[Math.floor(rng() * CODE_LETTERS.length)]).join("");
}

function newMember(name: string, team: Team, rng: Rng, now: number): StoredMember {
  // Away until the first connection, so a page that never opens does not count as present.
  return { id: uid(rng, 10), token: uid(rng, 32), conn: "", name, team, leader: false, away: now };
}

export function createRoom(input: { code: string; game: GameId; name: string; lang: Lang; quick?: boolean }, { now, rng }: Moment): Outcome & { pass?: StoredMember } {
  const name = cleanName(input.name);
  if (!name) return refuse("name");
  const first = newMember(name, "red", rng, now);
  return {
    pass: first,
    room: {
      ...(input.quick ? { quick: true } : {}),
      code: input.code,
      rev: 1,
      lang: input.lang,
      game: input.game,
      settings: cleanSettings(input.game, null),
      members: ensureLeaders([first]),
      play: null,
      since: now,
      chat: [],
      chatSeq: 0,
      recent: {},
    },
  };
}

/** Adds someone to the room, or gives a lost seat back to the player it belongs to. */
export function joinRoom(room: Room, rawName: string, { now, rng }: Moment): Outcome & { pass?: StoredMember } {
  const name = cleanName(rawName);
  if (!name) return refuse("name");
  const same = room.members.find((m) => m.name.toLowerCase() === name.toLowerCase());
  if (same && isAway(same, now)) {
    // Same name, and that phone is gone: the player came back through another browser.
    const back = { ...same, token: uid(rng, 32), conn: "", away: now };
    return { pass: back, room: { ...room, members: room.members.map((m) => (m.id === same.id ? back : m)) } };
  }
  if (room.members.length >= MAX_MEMBERS) return refuse("full");

  const taken = new Set(room.members.map((m) => m.name.toLowerCase()));
  let free = name;
  for (let n = 2; taken.has(free.toLowerCase()); n++) free = `${name.slice(0, 13)} ${n}`;
  const red = room.members.filter((m) => m.team === "red").length;
  const member = newMember(free, red <= room.members.length - red ? "red" : "blue", rng, now);
  // A table still filling up gives the newcomer a seat.
  const play = room.play?.game === "kitsune" ? kitJoin(room.play, member, rng, now) : room.play;
  return { pass: member, room: { ...room, play, members: ensureLeaders([...room.members, member]) } };
}

/** Deals the table of a quick match at once: it starts filling as soon as it opens. */
export function startQuick(room: Room, { now, rng }: Moment): Room {
  return { ...room, play: deal(room, rng, now).play, since: now };
}

/** Sits down at a quick match table that still has a free seat. */
export function joinQuick(room: Room, name: string, at: Moment): Outcome & { pass?: StoredMember } {
  if (!room.quick || room.play?.game !== "kitsune" || !hasSeat(room.play)) return refuse("full");
  return joinRoom(room, name, at);
}

/** Takes a member out of the room, and out of the game they are in. */
function without(room: Room, id: string, { now, rng }: Moment): Partial<Room> {
  const members = ensureLeaders(room.members.filter((m) => m.id !== id));
  return room.play?.game === "kitsune" ? { members, play: kitLeave(room.play, room, id, rng, now) } : { members };
}

/** The next player of each team becomes Spymaster. */
function rotateLeaders(members: StoredMember[]): StoredMember[] {
  const next = members.map((m) => ({ ...m, leader: false }));
  for (const team of TEAMS) {
    const side = members.filter((m) => m.team === team);
    if (!side.length) continue;
    const at = side.findIndex((m) => m.leader);
    const leader = side[(at + 1) % side.length].id;
    next.forEach((m) => m.id === leader && (m.leader = true));
  }
  return next;
}

/** Applies one request from a member. The result has the next revision number. */
export function applyOp(room: Room, memberId: string, op: RoomOp, { now, rng }: Moment): Outcome {
  const me = room.members.find((m) => m.id === memberId);
  if (!me) return refuse("gone");
  const host = hostOf(room.members, now)?.id === me.id;
  const by = { id: me.id, host, now, rng, members: room.members };
  const inLobby = !room.play;
  const over = room.play?.state.phase.kind === "over";
  const done = (patch: Partial<Room>): Outcome => {
    const next = { ...room, ...patch, rev: room.rev + 1 };
    if (stepOf(next.play) !== stepOf(room.play)) next.since = now;
    return { room: next };
  };
  const same: Outcome = { room };

  switch (op.op) {
    case "here":
      return me.away ? done({ members: room.members.map((m) => (m.id === me.id ? { ...m, away: 0 } : m)) }) : same;
    case "away":
      return me.away ? same : done({ members: room.members.map((m) => (m.id === me.id ? { ...m, away: now } : m)) });
    case "leave":
      return done(without(room, me.id, { now, rng }));
    case "kick":
      if (!host || op.member === me.id || room.quick) return refuse("denied");
      return done(without(room, op.member, { now, rng }));
    case "team":
      if (!inLobby || !(host || op.member === me.id) || !TEAMS.includes(op.team)) return refuse("denied");
      return done({ members: moveToTeam(room.members, op.member, op.team) });
    case "leader":
      if (!inLobby || !(host || op.member === me.id)) return refuse("denied");
      return done({ members: setLeader(room.members, op.member) });
    case "shuffle":
      return inLobby && host ? done({ members: balanceTeams(room.members, rng) }) : refuse("denied");
    case "game":
      if (!inLobby || !host || !isGameId(op.game)) return refuse("denied");
      return op.game === room.game ? same : done({ game: op.game, settings: cleanSettings(op.game, null) });
    case "settings":
      return inLobby && host ? done({ settings: cleanSettings(room.game, op.settings) }) : refuse("denied");
    case "start": {
      if (!host || !(inLobby || over) || startProblem(room) || room.quick) return refuse("denied");
      const ready = over && room.game === "codebreakers" ? { ...room, members: rotateLeaders(room.members) } : room;
      const dealt = deal({ ...ready, members: ensureLeaders(ready.members) }, rng, now);
      return done({ members: ready.members, play: dealt.play, recent: dealt.recent, chat: [] });
    }
    case "lobby":
      return host && !room.quick ? done({ play: null, chat: [] }) : refuse("denied");
    case "skip": {
      if (!room.play || !(host || now - room.since > STALL_AFTER)) return refuse("denied");
      const play = skip(room.play, by);
      return play ? done({ play }) : same;
    }
    case "chat": {
      const text = String(op.text).replace(/\s+/g, " ").trim().slice(0, CHAT_LENGTH);
      if (!text || !room.play || room.quick || !mayTalk(room.play, me.id)) return refuse("denied");
      // Team talk stays inside the team until the game is over.
      const team = room.game === "impostor" || room.game === "kitsune" || over ? null : me.team;
      const line = { id: room.chatSeq + 1, from: me.id, name: me.name, text, team };
      return done({ chat: [...room.chat, line].slice(-CHAT_KEPT), chatSeq: line.id });
    }
    case "play": {
      if (!room.play || !op.action || typeof op.action !== "object") return refuse("denied");
      const play = act(room.play, by, op.action);
      return play ? done({ play }) : same;
    }
    default:
      return refuse("denied");
  }
}

/** What one member's phone receives. Nothing in it may be secret to them. */
export function viewRoom(room: Room, memberId: string, now: number): RoomView | null {
  const me = room.members.find((m) => m.id === memberId);
  if (!me) return null;
  return {
    code: room.code,
    rev: room.rev,
    now,
    game: room.game,
    settings: room.settings,
    members: room.members.map(({ id, name, team, leader, away }) => ({ id, name, team, leader, away })),
    me: me.id,
    host: hostOf(room.members, now)?.id ?? me.id,
    since: room.since,
    play: room.play ? viewOf(room.play, me.id, room.members) : null,
    chat: room.chat.filter((l) => l.team == null || l.team === me.team),
    canTalk: !!room.play && !room.quick && mayTalk(room.play, me.id),
    quick: !!room.quick,
  };
}

export function peekRoom(room: Room, now: number): RoomPeek {
  return { game: room.game, host: hostOf(room.members, now)?.name ?? "", players: room.members.length, full: room.members.length >= MAX_MEMBERS };
}
