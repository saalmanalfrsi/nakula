import { GameEntry } from "@/components/game/GameEntry";
import { ImpostorApp } from "@/components/games/impostor/ImpostorApp";
import { roomsEnabled } from "@/lib/rooms/store";

export default function ImpostorPage() {
  return (
    <GameEntry game="impostor" rooms={roomsEnabled()}>
      <ImpostorApp />
    </GameEntry>
  );
}
