"use client";

import { AnimatePresence, motion, type Transition } from "motion/react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { CardFace, FOUR, FoxFire, KIT_COPY, Sign, SUIT, useCardName } from "@/components/games/kitsune/cards";
import { maskId, PLAY_COPY, recordKitsune, useEventLine } from "@/components/games/kitsune/parts";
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
import { openingOf, RoomArt, TableArt } from "./kitsune/Backdrop";
import { EmptySeat, Guest } from "./kitsune/Guest";
import { FIG_H, FIG_W, layoutScene, toScreen, type Scene, type Spot } from "./kitsune/scene";
import { cardW, Deck, deckPose, poseAt, spotsOf, Stage, type Flying, type Pose } from "./kitsune/Stage";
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
  // The game is played and ends in the same room; a new game sits down afresh, so the deal plays again.
  return (
    <motion.div key={play.pub.id} className="flex flex-1 flex-col" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}>
      <TableRoom />
    </motion.div>
  );
}

/* ───────── The room and the table ───────── */

interface Box {
  w: number;
  /** From the top of the screen to the foot of the room. */
  h: number;
  /** How far the room reaches up behind the bar. */
  lift: number;
  /** Where the near edge of the table goes. */
  rim: number;
}

/** Distance from the top of the page, by layout alone, so a screen sliding in does not throw it off. */
function pageTop(el: HTMLElement): number {
  let y = 0;
  for (let e: HTMLElement | null = el; e; e = e.offsetParent as HTMLElement | null) y += e.offsetTop;
  return y;
}

