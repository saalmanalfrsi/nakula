"use client";

import { AnimatePresence, motion } from "motion/react";
import { useLayoutEffect, useRef } from "react";
import { BackArt, CardArt, FoxFire, SUIT } from "@/components/games/kitsune/cards";
import type { Card, Color } from "@/lib/games/kitsune/engine";
import { mulberry32 } from "@/lib/random";
import type { Scene } from "./scene";

/**
 * The things lying on the table, placed in real 3D under the same camera as
 * the drawing of the room: the cloth in the color in force with its fox fires,
 * the pile, the deck, and cards travelling between them and the players.
 */

/** A card in space: where its middle is and how it is turned. */
export interface Pose {
  x: number;
  y: number;
  z: number;
  /** 90 lies flat, 0 stands up facing you. */
  rx: number;
  /** 180 turns it over. */
  ry: number;
  rz: number;
}

export const poseCss = (p: Pose) => `translate3d(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px,${p.z.toFixed(1)}px) rotateX(${p.rx}deg) rotateY(${p.ry}deg) rotateZ(${p.rz}deg)`;

/** Card size on the table, in world units. */
export const cardW = (sc: Scene) => sc.R * 0.38;

/** Where things lie on the table. */
export function spotsOf(sc: Scene) {
  const { R, zc } = sc;
  return {
    pile: { x: 0, z: zc - R * 0.02 },
    deck: { x: -R * 0.6, z: zc + R * 0.26 },
  };
}

/** The pose of a card shown at this rectangle on screen, standing up and facing you. */
export function poseAt(sc: Scene, rect: { x: number; y: number; width: number }, back = false): Pose {
  const s = rect.width / cardW(sc);
  return { x: (rect.x - sc.w / 2) / s, y: sc.hz + (rect.y - sc.hz) / s, z: sc.P * (1 - 1 / s), rx: 0, ry: back ? 180 : 0, rz: 0 };
}

/** How a card settles on the pile: a little off true, the same way on every phone. */
function restOf(sc: Scene, card: Card, height: number): Pose {
  const rng = mulberry32(card.id * 7919 + 13);
  const { pile } = spotsOf(sc);
  return {
    x: pile.x + (rng() - 0.5) * sc.R * 0.1,
    y: sc.yT - height,
    z: pile.z + (rng() - 0.5) * sc.R * 0.08,
    rx: 90,
    ry: 0,
    rz: Math.round((rng() - 0.5) * 26),
  };
}

function Card3({
  sc,
  pose,
  card,
  className = "",
  style,
  ref,
}: {
  sc: Scene;
  pose: Pose;
  card?: Card;
  className?: string;
  style?: React.CSSProperties;
  ref?: React.Ref<HTMLDivElement>;
}) {
  const w = cardW(sc);
  return (
    <div ref={ref} className={`kit-3card ${className}`} style={{ width: w, height: w * 1.4, left: sc.w / 2 - w / 2, top: -w * 0.7, transform: poseCss(pose), ...style }}>
      {card && (
        <svg viewBox="0 0 100 140" className="kit-3face">
          <CardArt card={card} />
        </svg>
      )}
      <svg viewBox="0 0 100 140" className="kit-3face kit-3face--back">
        <BackArt />
      </svg>
    </div>
  );
}

/** A path through the air: up off the start, over, and down onto the end. */
function arc(from: Pose, to: Pose, rise: number): Keyframe[] {
  const mid: Pose = {
    x: (from.x + to.x) / 2,
    y: Math.min(from.y, to.y) - rise,
    z: (from.z + to.z) / 2,
    rx: (from.rx + to.rx) / 2,
    ry: (from.ry + to.ry) / 2,
    rz: (from.rz + to.rz) / 2,
  };
  return [{ transform: poseCss(from) }, { transform: poseCss(mid), offset: 0.45 }, { transform: poseCss(to) }];
}

