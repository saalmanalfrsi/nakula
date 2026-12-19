"use client";

import { useState } from "react";
import { GameArt } from "@/components/art/GameArt";
import { ModeArt } from "@/components/art/ModeArt";
import { useGate } from "@/components/transitions/Gate";
import { PlateButton } from "@/components/ui/PlateButton";
import type { GameId } from "@/lib/games/registry";
import { MAX_NAME_LENGTH } from "@/lib/games/teams";
import { getLang, useCopy } from "@/lib/i18n";
import { lastRoom, openRoom, quickMatch, savedName } from "@/lib/rooms/client";
import { CodeInput } from "./CodeRack";
import { ROOM_COPY } from "./room";

type NameAction = (name: string) => Promise<string | null>;

/** A name to write on, and the button that uses it. Shared by opening and joining. A second way may sit under it. */
export function NameForm({ action, onSubmit, other }: { action: string; onSubmit: NameAction; other?: { label: string; onSubmit: NameAction } }) {
  const t = useCopy(ROOM_COPY);
  const [name, setName] = useState(savedName);
  const [busy, setBusy] = useState<"main" | "other" | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const run = async (which: "main" | "other", fn: NameAction) => {
    const clean = name.trim();
    if (!clean || busy) return;
    setBusy(which);
    setProblem(await fn(clean));
    setBusy(null);
  };
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void run("main", onSubmit);
      }}
    >
      <label className="block">
        <span className="font-display text-2xl text-washi">{t.name}</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={MAX_NAME_LENGTH}
          autoComplete="nickname"
          enterKeyHint="go"
          className="field mt-3 !h-14 !text-xl font-bold"
        />
      </label>
      <PlateButton type="submit" variant="primary" size="lg" className="mt-4 w-full" sound="reveal" loading={busy === "main"} disabled={!name.trim() || busy === "other"}>
        {action}
      </PlateButton>
      {other && (
        <PlateButton type="button" variant="secondary" size="lg" className="mt-3 w-full" loading={busy === "other"} disabled={!name.trim() || busy === "main"} onClick={() => void run("other", other.onSubmit)}>
          {other.label}
        </PlateButton>
      )}
      {problem && (
        <p className="mt-3 font-bold text-red-team" role="alert">
          {problem}
        </p>
      )}
    </form>
  );
}

/**
 * The way into a room from a game: open one, or write down a friend's code.
 * `title` replaces the picture of phones far apart, for a game that is only
 * played that way. `quick` adds a seat at a table with whoever is around.
 */
export function RoomSetup({ game, title, quick = false }: { game: GameId; title?: string; quick?: boolean }) {
  const t = useCopy(ROOM_COPY);
  const gate = useGate();
  const [last] = useState(lastRoom);
  const enter = async (made: Awaited<ReturnType<typeof openRoom>>) => {
    if ("error" in made) return made.error === "busy" ? t.busy : t.offline;
    gate(`/r/${made.code}`);
    return null;
  };
  const open = async (name: string) => enter(await openRoom(game, name, getLang()));
  return (
    <div className="lobby">
      <div className="lobby-door">
        {title ? <GameArt id={game} className="lobby-art" /> : <ModeArt mode="own" className="lobby-art" />}
        <div className="lobby-title">
          <h2 className={`lobby-name ${title ? "" : "lobby-name--long"}`}>{title ?? t.own}</h2>
        </div>
      </div>
      <div className="lobby-form lobby-form--single">
        {last && (
          <PlateButton variant="secondary" size="lg" className="w-full" onClick={() => gate(`/r/${last}`)}>
            {t.backTo(last)}
          </PlateButton>
        )}
        {quick ? (
          <NameForm action={t.playNow} onSubmit={async (name) => enter(await quickMatch(game, name, getLang()))} other={{ label: t.forFriends, onSubmit: open }} />
        ) : (
          <NameForm action={t.create} onSubmit={open} />
        )}
        <section aria-labelledby="code-title">
          <h3 id="code-title" className="mb-4 font-display text-2xl text-washi">
            {t.haveCode}
          </h3>
          <CodeInput label={t.codeLabel} onCode={(code) => gate(`/r/${code}`)} />
        </section>
      </div>
    </div>
  );
}
