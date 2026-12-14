"use client";

import { motion } from "motion/react";
import { Play } from "lucide-react";
import { GameArt } from "@/components/art/GameArt";
import { Ornament } from "@/components/art/Atmosphere";
import { TiltFrame } from "@/components/landing/Featured";
import { PageBanner } from "@/components/site/PageBanner";
import { GlassButton } from "@/components/ui/GlassButton";
import { Reveal } from "@/components/ui/Reveal";
import { GAMES } from "@/lib/games/registry";
import { GameFacts, RulesButton } from "./GameCard";

/** Every game as a large alternating spread with its key art. */
export function GamesLibrary() {
  return (
    <>
      <PageBanner
        eyebrow="The library"
        title="Four games for one phone"
        lead="Word battles, secret codes, hidden impostors and mind reading. Every game is built so the whole table can share a single screen."
        mood="night"
      />

      <div className="mx-auto max-w-6xl space-y-28 px-5 py-20 sm:space-y-36 sm:px-10 sm:py-28">
        {GAMES.map((g, i) => {
          const flip = i % 2 === 1;
          return (
            <section key={g.id} id={g.id} className="scroll-mt-28" aria-labelledby={`${g.id}-title`}>
              <div className={`grid items-center gap-10 md:grid-cols-2 md:gap-16 ${flip ? "md:[&>*:first-child]:order-2" : ""}`}>
                <Reveal className="relative">
                  <motion.span
                    aria-hidden
                    className="pointer-events-none absolute -top-16 font-display text-[9rem] font-semibold leading-none text-lavender/[0.07] sm:text-[12rem]"
                    style={{ [flip ? "right" : "left"]: "-1.5rem" }}
                  >
                    {g.index}
                  </motion.span>
                  <div className="absolute -inset-8 rounded-full blur-3xl" style={{ background: `radial-gradient(circle, ${g.accent}33, transparent 65%)` }} aria-hidden />
                  <TiltFrame>
                    <div className="relative aspect-[4/5] overflow-hidden rounded-[22px]">
                      <GameArt id={g.id} />
                    </div>
                  </TiltFrame>
                </Reveal>

                <div>
                  <Reveal>
                    <p className="eyebrow">
                      Game {g.index} · {g.category}
                    </p>
                  </Reveal>
                  <Reveal delay={0.05}>
                    <h2 id={`${g.id}-title`} className="title-lg mt-4">
                      {g.title}
                    </h2>
                  </Reveal>
                  <Reveal delay={0.1}>
                    <p className="mt-3 font-display text-xl italic text-blush">{g.tagline}</p>
                    <p className="lead mt-5">{g.description}</p>
                  </Reveal>
                  <Reveal delay={0.15}>
                    <GameFacts game={g} className="mt-6 text-sm" />
                    <Ornament className="mt-8 text-gold/60" />
                    <ol className="mt-6 space-y-3">
                      {g.rules.slice(0, 3).map((r, j) => (
                        <li key={j} className="flex gap-3 text-sm text-haze">
                          <span className="font-display text-gold">{j + 1}</span>
                          <span>{r}</span>
                        </li>
                      ))}
                    </ol>
                  </Reveal>
                  <Reveal delay={0.2} className="mt-8 flex flex-wrap gap-3">
                    <GlassButton href={g.href} gate variant="primary" size="lg" icon={<Play className="h-4 w-4" />}>
                      Play {g.title}
                    </GlassButton>
                    <RulesButton game={g} size="lg" variant="secondary" />
                  </Reveal>
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
