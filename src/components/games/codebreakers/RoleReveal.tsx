"use client";

import { AnimatePresence, motion } from "motion/react";
import { Check, EyeOff, Users } from "lucide-react";
import { useState } from "react";
import { Avatar, PassScreen } from "@/components/game/PassScreen";
import { TourStage } from "@/components/tour/Tour";
import { GlassButton } from "@/components/ui/GlassButton";
import { defineCopy, useCopy } from "@/lib/i18n";
import { playSound } from "@/lib/sound";
import { COMMON } from "@/lib/strings";
import type { CbPlayer } from "@/lib/games/codebreakers/engine";

const COPY = defineCopy({
  en: {
    spymaster: "Spymaster",
    guesser: "Guesser",
    spyNote: "Only you see the key. Give one word clues.",
    guesserNote: "Listen to the clues and pick cards with your team.",
    hide: "Hide and pass on",
    eyebrow: "Secret role",
    hold: "Hold to see your role",
    other: "Choose another player",
    title: "Secret roles",
    sub: "Tap your name, then hold.",
    seen: "Seen",
    view: "Tap to view",
    begin: "Begin the game",
    skip: "Skip and begin",
    count: (n: number, total: number) => `${n} of ${total} seen`,
  },
  id: {
    spymaster: "Spymaster",
    guesser: "Penebak",
    spyNote: "Hanya kamu yang melihat kunci. Beri petunjuk satu kata.",
    guesserNote: "Dengarkan petunjuk dan pilih kartu bersama timmu.",
    hide: "Tutup dan oper",
    eyebrow: "Peran rahasia",
    hold: "Tahan untuk melihat peran",
    other: "Pilih pemain lain",
    title: "Peran rahasia",
    sub: "Ketuk namamu, lalu tahan.",
    seen: "Sudah",
    view: "Ketuk untuk lihat",
    begin: "Mulai permainan",
    skip: "Lewati dan mulai",
    count: (n: number, total: number) => `${n} dari ${total} sudah lihat`,
  },
});

function RoleCard({ player, onHide }: { player: CbPlayer; onHide: () => void }) {
  const t = useCopy(COPY);
  const c = useCopy(COMMON);
  const red = player.team === "red";
  const spy = player.role === "spymaster";
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 py-10 text-center">
      <div className="perspective">
        <motion.div
          className={`relative flex h-80 w-60 flex-col items-center justify-center overflow-hidden rounded-[26px] border-2 p-6 ${
            red ? "border-red-team/70 bg-[linear-gradient(160deg,#c43d55,#5e1129)]" : "border-blue-team/70 bg-[linear-gradient(160deg,#3a7fd6,#0f2a57)]"
          } shadow-[0_40px_80px_-30px_rgba(0,0,0,.9)]`}
          initial={{ rotateY: 180, scale: 0.8 }}
          animate={{ rotateY: 0, scale: 1 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        >
          <svg className="absolute inset-0 h-full w-full text-ivory opacity-10" aria-hidden>
            <rect width="100%" height="100%" fill="url(#nk-asanoha)" />
          </svg>
          <div aria-hidden className="absolute inset-2 rounded-[20px] border border-ivory/30" />
          <svg viewBox="0 0 100 100" className="relative h-28 w-28 drop-shadow-[0_8px_16px_rgba(0,0,0,.4)]" aria-hidden>
            <use href={red ? "#nk-kitsune" : "#nk-wave"} />
          </svg>
          <p className="relative mt-5 font-condensed text-xs font-semibold uppercase tracking-[0.3em] text-ivory/80">{c.team[player.team]}</p>
          <p className="relative mt-1 font-display text-3xl font-semibold text-ivory">{spy ? t.spymaster : t.guesser}</p>
        </motion.div>
      </div>
      <p className="mx-auto mt-8 max-w-xs text-balance text-haze">{spy ? t.spyNote : t.guesserNote}</p>
      <div className="mt-8 w-full max-w-sm">
        <GlassButton variant="primary" size="lg" className="w-full" icon={<EyeOff className="h-4 w-4" />} onClick={onHide}>
          {t.hide}
        </GlassButton>
      </div>
    </div>
  );
}

/** Each player privately checks their team and role on the shared phone. */
export function RoleReveal({
  players,
  seen,
  onSeen,
  onDone,
}: {
  players: CbPlayer[];
  seen: string[];
  onSeen: (id: string) => void;
  onDone: () => void;
}) {
  const t = useCopy(COPY);
  const [viewing, setViewing] = useState<{ id: string; open: boolean } | null>(null);
  const player = viewing ? players.find((p) => p.id === viewing.id) : null;
  const allSeen = players.every((p) => seen.includes(p.id));

  return (
    <AnimatePresence mode="wait">
      {player && viewing ? (
        <motion.div key={`${player.id}-${viewing.open}`} className="flex flex-1 flex-col" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }}>
          {viewing.open ? (
            <RoleCard
              player={player}
              onHide={() => {
                onSeen(player.id);
                setViewing(null);
              }}
            />
          ) : (
            <PassScreen
              name={player.name}
              team={null}
              eyebrow={t.eyebrow}
              holdLabel={t.hold}
              onReveal={() => {
                playSound("reveal");
                setViewing({ id: player.id, open: true });
              }}
              footer={
                <button type="button" className="text-sm text-haze underline-offset-4 hover:text-ivory hover:underline" onClick={() => setViewing(null)}>
                  {t.other}
                </button>
              }
            />
          )}
        </motion.div>
      ) : (
        <motion.div key="grid" className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-8 sm:px-5 sm:py-10" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="text-center">
            <h2 className="font-display text-3xl font-semibold sm:text-4xl">{t.title}</h2>
            <p className="mx-auto mt-2 max-w-md text-haze">{t.sub}</p>
          </div>
          <ul data-tour="roles" className="mt-8 grid grid-cols-2 gap-2.5 sm:mt-10 sm:grid-cols-3 sm:gap-3">
            {players.map((p, i) => {
              const done = seen.includes(p.id);
              return (
                <motion.li key={p.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                  <button
                    type="button"
                    onClick={() => {
                      playSound("select");
                      setViewing({ id: p.id, open: false });
                    }}
                    className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition-all duration-300 ${
                      done ? "border-gold/30 bg-gold/5" : "border-lavender/15 bg-ink/40 hover:border-blush/50 hover:bg-royal/30"
                    }`}
                  >
                    <Avatar name={p.name} size="md" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-ivory">{p.name}</span>
                      <span className="block text-xs text-haze">{done ? t.seen : t.view}</span>
                    </span>
                    {done && <Check className="h-4 w-4 text-gold" />}
                  </button>
                </motion.li>
              );
            })}
          </ul>
          <div className="mt-auto flex flex-col items-center gap-3 pt-10">
            <GlassButton data-tour="roles-begin" variant="primary" size="lg" className="w-full max-w-sm" icon={<Users className="h-4 w-4" />} onClick={onDone}>
              {allSeen ? t.begin : t.skip}
            </GlassButton>
            <p className="text-xs text-dusk">{t.count(seen.length, players.length)}</p>
          </div>
          <TourStage game="codebreakers" stage="roles" />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
