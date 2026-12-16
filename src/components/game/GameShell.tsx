"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useTourFromQuery } from "@/components/tour/Tour";
import { PlateButton } from "@/components/ui/PlateButton";
import { LangToggle } from "@/components/ui/LangToggle";
import { Modal } from "@/components/ui/Modal";
import { SoundToggle } from "@/components/ui/SoundToggle";
import { STRIPS } from "@/components/valley/tiles";
import type { GameId } from "@/lib/games/registry";
import { useGame } from "@/lib/games/useGames";
import { defineCopy, useCopy } from "@/lib/i18n";
import { playSound } from "@/lib/sound";
import { startTour } from "@/lib/tour";

const COPY = defineCopy({
  en: {
    leave: "Leave game",
    back: "Back to the games",
    rules: "How to play",
    startTutorial: "Start the tutorial",
    leaveTitle: "Leave this game?",
    leaveBody: "Progress is saved on this device.",
    pause: "Pause and exit",
    keep: "Keep playing",
    end: "End game",
  },
  id: {
    leave: "Keluar dari game",
    back: "Kembali ke daftar game",
    rules: "Cara main",
    startTutorial: "Mulai tutorial",
    leaveTitle: "Keluar dari game?",
    leaveBody: "Progres tersimpan di perangkat ini.",
    pause: "Jeda dan keluar",
    keep: "Lanjut main",
    end: "Akhiri game",
  },
});

const ICON = "plate plate--ghost plate--icon !h-10 !min-h-10 !w-10";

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

  const sky = tint === "red" ? "#5a1533" : tint === "blue" ? "#14356e" : "#352061";

  const tutorial = () => {
    playSound("select");
    setRules(false);
    startTour(game);
  };

  return (
    <div className="relative flex min-h-[100svh] flex-col overflow-x-clip bg-midnight">
      {/* The same valley, seen from the table: its sky takes the color of the team on turn. */}
      <div aria-hidden className="pointer-events-none fixed inset-0 transition-[background-color] duration-1000" style={{ backgroundColor: sky }}>
        <div className="absolute inset-0 bg-[linear-gradient(rgba(16,11,32,.35),#100b20_72%)]" />
        <div className="absolute inset-x-0 bottom-0 h-[34svh] bg-repeat-x opacity-70" style={{ backgroundImage: STRIPS.pines, backgroundSize: "auto 100%" }} />
      </div>

      <header className="pointer-events-none sticky top-0 z-30 px-2 short:static pt-[max(env(safe-area-inset-top),0.5rem)] sm:px-4 sm:pt-[max(env(safe-area-inset-top),0.75rem)]">
        <div className="float-bar pointer-events-auto mx-auto flex h-14 max-w-5xl items-center justify-between gap-1.5 px-2 sm:h-16 short:h-14 sm:gap-3 sm:px-3">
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
            <h1 className="truncate font-display text-base text-washi max-[339px]:sr-only sm:text-xl">{meta.title}</h1>
          </div>
          <div className="flex items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={() => {
                playSound("tap");
                setRules(true);
              }}
              className="plate plate--ghost plate--sm !h-10 !min-h-10 whitespace-nowrap !px-3 !text-sm"
            >
              {t.rules}
            </button>
            <LangToggle className="hidden sm:inline-flex" />
            <SoundToggle className="!h-10 !min-h-10 !w-10" />
          </div>
        </div>
      </header>

      <main className="relative z-10 flex flex-1 flex-col">{children}</main>

      <Modal open={rules} onClose={() => setRules(false)} title={t.rules}>
        <RulesList rules={meta.rules} />
        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
          <PlateButton variant="primary" className="flex-1" onClick={tutorial}>
            {t.startTutorial}
          </PlateButton>
          <LangToggle className="inline-flex self-center sm:hidden" />
        </div>
      </Modal>

      <Modal open={leaving} onClose={() => setLeaving(false)} title={t.leaveTitle}>
        <p className="text-haze">{t.leaveBody}</p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <PlateButton href="/play" variant="secondary" className="flex-1" onClick={() => setLeaving(false)}>
            {t.pause}
          </PlateButton>
          <PlateButton variant="primary" className="flex-1" onClick={() => setLeaving(false)}>
            {t.keep}
          </PlateButton>
          <PlateButton
            variant="danger"
            className="flex-1"
            onClick={() => {
              setLeaving(false);
              onQuit?.();
            }}
          >
            {t.end}
          </PlateButton>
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
          <span className="w-5 shrink-0 font-display text-2xl leading-none text-gold">{i + 1}</span>
          <p className="leading-relaxed text-ivory/90">{r}</p>
        </li>
      ))}
    </ol>
  );
}
