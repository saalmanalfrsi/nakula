"use client";

import { motion, useAnimationFrame, useMotionValue } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { PlateButton } from "@/components/ui/PlateButton";
import { STRIPS } from "@/components/valley/tiles";
import { WindPetals } from "@/components/valley/WindPetals";
import { defineCopy, useCopy } from "@/lib/i18n";
import type { GameId } from "@/lib/games/registry";
import { useGames } from "@/lib/games/useGames";
import { playSound } from "@/lib/sound";
import { computeLeaderboard, useHistory } from "@/lib/stats";
import { COMMON } from "@/lib/strings";
import { Carp, type Dye } from "./Carp";

const COPY = defineCopy({
  en: {
    title: "Winners",
    filter: "Show one game",
    wins: (n: number) => (n === 1 ? "1 win" : `${n} wins`),
    full: (name: string, wins: number, games: number) => `${name}, ${wins} of ${games} games won`,
    first: "Who goes first?",
    grow: "Every win makes your fish longer.",
    you: "You?",
  },
  id: {
    title: "Juara",
    filter: "Tampilkan satu game",
    wins: (n: number) => `${n} menang`,
    full: (name: string, wins: number, games: number) => `${name}, menang ${wins} dari ${games} game`,
    first: "Siapa duluan?",
    grow: "Tiap menang, ikanmu makin panjang.",
    you: "Kamu?",
  },
});

const DYES: Dye[] = [
  { body: "#23142f", scale: "#c9a268", belly: "#4a3358", ink: "#ffe2a6" },
  { body: "#c23a4c", scale: "#f2a08f", belly: "#e27a74", ink: "#fff4e6" },
  { body: "#245a9c", scale: "#86b9ee", belly: "#5a93d4", ink: "#f2f8ff" },
  { body: "#2f7362", scale: "#8fd0b4", belly: "#5fa58f", ink: "#f0fff6" },
  { body: "#d07a2c", scale: "#ffd08a", belly: "#eaa45a", ink: "#fff7e8" },
  { body: "#6a4a9e", scale: "#bfa1ea", belly: "#9474c8", ink: "#f8f2ff" },
];
const SHOWN = 12;

/** The arrow wheel that tops a carp mast. */
function Wheel() {
  return (
    <svg viewBox="-50 -50 100 100" className="mast-wheel" aria-hidden>
      {Array.from({ length: 8 }, (_, i) => (
        <g key={i} transform={`rotate(${i * 45})`}>
          <path d="M0 0V-34" stroke="#f6ead8" strokeWidth="2.4" />
          <path d="M0 -30L8 -38V-48L0 -41L-8 -48V-38Z" fill={i % 2 ? "#c23a4c" : "#f6ead8"} />
        </g>
      ))}
      <circle r="9" fill="#e7c58a" />
    </svg>
  );
}

/**
 * Winners as carp streamers on a mast at dawn. The longest fish has the most
 * wins; moving a finger or the mouse past them stirs the wind.
 */
