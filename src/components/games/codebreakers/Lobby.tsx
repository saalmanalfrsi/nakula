"use client";

import { LobbyFrame } from "@/components/game/LobbyFrame";
import { RosterEditor } from "@/components/game/RosterEditor";
import { Field, Segmented, Toggle } from "@/components/ui/controls";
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
    timer: "Turn timer",
    off: "Off",
    first: "First team",
    random: "Random",
    roles: "Private role reveal",
    guesser: "Guesser",
  },
  id: {
    hint: "4 sampai 12",
    ready: (n: number) => `${n} pemain siap`,
    deck: "Kata",
    difficulty: { easy: "Mudah", normal: "Normal", hard: "Sulit" },
    board: "Papan",
    cards: (n: number) => `${n} kartu`,
    timer: "Waktu giliran",
    off: "Mati",
    first: "Tim pertama",
    random: "Acak",
    roles: "Lihat peran secara rahasia",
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
  const set = (patch: Partial<CbSettings>) => onChange({ ...lobby, settings: { ...settings, ...patch } });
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
      settings={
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
          <Field label={t.timer}>
            <Segmented
              label={t.timer}
              size="sm"
              value={settings.timer}
              onChange={(v) => set({ timer: v })}
              options={[
                { value: 0, label: t.off },
                { value: 60, label: "60s" },
                { value: 90, label: "90s" },
                { value: 120, label: "2m" },
                { value: 180, label: "3m" },
              ]}
            />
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
          <Toggle checked={settings.roleReveal} onChange={(v) => set({ roleReveal: v })} label={t.roles} />
        </>
      }
    />
  );
}
