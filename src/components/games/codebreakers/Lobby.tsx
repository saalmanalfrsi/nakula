"use client";

import { LobbyFrame } from "@/components/game/LobbyFrame";
import { RosterEditor } from "@/components/game/RosterEditor";
import { Field, Segmented, Toggle } from "@/components/ui/controls";
import { validateTeams, type RosterPlayer } from "@/lib/games/teams";
import { DIFFICULTY_LABEL, type WordDifficulty } from "@/lib/games/words";
import type { CbSettings } from "@/lib/games/codebreakers/engine";

export interface CbLobbyState {
  players: RosterPlayer[];
  settings: CbSettings;
}

export function Lobby({
  lobby,
  onChange,
  onStart,
}: {
  lobby: CbLobbyState;
  onChange: (next: CbLobbyState) => void;
  onStart: () => void;
}) {
  const { players, settings } = lobby;
  const set = (patch: Partial<CbSettings>) => onChange({ ...lobby, settings: { ...settings, ...patch } });

  return (
    <LobbyFrame
      gameId="codebreakers"
      playersHint="4 to 12 players"
      footnote="Tap a team badge to switch teams. Tap the crown to choose each team's Spymaster."
      error={validateTeams(players)}
      ready={`${players.length} players ready. The first team gets one extra card.`}
      onStart={onStart}
      players={<RosterEditor players={players} onChange={(p) => onChange({ ...lobby, players: p })} min={4} max={12} leaderLabel="Spymaster" />}
      settings={
        <>
          <Field label="Word deck">
            <Segmented<WordDifficulty>
              label="Word deck"
              value={settings.difficulty}
              onChange={(v) => set({ difficulty: v })}
              options={(["easy", "normal", "hard"] as const).map((d) => ({ value: d, label: DIFFICULTY_LABEL[d].title, hint: DIFFICULTY_LABEL[d].hint }))}
            />
          </Field>
          <Field label="Board">
            <Segmented
              label="Board size"
              value={settings.boardSize}
              onChange={(v) => set({ boardSize: v })}
              options={[
                { value: 25 as const, label: "Classic", hint: "25 cards" },
                { value: 20 as const, label: "Swift", hint: "20 cards" },
              ]}
            />
          </Field>
          <Field label="Turn timer" hint="For guessers">
            <Segmented
              label="Turn timer"
              size="sm"
              value={settings.timer}
              onChange={(v) => set({ timer: v })}
              options={[
                { value: 0, label: "Off" },
                { value: 60, label: "60s" },
                { value: 90, label: "90s" },
                { value: 120, label: "2m" },
                { value: 180, label: "3m" },
              ]}
            />
          </Field>
          <Field label="First team">
            <Segmented
              label="First team"
              size="sm"
              value={settings.startingTeam}
              onChange={(v) => set({ startingTeam: v })}
              options={[
                { value: "random" as const, label: "Random" },
                { value: "red" as const, label: "Red" },
                { value: "blue" as const, label: "Blue" },
              ]}
            />
          </Field>
          <Toggle
            checked={settings.roleReveal}
            onChange={(v) => set({ roleReveal: v })}
            label="Private role reveal"
            description="Each player checks their role on a secret screen before play."
          />
        </>
      }
    />
  );
}