export function Leaderboard() {
  const t = useCopy(COPY);
  const c = useCopy(COMMON);
  const games = useGames();
  const history = useHistory();
  const [game, setGame] = useState<GameId | "all">("all");
  const played = games.filter((g) => history.some((r) => r.game === g.id));
  const shown = played.some((g) => g.id === game) ? game : "all";
  const board = computeLeaderboard(shown === "all" ? history : history.filter((r) => r.game === shown)).filter((e) => e.wins > 0);
  const most = board[0]?.wins ?? 1;

  const yard = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = yard.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // A breeze that rises and falls, plus gusts from the pointer.
  const wind = useMotionValue(0.8);
  const gust = useRef(0);
  useAnimationFrame((now, delta) => {
    gust.current *= Math.exp(-delta / 900);
    const breeze = 0.72 + Math.sin(now / 2900) * 0.2 + Math.sin(now / 1270) * 0.08;
    wind.set(wind.get() + (breeze + gust.current - wind.get()) * Math.min(1, delta / 260));
  });

  const tall = width < 560 ? 84 : width < 900 ? 108 : 124;
  const fish = board.slice(0, SHOWN).map((e, i) => {
    const height = tall * Math.max(0.6, 1 - i * 0.07);
    const longest = width - 46;
    // Room for the name comes first, then the length grows with the wins.
    const least = Math.min(longest, Math.max(height * 2.5, width * 0.4));
    return { ...e, height, length: least + (longest - least) * (most > 1 ? (e.wins - 1) / (most - 1) : i === 0 ? 1 : 0.72) };
  });

  return (
    <div
      className="carp-sky"
      onPointerMove={(e) => {
        gust.current = Math.min(0.9, gust.current + Math.hypot(e.movementX, e.movementY) * 0.0035);
      }}
    >
      <WindPetals className="absolute inset-0 h-full w-full" density={0.5} />
      <div aria-hidden className="carp-hills">
        <span style={{ backgroundImage: STRIPS.far }} />
        <span style={{ backgroundImage: STRIPS.pines }} />
      </div>

      <div className="carp-yard">
        <div className="carp-head">
          <h1 className="font-display text-[clamp(3.4rem,15vw,8rem)] leading-[0.9] text-washi">{t.title}</h1>
          {played.length > 1 && (
            <div className="mt-5 flex flex-wrap gap-x-5 gap-y-0 lg:flex-col lg:items-start" role="group" aria-label={t.filter}>
              {[{ id: "all" as const, title: c.allGames }, ...played].map((g) => (
                <button
                  key={g.id}
                  type="button"
                  aria-pressed={shown === g.id}
                  onClick={() => {
                    playSound("tap");
                    setGame(g.id);
                  }}
                  className={`min-h-11 font-bold transition-colors ${shown === g.id ? "text-washi underline decoration-shu decoration-[3px] underline-offset-[6px]" : "text-washi/70 hover:text-washi"}`}
                >
                  {g.title}
                </button>
              ))}
            </div>
          )}
          {board.length === 0 && (
            <div className="mt-6 max-w-sm">
              <p className="font-display text-3xl leading-tight text-washi">{t.first}</p>
              <p className="mt-2 text-washi/85">{t.grow}</p>
              <PlateButton href="/play" gate variant="primary" size="lg" className="mt-6">
                {c.playNow}
              </PlateButton>
            </div>
          )}
        </div>

        <div ref={yard} className="mast-yard">
          <div aria-hidden className="mast">
            <Wheel />
          </div>
          {width > 0 && (
            <ol key={shown}>
              {board.length === 0 && (
                <li aria-hidden style={{ height: tall * 1.5 }}>
                  <Carp name={t.you} length={Math.min(width - 46, 520)} height={tall * 1.15} dye={DYES[1]} phase={0} wind={wind} />
                </li>
              )}
              {fish.map((e, i) => (
                <motion.li
                  key={e.name}
                  style={{ height: e.height * 1.22 + 10, originX: 0 }}
                  initial={{ scaleX: 0, opacity: 0 }}
                  animate={{ scaleX: 1, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 70, damping: 13, delay: 0.15 + i * 0.09 }}
                >
                  <span className="sr-only">{t.full(e.name, e.wins, e.games)}</span>
                  <Carp name={e.name} count={i === 0 && width > 480 ? t.wins(e.wins) : String(e.wins)} length={e.length} height={e.height} dye={DYES[i % DYES.length]} phase={i * 1.7} wind={wind} />
                </motion.li>
              ))}
            </ol>
          )}
          {board.length > SHOWN && (
            <p className="relative mt-6 pl-12 text-lg font-bold leading-relaxed text-sumi">
              {board
                .slice(SHOWN)
                .map((e) => `${e.name} ${e.wins}`)
                .join(", ")}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
