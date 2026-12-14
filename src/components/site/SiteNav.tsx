"use client";

import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import { Menu, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useState } from "react";
import { Wordmark } from "@/components/brand/Wordmark";
import { GlassButton } from "@/components/ui/GlassButton";
import { SoundToggle } from "@/components/ui/SoundToggle";
import { Petals } from "@/components/art/Atmosphere";
import { playSound } from "@/lib/sound";

export const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/games", label: "Games" },
  { href: "/leaderboard", label: "Leaderboard" },
  { href: "/about", label: "About" },
];

export function SiteNav() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, "change", (v) => setScrolled(v > 40));

  // Close the menu whenever this page is hidden or the route changes.
  useLayoutEffect(() => () => setOpen(false), [pathname]);

  return (
    <>
      <motion.header
        initial={{ y: -30, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 1, delay: 0.2 }}
        className="pt-safe fixed inset-x-0 top-0 z-50"
      >
        <div
          className={`mx-auto flex items-center justify-between gap-6 px-5 transition-all duration-500 sm:px-8 lg:px-12 ${
            scrolled ? "h-16 border-b border-lavender/10 bg-midnight/70 backdrop-blur-xl" : "h-20 md:h-24"
          }`}
        >
          <Link href="/" aria-label="NAKULA home" className="relative z-10 text-ivory transition-opacity hover:opacity-80">
            <Wordmark className={`w-auto transition-all duration-500 ${scrolled ? "h-[18px]" : "h-[20px] md:h-[24px]"}`} />
          </Link>

          <nav aria-label="Main" className="hidden md:block">
            <ul className="relative flex items-center gap-2 lg:gap-6">
              {NAV_LINKS.map((link) => {
                const active = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
                return (
                  <li key={link.href} className="relative">
                    <Link
                      href={link.href}
                      onClick={() => playSound("tap")}
                      className={`relative block px-4 py-2 font-display text-[0.95rem] tracking-wide transition-colors duration-300 ${
                        active ? "text-ivory" : "text-ivory/70 hover:text-ivory"
                      }`}
                      aria-current={active ? "page" : undefined}
                    >
                      {link.label}
                      {active && (
                        <motion.span
                          layoutId="nav-underline"
                          className="absolute inset-x-3 -bottom-0.5 flex items-center justify-center"
                          transition={{ type: "spring", stiffness: 380, damping: 32 }}
                        >
                          <span className="h-px w-full bg-gradient-to-r from-transparent via-blush to-transparent" />
                          <span className="absolute h-1.5 w-1.5 rotate-45 bg-ivory shadow-[0_0_10px_2px_rgba(233,177,210,.8)]" />
                        </motion.span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="relative z-10 flex items-center gap-2 sm:gap-3">
            <SoundToggle className="hidden sm:inline-flex" />
            <GlassButton href="/play" variant="primary" size="sm" icon={<Sparkles className="h-4 w-4" />} className="hidden sm:inline-flex">
              Play Now
            </GlassButton>
            <button
              type="button"
              className="glass-btn glass-btn--ghost glass-btn--icon md:hidden"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              onClick={() => {
                playSound("tap");
                setOpen((o) => !o);
              }}
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </motion.header>

      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-40 overflow-hidden bg-gradient-to-b from-plum via-royal/95 to-midnight md:hidden"
            initial={{ clipPath: "circle(0% at 92% 4%)" }}
            animate={{ clipPath: "circle(150% at 92% 4%)" }}
            exit={{ clipPath: "circle(0% at 92% 4%)" }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          >
            <Petals count={10} seed={21} />
            <nav aria-label="Mobile" className="flex h-full flex-col justify-center px-8">
              <ul className="space-y-2">
                {NAV_LINKS.map((link, i) => (
                  <motion.li
                    key={link.href}
                    initial={{ x: -30, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ delay: 0.15 + i * 0.07 }}
                  >
                    <Link
                      href={link.href}
                      onClick={() => {
                        playSound("tap");
                        setOpen(false);
                      }}
                      className="flex items-baseline gap-4 py-2 font-display text-4xl text-ivory"
                    >
                      <span className="font-condensed text-sm tracking-[0.3em] text-blush">0{i + 1}</span>
                      {link.label}
                    </Link>
                  </motion.li>
                ))}
              </ul>
              <motion.div
                className="mt-12 flex items-center gap-3"
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.5 }}
              >
                <GlassButton href="/play" variant="primary" size="lg" icon={<Sparkles className="h-4 w-4" />} onClick={() => setOpen(false)}>
                  Play Now
                </GlassButton>
                <SoundToggle />
              </motion.div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
