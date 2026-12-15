"use client";

import { AnimatePresence, motion } from "motion/react";
import { Crown, Medal, Play, Trophy } from "lucide-react";
import { useState } from "react";
import { Avatar } from "@/components/game/PassScreen";
import { PageBanner } from "@/components/site/PageBanner";
import { GlassButton } from "@/components/ui/GlassButton";
import { Reveal } from "@/components/ui/Reveal";
import { defineCopy, useCopy, useLang } from "@/lib/i18n";
import { getGame, type GameId } from "@/lib/games/registry";
import { useGames } from "@/lib/games/useGames";
import { playSound } from "@/lib/sound";
import { computeLeaderboard, computeTotals, useHistory, type LeaderEntry } from "@/lib/stats";
import { COMMON, TIME } from "@/lib/strings";
import { timeAgo, useNow } from "@/lib/useNow";

const COPY = defineCopy({
  en: {
    wins: (n: number) => (n === 1 ? "1 win" : `${n} wins`),
    open: "Open seat",
    eyebrow: "Hall of lanterns",
    title: "Leaderboard",
    lead: "Winners of every finished game on this device.",
    filter: "Filter by game",
    dark: "The hall is still dark",
    emptyAll: "Finish a game and the winners appear here.",
    emptyGame: (title: string) => `No finished ${title} games yet.`,
    choose: "Choose a game",
    games: "Games",
    time: "Time played",
    minutes: (n: number) => `${n} min`,
    versus: "Red against Blue",
    rank: "Rank",
    rankN: (n: number) => `Rank ${n}`,
    player: "Player",
    winsCol: "Wins",
    rate: "Rate",
    favorite: "Favorite",
    note: "Ranked by wins, then win rate.",
  },
  id: {
    wins: (n: number) => `${n} menang`,
    open: "Kursi kosong",
    eyebrow: "Aula lentera",
    title: "Peringkat",
    lead: "Pemenang setiap game yang selesai di perangkat ini.",
    filter: "Saring game",
    dark: "Aula masih gelap",
    emptyAll: "Selesaikan satu game dan pemenangnya muncul di sini.",
    emptyGame: (title: string) => `Belum ada game ${title} yang selesai.`,
    choose: "Pilih game",
    games: "Game",
    time: "Waktu main",
    minutes: (n: number) => `${n} mnt`,
    versus: "Merah lawan Biru",
    rank: "Posisi",
    rankN: (n: number) => `Posisi ${n}`,
    player: "Pemain",
    winsCol: "Menang",
    rate: "Rasio",
    favorite: "Favorit",
    note: "Diurutkan dari jumlah menang, lalu rasio menang.",
  },
});

const PODIUM = [
  { place: 2, height: "h-28 sm:h-36", tone: "from-[#c9c3d8] to-[#6d6783]", label: "text-[#e5e0ef]" },
  { place: 1, height: "h-40 sm:h-48", tone: "from-gold to-[#8a6a35]", label: "text-gold" },
  { place: 3, height: "h-20 sm:h-28", tone: "from-[#d79b74] to-[#6b4030]", label: "text-[#f0b48e]" },
];

