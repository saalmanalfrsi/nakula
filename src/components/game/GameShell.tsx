"use client";

import { ArrowLeft, BookOpen, GraduationCap } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Stars } from "@/components/art/Atmosphere";
import { useTourFromQuery } from "@/components/tour/Tour";
import { GlassButton } from "@/components/ui/GlassButton";
import { LangToggle } from "@/components/ui/LangToggle";
import { Modal } from "@/components/ui/Modal";
import { SoundToggle } from "@/components/ui/SoundToggle";
import type { GameId } from "@/lib/games/registry";
import { useGame } from "@/lib/games/useGames";
import { defineCopy, useCopy } from "@/lib/i18n";
import { playSound } from "@/lib/sound";
import { startTour } from "@/lib/tour";

const COPY = defineCopy({
  en: {
    game: (n: string) => `Game ${n}`,
    leave: "Leave game",
    back: "Back to dashboard",
    tutorial: "Guided tutorial",
    rules: "How to play",
    startTutorial: "Start guided tutorial",
    leaveTitle: "Leave this game?",
    leaveBody: "Progress is saved on this device.",
    pause: "Pause and exit",
    keep: "Keep playing",
    end: "End game",
  },
  id: {
    game: (n: string) => `Game ${n}`,
    leave: "Keluar dari game",
    back: "Kembali ke dasbor",
    tutorial: "Tutorial terpandu",
    rules: "Cara main",
    startTutorial: "Mulai tutorial terpandu",
    leaveTitle: "Keluar dari game?",
    leaveBody: "Progres tersimpan di perangkat ini.",
    pause: "Jeda dan keluar",
    keep: "Lanjut main",
    end: "Akhiri game",
  },
});

const ICON = "glass-btn glass-btn--ghost glass-btn--icon !h-10 !min-h-10 !w-10";

/** Shared frame for every game screen: themed backdrop and a floating top bar. */
export function GameShell({
  game,
  children,
  inProgress = false,
  onQuit,
  tint = "neutral",
}: {
  game: GameId;
  children: React.ReactNode;
  inProgress?: boolean;
  onQuit?: () => void;
  tint?: "neutral" | "red" | "blue";
}) {
  const meta = useGame(game);
  const t = useCopy(COPY);
  const [rules, setRules] = useState(false);
  const [leaving, setLeaving] = useState(false);
  useTourFromQuery(game);

  const tintClass = tint === "red" ? "from-[#3a1230]/80" : tint === "blue" ? "from-[#122a52]/80" : "from-royal/50";

  const tutorial = () => {
    playSound("select");
    setRules(false);
    startTour(game);
  };

  return (
    <div className="relative flex min-h-[100svh] flex-col overflow-x-clip bg-midnight">
      <div aria-hidden className={`pointer-events-none fixed inset-0 bg-gradient-to-b ${tintClass} via-midnight to-midnight transition-colors duration-1000`} />
      <div aria-hidden className="pointer-events-none fixed inset-0 text-lavender opacity-[0.05]">
        <svg className="h-full w-full">
          <rect width="100%" height="100%" fill="url(#nk-asanoha)" />
        </svg>
      </div>
      <Stars count={24} seed={61} className="fixed opacity-50" />

      <header className="pointer-events-none sticky top-0 z-30 px-2 pt-[max(env(safe-area-inset-top),0.5rem)] sm:px-4 sm:pt-[max(env(safe-area-inset-top),0.75rem)]">
        <div className="float-bar pointer-events-auto mx-auto flex h-14 max-w-5xl items-center justify-between gap-1.5 rounded-full px-2 sm:h-16 sm:gap-3 sm:px-3">
          {inProgress && onQuit ? (
            <button
              type="button"
              onClick={() => {
                playSound("tap");
                setLeaving(true);
              }}
              className={ICON}
              aria-label={t.leave}
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          ) : (
            <Link href="/play" onClick={() => playSound("tap")} className={ICON} aria-label={t.back}>
              <ArrowLeft className="h-4 w-4" />
            </Link>
          )}
          <div className="min-w-0 flex-1 text-center">
            <p className="hidden font-condensed text-[0.6rem] font-semibold uppercase tracking-[0.34em] text-gold sm:block">{t.game(meta.index)}</p>
            <h1 className="truncate font-display text-[0.95rem] font-semibold tracking-wider text-ivory max-[359px]:text-[0.8rem] max-[359px]:tracking-normal sm:text-lg">{meta.title}</h1>
          </div>
          <div className="flex items-center gap-1 sm:gap-2">
            <button type="button" onClick={tutorial} className={ICON} aria-label={t.tutorial} title={t.tutorial}>
              <GraduationCap className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                playSound("tap");
                setRules(true);
              }}
              className={ICON}
              aria-label={t.rules}
              title={t.rules}
            >
              <BookOpen className="h-4 w-4" />
            </button>
            <LangToggle className="hidden sm:inline-flex" />
            <SoundToggle className="!h-10 !min-h-10 !w-10" />
          </div>
        </div>
      </header>

      <main className="relative z-10 flex flex-1 flex-col">{children}</main>

      <Modal open={rules} onClose={() => setRules(false)} title={meta.title} eyebrow={t.rules}>
        <RulesList rules={meta.rules} />
        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
          <GlassButton variant="primary" className="flex-1" icon={<GraduationCap className="h-4 w-4" />} onClick={tutorial}>
            {t.startTutorial}
          </GlassButton>
          <LangToggle className="inline-flex self-center sm:hidden" />
        </div>
      </Modal>

      <Modal open={leaving} onClose={() => setLeaving(false)} title={t.leaveTitle}>
        <p className="text-haze">{t.leaveBody}</p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <GlassButton href="/play" variant="secondary" className="flex-1" onClick={() => setLeaving(false)}>
            {t.pause}
          </GlassButton>
          <GlassButton variant="primary" className="flex-1" onClick={() => setLeaving(false)}>
            {t.keep}
          </GlassButton>
          <GlassButton
            variant="danger"
            className="flex-1"
            onClick={() => {
              setLeaving(false);
              onQuit?.();
            }}
          >
            {t.end}
          </GlassButton>
        </div>
      </Modal>
    </div>
  );
}

export function RulesList({ rules }: { rules: string[] }) {
  return (
    <ol className="space-y-3.5">
      {rules.map((r, i) => (
        <li key={i} className="flex gap-3.5">
          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-gold/40 font-display text-sm text-gold">{i + 1}</span>
          <p className="leading-relaxed text-haze">{r}</p>
        </li>
      ))}
    </ol>
  );
}
