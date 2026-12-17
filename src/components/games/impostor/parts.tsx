"use client";

/** What both ways of playing The Impostor share: masks, lists, votes, results and settings. */

import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { ResultsHero, ResultsSection, Stats, useDuration } from "@/components/game/ResultsParts";
import { HangingScroll } from "@/components/game/HangingScroll";
import { useLater } from "@/components/game/useLater";
import { Field, Segmented, Toggle } from "@/components/ui/controls";
import { aliveOrder, maxImpostors, nameOf, publicImp, type ImpSettings, type ImpState, type PublicImp, type SecretCard, type Tally } from "@/lib/games/impostor/engine";
import { CATEGORIES, CATEGORY_LABELS, type ImpostorCategory } from "@/lib/games/impostor/words";
import { defineCopy, useCopy, useLang } from "@/lib/i18n";
import { impReasonText } from "@/lib/records";
import { haptic } from "@/lib/settings";
import { playSound } from "@/lib/sound";
import { recordGame } from "@/lib/stats";
import { COMMON } from "@/lib/strings";

export const IMP_COPY = defineCopy({
  en: {
    youAre: "You are",
    yourWord: "Your secret word",
    impostor: "The Impostor",
    category: (c: string) => `Category: ${c}`,
    impNote: "No word for you. Blend in and work out theirs.",
    civNote: "Describe it with one subtle word.",
    hidePass: (name: string) => `Hide and pass to ${name}`,
    hideStart: "Hide and start",
    progress: (n: number, total: number) => `Player ${n} of ${total}`,
    openSecret: "See your secret",
    sayOne: "Say one word out loud",
    next: (name: string) => `Next: ${name}`,
    allSpoke: "Everyone has spoken",
    whoNot: "Who does not belong?",
    another: "Another round",
    startVote: "Start the vote",
    ballotN: (n: number, total: number) => `Ballot ${n} of ${total}`,
    openBallot: "Vote now",
    whoImp: (name: string) => `${name}, who is the Impostor?`,
    cast: "Cast my vote",
    pointThree: "Point on three",
    pointNote: "Tap the player most people point at.",
    tie: "It was a tie",
    revealPlayer: "Reveal this player",
    revealedAs: "is",
    anImpostor: "an Impostor",
    aCivilian: "a Civilian",
    tied: "A tied vote",
    tiedNote: "No one leaves this round.",
    nameWord: (name: string) => `${name}, name the secret word`,
    lastNote: (c: string) => `Out loud. Get it right to steal the win. Category: ${c}.`,
    showWord: "We heard it. Show the word",
    wordWas: "The word was",
    guessedIt: "They got it",
    missedIt: "They missed",
    civWin: "Civilians win",
    impsWin: "Impostors win",
    impWin: "The Impostor wins",
    civWord: "Civilian word",
    impostors: "Impostors",
    impostorOne: "Impostor",
    theirWord: (w: string) => `Their word was ${w}`,
    noWord: "Played without a word",
    eliminations: "Eliminations",
    civilian: "Civilian",
    everyClue: "Every clue",
    rematch: "New secrets, same table",
    hint: "3 to 12",
    ready: (n: number) => `${n} players ready`,
    mode: "Impostor mode",
    twin: "Twin word",
    blind: "Blind",
    count: "Impostors",
    twoNeed: "Two need 6 players",
    one: "One",
    two: "Two",
    categoryLabel: "Category",
    random: "Random",
    voting: "Voting",
    secret: "Secret ballot",
    open: "Open table",
    lastGuess: "Last chance guess",
    dealing: "Choosing the impostor",
  },
  id: {
    youAre: "Kamu adalah",
    yourWord: "Kata rahasiamu",
    impostor: "Sang Impostor",
    category: (c: string) => `Kategori: ${c}`,
    impNote: "Kamu tidak punya kata. Berbaurlah dan tebak kata mereka.",
    civNote: "Jelaskan dengan satu kata yang halus.",
    hidePass: (name: string) => `Tutup dan oper ke ${name}`,
    hideStart: "Tutup dan mulai",
    progress: (n: number, total: number) => `Pemain ${n} dari ${total}`,
    openSecret: "Lihat rahasiamu",
    sayOne: "Ucapkan satu kata",
    next: (name: string) => `Berikutnya: ${name}`,
    allSpoke: "Semua sudah bicara",
    whoNot: "Siapa yang beda sendiri?",
    another: "Satu ronde lagi",
    startVote: "Mulai voting",
    ballotN: (n: number, total: number) => `Suara ${n} dari ${total}`,
    openBallot: "Pilih sekarang",
    whoImp: (name: string) => `${name}, siapa Impostornya?`,
    cast: "Kirim pilihanku",
    pointThree: "Tunjuk di hitungan tiga",
    pointNote: "Ketuk pemain yang paling banyak ditunjuk.",
    tie: "Hasilnya seri",
    revealPlayer: "Buka pemain ini",
    revealedAs: "adalah",
    anImpostor: "Impostor",
    aCivilian: "Warga",
    tied: "Suara seri",
    tiedNote: "Tidak ada yang keluar ronde ini.",
    nameWord: (name: string) => `${name}, sebutkan kata rahasianya`,
    lastNote: (c: string) => `Ucapkan tebakanmu. Kalau benar, kemenangan jadi milikmu. Kategori: ${c}.`,
    showWord: "Sudah disebut, buka katanya",
    wordWas: "Katanya",
    guessedIt: "Tebakannya benar",
    missedIt: "Tebakannya salah",
    civWin: "Warga menang",
    impsWin: "Para Impostor menang",
    impWin: "Impostor menang",
    civWord: "Kata warga",
    impostors: "Para Impostor",
    impostorOne: "Impostor",
    theirWord: (w: string) => `Katanya: ${w}`,
    noWord: "Main tanpa kata",
    eliminations: "Tereliminasi",
    civilian: "Warga",
    everyClue: "Semua petunjuk",
    rematch: "Rahasia baru, pemain sama",
    hint: "3 sampai 12",
    ready: (n: number) => `${n} pemain siap`,
    mode: "Mode Impostor",
    twin: "Kata kembar",
    blind: "Buta",
    count: "Jumlah Impostor",
    twoNeed: "Dua butuh 6 pemain",
    one: "Satu",
    two: "Dua",
    categoryLabel: "Kategori",
    random: "Acak",
    voting: "Voting",
    secret: "Rahasia",
    open: "Terbuka",
    lastGuess: "Tebakan terakhir",
    dealing: "Memilih impostor",
  },
});

