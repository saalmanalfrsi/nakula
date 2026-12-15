"use client";

import { motion } from "motion/react";
import { ArrowRight, EyeOff, Globe2, Hand, HardDrive, Lock, Package, Play, Sparkles, Smartphone } from "lucide-react";
import Link from "next/link";
import { GameArt } from "@/components/art/GameArt";
import { Ornament } from "@/components/art/Atmosphere";
import { PageBanner } from "@/components/site/PageBanner";
import { GlassButton } from "@/components/ui/GlassButton";
import { Reveal } from "@/components/ui/Reveal";
import { defineCopy, useCopy } from "@/lib/i18n";
import { useGames } from "@/lib/games/useGames";

const PRIVACY_ICONS = [Smartphone, Hand, Lock, EyeOff, HardDrive];
const ROADMAP_ICONS = [Globe2, Package, Sparkles];

const COPY = defineCopy({
  en: {
    eyebrow: "About NAKULA",
    title: "A shrine for game night",
    lead: "Party games the whole table plays on one phone. No downloads, no accounts.",
    ideaEyebrow: "Our idea",
    idea: "One phone in the middle of the table, not a screen for everyone.",
    ideaBody: "NAKULA deals the cards, keeps the secrets and counts the points, then hands each player a private moment before moving on.",
    privacyEyebrow: "Privacy on a shared phone",
    privacyTitle: "How secrets stay secret",
    privacy: [
      { title: "Named handovers", body: "Each secret starts with a screen naming who holds the phone." },
      { title: "Press and hold", body: "A stray tap never reveals anything." },
      { title: "Never on public screens", body: "Roles, keys and words stay out of shared screens." },
      { title: "Closes on its own", body: "Lock the phone and an open secret closes." },
      { title: "Stays on this device", body: "No accounts, no servers. Everything lives in this browser." },
    ],
    gamesEyebrow: "The games",
    gamesTitle: "Four originals, all playable",
    nextEyebrow: "What comes next",
    nextTitle: "On the horizon",
    planned: "Planned",
    roadmap: [
      { title: "Online rooms", body: "Play across several phones." },
      { title: "Custom word packs", body: "Write your own decks." },
      { title: "New games", body: "More originals for the shrine." },
    ],
    closing: "Every illustration, word list and sound was made for NAKULA.",
    start: "Start playing",
  },
  id: {
    eyebrow: "Tentang NAKULA",
    title: "Kuil untuk malam main",
    lead: "Party game yang dimainkan bersama di satu HP. Tanpa unduh, tanpa akun.",
    ideaEyebrow: "Ide kami",
    idea: "Satu HP di tengah meja, bukan layar untuk tiap orang.",
    ideaBody: "NAKULA membagikan kartu, menjaga rahasia dan menghitung poin, lalu memberi tiap pemain momen pribadinya sebelum lanjut.",
    privacyEyebrow: "Privasi di HP bersama",
    privacyTitle: "Cara rahasia tetap rahasia",
    privacy: [
      { title: "Serah terima bernama", body: "Tiap rahasia diawali layar yang menyebut siapa yang memegang HP." },
      { title: "Tekan dan tahan", body: "Ketukan tak sengaja tidak membuka apa pun." },
      { title: "Tidak di layar umum", body: "Peran, kunci dan kata tidak muncul di layar bersama." },
      { title: "Tertutup sendiri", body: "Kunci HP dan rahasia yang terbuka akan tertutup." },
      { title: "Tersimpan di perangkat ini", body: "Tanpa akun, tanpa server. Semua ada di browser ini." },
    ],
    gamesEyebrow: "Game",
    gamesTitle: "Empat game orisinal, siap dimainkan",
    nextEyebrow: "Berikutnya",
    nextTitle: "Segera hadir",
    planned: "Rencana",
    roadmap: [
      { title: "Ruang online", body: "Main dari beberapa HP." },
      { title: "Paket kata sendiri", body: "Tulis kumpulan katamu sendiri." },
      { title: "Game baru", body: "Lebih banyak game orisinal." },
    ],
    closing: "Setiap ilustrasi, daftar kata dan suara dibuat khusus untuk NAKULA.",
    start: "Mulai main",
  },
});

