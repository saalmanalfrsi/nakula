"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { Incense } from "@/components/game/Incense";
import { PlateButton } from "@/components/ui/PlateButton";
import { useTourHolds } from "@/components/tour/Tour";
import { defineCopy, useCopy } from "@/lib/i18n";
import { playSound } from "@/lib/sound";
import { COMMON } from "@/lib/strings";
import { remaining, spymasterBoard, spymasterOf, validateClue, MAX_CLUE_LENGTH, type ClueError, type CbState } from "@/lib/games/codebreakers/engine";
import { BoardCell, BoardGrid } from "./Board";
import { CARD_COPY, IDENTITY_META, KeyCard } from "./CodeCard";

const COPY = defineCopy({
  en: {
    yourKey: (name: string) => `${name}, this is your key`,
    key: "Secret key",
    clue: "Your clue",
    oneWord: "One word",
    howMany: "How many cards?",
    unlimited: "Unlimited",
    give: "Give clue",
    aloud: "Say one word out loud. How many cards does it point to?",
    start: "Hide the key, start guessing",
    moreTime: "+30 seconds",
    previous: "Previous clues",
    guessed: (n: number) => `${n} guessed`,
    error: {
      empty: () => "Write a clue first.",
      spaces: () => "One word only.",
      long: () => "That clue is too long.",
      chars: () => "Letters and numbers only.",
      onBoard: (w: string) => `${w} is on the board.`,
      close: (w: string) => `Too close to ${w} on the board.`,
    } as Record<ClueError["code"], (word: string) => string>,
  },
  id: {
    yourKey: (name: string) => `${name}, ini kuncimu`,
    key: "Kunci rahasia",
    clue: "Petunjukmu",
    oneWord: "Satu kata",
    howMany: "Berapa kartu?",
    unlimited: "Tanpa batas",
    give: "Kirim petunjuk",
    aloud: "Ucapkan satu kata. Untuk berapa kartu?",
    start: "Tutup kunci, mulai menebak",
    moreTime: "+30 detik",
    previous: "Petunjuk sebelumnya",
    guessed: (n: number) => `${n} ditebak`,
    error: {
      empty: () => "Tulis petunjuk dulu.",
      spaces: () => "Hanya satu kata.",
      long: () => "Petunjuknya terlalu panjang.",
      chars: () => "Hanya huruf dan angka.",
      onBoard: (w: string) => `${w} ada di papan.`,
      close: (w: string) => `Terlalu mirip dengan ${w} di papan.`,
    },
  },
});

const COUNTS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0];

/**
 * Private screen: the secret key plus the clue form. Rendered only in the
 * spymaster phase. Around one phone the word is said out loud and only its
 * number is set; from afar the word is typed.
 */
