"use client";

import { animate, AnimatePresence, motion } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CardBack, CardFace, FOUR, KIT_COPY, SUIT, useCardName } from "@/components/games/kitsune/cards";
import { maskId, PLAY_COPY, recordKitsune, useEventLine } from "@/components/games/kitsune/parts";
import { Incense } from "@/components/game/Incense";
import { ResultsHero } from "@/components/game/ResultsParts";
import { useGate } from "@/components/transitions/Gate";
import { TourStage } from "@/components/tour/Tour";
import { PlateButton } from "@/components/ui/PlateButton";
import { canPlay, isWild, standings, tableTop, type Card, type Color, type KitEvent } from "@/lib/games/kitsune/engine";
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

function MaskArt({ mask, className = "" }: { mask: number; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <use href={`#${maskId(mask)}`} />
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
        <div className="kit-board" aria-hidden />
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
                      <MaskArt mask={p.mask} className="kit-cushion-mask" />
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

/* ───────── The table ───────── */

/** The color in force as a cord around the pile, its knots running the way the turns go. */
function ColorRing({ color, dir }: { color: Color; dir: 1 | -1 }) {
  const knots = [0, 120, 240];
  return (
    <svg viewBox="0 0 120 120" className="kit-ring-cord" aria-hidden>
      <circle cx="60" cy="60" r="55" fill="none" stroke={SUIT[color].lac} strokeWidth="5" style={{ transition: "stroke .5s" }} />
      <g className="kit-ring-knots" data-dir={dir}>
        {knots.map((a) => (
          <path
            key={a}
            transform={`rotate(${a} 60 60)`}
            d={dir === 1 ? "M56 0.5L63 5L56 9.5" : "M64 0.5L57 5L64 9.5"}
            fill="none"
            stroke="#f6ead8"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
      </g>
    </svg>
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
    <div ref={ref} className="kit-pile-card" style={{ "--d": depth } as React.CSSProperties}>
      <CardFace card={card} />
    </div>
  );
}

interface Flight {
  key: string;
  from: DOMRect;
  to: DOMRect;
  delay: number;
}

/** Face down cards travelling from the deck to whoever draws them. */
function Flights({ log }: { log: KitEvent[] }) {
  const [flights, setFlights] = useState<Flight[]>([]);
  const seen = useRef(log.at(-1)?.n ?? 0);
  useEffect(() => {
    const fresh = log.filter((e) => e.n > seen.current);
    if (!fresh.length) return;
    seen.current = fresh[fresh.length - 1].n;
    const deck = document.querySelector("[data-deck]")?.getBoundingClientRect();
    if (!deck) return;
    const add: Flight[] = [];
    for (const e of fresh) {
      const count = e.kind === "draw" || e.kind === "take" ? e.count : e.kind === "caught" ? 2 : 0;
      const target = e.kind === "caught" ? e.target : e.by;
      const to = document.querySelector(`[data-seat="${target}"]`)?.getBoundingClientRect();
      if (!to) continue;
      for (let i = 0; i < Math.min(count, 6); i++) add.push({ key: `${e.n}:${i}`, from: deck, to, delay: i * 0.09 });
    }
    // Not cleared on the next change: cards already on their way still land.
    if (add.length) setTimeout(() => setFlights((now) => [...now, ...add]), 0);
  }, [log]);
  if (!flights.length) return null;
  return createPortal(
    <div className="pointer-events-none fixed inset-0 z-40" aria-hidden>
      {flights.map((f) => {
        const w = Math.min(f.from.width * 0.62, 64);
        return (
          <motion.span
            key={f.key}
            className="kit-back kit-flight"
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
          />
        );
      })}
    </div>,
    document.body,
  );
}

/** A shrine bell on its rope. It swings whenever anyone rings it. */
function Bell({ rung }: { rung: number }) {
  return (
    <motion.svg
      key={rung}
      viewBox="0 0 60 84"
      className="kit-bell-art"
      aria-hidden
      style={{ originX: "50%", originY: "0%" }}
      initial={{ rotate: rung ? 16 : 0 }}
      animate={{ rotate: 0 }}
      transition={{ type: "spring", stiffness: 120, damping: 4 }}
    >
      <path d="M27 0V30M33 0V30" stroke="#f6ead8" strokeWidth="4" />
      <path d="M27 4L33 9M27 12L33 17M27 20L33 25" stroke="#c6383f" strokeWidth="3" />
      <rect x="22" y="28" width="16" height="7" rx="2" fill="#8a5909" />
      <circle cx="30" cy="56" r="22" fill="#e2a52c" stroke="#8a5909" strokeWidth="2.5" />
      <path d="M14 52Q30 46 46 52" stroke="#8a5909" strokeWidth="2.2" fill="none" />
      <path d="M22 66H38" stroke="#5a3a06" strokeWidth="4" strokeLinecap="round" />
      <circle cx="30" cy="66" r="3.2" fill="#5a3a06" />
      <path d="M20 44Q24 39 30 38" stroke="#fbe6b0" strokeWidth="2.4" strokeLinecap="round" fill="none" />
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
              } as React.CSSProperties
            }
            onClick={() => onPick(c)}
          >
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
  const [picking, setPicking] = useState<number | null>(null);
  if (picking != null && (!mine || !hand?.some((c) => c.id === picking))) setPicking(null);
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
    await act(action);
    setBusy(false);
  };
  const top = tableTop(pub);
  const fits = (c: Card) => mine && !!hand && canPlay(top, hand, c, drew);
  const choose = (card: Card) => {
    if (!fits(card) || busy) return;
    if (isWild(card)) {
      playSound("select");
      setPicking(card.id);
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
  const lastPlay = [...pub.log].reverse().find((e): e is Extract<KitEvent, { kind: "play" }> => e.kind === "play");

  return (
    <div className="kit-table" data-mine={mine} data-chat={!view.quick}>
      <ol className="kit-others" style={{ "--n": others.length } as React.CSSProperties}>
        {others.map((p) => (
          <li key={p.id} className="kit-seat" data-seat={p.id} data-turn={p.id === turnId} data-away={away.has(p.id)} data-open={open === p.id}>
            <span className="kit-seat-plate">
              <MaskArt mask={p.mask} className="kit-seat-mask" />
              <motion.span key={pub.counts[p.id]} className="kit-seat-count" initial={{ scale: 1.35 }} animate={{ scale: 1 }}>
                {pub.counts[p.id]}
              </motion.span>
            </span>
            <span className="kit-seat-name">{p.name}</span>
          </li>
        ))}
      </ol>

      <div className="kit-tray">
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
          <ColorRing color={pub.color} dir={pub.dir} />
          {pub.pile.map((c, i) => (
            <PileCard key={c.id} card={c} depth={pub.pile.length - 1 - i} from={lastPlay?.card.id === c.id ? lastPlay.by : null} />
          ))}
        </div>
      </div>

      <div className="kit-side">
        <div className="kit-status">
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-xl text-washi sm:text-2xl" role="status">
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
            {picking != null && <ColorPicker onPick={(color) => void send({ type: "card", card: picking, color })} onClose={() => setPicking(null)} />}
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

      <Flights log={pub.log} />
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
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 1 + i * 0.08 }}
            >
              <span className="w-6 shrink-0 font-display text-2xl text-gold">{i + 1}</span>
              <MaskArt mask={p.mask} className="h-10 w-10 shrink-0" />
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
