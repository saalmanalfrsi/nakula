import { KitsuneEntry } from "@/components/games/kitsune/KitsuneEntry";
import { roomsEnabled } from "@/lib/rooms/store";

export default function KitsunePage() {
  return <KitsuneEntry rooms={roomsEnabled()} />;
}
