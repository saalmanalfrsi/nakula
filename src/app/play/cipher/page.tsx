import { GameEntry } from "@/components/game/GameEntry";
import { CipherApp } from "@/components/games/cipher/CipherApp";
import { roomsEnabled } from "@/lib/rooms/store";

export default function CipherPage() {
  return (
    <GameEntry game="cipher" rooms={roomsEnabled()}>
      <CipherApp />
    </GameEntry>
  );
}