/** A card on the pile. The newest ones are tossed in from whoever played them, `lag` seconds apart. */
function PileCard({ sc, card, height, from, under, lag }: { sc: Scene; card: Card; height: number; from: Pose | null; under: boolean; lag: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const rest = restOf(sc, card, height);
  const start = useRef(from);
  useLayoutEffect(() => {
    const el = ref.current;
    const f = start.current;
    if (!el || !f) return;
    el.animate(arc(f, rest, sc.R * 0.35), { duration: 560, delay: lag * 1000, easing: "cubic-bezier(.3,.7,.3,1)", fill: "backwards" });
    // Only the first placing flies.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <Card3 ref={ref} sc={sc} pose={rest} card={card} className={under ? "kit-3card--under" : ""} />;
}

export interface Flying {
  key: string;
  from: Pose;
  to: Pose;
  delay: number;
}

function Flight({ sc, f, onDone }: { sc: Scene; f: Flying; onDone: (key: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const frames = arc(f.from, f.to, sc.R * 0.3);
    frames[2] = { ...frames[2], opacity: 0 };
    frames[1] = { ...frames[1], opacity: 1 };
    const run = el.animate(frames, { duration: 620, delay: f.delay * 1000, easing: "cubic-bezier(.3,.7,.3,1)", fill: "both" });
    run.onfinish = () => onDone(f.key);
    return () => run.cancel();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <Card3 ref={ref} sc={sc} pose={f.from} />;
}

/** The cloth under the pile in the color in force, three fox fires walking round it the way the turns go. */
function Cloth({ sc, color, dir }: { sc: Scene; color: Color; dir: 1 | -1 }) {
  const { pile } = spotsOf(sc);
  const d = sc.R * 1.08;
  const flat = `translate3d(${pile.x}px,${sc.yT - 0.3}px,${pile.z}px) rotateX(90deg)`;
  const fire = sc.R * 0.1;
  return (
    <>
      <div className="kit-cloth" style={{ width: d, height: d, left: sc.w / 2 - d / 2, top: -d / 2, transform: flat }}>
        <AnimatePresence initial={false}>
          <motion.svg
            key={color}
            viewBox="0 0 120 120"
            className="kit-cloth-art"
            initial={{ clipPath: "circle(0% at 50% 50%)" }}
            animate={{ clipPath: "circle(50% at 50% 50%)" }}
            exit={{ opacity: 0, transition: { delay: 0.55, duration: 0.2 } }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          >
            <circle cx="60" cy="60" r="59" fill={SUIT[color].lac} />
            <circle cx="60" cy="60" r="59" fill={`url(#nk-pat-${color})`} />
            <circle cx="60" cy="60" r="59" fill="url(#nk-card-shade)" />
            <circle cx="60" cy="60" r="56" fill="none" stroke="url(#nk-gilt)" strokeWidth="1.8" />
            <circle cx="60" cy="60" r="52.5" fill="none" stroke="#f6dfae" strokeOpacity=".3" strokeWidth=".7" />
          </motion.svg>
        </AnimatePresence>
      </div>
      {/* Fires stand up on the cloth's edge and walk round it, always facing you. */}
      <div className="kit-orbit" data-dir={dir} style={{ left: sc.w / 2, top: 0, transform: flat }}>
        <div className="kit-orbit-spin">
          {[0, 120, 240].map((a) => (
            <div key={a} className="kit-orbit-arm" style={{ transform: `rotateZ(${a}deg) translateY(${-d * 0.5}px)` }}>
              <div className="kit-orbit-keep">
                <div
                  className="kit-orbit-fire"
                  style={{ width: fire, height: fire * 1.6, marginLeft: -fire / 2, marginTop: -fire * 1.6, transform: `rotateZ(${-a}deg) rotateX(-90deg)` }}
                >
                  <svg viewBox="-11 -20 22 32">
                    <circle cy="-2" r="16" fill={`url(#nk-halo-${color})`} />
                    <FoxFire color={color} />
                  </svg>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

export function Stage({
  sc,
  pile,
  color,
  dir,
  newest,
  flights,
  onFlown,
  deck,
}: {
  sc: Scene;
  pile: Card[];
  color: Color;
  dir: 1 | -1;
  /** Where a card just played came from, the first time it is shown; null for the rest. */
  newest: (card: Card) => Pose | null;
  flights: Flying[];
  onFlown: (key: string) => void;
  deck: React.ReactNode;
}) {
  const shown = pile.slice(-6);
  // A Fan lays several cards at once: they go down one after another, the Fan itself last.
  let flying = 0;
  return (
    <div className="kit-stage" aria-hidden={false}>
      <Cloth sc={sc} color={color} dir={dir} />
      {shown.map((c, i) => {
        const from = newest(c);
        const lag = from ? flying++ * 0.09 : 0;
        return <PileCard key={c.id} sc={sc} card={c} height={0.6 + i * 0.7} under={i < shown.length - 1} from={from} lag={lag} />;
      })}
      {deck}
      {flights.map((f) => (
        <Flight key={f.key} sc={sc} f={f} onDone={onFlown} />
      ))}
    </div>
  );
}

/** The deck, face down in a squared stack. It is the button for drawing. */
export function Deck({ sc, children, ...button }: { sc: Scene; children?: React.ReactNode } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const w = cardW(sc);
  const { deck } = spotsOf(sc);
  return (
    <button
      type="button"
      className="kit-deck"
      data-deck
      data-tour="deck"
      style={{ width: w, height: w * 1.4, left: sc.w / 2 - w / 2, top: -w * 0.7, transform: `translate3d(${deck.x}px,${sc.yT}px,${deck.z}px) rotateX(90deg) rotateZ(-4deg)` }}
      {...button}
    >
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <svg key={i} viewBox="0 0 100 140" className="kit-deck-card" style={{ transform: `translateZ(${(i * 1.6).toFixed(1)}px)` }}>
          <BackArt />
        </svg>
      ))}
      {children}
    </button>
  );
}

/** Where the deck's top card lies. */
export function deckPose(sc: Scene): Pose {
  const { deck } = spotsOf(sc);
  return { x: deck.x, y: sc.yT - 9, z: deck.z, rx: 90, ry: 180, rz: -4 };
}