/** Everyone at the table wears a mask. The oni is kept for the reveal. */
const MASKS = ["nk-kitsune", "nk-okame", "nk-hyottoko", "nk-mask", "nk-okina"];
export const maskOf = (state: PublicImp, id: string) => MASKS[Math.max(0, state.players.findIndex((p) => p.id === id)) % MASKS.length];

/** A drawing from the mask shop. */
export function Mask({ id, className = "h-20 w-20" }: { id: string; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <use href={`#${id}`} />
    </svg>
  );
}

export const longest = (text: string) => Math.max(...text.split(" ").map((w) => w.length), 4);

/** A player's secret on a hanging scroll, with whatever comes next below it. */
export function SecretScroll({ card, category, children }: { card: SecretCard; category: string; children: React.ReactNode }) {
  const t = useCopy(IMP_COPY);
  const word = card.isImpostor ? t.impostor : (card.word ?? "");
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-5 pb-[calc(env(safe-area-inset-bottom)+20px)] pt-3 text-center">
      <HangingScroll dark={card.isImpostor}>
        {card.isImpostor && <Mask id="nk-oni" className="mx-auto h-28 w-28 sm:h-36 sm:w-36" />}
        <p className="text-sm font-bold opacity-75">{card.isImpostor ? t.youAre : t.yourWord}</p>
        <p className="kake-word" style={{ "--len": longest(word) } as React.CSSProperties}>
          {word}
        </p>
        <p className="mt-3 text-sm opacity-75">{t.category(category)}</p>
      </HangingScroll>
      <p className="mx-auto mt-5 max-w-xs text-balance text-haze">{card.isImpostor ? t.impNote : t.civNote}</p>
      <div className="mt-6 w-full max-w-sm">{children}</div>
    </div>
  );
}

