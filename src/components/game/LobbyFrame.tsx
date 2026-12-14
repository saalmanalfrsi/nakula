"use client";

import { motion } from "motion/react";
import { Play } from "lucide-react";
import { GameArt } from "@/components/art/GameArt";
import { GlassButton } from "@/components/ui/GlassButton";
import { getGame, type GameId } from "@/lib/games/registry";

export function LobbyHeader({ gameId }: { gameId: GameId }) {
  const meta = getGame(gameId);
  return (
    <div className="flex items-center gap-5 sm:gap-8">
      <motion.div
        className="relative aspect-[3/4] w-24 shrink-0 overflow-hidden rounded-2xl border border-gold/40 shadow-[0_20px_40px_-20px_rgba(118,84,184,1)] sm:w-32"
        initial={{ rotate: -8, scale: 0.8, opacity: 0 }}
        animate={{ rotate: -3, scale: 1, opacity: 1 }}
        whileHover={{ rotate: 0, scale: 1.04 }}
        transition={{ type: "spring", stiffness: 160, damping: 16 }}
      >
        <GameArt id={gameId} />
      </motion.div>
      <div className="min-w-0">
        <p className="eyebrow">Game lobby</p>
        <h2 className="mt-2 font-display text-3xl font-semibold leading-tight sm:text-5xl">{meta.title}</h2>
        <p className="mt-2 max-w-md text-sm text-haze sm:text-base">{meta.tagline}</p>
      </div>
    </div>
  );
}

/**
 * Shared lobby layout: header, a players panel, a settings panel and a
 * sticky start bar that explains what is still missing.
 */
export function LobbyFrame({
  gameId,
  players,
  settings,
  playersHint,
  footnote,
  error,
  ready,
  onStart,
  startLabel = "Start game",
}: {
  gameId: GameId;
  players: React.ReactNode;
  settings: React.ReactNode;
  playersHint: string;
  footnote?: string;
  error: string | null;
  ready: string;
  onStart: () => void;
  startLabel?: string;
}) {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-[calc(env(safe-area-inset-bottom)+120px)] pt-8 sm:px-8 sm:pt-12">
      <LobbyHeader gameId={gameId} />

      <div className="mt-10 grid gap-6 lg:grid-cols-[1.25fr_1fr]">
        <section className="panel rounded-3xl p-5 sm:p-7" aria-labelledby="players-heading">
          <div className="mb-5 flex items-baseline justify-between">
            <h3 id="players-heading" className="font-display text-xl">
              Players
            </h3>
            <span className="text-xs text-dusk">{playersHint}</span>
          </div>
          {players}
          {footnote && <p className="mt-4 text-xs text-dusk">{footnote}</p>}
        </section>

        <section className="panel space-y-6 rounded-3xl p-5 sm:p-7" aria-labelledby="settings-heading">
          <h3 id="settings-heading" className="font-display text-xl">
            Game settings
          </h3>
          {settings}
        </section>
      </div>

      <div className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-lavender/10 bg-midnight/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-8">
          <p className={`text-sm ${error ? "text-red-team" : "text-haze"}`} role="status">
            {error ?? ready}
          </p>
          <GlassButton variant="primary" size="lg" disabled={!!error} sound="reveal" icon={<Play className="h-4 w-4" />} onClick={onStart} className="shrink-0">
            {startLabel}
          </GlassButton>
        </div>
      </div>
    </div>
  );
}
