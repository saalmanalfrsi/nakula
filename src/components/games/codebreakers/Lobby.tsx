"use client";

import { LobbyFrame } from "@/components/game/LobbyFrame";
import { RosterEditor } from "@/components/game/RosterEditor";
import { Field, Segmented } from "@/components/ui/controls";
import { defineCopy, useCopy } from "@/lib/i18n";
import { COMMON } from "@/lib/strings";
import { validateTeams, type RosterPlayer } from "@/lib/games/teams";
import type { WordDifficulty } from "@/lib/games/words";
import type { CbSettings } from "@/lib/games/codebreakers/engine";

export interface CbLobbyState {
  players: RosterPlayer[];
  settings: CbSettings;
}

const COPY = defineCopy({
  en: {
    hint: "4 to 12",
    ready: (n: number) => `${n} players ready`,
    deck: "Words",
    difficulty: { easy: "Easy", normal: "Normal", hard: "Hard" } as Record<WordDifficulty, string>,
    board: "Board",
    cards: (n: number) => `${n} cards`,
    timer: "Time to guess",
    clueTimer: "Time for the clue",
    off: "Off",
    first: "First team",
    random: "Random",
    guesser: "Guesser",
  },
  id: {
    hint: "4 sampai 12",
    ready: (n: number) => `${n} pemain siap`,
    deck: "Kata",
    difficulty: { easy: "Mudah", normal: "Normal", hard: "Sulit" },
    board: "Papan",
    cards: (n: number) => `${n} kartu`,
    timer: "Waktu menebak",
    clueTimer: "Waktu kasih petunjuk",
    off: "Mati",
    first: "Tim pertama",
    random: "Acak",
    guesser: "Penebak",
  },
});

export function Lobby({
  lobby,
  onChange,
  onStart,
}: {
  lobby: CbLobbyState;
  onChange: (next: CbLobbyState) => void;
  onStart: () => void;
}) {
  const t = useCopy(COPY);
  const c = useCopy(COMMON);
  const { players, settings } = lobby;
  const problem = validateTeams(players);

  return (
    <LobbyFrame
      gameId="codebreakers"
      playersHint={t.hint}
      error={problem ? c.needPlayers(c.team[problem.team], problem.min) : null}
      ready={t.ready(players.length)}
      onStart={onStart}
      players={
        <RosterEditor
          players={players}
          onChange={(p) => onChange({ ...lobby, players: p })}
          min={4}
          max={12}
          leaderLabel="Spymaster"
          memberLabel={t.guesser}
        />
      }
      settings={<CbSettingsFields settings={settings} onChange={(next) => onChange({ ...lobby, settings: next })} />}
    />
  );
}

/** The rules a table can change, shared by both ways of playing. */
export function CbSettingsFields({ settings, onChange }: { settings: CbSettings; onChange: (next: CbSettings) => void }) {
  const t = useCopy(COPY);
  const c = useCopy(COMMON);
  const set = (patch: Partial<CbSettings>) => onChange({ ...settings, ...patch });
  const times = [0, 60, 90, 120, 180].map((value) => ({ value, label: value === 0 ? t.off : `${Math.floor(value / 60)}:${String(value % 60).padStart(2, "0")}` }));
  return (
    <>
      <Field label={t.deck}>
        <Segmented<WordDifficulty>
          label={t.deck}
          value={settings.difficulty}
          onChange={(v) => set({ difficulty: v })}
          options={(["easy", "normal", "hard"] as const).map((d) => ({ value: d, label: t.difficulty[d] }))}
        />
      </Field>
      <Field label={t.board}>
        <Segmented
          label={t.board}
          value={settings.boardSize}
          onChange={(v) => set({ boardSize: v })}
          options={[
            { value: 25 as const, label: t.cards(25) },
            { value: 20 as const, label: t.cards(20) },
          ]}
        />
      </Field>
      <Field label={t.clueTimer}>
        <Segmented label={t.clueTimer} size="sm" value={settings.clueTimer} onChange={(v) => set({ clueTimer: v })} options={times} />
      </Field>
      <Field label={t.timer}>
        <Segmented label={t.timer} size="sm" value={settings.timer} onChange={(v) => set({ timer: v })} options={times} />
      </Field>
      <Field label={t.first}>
        <Segmented
          label={t.first}
          size="sm"
          value={settings.startingTeam}
          onChange={(v) => set({ startingTeam: v })}
          options={[
            { value: "random" as const, label: t.random },
            { value: "red" as const, label: c.teamShort.red },
            { value: "blue" as const, label: c.teamShort.blue },
          ]}
        />
      </Field>
    </>
  );
}
