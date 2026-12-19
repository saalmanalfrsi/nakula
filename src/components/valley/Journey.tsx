"use client";

import { motion, useMotionValue, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";
import { useEffect, useRef } from "react";
import { PlateButton } from "@/components/ui/PlateButton";
import type { GameId } from "@/lib/games/registry";
import { useGames } from "@/lib/games/useGames";
import { defineCopy, useCopy } from "@/lib/i18n";
import { useCalmMotion } from "@/lib/useCalmMotion";
import { CardMatch } from "./CardMatch";
import { EmaWall } from "./EmaWall";
import { Fox } from "./Fox";
import { MaskStage } from "./MaskStage";
import { MoonDial } from "./MoonDial";
import { PuzzleBox } from "./PuzzleBox";
import { STRIPS } from "./tiles";

const COPY = defineCopy({
  en: { region: "The five games", play: "Play" },
  id: { region: "Lima game", play: "Main" },
});

const PLACES: { id: GameId; layout: "left" | "right" | "center"; sky: string }[] = [
  { id: "codebreakers", layout: "left", sky: "linear-gradient(#100b20, #2d1a55 38%, #6f3d83 66%, #c9788f 84%)" },
  { id: "cipher", layout: "right", sky: "linear-gradient(#0a1024, #15265a 40%, #355a9c 68%, #86b0d6 86%)" },
  { id: "impostor", layout: "center", sky: "linear-gradient(#14060f, #43122c 40%, #90283c 68%, #e0764c 86%)" },
  { id: "resonance", layout: "center", sky: "linear-gradient(#150d2c, #4b2c66 40%, #a45a80 66%, #f0b184 86%)" },
  { id: "kitsune", layout: "right", sky: "linear-gradient(#120a24, #3a1d52 40%, #93405e 68%, #efa069 86%)" },
];
/** Where Resonance stands on the road: its dial turns the daylight. */
const DIAL = PLACES.findIndex((p) => p.id === "resonance");
const LAST = PLACES.length - 1;
/** Share of the scroll spent resting on each side of a place's midpoint. */
const HOLD = 0.06;
const TRAVEL = (1 - HOLD * 2 * PLACES.length) / LAST;

/** Road position (0 to the last place) for a scroll progress (0 to 1): it lingers at each place and eases between them. */
function roadAt(p: number): number {
  for (let i = 0; i < LAST; i++) {
    const start = HOLD * 2 * (i + 1) + TRAVEL * i;
    if (p <= start) return i;
    if (p < start + TRAVEL) {
      const t = (p - start) / TRAVEL;
      return i + t * t * (3 - 2 * t);
    }
  }
  return LAST;
}

/** Scroll progress at the middle of a place. */
const progressOf = (i: number) => HOLD + i * (HOLD * 2 + TRAVEL);

function Strip({ road, speed, image, className }: { road: MotionValue<number>; speed: number; image: string; className: string }) {
  const span = 1 + LAST * speed;
  const x = useTransform(road, (v) => `${(-v * speed * 100) / span}%`);
  return (
    <motion.div
      aria-hidden
      className={`pointer-events-none absolute left-0 bg-repeat-x will-change-transform ${className}`}
      style={{ x, width: `${span * 100}%`, backgroundImage: image, backgroundSize: "auto 100%" }}
    />
  );
}

function Sky({ road, index }: { road: MotionValue<number>; index: number }) {
  // Later skies lie on top, so each one only ever fades in over the last.
  const opacity = useTransform(road, (v) => (index === 0 ? 1 : Math.max(0, Math.min(1, v - index + 1))));
  return <motion.div aria-hidden className="absolute inset-0" style={{ opacity, backgroundImage: PLACES[index].sky }} />;
}

/** Turning the Resonance dial pulls the sky toward night or day. */
function Daylight({ road, day }: { road: MotionValue<number>; day: MotionValue<number> }) {
  const soft = useSpring(day, { stiffness: 60, damping: 18 });
  // Only near the dial: the light fades in on the way there and out again after.
  const near = (r: number) => Math.max(0, 1 - Math.abs(r - DIAL));
  const sun = useTransform([road, soft], ([r, d]: number[]) => near(r) * Math.max(0, d - 0.5) * 2);
  const night = useTransform([road, soft], ([r, d]: number[]) => near(r) * Math.max(0, 0.5 - d) * 2);
  return (
    <>
      <motion.div aria-hidden className="absolute inset-0 bg-[linear-gradient(#2c6ea6,#6db0cf_48%,#ffd999_84%)]" style={{ opacity: sun }} />
      <motion.div aria-hidden className="absolute inset-0 bg-[linear-gradient(#060614,#101a44_48%,#3b4f93_86%)]" style={{ opacity: night }} />
    </>
  );
}

function Place({ index, road, day, still }: { index: number; road: MotionValue<number>; day: MotionValue<number>; still: boolean }) {
  const t = useCopy(COPY);
  const { id, layout } = PLACES[index];
  const game = useGames().find((g) => g.id === id)!;
  // Names drift a little faster than the ground, which gives the scene depth.
  const x = useTransform(road, (v) => (still ? "0vw" : `${Math.max(-1, Math.min(1, index - v)) * 14}vw`));
  return (
    <article className={`place place--${layout}`} aria-labelledby={`place-${id}`}>
      <motion.header className="place-name" style={{ x }}>
        <h2 id={`place-${id}`}>{game.title}</h2>
        <p>{game.tagline}</p>
      </motion.header>
      <div className="place-toy">
        {id === "codebreakers" && <EmaWall />}
        {id === "cipher" && <PuzzleBox />}
        {id === "impostor" && <MaskStage />}
        {id === "resonance" && <MoonDial day={day} />}
        {id === "kitsune" && <CardMatch />}
      </div>
      <div className="place-go">
        <PlateButton href={game.href} gate variant="primary" size="lg" aria-label={`${t.play} ${game.title}`}>
          {t.play}
        </PlateButton>
      </div>
    </article>
  );
}

/**
 * One long painted road past the five games. Scrolling walks the fox along it;
 * every stop has a small toy that plays by that game's real rule.
 */
export function Journey() {
  const t = useCopy(COPY);
  const calm = useCalmMotion();
  const section = useRef<HTMLElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const width = useMotionValue(1200);
  const wide = useMotionValue(1);
  const day = useMotionValue(0.5);
  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end end"] });
  const road = useSpring(useTransform(scrollYProgress, roadAt), { stiffness: 110, damping: 26, mass: 0.7 });
  const x = useTransform(road, (v) => `${(-v * 100) / PLACES.length}%`);
  // On wide screens the fox trots ahead at the second stop, so it waits under the name and not on the toy.
  const lead = useTransform([road, wide], ([r, w]: number[]) => w * Math.max(0, 1 - Math.abs(r - 1)) * 0.56);
  const travel = useTransform([road, lead, width], ([r, l, w]: number[]) => (r + l) * w);
  const foxX = useTransform([lead, width], ([l, w]: number[]) => l * w);
  // The moon crosses the open sky between the names, never behind them.
  const moonX = useTransform(road, [0, 1, 2, 3, 4], ["31vw", "62vw", "86vw", "97vw", "99vw"]);
  const moonY = useTransform(road, [0, 1, 2, 3, 4], ["13svh", "12svh", "20svh", "62svh", "80svh"]);
  const moonOpacity = useTransform(road, [0, 2.2, 2.8], [1, 1, 0]);

  useEffect(() => {
    const fit = () => {
      width.set(view.current?.clientWidth ?? 1200);
      wide.set(window.matchMedia("(min-width: 768px) and (min-height: 561px) and (min-aspect-ratio: 1/1)").matches ? 1 : 0);
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [width, wide, calm]);

  // Keyboard focus walks the road to the place that holds the focused control.
  const onFocus = (e: React.FocusEvent) => {
    if (!section.current || !e.target.matches(":focus-visible")) return;
    const index = Array.from(section.current.querySelectorAll(".place")).findIndex((p) => p.contains(e.target));
    if (index < 0) return;
    const top = section.current.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + progressOf(index) * (section.current.offsetHeight - window.innerHeight) });
  };

  if (calm) {
    return (
      <section ref={section} aria-label={t.region}>
        {PLACES.map((p, i) => (
          <div key={p.id} className="relative overflow-clip" style={{ backgroundImage: p.sky }}>
            <div aria-hidden className="absolute inset-x-0 bottom-0 h-[26svh] bg-repeat-x" style={{ backgroundImage: STRIPS.road, backgroundSize: "auto 100%" }} />
            <Place index={i} road={road} day={day} still />
          </div>
        ))}
      </section>
    );
  }

  return (
    <section ref={section} aria-label={t.region} className="relative h-[700svh]" onFocus={onFocus}>
      <div ref={view} className="sticky top-0 h-[100svh] overflow-clip bg-midnight">
        {PLACES.map((p, i) => (
          <Sky key={p.id} road={road} index={i} />
        ))}
        <Daylight road={road} day={day} />
        <motion.div aria-hidden className="valley-moon-path absolute left-0 top-0" style={{ x: moonX, y: moonY, opacity: moonOpacity }}>
          <div className="valley-moon" />
        </motion.div>
        <Strip road={road} speed={0.14} image={STRIPS.far} className="bottom-[20svh] h-[36svh]" />
        <Strip road={road} speed={0.45} image={STRIPS.wood} className="bottom-[15svh] h-[40svh]" />
        <Strip road={road} speed={1} image={STRIPS.road} className="bottom-0 h-[26svh]" />
        <motion.div className="absolute inset-y-0 left-0 flex will-change-transform" style={{ x, width: `${PLACES.length * 100}%` }}>
          {PLACES.map((p, i) => (
            <Place key={p.id} index={i} road={road} day={day} still={false} />
          ))}
        </motion.div>
        <motion.div className="pointer-events-none absolute inset-0" style={{ x: foxX }}>
          <Fox travel={travel} className="valley-fox absolute" />
        </motion.div>
        <Strip road={road} speed={1.5} image={STRIPS.reeds} className="valley-reeds bottom-[-14svh] h-[22svh]" />
      </div>
    </section>
  );
}