/** Measures the room, which reaches from the top of the screen down to the foot of the hand. */
function useBox() {
  const room = useRef<HTMLDivElement>(null);
  const hand = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<Box | null>(null);
  useLayoutEffect(() => {
    const measure = () => {
      const r = room.current;
      const hd = hand.current;
      if (!r || !hd) return;
      const lift = Math.max(0, Math.round(pageTop(r) - window.scrollY));
      const handTop = pageTop(hd) - window.scrollY;
      const cardH = Math.max(60, hd.offsetHeight - 26);
      const next = { w: r.offsetWidth, h: r.offsetHeight + lift, lift, rim: Math.round(handTop + cardH * 0.7) };
      setBox((now) => (now && now.w === next.w && now.h === next.h && now.lift === next.lift && now.rim === next.rim ? now : next));
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (room.current) ro.observe(room.current);
    if (hand.current) ro.observe(hand.current);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);
  return { room, hand, box };
}

/** Where a player's hands are, holding their cards. */
const handsOf = (sc: Scene, s: Spot): Pose => ({ x: s.x, y: sc.yF - 140 * sc.u, z: s.z + sc.R * 0.05, rx: 0, ry: 180, rz: 0 });

/** A point on the table toward a player, this far out from the middle. */
function toward(sc: Scene, s: Spot, r: number, turn = 0) {
  const phi = s.phi + turn;
  return { x: sc.R * r * Math.sin(phi), z: sc.zc - sc.R * r * Math.cos(phi) };
}

/** How far a name tag drops, in pixels, when it would cover the one beside it. */
const TAG_DROP = 31;

/**
 * Where each name goes: on the table in front of its player. A name that
 * would run into one already placed drops a row lower.
 */
function tagsOf(sc: Scene | null, names: (string | undefined)[]) {
  if (!sc) return [];
  const placed: { x: number; y: number; w: number }[] = [];
  return sc.seats.map((s, i) => {
    const q = toward(sc, s, 1.02);
    const a = toScreen(sc, q.x, sc.yT, q.z);
    const x = Math.min(sc.w - 40, Math.max(40, a.x));
    // Roughly how wide the tag is: the name, capped as the style caps it, and the card count.
    const w = Math.min(96, 7.2 * (names[i]?.length ?? 0)) + 30;
    let row = 0;
    while (row < 2 && placed.some((p) => Math.abs(p.x - x) < (p.w + w) / 2 + 4 && Math.abs(p.y - (a.y + row * TAG_DROP)) < 28)) row++;
    placed.push({ x, y: a.y + row * TAG_DROP, w });
    return { at: { x, y: a.y }, row };
  });
}

/** Your own place at the near side of the table. */
const MY_SPOT = (sc: Scene) => ({ x: sc.R * 0.34, z: sc.zc + sc.R * 0.62 });

type Played = Extract<KitEvent, { kind: "play" }>;

/** The sign of a card that changes the game, flaring up over the pile for a moment. Some cards bring more with them. */
function Splash({ played, at, size, width }: { played: Played | undefined; at: { x: number; y: number }; size: number; width: number }) {
  const [first] = useState(played?.n ?? 0);
  const fresh = played && played.n > first && typeof played.card.face !== "number" ? played : null;
  return <AnimatePresence>{fresh && <SplashOf key={fresh.n} played={fresh} at={at} size={size} width={width} />}</AnimatePresence>;
}

const FLARE: Transition = { duration: 1.15, times: [0, 0.22, 0.62, 1], ease: "easeOut", delay: 0.35 };

function SplashOf({ played, at, size, width }: { played: Played; at: { x: number; y: number }; size: number; width: number }) {
  const { card, color } = played;
  const suit = SUIT[color];
  const box = { left: at.x - size / 2, top: at.y - size * 0.62, width: size, "--halo": suit.deep } as React.CSSProperties;
  const sign = (
    <motion.div
      className="kit-splash"
      style={box}
      initial={{ opacity: 0, scale: 0.4 }}
      animate={{ opacity: [0, 1, 1, 0], scale: [0.4, 1.12, 1.2, 1.45] }}
      exit={{ opacity: 0 }}
      transition={FLARE}
    >
      <svg viewBox="-30 -30 60 60">
        <Sign face={card.face} size={40} color="#fff6e6" />
      </svg>
    </motion.div>
  );
  if (isWild(card)) {
    // The Fox: its mask flares up and four fires leap away from it.
    return (
      <motion.div
        className="kit-splash"
        style={box}
        initial={{ opacity: 0, scale: 0.4 }}
        animate={{ opacity: [0, 1, 1, 0], scale: [0.4, 1.1, 1.15, 1.3] }}
        exit={{ opacity: 0 }}
        transition={FLARE}
      >
        <svg viewBox="-50 -50 100 100">
          {FOUR.map((c, i) => {
            const a = (i * Math.PI) / 2 - Math.PI / 4 - Math.PI / 2;
            return (
              <motion.g
                key={c}
                initial={{ x: Math.cos(a) * 24, y: Math.sin(a) * 24 }}
                animate={{ x: Math.cos(a) * 46, y: Math.sin(a) * 46 }}
                transition={{ duration: 0.7, delay: 0.4, ease: [0.22, 1, 0.36, 1] }}
              >
                <g transform={`rotate(${(a * 180) / Math.PI + 90})`}>
                  <FoxFire color={c} />
                </g>
              </motion.g>
            );
          })}
          <circle r="36" fill="none" stroke={suit.lac} strokeWidth="7" />
          <circle r="29" fill="#0b0615" stroke="#e7c58a" strokeWidth="1.5" />
          <use href="#nk-kitsune" x="-22" y="-22" width="44" height="44" />
        </svg>
      </motion.div>
    );
  }
  if (card.face === "wave") {
    // A wave runs across the table, left to right.
    const w = width * 0.75;
    return (
      <>
        <motion.svg
          className="kit-sweep"
          viewBox="0 0 200 50"
          preserveAspectRatio="none"
          style={{ left: 0, top: at.y - size * 0.55, width: w, height: size * 0.75 }}
          initial={{ x: -w, opacity: 0 }}
          animate={{ x: width, opacity: [0, 1, 1, 0] }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.4, delay: 0.3, ease: [0.45, 0, 0.55, 1] }}
        >
          <path d={SWEEP} fill={suit.lac} />
          <path d={SWEEP_TOP} fill="none" stroke="#fff3e2" strokeWidth="2.2" strokeLinecap="round" />
        </motion.svg>
        {sign}
      </>
    );
  }
  if (card.face === "fan") {
    // A fan opens over the pile, pleat by pleat.
    return (
      <motion.div
        className="kit-splash kit-bloom"
        style={box}
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 1, 1, 0] }}
        exit={{ opacity: 0 }}
        transition={{ ...FLARE, duration: 1.4 }}
      >
        <svg viewBox="-50 -48 100 60">
          {Array.from({ length: 9 }, (_, i) => (
            <g key={i} className="kit-bloom-pleat" style={{ "--a": `${-60 + i * 15}deg`, "--k": i } as React.CSSProperties}>
              <path d="M0 0L0 -12" stroke="#5a3418" strokeWidth="2" />
              <path d={PLEAT} fill={i % 2 ? "#ecd9b3" : "#fff6e6"} />
              <path d={PLEAT_EDGE} fill={suit.lac} />
            </g>
          ))}
          <circle r="3.4" fill="url(#nk-gilt)" />
        </svg>
      </motion.div>
    );
  }
  if (card.face === "again") {
    // Rings spread out from the pile while the loop turns once.
    return (
      <>
        <svg className="kit-splash kit-ripple" viewBox="-50 -50 100 100" style={{ ...box, top: at.y - size / 2 }}>
          {[0, 1, 2].map((i) => (
            <motion.circle
              key={i}
              fill="none"
              stroke="#fff3e2"
              strokeWidth="1.6"
              initial={{ r: 8, opacity: 0 }}
              animate={{ r: 48, opacity: [0, 0.9, 0] }}
              transition={{ duration: 1.1, delay: 0.35 + i * 0.22, ease: "easeOut" }}
            />
          ))}
        </svg>
        <motion.div
          className="kit-splash"
          style={box}
          initial={{ opacity: 0, scale: 0.4, rotate: -200 }}
          animate={{ opacity: [0, 1, 1, 0], scale: [0.4, 1.12, 1.2, 1.3], rotate: 0 }}
          exit={{ opacity: 0 }}
          transition={FLARE}
        >
          <svg viewBox="-30 -30 60 60">
            <Sign face="again" size={40} color="#fff6e6" />
          </svg>
        </motion.div>
      </>
    );
  }
  return sign;
}

