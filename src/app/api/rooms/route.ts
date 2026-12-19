import { isGameId } from "@/lib/rooms/room";
import { openRoom, quickRoom, readBody, refusal, tooMany } from "@/lib/rooms/server";

/** Opens a room for one game, or finds a quick match table. */
export async function POST(request: Request): Promise<Response> {
  if (tooMany(request)) return refusal("busy");
  const { game, name, lang, quick } = await readBody(request);
  if (!isGameId(game) || typeof name !== "string") return refusal("name");
  const input = { game, name, lang: lang === "id" ? ("id" as const) : ("en" as const) };
  // Only Kitsune seats strangers together.
  const opened = quick === true && game === "kitsune" ? await quickRoom(input) : await openRoom(input);
  return "error" in opened ? refusal(opened.error) : Response.json(opened, { status: 201 });
}
