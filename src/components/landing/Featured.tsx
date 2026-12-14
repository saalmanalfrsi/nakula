"use client";

import { motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { ArrowRight, Clock, Smartphone, Users } from "lucide-react";
import { GameArt } from "@/components/art/GameArt";
import { Fireflies, Stars } from "@/components/art/Atmosphere";
import { GlassButton } from "@/components/ui/GlassButton";
import { Reveal, StaggerText } from "@/components/ui/Reveal";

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
  return (
    <section id="featured" className="relative overflow-hidden bg-midnight py-28 md:py-40">
      <Stars count={50} seed={33} className="opacity-60" />
      <div aria-hidden className="absolute -right-40 top-10 h-[560px] w-[560px] rounded-full bg-mystic/20 blur-[120px]" />
      <div aria-hidden className="absolute -left-40 bottom-0 h-[420px] w-[420px] rounded-full bg-blush/10 blur-[120px]" />

      <div className="relative mx-auto grid max-w-7xl items-center gap-16 px-6 sm:px-10 md:grid-cols-[1.05fr_1fr] lg:gap-24">
        <div>
          <Reveal>
            <p className="eyebrow mb-5">Featured game</p>
          </Reveal>
          <StaggerText as="h2" text="Codebreakers" className="title-xl block" />
          <Reveal delay={0.1}>
            <p className="mt-6 font-display text-xl text-lavender sm:text-2xl">One word. Many meanings. A single wrong card.</p>
          </Reveal>
          <Reveal delay={0.2}>
            <p className="lead mt-6 max-w-xl">
              Two teams face a grid of twenty five words. Only the Spymasters know which belong to whom. They whisper one word
              clues, their teams argue, and cards flip one by one. Find your agents before your rivals do, and never touch the
              Assassin.
            </p>
          </Reveal>
          <Reveal delay={0.3}>
            <ul className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-y border-lavender/10 py-6">
              {[
                { icon: Users, label: "4 to 12", sub: "players" },
                { icon: Clock, label: "15 min", sub: "per game" },
                { icon: Smartphone, label: "1 phone", sub: "for everyone" },
              ].map(({ icon: Icon, label, sub }) => (
                <li key={label} className="flex flex-col gap-1">
                  <Icon className="mb-1 h-4 w-4 text-gold" aria-hidden />
                  <span className="font-display text-lg text-ivory">{label}</span>
                  <span className="text-xs uppercase tracking-[0.2em] text-dusk">{sub}</span>
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={0.4} className="mt-10 flex flex-wrap gap-3">
            <GlassButton href="/play/codebreakers" gate variant="primary" size="lg" iconRight={<ArrowRight className="h-5 w-5" />}>
              Play Codebreakers
            </GlassButton>
            <GlassButton href="#how" variant="ghost" size="lg">
              How it works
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
                <span className="font-condensed text-xs font-semibold uppercase tracking-[0.3em] text-gold">Game 01</span>
                <span className="h-1.5 w-1.5 rotate-45 bg-gold" />
              </div>
            </div>
          </TiltFrame>
        </Reveal>
      </div>
    </section>
  );
}
