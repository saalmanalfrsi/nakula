"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { PlateButton } from "@/components/ui/PlateButton";
import { HoldButton } from "@/components/ui/HoldButton";
import { STRIPS } from "@/components/valley/tiles";
import { defineCopy, useCopy } from "@/lib/i18n";
import { playSound } from "@/lib/sound";
import { useCloseWhenHidden } from "@/lib/useCloseWhenHidden";

const COPY = defineCopy({
  en: {
    title: "One phone, one table.",
    idea: "NAKULA is four original games for friends in the same room. The phone goes from hand to hand, so nobody has to download anything or make an account.",
    secretTitle: "Your secrets",
    secret: "Words, codes and roles only show after the player named on the screen presses and holds. Try it.",
    hold: "Hold here",
    hide: "Hide it again",
    found: "Boo!",
    privacy: "If the phone locks while a secret is open, it closes again. Player names, scores and settings stay in this browser. Nothing is sent to a server, and you can erase the history in the settings at any time.",
    start: "Start playing",
  },
  id: {
    title: "Satu HP, satu meja.",
    idea: "NAKULA berisi empat game orisinal untuk dimainkan bareng teman di ruangan yang sama. Satu HP dioper bergantian, jadi tidak ada yang perlu mengunduh apa pun atau membuat akun.",
    secretTitle: "Rahasiamu",
    secret: "Kata, kode dan peran baru muncul setelah pemain yang namanya tertulis di layar menekan dan menahan tombolnya. Coba saja.",
    hold: "Tahan di sini",
    hide: "Tutup lagi",
    found: "Ciluk ba!",
    privacy: "Kalau HP terkunci saat rahasia terbuka, layarnya tertutup lagi. Nama pemain, skor dan pengaturan hanya tersimpan di browser ini. Tidak ada yang dikirim ke server, dan riwayatnya bisa kamu hapus kapan saja lewat pengaturan.",
    start: "Mulai main",
  },
});

/** The hold gate in miniature: paper panels slide off whatever hides behind. */
function Peek() {
  const t = useCopy(COPY);
  const [open, setOpen] = useState(false);
  useCloseWhenHidden(open, () => setOpen(false));
  return (
    <div className="mt-6">
      <div className="peek" data-open={open}>
        <AnimatePresence>
          {open && (
            <motion.div
              className="absolute inset-0 flex flex-col items-center justify-center"
              initial={{ y: 90, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ type: "spring", stiffness: 170, damping: 11, delay: 0.12 }}
            >
              <svg viewBox="0 0 100 100" className="h-32 w-32 sm:h-40 sm:w-40" aria-hidden>
                <use href="#nk-hyottoko" />
              </svg>
              <span className="font-display text-2xl text-washi">{t.found}</span>
            </motion.div>
          )}
        </AnimatePresence>
        <span aria-hidden className="peek-panel" />
        <span aria-hidden className="peek-panel" />
      </div>
      <div className="flex justify-center">
        {open ? (
          <PlateButton variant="danger" size="lg" className="w-full max-w-sm" onClick={() => setOpen(false)}>
            {t.hide}
          </PlateButton>
        ) : (
          <HoldButton
            variant="danger"
            label={t.hold}
            onComplete={() => {
              playSound("reveal");
              setOpen(true);
            }}
          />
        )}
      </div>
    </div>
  );
}

/** A letter on a long scroll. */
export function About() {
  const t = useCopy(COPY);
  return (
    <div className="letter-room">
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-64 bg-repeat-x" style={{ backgroundImage: STRIPS.pines, backgroundSize: "auto 100%", filter: "brightness(.62)" }} />
      <article className="letter">
        <span aria-hidden className="kake-rod" />
        <motion.div className="overflow-hidden" initial={{ clipPath: "inset(0 0 82% 0)" }} animate={{ clipPath: "inset(0 0 0% 0)" }} transition={{ duration: 1.5, ease: [0.22, 1, 0.36, 1] }}>
          <div className="letter-paper">
            <h1 className="font-display text-[clamp(2.7rem,10.5vw,5.2rem)] leading-[1.02]">{t.title}</h1>
            <p className="mt-6">{t.idea}</p>
            <section id="privacy" className="scroll-mt-20">
              <h2>{t.secretTitle}</h2>
              <p className="mt-3">{t.secret}</p>
              <Peek />
              <p className="mt-8">{t.privacy}</p>
            </section>
            <div className="mt-10 flex justify-center">
              <PlateButton href="/play" gate variant="secondary" size="lg">
                {t.start}
              </PlateButton>
            </div>
          </div>
        </motion.div>
        <span aria-hidden className="kake-rod" />
      </article>
    </div>
  );
}
