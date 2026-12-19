"use client";

import { X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { GameArt } from "@/components/art/GameArt";
import { CipherSettingsFields } from "@/components/games/cipher/parts";
import { CbSettingsFields } from "@/components/games/codebreakers/Lobby";
import { ImpSettingsFields } from "@/components/games/impostor/parts";
import { KitSettingsFields } from "@/components/games/kitsune/parts";
import { ResSettingsFields } from "@/components/games/resonance/parts";
import { useLater } from "@/components/game/useLater";
import { PlateButton } from "@/components/ui/PlateButton";
import type { CipherSettings } from "@/lib/games/cipher/engine";
import type { CbSettings } from "@/lib/games/codebreakers/engine";
import type { ImpSettings } from "@/lib/games/impostor/engine";
import type { KitSettings } from "@/lib/games/kitsune/engine";
import type { ResSettings } from "@/lib/games/resonance/engine";
import { otherTeam, TEAMS } from "@/lib/games/teams";
import { useGame, useGames } from "@/lib/games/useGames";
import { useCopy } from "@/lib/i18n";
import type { RoomMember } from "@/lib/rooms/types";
import { playSound } from "@/lib/sound";
import { COMMON } from "@/lib/strings";
import { CodeRack } from "./CodeRack";
import { ROOM_COPY, useEcho, useRoomValue, useStartProblem } from "./room";

/** The code on its plaques, and a button that sends the link with the phone's own share sheet. */
function Invite() {
  const t = useCopy(ROOM_COPY);
  const { view } = useRoomValue();
  const meta = useGame(view.game);
  const later = useLater();
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = `${window.location.origin}/r/${view.code}`;
    const touch = window.matchMedia("(pointer: coarse)").matches;
    if (touch && navigator.share) {
      // Closing the sheet counts as an error. There is nothing to repair then.
      await navigator.share({ text: t.invite(meta.title, view.code), url }).catch(() => {});
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      return;
    }
    setCopied(true);
    later(() => setCopied(false), 2200);
  };
  return (
    <section aria-label={t.codeLabel} className="short:flex short:items-end short:gap-5">
      <p className="sr-only">{[...view.code].join(" ")}</p>
      <CodeRack code={view.code} />
      <PlateButton variant="secondary" size="lg" className="mt-5 w-full whitespace-nowrap short:flex-1" onClick={() => void share()}>
        {copied ? t.copied : t.share}
      </PlateButton>
    </section>
  );
}