export function About() {
  const t = useCopy(COPY);
  const games = useGames();
  return (
    <>
      <PageBanner eyebrow={t.eyebrow} title={t.title} lead={t.lead} mood="dawn" />

      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-10 sm:py-24">
        <div className="grid gap-8 md:grid-cols-[1fr_1.1fr] md:gap-20">
          <Reveal>
            <p className="eyebrow">{t.ideaEyebrow}</p>
            <h2 className="title-lg mt-4 text-balance">{t.idea}</h2>
          </Reveal>
          <Reveal delay={0.1} className="self-end text-[1.05rem] leading-relaxed text-haze">
            <p>{t.ideaBody}</p>
          </Reveal>
        </div>
      </section>

      <section id="privacy" className="relative scroll-mt-24 overflow-hidden border-y border-lavender/10 bg-[radial-gradient(90%_120%_at_100%_0%,#39235C,#100B20_70%)] py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-5 sm:px-10">
          <Reveal>
            <p className="eyebrow">{t.privacyEyebrow}</p>
            <h2 className="title-lg mt-4 max-w-2xl">{t.privacyTitle}</h2>
          </Reveal>
          <div className="mt-10 grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
            {t.privacy.map((p, i) => {
              const Icon = PRIVACY_ICONS[i];
              return (
                <Reveal key={i} delay={i * 0.06} className="panel flex gap-4 rounded-3xl p-5 sm:block sm:p-6">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-blush/30 bg-blush/10 text-blush">
                    <Icon className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="font-display text-xl text-ivory sm:mt-4">{p.title}</h3>
                    <p className="mt-1 text-sm text-haze sm:mt-2">{p.body}</p>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-10 sm:py-24">
        <Reveal>
          <p className="eyebrow">{t.gamesEyebrow}</p>
          <h2 className="title-lg mt-4">{t.gamesTitle}</h2>
        </Reveal>
        <div className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {games.map((g, i) => (
            <Reveal key={g.id} delay={i * 0.07}>
              <Link href={`/games#${g.id}`} className="group block overflow-hidden rounded-3xl border border-lavender/15 bg-ink/40 transition-colors duration-300 hover:border-gold/40">
                <div className="aspect-[4/5] overflow-hidden">
                  <div className="h-full w-full transition-transform duration-700 group-hover:scale-105">
                    <GameArt id={g.id} />
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 p-3 sm:p-4">
                  <span className="min-w-0 truncate font-display text-base text-ivory sm:text-lg">{g.title}</span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-gold transition-transform duration-300 group-hover:translate-x-1" />
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-16 sm:px-10 sm:pb-24">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.6fr]">
          <Reveal>
            <p className="eyebrow">{t.nextEyebrow}</p>
            <h2 className="title-lg mt-4">{t.nextTitle}</h2>
          </Reveal>
          <div className="grid gap-3 sm:grid-cols-3 sm:gap-4">
            {t.roadmap.map((r, i) => {
              const Icon = ROADMAP_ICONS[i];
              return (
                <Reveal key={i} delay={i * 0.06} className="relative rounded-3xl border border-dashed border-lavender/25 p-5 sm:p-6">
                  <span className="absolute right-4 top-4 rounded-full border border-gold/30 bg-gold/10 px-2.5 py-0.5 font-condensed text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-gold">
                    {t.planned}
                  </span>
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-lavender/20 bg-plum/60 text-lavender">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 font-display text-xl text-ivory">{r.title}</h3>
                  <p className="mt-1 text-sm text-haze">{r.body}</p>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-5 pb-28 text-center sm:px-10">
        <Reveal>
          <Ornament className="justify-center text-gold/60" />
          <p className="mx-auto mt-8 max-w-2xl text-balance font-display text-2xl leading-relaxed text-ivory sm:text-3xl">{t.closing}</p>
          <motion.div className="mt-10 flex justify-center" whileHover={{ scale: 1.02 }}>
            <GlassButton href="/play" gate variant="primary" size="lg" icon={<Play className="h-4 w-4" />}>
              {t.start}
            </GlassButton>
          </motion.div>
        </Reveal>
      </section>
    </>
  );
}
