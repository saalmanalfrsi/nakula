"use client";

import { AnimatePresence, motion } from "motion/react";
import { Crown, Fingerprint, Trophy } from "lucide-react";
import { useEffect, useState } from "react";
import { Petals } from "@/components/art/Atmosphere";
import { defineCopy, useCopy } from "@/lib/i18n";
import { playSound } from "@/lib/sound";
import { SectionHeading } from "./SectionHeading";

const COPY = defineCopy({
  en: {
    steps: [
      { title: "Gather your circle", body: "Type everyone's names. NAKULA builds two teams." },
      { title: "The secret peek", body: "The Spymaster holds to open the key. Everyone else looks away." },
      { title: "Pass and guess", body: "The team debates the clue and flips cards." },
      { title: "Claim the night", body: "Find all your cards first. Never touch the Assassin." },
    ],
    lobby: "Lobby",
    red: "Red",
    blue: "Blue",
    start: "Start game",
    spyOnly: "Red Spymaster only",
    hold: "Hold to reveal",
    redTurn: "Red turn",
    clue: "LANTERN · 2",
    prevails: "Red Team wins",
    found: "9 of 9 agents in 6 turns",
    eyebrow: "How to play",
    title: "One phone is all you need",
    stepOf: (n: number, total: number) => `Step ${n} of ${total}`,
  },
  id: {
    steps: [
      { title: "Kumpulkan pemain", body: "Ketik nama semua pemain. NAKULA membagi dua tim." },
      { title: "Intip rahasia", body: "Spymaster menahan tombol untuk membuka kunci. Yang lain jangan lihat." },
      { title: "Oper dan tebak", body: "Tim membahas petunjuk lalu membuka kartu." },
      { title: "Menangkan malam", body: "Temukan semua kartumu lebih dulu. Jangan sentuh Assassin." },
    ],
    lobby: "Lobi",
    red: "Merah",
    blue: "Biru",
    start: "Mulai game",
    spyOnly: "Khusus Spymaster Merah",
    hold: "Tahan untuk membuka",
    redTurn: "Giliran Merah",
    clue: "LENTERA · 2",
    prevails: "Tim Merah menang",
    found: "9 dari 9 agen dalam 6 giliran",
    eyebrow: "Cara main",
    title: "Cukup satu HP",
    stepOf: (n: number, total: number) => `Langkah ${n} dari ${total}`,
  },
});

type HowCopy = (typeof COPY)["en"];

const MINI_KEY = "rbnrbnrrbabnrbnrbrnbnrbbn".split("");

function Screen({ step, t }: { step: number; t: HowCopy }) {
  if (step === 0) {
    const red = ["Aiko", "Bima", "Sora"];
    const blue = ["Dewi", "Kenji", "Lia"];
    return (
      <div className="flex h-full flex-col gap-3 p-4">
        <p className="text-center font-condensed text-[0.65rem] uppercase tracking-[0.3em] text-haze">{t.lobby}</p>
        <div className="grid flex-1 grid-cols-2 gap-2">
          {[
            { team: t.red, list: red, cls: "border-red-team/40 bg-red-deep/25 text-red-team" },
            { team: t.blue, list: blue, cls: "border-blue-team/40 bg-blue-deep/25 text-blue-team" },
          ].map((col, c) => (
            <div key={col.team} className={`rounded-xl border p-2 ${col.cls}`}>
              <p className="mb-2 font-condensed text-[0.6rem] font-semibold uppercase tracking-[0.2em]">{col.team}</p>
              {col.list.map((name, i) => (
                <motion.div
                  key={name}
                  initial={{ x: c ? 20 : -20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: 0.15 + i * 0.12 + c * 0.06 }}
                  className="mb-1.5 flex items-center gap-1.5 rounded-lg bg-ink/50 px-2 py-1.5 text-[0.68rem] text-ivory"
                >
                  {i === 0 && <Crown className="h-3 w-3 text-gold" />}
                  {name}
                </motion.div>
              ))}
            </div>
          ))}
        </div>
        <div className="rounded-full bg-gradient-to-r from-mystic to-blush/70 py-2 text-center font-condensed text-[0.65rem] font-semibold uppercase tracking-[0.25em]">
          {t.start}
        </div>
      </div>
    );
  }
  if (step === 1) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 p-4 text-center">
        <p className="font-condensed text-[0.6rem] uppercase tracking-[0.3em] text-red-team">{t.spyOnly}</p>
        <div className="grid grid-cols-5 gap-1">
          {MINI_KEY.map((k, i) => (
            <motion.span
              key={i}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.5 + i * 0.02 }}
              className={`h-5 w-5 rounded-[4px] ${
                k === "r" ? "bg-red-team" : k === "b" ? "bg-blue-team" : k === "a" ? "bg-ink ring-1 ring-ember" : "bg-parchment/70"
              }`}
            />
          ))}
        </div>
        <motion.div
          className="relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-full border border-blush/40 py-2.5 text-[0.62rem] font-semibold uppercase tracking-[0.2em]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <motion.span
            className="absolute inset-y-0 left-0 bg-blush/40"
            initial={{ width: "0%" }}
            animate={{ width: "100%" }}
            transition={{ duration: 1.2, delay: 0.2 }}
          />
          <Fingerprint className="relative h-3.5 w-3.5" />
          <span className="relative">{t.hold}</span>
        </motion.div>
      </div>
    );
  }
  if (step === 2) {
    const flips = new Map([
      [6, "r"],
      [12, "r"],
      [18, "n"],
    ]);
    return (
      <div className="flex h-full flex-col gap-3 p-3">
        <div className="flex items-center justify-between rounded-lg bg-red-deep/30 px-3 py-1.5">
          <span className="font-condensed text-[0.6rem] uppercase tracking-[0.2em] text-red-team">{t.redTurn}</span>
          <span className="font-display text-[0.7rem] text-ivory">{t.clue}</span>
        </div>
        <div className="grid flex-1 grid-cols-5 gap-1">
          {Array.from({ length: 25 }, (_, i) => {
            const flip = flips.get(i);
            return (
              <motion.span
                key={i}
                className={`rounded-[4px] border ${
                  flip
                    ? flip === "r"
                      ? "border-red-team/60 bg-red-team/80"
                      : "border-parchment/60 bg-parchment/70"
                    : "border-lavender/20 bg-royal/70"
                }`}
                initial={flip ? { rotateY: 180 } : false}
                animate={{ rotateY: 0 }}
                transition={{ delay: 0.4 + [...flips.keys()].indexOf(i) * 0.5, duration: 0.6 }}
              />
            );
          })}
        </div>
      </div>
    );
  }
  return (
    <div className="relative flex h-full flex-col items-center justify-center gap-3 overflow-hidden p-4 text-center">
      <Petals count={12} seed={2} />
      <motion.div initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 200, damping: 12 }}>
        <Trophy className="h-10 w-10 text-gold drop-shadow-[0_0_12px_rgba(231,197,138,.8)]" />
      </motion.div>
      <p className="font-display text-lg text-ivory">{t.prevails}</p>
      <p className="text-[0.65rem] text-haze">{t.found}</p>
    </div>
  );
}

