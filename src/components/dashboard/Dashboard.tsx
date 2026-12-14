"use client";

import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Clock, Crown, Flame, Hand, Home, Play, RotateCcw, Smartphone, Sparkles, Trophy } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { GameArt } from "@/components/art/GameArt";
import { Ornament } from "@/components/art/Atmosphere";
import { GameCard, GameFacts, RulesButton } from "@/components/games-ui/GameCard";
import { PageBanner } from "@/components/site/PageBanner";
import { GlassButton } from "@/components/ui/GlassButton";
import { Reveal } from "@/components/ui/Reveal";
import { CATEGORIES, GAMES, getGame, type GameId } from "@/lib/games/registry";
import { playSound } from "@/lib/sound";
import { computeLeaderboard, computeTotals, useHistory } from "@/lib/stats";
import { readJSON } from "@/lib/storage";
import { greetingFor, timeAgo, useNow } from "@/lib/useNow";
import { SettingsPanel } from "./SettingsPanel";

const SESSION_KEYS: Record<GameId, string> = {
  codebreakers: "cb:session",
  cipher: "cipher:session",
  impostor: "imp:session",
  resonance: "res:session",
};

interface Active {
  game: GameId;
  label: string;
}

/** Finds games that were left in progress on this device. Only public fields are read. */
function findActive(): Active[] {
  const list: Active[] = [];
  (Object.keys(SESSION_KEYS) as GameId[]).forEach((game) => {
    const s = readJSON<{ phase?: { kind?: string }; turn?: number; round?: number } | null>(SESSION_KEYS[game], null);
    if (!s || !s.phase || s.phase.kind === "over") return;
    const step = typeof s.turn === "number" ? `Turn ${s.turn}` : typeof s.round === "number" ? `Round ${s.round}` : "In progress";
    list.push({ game, label: step });
  });
  return list;
}

const subscribeNoop = () => () => {};

function useGreeting() {
  return useSyncExternalStore(
    subscribeNoop,
    () => greetingFor(new Date().getHours()),
    () => "Welcome back",
  );
}

function StatTile({ icon, label, value, delay = 0 }: { icon: React.ReactNode; label: string; value: React.ReactNode; delay?: number }) {
  return (
    <Reveal delay={delay} className="panel flex flex-col items-start gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:gap-4">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gold/30 bg-gold/10 text-gold sm:h-11 sm:w-11">{icon}</span>
      <div className="min-w-0 max-w-full">
        <p className="font-display text-lg leading-tight text-ivory [overflow-wrap:anywhere] sm:text-2xl">{value}</p>
        <p className="font-condensed text-[0.68rem] uppercase tracking-[0.22em] text-haze">{label}</p>
      </div>
    </Reveal>
  );
}

