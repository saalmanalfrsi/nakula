"use client";

import { motion } from "motion/react";
import { useState } from "react";
import { useLater } from "@/components/game/useLater";
import { useUid } from "@/components/art/useUid";
import { defineCopy, useCopy } from "@/lib/i18n";
import { cryptoRng } from "@/lib/random";
import { haptic } from "@/lib/settings";
import { playSound } from "@/lib/sound";

const COPY = defineCopy({
  en: {
    stage: "Five masks. One holds a different word.",
    mask: (n: number) => `Mask ${n}`,
    holds: (n: number, word: string) => `Mask ${n} holds ${word}`,
    pairs: [["CAT", "TIGER"], ["TEA", "COFFEE"], ["BEACH", "LAKE"], ["VIOLIN", "GUITAR"]],
  },
  id: {
    stage: "Lima topeng. Satu menyimpan kata yang beda.",
    mask: (n: number) => `Topeng ${n}`,
    holds: (n: number, word: string) => `Topeng ${n} menyimpan ${word}`,
    pairs: [["KUCING", "HARIMAU"], ["TEH", "KOPI"], ["PANTAI", "DANAU"], ["BIOLA", "GITAR"]],
  },
});

const FACES = ["#nk-okame", "#nk-mask", "#nk-hyottoko", "#nk-okina", "#nk-mask"];
const DROP = [0, 1, 0.35, 1, 0.15];

/** The Impostor in miniature: turn the masks and find the odd word out. */
export function MaskStage() {
  const u = useUid("ms");
  const t = useCopy(COPY);
  const later = useLater();
  const [round, setRound] = useState({ n: 0, odd: 3 });
  const [open, setOpen] = useState<number[]>([]);
  const caught = open.includes(round.odd);
  const pair = t.pairs[round.n % t.pairs.length];

  const turn = (i: number) => {
    if (caught || open.includes(i)) return;
    setOpen([...open, i]);
    const odd = i === round.odd;
    playSound(odd ? "assassin" : "flip");
    haptic(odd ? [30, 40, 70] : 10);
    if (!odd) return;
    later(() => setOpen([]), 2700);
    later(() => setRound((r) => ({ n: r.n + 1, odd: Math.floor(cryptoRng()() * 5) })), 3150);
  };

  return (
    <div className="noh" role="group" aria-label={t.stage}>
      <svg viewBox="0 0 900 430" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
        <defs>
          <linearGradient id={`${u}gold`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#a9773b" />
            <stop offset="1" stopColor="#e0b368" />
          </linearGradient>
          <radialGradient id={`${u}ember`}>
            <stop offset="0" stopColor="#ff4d2e" stopOpacity="0.9" />
            <stop offset="1" stopColor="#7a0f1e" stopOpacity="0.55" />
          </radialGradient>
        </defs>
        {/* Back wall with the painted pine every Noh stage has */}
        <rect x="90" y="62" width="720" height="288" fill={`url(#${u}gold)`} />
        <path d="M90 120H810M90 180H810M90 240H810M90 300H810" stroke="#8a5c2b" strokeOpacity="0.28" />
        <path d="M430 350C446 316 420 290 440 256C456 228 428 206 452 176C464 160 462 148 458 136" stroke="#4a2f22" strokeWidth="20" fill="none" strokeLinecap="round" />
        <path d="M440 262C400 244 372 250 336 236M448 214C496 200 532 208 570 190M440 300C486 288 520 296 552 286" stroke="#4a2f22" strokeWidth="9" fill="none" strokeLinecap="round" />
        <g fill="#2f4d3f">
          <path d="M372 148C372 118 416 104 456 104C500 104 544 118 544 148C528 160 396 160 372 148Z" />
          <path d="M262 242C262 218 298 206 330 206C366 206 396 218 396 240C380 252 280 254 262 242Z" />
          <path d="M508 196C508 172 544 160 578 160C616 160 646 172 646 194C630 206 526 208 508 196Z" />
          <path d="M498 292C498 272 526 262 554 262C586 262 612 272 612 290C598 300 512 302 498 292Z" />
        </g>
        <g fill="#4f7a5e" opacity="0.8">
          <path d="M392 136C400 118 428 112 452 112C480 112 506 118 516 132C490 126 420 126 392 136Z" />
          <path d="M280 230C288 216 310 212 330 212C352 212 370 217 378 228C356 222 304 222 280 230Z" />
          <path d="M526 184C534 170 556 166 578 166C602 166 620 171 628 182C606 176 552 176 526 184Z" />
        </g>
        <motion.rect x="90" y="62" width="720" height="288" fill={`url(#${u}ember)`} initial={false} animate={{ opacity: caught ? 1 : 0 }} transition={{ duration: caught ? 0.2 : 0.8 }} />
        {/* Floor, posts and roof */}
        <path d="M60 350H840L880 400H20Z" fill="#6b4128" />
        <path d="M132 350L104 400M222 350L206 400M312 350L304 400M402 350L400 400M498 350L500 400M588 350L596 400M678 350L694 400M768 350L796 400" stroke="#4d2c1a" strokeWidth="2" />
        <rect x="20" y="400" width="860" height="30" fill="#3d2215" />
        <rect x="78" y="40" width="22" height="332" fill="#54301e" />
        <rect x="800" y="40" width="22" height="332" fill="#54301e" />
        <rect x="60" y="46" width="780" height="18" fill="#3d2215" />
        <path d="M0 48C90 44 150 24 196 -34H704C750 24 810 44 900 48L888 62H12Z" fill="#241a44" />
        <path d="M0 48C90 44 150 24 196 -34M704 -34C750 24 810 44 900 48" stroke="#7a70b8" strokeWidth="3" fill="none" />
        <rect x="186" y="-46" width="528" height="14" rx="4" fill="#34265c" />
      </svg>
      <div className="noh-masks">
        {FACES.map((face, i) => {
          const shown = open.includes(i);
          const odd = i === round.odd;
          return (
            <div key={i} className="noh-cord" style={{ "--drop": DROP[i], "--lag": `${i * -0.9}s` } as React.CSSProperties}>
              <button type="button" onClick={() => turn(i)} aria-label={shown ? t.holds(i + 1, pair[odd ? 1 : 0]) : t.mask(i + 1)} className="noh-mask">
                <motion.span
                  className="preserve-3d absolute inset-0 block"
                  initial={false}
                  animate={{ rotateY: shown ? 180 : 0, scale: shown && odd ? 1.22 : 1 }}
                  transition={{ type: "spring", stiffness: 130, damping: 13 }}
                >
                  <svg viewBox="0 0 100 100" className="backface-hidden absolute inset-0 h-full w-full" aria-hidden>
                    <use href={face} />
                  </svg>
                  <span className="noh-back backface-hidden">
                    {odd ? (
                      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden>
                        <use href="#nk-oni" />
                      </svg>
                    ) : null}
                    <span className={odd ? "noh-word noh-word--odd" : "noh-word"}>{pair[odd ? 1 : 0]}</span>
                  </span>
                </motion.span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