/** The wave that runs across the table, and the foam along its crest. */
const SWEEP =
  "M0 46V36C16 33 26 22 40 16C52 11 63 15 62 23C61 28 55 29 54 25C52 30 56 36 66 38C84 41 98 29 112 21C125 14 137 18 135 26C134 31 128 31 128 27C125 32 130 38 140 39C160 41 174 30 186 24C192 21 197 21 200 22V42C186 47 172 40 158 44C142 49 126 41 110 45C94 49 80 42 64 46C48 50 34 43 20 47C12 49 5 48 0 46Z";
const SWEEP_TOP = "M0 36C16 33 26 22 40 16C52 11 63 15 62 23M66 38C84 41 98 29 112 21C125 14 137 18 135 26M140 39C160 41 174 30 186 24C192 21 197 21 200 22";
/** One pleat of the fan that opens over the pile, pointing up from its rivet. */
const PLEAT = (() => {
  const at = (r: number, deg: number) => {
    const a = ((deg - 90) * Math.PI) / 180;
    return `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
  };
  return `M${at(12, -7.8)}L${at(44, -7.8)}A44 44 0 0 1 ${at(44, 7.8)}L${at(12, 7.8)}Z`;
})();
const PLEAT_EDGE = (() => {
  const at = (r: number, deg: number) => {
    const a = ((deg - 90) * Math.PI) / 180;
    return `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
  };
  return `M${at(37, -7.8)}L${at(44, -7.8)}A44 44 0 0 1 ${at(44, 7.8)}L${at(37, 7.8)}A37 37 0 0 0 ${at(37, -7.8)}Z`;
})();

interface Stamp {
  key: string;
  x: number;
  y: number;
  mark: "skip" | number;
  mine: boolean;
}