function Seat({ member, teams }: { member: RoomMember; teams: boolean }) {
  const t = useCopy(ROOM_COPY);
  const c = useCopy(COMMON);
  const { view, me, amHost, away: gone, send } = useRoomValue();
  const mine = member.id === me.id;
  const may = amHost || mine;
  const away = !mine && gone.has(member.id);
  const side = teams ? (member.team === "red" ? "bg-[#4a1730]/70" : "bg-[#16305c]/70") : "bg-[#2b1b4c]/80";
  const solid = member.team === "red" ? "bg-[#b5344b]" : "bg-[#245a9c]";
  return (
    <div className={`flex min-h-[3.25rem] items-center gap-1.5 rounded-[5px] p-1 transition-colors duration-300 ${side}`}>
      {teams &&
        (may ? (
          <button
            type="button"
            onClick={() => {
              playSound("tap");
              void send({ op: "team", member: member.id, team: otherTeam(member.team) });
            }}
            className={`h-11 w-[4.5rem] shrink-0 rounded-[4px] text-sm font-bold text-washi transition-colors ${solid}`}
            aria-label={t.toTeam(member.name, c.team[otherTeam(member.team)])}
          >
            {c.teamShort[member.team]}
          </button>
        ) : (
          <span className={`flex h-11 w-[4.5rem] shrink-0 items-center justify-center rounded-[4px] text-sm font-bold text-washi opacity-70 ${solid}`}>{c.teamShort[member.team]}</span>
        ))}
      <p className={`min-w-0 flex-1 truncate px-2 font-bold transition-opacity ${away ? "opacity-45" : ""}`}>
        {member.name}
        {(mine || away) && <span className="ml-2 text-sm font-medium text-haze">{mine ? t.you : t.away}</span>}
      </p>
      {teams &&
        view.game === "codebreakers" &&
        (may && !member.leader ? (
          <button
            type="button"
            onClick={() => {
              playSound("select");
              void send({ op: "leader", member: member.id });
            }}
            aria-label={t.makeLeader(member.name)}
            className="h-11 shrink-0 rounded-[4px] px-3 text-[0.8125rem] font-bold text-haze/70 transition-colors hover:bg-ink/40 hover:text-ivory sm:text-sm"
          >
            {t.guesser}
          </button>
        ) : (
          member.leader && <span className="flex h-11 shrink-0 items-center rounded-[4px] bg-gold px-3 text-[0.8125rem] font-bold text-sumi sm:text-sm">Spymaster</span>
        ))}
      {amHost && !mine && (
        <button
          type="button"
          onClick={() => {
            playSound("tap");
            void send({ op: "kick", member: member.id });
          }}
          aria-label={t.kick(member.name)}
          className="grid h-11 w-9 shrink-0 place-items-center text-haze/60 transition-colors hover:text-washi"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

function Seats() {
  const t = useCopy(ROOM_COPY);
  const { view, amHost, send } = useRoomValue();
  const teams = view.game !== "impostor" && view.game !== "kitsune";
  // Team mates stand together, in the order they came in.
  const order = teams ? TEAMS.flatMap((team) => view.members.filter((m) => m.team === team)) : view.members;
  return (
    <section aria-labelledby="players-heading" data-tour="players">
      <div className="mb-4 flex items-center justify-between gap-4">
        <h3 id="players-heading" className="font-display text-2xl text-washi">
          {t.players}
        </h3>
        {teams && amHost && view.members.length > 2 && (
          <PlateButton size="sm" variant="ghost" sound="flip" onClick={() => void send({ op: "shuffle" })}>
            {t.shuffle}
          </PlateButton>
        )}
      </div>
      <ul className={teams ? "space-y-2" : "grid gap-2 sm:grid-cols-2"}>
        <AnimatePresence initial={false}>
          {order.map((m) => (
            <motion.li key={m.id} layout initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 24 }} transition={{ type: "spring", stiffness: 260, damping: 26 }}>
              <Seat member={m} teams={teams} />
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </section>
  );
}

/** The host picks the game and its rules; everyone sees the door change. */
function HostSettings() {
  const t = useCopy(ROOM_COPY);
  const games = useGames();
  const { view, send } = useRoomValue();
  const [settings, setSettings] = useEcho<unknown>(view.settings, (next) => void send({ op: "settings", settings: next }));
  return (
    <section className="space-y-6" aria-labelledby="settings-heading" data-tour="settings">
      <h3 id="settings-heading" className="font-display text-2xl text-washi">
        {t.settings}
      </h3>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t.game}>
        {games.map((g) => (
          <button
            key={g.id}
            type="button"
            role="radio"
            aria-checked={g.id === view.game}
            onClick={() => {
              playSound("flip");
              void send({ op: "game", game: g.id });
            }}
            className={`min-h-11 rounded-[4px] px-3.5 font-display transition-colors duration-200 ${
              g.id === view.game ? "bg-washi text-sumi shadow-[inset_0_-3px_0_#e0525a]" : "bg-[#2b1b4c] text-haze hover:text-ivory"
            }`}
          >
            {g.title}
          </button>
        ))}
      </div>
      {view.game === "codebreakers" && "boardSize" in (settings as object) && <CbSettingsFields settings={settings as CbSettings} onChange={setSettings} />}
      {view.game === "cipher" && "maxRounds" in (settings as object) && <CipherSettingsFields settings={settings as CipherSettings} onChange={setSettings} />}
      {view.game === "impostor" && "voteMode" in (settings as object) && (
        <ImpSettingsFields settings={settings as ImpSettings} players={view.members.length} onChange={setSettings} remote />
      )}
      {view.game === "resonance" && "goal" in (settings as object) && <ResSettingsFields settings={settings as ResSettings} onChange={setSettings} />}
      {view.game === "kitsune" && "seats" in (settings as object) && <KitSettingsFields settings={settings as KitSettings} onChange={setSettings} />}
    </section>
  );
}

export function RoomLobby() {
  const t = useCopy(ROOM_COPY);
  const { view, host, amHost, send } = useRoomValue();
  const meta = useGame(view.game);
  const problem = useStartProblem();
  const [busy, setBusy] = useState(false);
  return (
    <div className="lobby lobby--room">
      <div className="lobby-door">
        <GameArt key={view.game} id={view.game} className="lobby-art" />
        <div className="lobby-title">
          <h2 className="lobby-name">{meta.title}</h2>
        </div>
      </div>

      <div className="lobby-form lobby-form--room" data-host={amHost}>
        <Invite />
        <Seats />
        {amHost && <HostSettings />}
      </div>

      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 px-2 pb-[max(env(safe-area-inset-bottom),0.5rem)] sm:px-4 sm:pb-[max(env(safe-area-inset-bottom),0.75rem)]">
        <div className="float-bar pointer-events-auto mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-3 py-2 pl-5 pr-2.5 sm:pl-7">
          <p className={`min-w-0 text-sm font-bold leading-snug ${problem ? "text-red-team" : "text-haze"}`} role="status">
            {problem ?? (amHost ? t.youStart(view.members.length) : t.hostStarts(host.name))}
          </p>
          {amHost && (
            <PlateButton
              variant="primary"
              size="md"
              data-tour="start"
              disabled={!!problem}
              loading={busy}
              sound="reveal"
              className="!min-h-12 min-w-[7.5rem] shrink-0 !text-lg"
              onClick={async () => {
                setBusy(true);
                await send({ op: "start" });
                setBusy(false);
              }}
            >
              {t.start}
            </PlateButton>
          )}
        </div>
      </div>
    </div>
  );
}
