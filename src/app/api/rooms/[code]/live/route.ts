import { after } from "next/server";
import { viewRoom } from "@/lib/rooms/room";
import { arrive, depart, follow, readPass, refusal } from "@/lib/rooms/server";
import { cleanCode, type Room } from "@/lib/rooms/types";

export const maxDuration = 300;

/** The phone connects again after this long, just before the platform would cut the line. */
const LINE_TIME = 285_000;
const PING = 15_000;

/** A line that stays open and sends this player's view of the room after every change. */
export async function GET(request: Request, { params }: RouteContext<"/api/rooms/[code]/live">): Promise<Response> {
  const code = cleanCode((await params).code);
  const pass = readPass(request.headers.get("authorization"));
  if (!pass) return refusal("gone");

  const conn = crypto.randomUUID();
  const arrived = await arrive(code, pass, conn);
  if ("error" in arrived) return refusal(arrived.error);

  const text = new TextEncoder();
  let end: (gone: boolean) => void = () => {};
  let settle: (gone: boolean) => void = () => {};
  const left = new Promise<boolean>((resolve) => {
    settle = resolve;
  });

  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      let open = true;
      const send = (chunk: string) => {
        if (!open) return;
        try {
          controller.enqueue(text.encode(chunk));
        } catch {
          end(true);
        }
      };
      const tell = (room: Room) => {
        const view = viewRoom(room, pass.id, Date.now());
        if (view) return send(`data: ${JSON.stringify(view)}\n\n`);
        send("event: gone\ndata: {}\n\n");
        end(false);
      };
      let stop = () => {};
      const ping = setInterval(() => send(": ping\n\n"), PING);
      const limit = setTimeout(() => end(false), LINE_TIME);
      end = (gone) => {
        if (!open) return;
        open = false;
        clearInterval(ping);
        clearTimeout(limit);
        stop();
        settle(gone);
        try {
          controller.close();
        } catch {
          // Already closed by the other side.
        }
      };
      request.signal.addEventListener("abort", () => end(true));
      // Safari holds back the first kilobyte of a stream, so fill it.
      send(`: ${" ".repeat(1100)}\n\n`);
      const unfollow = follow(code, arrived.room, tell);
      if (open) stop = unfollow;
      else unfollow();
    },
    cancel() {
      end(true);
    },
  });

  after(async () => {
    if (await left) await depart(code, pass, conn);
  });

  return new Response(body, {
    headers: { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-store, no-transform", "X-Accel-Buffering": "no" },
  });
}
