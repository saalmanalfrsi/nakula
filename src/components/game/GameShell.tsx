"use client";

import { ArrowLeft, BookOpen } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Stars } from "@/components/art/Atmosphere";
import { Modal } from "@/components/ui/Modal";
import { SoundToggle } from "@/components/ui/SoundToggle";
import { GlassButton } from "@/components/ui/GlassButton";
import { getGame, type GameId } from "@/lib/games/registry";
import { playSound } from "@/lib/sound";

/** Shared frame for every game screen: themed backdrop and a slim top bar. */
export function GameShell({
  game,
  children,
  inProgress = false,
  onQuit,
  tint = "neutral",
  actions,
}: {
  game: GameId;
  children: React.ReactNode;
  inProgress?: boolean;
  onQuit?: () => void;
  tint?: "neutral" | "red" | "blue";
  actions?: React.ReactNode;
}) {
  const meta = getGame(game);
  const [rules, setRules] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const tintClass =
    tint === "red"
      ? "from-[#3a1230]/80"
      : tint === "blue"
        ? "from-[#122a52]/80"
        : "from-royal/50";

  return (
    <div className="relative flex min-h-[100svh] flex-col overflow-x-clip bg-midnight">
      <div aria-hidden className={`pointer-events-none fixed inset-0 bg-gradient-to-b ${tintClass} via-midnight to-midnight transition-colors duration-1000`} />
      <div aria-hidden className="pointer-events-none fixed inset-0 text-lavender opacity-[0.05]">
        <svg className="h-full w-full">
          <rect width="100%" height="100%" fill="url(#nk-asanoha)" />
        </svg>
      </div>
      <Stars count={30} seed={61} className="fixed opacity-50" />

      <header className="pt-safe sticky top-0 z-30 border-b border-lavender/10 bg-midnight/70 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-3 sm:h-16 sm:px-6">
          {inProgress && onQuit ? (
            <button
              type="button"
              onClick={() => {
                playSound("tap");
                setLeaving(true);
              }}
              className="glass-btn glass-btn--ghost glass-btn--icon"
              aria-label="Leave game"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          ) : (
            <Link href="/play" onClick={() => playSound("tap")} className="glass-btn glass-btn--ghost glass-btn--icon" aria-label="Back to dashboard">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          )}
          <div className="min-w-0 flex-1 text-center">
            <p className="font-condensed text-[0.62rem] font-semibold uppercase tracking-[0.34em] text-gold">Game {meta.index}</p>
            <h1 className="truncate font-display text-base font-semibold tracking-wider text-ivory sm:text-lg">{meta.title}</h1>
          </div>
          <div className="flex items-center gap-2">
            {actions}
            <button
              type="button"
              onClick={() => {
                playSound("tap");
                setRules(true);
              }}
              className="glass-btn glass-btn--ghost glass-btn--icon"
              aria-label="How to play"
            >
              <BookOpen className="h-4 w-4" />
            </button>
            <SoundToggle />
          </div>
        </div>
      </header>

      <main className="relative z-10 flex flex-1 flex-col">{children}</main>

      <Modal open={rules} onClose={() => setRules(false)} title={meta.title} eyebrow="How to play">
        <RulesList rules={meta.rules} />
      </Modal>

      <Modal open={leaving} onClose={() => setLeaving(false)} title="Leave this game?" eyebrow="Careful">
        <p className="text-haze">Your progress is saved on this device. Pause and come back later, or end the game and return to the lobby.</p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <GlassButton href="/play" variant="secondary" className="flex-1" onClick={() => setLeaving(false)}>
            Pause and exit
          </GlassButton>
          <GlassButton variant="primary" className="flex-1" onClick={() => setLeaving(false)}>
            Keep playing
          </GlassButton>
          <GlassButton
            variant="danger"
            className="flex-1"
            onClick={() => {
              setLeaving(false);
              onQuit?.();
            }}
          >
            End game
          </GlassButton>
        </div>
      </Modal>
    </div>
  );
}

export function RulesList({ rules }: { rules: string[] }) {
  return (
    <ol className="space-y-4">
      {rules.map((r, i) => (
        <li key={i} className="flex gap-4">
          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-gold/40 font-display text-sm text-gold">
            {i + 1}
          </span>
          <p className="leading-relaxed text-haze">{r}</p>
        </li>
      ))}
    </ol>
  );
}
