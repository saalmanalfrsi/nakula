"use client";

import { useState } from "react";
import { ModeArt } from "@/components/art/ModeArt";
import { useGate } from "@/components/transitions/Gate";
import { PlateButton } from "@/components/ui/PlateButton";
import type { GameId } from "@/lib/games/registry";
import { MAX_NAME_LENGTH } from "@/lib/games/teams";
import { getLang, useCopy } from "@/lib/i18n";
import { lastRoom, openRoom, savedName } from "@/lib/rooms/client";
import { CodeInput } from "./CodeRack";
import { ROOM_COPY } from "./room";

/** A name to write on, and the button that uses it. Shared by opening and joining. */
export function NameForm({ action, onSubmit }: { action: string; onSubmit: (name: string) => Promise<string | null> }) {
  const t = useCopy(ROOM_COPY);
  const [name, setName] = useState(savedName);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const clean = name.trim();
        if (!clean || busy) return;
        setBusy(true);
        setProblem(await onSubmit(clean));
        setBusy(false);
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
      <PlateButton type="submit" variant="primary" size="lg" className="mt-4 w-full" sound="reveal" loading={busy} disabled={!name.trim()}>
        {action}
      </PlateButton>
      {problem && (
        <p className="mt-3 font-bold text-red-team" role="alert">
          {problem}
        </p>
      )}
    </form>
  );
}

/** The way into a room from a game: open one, or write down a friend's code. */
export function RoomSetup({ game }: { game: GameId }) {
  const t = useCopy(ROOM_COPY);
  const gate = useGate();
  const [last] = useState(lastRoom);
  return (
    <div className="lobby">
      <div className="lobby-door">
        <ModeArt mode="own" className="lobby-art" />
        <div className="lobby-title">
          <h2 className="lobby-name lobby-name--long">{t.own}</h2>
        </div>
      </div>
      <div className="lobby-form lobby-form--single">
        {last && (
          <PlateButton variant="secondary" size="lg" className="w-full" onClick={() => gate(`/r/${last}`)}>
            {t.backTo(last)}
          </PlateButton>
        )}
        <NameForm
          action={t.create}
          onSubmit={async (name) => {
            const opened = await openRoom(game, name, getLang());
            if ("error" in opened) return opened.error === "busy" ? t.busy : t.offline;
            gate(`/r/${opened.code}`);
            return null;
          }}
        />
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
