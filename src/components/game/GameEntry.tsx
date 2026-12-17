"use client";

import { useEffect, useState } from "react";
import { ModeArt } from "@/components/art/ModeArt";
import { RoomSetup } from "@/components/room/RoomSetup";
import { useHydrated } from "@/components/ui/Modal";
import { savedMatch } from "@/lib/games/sessions";
import type { GameId } from "@/lib/games/registry";
import { defineCopy, useCopy } from "@/lib/i18n";
import { haptic } from "@/lib/settings";
import { playSound } from "@/lib/sound";
import { useTour } from "@/lib/tour";
import { GameShell, ModeBackContext } from "./GameShell";
import { useLater } from "./useLater";

const COPY = defineCopy({
  en: {
    question: "How are you playing?",
    one: "One phone",
    oneSub: "You are all in one place",
    own: "Own phones",
    ownSub: "You are far from each other",
  },
  id: {
    question: "Main bagaimana?",
    one: "Satu HP",
    oneSub: "Lagi kumpul bareng",
    own: "HP masing-masing",
    ownSub: "Lagi berjauhan",
  },
});

type Mode = "ask" | "one" | "own";

/** A match left on this phone goes on without asking. */
const firstMode = (game: GameId): Mode => (savedMatch(game) ? "one" : "ask");

/**
 * The way into a game. `rooms` is true when playing from afar is available;
 * without it there is nothing to choose.
 */
export function GameEntry({ game, rooms, children }: { game: GameId; rooms: boolean; children: React.ReactNode }) {
  const hydrated = useHydrated();
  if (!rooms) return children;
  return hydrated ? (
    <Entry game={game}>{children}</Entry>
  ) : (
    <GameShell game={game}>
      <div className="flex-1" />
    </GameShell>
  );
}

function Entry({ game, children }: { game: GameId; children: React.ReactNode }) {
  const [mode, setMode] = useState<Mode>(() => firstMode(game));
  // The guided tour teaches the game on this phone.
  const touring = useTour().game === game;
  if (touring && mode !== "one") setMode("one");

  // This screen stays alive behind other pages, so it starts over for the next visit.
  useEffect(() => () => setMode(firstMode(game)), [game]);

  if (mode === "ask") {
    return (
      <GameShell game={game}>
        <ModeDoors onPick={setMode} />
      </GameShell>
    );
  }
  return (
    <ModeBackContext value={() => setMode("ask")}>
      {mode === "one" ? (
        children
      ) : (
        <GameShell game={game}>
          <RoomSetup game={game} />
        </GameShell>
      )}
    </ModeBackContext>
  );
}

/** Two painted doors side by side. The chosen way opens by sliding both apart. */
function ModeDoors({ onPick }: { onPick: (mode: Mode) => void }) {
  const t = useCopy(COPY);
  const later = useLater();
  const [open, setOpen] = useState(false);
  const pick = (mode: Mode) => {
    if (open) return;
    playSound("whoosh");
    haptic(8);
    setOpen(true);
    later(() => onPick(mode), 420);
  };
  return (
    <>
      <h2 className="sr-only">{t.question}</h2>
      <ul className="doors doors--two" data-open={open}>
        {(["one", "own"] as const).map((mode, i) => (
          <li key={mode} className="door" style={{ "--i": i + 1 } as React.CSSProperties}>
            <button type="button" className="door-link" onClick={() => pick(mode)}>
              <span className="door-art">
                <ModeArt mode={mode} />
              </span>
              <span className="door-label">
                <span className="door-name">{t[mode]}</span>
                <span className="door-people">{mode === "one" ? t.oneSub : t.ownSub}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