export function Dashboard() {
  const greeting = useGreeting();
  const history = useHistory();
  const now = useNow();
  const totals = computeTotals(history);
  const top = computeLeaderboard(history)[0];
  const [filter, setFilter] = useState<(typeof CATEGORIES)[number]["key"]>("all");
  const [active, setActive] = useState<Active[]>([]);
  const featured = getGame("codebreakers");
  const shown = GAMES.filter((g) => filter === "all" || g.categoryKey === filter);

  useEffect(() => {
    const t = setTimeout(() => setActive(findActive()), 0);
    const onFocus = () => setActive(findActive());
    window.addEventListener("focus", onFocus);
    return () => {
      clearTimeout(t);
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  return (
    <>
      <PageBanner eyebrow="Your table" title={`${greeting}.`} lead="Pick a game, gather everyone around one phone and let the shrine keep score." mood="dusk">
        <div className="mt-8 flex flex-wrap gap-3">
          <GlassButton href="/play/codebreakers" gate variant="primary" size="lg" icon={<Play className="h-4 w-4" />}>
            Quick play
          </GlassButton>
          <GlassButton href="#library" variant="secondary" size="lg">
            Browse games
          </GlassButton>
        </div>
      </PageBanner>

      <div className="relative z-10 mx-auto -mt-20 max-w-6xl px-5 sm:px-10">
        <AnimatePresence>
          {active.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mb-6 overflow-hidden rounded-3xl border border-gold/40 bg-gradient-to-r from-plum via-royal/70 to-plum shadow-[0_30px_60px_-30px_rgba(231,197,138,.5)]"
            >
              {active.map((a) => {
                const g = getGame(a.game);
                return (
                  <div key={a.game} className="flex flex-wrap items-center gap-4 border-b border-lavender/10 p-4 last:border-0 sm:p-5">
                    <div className="h-14 w-11 shrink-0 overflow-hidden rounded-lg border border-gold/40">
                      <GameArt id={g.id} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="eyebrow !text-gold">Game in progress</p>
                      <p className="font-display text-xl text-ivory">
                        {g.title} <span className="text-base text-haze">· {a.label}</span>
                      </p>
                    </div>
                    <GlassButton href={g.href} gate variant="primary" iconRight={<ArrowRight className="h-4 w-4" />}>
                      Continue
                    </GlassButton>
                  </div>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatTile icon={<Sparkles className="h-5 w-5" />} label="Games played" value={totals.games} />
          <StatTile icon={<Clock className="h-5 w-5" />} label="Minutes together" value={totals.minutes} delay={0.05} />
          <StatTile icon={<Flame className="h-5 w-5" />} label="Favorite game" value={totals.favorite ? getGame(totals.favorite).title : "None yet"} delay={0.1} />
          <StatTile icon={<Crown className="h-5 w-5" />} label="Top player" value={top ? top.name : "Unclaimed"} delay={0.15} />
        </div>
      </div>

      {/* Featured */}
      <section className="mx-auto mt-20 max-w-6xl px-5 sm:px-10" aria-labelledby="featured-title">
        <Reveal className="relative overflow-hidden rounded-[32px] border border-lavender/15 bg-gradient-to-br from-plum via-ink to-[#2a1140]">
          <div className="grid items-center gap-0 md:grid-cols-[1.1fr_1fr]">
            <div className="relative aspect-[4/3] md:aspect-auto md:h-full md:min-h-[420px]">
              <GameArt id={featured.id} />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-transparent to-transparent md:bg-gradient-to-r md:from-transparent md:via-transparent md:to-ink" />
            </div>
            <div className="relative p-6 sm:p-10">
              <p className="eyebrow">Featured · Game {featured.index}</p>
              <h2 id="featured-title" className="title-lg mt-3">
                {featured.title}
              </h2>
              <p className="lead mt-4">{featured.description}</p>
              <GameFacts game={featured} className="mt-5 text-sm" />
              <Ornament className="mt-6 text-gold/60" />
              <div className="mt-6 flex flex-wrap gap-3">
                <GlassButton href={featured.href} gate variant="primary" size="lg" icon={<Play className="h-4 w-4" />}>
                  Play now
                </GlassButton>
                <RulesButton game={featured} size="lg" variant="secondary" />
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* Library */}
      <section id="library" className="mx-auto mt-24 max-w-6xl scroll-mt-24 px-5 sm:px-10" aria-labelledby="library-title">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="eyebrow">Game library</p>
            <h2 id="library-title" className="title-lg mt-3">
              Four games, one phone
            </h2>
          </div>
          <div className="scroll-thin -mx-1 flex max-w-full gap-2 overflow-x-auto px-1 pb-1" role="tablist" aria-label="Filter by category">
            {CATEGORIES.map((c) => (
              <button
                key={c.key}
                type="button"
                role="tab"
                aria-selected={filter === c.key}
                onClick={() => {
                  playSound("tap");
                  setFilter(c.key);
                }}
                className={`relative shrink-0 rounded-full px-4 py-2 font-condensed text-[0.8rem] font-semibold uppercase tracking-[0.14em] transition-colors duration-300 ${
                  filter === c.key ? "text-ivory" : "text-haze hover:text-ivory"
                }`}
              >
                {filter === c.key && (
                  <motion.span layoutId="cat-pill" className="absolute inset-0 -z-10 rounded-full border border-blush/40 bg-gradient-to-b from-mystic/60 to-royal/70" />
                )}
                {c.label}
              </button>
            ))}
          </div>
        </div>
        <motion.div layout className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <AnimatePresence mode="popLayout">
            {shown.map((g, i) => (
              <GameCard key={g.id} game={g} index={i} />
            ))}
          </AnimatePresence>
        </motion.div>
      </section>

      {/* Recent and settings */}
      <section className="mx-auto mt-24 grid max-w-6xl gap-6 px-5 sm:px-10 lg:grid-cols-[1.2fr_1fr]">
        <Reveal className="panel rounded-3xl p-5 sm:p-7">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-display text-2xl">Recently played</h2>
            <Link href="/leaderboard" className="flex items-center gap-1 text-sm text-lavender hover:text-ivory" onClick={() => playSound("tap")}>
              Leaderboard <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {history.length === 0 ? (
            <div className="mt-8 flex flex-col items-center rounded-2xl border border-dashed border-lavender/20 px-6 py-12 text-center">
              <svg viewBox="0 0 100 100" className="anim-float h-16 w-16 text-gold" aria-hidden>
                <use href="#nk-lantern" />
              </svg>
              <p className="mt-4 font-display text-xl text-ivory">No games yet</p>
              <p className="mt-1 max-w-xs text-sm text-haze">Finish your first game and it will appear here with the winners.</p>
              <GlassButton href="/play/codebreakers" gate variant="primary" className="mt-6" icon={<Play className="h-4 w-4" />}>
                Start Codebreakers
              </GlassButton>
            </div>
          ) : (
            <ul className="mt-6 space-y-2">
              {history.slice(0, 6).map((r, i) => {
                const g = getGame(r.game);
                return (
                  <motion.li
                    key={r.id}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="flex items-center gap-4 rounded-2xl border border-lavender/10 bg-ink/40 p-3"
                  >
                    <div className="h-12 w-10 shrink-0 overflow-hidden rounded-lg border border-lavender/20">
                      <GameArt id={g.id} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2 text-sm">
                        <span className="font-semibold text-ivory">{g.title}</span>
                        <span className="text-dusk">{timeAgo(r.at, now)}</span>
                      </p>
                      <p className="truncate text-sm text-haze">{r.summary}</p>
                    </div>
                    <span
                      className={`hidden shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs sm:flex ${
                        r.winnerTeam === "red" ? "bg-red-team/15 text-red-team" : r.winnerTeam === "blue" ? "bg-blue-team/15 text-blue-team" : "bg-gold/10 text-gold"
                      }`}
                    >
                      <Trophy className="h-3.5 w-3.5" /> {r.winnerLabel}
                    </span>
                  </motion.li>
                );
              })}
            </ul>
          )}
          {history.length > 0 && (
            <div className="mt-6 grid grid-cols-3 gap-2 text-center">
              {[
                { label: "Red wins", value: totals.redWins, cls: "text-red-team" },
                { label: "Blue wins", value: totals.blueWins, cls: "text-blue-team" },
                { label: "Assassins", value: totals.assassinHits, cls: "text-ember" },
              ].map((s) => (
                <div key={s.label} className="rounded-xl bg-ink/40 px-2 py-3">
                  <p className={`font-display text-2xl ${s.cls}`}>{s.value}</p>
                  <p className="font-condensed text-[0.65rem] uppercase tracking-[0.2em] text-haze">{s.label}</p>
                </div>
              ))}
            </div>
          )}
        </Reveal>

        <Reveal delay={0.1} className="panel rounded-3xl p-5 sm:p-7">
          <h2 className="font-display text-2xl">Settings</h2>
          <p className="mt-1 text-sm text-haze">Saved on this device.</p>
          <div className="mt-6">
            <SettingsPanel />
          </div>
        </Reveal>
      </section>

      {/* One phone guide */}
      <section className="mx-auto mt-24 max-w-6xl px-5 sm:px-10" aria-labelledby="guide-title">
        <Reveal className="relative overflow-hidden rounded-[32px] border border-lavender/15 bg-[radial-gradient(120%_120%_at_0%_0%,#39235C,#100B20_70%)] p-6 sm:p-10">
          <p className="eyebrow">Before you begin</p>
          <h2 id="guide-title" className="title-lg mt-3 max-w-xl">
            One phone, many players
          </h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              { icon: <Smartphone className="h-6 w-6" />, title: "Pass the phone", body: "Each private moment starts with a screen that names who should hold the phone next." },
              { icon: <Hand className="h-6 w-6" />, title: "Press and hold", body: "Secrets open only after a firm hold, so a careless tap never spoils the game." },
              { icon: <RotateCcw className="h-6 w-6" />, title: "Hide, then hand over", body: "Close every secret before passing on. If the phone locks, the secret closes itself." },
            ].map((s, i) => (
              <Reveal key={s.title} delay={i * 0.1} className="relative rounded-2xl border border-lavender/10 bg-ink/40 p-5">
                <span className="absolute right-5 top-4 font-display text-4xl text-lavender/15">{i + 1}</span>
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-blush/30 bg-blush/10 text-blush">{s.icon}</span>
                <h3 className="mt-4 font-display text-xl text-ivory">{s.title}</h3>
                <p className="mt-2 text-sm text-haze">{s.body}</p>
              </Reveal>
            ))}
          </div>
        </Reveal>
      </section>

      <div className="mx-auto mb-24 mt-16 flex max-w-6xl justify-center px-5">
        <GlassButton href="/" gate variant="ghost" icon={<Home className="h-4 w-4" />}>
          Return home
        </GlassButton>
      </div>
    </>
  );
}