function Podium({ entries }: { entries: LeaderEntry[] }) {
  const t = useCopy(COPY);
  return (
    <div className="mx-auto grid max-w-2xl grid-cols-3 items-end gap-3 sm:gap-6">
      {PODIUM.map((p, i) => {
        const e = entries[p.place - 1];
        return (
          <div key={p.place} className="flex flex-col items-center">
            {e ? (
              <motion.div
                className="flex flex-col items-center text-center"
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 + i * 0.15, type: "spring", stiffness: 160, damping: 16 }}
              >
                {p.place === 1 && (
                  <motion.span animate={{ y: [0, -5, 0], rotate: [0, -6, 6, 0] }} transition={{ duration: 3, repeat: Infinity }}>
                    <Crown className="mb-1 h-7 w-7 fill-gold/30 text-gold" />
                  </motion.span>
                )}
                <Avatar name={e.name} size={p.place === 1 ? "xl" : "lg"} />
                <p className="mt-2 max-w-full truncate font-display text-base text-ivory sm:text-xl">{e.name}</p>
                <p className="text-xs text-haze">{t.wins(e.wins)}</p>
              </motion.div>
            ) : (
              <div className="flex h-24 w-full items-end justify-center pb-2 text-xs text-dusk">{t.open}</div>
            )}
            <motion.div
              className={`mt-3 w-full origin-bottom rounded-t-2xl bg-gradient-to-b ${p.tone} ${p.height} relative overflow-hidden`}
              initial={{ scaleY: 0 }}
              animate={{ scaleY: 1 }}
              transition={{ delay: 0.2 + i * 0.12, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            >
              <svg className="absolute inset-0 h-full w-full text-ink opacity-20" aria-hidden>
                <rect width="100%" height="100%" fill="url(#nk-asanoha)" />
              </svg>
              <span className="relative flex h-full items-start justify-center pt-3 font-display text-4xl font-semibold text-ink/70">{p.place}</span>
            </motion.div>
          </div>
        );
      })}
    </div>
  );
}