/** Everything said so far, one line per player, so odd words stand out. */
export function ClueSheet({ state }: { state: PublicImp }) {
  const said = state.players
    .map((p) => ({ id: p.id, name: p.name, words: state.clues.filter((clue) => clue.playerId === p.id && clue.text).map((clue) => clue.text) }))
    .filter((p) => p.words.length);
  if (!said.length) return null;
  const out = new Set(state.eliminated.map((e) => e.id));
  return (
    <dl className="sheet divide-y divide-sumi/15 !py-1.5">
      {said.map((p) => (
        <motion.div key={p.id} className="flex items-center gap-3 py-2" initial={{ opacity: 0, y: -8 }} animate={{ opacity: out.has(p.id) ? 0.5 : 1, y: 0 }}>
          <Mask id={maskOf(state, p.id)} className="h-9 w-9 shrink-0" />
          <dt className="w-[5.5rem] shrink-0 truncate text-sm sm:w-36 sm:text-base">{p.name}</dt>
          <dd className="min-w-0 flex-1 break-words text-right font-display text-lg leading-tight sm:text-xl">{p.words.join(", ")}</dd>
        </motion.div>
      ))}
    </dl>
  );
}

export function SuspectGrid({ state, exclude, selected, onSelect }: { state: PublicImp; exclude?: string; selected: string | null; onSelect: (id: string) => void }) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
      {aliveOrder(state)
        .filter((id) => id !== exclude)
        .map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              playSound("select");
              haptic(8);
              onSelect(id);
            }}
            aria-pressed={selected === id}
            className="suspect"
          >
            <Mask id={maskOf(state, id)} className="suspect-mask" />
            <span className="block w-full truncate">{nameOf(state, id)}</span>
          </button>
        ))}
    </div>
  );
}

/** The vote is in: one mask lifts off. `children` is what follows once the face is known. */
export function TallyView({ state, tally, children }: { state: PublicImp; tally: Tally; children: React.ReactNode }) {
  const later = useLater();
  const t = useCopy(IMP_COPY);
  const [unmasked, setUnmasked] = useState(false);
  const entries = Object.entries(tally.counts).sort((a, b) => b[1] - a[1]);
  const max = Math.max(1, ...entries.map((e) => e[1]));
  const out = tally.eliminatedId;

  useEffect(() => {
    if (!tally.eliminatedId) {
      playSound("neutral");
      return;
    }
    playSound("whoosh");
    later(() => {
      setUnmasked(true);
      playSound(tally.wasImpostor ? "correct" : "wrong");
      haptic(tally.wasImpostor ? 30 : [20, 40, 20]);
    }, 2000);
  }, [tally, later]);

  return (
    <div className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-5 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-4 text-center">
      {out ? (
        <div>
          <div className="relative mx-auto h-52 w-52 sm:h-64 sm:w-64 short:h-32 short:w-32">
            {unmasked && (
              <motion.div className="absolute inset-0" initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 220, damping: 13 }}>
                <Mask id={tally.wasImpostor ? "nk-oni" : "nk-okame"} className="h-full w-full" />
              </motion.div>
            )}
            {/* The player's own mask lifts off. */}
            <motion.div
              className="absolute inset-0"
              initial={{ y: -200, opacity: 0 }}
              animate={unmasked ? { y: -170, opacity: 0 } : { y: [-200, 0, 0, -6, 0], opacity: 1 }}
              transition={unmasked ? { duration: 0.55, ease: [0.5, 0, 0.8, 0.4] } : { duration: 1.9, times: [0, 0.3, 0.75, 0.88, 1] }}
            >
              <Mask id={maskOf(state, out)} className="h-full w-full" />
            </motion.div>
          </div>
          <p className="mt-4 text-lg text-haze">
            <span className="font-bold text-washi">{nameOf(state, out)}</span> {t.revealedAs}
          </p>
          <motion.p
            key={String(unmasked)}
            className={`mt-1 min-h-[1.2em] font-display text-5xl leading-tight sm:text-6xl ${tally.wasImpostor ? "text-ember" : "text-gold"}`}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 180, damping: 14 }}
            aria-live="polite"
          >
            {unmasked && (tally.wasImpostor ? t.anImpostor : t.aCivilian)}
          </motion.p>
        </div>
      ) : (
        <div>
          <h2 className="font-display text-5xl leading-tight sm:text-6xl">{t.tied}</h2>
          <p className="mx-auto mt-2 max-w-sm text-lg text-haze">{t.tiedNote}</p>
        </div>
      )}

      {entries.length > 1 && (
        <div className="mx-auto mt-7 w-full max-w-md space-y-1.5 text-left">
          {entries.map(([id, n], i) => (
            <div key={id} className="flex items-center gap-3">
              <span className="w-24 truncate text-sm font-bold">{nameOf(state, id)}</span>
              <span className="flex-1">
                <motion.span
                  className="flex h-7 origin-left items-center justify-end rounded-[2px] bg-[#b5344b] pr-2 font-display text-washi"
                  style={{ width: `${(n / max) * 100}%` }}
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ delay: 0.2 + i * 0.12, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                >
                  {n}
                </motion.span>
              </span>
            </div>
          ))}
        </div>
      )}

      <motion.div inert={!!out && !unmasked} initial={{ opacity: 0 }} animate={{ opacity: !out || unmasked ? 1 : 0 }} className="mx-auto mt-8 w-full max-w-sm">
        {children}
      </motion.div>
    </div>
  );
}

