import { peekRoom, viewRoom } from "@/lib/rooms/room";
import { enterRoom, readBody, readPass, refusal, sendOp, tooMany } from "@/lib/rooms/server";
import { roomStore } from "@/lib/rooms/store";
import { cleanCode, type RoomOp } from "@/lib/rooms/types";

type Context = RouteContext<"/api/rooms/[code]">;

/** What the link shows to someone who has not joined yet. */
export async function GET(request: Request, { params }: Context): Promise<Response> {
  if (tooMany(request)) return refusal("busy");
  const room = await roomStore()?.get(cleanCode((await params).code));
  return room ? Response.json(peekRoom(room, Date.now())) : refusal("gone");
}

/** Joins the room, or does something in it. */
export async function POST(request: Request, { params }: Context): Promise<Response> {
  const code = cleanCode((await params).code);
  const body = await readBody(request);

  if (body.op === "join") {
    if (tooMany(request)) return refusal("busy");
    const entered = await enterRoom(code, typeof body.name === "string" ? body.name : "");
    return "error" in entered ? refusal(entered.error) : Response.json(entered);
  }

  // A page that is closing can only send a beacon, which carries no headers.
  const pass = readPass(request.headers.get("authorization") ?? body.pass);
  const result = await sendOp(code, pass, body as unknown as RoomOp);
  if ("error" in result) return refusal(result.error);
  return Response.json({ room: pass && viewRoom(result.room, pass.id, Date.now()) });
}
