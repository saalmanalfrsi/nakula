"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { createContext, useContext, useState } from "react";
import { useTourFromQuery } from "@/components/tour/Tour";
import { PlateButton } from "@/components/ui/PlateButton";
import { Modal } from "@/components/ui/Modal";
import type { GameId } from "@/lib/games/registry";
import { useGame } from "@/lib/games/useGames";
import { defineCopy, useCopy } from "@/lib/i18n";
import { playSound } from "@/lib/sound";
import { COMMON } from "@/lib/strings";
import { startTour } from "@/lib/tour";
import { BAR_ICON, GameFrame, RulesList, type Tint } from "./GameFrame";

const COPY = defineCopy({
  en: {
    leave: "Leave game",
    back: "Back to the games",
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
    startTutorial: "Mulai tutorial",
    leaveTitle: "Keluar dari game?",
    leaveBody: "Progres tersimpan di perangkat ini.",
    pause: "Jeda dan keluar",
    keep: "Lanjut main",
    end: "Akhiri game",
  },
});

/** Steps back to the choice between one phone and own phones, when there is one. */
export const ModeBackContext = createContext<(() => void) | null>(null);

/** Frame for every screen of a game on one shared phone. */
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
  tint?: Tint;
}) {
  const meta = useGame(game);
  const t = useCopy(COPY);
  const c = useCopy(COMMON);
  const toModes = useContext(ModeBackContext);
  const [rules, setRules] = useState(false);
  const [leaving, setLeaving] = useState(false);
  useTourFromQuery(game);

  const arrow = <ArrowLeft className="h-4 w-4" />;
  const step = (onClick: () => void, label: string) => (
    <button
      type="button"
      onClick={() => {
        playSound("tap");
        onClick();
      }}
      className={BAR_ICON}
      aria-label={label}
    >
      {arrow}
    </button>
  );

  return (
    <GameFrame
      title={meta.title}
      tint={tint}
      onRules={() => setRules(true)}
      back={
        inProgress && onQuit ? (
          step(() => setLeaving(true), t.leave)
        ) : toModes ? (
          step(toModes, c.back)
        ) : (
          <Link href="/play" onClick={() => playSound("tap")} className={BAR_ICON} aria-label={t.back}>
            {arrow}
          </Link>
        )
      }
    >
      {children}

      <Modal open={rules} onClose={() => setRules(false)} title={c.rules}>
        <RulesList rules={meta.rules} />
        <PlateButton
          variant="primary"
          className="mt-7 w-full"
          sound="select"
          onClick={() => {
            setRules(false);
            startTour(game);
          }}
        >
          {t.startTutorial}
        </PlateButton>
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
    </GameFrame>
  );
}
