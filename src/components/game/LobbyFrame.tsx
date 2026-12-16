"use client";

import { GameArt } from "@/components/art/GameArt";
import { TourPrompt, TourStage } from "@/components/tour/Tour";
import { PlateButton } from "@/components/ui/PlateButton";
import type { GameId } from "@/lib/games/registry";
import { useGame } from "@/lib/games/useGames";
import { defineCopy, useCopy } from "@/lib/i18n";
import { startTour } from "@/lib/tour";

const COPY = defineCopy({
  en: { players: "Players", settings: "Settings", start: "Start", tutorial: "Tutorial" },
  id: { players: "Pemain", settings: "Pengaturan", start: "Mulai", tutorial: "Tutorial" },
});

/**
 * Shared lobby layout: the game's painted door, the players, the settings
 * and a start bar that says what is still missing.
 */
export function LobbyFrame({
  gameId,
  players,
  settings,
  playersHint,
  error,
  ready,
  onStart,
  startLabel,
}: {
  gameId: GameId;
  players: React.ReactNode;
  settings: React.ReactNode;
  playersHint: string;
  error: string | null;
  ready: string;
  onStart: () => void;
  startLabel?: string;
}) {
  const t = useCopy(COPY);
  const meta = useGame(gameId);
  return (
    <div className="lobby">
      <div className="lobby-door">
        <GameArt id={gameId} className="lobby-art" />
        <div className="lobby-title">
          <h2 className="lobby-name">{meta.title}</h2>
          <p className="mt-2 max-w-[30ch] font-bold text-washi/90">{meta.tagline}</p>
          <PlateButton variant="secondary" size="sm" className="mt-4" onClick={() => startTour(gameId)}>
            {t.tutorial}
          </PlateButton>
        </div>
      </div>

      <div className="lobby-form">
        <section aria-labelledby="players-heading">
          <div className="mb-4 flex items-baseline justify-between">
            <h3 id="players-heading" className="font-display text-2xl text-washi">
              {t.players}
            </h3>
            <span className="text-sm text-haze">{playersHint}</span>
          </div>
          {players}
        </section>

        <section data-tour="settings" className="space-y-6" aria-labelledby="settings-heading">
          <h3 id="settings-heading" className="font-display text-2xl text-washi">
            {t.settings}
          </h3>
          {settings}
        </section>
      </div>

      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 px-2 pb-[max(env(safe-area-inset-bottom),0.5rem)] sm:px-4 sm:pb-[max(env(safe-area-inset-bottom),0.75rem)]">
        <div className="float-bar pointer-events-auto mx-auto flex max-w-6xl items-center justify-between gap-3 py-2 pl-5 pr-2.5 sm:pl-7">
          <p className={`min-w-0 text-sm font-bold leading-snug ${error ? "text-red-team" : "text-haze"}`} role="status">
            {error ?? ready}
          </p>
          <div data-tour="start" className="shrink-0">
            <PlateButton variant="primary" size="md" disabled={!!error} sound="reveal" onClick={onStart} className="!min-h-12 min-w-[7.5rem] !text-lg">
              {startLabel ?? t.start}
            </PlateButton>
          </div>
        </div>
      </div>

      <TourStage game={gameId} stage="lobby" />
      <TourPrompt game={gameId} title={meta.title} />
    </div>
  );
}
