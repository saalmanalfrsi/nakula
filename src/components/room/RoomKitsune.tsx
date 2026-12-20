"use client";

import { animate, AnimatePresence, motion } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CardBack, CardFace, FOUR, FoxFire, KIT_COPY, Sign, SUIT, useCardName } from "@/components/games/kitsune/cards";
import { maskId, PLAY_COPY, recordKitsune, useEventLine } from "@/components/games/kitsune/parts";
import { Incense } from "@/components/game/Incense";
import { ResultsHero } from "@/components/game/ResultsParts";
import { useLater } from "@/components/game/useLater";
import { useGate } from "@/components/transitions/Gate";
import { TourStage } from "@/components/tour/Tour";
import { PlateButton } from "@/components/ui/PlateButton";
import { canPlay, isWild, standings, tableTop, type Card, type Color, type KitEvent, type KitPlayer } from "@/lib/games/kitsune/engine";
import { getLang, useCopy } from "@/lib/i18n";
import { cryptoRng } from "@/lib/random";
import { forgetRoom, quickMatch, savedName } from "@/lib/rooms/client";
import type { PlayAction } from "@/lib/rooms/types";
import { haptic } from "@/lib/settings";
import { playSound } from "@/lib/sound";
import { ResultActions, usePlay, useRoomValue, useTurnCue } from "./room";
import { ChatBar } from "./RoomChat";

/** The server's clock as this phone knows it, ticking every `every` milliseconds. */
function useServerClock(every: number): number {
  const { view, skew } = useRoomValue();
  const [now, setNow] = useState(view.now);
  useEffect(() => {
    const tick = () => setNow(Date.now() + skew);
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, every);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [skew, every]);
  return Math.max(now, view.now);
}

/**
 * Tells the server when something at the table is due: a seat filling, a
 * player at the table making a move, a clock running out. The host's phone
 * speaks first; the others only step in when it does not.
 */
function useWake(wake: number | null) {
  const { skew, act, amHost } = useRoomValue();
  const told = useRef(0);
  useEffect(() => {
    if (wake == null) return;
    const slack = amHost ? 40 : 1300 + Math.round(cryptoRng()() * 900);
    const tick = () => {
      if (Date.now() + skew < wake + slack || Date.now() - told.current < 1500) return;
      told.current = Date.now();
      void act({ type: "nudge" });
    };
    const first = setTimeout(tick, Math.max(0, wake + slack - (Date.now() + skew)));
    const id = setInterval(tick, 500);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [wake, skew, act, amHost]);
}

/** Events newer than the last batch this component handled, each batch handed over once. */
function useFresh(log: KitEvent[], handle: (fresh: KitEvent[]) => void) {
  const seen = useRef(log.at(-1)?.n ?? 0);
  const handler = useRef(handle);
  useLayoutEffect(() => {
    handler.current = handle;
  });
  useEffect(() => {
    const fresh = log.filter((e) => e.n > seen.current);
    if (!fresh.length) return;
    seen.current = fresh[fresh.length - 1].n;
    handler.current(fresh);
  }, [log]);
}

export function RoomKitsune() {
  const { play } = usePlay("kitsune");
  useWake(play.wake);
  const kind = play.pub.phase.kind;
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={kind}
        className="flex flex-1 flex-col"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0, scale: kind === "seating" ? 1.04 : 1 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      >
        {kind === "seating" ? <Seating /> : kind === "over" ? <Results /> : <Table />}
      </motion.div>
    </AnimatePresence>
  );
}

const EMA = "M50 13L95 35V91Q95 96 90 96H10Q5 96 5 91V35Z";

/** A wooden prayer plaque hung by its cord, painted with the mask its player wears. */
function Ema({ mask, className = "" }: { mask: number; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={`kit-ema ${className}`} aria-hidden>
      <path d="M40 0L50 14L60 0" className="kit-ema-cord" fill="none" strokeWidth="4" strokeLinejoin="round" />
      <path d={EMA} fill="#c69058" />
      <path d="M50 13L95 35V43L50 21L5 43V35Z" fill="#7b4a25" />
      <path d="M13 54Q29 51 43 55M57 84Q73 80 88 84M11 77Q21 75 29 78M70 58Q80 56 88 58" stroke="#8a5a2d" strokeOpacity=".5" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      <use href={`#${maskId(mask)}`} x="24" y="40" width="52" height="52" />
      <path d={EMA} className="kit-ema-edge" fill="none" />
    </svg>
  );
}

