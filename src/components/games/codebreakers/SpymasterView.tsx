"use client";

import { AnimatePresence, motion } from "motion/react";
import { EyeOff, Send, ShieldAlert } from "lucide-react";
import { useState } from "react";
import { GlassButton } from "@/components/ui/GlassButton";
import { playSound } from "@/lib/sound";
import { TEAM_LABEL } from "@/lib/games/teams";
import {
  remaining,
  spymasterBoard,
  spymasterOf,
  validateClue,
  MAX_CLUE_LENGTH,
  type CbState,
} from "@/lib/games/codebreakers/engine";
import { BoardCell, BoardGrid } from "./Board";
import { IDENTITY_META, KeyCard } from "./CodeCard";

const COUNTS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0];

/** Private screen: the secret key plus the clue form. Rendered only in the spymaster phase. */
export function SpymasterView({
  state,
  onClue,
  onHide,
}: {
  state: CbState;
  onClue: (word: string, count: number) => void;
  onHide: () => void;
}) {
  const key = spymasterBoard(state);
  const team = state.currentTeam;
  const spymaster = spymasterOf(state, team);
  const [word, setWord] = useState("");
  const [count, setCount] = useState(1);
  const [touched, setTouched] = useState(false);
  const error = validateClue(state, word);
  const showError = touched && error;

  const submit = () => {
    setTouched(true);
    if (error) {
      playSound("wrong");
      return;
    }
    playSound("reveal");
    onClue(word, count);
  };

  const teamClass = team === "red" ? "text-red-team" : "text-blue-team";

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-4 px-3 pb-[calc(env(safe-area-inset-bottom)+16px)] pt-4 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className={`eyebrow ${teamClass}`}>{TEAM_LABEL[team]} Spymaster</p>
          <p className="mt-1 font-display text-xl text-ivory sm:text-2xl">{spymaster?.name ?? "Spymaster"}, this is your secret key</p>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-ember/40 bg-ember/10 px-3 py-1.5 text-xs text-ember">
          <ShieldAlert className="h-3.5 w-3.5" />
          Keep this screen hidden
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-haze">
        {(["red", "blue", "neutral", "assassin"] as const).map((id) => (
          <span key={id} className="flex items-center gap-1.5">
            <span className={`h-2.5 w-2.5 rounded-sm ${IDENTITY_META[id].dot}`} />
            {IDENTITY_META[id].label}
            {(id === "red" || id === "blue") && <span className="text-ivory">({remaining(state, id)} left)</span>}
          </span>
        ))}
      </div>

      <BoardGrid size={state.settings.boardSize} label="Secret key">
        {key.map((c, i) => (
          <BoardCell key={c.index} size={state.settings.boardSize}>
            <KeyCard word={c.word} identity={c.identity} revealed={c.revealed} dealDelay={i * 0.012} />
          </BoardCell>
        ))}
      </BoardGrid>

      <form
        className="panel mx-auto mt-2 w-full max-w-2xl rounded-3xl p-4 sm:p-6"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <label htmlFor="clue" className="font-condensed text-xs font-semibold uppercase tracking-[0.25em] text-lavender">
          Your clue
        </label>
        <input
          id="clue"
          value={word}
          onChange={(e) => setWord(e.target.value.replace(/\s/g, ""))}
          onBlur={() => setTouched(true)}
          maxLength={MAX_CLUE_LENGTH}
          placeholder="One word"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          enterKeyHint="send"
          className="field mt-2 !h-14 font-display !text-2xl uppercase tracking-wider"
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

        <p className="mt-5 font-condensed text-xs font-semibold uppercase tracking-[0.25em] text-lavender">How many cards?</p>
        <div className="mt-2 grid grid-cols-5 gap-2 sm:grid-cols-10" role="radiogroup" aria-label="Number of related cards">
          {COUNTS.map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={count === n}
              aria-label={n === 0 ? "Unlimited" : String(n)}
              onClick={() => {
                playSound("tap");
                setCount(n);
              }}
              className={`h-11 rounded-xl border font-display text-lg transition-all duration-200 ${
                count === n
                  ? team === "red"
                    ? "border-red-team bg-red-team/25 text-ivory shadow-[0_0_18px_-4px_rgba(242,112,122,.8)]"
                    : "border-blue-team bg-blue-team/25 text-ivory shadow-[0_0_18px_-4px_rgba(106,180,247,.8)]"
                  : "border-lavender/15 bg-ink/40 text-haze hover:text-ivory"
              }`}
            >
              {n === 0 ? "∞" : n}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-dusk">
          {count === 0 ? "Your team may guess as many cards as it dares." : `Your team may make up to ${count + 1} guesses.`}
        </p>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <GlassButton type="submit" variant={team === "red" ? "red" : "blue"} size="lg" className="flex-1" sound={false} icon={<Send className="h-4 w-4" />}>
            Give clue
          </GlassButton>
          <GlassButton type="button" variant="ghost" size="lg" icon={<EyeOff className="h-4 w-4" />} onClick={onHide}>
            Hide key
          </GlassButton>
        </div>
        <p className="mt-3 text-center text-xs text-dusk">Giving the clue hides the key at once and shows the board to your team.</p>
      </form>

      {state.history.length > 0 && (
        <details className="mx-auto w-full max-w-2xl rounded-2xl border border-lavender/10 bg-ink/30 px-4 py-3 text-sm text-haze">
          <summary className="cursor-pointer font-condensed text-xs font-semibold uppercase tracking-[0.25em] text-lavender">Previous clues</summary>
          <ul className="mt-3 space-y-1.5">
            {state.history.map((c, i) => (
              <li key={i} className="flex items-center justify-between gap-3">
                <span className={c.team === "red" ? "text-red-team" : "text-blue-team"}>{c.word}</span>
                <span className="text-dusk">{c.count === 0 ? "∞" : c.count} · {c.guesses.length} guessed</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
