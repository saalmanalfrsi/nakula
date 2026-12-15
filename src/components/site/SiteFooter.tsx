"use client";

import Link from "next/link";
import { Wordmark } from "@/components/brand/Wordmark";
import { Fireflies } from "@/components/art/Atmosphere";
import { useGames } from "@/lib/games/useGames";
import { defineCopy, useCopy } from "@/lib/i18n";

export const REPO_URL = "https://github.com/saalmanalfrsi/nakula";

const COPY = defineCopy({
  en: {
    about: "Party games for friends who share one phone.",
    play: "Play",
    dashboard: "Dashboard",
    explore: "Explore",
    library: "Game library",
    leaderboard: "Leaderboard",
    aboutLink: "About",
    project: "Project",
    source: "Source code",
    privacy: "Privacy",
    rights: "© 2026 NAKULA. Original artwork.",
    motto: "One phone. Many friends.",
  },
  id: {
    about: "Game pesta untuk teman yang berbagi satu HP.",
    play: "Main",
    dashboard: "Dasbor",
    explore: "Jelajahi",
    library: "Daftar game",
    leaderboard: "Peringkat",
    aboutLink: "Tentang",
    project: "Proyek",
    source: "Kode sumber",
    privacy: "Privasi",
    rights: "© 2026 NAKULA. Karya orisinal.",
    motto: "Satu HP. Banyak teman.",
  },
});

export function SiteFooter() {
  const t = useCopy(COPY);
  const games = useGames();
  return (
    <footer className="relative overflow-hidden bg-midnight pb-28 pt-40 md:pb-0">
      {/* Layered ridge silhouettes */}
      <svg aria-hidden viewBox="0 0 1600 260" preserveAspectRatio="none" className="absolute inset-x-0 top-0 h-44 w-full">
        <defs>
          <linearGradient id="footer-ridge-a" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#2a1c48" />
            <stop offset="1" stopColor="#100b20" />
          </linearGradient>
        </defs>
        <path d="M0 150L120 120L210 136L320 90L420 118L520 70L610 104L720 84L840 120L960 80L1060 112L1180 60L1280 100L1400 84L1500 118L1600 96L1600 260L0 260Z" fill="#1d1336" />
        <path d="M0 190L140 160L260 176L380 140L500 170L640 130L760 168L900 150L1020 176L1160 138L1300 170L1440 150L1600 172L1600 260L0 260Z" fill="url(#footer-ridge-a)" />
        <g fill="#2a1c48">
          <path d="M1186 60L1180 40L1174 60Z" />
          <rect x="1170" y="60" width="20" height="10" />
          <path d="M1162 60Q1180 52 1198 60L1192 54L1168 54Z" />
        </g>
      </svg>
      <Fireflies count={10} seed={44} className="top-10 h-56" />

      <div className="relative mx-auto max-w-7xl px-6 pb-10 sm:px-10">
        <div className="grid grid-cols-2 gap-10 border-b border-lavender/10 pb-12 md:grid-cols-[1.4fr_1fr_1fr_1fr] md:gap-12">
          <div className="col-span-2 md:col-span-1">
            <Wordmark className="h-7 w-auto text-ivory" />
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-haze">{t.about}</p>
          </div>
          <FooterColumn title={t.play} links={[{ href: "/play", label: t.dashboard }, ...games.map((g) => ({ href: g.href, label: g.title }))]} />
          <FooterColumn
            title={t.explore}
            links={[
              { href: "/games", label: t.library },
              { href: "/leaderboard", label: t.leaderboard },
              { href: "/about", label: t.aboutLink },
            ]}
          />
          <FooterColumn
            title={t.project}
            links={[
              { href: REPO_URL, label: t.source, external: true },
              { href: "/about#privacy", label: t.privacy },
            ]}
          />
        </div>
        <div className="flex flex-col items-start justify-between gap-3 pt-8 text-xs text-dusk sm:flex-row sm:items-center">
          <p>{t.rights}</p>
          <p className="font-condensed uppercase tracking-[0.3em]">{t.motto}</p>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({ title, links }: { title: string; links: { href: string; label: string; external?: boolean }[] }) {
  return (
    <div>
      <p className="eyebrow mb-4 text-gold">{title}</p>
      <ul className="space-y-2.5">
        {links.map((l) => (
          <li key={l.href + l.label}>
            {l.external ? (
              <a href={l.href} target="_blank" rel="noreferrer" className="text-sm text-haze transition-colors hover:text-ivory">
                {l.label}
              </a>
            ) : (
              <Link href={l.href} className="text-sm text-haze transition-colors hover:text-ivory">
                {l.label}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