/** One shrine gate on a 300 by 250 grid, scaled about the middle of its foot. */
function Gate({ x, foot, s, paint: [pillar, beam, top, shade] }: { x: number; foot: number; s: number; paint: string[] }) {
  const X = (u: number) => (x - 150 * s + u * s).toFixed(1);
  const Y = (v: number) => (foot - 250 * s + v * s).toFixed(1);
  return (
    <g>
      <path d={`M${X(44)} ${Y(50)}H${X(72)}L${X(76)} ${Y(250)}H${X(40)}Z`} fill={pillar} />
      <path d={`M${X(228)} ${Y(50)}H${X(256)}L${X(260)} ${Y(250)}H${X(224)}Z`} fill={pillar} />
      <path d={`M${X(62)} ${Y(50)}H${X(72)}L${X(76)} ${Y(250)}H${X(66)}ZM${X(246)} ${Y(50)}H${X(256)}L${X(260)} ${Y(250)}H${X(250)}Z`} fill={shade} />
      <path d={`M${X(20)} ${Y(88)}H${X(280)}V${Y(101)}H${X(20)}ZM${X(143)} ${Y(46)}H${X(157)}V${Y(88)}H${X(143)}ZM${X(4)} ${Y(34)}H${X(296)}V${Y(48)}H${X(4)}Z`} fill={beam} />
      <path d={`M${X(-16)} ${Y(16)}Q${X(150)} ${Y(-6)} ${X(316)} ${Y(16)}L${X(310)} ${Y(35)}Q${X(150)} ${Y(18)} ${X(-10)} ${Y(35)}Z`} fill={top} />
    </g>
  );
}

/** A color part of the way into the night haze. */
function haze(color: string, t: number): string {
  const FOG = [0x2a, 0x18, 0x40];
  const rgb = [1, 3, 5].map((i, k) => Math.round(parseInt(color.slice(i, i + 2), 16) * (1 - t) + FOG[k] * t));
  return `#${rgb.map((n) => n.toString(16).padStart(2, "0")).join("")}`;
}

const NEAR = ["#8e2433", "#a52b3a", "#1c0a14", "#6c1a29"];
const GATES = [0.13, 0.2, 0.3, 0.44, 0.64, 0.92].map((s, i, all) => ({ s, paint: NEAR.map((c) => haze(c, 0.82 - (i / (all.length - 1)) * 0.6)) }));

/** Vermilion gates down a shrine path, standing behind the table. Far ones fade into the night. */
function Shrine() {
  return (
    <svg className="kit-shrine" viewBox="0 0 400 240" preserveAspectRatio="xMidYMax meet" aria-hidden>
      {GATES.map((g) => (
        <Gate key={g.s} x={200} foot={236 + g.s * 10} s={g.s} paint={g.paint} />
      ))}
    </svg>
  );
}

/* ───────── Waiting for players ───────── */