export function Leaderboard() {
  const t = useCopy(COPY);
  const c = useCopy(COMMON);
  const time = useCopy(TIME);
  const lang = useLang();
  const games = useGames();
  const history = useHistory();
  const now = useNow();
  const [game, setGame] = useState<GameId | "all">("all");
  const records = game === "all" ? history : history.filter((r) => r.game === game);
  const board = computeLeaderboard(records);
  const totals = computeTotals(records);
  const teamGames = totals.redWins + totals.blueWins;
  const redShare = teamGames ? (totals.redWins / teamGames) * 100 : 50;

  return (
    <>
      <PageBanner eyebrow={t.eyebrow} title={t.title} lead={t.lead} mood="night" />

      <div className="mx-auto max-w-5xl px-5 pb-28 sm:px-10">
        <div className="scroll-thin -mt-6 flex gap-2 overflow-x-auto pb-2" role="tablist" aria-label={t.filter}>
          {[{ id: "all" as const, title: c.allGames }, ...games].map((g) => (
            <button
              key={g.id}
              type="button"
              role="tab"
              aria-selected={game === g.id}
              onClick={() => {
                playSound("tap");
                setGame(g.id);
              }}
              className={`relative min-h-10 shrink-0 rounded-full px-4 py-2 font-condensed text-[0.8rem] font-semibold uppercase tracking-[0.14em] transition-colors duration-300 ${
                game === g.id ? "text-ivory" : "text-haze hover:text-ivory"
              }`}
            >
              {game === g.id && <motion.span layoutId="lb-pill" className="absolute inset-0 -z-10 rounded-full border border-blush/40 bg-gradient-to-b from-mystic/60 to-royal/70" />}
              {g.title}
            </button>
          ))}
        </div>

        {board.length === 0 ? (
          <Reveal className="mt-14 flex flex-col items-center rounded-[32px] border border-dashed border-lavender/20 px-6 py-16 text-center">
            <div className="relative">
              <div className="absolute -inset-8 rounded-full bg-gold/10 blur-2xl" />
              <svg viewBox="0 0 100 100" className="anim-float relative h-24 w-24" aria-hidden>
                <use href="#nk-lantern" />
              </svg>
            </div>
            <h2 className="mt-6 font-display text-3xl text-ivory">{t.dark}</h2>
            <p className="mt-2 max-w-md text-haze">{game === "all" ? t.emptyAll : t.emptyGame(getGame(game, lang).title)}</p>
            <GlassButton href="/play" gate variant="primary" size="lg" className="mt-8" icon={<Play className="h-4 w-4" />}>
              {t.choose}
            </GlassButton>
          </Reveal>
        ) : (
          <>
            <div className="mt-14">
              <Podium key={game} entries={board} />
            </div>

            <div className="mt-12 grid gap-4 sm:grid-cols-3">
              <div className="panel rounded-2xl p-5">
                <p className="font-condensed text-xs uppercase tracking-[0.22em] text-haze">{t.games}</p>
                <p className="mt-1 font-display text-3xl text-ivory">{totals.games}</p>
              </div>
              <div className="panel rounded-2xl p-5">
                <p className="font-condensed text-xs uppercase tracking-[0.22em] text-haze">{t.time}</p>
                <p className="mt-1 font-display text-3xl text-ivory">{t.minutes(totals.minutes)}</p>
              </div>
              <div className="panel rounded-2xl p-5">
                <p className="font-condensed text-xs uppercase tracking-[0.22em] text-haze">{t.versus}</p>
                <div className="mt-3 flex h-3 overflow-hidden rounded-full bg-ink/60">
                  <motion.div className="h-full bg-red-team" initial={{ width: "50%" }} animate={{ width: `${redShare}%` }} transition={{ duration: 1 }} />
                  <div className="h-full flex-1 bg-blue-team" />
                </div>
                <p className="mt-2 flex justify-between text-sm">
                  <span className="text-red-team">{totals.redWins}</span>
                  <span className="text-blue-team">{totals.blueWins}</span>
                </p>
              </div>
            </div>

            <div className="panel mt-8 overflow-hidden rounded-3xl">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-lavender/10 font-condensed text-[0.7rem] uppercase tracking-[0.2em] text-haze">
                    <th className="px-4 py-3 sm:px-6">{t.rank}</th>
                    <th className="px-2 py-3">{t.player}</th>
                    <th className="px-2 py-3 text-right">{t.winsCol}</th>
                    <th className="hidden px-2 py-3 text-right sm:table-cell">{t.games}</th>
                    <th className="px-2 py-3 pr-4 text-right sm:pr-2">{t.rate}</th>
                    <th className="hidden px-4 py-3 sm:table-cell sm:px-6">{t.favorite}</th>
                  </tr>
                </thead>
                <tbody>
                  <AnimatePresence initial={false}>
                    {board.map((e, i) => (
                      <motion.tr
                        key={`${game}-${e.name}`}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: Math.min(i, 12) * 0.04 }}
                        className="border-b border-lavender/5 last:border-0 hover:bg-royal/15"
                      >
                        <td className="px-4 py-3 sm:px-6">
                          {i < 3 ? (
                            <Medal className={`h-5 w-5 ${i === 0 ? "text-gold" : i === 1 ? "text-[#d5d0e2]" : "text-[#e0a27c]"}`} aria-label={t.rankN(i + 1)} />
                          ) : (
                            <span className="font-display text-haze">{i + 1}</span>
                          )}
                        </td>
                        <td className="px-2 py-3">
                          <span className="flex items-center gap-3">
                            <Avatar name={e.name} size="sm" />
                            <span className="min-w-0">
                              <span className="block truncate font-semibold text-ivory">{e.name}</span>
                              <span className="block text-xs text-dusk">{timeAgo(e.lastPlayed, now, time)}</span>
                            </span>
                          </span>
                        </td>
                        <td className="px-2 py-3 text-right font-display text-lg text-ivory">{e.wins}</td>
                        <td className="hidden px-2 py-3 text-right text-haze sm:table-cell">{e.games}</td>
                        <td className="px-2 py-3 pr-4 text-right text-haze sm:pr-2">{Math.round(e.rate * 100)}%</td>
                        <td className="hidden px-4 py-3 text-haze sm:table-cell sm:px-6">{e.favorite ? getGame(e.favorite, lang).title : ""}</td>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>
            <p className="mt-4 flex items-center gap-2 text-xs text-dusk">
              <Trophy className="h-3.5 w-3.5" /> {t.note}
            </p>
          </>
        )}
      </div>
    </>
  );
}
