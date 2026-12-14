"use client";

import { motion } from "motion/react";
import { ArrowRight, EyeOff, Globe2, Hand, HardDrive, Languages, Lock, Package, Play, RotateCcw, Smartphone, Sparkles } from "lucide-react";
import Link from "next/link";
import { GameArt } from "@/components/art/GameArt";
import { Ornament } from "@/components/art/Atmosphere";
import { PageBanner } from "@/components/site/PageBanner";
import { GlassButton } from "@/components/ui/GlassButton";
import { Reveal } from "@/components/ui/Reveal";
import { GAMES } from "@/lib/games/registry";

const PRIVACY = [
  { icon: <Smartphone className="h-5 w-5" />, title: "Named handovers", body: "Before any secret, a pass screen says exactly who should hold the phone and asks everyone else to look away." },
  { icon: <Hand className="h-5 w-5" />, title: "Press and hold", body: "Secrets open only after a deliberate hold. A stray tap while the phone travels never reveals anything." },
  { icon: <Lock className="h-5 w-5" />, title: "Kept out of public screens", body: "Hidden roles, keys and words are never handed to the screens everyone can see, not even invisibly." },
  { icon: <EyeOff className="h-5 w-5" />, title: "Closes on its own", body: "If the phone locks or the tab is hidden while a secret is open, the secret screen closes itself." },
  { icon: <RotateCcw className="h-5 w-5" />, title: "Safe after a refresh", body: "Reload in the middle of a game and it resumes on a pass screen, never on a secret." },
  { icon: <HardDrive className="h-5 w-5" />, title: "Stays on this device", body: "No accounts and no game servers. Progress and scores live in this browser, with secrets scrambled in storage." },
];

const ROADMAP = [
  { icon: <Globe2 className="h-5 w-5" />, title: "Online rooms", body: "Play across several phones when you are not in the same room." },
  { icon: <Package className="h-5 w-5" />, title: "Custom word packs", body: "Write your own decks for Codebreakers and The Impostor." },
  { icon: <Languages className="h-5 w-5" />, title: "More languages", body: "Word lists and menus beyond English." },
  { icon: <Sparkles className="h-5 w-5" />, title: "New games", body: "More original party games for the shrine." },
];

export function About() {
  return (
    <>
      <PageBanner
        eyebrow="About NAKULA"
        title="A shrine for game night"
        lead="NAKULA is a home for party games that the whole table plays on a single phone. No downloads, no accounts, just friends and one screen passed hand to hand."
        mood="dawn"
      />

      <section className="mx-auto max-w-6xl px-5 py-20 sm:px-10 sm:py-28">
        <div className="grid gap-12 md:grid-cols-[1fr_1.1fr] md:gap-20">
          <Reveal>
            <p className="eyebrow">Our idea</p>
            <h2 className="title-lg mt-4">Party games should bring people closer, not behind separate screens.</h2>
          </Reveal>
          <Reveal delay={0.1} className="space-y-5 text-[1.05rem] leading-relaxed text-haze">
            <p>
              Most digital party games ask every player to join on their own device. That works online, but at a dinner table it splits everyone into
              their own little glowing world.
            </p>
            <p>
              NAKULA does the opposite. One phone sits in the middle. It deals the cards, keeps the secrets, counts the points and quietly hands each
              player their private moment before moving on.
            </p>
            <p>
              The look comes from moonlit shrines, paper lanterns and sakura in the wind, painted fresh for every screen so that game night feels a
              little bit like a festival.
            </p>
          </Reveal>
        </div>
      </section>

      <section id="privacy" className="relative scroll-mt-24 overflow-hidden border-y border-lavender/10 bg-[radial-gradient(90%_120%_at_100%_0%,#39235C,#100B20_70%)] py-20 sm:py-28">
        <div className="mx-auto max-w-6xl px-5 sm:px-10">
          <Reveal>
            <p className="eyebrow">Privacy on a shared phone</p>
            <h2 className="title-lg mt-4 max-w-2xl">How secrets stay secret</h2>
          </Reveal>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {PRIVACY.map((p, i) => (
              <Reveal key={p.title} delay={i * 0.06} className="panel rounded-3xl p-6">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-blush/30 bg-blush/10 text-blush">{p.icon}</span>
                <h3 className="mt-4 font-display text-xl text-ivory">{p.title}</h3>
                <p className="mt-2 text-sm text-haze">{p.body}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-20 sm:px-10 sm:py-28">
        <Reveal>
          <p className="eyebrow">The games</p>
          <h2 className="title-lg mt-4">Four originals, all playable today</h2>
        </Reveal>
        <div className="mt-12 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {GAMES.map((g, i) => (
            <Reveal key={g.id} delay={i * 0.07}>
              <Link href={`/games#${g.id}`} className="group block overflow-hidden rounded-3xl border border-lavender/15 bg-ink/40 transition-colors duration-300 hover:border-gold/40">
                <div className="aspect-[4/5] overflow-hidden">
                  <div className="h-full w-full transition-transform duration-700 group-hover:scale-105">
                    <GameArt id={g.id} />
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 p-4">
                  <span className="font-display text-lg text-ivory">{g.title}</span>
                  <ArrowRight className="h-4 w-4 text-gold transition-transform duration-300 group-hover:translate-x-1" />
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-20 sm:px-10 sm:pb-28">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr]">
          <Reveal>
            <p className="eyebrow">What comes next</p>
            <h2 className="title-lg mt-4">On the horizon</h2>
            <p className="lead mt-5">These ideas are planned and not available yet. NAKULA is updated often, so check back.</p>
          </Reveal>
          <div className="grid gap-4 sm:grid-cols-2">
            {ROADMAP.map((r, i) => (
              <Reveal key={r.title} delay={i * 0.06} className="relative rounded-3xl border border-dashed border-lavender/25 p-6">
                <span className="absolute right-5 top-5 rounded-full border border-gold/30 bg-gold/10 px-2.5 py-0.5 font-condensed text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-gold">
                  Planned
                </span>
                <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-lavender/20 bg-plum/60 text-lavender">{r.icon}</span>
                <h3 className="mt-4 font-display text-xl text-ivory">{r.title}</h3>
                <p className="mt-2 text-sm text-haze">{r.body}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-5 pb-28 text-center sm:px-10">
        <Reveal>
          <Ornament className="justify-center text-gold/60" />
          <p className="mx-auto mt-8 max-w-2xl font-display text-2xl leading-relaxed text-ivory sm:text-3xl">
            Every illustration, word list and sound in NAKULA was made for NAKULA. The music and effects are played live by your browser.
          </p>
          <p className="mt-5 text-sm text-haze">Built with Next.js, React, Tailwind CSS and Motion.</p>
          <motion.div className="mt-10 flex justify-center" whileHover={{ scale: 1.02 }}>
            <GlassButton href="/play" gate variant="primary" size="lg" icon={<Play className="h-4 w-4" />}>
              Start playing
            </GlassButton>
          </motion.div>
        </Reveal>
      </section>
    </>
  );
}
