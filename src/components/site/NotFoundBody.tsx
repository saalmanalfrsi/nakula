"use client";

import { Compass, Home } from "lucide-react";
import { GlassButton } from "@/components/ui/GlassButton";
import { defineCopy, useCopy } from "@/lib/i18n";

const COPY = defineCopy({
  en: { title: "Lost in the mist", lead: "This path leads nowhere.", home: "Back home", games: "Explore games" },
  id: { title: "Tersesat di kabut", lead: "Halaman ini tidak ditemukan.", home: "Ke beranda", games: "Lihat game" },
});

export function NotFoundBody() {
  const t = useCopy(COPY);
  return (
    <>
      <p className="eyebrow mt-10">404</p>
      <h1 className="title-xl mt-4">{t.title}</h1>
      <p className="lead mx-auto mt-5 max-w-md">{t.lead}</p>
      <div className="mt-10 flex flex-wrap justify-center gap-3">
        <GlassButton href="/" variant="primary" size="lg" icon={<Home className="h-4 w-4" />}>
          {t.home}
        </GlassButton>
        <GlassButton href="/games" variant="secondary" size="lg" icon={<Compass className="h-4 w-4" />}>
          {t.games}
        </GlassButton>
      </div>
    </>
  );
}
