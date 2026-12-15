"use client";

import { motion, useMotionValueEvent, useScroll } from "motion/react";
import { Home, Info, LayoutGrid, Sparkles, Trophy } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Wordmark } from "@/components/brand/Wordmark";
import { GlassButton } from "@/components/ui/GlassButton";
import { LangToggle } from "@/components/ui/LangToggle";
import { SoundToggle } from "@/components/ui/SoundToggle";
import { defineCopy, useCopy } from "@/lib/i18n";
import { playSound } from "@/lib/sound";

const COPY = defineCopy({
  en: { home: "Home", games: "Games", play: "Play", ranks: "Ranks", leaderboard: "Leaderboard", about: "About", playNow: "Play now", main: "Main", homeLabel: "NAKULA home" },
  id: { home: "Beranda", games: "Game", play: "Main", ranks: "Peringkat", leaderboard: "Peringkat", about: "Tentang", playNow: "Main", main: "Utama", homeLabel: "Beranda NAKULA" },
});

const isActive = (pathname: string, href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

/** Floating capsule nav. Desktop keeps every link on top; phones get a dock at the bottom. */
export function SiteNav() {
  const t = useCopy(COPY);
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, "change", (v) => setScrolled(v > 24));

  const links = [
    { href: "/", label: t.home },
    { href: "/games", label: t.games },
    { href: "/leaderboard", label: t.leaderboard },
    { href: "/about", label: t.about },
  ];

  return (
    <>
      <motion.header
        initial={{ y: -24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.8, delay: 0.15 }}
        className="pointer-events-none fixed inset-x-0 top-0 z-50 px-3 pt-[max(env(safe-area-inset-top),0.75rem)] sm:px-5 sm:pt-[max(env(safe-area-inset-top),1rem)]"
      >
        <div
          className={`float-bar pointer-events-auto mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 rounded-full pl-5 pr-2 transition-[box-shadow,transform] duration-500 md:h-16 md:pl-7 ${
            scrolled ? "shadow-[0_20px_50px_-20px_rgba(0,0,0,.95)]" : ""
          }`}
        >
          <Link href="/" aria-label={t.homeLabel} className="relative text-ivory transition-opacity hover:opacity-80" onClick={() => playSound("tap")}>
            <Wordmark className="h-[15px] w-auto md:h-[18px]" />
          </Link>

          <nav aria-label={t.main} className="hidden md:block">
            <ul className="flex items-center gap-1">
              {links.map((link) => {
                const active = isActive(pathname, link.href);
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      onClick={() => playSound("tap")}
                      aria-current={active ? "page" : undefined}
                      className={`relative block rounded-full px-2.5 py-2 font-display text-[0.92rem] tracking-wide transition-colors duration-300 lg:px-4 ${
                        active ? "text-ivory" : "text-ivory/65 hover:text-ivory"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="nav-pill"
                          className="absolute inset-0 -z-10 rounded-full border border-blush/30 bg-gradient-to-b from-mystic/50 to-royal/60"
                          transition={{ type: "spring", stiffness: 380, damping: 32 }}
                        />
                      )}
                      {link.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <LangToggle />
            <SoundToggle className="!h-10 !min-h-10 !w-10" />
            <GlassButton href="/play" gate variant="primary" size="sm" icon={<Sparkles className="h-4 w-4" />} className="hidden max-lg:gap-0 md:inline-flex">
              {/* Tablets only have room for the icon; the label stays for screen readers. */}
              <span className="sr-only lg:not-sr-only lg:whitespace-nowrap">{t.playNow}</span>
            </GlassButton>
          </div>
        </div>
      </motion.header>

      <MobileDock pathname={pathname} />
    </>
  );
}

function MobileDock({ pathname }: { pathname: string }) {
  const t = useCopy(COPY);
  const items = [
    { href: "/", label: t.home, icon: Home },
    { href: "/games", label: t.games, icon: LayoutGrid },
    { href: "/play", label: t.play, icon: Sparkles, center: true },
    { href: "/leaderboard", label: t.ranks, icon: Trophy },
    { href: "/about", label: t.about, icon: Info },
  ];
  return (
    <motion.nav
      aria-label={t.main}
      initial={{ y: 40, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.7, delay: 0.3 }}
      className="pointer-events-none fixed inset-x-0 bottom-0 z-50 px-3 pb-[max(env(safe-area-inset-bottom),0.75rem)] md:hidden"
    >
      <ul className="float-bar pointer-events-auto mx-auto grid h-16 max-w-md grid-cols-5 items-center rounded-[26px] px-1.5">
        {items.map(({ href, label, icon: Icon, center }) => {
          const active = isActive(pathname, href);
          if (center) {
            return (
              <li key={href} className="flex justify-center">
                <Link
                  href={href}
                  onClick={() => playSound("select")}
                  aria-current={active ? "page" : undefined}
                  className="group -mt-7 flex flex-col items-center gap-1"
                >
                  <span
                    className={`flex h-14 w-14 items-center justify-center rounded-full border border-ivory/40 bg-gradient-to-b from-[#9a6ad8] to-[#3d2468] shadow-[0_10px_30px_-6px_rgba(233,177,210,.75),inset_0_1px_0_rgba(255,255,255,.35)] transition-transform duration-300 group-active:scale-95 ${
                      active ? "ring-2 ring-blush/70 ring-offset-2 ring-offset-midnight" : ""
                    }`}
                  >
                    <Icon className="h-6 w-6 text-ivory" aria-hidden />
                  </span>
                  <span className={`font-condensed text-[0.62rem] font-semibold uppercase tracking-[0.16em] ${active ? "text-ivory" : "text-haze"}`}>{label}</span>
                </Link>
              </li>
            );
          }
          return (
            <li key={href} className="flex justify-center">
              <Link
                href={href}
                onClick={() => playSound("tap")}
                aria-current={active ? "page" : undefined}
                className={`relative flex h-14 w-full flex-col items-center justify-center gap-1 rounded-2xl transition-colors duration-300 ${active ? "text-ivory" : "text-haze"}`}
              >
                {active && (
                  <motion.span
                    layoutId="dock-pill"
                    className="absolute inset-x-1 inset-y-1 -z-10 rounded-2xl bg-gradient-to-b from-mystic/45 to-royal/50"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                )}
                <Icon className={`h-5 w-5 ${active ? "text-blush" : ""}`} aria-hidden />
                <span className="max-w-full truncate px-0.5 font-condensed text-[0.62rem] font-semibold uppercase tracking-[0.12em]">{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </motion.nav>
  );
}
