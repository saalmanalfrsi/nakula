"use client";

import { AnimatePresence, motion } from "motion/react";
import { Check, Flame, Share2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { GlassButton } from "@/components/ui/GlassButton";
import { Reveal } from "@/components/ui/Reveal";
import { defineCopy, useCopy } from "@/lib/i18n";
import { mulberry32 } from "@/lib/random";
import { readJSON, writeJSON } from "@/lib/storage";
import { playSound } from "@/lib/sound";
import { useHistory } from "@/lib/stats";
import { SectionHeading } from "./SectionHeading";

function Lantern({ size = 1, glow = 1 }: { size?: number; glow?: number }) {
  return (
    <span className="relative block" style={{ width: 26 * size, height: 34 * size }}>
      <span
        className="absolute -inset-4 rounded-full"
        style={{ background: `radial-gradient(circle, rgba(255,190,110,${0.55 * glow}), transparent 70%)` }}
      />
      <span
        className="absolute inset-0 rounded-[40%_40%_30%_30%]"
        style={{ background: "linear-gradient(180deg,#ffe2a8,#ff9b57 70%,#e0703a)", boxShadow: "inset 0 -6px 10px rgba(160,60,20,.45)" }}
      />
      <span className="absolute inset-x-[22%] bottom-[-3px] h-[4px] rounded-full bg-[#7a3a20]" />
    </span>
  );
}

const COPY = defineCopy({
  en: {
    eyebrow: "Community",
    title: "Gather your circle",
    lead: "Release a lantern for every friend you want at the next game.",
    release: "Release a lantern",
    copied: "Link copied",
    share: "Share NAKULA",
    shareText: "A fantasy party game platform for one phone.",
    lit: "Lanterns lit here",
    games: "Games on this device",
  },
  id: {
    eyebrow: "Komunitas",
    title: "Kumpulkan teman",
    lead: "Terbangkan satu lentera untuk tiap teman yang kamu ajak main berikutnya.",
    release: "Terbangkan lentera",
    copied: "Tautan disalin",
    share: "Bagikan NAKULA",
    shareText: "Platform party game fantasi untuk satu HP.",
    lit: "Lentera menyala",
    games: "Game di perangkat ini",
  },
});

const rng = mulberry32(17);
const AMBIENT = Array.from({ length: 16 }, () => ({
  left: rng() * 100,
  size: 0.45 + rng() * 0.7,
  dur: 16 + rng() * 18,
  delay: -rng() * 30,
  sway: (rng() - 0.5) * 120,
}));

export function Community() {
  const t = useCopy(COPY);
  const history = useHistory();
  const [released, setReleased] = useState<number | null>(null);
  const [flying, setFlying] = useState<{ id: number; x: number }[]>([]);
  const [copied, setCopied] = useState(false);
  const counter = useRef(0);

  useEffect(() => {
    // Read the saved count after mount; storage is not available on the server.
    const saved = readJSON<number>("lanterns", 0);
    const t = setTimeout(() => setReleased(saved), 0);
    return () => clearTimeout(t);
  }, []);

  const release = () => {
    playSound("lantern");
    const id = ++counter.current;
    const x = 35 + Math.random() * 30;
    setFlying((f) => [...f, { id, x }]);
    setReleased((n) => {
      const next = (n ?? 0) + 1;
      writeJSON("lanterns", next);
      return next;
    });
    setTimeout(() => setFlying((f) => f.filter((l) => l.id !== id)), 7000);
  };

  const share = async () => {
    const url = "https://nakula.vercel.app";
    try {
      if (navigator.share) {
        await navigator.share({ title: "NAKULA", text: t.shareText, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // The user closed the share sheet.
    }
  };

  const total = history.length + (released ?? 0);

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-midnight via-[#33205a] to-midnight py-24 sm:py-32 md:py-44">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        {AMBIENT.map((l, i) => (
          <span
            key={i}
            className="anim-rise absolute bottom-[-60px]"
            style={
              {
                left: `${l.left}%`,
                "--dur": `${l.dur}s`,
                "--delay": `${l.delay}s`,
                "--sway": `${l.sway}px`,
                opacity: 0,
              } as React.CSSProperties
            }
          >
            <Lantern size={l.size} glow={0.8} />
          </span>
        ))}
      </div>
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <AnimatePresence>
          {flying.map((l) => (
            <motion.span
              key={l.id}
              className="absolute bottom-24"
              style={{ left: `${l.x}%` }}
              initial={{ y: 0, opacity: 0, scale: 0.6 }}
              animate={{ y: -900, opacity: [0, 1, 1, 0], scale: 1, x: [0, 30, -20, 10] }}
              exit={{ opacity: 0 }}
              transition={{ duration: 7, ease: "easeOut" }}
            >
              <Lantern size={1.4} glow={1.2} />
            </motion.span>
          ))}
        </AnimatePresence>
      </div>

      <div className="relative mx-auto max-w-4xl px-6 text-center sm:px-10">
        <SectionHeading eyebrow={t.eyebrow} title={t.title} lead={t.lead} align="center" />
        <Reveal delay={0.2} className="mt-12 flex flex-wrap items-center justify-center gap-3">
          <GlassButton variant="primary" size="lg" sound={false} icon={<Flame className="h-4 w-4 text-gold" />} onClick={release}>
            {t.release}
          </GlassButton>
          <GlassButton variant="ghost" size="lg" icon={copied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />} onClick={share}>
            {copied ? t.copied : t.share}
          </GlassButton>
        </Reveal>
        <Reveal delay={0.3}>
          <dl className="mx-auto mt-14 grid max-w-xl grid-cols-2 divide-x divide-lavender/15 rounded-3xl border border-lavender/15 bg-ink/30 py-6 backdrop-blur-md">
            <div>
              <dt className="px-2 text-xs uppercase tracking-[0.2em] text-dusk sm:tracking-[0.25em]">{t.lit}</dt>
              <dd className="mt-2 font-display text-4xl text-gold tabular-nums">{released === null ? "·" : total}</dd>
            </div>
            <div>
              <dt className="px-2 text-xs uppercase tracking-[0.2em] text-dusk sm:tracking-[0.25em]">{t.games}</dt>
              <dd className="mt-2 font-display text-4xl text-ivory tabular-nums">{history.length}</dd>
            </div>
          </dl>
        </Reveal>
      </div>
    </section>
  );
}
