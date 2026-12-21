"use client";

import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { PlateButton } from "@/components/ui/PlateButton";
import { Modal, useHydrated } from "@/components/ui/Modal";
import { useCopy } from "@/lib/i18n";
import type { GameId } from "@/lib/games/registry";
import { playSound } from "@/lib/sound";
import { dismissTour, endTour, markStage, startTour, tourIsNew, useTour } from "@/lib/tour";
import { FINAL_STAGE, TOUR_UI, TOURS, type TourStep } from "./steps";

interface Frame {
  rect: { top: number; left: number; width: number; height: number } | null;
  vw: number;
  vh: number;
}

const PAD = 8;

function measure(target?: string): Frame {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  if (!target) return { rect: null, vw, vh };
  const el = document.querySelector<HTMLElement>(`[data-tour="${target}"]`);
  const r = el?.getBoundingClientRect();
  if (!r || r.width < 2 || r.height < 2) return { rect: null, vw, vh };
  const top = Math.max(4, r.top - PAD);
  const left = Math.max(4, r.left - PAD);
  const bottom = Math.min(vh - 4, r.bottom + PAD);
  const right = Math.min(vw - 4, r.right + PAD);
  return { rect: { top, left, width: Math.max(0, right - left), height: Math.max(0, bottom - top) }, vw, vh };
}

const sameFrame = (a: Frame, b: Frame) =>
  a.vw === b.vw &&
  a.vh === b.vh &&
  (a.rect === b.rect ||
    (!!a.rect &&
      !!b.rect &&
      Math.abs(a.rect.top - b.rect.top) < 0.5 &&
      Math.abs(a.rect.left - b.rect.left) < 0.5 &&
      Math.abs(a.rect.width - b.rect.width) < 0.5 &&
      Math.abs(a.rect.height - b.rect.height) < 0.5));

