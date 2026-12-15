"use client";

import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, Clock, Gauge, Users } from "lucide-react";
import { useCallback, useState } from "react";
import { GameArt } from "@/components/art/GameArt";
import { GlassButton } from "@/components/ui/GlassButton";
import { defineCopy, useCopy } from "@/lib/i18n";
import { useGames } from "@/lib/games/useGames";
import { playSound } from "@/lib/sound";
import { SectionHeading } from "./SectionHeading";

const COPY = defineCopy({
  en: {
    eyebrow: "Game modes",
    title: "Four rituals for one table",
    region: "Game modes",
    selected: (title: string) => `${title}, selected`,
    game: (n: string) => `Game ${n}`,
    previous: "Previous",
    next: "Next",
    previousGame: "Previous game",
    nextGame: "Next game",
    players: (range: string) => `${range} players`,
    play: (title: string) => `Play ${title}`,
  },
  id: {
    eyebrow: "Mode game",
    title: "Empat ritual untuk satu meja",
    region: "Mode game",
    selected: (title: string) => `${title}, terpilih`,
    game: (n: string) => `Game ${n}`,
    previous: "Sebelumnya",
    next: "Berikutnya",
    previousGame: "Game sebelumnya",
    nextGame: "Game berikutnya",
    players: (range: string) => `${range} pemain`,
    play: (title: string) => `Main ${title}`,
  },
});

function wrap(i: number, n: number) {
  return ((i % n) + n) % n;
}

export function ModesCarousel() {
  const t = useCopy(COPY);
  const games = useGames();
  const [index, setIndex] = useState(0);
  const n = games.length;
  const active = games[index];

  const go = useCallback(
    (delta: number) => {
      playSound("flip");
      setIndex((i) => wrap(i + delta, n));
    },
    [n],
  );

  return (
    <section id="modes" className="relative overflow-hidden bg-gradient-to-b from-midnight via-[#2a1846] to-midnight py-20 sm:py-28 md:py-36">
      <div aria-hidden className="absolute left-1/2 top-[52%] h-[640px] w-[min(1100px,120vw)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(118,84,184,.35),transparent)]" />

      <div className="relative mx-auto max-w-7xl px-5 sm:px-10">
        <SectionHeading eyebrow={t.eyebrow} title={t.title} align="center" />

        <div
          className="relative mt-10 h-[400px] select-none sm:mt-16 sm:h-[500px]"
          role="region"
          aria-roledescription="carousel"
          aria-label={t.region}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") go(-1);
            if (e.key === "ArrowRight") go(1);
          }}
        >
          <motion.div
            className="perspective absolute inset-0 flex items-center justify-center"
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.18}
            onDragEnd={(_, info) => {
              if (info.offset.x < -60) go(1);
              else if (info.offset.x > 60) go(-1);
            }}
          >
            {games.map((game, i) => {
              let offset = i - index;
              if (offset > n / 2) offset -= n;
              if (offset < -n / 2) offset += n;
              const abs = Math.abs(offset);
              const isActive = offset === 0;
              return (
                <motion.button
                  key={game.id}
                  type="button"
                  aria-label={isActive ? t.selected(game.title) : game.title}
                  aria-current={isActive}
                  onClick={() => (isActive ? null : go(offset))}
                  className="preserve-3d absolute aspect-[3/4] w-[62vw] max-w-[300px] cursor-pointer rounded-[20px] sm:w-[300px]"
                  animate={{
                    x: `${offset * 78}%`,
                    scale: isActive ? 1 : abs === 1 ? 0.78 : 0.6,
                    rotateY: offset * -22,
                    z: isActive ? 0 : -120 * abs,
                    opacity: abs > 1 ? 0 : isActive ? 1 : 0.55,
                    zIndex: 10 - abs,
                  }}
                  transition={{ type: "spring", stiffness: 200, damping: 26 }}
                >
                  <div
                    className={`relative h-full w-full overflow-hidden rounded-[20px] border p-2 transition-shadow duration-500 ${
                      isActive
                        ? "border-gold/50 bg-gradient-to-b from-royal to-plum shadow-[0_40px_80px_-24px_rgba(118,84,184,1)]"
                        : "border-lavender/20 bg-plum"
                    }`}
                  >
                    <div className="relative h-full w-full overflow-hidden rounded-[14px]">
                      <GameArt id={game.id} />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/95 via-ink/60 to-transparent p-5 pt-16 text-left">
                        <p className="font-condensed text-xs font-semibold uppercase tracking-[0.3em] text-gold">{t.game(game.index)}</p>
                        <p className="mt-1 font-display text-2xl font-semibold text-ivory">{game.title}</p>
                      </div>
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </motion.div>
        </div>

        <div className="mx-auto mt-6 flex max-w-3xl items-center justify-between gap-4">
          <button type="button" onClick={() => go(-1)} className="group flex items-center gap-3" aria-label={t.previousGame}>
            <span className="glass-btn glass-btn--red glass-btn--icon !h-10 !w-10 !rounded-xl">
              <ArrowLeft className="h-4 w-4" />
            </span>
            <span className="hidden font-condensed text-xs font-semibold uppercase tracking-[0.3em] text-haze transition-colors group-hover:text-ivory sm:block">
              {t.previous}
            </span>
          </button>
          <div className="flex items-center gap-2" aria-hidden>
            {games.map((g, i) => (
              <span key={g.id} className="relative h-[3px] w-10 overflow-hidden rounded-full bg-lavender/20 sm:w-14">
                {i === index && <motion.span layoutId="modes-progress" className="absolute inset-0 bg-blush" />}
              </span>
            ))}
          </div>
          <button type="button" onClick={() => go(1)} className="group flex items-center gap-3" aria-label={t.nextGame}>
            <span className="hidden font-condensed text-xs font-semibold uppercase tracking-[0.3em] text-haze transition-colors group-hover:text-ivory sm:block">
              {t.next}
            </span>
            <span className="glass-btn glass-btn--red glass-btn--icon !h-10 !w-10 !rounded-xl">
              <ArrowRight className="h-4 w-4" />
            </span>
          </button>
        </div>

        <div className="relative mx-auto mt-10 min-h-[200px] max-w-2xl text-center sm:mt-12" aria-live="polite">
          <AnimatePresence mode="wait">
            <motion.div
              key={active.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.45 }}
            >
              <p className="eyebrow">{active.category}</p>
              <p className="mt-3 text-balance font-display text-lg text-lavender">{active.tagline}</p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-haze">
                <span className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-gold" /> {t.players(active.players)}
                </span>
                <span className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-gold" /> {active.duration}
                </span>
                <span className="flex items-center gap-2">
                  <Gauge className="h-4 w-4 text-gold" /> {active.difficulty}
                </span>
              </div>
              <div className="mt-8">
                <GlassButton href={active.href} gate variant="primary" iconRight={<ArrowRight className="h-4 w-4" />}>
                  {t.play(active.title)}
                </GlassButton>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
