import { GameEntry } from "@/components/game/GameEntry";
import { CodebreakersApp } from "@/components/games/codebreakers/CodebreakersApp";
import { roomsEnabled } from "@/lib/rooms/store";

export default function CodebreakersPage() {
  return (
    <GameEntry game="codebreakers" rooms={roomsEnabled()}>
      <CodebreakersApp />
    </GameEntry>
  );
}
