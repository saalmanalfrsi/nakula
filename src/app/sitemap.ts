import type { MetadataRoute } from "next";
import { GAMES } from "@/lib/games/registry";

const BASE = "https://nakula.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/play", "/games", "/leaderboard", "/about"];
  return [
    ...pages.map((p) => ({ url: `${BASE}${p}`, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.8 })),
    ...GAMES.map((g) => ({ url: `${BASE}${g.href}`, changeFrequency: "monthly" as const, priority: 0.6 })),
  ];
}
