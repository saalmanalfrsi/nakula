"use client";

import { motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { ArrowRight, Clock, Smartphone, Users } from "lucide-react";
import { GameArt } from "@/components/art/GameArt";
import { Fireflies, Stars } from "@/components/art/Atmosphere";
import { GlassButton } from "@/components/ui/GlassButton";
import { Reveal, StaggerText } from "@/components/ui/Reveal";
import { defineCopy, useCopy } from "@/lib/i18n";

const COPY = defineCopy({
  en: {
    eyebrow: "Featured game",
    tagline: "One word. Many meanings. A single wrong card.",
    lead: "Two teams, twenty five words. Spymasters give one word clues, teams flip cards. Find your agents first and never touch the Assassin.",
    facts: [
      { label: "4 to 12", sub: "players" },
      { label: "15 min", sub: "per game" },
      { label: "1 phone", sub: "for everyone" },
    ],
    play: "Play Codebreakers",
    how: "How it works",
    game: "Game 01",
  },
  id: {
    eyebrow: "Game unggulan",
    tagline: "Satu kata. Banyak makna. Satu kartu salah.",
    lead: "Dua tim, dua puluh lima kata. Spymaster memberi petunjuk satu kata, tim membuka kartu. Temukan agenmu lebih dulu dan jangan sentuh Assassin.",
    facts: [
      { label: "4 sampai 12", sub: "pemain" },
      { label: "15 mnt", sub: "per game" },
      { label: "1 HP", sub: "untuk semua" },
    ],
    play: "Main Codebreakers",
    how: "Cara kerjanya",
    game: "Game 01",
  },
});

const FACT_ICONS = [Users, Clock, Smartphone];

function Corner({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 40 40" className={`absolute h-10 w-10 text-gold ${className}`} aria-hidden>
      <path d="M2 38V14L14 2H38" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M8 38V17L17 8H38" fill="none" stroke="currentColor" strokeOpacity="0.5" />
      <path d="M2 2L8 2L2 8Z" fill="currentColor" />
    </svg>
  );
}

/** Ornate frame that tilts toward the pointer. */
export function TiltFrame({ children }: { children: React.ReactNode }) {
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rx = useSpring(useTransform(my, [-0.5, 0.5], [9, -9]), { stiffness: 150, damping: 18 });
  const ry = useSpring(useTransform(mx, [-0.5, 0.5], [-11, 11]), { stiffness: 150, damping: 18 });
  const shine = useTransform(mx, [-0.5, 0.5], ["0%", "100%"]);
  return (
    <div className="perspective">
      <motion.div
        className="preserve-3d relative"
        style={{ rotateX: rx, rotateY: ry }}
        onPointerMove={(e) => {
          if (e.pointerType !== "mouse") return;
          const r = e.currentTarget.getBoundingClientRect();
          mx.set((e.clientX - r.left) / r.width - 0.5);
          my.set((e.clientY - r.top) / r.height - 0.5);
        }}
        onPointerLeave={() => {
          mx.set(0);
          my.set(0);
        }}
      >
        {children}
        <motion.div
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-[22px] mix-blend-soft-light"
          style={{
            background: "linear-gradient(115deg, transparent 30%, rgba(255,255,255,.45) 48%, transparent 62%)",
            backgroundSize: "250% 100%",
            backgroundPositionX: shine,
          }}
        />
      </motion.div>
    </div>
  );
}

export function Featured() {
  const t = useCopy(COPY);
  return (
    <section id="featured" className="relative overflow-hidden bg-midnight py-20 sm:py-28 md:py-40">
      <Stars count={50} seed={33} className="opacity-60" />
      <div aria-hidden className="absolute -right-40 top-10 h-[560px] w-[560px] rounded-full bg-mystic/20 blur-[120px]" />
      <div aria-hidden className="absolute -left-40 bottom-0 h-[420px] w-[420px] rounded-full bg-blush/10 blur-[120px]" />

      <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 sm:gap-16 sm:px-10 md:grid-cols-[1.05fr_1fr] lg:gap-24">
        <div>
          <Reveal>
            <p className="eyebrow mb-5">{t.eyebrow}</p>
          </Reveal>
          <StaggerText as="h2" text="Codebreakers" className="title-xl block" />
          <Reveal delay={0.1}>
            <p className="mt-6 text-balance font-display text-xl text-lavender sm:text-2xl">{t.tagline}</p>
          </Reveal>
          <Reveal delay={0.2}>
            <p className="lead mt-6 max-w-xl">{t.lead}</p>
          </Reveal>
          <Reveal delay={0.3}>
            <ul className="mt-10 grid max-w-lg grid-cols-3 gap-3 border-y border-lavender/10 py-6 sm:gap-4">
              {t.facts.map(({ label, sub }, i) => {
                const Icon = FACT_ICONS[i];
                return (
                  <li key={i} className="flex min-w-0 flex-col gap-1">
                    <Icon className="mb-1 h-4 w-4 text-gold" aria-hidden />
                    <span className="font-display text-base text-ivory sm:text-lg">{label}</span>
                    <span className="text-[0.68rem] uppercase tracking-[0.16em] text-dusk sm:text-xs sm:tracking-[0.2em]">{sub}</span>
                  </li>
                );
              })}
            </ul>
          </Reveal>
          <Reveal delay={0.4} className="mt-10 flex flex-wrap gap-3">
            <GlassButton href="/play/codebreakers" gate variant="primary" size="lg" iconRight={<ArrowRight className="h-5 w-5" />}>
              {t.play}
            </GlassButton>
            <GlassButton href="#how" variant="ghost" size="lg">
              {t.how}
            </GlassButton>
          </Reveal>
        </div>

        <Reveal delay={0.2} className="relative mx-auto w-full max-w-[420px]">
          <Fireflies count={14} seed={12} className="-inset-16" />
          <TiltFrame>
            <div className="relative rounded-[22px] border border-gold/40 bg-gradient-to-b from-royal to-plum p-3 shadow-[0_40px_90px_-30px_rgba(118,84,184,.9),0_0_0_1px_rgba(16,11,32,.6)]">
              <div className="relative aspect-[3/4] overflow-hidden rounded-[14px] border border-lavender/20">
                <GameArt id="codebreakers" />
              </div>
              <Corner className="-left-1 -top-1" />
              <Corner className="-right-1 -top-1 rotate-90" />
              <Corner className="-bottom-1 -right-1 rotate-180" />
              <Corner className="-bottom-1 -left-1 -rotate-90" />
              <div className="absolute -top-4 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full border border-gold/50 bg-midnight px-4 py-1.5">
                <span className="h-1.5 w-1.5 rotate-45 bg-gold" />
                <span className="font-condensed text-xs font-semibold uppercase tracking-[0.3em] text-gold">{t.game}</span>
                <span className="h-1.5 w-1.5 rotate-45 bg-gold" />
              </div>
            </div>
          </TiltFrame>
        </Reveal>
      </div>
    </section>
  );
}