function Seating() {
  const t = useCopy(PLAY_COPY);
  const { play, me } = usePlay("kitsune");
  const { pub, size } = play;
  const now = useServerClock(1000);
  const full = pub.players.length >= size;
  const seconds = Math.max(0, Math.floor((now - pub.startedAt) / 1000));
  const mine = Math.max(
    0,
    pub.players.findIndex((p) => p.id === me.id),
  );
  const seats = Array.from({ length: size }, (_, i) => pub.players[i] ?? null);
  const last = pub.log.at(-1);

  useEffect(() => {
    if (last?.kind === "sit" && last.by !== me.id) playSound("tap");
  }, [last, me.id]);

  return (
    <div className="kit-seating">
      <div className="kit-ring" style={{ "--n": size } as React.CSSProperties}>
        <div className="kit-board" aria-hidden>
          <svg viewBox="0 0 100 140" className="kit-board-deck">
            <BackDeck />
          </svg>
        </div>
        <ul>
          {seats.map((p, i) => {
            // Everyone sees themselves at the bottom of the table.
            const place = (i - mine + size) % size;
            return (
              <li
                key={p?.id ?? `seat${i}`}
                className="kit-cushion"
                data-empty={!p}
                style={
                  {
                    "--a": `${90 + (place * 360) / size}deg`,
                  } as React.CSSProperties
                }
              >
                <AnimatePresence>
                  {p && (
                    <motion.span
                      className="flex flex-col items-center"
                      initial={{ opacity: 0, y: -26, scale: 0.6 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{
                        type: "spring",
                        stiffness: 240,
                        damping: 18,
                      }}
                    >
                      <Ema mask={p.mask} className="kit-cushion-ema" />
                      <span className="kit-cushion-name">{p.id === me.id ? t.you : p.name}</span>
                    </motion.span>
                  )}
                </AnimatePresence>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="mt-8 text-center short:mt-4" role="status">
        <h2 className="font-display text-3xl text-washi sm:text-4xl">
          {full ? t.seated : t.looking}
          {!full && <span className="dots" aria-hidden />}
        </h2>
        <p className="mt-2 font-display text-xl tabular-nums text-haze">
          {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
        </p>
      </div>
    </div>
  );
}

/** The deck waiting in the middle of the board before the deal. */
function BackDeck() {
  return (
    <>
      <g transform="translate(-4 -4)" opacity=".6">
        <rect x="1" y="1" width="98" height="138" rx="10" fill="#1d0d34" stroke="#e7c58a" strokeOpacity=".5" strokeWidth="2" />
      </g>
      <rect x="1" y="1" width="98" height="138" rx="10" fill="url(#nk-card-back)" />
      <rect x="1" y="1" width="98" height="138" rx="10" fill="url(#nk-pat-back)" />
      <rect x="6" y="6" width="88" height="128" rx="6" fill="none" stroke="url(#nk-gilt)" strokeWidth="1.7" />
      <use href="#nk-kitsune" x="30" y="50" width="40" height="40" />
    </>
  );
}

/* ───────── The table ───────── */

/** The mat under the pile in the color in force, three fox fires circling it the way the turns go. */
function ColorMat({ color, dir }: { color: Color; dir: 1 | -1 }) {
  return (
    <div className="kit-mat" aria-hidden>
      <AnimatePresence initial={false}>
        <motion.svg
          key={color}
          viewBox="0 0 120 120"
          className="kit-mat-cloth"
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
      <svg viewBox="0 0 140 140" className="kit-fires" data-dir={dir}>
        {[0, 120, 240].map((a) => (
          <g key={a} transform={`rotate(${a} 70 70) translate(70 6) rotate(${dir === 1 ? -90 : 90}) scale(.78)`}>
            <FoxFire color={color} />
          </g>
        ))}
      </svg>
    </div>
  );
}

/** A card on the pile. The newest one flies in from whoever played it. */
function PileCard({ card, depth, from }: { card: Card; depth: number; from: string | null }) {
  const ref = useRef<HTMLDivElement>(null);
  const start = useRef({ depth, from });
  useLayoutEffect(() => {
    const el = ref.current;
    const { depth: d, from: by } = start.current;
    const seat = by && document.querySelector(`[data-seat="${by}"]`);
    if (!el || d !== 0 || !seat) return;
    const a = seat.getBoundingClientRect();
    const b = el.getBoundingClientRect();
    animate(
      el,
      {
        x: [a.left + a.width / 2 - (b.left + b.width / 2), 0],
        y: [a.top + a.height / 2 - (b.top + b.height / 2), 0],
        scale: [0.5, 1],
      },
      { type: "spring", stiffness: 230, damping: 24 },
    );
  }, []);
  return (
    <div ref={ref} className="kit-pile-card" data-under={depth > 0} style={{ "--d": depth } as React.CSSProperties}>
      <CardFace card={card} />
    </div>
  );
}

type Played = Extract<KitEvent, { kind: "play" }>;

/** The sign of a card that changes the game, flaring up over the pile for a moment. */
function Splash({ played }: { played: Played | undefined }) {
  const [first] = useState(played?.n ?? 0);
  const fresh = played && played.n > first && typeof played.card.face !== "number" ? played : null;
  return (
    <AnimatePresence>
      {fresh && (
        <motion.div
          key={fresh.n}
          className="kit-splash"
          style={{ "--halo": SUIT[fresh.color].deep } as React.CSSProperties}
          initial={{ opacity: 0, scale: 0.4 }}
          animate={{ opacity: [0, 1, 1, 0], scale: [0.4, 1.12, 1.2, 1.45] }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.15, times: [0, 0.22, 0.62, 1], ease: "easeOut" }}
        >
          {isWild(fresh.card) ? (
            <svg viewBox="-50 -50 100 100">
              <circle r="36" fill="none" stroke={SUIT[fresh.color].lac} strokeWidth="7" />
              <circle r="29" fill="#0b0615" stroke="#e7c58a" strokeWidth="1.5" />
              <use href="#nk-kitsune" x="-22" y="-22" width="44" height="44" />
            </svg>
          ) : (
            <svg viewBox="-30 -30 60 60">
              <Sign face={fresh.card.face} size={40} color="#fff6e6" />
            </svg>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

interface Flight {
  key: string;
  from: DOMRect;
  to: DOMRect;
  delay: number;
  /** Width of the card in flight, when it is not drawn from the deck. */
  size?: number;
}

const rectOf = (id: string) => document.querySelector(`[data-seat="${id}"]`)?.getBoundingClientRect();

/** Face down cards travelling: from the deck to whoever draws, and both ways when hands are traded. */
function Flights({ log, players }: { log: KitEvent[]; players: KitPlayer[] }) {
  const [flights, setFlights] = useState<Flight[]>([]);
  useFresh(log, (fresh) => {
    const deck = document.querySelector("[data-deck]")?.getBoundingClientRect();
    const add: Flight[] = [];
    const fly = (n: number, from: DOMRect | undefined, to: DOMRect | undefined, key: string, lag = 0, size?: number) => {
      if (!from || !to) return;
      for (let i = 0; i < Math.min(n, 6); i++) add.push({ key: `${key}:${i}`, from, to, delay: lag + i * 0.09, size });
    };
    for (const e of fresh) {
      if (e.kind === "draw" || e.kind === "take") fly(e.count, deck, rectOf(e.by), `${e.n}`);
      else if (e.kind === "caught") fly(2, deck, rectOf(e.target), `${e.n}`);
      else if (e.kind === "fireworks") players.filter((p) => p.id !== e.by).forEach((p, i) => fly(1, deck, rectOf(p.id), `${e.n}:${p.id}`, 0.5 + i * 0.07));
      else if (e.kind === "swap") {
        // Small cards passing each other between the two seats.
        fly(4, rectOf(e.by), rectOf(e.target), `${e.n}:a`, 0, 34);
        fly(4, rectOf(e.target), rectOf(e.by), `${e.n}:b`, 0.05, 34);
      }
    }
    // Not cleared on the next change: cards already on their way still land.
    if (add.length) setFlights((now) => [...now, ...add]);
  });
  if (!flights.length) return null;
  return createPortal(
    <div className="pointer-events-none fixed inset-0 z-40" aria-hidden>
      {flights.map((f) => {
        const w = f.size ?? Math.min(f.from.width * 0.62, 64, f.to.width * 0.9);
        return (
          <motion.span
            key={f.key}
            className="kit-flight"
            style={{ width: w }}
            initial={{
              x: f.from.left + f.from.width / 2 - w / 2,
              y: f.from.top + f.from.height / 2 - w * 0.7,
              opacity: 1,
            }}
            animate={{
              x: f.to.left + f.to.width / 2 - w / 2,
              y: f.to.top + f.to.height / 2 - w * 0.7,
              opacity: [1, 1, 0],
              scale: [1, 1, 0.7],
            }}
            transition={{
              duration: 0.55,
              delay: f.delay,
              ease: [0.22, 1, 0.36, 1],
            }}
            onAnimationComplete={() => setFlights((now) => now.filter((x) => x.key !== f.key))}
          >
            <CardBack />
          </motion.span>
        );
      })}
    </div>,
    document.body,
  );
}

interface Stamp {
  key: string;
  at: DOMRect;
  mark: "skip" | number;
  mine: boolean;
}

/** A vermilion seal pressed on whoever loses a turn or has to draw. */
function Stamps({ log, me }: { log: KitEvent[]; me: string }) {
  const [stamps, setStamps] = useState<Stamp[]>([]);
  const later = useLater();
  useFresh(log, (fresh) => {
    const marks = new Map<string, "skip" | number>();
    for (const e of fresh) {
      if (e.kind === "skipped" && !marks.has(e.by)) marks.set(e.by, "skip");
      else if (e.kind === "take") marks.set(e.by, e.count);
      else if (e.kind === "caught") marks.set(e.target, 2);
    }
    const add: Stamp[] = [];
    for (const [id, mark] of marks) {
      const at = rectOf(id);
      if (at) add.push({ key: `${fresh[fresh.length - 1].n}:${id}`, at, mark, mine: id === me });
    }
    if (!add.length) return;
    later(() => {
      playSound("stamp");
      if (add.some((s) => s.mine)) haptic([20, 30, 20]);
    }, 260);
    setStamps((now) => [...now, ...add]);
    later(() => setStamps((now) => now.filter((s) => !add.includes(s))), 1700);
  });
  if (!stamps.length) return null;
  return createPortal(
    <div className="pointer-events-none fixed inset-0 z-40" aria-hidden>
      <AnimatePresence>
        {stamps.map((s) => (
          <motion.span
            key={s.key}
            className="kit-stamp"
            style={{ left: s.at.left + s.at.width / 2, top: s.mine ? s.at.top + Math.min(s.at.height / 2, 60) : s.at.top + s.at.height * 0.42 }}
            initial={{ opacity: 0, scale: 2.4 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.92, transition: { duration: 0.3 } }}
            transition={{ type: "spring", stiffness: 520, damping: 26, delay: 0.2 }}
          >
            {s.mark === "skip" ? (
              <svg viewBox="-20 -20 40 40" className="kit-stamp-sign">
                <Sign face="skip" size={34} color="#fff3e2" />
              </svg>
            ) : (
              `+${s.mark}`
            )}
          </motion.span>
        ))}
      </AnimatePresence>
    </div>,
    document.body,
  );
}

interface Spark {
  key: string;
  x: number;
  y: number;
  dx: number;
  dy: number;
  color: string;
  delay: number;
  size: number;
}

const SPARK_COLORS = ["#ffe6a6", SUIT.red.light, SUIT.gold.light, SUIT.green.light, SUIT.blue.light, "#ff8a6e"];

/** Rockets going up over the table and bursting, when someone plays Fireworks. */
function Fireworks({ log }: { log: KitEvent[] }) {
  const [sparks, setSparks] = useState<Spark[]>([]);
  const [rockets, setRockets] = useState<{ key: string; x: number; y: number; rise: number; delay: number }[]>([]);
  const later = useLater();
  useFresh(log, (fresh) => {
    const lit = fresh.find((e) => e.kind === "fireworks");
    if (!lit) return;
    const rng = cryptoRng();
    const w = window.innerWidth;
    const h = window.innerHeight;
    const reach = Math.min(w, h) * 0.2;
    const add: Spark[] = [];
    const up: typeof rockets = [];
    for (let b = 0; b < 4; b++) {
      const x = w * (0.16 + 0.68 * ((b + rng()) / 4));
      const y = h * (0.12 + 0.3 * rng());
      const color = SPARK_COLORS[Math.floor(rng() * SPARK_COLORS.length)];
      const delay = b * 0.2;
      up.push({ key: `${lit.n}:${b}`, x, y, rise: h * 0.3, delay });
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2 + rng() * 0.25;
        const d = reach * (0.55 + rng() * 0.45);
        add.push({ key: `${lit.n}:${b}:${i}`, x, y, dx: Math.cos(a) * d, dy: Math.sin(a) * d, color: i % 4 === 0 ? "#fff6e6" : color, delay: delay + 0.36, size: 3 + rng() * 3.5 });
      }
    }
    playSound("fireworks");
    setRockets(up);
    setSparks(add);
    later(() => {
      setSparks((now) => now.filter((s) => !add.includes(s)));
      setRockets((now) => now.filter((r) => !up.includes(r)));
    }, 2600);
  });
  if (!sparks.length) return null;
  return createPortal(
    <div className="kit-sky" aria-hidden>
      {rockets.map((r) => (
        <span key={r.key} className="kit-rocket" style={{ "--x": `${r.x}px`, "--y": `${r.y}px`, "--rise": `${r.rise}px`, "--delay": `${r.delay}s` } as React.CSSProperties} />
      ))}
      {sparks.map((s) => (
        <span
          key={s.key}
          className="kit-spark"
          style={
            {
              "--x": `${s.x}px`,
              "--y": `${s.y}px`,
              "--dx": `${s.dx}px`,
              "--dy": `${s.dy}px`,
              "--c": s.color,
              "--s": `${s.size}px`,
              "--delay": `${s.delay}s`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>,
    document.body,
  );
}

/** A shrine bell on its braided rope. It swings whenever anyone rings it. */
function Bell({ rung }: { rung: number }) {
  return (
    <motion.svg
      key={rung}
      viewBox="0 0 60 96"
      className="kit-bell-art"
      aria-hidden
      style={{ originX: "50%", originY: "0%" }}
      initial={{ rotate: rung ? 16 : 0 }}
      animate={{ rotate: 0 }}
      transition={{ type: "spring", stiffness: 120, damping: 4 }}
    >
      <path d="M30 0V44" stroke="#f6ead8" strokeWidth="7" />
      <path d="M26.5 3L33.5 9M26.5 13L33.5 19M26.5 23L33.5 29M26.5 33L33.5 39" stroke="#c6383f" strokeWidth="3.4" />
      <rect x="21" y="40" width="18" height="8" rx="2" fill="#7c4c05" />
      <circle cx="30" cy="68" r="22" fill="url(#nk-gilt)" stroke="#7c4c05" strokeWidth="2.2" />
      <path d="M12 62Q30 55 48 62" stroke="#7c4c05" strokeWidth="2" fill="none" />
      <path d="M20 78H40" stroke="#4d2f03" strokeWidth="4.4" strokeLinecap="round" />
      <circle cx="30" cy="78" r="3.6" fill="#4d2f03" />
      <path d="M17 58Q21 51 29 49" stroke="#fff4cf" strokeWidth="2.6" strokeLinecap="round" fill="none" />
    </motion.svg>
  );
}

/** The incense for the turn in play. Ticks on its own so the table does not redraw four times a second. */
function TurnClock({ since, timer }: { since: number; timer: number }) {
  const now = useServerClock(250);
  const left = Math.max(0, Math.ceil((since + timer * 1000 - now) / 1000));
  return <Incense left={left} total={timer} className="kit-clock" />;
}

/** Picks the color a Fox names. */
function ColorPicker({ onPick, onClose }: { onPick: (color: Color) => void; onClose: () => void }) {
  const t = useCopy(PLAY_COPY);
  const k = useCopy(KIT_COPY);
  return (
    <motion.div className="kit-picker" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 24 }} role="dialog" aria-label={t.pick}>
      <p className="font-display text-xl text-washi">{t.pick}</p>
      <div className="mt-3 grid grid-cols-4 gap-2">
        {FOUR.map((c) => (
          <button
            key={c}
            type="button"
            className="kit-swatch"
            style={
              {
                "--lac": SUIT[c].lac,
                "--mark": SUIT[c].mark,
                "--pat": `url(#nk-pat-${c})`,
              } as React.CSSProperties
            }
            onClick={() => onPick(c)}
          >
            <svg viewBox="0 0 40 40" aria-hidden>
              <g transform="translate(20 24)">
                <FoxFire color={c} />
              </g>
            </svg>
            {k.colors[c]}
          </button>
        ))}
      </div>
      <button type="button" className="mt-3 w-full py-1 text-sm font-bold text-haze" onClick={onClose}>
        {t.cancel}
      </button>
    </motion.div>
  );
}

/** Picks whose hand a Switch takes. */
function TargetPicker({ players, counts, onPick, onClose }: { players: KitPlayer[]; counts: Record<string, number>; onPick: (id: string) => void; onClose: () => void }) {
  const t = useCopy(PLAY_COPY);
  return (
    <motion.div className="kit-picker" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 24 }} role="dialog" aria-label={t.swapWith}>
      <p className="font-display text-xl text-washi">{t.swapWith}</p>
      <div className="kit-targets">
        {players.map((p) => (
          <button key={p.id} type="button" className="kit-target" onClick={() => onPick(p.id)}>
            <Ema mask={p.mask} className="kit-target-ema" />
            <span className="kit-target-name">{p.name}</span>
            <span className="kit-target-count">{t.cards(counts[p.id] ?? 0)}</span>
          </button>
        ))}
      </div>
      <button type="button" className="mt-2 w-full py-1 text-sm font-bold text-haze" onClick={onClose}>
        {t.cancel}
      </button>
    </motion.div>
  );
}

type Picking = { card: number; kind: "color" | "target" };

function Table() {
  const t = useCopy(PLAY_COPY);
  const nameCard = useCardName();
  const eventLine = useEventLine();
  const { play, me, act, away, view } = usePlay("kitsune");
  const { pub, hand, drew } = play;
  const { players } = pub;
  const seat = players.findIndex((p) => p.id === me.id);
  const turnId = players[pub.turn]?.id;
  const mine = turnId === me.id && hand != null;
  const nameOf = (id: string) => players.find((p) => p.id === id)?.name ?? "";
  const others = seat >= 0 ? [...players.slice(seat + 1), ...players.slice(0, seat)] : players;
  const [busy, setBusy] = useState(false);
  const [picking, setPicking] = useState<Picking | null>(null);
  if (picking != null && (!mine || !hand?.some((c) => c.id === picking.card))) setPicking(null);
  const [entered, setEntered] = useState(false);
  useTurnCue(mine);

  useEffect(() => {
    const id = setTimeout(() => setEntered(true), 900);
    return () => clearTimeout(id);
  }, []);

  // Sounds for what the others do. My own taps already make theirs.
  const last = pub.log.at(-1);
  useEffect(() => {
    if (!last) return;
    if (last.kind === "caught") {
      playSound(last.target === me.id ? "wrong" : "select");
      if (last.target === me.id) haptic([30, 40, 30]);
    } else if (last.kind === "swap") {
      playSound("swap");
      if (last.target === me.id) haptic([20, 40, 20]);
    } else if (last.by !== me.id) {
      if (last.kind === "play") playSound("flip");
      else if (last.kind === "bell") playSound("lantern");
      else if (last.kind === "draw" || last.kind === "take") playSound("tap");
    }
  }, [last, me.id]);

  // A line about what just happened, gone after a moment.
  const said = [...pub.log].reverse().find((e) => e.kind !== "sit" && e.kind !== "stand" && eventLine(e, nameOf, me.id) != null);
  const [quiet, setQuiet] = useState(0);
  useEffect(() => {
    if (!said) return;
    const id = setTimeout(() => setQuiet(said.n), 3200);
    return () => clearTimeout(id);
  }, [said]);

  const send = async (action: PlayAction) => {
    if (busy) return;
    setBusy(true);
    setPicking(null);
    await act(action);
    setBusy(false);
  };
  const top = tableTop(pub);
  const fits = (c: Card) => mine && !!hand && canPlay(top, hand, c, drew);
  const choose = (card: Card) => {
    if (!fits(card) || busy) return;
    if (isWild(card)) {
      playSound("select");
      setPicking({ card: card.id, kind: "color" });
      return;
    }
    // A Switch with cards left after it asks who to trade with, unless there is only one choice.
    if (card.face === "switch" && hand!.length > 1 && others.length > 1) {
      playSound("select");
      setPicking({ card: card.id, kind: "target" });
      return;
    }
    playSound("flip");
    haptic(8);
    void send({ type: "card", card: card.id });
  };

  const open = pub.open;
  const canCatch = open != null && open !== me.id && seat >= 0;
  const canRing = !!hand && ((mine && hand.length === 2 && pub.rang !== me.id) || open === me.id);
  const rung = [...pub.log].reverse().find((e) => e.kind === "bell" || e.kind === "caught")?.n ?? 0;
  const lastPlay = [...pub.log].reverse().find((e): e is Played => e.kind === "play");

  return (
    <div className="kit-table" data-mine={mine} data-chat={!view.quick}>
      <ol className="kit-others" style={{ "--n": others.length } as React.CSSProperties}>
        {others.map((p) => {
          const count = pub.counts[p.id] ?? 0;
          return (
            <li key={p.id} className="kit-seat" data-seat={p.id} data-turn={p.id === turnId} data-away={away.has(p.id)} data-open={open === p.id} data-low={count <= 2}>
              <span className="kit-seat-hang">
                <Ema mask={p.mask} />
                <motion.span key={count} className="kit-seat-count" initial={{ scale: 1.4 }} animate={{ scale: 1 }}>
                  {count}
                </motion.span>
              </span>
              <span className="kit-seat-name">{p.name}</span>
            </li>
          );
        })}
      </ol>

      <div className="kit-tray">
        <Shrine />
        <button
          type="button"
          className="kit-deck"
          data-deck
          data-tour="deck"
          disabled={!mine || busy}
          onClick={() => {
            playSound("tap");
            void send(drew != null ? { type: "keep" } : { type: "draw" });
          }}
          aria-label={drew != null ? t.keep : pub.pending ? t.take(pub.pending) : t.draw}
        >
          <span className="kit-deck-stack">
            <CardBack />
            <CardBack />
            <CardBack />
          </span>
          {mine && <span className="kit-deck-label">{drew != null ? t.keep : pub.pending ? t.take(pub.pending) : t.draw}</span>}
        </button>
        <div className="kit-pile" data-tour="pile">
          <ColorMat color={pub.color} dir={pub.dir} />
          {pub.pile.map((c, i) => (
            <PileCard key={c.id} card={c} depth={pub.pile.length - 1 - i} from={lastPlay?.card.id === c.id ? lastPlay.by : null} />
          ))}
          <Splash played={lastPlay} />
        </div>
      </div>

      <div className="kit-side">
        <div className="kit-status">
          <div className="min-w-0 flex-1">
            <p className="kit-turn" role="status">
              {mine ? t.yourTurn : t.turnOf(nameOf(turnId ?? ""))}
            </p>
            <TurnClock key={pub.turnAt} since={pub.turnAt} timer={pub.settings.timer} />
          </div>
          <button
            type="button"
            className="kit-bell"
            data-tour="bell"
            data-live={canCatch || canRing}
            disabled={!(canCatch || canRing) || busy}
            onClick={() => {
              playSound("lantern");
              haptic(12);
              void send(canCatch ? { type: "catch" } : { type: "bell" });
            }}
          >
            <Bell rung={rung} />
            <span className="kit-bell-label">{canCatch ? t.catchThem(nameOf(open!)) : t.ring}</span>
          </button>
        </div>

        <p className="kit-news" aria-live="polite">
          <AnimatePresence mode="wait">
            {said && quiet !== said.n && (
              <motion.span key={said.n} className="inline-block" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
                {eventLine(said, nameOf, me.id)}
              </motion.span>
            )}
          </AnimatePresence>
        </p>
      </div>

      {hand ? (
        <div className="kit-hand" data-seat={me.id} data-tour="hand">
          <AnimatePresence>
            {picking?.kind === "color" && <ColorPicker key="color" onPick={(color) => void send({ type: "card", card: picking.card, color })} onClose={() => setPicking(null)} />}
            {picking?.kind === "target" && (
              <TargetPicker
                key="target"
                players={others}
                counts={pub.counts}
                onPick={(target) => {
                  playSound("flip");
                  void send({ type: "card", card: picking.card, target });
                }}
                onClose={() => setPicking(null)}
              />
            )}
          </AnimatePresence>
          <div className="kit-hand-scroll">
            <ul className="kit-hand-row" style={{ "--n": hand.length } as React.CSSProperties}>
              <AnimatePresence initial={!entered}>
                {hand.map((c, i) => {
                  const ok = fits(c);
                  return (
                    <motion.li
                      key={c.id}
                      layout
                      initial={{ opacity: 0, y: -70 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{
                        opacity: 0,
                        y: -90,
                        transition: { duration: 0.2 },
                      }}
                      transition={{
                        type: "spring",
                        stiffness: 300,
                        damping: 28,
                        delay: entered ? 0 : 0.25 + i * 0.07,
                      }}
                    >
                      <button
                        type="button"
                        className="kit-hand-card"
                        data-fit={ok}
                        data-dim={mine && !ok}
                        data-drawn={c.id === drew}
                        data-picked={picking?.card === c.id}
                        disabled={!ok || busy}
                        onClick={() => choose(c)}
                        aria-label={nameCard(c)}
                      >
                        <CardFace card={c} />
                      </button>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
          </div>
        </div>
      ) : (
        <p className="kit-watch">{t.watching}</p>
      )}

      <Flights log={pub.log} players={players} />
      <Stamps log={pub.log} me={me.id} />
      <Fireworks log={pub.log} />
      {hand && <TourStage game="kitsune" stage="table" />}
      {!view.quick && <ChatBar />}
    </div>
  );
}

/* ───────── The end ───────── */

function Results() {
  const t = useCopy(PLAY_COPY);
  const nameCard = useCardName();
  const { play, me, view, send } = usePlay("kitsune");
  const gate = useGate();
  const { pub, full } = play;
  const winner = pub.phase.kind === "over" ? pub.phase.winner : "";
  const won = winner === me.id;
  const champ = pub.players.find((p) => p.id === winner);
  const rows = standings({
    players: pub.players,
    hands: full ?? {},
    phase: pub.phase,
  });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    recordKitsune(play);
  }, [play]);
  useEffect(() => {
    playSound(won ? "victory" : "defeat");
  }, [won]);

  /** Straight on to a new table: find it first, then get up from this one. */
  const again = async () => {
    setBusy(true);
    const found = await quickMatch("kitsune", savedName() || me.name, getLang());
    void send({ op: "leave" });
    forgetRoom(view.code);
    setBusy(false);
    gate("error" in found ? "/play/kitsune" : `/r/${found.code}`);
  };

  return (
    <div className="relative mx-auto w-full max-w-3xl px-4 pb-[calc(env(safe-area-inset-bottom)+var(--foot)+2rem)] pt-10 sm:px-6">
      <ResultsHero
        tone={won ? "gold" : "dark"}
        emblem={champ ? maskId(champ.mask) : undefined}
        title={won ? t.youWin : t.winner(champ?.name ?? "")}
        titleClass={won ? "text-gold" : "text-washi"}
        subtitle={won ? t.won : t.wonBy(champ?.name ?? "")}
      />
      <ol className="kit-ranks">
        {rows.map((r, i) => {
          const p = pub.players.find((x) => x.id === r.id)!;
          const cards = full?.[r.id] ?? [];
          return (
            <motion.li
              key={r.id}
              className="kit-rank"
              data-me={r.id === me.id}
              data-first={i === 0}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 1 + i * 0.08 }}
            >
              <span className="w-6 shrink-0 font-display text-2xl text-gold">{i + 1}</span>
              <Ema mask={p.mask} className="kit-rank-ema" />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-bold text-ivory">{r.id === me.id ? t.you : p.name}</span>
                {cards.length > 0 && (
                  <span className="kit-rank-cards" aria-label={cards.map(nameCard).join(", ")}>
                    {cards.slice(0, 9).map((c) => (
                      <CardFace key={c.id} card={c} />
                    ))}
                  </span>
                )}
              </span>
              <span className="shrink-0 text-sm font-bold text-haze">{r.id === winner ? "" : t.points(r.points)}</span>
            </motion.li>
          );
        })}
      </ol>
      {view.quick ? (
        <div className="relative mt-10 flex flex-col items-stretch gap-3 sm:flex-row sm:justify-center">
          <PlateButton variant="primary" size="lg" sound="reveal" loading={busy} onClick={() => void again()}>
            {t.again}
          </PlateButton>
          <PlateButton
            variant="secondary"
            size="lg"
            disabled={busy}
            onClick={() => {
              void send({ op: "leave" });
              forgetRoom(view.code);
              gate("/play");
            }}
          >
            {t.leave}
          </PlateButton>
        </div>
      ) : (
        <ResultActions />
      )}
      {!view.quick && <ChatBar />}
    </div>
  );
}
