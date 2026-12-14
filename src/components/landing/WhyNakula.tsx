import { HeartHandshake, LockKeyhole, Smartphone, Sparkles } from "lucide-react";
import { Reveal, StaggerText } from "@/components/ui/Reveal";

const FEATURES = [
  {
    icon: Smartphone,
    title: "Built for one phone",
    body: "Every game runs on a single device that travels around the table. Nobody needs to install anything.",
  },
  {
    icon: LockKeyhole,
    title: "Private by design",
    body: "Secret screens open only after a deliberate hold and close before the phone moves on.",
  },
  {
    icon: HeartHandshake,
    title: "Made for the table",
    body: "Big cards, clear turns and gentle timers keep the game moving while friends talk, laugh and accuse.",
  },
  {
    icon: Sparkles,
    title: "Your data stays here",
    body: "Names, stats and settings live on this device only. No sign up, no tracking, no ads.",
  },
];

function MoonGate() {
  return (
    <svg viewBox="0 0 600 600" className="h-full w-full" aria-hidden>
      <defs>
        <clipPath id="why-window">
          <circle cx="300" cy="300" r="280" />
        </clipPath>
        <linearGradient id="why-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1d1038" />
          <stop offset="0.7" stopColor="#6a3f8c" />
          <stop offset="1" stopColor="#c88abc" />
        </linearGradient>
        <radialGradient id="why-moon" cx="0.45" cy="0.4" r="0.7">
          <stop offset="0" stopColor="#fff4f7" />
          <stop offset="1" stopColor="#efb8d3" />
        </radialGradient>
        <radialGradient id="why-halo" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#f3b0d3" stopOpacity="0.5" />
          <stop offset="1" stopColor="#f3b0d3" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="why-water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4b2f7d" />
          <stop offset="1" stopColor="#100b20" />
        </linearGradient>
      </defs>
      <g clipPath="url(#why-window)">
      <rect width="600" height="600" fill="url(#why-sky)" />
      <circle cx="300" cy="250" r="290" fill="url(#why-halo)" className="anim-glow" />
      <circle cx="300" cy="250" r="170" fill="url(#why-moon)" />
      <rect x="0" y="420" width="600" height="180" fill="url(#why-water)" />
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
  return (
    <section className="relative overflow-hidden bg-midnight py-24 md:py-32">
      <div className="relative mx-auto max-w-7xl px-6 sm:px-10">
        <div className="grid items-center gap-14 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <Reveal>
              <p className="eyebrow mb-5">Why NAKULA</p>
            </Reveal>
            <StaggerText
              as="h2"
              text="No accounts. No downloads. No waiting for everyone to join."
              className="block font-display text-[clamp(2rem,4.6vw,3.8rem)] font-semibold leading-[1.08] tracking-wide"
            />
            <Reveal delay={0.2}>
              <p className="lead mt-6 max-w-xl">
                Most party apps ask every guest to grab a phone, find the room code and wait. NAKULA keeps the night in one
                place: the phone on the table, and the people around it.
              </p>
            </Reveal>
          </div>
          <Reveal delay={0.1} className="relative mx-auto aspect-square w-full max-w-[460px]">
            <MoonGate />
          </Reveal>
        </div>

        <ul className="mt-20 grid gap-px overflow-hidden rounded-3xl border border-lavender/10 bg-lavender/10 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f, i) => (
            <Reveal as="li" key={f.title} delay={i * 0.08} className="group relative bg-midnight p-8 transition-colors duration-500 hover:bg-plum">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-gold/30 bg-royal/40 text-gold transition-transform duration-500 group-hover:-translate-y-1 group-hover:rotate-6">
                <f.icon className="h-5 w-5" aria-hidden />
              </span>
              <h3 className="mt-6 font-display text-xl text-ivory">{f.title}</h3>
              <p className="mt-3 text-[0.95rem] leading-relaxed text-haze">{f.body}</p>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
