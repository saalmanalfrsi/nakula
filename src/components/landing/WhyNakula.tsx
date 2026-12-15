"use client";

import { HeartHandshake, LockKeyhole, Smartphone, Sparkles } from "lucide-react";
import { useUid } from "@/components/art/useUid";
import { Reveal, StaggerText } from "@/components/ui/Reveal";
import { defineCopy, useCopy } from "@/lib/i18n";

const ICONS = [Smartphone, LockKeyhole, HeartHandshake, Sparkles];

const COPY = defineCopy({
  en: {
    eyebrow: "Why NAKULA",
    title: "No accounts. No downloads. No waiting.",
    lead: "The phone on the table, and the people around it.",
    features: [
      { title: "Built for one phone", body: "One device travels around the table. Nothing to install." },
      { title: "Private by design", body: "Secrets open with a hold and close before the phone moves on." },
      { title: "Made for the table", body: "Big cards and clear turns keep the game moving." },
      { title: "Your data stays here", body: "No sign up, no tracking, no ads." },
    ],
  },
  id: {
    eyebrow: "Kenapa NAKULA",
    title: "Tanpa akun. Tanpa unduh. Tanpa menunggu.",
    lead: "HP di atas meja, dan semua orang di sekitarnya.",
    features: [
      { title: "Untuk satu HP", body: "Satu perangkat berkeliling meja. Tidak perlu instal apa pun." },
      { title: "Privat sejak awal", body: "Rahasia terbuka dengan ditahan dan tertutup sebelum HP dioper." },
      { title: "Dibuat untuk berkumpul", body: "Kartu besar dan giliran jelas bikin game terus jalan." },
      { title: "Datamu tetap di sini", body: "Tanpa daftar, tanpa pelacakan, tanpa iklan." },
    ],
  },
});

function MoonGate() {
  const u = useUid();
  const id = (name: string) => `${u}${name}`;
  return (
    <svg viewBox="0 0 600 600" className="h-full w-full" aria-hidden>
      <defs>
        <clipPath id={id("window")}>
          <circle cx="300" cy="300" r="280" />
        </clipPath>
        <linearGradient id={id("sky")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1d1038" />
          <stop offset="0.7" stopColor="#6a3f8c" />
          <stop offset="1" stopColor="#c88abc" />
        </linearGradient>
        <radialGradient id={id("moon")} cx="0.45" cy="0.4" r="0.7">
          <stop offset="0" stopColor="#fff4f7" />
          <stop offset="1" stopColor="#efb8d3" />
        </radialGradient>
        <radialGradient id={id("halo")} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#f3b0d3" stopOpacity="0.5" />
          <stop offset="1" stopColor="#f3b0d3" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id("water")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4b2f7d" />
          <stop offset="1" stopColor="#100b20" />
        </linearGradient>
      </defs>
      <g clipPath={`url(#${id("window")})`}>
      <rect width="600" height="600" fill={`url(#${id("sky")})`} />
      <circle cx="300" cy="250" r="290" fill={`url(#${id("halo")})`} className="anim-glow" />
      <circle cx="300" cy="250" r="170" fill={`url(#${id("moon")})`} />
      <rect x="0" y="420" width="600" height="180" fill={`url(#${id("water")})`} />
      <g fill="#ffe3ef" opacity="0.5">
        <rect x="240" y="440" width="120" height="3" rx="1.5" className="anim-shimmer" />
        <rect x="262" y="462" width="76" height="3" rx="1.5" className="anim-shimmer" style={{ "--delay": "-1.5s" } as React.CSSProperties} />
        <rect x="280" y="486" width="40" height="3" rx="1.5" className="anim-shimmer" style={{ "--delay": "-3s" } as React.CSSProperties} />
      </g>
      <g fill="#1b1030">
        <path d="M168 196Q300 214 432 196L440 176Q300 192 160 176Z" />
        <path d="M150 172Q300 188 450 172L452 162Q300 178 148 162Z" />
        <rect x="186" y="230" width="228" height="16" />
        <rect x="294" y="204" width="12" height="28" />
        <path d="M210 214L226 214L232 424L204 424Z" />
        <path d="M374 214L390 214L396 424L368 424Z" />
      </g>
      <path d="M0 424C120 410 200 430 300 420C400 410 480 428 600 418L600 600L0 600Z" fill="#100b20" opacity="0.6" />
      </g>
      <circle cx="300" cy="300" r="284" fill="none" stroke="#E7C58A" strokeOpacity="0.6" strokeWidth="2" />
      <circle cx="300" cy="300" r="296" fill="none" stroke="#E7C58A" strokeOpacity="0.25" strokeWidth="1" />
    </svg>
  );
}

export function WhyNakula() {
  const t = useCopy(COPY);
  return (
    <section className="relative overflow-hidden bg-midnight py-20 sm:py-24 md:py-32">
      <div className="relative mx-auto max-w-7xl px-5 sm:px-10">
        <div className="grid items-center gap-14 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <Reveal>
              <p className="eyebrow mb-5">{t.eyebrow}</p>
            </Reveal>
            <StaggerText
              as="h2"
              text={t.title}
              className="block font-display text-[clamp(2rem,4.6vw,3.8rem)] font-semibold leading-[1.08] tracking-wide"
            />
            <Reveal delay={0.2}>
              <p className="lead mt-6 max-w-xl">{t.lead}</p>
            </Reveal>
          </div>
          <Reveal delay={0.1} className="relative mx-auto aspect-square w-full max-w-[460px]">
            <MoonGate />
          </Reveal>
        </div>

        <ul className="mt-14 grid gap-px overflow-hidden rounded-3xl border border-lavender/10 bg-lavender/10 sm:mt-20 sm:grid-cols-2 lg:grid-cols-4">
          {t.features.map((f, i) => {
            const Icon = ICONS[i];
            return (
              <Reveal as="li" key={i} delay={i * 0.08} className="group relative flex gap-4 bg-midnight p-5 transition-colors duration-500 hover:bg-plum sm:block sm:p-8">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-gold/30 bg-royal/40 text-gold transition-transform duration-500 group-hover:-translate-y-1 group-hover:rotate-6">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <div>
                  <h3 className="font-display text-xl text-ivory sm:mt-6">{f.title}</h3>
                  <p className="mt-1 text-[0.95rem] leading-relaxed text-haze sm:mt-3">{f.body}</p>
                </div>
              </Reveal>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