export function SpymasterView({
  state,
  timeLeft,
  spoken = false,
  onClue,
  onTick,
  onMoreTime,
  children,
}: {
  state: CbState;
  timeLeft: number | null;
  spoken?: boolean;
  onClue: (word: string, count: number) => void;
  onTick?: () => void;
  onMoreTime: () => void;
  children?: React.ReactNode;
}) {
  const t = useCopy(COPY);
  const c = useCopy(COMMON);
  const card = useCopy(CARD_COPY);
  const key = spymasterBoard(state);
  const team = state.currentTeam;
  const spymaster = spymasterOf(state, team);
  const [word, setWord] = useState("");
  const [count, setCount] = useState(1);
  const [touched, setTouched] = useState(false);
  const problem = validateClue(state, word);
  const error = problem ? t.error[problem.code]("word" in problem ? problem.word : "") : null;
  const showError = touched && error;

  const submit = () => {
    if (spoken) {
      playSound("reveal");
      onClue("", count);
      return;
    }
    setTouched(true);
    if (error) {
      playSound("wrong");
      return;
    }
    playSound("reveal");
    onClue(word, count);
  };

  const teamClass = team === "red" ? "text-red-team" : "text-blue-team";

  const held = useTourHolds("codebreakers", "spymaster") && spoken;
  const running = timeLeft != null && !held;
  useEffect(() => {
    if (!running || !onTick) return;
    const id = setInterval(onTick, 1000);
    return () => clearInterval(id);
  }, [running, onTick]);
  useEffect(() => {
    if (running && timeLeft != null && timeLeft <= 10 && timeLeft > 0) playSound("tick");
  }, [running, timeLeft]);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-4 px-3 lg:max-w-6xl pb-[calc(env(safe-area-inset-bottom)+16px)] pt-4 sm:px-6">
      <h2 className={`font-display text-2xl leading-tight sm:text-3xl ${teamClass}`}>{t.yourKey(spymaster?.name ?? "Spymaster")}</h2>

      {timeLeft != null && (
        <div
          data-tour="clock"
          className="float-bar sticky top-[calc(max(env(safe-area-inset-top),0.5rem)+3.9rem)] z-20 py-2 pl-4 pr-2 sm:top-[calc(max(env(safe-area-inset-top),0.75rem)+4.4rem)] sm:pl-5 short:top-2"
        >
          <Incense left={timeLeft} total={state.settings.clueTimer}>
            <PlateButton variant="secondary" size="sm" className="shrink-0 whitespace-nowrap !px-3" onClick={onMoreTime}>
              {t.moreTime}
            </PlateButton>
          </Incense>
        </div>
      )}

      <div className="spy">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm font-bold text-haze lg:justify-center">
            {(["red", "blue", "neutral", "assassin"] as const).map((id) => (
              <span key={id} className="flex items-center gap-1.5">
                <span className={`h-3 w-3 rounded-[2px] ${IDENTITY_META[id].dot}`} />
                {id === "red" || id === "blue" ? (
                  <>
                    {c.teamShort[id]} <span className="text-ivory">{remaining(state, id)}</span>
                  </>
                ) : (
                  card.identity[id]
                )}
              </span>
            ))}
          </div>

          <BoardGrid size={state.settings.boardSize} label={t.key} tour="key">
            {key.map((cell, i) => (
              <BoardCell key={cell.index} size={state.settings.boardSize}>
                <KeyCard word={cell.word} identity={cell.identity} revealed={cell.revealed} dealDelay={i * 0.012} />
              </BoardCell>
            ))}
          </BoardGrid>
        </div>

        <div className="space-y-4">
          <form
            className="panel w-full p-4 sm:p-6"
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            {!spoken && (
              <>
                <label htmlFor="clue" className="font-bold text-ivory">
                  {t.clue}
                </label>
                <input
                  data-tour="clue"
                  id="clue"
                  value={word}
                  onChange={(e) => setWord(e.target.value.replace(/\s/g, ""))}
                  onBlur={() => word && setTouched(true)}
                  maxLength={MAX_CLUE_LENGTH}
                  placeholder={t.oneWord}
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  enterKeyHint="send"
                  className="field mt-2 !h-14 font-display !text-2xl uppercase"
                  aria-invalid={!!showError}
                  aria-describedby="clue-error"
                />
                <AnimatePresence>
                  {showError && (
                    <motion.p
                      id="clue-error"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="mt-2 text-sm text-red-team"
                    >
                      {error}
                    </motion.p>
                  )}
                </AnimatePresence>
              </>
            )}

            <p className={`text-balance font-bold text-ivory ${spoken ? "text-lg leading-snug" : "mt-5"}`}>{spoken ? t.aloud : t.howMany}</p>
            <div data-tour="count" className="mt-3 grid grid-cols-5 gap-2 sm:grid-cols-10 lg:grid-cols-5" role="radiogroup" aria-label={t.howMany}>
              {COUNTS.map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={count === n}
                  aria-label={n === 0 ? t.unlimited : String(n)}
                  onClick={() => {
                    playSound("tap");
                    setCount(n);
                  }}
                  className={`h-11 rounded-[4px] font-display text-xl transition-colors duration-150 ${
                    count === n ? `${team === "red" ? "bg-[#b5344b]" : "bg-[#245a9c]"} text-washi` : "bg-[#2b1b4c] text-haze hover:text-ivory"
                  }`}
                >
                  {n === 0 ? "∞" : n}
                </button>
              ))}
            </div>

            <div className="mt-6">
              <PlateButton type="submit" data-tour="give" variant={team} size="lg" className="w-full" sound={false}>
                {spoken ? t.start : t.give}
              </PlateButton>
            </div>
          </form>

          {!spoken && state.history.length > 0 && (
            <details className="px-1 text-sm text-haze">
              <summary className="cursor-pointer py-1 font-bold text-ivory">{t.previous}</summary>
              <ul className="mt-3 space-y-1.5">
                {state.history.map((h, i) => (
                  <li key={i} className="flex items-center justify-between gap-3">
                    <span className={`font-display text-lg ${h.team === "red" ? "text-red-team" : "text-blue-team"}`}>
                      {h.word} {h.count === 0 ? "∞" : h.count}
                    </span>
                    <span>{t.guessed(h.guesses.length)}</span>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      </div>
      {children}
    </div>
  );
}
