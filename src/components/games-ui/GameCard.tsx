"use client";

import { motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { BookOpen, Clock, Gauge, GraduationCap, Play, Users } from "lucide-react";
import { useState } from "react";
import { GameArt } from "@/components/art/GameArt";
import { RulesList } from "@/components/game/GameShell";
import { GlassButton } from "@/components/ui/GlassButton";
import { Modal } from "@/components/ui/Modal";
import { defineCopy, useCopy } from "@/lib/i18n";
import { COMMON } from "@/lib/strings";
import { startTour } from "@/lib/tour";
import type { GameMeta } from "@/lib/games/registry";

const COPY = defineCopy({
  en: { playGame: (title: string) => `Play ${title}`, guided: "Guided tutorial" },
  id: { playGame: (title: string) => `Main ${title}`, guided: "Tutorial terpandu" },
});

export function GameFacts({ game, className = "" }: { game: GameMeta; className?: string }) {
  return (
    <ul className={`flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-haze ${className}`}>
      <li className="flex items-center gap-1.5">
        <Users className="h-3.5 w-3.5 text-gold" aria-hidden /> {game.players}
      </li>
      <li className="flex items-center gap-1.5">
        <Clock className="h-3.5 w-3.5 text-gold" aria-hidden /> {game.duration}
      </li>
      <li className="flex items-center gap-1.5">
        <Gauge className="h-3.5 w-3.5 text-gold" aria-hidden /> {game.difficulty}
      </li>
    </ul>
  );
}

/** Button that opens a game's rules in a modal. */
export function RulesButton({ game, size = "md", variant = "ghost" }: { game: GameMeta; size?: "sm" | "md" | "lg"; variant?: "ghost" | "secondary" }) {
  const t = useCopy(COPY);
  const c = useCopy(COMMON);
  const [open, setOpen] = useState(false);
  return (
    <>
      <GlassButton variant={variant} size={size} icon={<BookOpen className="h-4 w-4" />} onClick={() => setOpen(true)}>
        {c.rules}
      </GlassButton>
      <Modal open={open} onClose={() => setOpen(false)} title={game.title} eyebrow={c.rules}>
        <p className="mb-5 text-haze">{game.description}</p>
        <RulesList rules={game.rules} />
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <GlassButton href={game.href} gate variant="primary" className="flex-1" icon={<Play className="h-4 w-4" />} onClick={() => setOpen(false)}>
            {t.playGame(game.title)}
          </GlassButton>
          <GlassButton
            href={game.href}
            gate
            variant="secondary"
            className="flex-1"
            icon={<GraduationCap className="h-4 w-4" />}
            onClick={() => {
              startTour(game.id);
              setOpen(false);
            }}
          >
            {t.guided}
          </GlassButton>
        </div>
      </Modal>
    </>
  );
}

/** Collectible style game card with tilt on hover. */
export function GameCard({ game, index = 0 }: { game: GameMeta; index?: number }) {
  const c = useCopy(COMMON);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rx = useSpring(useTransform(my, [-0.5, 0.5], [7, -7]), { stiffness: 200, damping: 20 });
  const ry = useSpring(useTransform(mx, [-0.5, 0.5], [-9, 9]), { stiffness: 200, damping: 20 });
  const glow = useTransform(mx, (x) => `radial-gradient(circle at ${(x + 0.5) * 100}% 30%, rgba(255,255,255,.35), transparent 55%)`);

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ delay: index * 0.06, duration: 0.6 }}
      className="perspective group"
    >
      <motion.div
        className="preserve-3d relative flex h-full flex-col overflow-hidden rounded-[26px] border border-lavender/15 bg-gradient-to-b from-plum/80 to-ink/90 shadow-[0_30px_60px_-30px_rgba(0,0,0,.9)] transition-colors duration-500 group-hover:border-gold/40"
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
        <div className="relative aspect-[5/4] overflow-hidden">
          <div className="absolute inset-0 transition-transform duration-700 group-hover:scale-[1.06]">
            <GameArt id={game.id} />
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-ink via-transparent to-transparent" />
          <motion.div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-0 mix-blend-soft-light transition-opacity duration-500 group-hover:opacity-100"
            style={{ background: glow }}
          />
          <span className="absolute left-4 top-4 rounded-full border border-ivory/20 bg-ink/60 px-3 py-1 font-condensed text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-ivory backdrop-blur">
            {game.category}
          </span>
          <span className="absolute bottom-2 right-4 font-display text-3xl text-ivory/50">{game.index}</span>
        </div>
        <div className="flex flex-1 flex-col p-5">
          <h3 className="font-display text-2xl font-semibold text-ivory">{game.title}</h3>
          <p className="mt-1.5 text-sm text-haze">{game.tagline}</p>
          <GameFacts game={game} className="mt-4" />
          <div className="mt-auto flex flex-wrap gap-2 pt-5">
            <GlassButton href={game.href} gate variant="primary" size="md" icon={<Play className="h-4 w-4" />} className="flex-1">
              {c.play}
            </GlassButton>
            <RulesButton game={game} size="md" />
          </div>
        </div>
      </motion.div>
    </motion.article>
  );
}
