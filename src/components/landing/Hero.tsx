"use client";

import { motion, type TargetAndTransition } from "motion/react";
import { ArrowDown, ArrowRight, Sparkles } from "lucide-react";
import { Wordmark } from "@/components/brand/Wordmark";
import { HeroScene } from "@/components/art/HeroScene";
import { Sparkle } from "@/components/art/Atmosphere";
import { GlassButton } from "@/components/ui/GlassButton";
import { defineCopy, useCopy } from "@/lib/i18n";
import { useIntroDone } from "@/lib/intro";

const COPY = defineCopy({
  en: { subtitle: "A fantasy party game platform", play: "Play now", discover: "Discover the games", scroll: "Scroll to the next section" },
  id: { subtitle: "Platform party game fantasi", play: "Main sekarang", discover: "Lihat gamenya", scroll: "Gulir ke bagian berikutnya" },
});

export function Hero() {
  const t = useCopy(COPY);
  const ready = useIntroDone();
  const words = t.subtitle.toUpperCase().split(" ");
  const starts = words.map((_, w) => words.slice(0, w).join("").length);
  const show = (target: TargetAndTransition) => (ready ? target : undefined);
  return (
    <section aria-label="NAKULA" className="relative h-[100svh] min-h-[620px] overflow-hidden bg-[#21113c]">
      <HeroScene />

      {/* Readability scrims */}
      <div aria-hidden className="pointer-events-none absolute inset-0 hidden bg-[radial-gradient(48%_42%_at_74%_46%,rgba(20,10,40,.42),transparent_70%)] md:block" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[58%] bg-gradient-to-t from-midnight via-midnight/70 to-transparent md:h-48 md:via-midnight/40" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#1a0d33]/70 to-transparent" />

      <div className="relative z-10 mx-auto flex h-full max-w-[1500px] flex-col justify-end px-6 pb-[calc(max(env(safe-area-inset-bottom),0.75rem)+6.5rem)] sm:px-10 md:justify-center md:pb-0 lg:px-14">
        <div className="text-center md:ml-auto md:w-[50%] md:pt-6 lg:w-[46%]">
          <motion.h1
            className="relative mx-auto w-[82vw] max-w-[620px] text-ivory drop-shadow-[0_6px_30px_rgba(40,10,70,.55)] md:w-full"
            initial={{ clipPath: "inset(0 100% 0 0)", opacity: 0, y: 12, filter: "blur(10px)" }}
            animate={show({ clipPath: "inset(0 0% 0 0)", opacity: 1, y: 0, filter: "blur(0px)" })}
            transition={{ duration: 1.6, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
          >
            <Wordmark className="h-auto w-full" title="NAKULA" />
          </motion.h1>

          {/* Letters animate one by one, but each word stays whole so lines never break mid word. */}
          <p
            aria-label={t.subtitle}
            className="mx-auto mt-5 flex max-w-[22rem] flex-wrap justify-center gap-x-[0.9em] gap-y-1 font-display text-[0.68rem] font-medium tracking-[0.38em] text-ivory/90 sm:max-w-none sm:text-sm md:mt-7 md:tracking-[0.5em]"
          >
            {words.map((word, w) => (
              <span key={`${word}-${w}`} aria-hidden className="inline-flex whitespace-nowrap">
                {word.split("").map((ch, i) => (
                  <motion.span
                    key={i}
                    initial={{ opacity: 0, y: 6 }}
                    animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 6 }}
                    transition={{ delay: 0.9 + (starts[w] + i) * 0.03, duration: 0.4 }}
                  >
                    {ch}
                  </motion.span>
                ))}
              </span>
            ))}
          </p>

          <motion.div
            className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row md:mt-12"
            initial={{ opacity: 0, y: 24 }}
            animate={show({ opacity: 1, y: 0 })}
            transition={{ duration: 1, delay: 1.5 }}
          >
            <GlassButton
              href="/play"
              gate
              variant="primary"
              size="lg"
              icon={<Sparkles className="h-4 w-4 text-gold" />}
              iconRight={<ArrowRight className="h-5 w-5" />}
              className="min-w-[17rem] shadow-[0_0_50px_-10px_rgba(233,177,210,.7)]"
            >
              {t.play}
            </GlassButton>
          </motion.div>
          <motion.a
            href="#featured"
            className="mt-5 inline-block font-condensed text-xs uppercase tracking-[0.3em] text-ivory/70 transition-colors hover:text-ivory"
            initial={{ opacity: 0 }}
            animate={show({ opacity: 1 })}
            transition={{ delay: 1.9 }}
          >
            {t.discover}
          </motion.a>
        </div>
      </div>

      <motion.a
        href="#featured"
        aria-label={t.scroll}
        className="absolute bottom-8 left-8 z-10 hidden h-12 w-12 items-center justify-center rounded-full border border-ivory/25 text-ivory/80 backdrop-blur-sm transition-colors hover:border-ivory/60 hover:text-ivory md:flex"
        initial={{ opacity: 0 }}
        animate={show({ opacity: 1, y: [0, 6, 0] })}
        transition={{ opacity: { delay: 2.1 }, y: { duration: 2.4, repeat: Infinity, ease: "easeInOut" } }}
      >
        <ArrowDown className="h-4 w-4" />
      </motion.a>
      <motion.div
        aria-hidden
        className="absolute bottom-6 left-1/2 z-10 hidden -translate-x-1/2 md:block"
        initial={{ opacity: 0, scale: 0.4 }}
        animate={show({ opacity: 1, scale: 1, rotate: 45 })}
        transition={{ delay: 2.3, duration: 1.2 }}
      >
        <Sparkle className="anim-twinkle h-7 w-7 text-ivory drop-shadow-[0_0_10px_rgba(233,177,210,.9)]" />
      </motion.div>
    </section>
  );
}
