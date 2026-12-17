"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { PlateButton } from "@/components/ui/PlateButton";
import { STRIPS } from "@/components/valley/tiles";
import { defineCopy, useCopy } from "@/lib/i18n";
import { useCloseWhenHidden } from "@/lib/useCloseWhenHidden";

const COPY = defineCopy({
  en: {
    title: "Made for playing together.",
    idea: "NAKULA is four original games for friends in the same room. One phone goes from hand to hand, so nobody has to download anything or make an account.",
    ideaRooms: "NAKULA is four original games. In the same room, one phone goes from hand to hand. Apart, everyone joins from their own. Nothing to download, no account to make.",
    secretTitle: "Your secrets",
    secret: "Words, codes and roles stay behind a curtain until the player named on the screen opens it. Try it.",
    open: "Open",
    hide: "Close it again",
    found: "Boo!",
    privacy: "If the phone locks while a secret is open, it closes again. Player names, scores and settings stay in this browser, and you can erase the history in the settings.",
    privacyRooms: "When everyone plays on their own phone, names, clues and chat pass through our server to reach the others. Each phone only receives what its player may see, and the room is erased three hours after the last move.",
    start: "Start playing",
  },
  id: {
    title: "Buat main bareng.",
    idea: "NAKULA berisi empat game orisinal untuk dimainkan bareng teman di ruangan yang sama. Satu HP dioper bergantian, jadi tidak ada yang perlu mengunduh apa pun atau membuat akun.",
    ideaRooms: "NAKULA berisi empat game orisinal. Kalau lagi kumpul, cukup satu HP yang dioper bergantian. Kalau berjauhan, semua ikut dari HP masing-masing. Tidak perlu unduh apa pun atau bikin akun.",
    secretTitle: "Rahasiamu",
    secret: "Kata, kode dan peran tetap di balik tirai sampai pemain yang namanya tertulis di layar membukanya. Coba saja.",
    open: "Buka",
    hide: "Tutup lagi",
    found: "Ciluk ba!",
    privacy: "Kalau HP terkunci saat rahasia terbuka, layarnya tertutup lagi. Nama pemain, skor dan pengaturan tersimpan di browser ini, dan riwayatnya bisa kamu hapus lewat pengaturan.",
    privacyRooms: "Saat semua main di HP masing-masing, nama, petunjuk dan obrolan lewat server kami supaya sampai ke yang lain. Tiap HP hanya menerima yang boleh dilihat pemiliknya, dan ruangnya terhapus tiga jam setelah langkah terakhir.",
    start: "Mulai main",
  },
});

/** The secret screen in miniature: paper panels slide off whatever hides behind. */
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
        <PlateButton variant="danger" size="lg" className="w-full max-w-sm" sound={open ? "tap" : "reveal"} onClick={() => setOpen(!open)}>
          {open ? t.hide : t.open}
        </PlateButton>
      </div>
    </div>
  );
}

/** A letter on a long scroll. `rooms` is true when playing from afar is available. */
export function About({ rooms }: { rooms: boolean }) {
  const t = useCopy(COPY);
  return (
    <div className="letter-room">
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-64 bg-repeat-x" style={{ backgroundImage: STRIPS.pines, backgroundSize: "auto 100%", filter: "brightness(.62)" }} />
      <article className="letter">
        <span aria-hidden className="kake-rod" />
        <motion.div className="overflow-hidden" initial={{ clipPath: "inset(0 0 82% 0)" }} animate={{ clipPath: "inset(0 0 0% 0)" }} transition={{ duration: 1.5, ease: [0.22, 1, 0.36, 1] }}>
          <div className="letter-paper">
            <h1 className="font-display text-[clamp(2.7rem,10.5vw,5.2rem)] leading-[1.02]">{t.title}</h1>
            <p className="mt-6">{rooms ? t.ideaRooms : t.idea}</p>
            <section id="privacy" className="scroll-mt-20">
              <h2>{t.secretTitle}</h2>
              <p className="mt-3">{t.secret}</p>
              <Peek />
              <p className="mt-8">{t.privacy}</p>
              {rooms && <p className="mt-4">{t.privacyRooms}</p>}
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