/** Spotlight walk through one screen's steps. Blocks the page until finished. */
function TourOverlay({ steps: all, final, onFinish, onSkip }: { steps: TourStep[]; final: boolean; onFinish: () => void; onSkip: () => void }) {
  const t = useCopy(TOUR_UI);
  // Steps about something this match has turned off, such as a timer, are left out.
  const [present] = useState(() => all.map((s) => !s.target || !!document.querySelector(`[data-tour="${s.target}"]`)));
  const steps = all.filter((_, i) => present[i]);
  const [index, setIndex] = useState(0);
  const step = steps[Math.min(index, steps.length - 1)];
  const last = index >= steps.length - 1;
  const [frame, setFrame] = useState<Frame>({ rect: null, vw: 0, vh: 0 });
  const nextRef = useRef<HTMLButtonElement>(null);

  // Bring the target into view, then follow it every frame while the layout settles.
  useEffect(() => {
    const el = step.target ? document.querySelector<HTMLElement>(`[data-tour="${step.target}"]`) : null;
    if (el) {
      const r = el.getBoundingClientRect();
      if (r.top < 80 || r.bottom > window.innerHeight - 220) el.scrollIntoView({ block: "center", behavior: "smooth" });
    }
    let raf = 0;
    const loop = () => {
      const next = measure(step.target);
      setFrame((prev) => (sameFrame(prev, next) ? prev : next));
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [step.target]);

  const go = useCallback(
    (delta: number) => {
      playSound("tap");
      if (delta > 0 && last) {
        onFinish();
        return;
      }
      setIndex((i) => Math.max(0, Math.min(steps.length - 1, i + delta)));
    },
    [last, onFinish, steps.length],
  );

  useEffect(() => {
    nextRef.current?.focus({ preventScroll: true });
  }, [index]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onSkip();
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [go, onSkip]);

  // The card is measured once it shows, so a long step still fits where it is put.
  const cardRef = useRef<HTMLDivElement>(null);
  const [cardH, setCardH] = useState(220);
  const { rect, vw, vh } = frame;

  // Card placement: below the target if there is room, else above, else beside it on a short wide screen, else pinned to the bottom.
  const fits = (room: number) => room >= cardH + 24;
  const roomRight = rect ? vw - rect.left - rect.width - 26 : 0;
  const roomLeft = rect ? rect.left - 26 : 0;
  const side = !!rect && !fits(vh - rect.top - rect.height) && !fits(rect.top) && Math.max(roomRight, roomLeft) >= 250 ? (roomRight >= roomLeft ? "right" : "left") : null;
  const cardW = Math.min(380, vw - 24, side ? Math.max(roomRight, roomLeft) : 380);

  useLayoutEffect(() => {
    const h = cardRef.current?.offsetHeight;
    if (h && Math.abs(h - cardH) > 2) setCardH(h);
  }, [index, vw, cardW, cardH]);

  if (!vw) return null;

  let cardStyle: React.CSSProperties;
  if (!rect) {
    cardStyle = { left: (vw - cardW) / 2, top: Math.max(16, vh / 2 - cardH / 2) };
  } else if (side) {
    const top = Math.max(12, Math.min(vh - cardH - 12, rect.top + rect.height / 2 - cardH / 2));
    cardStyle = side === "right" ? { left: rect.left + rect.width + 14, top } : { left: rect.left - 14 - cardW, top };
  } else {
    const left = Math.max(12, Math.min(vw - cardW - 12, rect.left + rect.width / 2 - cardW / 2));
    if (fits(vh - (rect.top + rect.height))) cardStyle = { left, top: rect.top + rect.height + 14 };
    else if (fits(rect.top)) cardStyle = { left, bottom: vh - rect.top + 14 };
    else cardStyle = { left, bottom: "calc(env(safe-area-inset-bottom) + 16px)" };
  }

  return (
    <motion.div
      className="fixed inset-0 z-[96]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="tour-title"
      aria-describedby="tour-body"
    >
      {/* Click shield: the page waits until the step is done. */}
      <div className="absolute inset-0" onClick={(e) => e.stopPropagation()} />
      {rect ? (
        <motion.div
          aria-hidden
          className="pointer-events-none absolute rounded-[8px] border-[3px] border-shu shadow-[0_0_0_9999px_rgba(10,6,22,.78)]"
          initial={false}
          animate={{ top: rect.top, left: rect.left, width: rect.width, height: rect.height }}
          transition={{ type: "spring", stiffness: 380, damping: 36 }}
        />
      ) : (
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-ink/75" />
      )}

      <motion.div
        key={index}
        ref={cardRef}
        className="panel absolute p-5"
        style={{ ...cardStyle, width: cardW }}
        initial={{ opacity: 0, y: 10, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.25 }}
      >
        <div className="flex items-center justify-between gap-3">
          <span className="font-display text-base text-gold">
            {index + 1} / {steps.length}
          </span>
          <button type="button" onClick={onSkip} className="min-h-10 px-1 text-sm font-bold text-haze underline decoration-haze/40 underline-offset-4 hover:text-ivory">
            {t.skip}
          </button>
        </div>
        <h2 id="tour-title" className="mt-1 font-display text-2xl text-washi">
          {step.title}
        </h2>
        <p id="tour-body" className="mt-1.5 text-[0.95rem] leading-relaxed text-haze">
          {step.body}
        </p>
        <div className="mt-5">
          <div className="flex justify-end gap-2">
            {index > 0 && (
              <button type="button" onClick={() => go(-1)} className="plate plate--ghost plate--sm">
                {t.back}
              </button>
            )}
            <button ref={nextRef} type="button" onClick={() => go(1)} className="plate plate--primary plate--sm min-w-28">
              {last ? (final ? t.finish : t.done) : t.next}
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

/**
 * Drop one of these into a screen. While a tour runs for this game, the
 * screen's steps play once, shortly after the screen has settled.
 */
export function TourStage({ game, stage }: { game: GameId; stage: string }) {
  const tour = useTour();
  const all = useCopy(TOURS);
  const steps = all[game][stage] ?? [];
  const mounted = useHydrated();
  const active = tour.game === game && !tour.seen.includes(stage) && steps.length > 0;
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!active) return;
    const id = setTimeout(() => setReady(true), 550);
    return () => clearTimeout(id);
  }, [active]);

  if (!mounted) return null;
  return createPortal(
    <AnimatePresence>
      {active && ready && (
        <TourOverlay
          key={`${game}-${stage}`}
          steps={steps}
          final={FINAL_STAGE[game] === stage}
          onFinish={() => markStage(game, stage, FINAL_STAGE[game] === stage)}
          onSkip={() => {
            playSound("tap");
            endTour(game);
          }}
        />
      )}
    </AnimatePresence>,
    document.body,
  );
}

/** True while a tour still has to explain this screen. Clocks wait for it. */
export function useTourHolds(game: GameId, stage: string): boolean {
  const tour = useTour();
  return tour.game === game && !tour.seen.includes(stage);
}

/** First visit offer: start the guided tour or skip it for good. */
export function TourPrompt({ game, title }: { game: GameId; title: string }) {
  const t = useCopy(TOUR_UI);
  const tour = useTour();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (tour.game) return;
    const id = setTimeout(() => {
      if (tourIsNew(game)) setOpen(true);
    }, 700);
    return () => clearTimeout(id);
  }, [game, tour.game]);

  const skip = () => {
    dismissTour(game);
    setOpen(false);
  };

  return (
    <Modal open={open && !tour.game} onClose={skip} title={t.promptTitle(title)}>
      <p className="text-haze">{t.promptBody}</p>
      <div className="mt-6 flex flex-col gap-3">
        <PlateButton
          variant="primary"
          size="lg"
          className="w-full"
          onClick={() => {
            setOpen(false);
            startTour(game);
          }}
        >
          {t.promptStart}
        </PlateButton>
        <PlateButton variant="ghost" size="md" className="w-full" onClick={skip}>
          {t.promptSkip}
        </PlateButton>
      </div>
    </Modal>
  );
}

/** Starts the tour when the page was opened with `?tour=1`, then cleans the address. */
export function useTourFromQuery(game: GameId) {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("tour") !== "1") return;
    params.delete("tour");
    const query = params.toString();
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`);
    startTour(game);
  }, [game]);
}
