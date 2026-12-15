"use client";

import { motion } from "motion/react";
import { GraduationCap, Play } from "lucide-react";
import { GameArt } from "@/components/art/GameArt";
import { TourPrompt, TourStage } from "@/components/tour/Tour";
import { GlassButton } from "@/components/ui/GlassButton";
import type { GameId } from "@/lib/games/registry";
import { useGame } from "@/lib/games/useGames";
import { defineCopy, useCopy } from "@/lib/i18n";
import { startTour } from "@/lib/tour";

const COPY = defineCopy({
  en: { lobby: "Lobby", players: "Players", settings: "Settings", start: "Start game", tutorial: "Tutorial" },
  id: { lobby: "Lobi", players: "Pemain", settings: "Pengaturan", start: "Mulai game", tutorial: "Tutorial" },
});

export function LobbyHeader({ gameId }: { gameId: GameId }) {
  const meta = useGame(gameId);
  const t = useCopy(COPY);
  return (
    <div className="flex items-center gap-4 sm:gap-8">
      <motion.div
        className="relative aspect-[3/4] w-20 shrink-0 overflow-hidden rounded-2xl border border-gold/40 shadow-[0_20px_40px_-20px_rgba(118,84,184,1)] sm:w-32"
        initial={{ rotate: -8, scale: 0.8, opacity: 0 }}
        animate={{ rotate: -3, scale: 1, opacity: 1 }}
        whileHover={{ rotate: 0, scale: 1.04 }}
        transition={{ type: "spring", stiffness: 160, damping: 16 }}
      >
        <GameArt id={gameId} />
      </motion.div>
      <div className="min-w-0">
        <p className="eyebrow">{t.lobby}</p>
        <h2 className="mt-1.5 font-display text-[1.7rem] font-semibold leading-tight sm:mt-2 sm:text-5xl">{meta.title}</h2>
        <p className="mt-1.5 max-w-md text-sm text-haze sm:text-base">{meta.tagline}</p>
        <button
          type="button"
          onClick={() => startTour(gameId)}
          className="mt-3 inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold/10 px-3.5 py-1.5 font-condensed text-xs font-semibold uppercase tracking-[0.18em] text-gold transition-colors hover:bg-gold/20"
        >
          <GraduationCap className="h-4 w-4" aria-hidden />
          {t.tutorial}
        </button>
      </div>
    </div>
  );
}

/**
 * Shared lobby layout: header, a players panel, a settings panel and a
 * sticky start bar that says what is still missing.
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
    <div className="mx-auto w-full max-w-5xl px-4 pb-[calc(env(safe-area-inset-bottom)+112px)] pt-6 sm:px-8 sm:pt-10">
      <LobbyHeader gameId={gameId} />

      <div className="mt-8 grid gap-5 sm:mt-10 lg:grid-cols-[1.25fr_1fr] lg:gap-6">
        <section className="panel rounded-3xl p-4 sm:p-7" aria-labelledby="players-heading">
          <div className="mb-4 flex items-baseline justify-between">
            <h3 id="players-heading" className="font-display text-xl">
              {t.players}
            </h3>
            <span className="text-xs text-dusk">{playersHint}</span>
          </div>
          {players}
        </section>

        <section data-tour="settings" className="panel space-y-5 rounded-3xl p-4 sm:p-7" aria-labelledby="settings-heading">
          <h3 id="settings-heading" className="font-display text-xl">
            {t.settings}
          </h3>
          {settings}
        </section>
      </div>

      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 px-2 pb-[max(env(safe-area-inset-bottom),0.5rem)] sm:px-4 sm:pb-[max(env(safe-area-inset-bottom),0.75rem)]">
        <div className="float-bar pointer-events-auto mx-auto flex max-w-5xl items-center justify-between gap-3 rounded-[26px] py-2 pl-4 pr-2 sm:rounded-full sm:pl-6">
          <p className={`min-w-0 text-sm leading-snug ${error ? "text-red-team" : "text-haze"}`} role="status">
            {error ?? ready}
          </p>
          <div data-tour="start" className="shrink-0">
            <GlassButton variant="primary" size="md" disabled={!!error} sound="reveal" icon={<Play className="h-4 w-4" />} onClick={onStart} className="!min-h-12">
              {startLabel ?? t.start}
            </GlassButton>
          </div>
        </div>
      </div>

      <TourStage game={gameId} stage="lobby" />
      <TourPrompt game={gameId} title={meta.title} />
    </div>
  );
}