export function HowToPlay() {
  const t = useCopy(COPY);
  const steps = t.steps;
  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const id = setTimeout(() => setStep((s) => (s + 1) % steps.length), 4800);
    return () => clearTimeout(id);
  }, [step, paused, steps.length]);

  return (
    <section
      id="how"
      className="relative overflow-hidden bg-[radial-gradient(70%_60%_at_80%_50%,#2b1a4a_0%,#100b20_70%)] py-20 sm:py-24 md:py-32"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 sm:gap-16 sm:px-10 lg:grid-cols-[1fr_auto] lg:gap-28">
        <div>
          <SectionHeading eyebrow={t.eyebrow} title={t.title} />
          <ol className="mt-10 space-y-2 sm:mt-12">
            {steps.map((s, i) => {
              const active = i === step;
              return (
                <li key={i}>
                  <button
                    type="button"
                    onClick={() => {
                      playSound("tap");
                      setStep(i);
                      setPaused(true);
                    }}
                    aria-current={active}
                    className={`group relative flex w-full gap-5 rounded-2xl p-4 text-left transition-colors duration-300 sm:p-5 ${
                      active ? "bg-royal/40" : "hover:bg-royal/20"
                    }`}
                  >
                    <span
                      className={`font-display text-2xl tabular-nums transition-colors duration-300 ${active ? "text-gold" : "text-dusk group-hover:text-haze"}`}
                    >
                      0{i + 1}
                    </span>
                    <span className="flex-1">
                      <span className={`block font-display text-xl transition-colors ${active ? "text-ivory" : "text-haze"}`}>{s.title}</span>
                      <AnimatePresence initial={false}>
                        {active && (
                          <motion.span
                            className="block overflow-hidden text-[0.95rem] leading-relaxed text-haze"
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                          >
                            <span className="block pt-2">{s.body}</span>
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </span>
                    {active && !paused && (
                      <motion.span
                        key={step}
                        aria-hidden
                        className="absolute bottom-0 left-5 h-px bg-gradient-to-r from-blush to-transparent"
                        initial={{ width: 0 }}
                        animate={{ width: "calc(100% - 2.5rem)" }}
                        transition={{ duration: 4.8, ease: "linear" }}
                      />
                    )}
                  </button>
                </li>
              );
            })}
          </ol>
        </div>

        {/* Phone */}
        <div className="relative mx-auto">
          <div aria-hidden className="absolute -inset-16 rounded-full bg-mystic/25 blur-[90px]" />
          <motion.div
            className="relative h-[480px] w-[244px] rounded-[44px] sm:h-[520px] sm:w-[262px] border border-lavender/30 bg-gradient-to-b from-[#2a1c48] to-[#140d28] p-3 shadow-[0_50px_100px_-30px_rgba(0,0,0,.9),inset_0_1px_0_rgba(255,255,255,.15)]"
            initial={{ rotate: 0 }}
            whileInView={{ rotate: [0, -2, 2, 0] }}
            viewport={{ once: true }}
            transition={{ duration: 1.6, delay: 0.4 }}
          >
            <div className="absolute left-1/2 top-5 z-10 h-5 w-20 -translate-x-1/2 rounded-full bg-ink" />
            <div className="relative h-full overflow-hidden rounded-[34px] bg-gradient-to-b from-plum to-midnight pt-8">
              <AnimatePresence mode="wait">
                <motion.div
                  key={step}
                  className="absolute inset-0 pt-9"
                  initial={{ opacity: 0, x: 40 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -40 }}
                  transition={{ duration: 0.45 }}
                >
                  <Screen step={step} t={t} />
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>
          <p className="mt-6 text-center font-condensed text-xs uppercase tracking-[0.3em] text-dusk">{t.stepOf(step + 1, steps.length)}</p>
        </div>
      </div>
    </section>
  );
}
