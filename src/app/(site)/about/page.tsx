import { About } from "@/components/about/About";
import { roomsEnabled } from "@/lib/rooms/store";

export default function Page() {
  return <About rooms={roomsEnabled()} />;
}
