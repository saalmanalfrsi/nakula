"use client";

import { PlateButton } from "@/components/ui/PlateButton";
import { Fox } from "@/components/valley/Fox";
import { STRIPS } from "@/components/valley/tiles";
import { defineCopy, useCopy } from "@/lib/i18n";

const COPY = defineCopy({
  en: { title: "Lost in the mist", home: "Back home" },
  id: { title: "Tersesat di kabut", home: "Ke beranda" },
});

export function NotFoundBody() {
  const t = useCopy(COPY);
  return (
    <main className="lost">
      <div aria-hidden className="lost-ground !h-[46svh]" style={{ backgroundImage: STRIPS.pines }} />
      <div aria-hidden className="lost-mist bottom-[30svh]" />
      <div aria-hidden className="lost-ground" style={{ backgroundImage: STRIPS.road }} />
      <Fox className="lost-fox" />
      <div aria-hidden className="lost-mist bottom-[2svh] [animation-delay:-9s]" />
      <h1 className="relative text-balance font-display text-[clamp(2.8rem,12vw,6.5rem)] leading-none text-washi">{t.title}</h1>
      <PlateButton href="/" variant="primary" size="lg" className="relative mt-8">
        {t.home}
      </PlateButton>
    </main>
  );
}