export function ImpResults({ state, children }: { state: ImpState; children: React.ReactNode }) {
  const t = useCopy(IMP_COPY);
  const c = useCopy(COMMON);
  const lang = useLang();
  const formatDuration = useDuration();
  if (state.phase.kind !== "over") return null;
  const { winner, reason } = state.phase;
  const impostors = state.impostorIds.map((id) => nameOf(state, id));
  const duration = Math.round(((state.endedAt ?? state.startedAt) - state.startedAt) / 1000);
  const pub = publicImp(state);
  return (
    <div className="relative mx-auto w-full max-w-3xl px-4 pb-[calc(env(safe-area-inset-bottom)+40px)] pt-6 sm:px-8 sm:pt-10">
      <ResultsHero
        tone={winner === "civilians" ? "gold" : "dark"}
        emblem={winner === "civilians" ? "nk-okame" : "nk-oni"}
        title={winner === "civilians" ? t.civWin : impostors.length > 1 ? t.impsWin : t.impWin}
        titleClass={winner === "civilians" ? "text-gold" : "text-ember"}
        subtitle={impReasonText(reason, lang)}
      />
      <div className="relative mt-10 grid gap-8 text-center sm:grid-cols-2 sm:gap-0 sm:divide-x sm:divide-lavender/20">
        <div className="sm:px-5">
          <p className="text-haze">{t.civWord}</p>
          <p className="mt-1 break-words font-display text-4xl leading-tight text-gold sm:text-5xl">{state.civilianWord}</p>
        </div>
        <div className="sm:px-5">
          <p className="text-haze">{impostors.length > 1 ? t.impostors : t.impostorOne}</p>
          <p className="mt-1 break-words font-display text-4xl leading-tight text-ember sm:text-5xl">{impostors.join(" & ")}</p>
          <p className="mt-1 text-haze">{state.impostorWord ? t.theirWord(state.impostorWord) : t.noWord}</p>
        </div>
      </div>
      <Stats
        className="mt-10"
        items={[
          { label: c.rounds, value: state.round },
          { label: c.players, value: state.players.length },
          { label: c.time, value: formatDuration(duration) },
        ]}
      />
      {state.eliminated.length > 0 && (
        <ResultsSection title={t.eliminations}>
          <ol className="border-b border-lavender/15">
            {state.eliminated.map((e, i) => (
              <li key={i} className="flex items-baseline gap-4 border-t border-lavender/15 py-3">
                <span className="min-w-0 flex-1 truncate font-bold text-ivory">{nameOf(state, e.id)}</span>
                <span className={e.wasImpostor ? "text-ember" : "text-gold"}>{e.wasImpostor ? t.impostorOne : t.civilian}</span>
                <span className="text-sm text-haze">{c.round(e.round)}</span>
              </li>
            ))}
          </ol>
        </ResultsSection>
      )}
      {state.clues.some((clue) => clue.text) && (
        <ResultsSection title={t.everyClue}>
          <ClueSheet state={pub} />
        </ResultsSection>
      )}
      {children}
    </div>
  );
}