/** A vermilion seal pressed on whoever loses a turn or has to draw. */
function Stamps({ log, me, where }: { log: KitEvent[]; me: string; where: (id: string) => { x: number; y: number } | null }) {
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
      const at = where(id);
      if (at) add.push({ key: `${fresh[fresh.length - 1].n}:${id}`, ...at, mark, mine: id === me });
    }
    if (!add.length) return;
    later(() => {
      playSound("stamp");
      if (add.some((s) => s.mine)) haptic([20, 30, 20]);
    }, 260);
    setStamps((now) => [...now, ...add]);
    later(() => setStamps((now) => now.filter((s) => !add.includes(s))), 1700);
  });
  return (
    <AnimatePresence>
      {stamps.map((s) => (
        <motion.span
          key={s.key}
          className="kit-stamp"
          style={{ left: s.x, top: s.y }}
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

/**
 * Rockets going up over the garden, seen through the open doors, when someone
 * plays Fireworks, and a longer show when the game is won.
 */
function Fireworks({ sc, log, show }: { sc: Scene; log: KitEvent[]; show: number }) {
  const [sparks, setSparks] = useState<Spark[]>([]);
  const [rockets, setRockets] = useState<{ key: string; x: number; y: number; rise: number; delay: number }[]>([]);
  const [flash, setFlash] = useState(0);
  const later = useLater();
  const open = openingOf(sc);
  const W = open.x1 - open.x0;
  const H = open.y1 - open.y0;
  const burst = (key: string, count: number, lag: number) => {
    const rng = cryptoRng();
    const reach = Math.min(W, H) * 0.24;
    const add: Spark[] = [];
    const up: typeof rockets = [];
    for (let b = 0; b < count; b++) {
      const x = W * (0.14 + 0.72 * ((b + rng()) / count));
      const y = H * (0.12 + 0.28 * rng());
      const color = SPARK_COLORS[Math.floor(rng() * SPARK_COLORS.length)];
      const delay = lag + b * 0.22 + rng() * 0.1;
      up.push({ key: `${key}:${b}`, x, y, rise: H * 0.5, delay });
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * Math.PI * 2 + rng() * 0.25;
        const d = reach * (0.55 + rng() * 0.45);
        add.push({ key: `${key}:${b}:${i}`, x, y, dx: Math.cos(a) * d, dy: Math.sin(a) * d, color: i % 4 === 0 ? "#fff6e6" : color, delay: delay + 0.36, size: 2.5 + rng() * 3 });
      }
    }
    setRockets((now) => [...now, ...up]);
    setSparks((now) => [...now, ...add]);
    later(() => setFlash((f) => f + 1), lag * 1000);
    later(
      () => {
        setSparks((now) => now.filter((s) => !add.includes(s)));
        setRockets((now) => now.filter((r) => !up.includes(r)));
      },
      2600 + lag * 1000,
    );
  };
  const fire = useRef(burst);
  useLayoutEffect(() => {
    fire.current = burst;
  });
  useFresh(log, (fresh) => {
    const lit = fresh.find((e) => e.kind === "fireworks");
    if (!lit) return;
    playSound("fireworks");
    burst(`${lit.n}`, 4, 0);
  });
  // The winner's show: three volleys over the garden.
  useEffect(() => {
    if (!show) return;
    for (let v = 0; v < 3; v++) fire.current(`end${show}:${v}`, 5, 0.4 + v * 1.5);
  }, [show]);
  return (
    <>
      {sparks.length > 0 && (
        <div className="kit-sky" style={{ left: open.x0, top: open.y0, width: W, height: H }} aria-hidden>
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
        </div>
      )}
      {flash > 0 && <span key={flash} className="kit-flash" aria-hidden />}
    </>
  );
}

/** A kagura bell: tiers of little gold bells on a handle, streamers in the five colors. It shakes when rung. */
const RINGS = [
  { y: 13, rx: 7, n: 4 },
  { y: 26, rx: 14, n: 6 },
  { y: 41, rx: 21, n: 8 },
];
/** Little bells round three rings of wire, drawn from the back of the cluster to the front. */
const BELLS = RINGS.flatMap((r, k) =>
  Array.from({ length: r.n }, (_, i) => {
    const a = (i / r.n) * Math.PI * 2 + k * 0.5;
    return { x: 30 + r.rx * Math.cos(a), y: r.y + r.rx * 0.32 * Math.sin(a), back: Math.sin(a) < -0.15 };
  }),
).sort((p, q) => p.y - q.y);

function Suzu({ rung }: { rung: number }) {
  return (
    <motion.svg
      key={rung}
      viewBox="0 0 60 120"
      className="kit-suzu-art"
      aria-hidden
      style={{ originX: "50%", originY: "96%" }}
      initial={{ rotate: rung ? 9 : 0 }}
      animate={{ rotate: 0 }}
      transition={{ type: "spring", stiffness: 260, damping: 5 }}
    >
      <path d="M20 110H40L43 118H17Z" fill="#3a2214" />
      <path d="M20 110H40V112H20Z" fill="#6d4226" />
      {["#c4202e", "#e6a72c", "#33925a", "#2c5db2", "#f6ead8"].map((c, i) => (
        <path key={c} d={`M${29 + i * 0.6} 54C${22 - i * 2} 68 ${27 - i * 2.4} 88 ${19 - i * 2.6} ${106 - i}`} stroke={c} strokeWidth="2.4" fill="none" strokeLinecap="round" />
      ))}
      <path d="M27.5 50H32.5V110H27.5Z" fill="#7a4a28" />
      <path d="M27.5 58H32.5M27.5 64H32.5M27.5 70H32.5M27.5 76H32.5" stroke="#c4202e" strokeWidth="2.2" />
      <path d="M30 3V50" stroke="#8a6326" strokeWidth="1.8" />
      {RINGS.map((r) => (
        <ellipse key={r.y} cx="30" cy={r.y} rx={r.rx} ry={r.rx * 0.32} fill="none" stroke="#8a6326" strokeWidth="1.1" />
      ))}
      {BELLS.map((b, i) => (
        <g key={i} opacity={b.back ? 0.75 : 1}>
          <circle cx={b.x} cy={b.y} r="4.7" fill="url(#nk-gilt)" stroke="#5a3a0a" strokeWidth=".7" />
          <path d={`M${b.x - 2.6} ${b.y + 1.5}H${b.x + 2.6}`} stroke="#4d2f03" strokeWidth="1.1" strokeLinecap="round" />
          <circle cx={b.x - 1.6} cy={b.y - 1.7} r="1.1" fill="#fff6d8" opacity=".85" />
        </g>
      ))}
      <circle cx="30" cy="3" r="2.6" fill="url(#nk-gilt)" />
    </motion.svg>
  );
}

/** The incense burning down in front of whoever is on turn. It moves to the next player each turn. */
function Censer({ sc, at, since, timer, mine }: { sc: Scene; at: { x: number; z: number }; since: number; timer: number; mine: boolean }) {
  const now = useServerClock(250);
  const total = timer * 1000;
  const left = Math.max(0, since + total - now);
  const secs = Math.ceil(left / 1000);
  const p = toScreen(sc, at.x, sc.yT, at.z);
  const width = sc.R * 0.15 * p.s;
  const tip = 102 - 88 * (left / total);
  return (
    <div className="kit-censer" data-low={secs <= 5} style={{ transform: `translate(${(p.x - width / 2).toFixed(1)}px, ${(p.y - width * 3).toFixed(1)}px)`, width }}>
      <svg viewBox="0 0 40 120" aria-hidden>
        <g key={since}>
          <path className="kit-censer-smoke" d={`M20 ${tip - 2}C14 ${tip - 14} 26 ${tip - 22} 19 ${tip - 34}C13 ${tip - 44} 24 ${tip - 52} 20 ${tip - 62}`} />
          <path d={`M19 ${tip}H21V102H19Z`} fill="#7a4526" />
          <circle cx="20" cy={tip} r="2.1" className="kit-censer-ember" />
        </g>
        <path d="M6 100H34Q34 114 20 116Q6 114 6 100Z" fill="url(#nk-gilt)" />
        <path d="M4 99H36V103H4Z" fill="#7a5a1c" />
        <path d="M13 116H27L29 120H11Z" fill="#4d2f03" />
      </svg>
      {mine && (
        <span className="kit-censer-time" role="timer">
          {secs}
        </span>
      )}
    </div>
  );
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

type Picking = { card: number; kind: "color" | "target" };

/** Seconds since the table opened, while it fills. */
function Waiting({ since, full }: { since: number; full: boolean }) {
  const t = useCopy(PLAY_COPY);
  const now = useServerClock(1000);
  const seconds = Math.max(0, Math.floor((now - since) / 1000));
  return (
    <>
      <p className="kit-turn" role="status">
        {full ? t.seated : t.looking}
        {!full && <span className="dots" aria-hidden />}
      </p>
      <p className="kit-news tabular-nums">
        {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
      </p>
    </>
  );
}

function TableRoom() {
  const t = useCopy(PLAY_COPY);
  const nameCard = useCardName();
  const eventLine = useEventLine();
  const { play, me, act, away, view } = usePlay("kitsune");
  const { pub, hand, drew, size } = play;
  const seating = pub.phase.kind === "seating";
  const { players } = pub;
  const seat = players.findIndex((p) => p.id === me.id);
  // Seats round the table: you at the near side, everyone else in turn order from your left.
  const count = seating ? Math.max(size, players.length) : players.length;
  const others: (KitPlayer | null)[] =
    seat >= 0 ? Array.from({ length: count - 1 }, (_, i) => players[(seat + 1 + i) % count] ?? null) : Array.from({ length: count }, (_, i) => players[i] ?? null);
  const winner = pub.phase.kind === "over" ? pub.phase.winner : null;
  const over = winner != null;
  // Once the game is won the lamp stays on the winner.
  const turnId = seating ? null : (winner ?? players[pub.turn]?.id);
  const mine = !over && turnId === me.id && hand != null;
  const nameOf = (id: string) => players.find((p) => p.id === id)?.name ?? "";
  const [busy, setBusy] = useState(false);
  const [picking, setPicking] = useState<Picking | null>(null);
  if (picking != null && (!mine || !hand?.some((c) => c.id === picking.card))) setPicking(null);
  const [entered, setEntered] = useState(false);
  useTurnCue(mine);
  const { room, hand: handBox, box } = useBox();
  const sc = useMemo(
    () => (box ? layoutScene({ w: box.w, h: box.h, top: box.lift + (box.w >= 600 && box.h <= 500 ? 14 : 62), rim: box.rim, guests: others.length }) : null),
    [box, others.length],
  );

  useEffect(() => {
    if (seating) return;
    const id = setTimeout(() => setEntered(true), 900);
    return () => clearTimeout(id);
  }, [seating]);

  // Sounds for what the others do. My own taps already make theirs.
  const last = pub.log.at(-1);
  useEffect(() => {
    if (!last) return;
    if (last.kind === "sit" && last.by !== me.id) playSound("tap");
    else if (last.kind === "caught") {
      playSound(last.target === me.id ? "wrong" : "select");
      if (last.target === me.id) haptic([30, 40, 30]);
    } else if (last.kind === "swap") {
      playSound("swap");
      if (last.target === me.id) haptic([20, 40, 20]);
    } else if (last.kind === "wave") {
      playSound("whoosh");
      haptic([15, 30, 15]);
    } else if (last.kind === "again") {
      playSound("select");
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
  const choosing = picking?.kind === "target";
  // A card just drawn may land far along a long hand: bring it into view.
  useEffect(() => {
    if (drew == null) return;
    const id = setTimeout(() => document.querySelector(`[data-hand-card="${drew}"]`)?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" }), 120);
    return () => clearTimeout(id);
  }, [drew]);
  useEffect(() => {
    if (!picking) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setPicking(null);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [picking]);
  const top = seating ? null : tableTop(pub);
  const fits = (c: Card) => mine && !!hand && !!top && canPlay(top, hand, c);
  const choose = (card: Card) => {
    if (!fits(card) || busy) return;
    if (isWild(card)) {
      playSound("select");
      setPicking({ card: card.id, kind: "color" });
      return;
    }
    // A Switch with cards left after it asks who to trade with, unless there is only one choice.
    const rivals = others.filter((p): p is KitPlayer => !!p);
    if (card.face === "switch" && hand!.length > 1 && rivals.length > 1) {
      playSound("select");
      setPicking({ card: card.id, kind: "target" });
      return;
    }
    playSound("flip");
    haptic(8);
    void send({ type: "card", card: card.id });
  };

  // Draw as many as you like, then play what fits or stop.
  const drawn = pub.draws ?? 0;
  const deckWord = pub.pending ? t.take(pub.pending) : drawn > 0 ? t.drawMore : t.draw;
  const canStop = mine && !pub.pending && (drawn > 0 || pub.deckCount === 0);

  const open = pub.open;
  const canCatch = !seating && !over && open != null && open !== me.id && seat >= 0;
  const canRing = !seating && !over && !!hand && ((mine && hand.length === 2 && pub.rang !== me.id) || open === me.id);
  const rung = [...pub.log].reverse().find((e) => e.kind === "bell" || e.kind === "caught")?.n ?? 0;
  const lastPlay = [...pub.log].reverse().find((e): e is Played => e.kind === "play");

  /* Where things are, on this screen. */
  const spotOf = useCallback(
    (id: string) => {
      const i = others.findIndex((p) => p?.id === id);
      return sc && i >= 0 ? sc.seats[i] : null;
    },
    [others, sc],
  );
  const myPose = useCallback(
    (cardId?: number): Pose | null => {
      if (!sc || !room.current) return null;
      const base = room.current.getBoundingClientRect();
      const lift = box?.lift ?? 0;
      const el = (cardId != null && document.querySelector(`[data-hand-card="${cardId}"]`)) || handBox.current;
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const width = cardId != null ? r.width : Math.min(r.width, 90);
      return poseAt(sc, { x: r.left - base.left + r.width / 2, y: r.top - base.top + lift + Math.min(r.height, width * 1.4) / 2, width }, cardId == null);
    },
    [sc, room, handBox, box],
  );
  const handsPose = useCallback(
    (id: string): Pose | null => {
      if (!sc) return null;
      if (id === me.id) return myPose();
      const s = spotOf(id);
      return s ? handsOf(sc, s) : null;
    },
    [sc, me.id, myPose, spotOf],
  );

  /* Cards in the air. */
  const [flights, setFlights] = useState<Flying[]>([]);
  const dealt = useRef(!seating);
  useEffect(() => {
    if (seating || dealt.current || !sc) return;
    dealt.current = true;
    const from = deckPose(sc);
    const add: Flying[] = [];
    players.forEach((p, i) => {
      const to = handsPose(p.id);
      if (!to) return;
      for (let k = 0; k < 3; k++) add.push({ key: `deal:${p.id}:${k}`, from, to, delay: k * 0.28 + i * 0.07 });
    });
    setFlights((now) => [...now, ...add]);
  }, [seating, sc, players, handsPose]);
  useFresh(pub.log, (fresh) => {
    if (!sc) return;
    const deck = deckPose(sc);
    const add: Flying[] = [];
    const fly = (n: number, from: Pose | null, to: Pose | null, key: string, lag = 0) => {
      if (!from || !to) return;
      for (let i = 0; i < Math.min(n, 6); i++) add.push({ key: `${key}:${i}`, from, to, delay: lag + i * 0.09 });
    };
    for (const e of fresh) {
      if (e.kind === "draw" || e.kind === "take") fly(e.count, deck, handsPose(e.by), `${e.n}`);
      else if (e.kind === "caught") fly(2, deck, handsPose(e.target), `${e.n}`);
      else if (e.kind === "fireworks") players.filter((p) => p.id !== e.by).forEach((p, i) => fly(1, deck, handsPose(p.id), `${e.n}:${p.id}`, 0.5 + i * 0.07));
      else if (e.kind === "swap") {
        fly(4, handsPose(e.by), handsPose(e.target), `${e.n}:a`);
        fly(4, handsPose(e.target), handsPose(e.by), `${e.n}:b`, 0.05);
      } else if (e.kind === "wave") {
        // Every hand slides on one seat the way play goes.
        const n = players.length;
        players.forEach((p, i) => fly(3, handsPose(p.id), handsPose(players[(((i + pub.dir) % n) + n) % n].id), `${e.n}:${p.id}`, 0.35 + i * 0.04));
      }
    }
    if (add.length) setFlights((now) => [...now, ...add]);
  });
  const flown = useCallback((key: string) => setFlights((now) => now.filter((f) => f.key !== key)), []);
  const newest = useCallback(
    (card: Card): Pose | null => {
      if (!lastPlay || (lastPlay.card.id !== card.id && !lastPlay.also?.some((c) => c.id === card.id))) return null;
      return lastPlay.by === me.id ? myPose(card.id) : handsPose(lastPlay.by);
    },
    [lastPlay, me.id, myPose, handsPose],
  );

  /** Where a stamp goes for this player, on screen. */
  const stampAt = useCallback(
    (id: string) => {
      if (!sc) return null;
      if (id === me.id) {
        const p = myPose();
        if (!p) return null;
        const q = toScreen(sc, p.x, p.y, p.z);
        return { x: q.x, y: q.y - 20 };
      }
      const s = spotOf(id);
      if (!s) return null;
      const q = toScreen(sc, s.x, sc.yF - 150 * sc.u, s.z);
      return { x: q.x, y: q.y };
    },
    [sc, me.id, myPose, spotOf],
  );

  const turnSpot =
    sc && turnId
      ? turnId === me.id
        ? MY_SPOT(sc)
        : (() => {
            const s = spotOf(turnId);
            return s ? toward(sc, s, 0.8, s.phi >= 0 ? -0.42 : 0.42) : null;
          })()
      : null;

  const deckSpot = sc ? spotsOf(sc).deck : null;
  const deckLabel = sc && deckSpot ? toScreen(sc, deckSpot.x, sc.yT, deckSpot.z + cardW(sc) * 0.72) : null;
  const pileAt = sc ? toScreen(sc, 0, sc.yT, spotsOf(sc).pile.z) : null;
  const bellAt = sc ? toScreen(sc, sc.R * 0.66, sc.yT, sc.zc + sc.R * 0.42) : null;
  const order = sc ? sc.seats.map((s, i) => ({ s, p: others[i], i })).sort((a, b) => a.s.z - b.s.z) : [];
  const tagNames = others.map((p) => p?.name).join("\n");
  const tags = useMemo(() => tagsOf(sc, tagNames.split("\n")), [sc, tagNames]);
  // The words at the top left of a wide screen stop short of the first person at the table.
  const clear = sc
    ? Math.min(
        ...sc.seats.map((s) => {
          const at = toScreen(sc, s.x, sc.yF, s.z);
          return at.x - FIG_W * sc.u * at.s * 0.31;
        }),
        sc.w,
      )
    : null;

  return (
    <div
      ref={room}
      className="kit-room"
      data-mine={mine}
      data-chat={!view.quick}
      style={clear != null ? ({ "--clear": `${Math.round(clear)}px` } as React.CSSProperties) : undefined}
    >
      {sc && box && (
        <div
          className="kit-view"
          data-choosing={choosing}
          data-over={over}
          style={{ top: -box.lift, height: sc.h, perspective: `${sc.P.toFixed(1)}px`, perspectiveOrigin: `${sc.w / 2}px ${sc.hz.toFixed(1)}px` }}
        >
          <RoomArt sc={sc} />
          <Fireworks sc={sc} log={pub.log} show={pub.phase.kind === "over" ? pub.phase.at : 0} />
          {/* While a Switch waits for its target the room goes dark round the people you can pick. */}
          <div className="kit-veil" aria-hidden />
          {order.map(({ s, p, i }) => {
            const at = toScreen(sc, s.x, sc.yF, s.z);
            const width = FIG_W * sc.u * at.s;
            return (
              <div
                key={p?.id ?? `seat${i}`}
                className="kit-guest"
                data-seat={p?.id}
                data-turn={!!p && p.id === turnId}
                data-away={!!p && away.has(p.id)}
                style={{ left: at.x - width / 2, top: at.y - (width * FIG_H) / FIG_W, width }}
              >
                {p ? (
                  <motion.div key={p.id} initial={{ opacity: 0, y: "-6%" }} animate={{ opacity: 1, y: "0%" }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}>
                    <Guest id={p.id} mask={p.mask} count={seating ? 0 : (pub.counts[p.id] ?? 0)} />
                  </motion.div>
                ) : (
                  <EmptySeat />
                )}
                {p && choosing && (
                  <button
                    type="button"
                    className="kit-guest-pick"
                    aria-label={`${p.name}, ${t.cards(pub.counts[p.id] ?? 0)}`}
                    onClick={() => {
                      if (!picking) return;
                      playSound("flip");
                      void send({ type: "card", card: picking.card, target: p.id });
                    }}
                  />
                )}
              </div>
            );
          })}
          <TableArt sc={sc} />
          <Stage
            sc={sc}
            pile={pub.pile}
            color={pub.color}
            dir={pub.dir}
            newest={newest}
            flights={flights}
            onFlown={flown}
            deck={
              <Deck
                sc={sc}
                disabled={!mine || busy}
                data-live={mine && !busy}
                onClick={() => {
                  playSound("tap");
                  haptic(6);
                  void send({ type: "draw" });
                }}
                aria-label={deckWord}
              />
            }
          />
          {mine && deckLabel && (
            <span className="kit-deck-label" style={{ left: deckLabel.x, top: deckLabel.y }}>
              {deckWord}
            </span>
          )}
          {!seating && !over && turnSpot && <Censer sc={sc} at={turnSpot} since={pub.turnAt} timer={pub.settings.timer} mine={mine} />}
          {!seating && !over && bellAt && (
            <button
              type="button"
              className="kit-suzu"
              data-tour="bell"
              data-live={canCatch || canRing}
              disabled={!(canCatch || canRing) || busy}
              style={{ left: bellAt.x, top: bellAt.y, width: sc.R * 0.24 * bellAt.s }}
              onClick={() => {
                playSound("lantern");
                haptic(12);
                void send(canCatch ? { type: "catch" } : { type: "bell" });
              }}
              aria-label={canCatch ? t.catchThem(nameOf(open!)) : t.ring}
            >
              <Suzu rung={rung} />
              {(canCatch || canRing) && <span className="kit-suzu-label">{canCatch ? t.catchThem(nameOf(open!)) : t.ring}</span>}
            </button>
          )}
          {tags.map(({ at, row }, i) => {
            const p = others[i];
            if (!p) return null;
            const n = pub.counts[p.id] ?? 0;
            return (
              <div
                key={p.id}
                className="kit-tag"
                data-row={row}
                data-turn={p.id === turnId}
                data-open={open === p.id}
                data-low={!seating && n <= 2}
                data-away={away.has(p.id)}
                style={{ left: at.x, top: at.y }}
              >
                <span className="kit-tag-name">{p.name}</span>
                {!seating && (
                  <motion.span key={n} className="kit-tag-count" initial={{ scale: 1.4 }} animate={{ scale: 1 }}>
                    {n}
                  </motion.span>
                )}
              </div>
            );
          })}
          {pileAt && <div className="kit-pile-spot" data-tour="pile" style={{ left: pileAt.x, top: pileAt.y, width: cardW(sc) * pileAt.s * 1.5, height: cardW(sc) * pileAt.s }} />}
          {pileAt && <Splash played={lastPlay} at={pileAt} size={cardW(sc) * pileAt.s * 1.5} width={sc.w} />}
          <Stamps log={pub.log} me={me.id} where={stampAt} />
        </div>
      )}

      <div className="kit-caption" style={over ? { visibility: "hidden" } : undefined}>
        {seating ? (
          <Waiting since={pub.startedAt} full={players.length >= size} />
        ) : (
          <>
            <p className="kit-turn" role="status">
              {choosing ? t.swapWho : mine ? t.yourTurn : t.turnOf(nameOf(turnId ?? ""))}
            </p>
            <p className="kit-news" aria-live="polite">
              <AnimatePresence mode="wait">
                {said && quiet !== said.n && (
                  <motion.span key={said.n} className="inline-block" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
                    {eventLine(said, nameOf, me.id)}
                  </motion.span>
                )}
              </AnimatePresence>
            </p>
          </>
        )}
      </div>

      <div ref={handBox} className="kit-hand" data-seat={me.id} data-tour={hand ? "hand" : undefined}>
        <AnimatePresence>
          {picking?.kind === "color" && <ColorPicker key="color" onPick={(color) => void send({ type: "card", card: picking.card, color })} onClose={() => setPicking(null)} />}
          {canStop && !picking && (
            <motion.button
              key="done"
              type="button"
              className="kit-done"
              data-tour="done"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12, transition: { duration: 0.15 } }}
              disabled={busy}
              onClick={() => {
                playSound("tap");
                void send({ type: "keep" });
              }}
            >
              {t.done}
            </motion.button>
          )}
          {choosing && (
            <motion.button
              key="cancel"
              type="button"
              className="kit-cancel"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              onClick={() => setPicking(null)}
            >
              {t.cancel}
            </motion.button>
          )}
        </AnimatePresence>
        {hand && !over ? (
          <div className="kit-hand-scroll">
            <ul className="kit-hand-row" style={{ "--n": hand.length } as React.CSSProperties}>
              <AnimatePresence initial={!entered}>
                {hand.map((c, i) => {
                  const ok = fits(c);
                  return (
                    <motion.li
                      key={c.id}
                      layout
                      style={{ "--i": i } as React.CSSProperties}
                      initial={{ opacity: 0, y: 70 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, transition: { duration: 0.06 } }}
                      transition={{ type: "spring", stiffness: 300, damping: 28, delay: entered ? 0.25 : 0.9 + i * 0.07 }}
                    >
                      <button
                        type="button"
                        className="kit-hand-card"
                        data-hand-card={c.id}
                        data-fit={ok}
                        data-dim={mine && !ok}
                        data-drawn={c.id === drew}
                        data-face={typeof c.face === "number" ? undefined : c.face}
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
        ) : (
          !seating && !over && <p className="kit-watch">{t.watching}</p>
        )}
      </div>

      {hand && !over && <TourStage game="kitsune" stage="table" />}
      {over && <EndScroll winner={winner} />}
      {!view.quick && <ChatBar />}
    </div>
  );
}

/* ───────── The end ───────── */

/**
 * When the game is won a hanging scroll comes down in front of the table and
 * unrolls: the winner's mask at the head, then everyone in order with the
 * cards they were left holding. Fireworks go up outside.
 */
function EndScroll({ winner }: { winner: string }) {
  const t = useCopy(PLAY_COPY);
  const nameCard = useCardName();
  const { play, me, view, send } = usePlay("kitsune");
  const gate = useGate();
  const { pub, full } = play;
  const won = winner === me.id;
  const champ = pub.players.find((p) => p.id === winner);
  const rows = standings({ players: pub.players, hands: full ?? {}, phase: pub.phase });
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
    <div className="kit-end">
      <motion.div className="kit-scroll" initial={{ opacity: 0, y: -40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1], delay: 0.5 }}>
        <span className="kit-scroll-cord" aria-hidden />
        <span className="kit-scroll-rod" aria-hidden />
        <motion.div
          className="kit-scroll-body"
          initial={{ clipPath: "inset(0% -24px 100% -24px)" }}
          animate={{ clipPath: "inset(0% -24px -24px -24px)" }}
          transition={{ duration: 1.1, ease: [0.45, 0, 0.2, 1], delay: 0.85 }}
        >
          <div className="kit-scroll-paper">
            {champ && (
              <svg viewBox="0 0 100 100" className="kit-scroll-mask" aria-hidden>
                <use href={`#${maskId(champ.mask)}`} />
              </svg>
            )}
            <h2 className="kit-scroll-title" data-won={won}>
              {won ? t.youWin : t.winner(champ?.name ?? "")}
            </h2>
            <ol className="kit-scroll-ranks">
              {rows.map((r, i) => {
                const p = pub.players.find((x) => x.id === r.id)!;
                const cards = full?.[r.id] ?? [];
                return (
                  <motion.li key={r.id} data-me={r.id === me.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.5 + i * 0.12 }}>
                    <span className="kit-scroll-place">{i + 1}</span>
                    <svg viewBox="0 0 100 100" className="kit-scroll-face" aria-hidden>
                      <use href={`#${maskId(p.mask)}`} />
                    </svg>
                    <span className="kit-scroll-name">{r.id === me.id ? t.you : p.name}</span>
                    {cards.length > 0 && (
                      <span className="kit-scroll-cards" aria-label={cards.map(nameCard).join(", ")}>
                        {cards.slice(0, 6).map((c) => (
                          <CardFace key={c.id} card={c} />
                        ))}
                      </span>
                    )}
                    <span className="kit-scroll-points">{r.id === winner ? "" : t.points(r.points)}</span>
                  </motion.li>
                );
              })}
            </ol>
          </div>
          <span className="kit-scroll-rod" data-end aria-hidden />
        </motion.div>
      </motion.div>
      <motion.div className="kit-end-actions" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.9 }}>
        {view.quick ? (
          <>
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
          </>
        ) : (
          <ResultActions className="mt-0" stack />
        )}
      </motion.div>
    </div>
  );
}
