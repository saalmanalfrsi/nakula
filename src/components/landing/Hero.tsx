"use client";

import { HeroScene } from "@/components/art/HeroScene";
import { RisingWordmark } from "@/components/brand/Wordmark";
import { Fox } from "@/components/valley/Fox";
import { PlateButton } from "@/components/ui/PlateButton";
import { defineCopy, useCopy } from "@/lib/i18n";

const COPY = defineCopy({
  en: { play: "Play" },
  id: { play: "Main" },
});

export function Hero() {
  const t = useCopy(COPY);
  return (
    <section aria-label="NAKULA" className="valley-hero relative h-[100svh] min-h-[340px] portrait:min-h-[540px] overflow-hidden bg-[#21113c]">
      <h1 className="sr-only">NAKULA</h1>
      <HeroScene>
        <div className="hero-name text-washi">
          <RisingWordmark className="h-auto w-full overflow-visible drop-shadow-[0_4px_18px_rgba(40,10,70,.45)]" />
        </div>
      </HeroScene>
      <Fox className="hero-fox pointer-events-none" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-midnight to-transparent" />
      <div className="absolute inset-x-0 bottom-[calc(max(env(safe-area-inset-bottom),0.75rem)+6.5rem)] z-10 flex justify-center md:bottom-[9svh]">
        <div className="hero-in" style={{ "--at": "1.5s" } as React.CSSProperties}>
          <PlateButton href="/play" gate variant="primary" size="lg" className="min-w-[15rem] !min-h-16 !text-2xl">
            {t.play}
          </PlateButton>
        </div>
      </div>
    </section>
  );
}