/** The rules a table can change. Voting by pointing needs everyone in one place. */
export function ImpSettingsFields({ settings, players, onChange, remote = false }: { settings: ImpSettings; players: number; onChange: (next: ImpSettings) => void; remote?: boolean }) {
  const t = useCopy(IMP_COPY);
  const categoryNames = CATEGORY_LABELS[useLang()];
  const maxImp = maxImpostors(players);
  const set = (patch: Partial<ImpSettings>) => onChange({ ...settings, ...patch });
  return (
    <>
      <div data-tour="mode">
        <Field label={t.mode}>
          <Segmented
            label={t.mode}
            value={settings.mode}
            onChange={(v) => set({ mode: v })}
            options={[
              { value: "twin" as const, label: t.twin },
              { value: "blind" as const, label: t.blind },
            ]}
          />
        </Field>
      </div>
      <Field label={t.count} hint={maxImp < 2 ? t.twoNeed : undefined}>
        <Segmented
          label={t.count}
          size="sm"
          value={Math.min(settings.impostors, maxImp) as 1 | 2}
          onChange={(v) => set({ impostors: v })}
          options={maxImp >= 2 ? [{ value: 1 as const, label: t.one }, { value: 2 as const, label: t.two }] : [{ value: 1 as const, label: t.one }]}
        />
      </Field>
      <Field label={t.categoryLabel}>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t.categoryLabel}>
          {(["random", ...CATEGORIES] as (ImpostorCategory | "random")[]).map((cat) => {
            const active = settings.category === cat;
            return (
              <button
                key={cat}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => {
                  playSound("tap");
                  set({ category: cat });
                }}
                className={`min-h-11 rounded-[4px] px-3.5 text-[0.9375rem] font-bold transition-colors duration-200 ${
                  active ? "bg-washi text-sumi shadow-[inset_0_-3px_0_#e0525a]" : "bg-[#2b1b4c] text-haze hover:text-ivory"
                }`}
              >
                {cat === "random" ? t.random : categoryNames[cat]}
              </button>
            );
          })}
        </div>
      </Field>
      {!remote && (
        <Field label={t.voting}>
          <Segmented
            label={t.voting}
            value={settings.voteMode}
            onChange={(v) => set({ voteMode: v })}
            options={[
              { value: "secret" as const, label: t.secret },
              { value: "open" as const, label: t.open },
            ]}
          />
        </Field>
      )}
      {settings.mode === "blind" && (
        <Toggle checked={settings.lastGuess} onChange={(v) => set({ lastGuess: v })} label={t.lastGuess} />
      )}
    </>
  );
}

/** Saves a finished game on this device. Counted once, however often it is called. */
export function recordImpostor(state: ImpState): void {
  if (state.phase.kind !== "over") return;
  const { winner, reason } = state.phase;
  const impostors = state.players.filter((p) => state.impostorIds.includes(p.id)).map((p) => p.name);
  recordGame({
    id: state.id,
    game: "impostor",
    at: state.endedAt ?? Date.now(),
    durationSec: Math.round(((state.endedAt ?? state.startedAt) - state.startedAt) / 1000),
    winnerLabel: winner === "civilians" ? "Civilians" : "Impostors",
    winnerTeam: null,
    winnerKey: winner,
    outcome: { code: "imp", reason },
    players: state.players.map((p) => p.name),
    winners: winner === "civilians" ? state.players.map((p) => p.name).filter((n) => !impostors.includes(n)) : impostors,
    summary: impReasonText(reason, "en"),
  });
}
