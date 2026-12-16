"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Wordmark } from "@/components/brand/Wordmark";
import { LangToggle } from "@/components/ui/LangToggle";
import { SoundToggle } from "@/components/ui/SoundToggle";
import { defineCopy, useCopy } from "@/lib/i18n";
import { playSound } from "@/lib/sound";

const COPY = defineCopy({
  en: { home: "Home", play: "Play", ranks: "Winners", about: "About", main: "Main", homeLabel: "NAKULA home" },
  id: { home: "Beranda", play: "Main", ranks: "Juara", about: "Tentang", main: "Utama", homeLabel: "Beranda NAKULA" },
});

const isActive = (pathname: string, href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

function Tab({ href, label, active, group, className }: { href: string; label: string; active: boolean; group: string; className: string }) {
  return (
    <Link
      href={href}
      onClick={() => playSound("tap")}
      aria-current={active ? "page" : undefined}
      className={`relative flex items-center justify-center font-display transition-colors duration-300 ${active ? "text-washi" : "text-haze hover:text-washi"} ${className}`}
    >
      {label}
      {active && <motion.span layoutId={group} className="absolute inset-x-3 bottom-1.5 h-[3px] bg-shu" transition={{ type: "spring", stiffness: 380, damping: 30 }} />}
    </Link>
  );
}

/** Floating beam nav. Wide screens keep every link on top; phones get a dock at the bottom. */
export function SiteNav() {
  const t = useCopy(COPY);
  const pathname = usePathname();
  const links = [
    { href: "/play", label: t.play },
    { href: "/leaderboard", label: t.ranks },
    { href: "/about", label: t.about },
  ];

  return (
    <>
      <header className="pointer-events-none fixed inset-x-0 top-0 z-50 px-3 pt-[max(env(safe-area-inset-top),0.75rem)] sm:px-5 sm:pt-[max(env(safe-area-inset-top),1rem)]">
        <div className="float-bar pointer-events-auto mx-auto flex h-14 max-w-3xl items-center justify-between gap-3 pl-5 pr-2 md:pl-7">
          <Link href="/" aria-label={t.homeLabel} className="text-washi transition-opacity hover:opacity-80" onClick={() => playSound("tap")}>
            <Wordmark className="h-[15px] w-auto md:h-[17px]" />
          </Link>
          <nav aria-label={t.main} className="hidden md:block">
            <ul className="flex items-center">
              {links.map((l) => (
                <li key={l.href}>
                  <Tab {...l} active={isActive(pathname, l.href)} group="nav-mark" className="h-12 px-4 text-[1.05rem]" />
                </li>
              ))}
            </ul>
          </nav>
          <div className="flex items-center gap-1">
            <LangToggle />
            <SoundToggle className="!h-10 !min-h-10 !w-10" />
          </div>
        </div>
      </header>

      <nav aria-label={t.main} className="pointer-events-none fixed inset-x-0 bottom-0 z-50 px-3 pb-[max(env(safe-area-inset-bottom),0.75rem)] md:hidden">
        <ul className="float-bar pointer-events-auto mx-auto grid h-14 max-w-md grid-cols-4 px-1.5">
          {[{ href: "/", label: t.home }, ...links].map((l) => (
            <li key={l.href} className="flex">
              <Tab {...l} active={isActive(pathname, l.href)} group="dock-mark" className="w-full text-[0.95rem]" />
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
