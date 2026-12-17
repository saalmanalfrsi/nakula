import { GameEntry } from "@/components/game/GameEntry";
import { ResonanceApp } from "@/components/games/resonance/ResonanceApp";
import { roomsEnabled } from "@/lib/rooms/store";

export default function ResonancePage() {
  return (
    <GameEntry game="resonance" rooms={roomsEnabled()}>
      <ResonanceApp />
    </GameEntry>
  );
}
