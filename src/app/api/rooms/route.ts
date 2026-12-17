import { isGameId } from "@/lib/rooms/room";
import { openRoom, readBody, refusal, tooMany } from "@/lib/rooms/server";

/** Opens a room for one game. */
export async function POST(request: Request): Promise<Response> {
  if (tooMany(request)) return refusal("busy");
  const { game, name, lang } = await readBody(request);
  if (!isGameId(game) || typeof name !== "string") return refusal("name");
  const opened = await openRoom({ game, name, lang: lang === "id" ? "id" : "en" });
  return "error" in opened ? refusal(opened.error) : Response.json(opened, { status: 201 });
}
