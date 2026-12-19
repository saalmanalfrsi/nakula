"use client";

import { GameShell } from "@/components/game/GameShell";
import { RoomSetup } from "@/components/room/RoomSetup";
import { ModeArt } from "@/components/art/ModeArt";
import { useHydrated } from "@/components/ui/Modal";
import { PlateButton } from "@/components/ui/PlateButton";
import { useGame } from "@/lib/games/useGames";
import { defineCopy, useCopy } from "@/lib/i18n";
import { COMMON } from "@/lib/strings";

const COPY = defineCopy({
  en: { closed: "Kitsune is played on everyone's own phone, and that is not open here yet." },
  id: { closed: "Kitsune dimainkan di HP masing-masing, dan itu belum dibuka di sini." },
});

/**
 * The way into Kitsune. It is only played on everyone's own phone, so there
 * is no choice of mode: play now with whoever is around, or open a room.
 */
export function KitsuneEntry({ rooms }: { rooms: boolean }) {
  const hydrated = useHydrated();
  const meta = useGame("kitsune");
  return <GameShell game="kitsune">{!hydrated ? <div className="flex-1" /> : rooms ? <RoomSetup game="kitsune" title={meta.title} quick /> : <Closed />}</GameShell>;
}

function Closed() {
  const t = useCopy(COPY);
  const c = useCopy(COMMON);
  return (
    <div className="lobby">
      <div className="lobby-door">
        <ModeArt mode="own" className="lobby-art" />
        <div className="lobby-title">
          <h2 className="lobby-name text-balance">{t.closed}</h2>
        </div>
      </div>
      <div className="lobby-form lobby-form--single">
        <PlateButton href="/play" gate variant="primary" size="lg" className="w-full">
          {c.allGames}
        </PlateButton>
      </div>
    </div>
  );
}
