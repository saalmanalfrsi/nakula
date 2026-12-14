import Link from "next/link";
import { Wordmark } from "@/components/brand/Wordmark";
import { Fireflies } from "@/components/art/Atmosphere";
import { GAMES } from "@/lib/games/registry";

export const REPO_URL = "https://github.com/saalmanalfrsi/nakula";

export function SiteFooter() {
  return (
    <footer className="relative overflow-hidden bg-midnight pt-40">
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
        <div className="grid gap-12 border-b border-lavender/10 pb-12 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Wordmark className="h-7 w-auto text-ivory" />
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-haze">
              Fantasy party games for friends who share a phone. No accounts, no downloads, just a table and good company.
            </p>
          </div>
          <FooterColumn
            title="Play"
            links={[{ href: "/play", label: "Dashboard" }, ...GAMES.map((g) => ({ href: g.href, label: g.title }))]}
          />
          <FooterColumn
            title="Explore"
            links={[
              { href: "/games", label: "Game library" },
              { href: "/leaderboard", label: "Leaderboard" },
              { href: "/about", label: "About NAKULA" },
            ]}
          />
          <FooterColumn
            title="Project"
            links={[
              { href: REPO_URL, label: "Source code", external: true },
              { href: "/about#privacy", label: "Privacy" },
            ]}
          />
        </div>
        <div className="flex flex-col items-start justify-between gap-3 pt-8 text-xs text-dusk sm:flex-row sm:items-center">
          <p>© 2026 NAKULA. All artwork is original.</p>
          <p className="font-condensed uppercase tracking-[0.3em]">One phone. Many friends.</p>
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
