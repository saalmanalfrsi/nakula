"use client";

import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Check, EyeOff, Gavel, Hand, MessageCircle, Repeat, Sparkles, Users, Vote } from "lucide-react";
import { useEffect, useState } from "react";
import { DealOverlay } from "@/components/game/DealOverlay";
import { GameShell } from "@/components/game/GameShell";
import { LobbyFrame } from "@/components/game/LobbyFrame";
import { Avatar, PassScreen } from "@/components/game/PassScreen";
import { formatDuration, ResultsActions, ResultsHero, ResultsSection, Stat } from "@/components/game/ResultsParts";
import { NameList } from "@/components/game/RosterEditor";
import { useGameSession, usePersistentState } from "@/components/game/useGameSession";
import { useLater } from "@/components/game/useLater";
import { useGate } from "@/components/transitions/Gate";
import { Field, Segmented, Toggle } from "@/components/ui/controls";
import { GlassButton } from "@/components/ui/GlassButton";
import { cryptoRng } from "@/lib/random";
import { playSound } from "@/lib/sound";
import { haptic } from "@/lib/settings";
import { recordGame } from "@/lib/stats";
import { finalizeNames } from "@/lib/games/teams";
import {
  aliveOrder,
  createImpostor,
  DEFAULT_IMP_SETTINGS,
  impReducer,
  maxImpostors,
  nameOf,
  sanitizeImpostor,
  secretFor,
  publicImp,
  type ImpAction,
  type ImpClue,
  type ImpSettings,
  type ImpState,
  type PublicImp,
  type SecretCard,
  type Tally,
} from "@/lib/games/impostor/engine";
import { CATEGORY_LABEL, type ImpostorCategory } from "@/lib/games/impostor/words";

interface ImpLobby {
  names: { id: string; name: string }[];
  settings: ImpSettings;
}

const DEFAULT_LOBBY: ImpLobby = {
  names: Array.from({ length: 4 }, (_, i) => ({ id: `n${i + 1}`, name: "" })),
  settings: DEFAULT_IMP_SETTINGS,
};

function safeLobby(v: ImpLobby): ImpLobby {
  const ok =
    v && Array.isArray(v.names) && v.names.length >= 3 && v.names.length <= 12 && v.names.every((p) => p && typeof p.id === "string" && typeof p.name === "string");
  return ok ? { names: v.names, settings: { ...DEFAULT_IMP_SETTINGS, ...(v.settings ?? {}) } } : DEFAULT_LOBBY;
}

const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]/g, "");

/* ------------------------------------------------------------------ */

function MaskEmblem({ kind, className = "h-20 w-20" }: { kind: "oni" | "lantern" | "sparkle"; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <use href={kind === "oni" ? "#nk-oni" : kind === "lantern" ? "#nk-lantern" : "#nk-sparkle"} />
    </svg>
  );
}

function SecretView({ card, category, onHide, nextName }: { card: SecretCard; category: string; onHide: () => void; nextName: string | null }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 py-10 text-center">
      <div className="perspective">
        <motion.div
          className={`relative flex h-80 w-60 flex-col items-center justify-center overflow-hidden rounded-[26px] border-2 p-6 shadow-[0_40px_80px_-30px_rgba(0,0,0,.9)] ${
            card.isImpostor ? "border-ember/60 bg-[linear-gradient(160deg,#3b1020,#12060c)]" : "border-gold/50 bg-[linear-gradient(160deg,#4a2d78,#1b1230)]"
          }`}
          initial={{ rotateY: 180, scale: 0.8 }}
          animate={{ rotateY: 0, scale: 1 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        >
          <svg className="absolute inset-0 h-full w-full text-ivory opacity-[0.07]" aria-hidden>
            <rect width="100%" height="100%" fill="url(#nk-asanoha)" />
          </svg>
          <div aria-hidden className="absolute inset-2 rounded-[20px] border border-ivory/20" />
          <MaskEmblem kind={card.isImpostor ? "oni" : "lantern"} className="relative h-20 w-20" />
          <p className="relative mt-5 font-condensed text-xs font-semibold uppercase tracking-[0.3em] text-haze">
            {card.isImpostor ? "You are" : "Your secret word"}
          </p>
          <p className={`relative mt-2 font-display text-3xl font-semibold ${card.isImpostor ? "text-ember" : "text-ivory"}`}>
            {card.isImpostor ? "The Impostor" : card.word}
          </p>
          <p className="relative mt-4 rounded-full border border-lavender/20 bg-ink/40 px-3 py-1 text-xs text-haze">Category: {category}</p>
        </motion.div>
      </div>
      <p className="mx-auto mt-8 max-w-sm text-haze">
        {card.isImpostor
          ? "You have no word. Listen to the others, blend in, and try to work out what they share."
          : "Describe it with one subtle word when your turn comes. Someone at this table may not share it."}
      </p>
      <div className="mt-8 w-full max-w-sm">
        <GlassButton variant="primary" size="lg" className="w-full" icon={<EyeOff className="h-4 w-4" />} onClick={onHide}>
          {nextName ? `Hide and pass to ${nextName}` : "Hide and start"}
        </GlassButton>
      </div>
    </div>
  );
}

function RevealPhase({
  state,
  index,
  onNext,
}: {
  state: ImpState;
  index: number;
  onNext: () => void;
}) {
  const [open, setOpen] = useState(false);
  const player = state.players[index];
  const next = state.players[index + 1]?.name ?? null;
  return (
    <div className="flex flex-1 flex-col">
      <div className="flex justify-center gap-1.5 pt-6" aria-label={`Player ${index + 1} of ${state.players.length}`}>
        {state.players.map((p, i) => (
          <span key={p.id} className={`h-1.5 rounded-full transition-all duration-500 ${i < index ? "w-4 bg-gold/70" : i === index ? "w-8 bg-blush" : "w-4 bg-lavender/20"}`} />
        ))}
      </div>
      {open ? (
        <SecretView card={secretFor(state, player.id)} category={state.categoryLabel} nextName={next} onHide={onNext} />
      ) : (
        <PassScreen
          name={player.name}
          eyebrow={`Secret ${index + 1} of ${state.players.length}`}
          holdLabel="Hold to see your secret"
          onReveal={() => {
            playSound("reveal");
            setOpen(true);
          }}
        />
      )}
    </div>
  );
}

function ClueLog({ state, clues }: { state: PublicImp; clues: ImpClue[] }) {
  if (!clues.length) return null;
  const rounds = Array.from(new Set(clues.map((c) => c.round)));
  return (
    <div className="space-y-3">
      {rounds.map((r) => (
        <div key={r}>
          <p className="mb-2 font-condensed text-[0.68rem] font-semibold uppercase tracking-[0.25em] text-lavender">Round {r}</p>
          <div className="flex flex-wrap gap-2">
            {clues
              .filter((c) => c.round === r)
              .map((c, i) => (
                <motion.span
                  key={`${c.playerId}-${i}`}
                  className="flex items-center gap-2 rounded-full border border-lavender/15 bg-ink/50 py-1 pl-1 pr-3 text-sm"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                >
                  <Avatar name={nameOf(state, c.playerId)} size="sm" />
                  <span className="text-haze">{nameOf(state, c.playerId)}</span>
                  <span className="font-semibold text-ivory">{c.text}</span>
                </motion.span>
              ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function CluePhase({ state, index, onSubmit }: { state: PublicImp; index: number; onSubmit: (text: string) => void }) {
  const speakers = aliveOrder(state);
  const speaker = speakers[index];
  const [text, setText] = useState("");
  return (
    <div className="mx-auto w-full max-w-2xl px-5 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-8">
      <div className="text-center">
        <p className="eyebrow">
          Round {state.round} · Clue {index + 1} of {speakers.length}
        </p>
        <motion.div key={speaker} className="mt-6 flex justify-center" initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
          <Avatar name={nameOf(state, speaker)} size="xl" />
        </motion.div>
        <h2 className="mt-5 font-display text-3xl font-semibold sm:text-4xl">{nameOf(state, speaker)}, your clue</h2>
        <p className="mx-auto mt-3 max-w-md text-haze">Say one word about your secret out loud. Not too obvious, not too vague. Then note it below for everyone.</p>
      </div>
      <form
        className="panel mt-8 rounded-3xl p-4 sm:p-6"
        onSubmit={(e) => {
          e.preventDefault();
          playSound("select");
          onSubmit(text);
          setText("");
        }}
      >
        <label htmlFor="imp-clue" className="font-condensed text-xs font-semibold uppercase tracking-[0.25em] text-lavender">
          Clue note
        </label>
        <input
          id="imp-clue"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={24}
          placeholder="Optional"
          autoComplete="off"
          enterKeyHint="next"
          className="field mt-2"
        />
        <GlassButton type="submit" variant="primary" size="lg" className="mt-4 w-full" sound={false} iconRight={<ArrowRight className="h-4 w-4" />}>
          {index + 1 < speakers.length ? `Next: ${nameOf(state, speakers[index + 1])}` : "Everyone has spoken"}
        </GlassButton>
      </form>
      <div className="mt-8">
        <ClueLog state={state} clues={state.clues} />
      </div>
    </div>
  );
}

function DiscussPhase({ state, onMore, onVote }: { state: PublicImp; onMore: () => void; onVote: () => void }) {
  return (
    <div className="mx-auto w-full max-w-3xl px-5 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-8">
      <div className="text-center">
        <motion.div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-blush/40 bg-plum/60" animate={{ rotate: [0, -6, 6, 0] }} transition={{ duration: 3, repeat: Infinity }}>
          <MessageCircle className="h-9 w-9 text-blush" />
        </motion.div>
        <p className="eyebrow mt-6">Round {state.round}</p>
        <h2 className="mt-2 font-display text-3xl font-semibold sm:text-4xl">Who does not belong?</h2>
        <p className="mx-auto mt-3 max-w-md text-haze">Debate every clue. Ask questions. When the table is ready, vote, or hear one more round of clues first.</p>
      </div>
      <div className="panel mt-8 rounded-3xl p-4 sm:p-6">
        {state.clues.length ? <ClueLog state={state} clues={state.clues} /> : <p className="text-center text-sm text-dusk">No clues were noted. Trust your ears.</p>}
      </div>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <GlassButton variant="secondary" size="lg" className="flex-1" icon={<Repeat className="h-4 w-4" />} onClick={onMore}>
          Another round of clues
        </GlassButton>
        <GlassButton variant="primary" size="lg" className="flex-1" icon={<Vote className="h-4 w-4" />} sound="reveal" onClick={onVote}>
          Start the vote
        </GlassButton>
      </div>
      {state.eliminated.length > 0 && (
        <p className="mt-6 text-center text-sm text-dusk">Out of the game: {state.eliminated.map((e) => nameOf(state, e.id)).join(", ")}</p>
      )}
    </div>
  );
}

function SuspectGrid({ state, exclude, selected, onSelect }: { state: PublicImp; exclude?: string; selected: string | null; onSelect: (id: string) => void }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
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
            className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition-all duration-300 ${
              selected === id ? "border-blush bg-blush/15 shadow-[0_0_24px_-6px_rgba(233,177,210,.8)]" : "border-lavender/15 bg-ink/40 hover:border-lavender/40"
            }`}
          >
            <Avatar name={nameOf(state, id)} size="md" />
            <span className="min-w-0 flex-1 truncate font-semibold text-ivory">{nameOf(state, id)}</span>
            {selected === id && <Check className="h-4 w-4 text-blush" />}
          </button>
        ))}
    </div>
  );
}

function SecretVote({ state, index, onVote }: { state: PublicImp; index: number; onVote: (voterId: string, targetId: string) => void }) {
  const voters = aliveOrder(state);
  const voter = voters[index];
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState<string | null>(null);
  if (!open) {
    return (
      <PassScreen
        name={nameOf(state, voter)}
        eyebrow={`Secret ballot ${index + 1} of ${voters.length}`}
        holdLabel="Hold to vote"
        onReveal={() => setOpen(true)}
      />
    );
  }
  return (
    <div className="mx-auto w-full max-w-2xl px-5 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-8">
      <div className="text-center">
        <p className="eyebrow">Secret ballot</p>
        <h2 className="mt-2 font-display text-3xl font-semibold">{nameOf(state, voter)}, who is the Impostor?</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-haze">Your vote stays hidden until every ballot is in.</p>
      </div>
      <div className="mt-8">
        <SuspectGrid state={state} exclude={voter} selected={choice} onSelect={setChoice} />
      </div>
      <GlassButton
        variant="primary"
        size="lg"
        className="mt-6 w-full"
        disabled={!choice}
        icon={<Gavel className="h-4 w-4" />}
        sound="score"
        onClick={() => choice && onVote(voter, choice)}
      >
        Cast my vote
      </GlassButton>
    </div>
  );
}

function OpenVote({ state, onPick }: { state: PublicImp; onPick: (id: string | null) => void }) {
  const [choice, setChoice] = useState<string | null>(null);
  return (
    <div className="mx-auto w-full max-w-2xl px-5 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-8">
      <div className="text-center">
        <motion.div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-gold/40 bg-plum/60" animate={{ y: [0, -6, 0] }} transition={{ duration: 1.6, repeat: Infinity }}>
          <Hand className="h-9 w-9 text-gold" />
        </motion.div>
        <p className="eyebrow mt-6">Open vote</p>
        <h2 className="mt-2 font-display text-3xl font-semibold">Point on three</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-haze">Count down together and point at your suspect. Tap the player with the most fingers pointing at them.</p>
      </div>
      <div className="mt-8">
        <SuspectGrid state={state} selected={choice} onSelect={setChoice} />
      </div>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <GlassButton variant="ghost" size="lg" className="flex-1" onClick={() => onPick(null)}>
          It was a tie
        </GlassButton>
        <GlassButton variant="primary" size="lg" className="flex-1" disabled={!choice} icon={<Gavel className="h-4 w-4" />} onClick={() => choice && onPick(choice)}>
          Reveal this player
        </GlassButton>
      </div>
    </div>
  );
}

function TallyView({ state, tally, onContinue }: { state: PublicImp; tally: Tally; onContinue: () => void }) {
  const later = useLater();
  const [flipped, setFlipped] = useState(false);
  const entries = Object.entries(tally.counts).sort((a, b) => b[1] - a[1]);
  const max = Math.max(1, ...entries.map((e) => e[1]));

  useEffect(() => {
    if (!tally.eliminatedId) {
      playSound("neutral");
      return;
    }
    playSound("whoosh");
    later(() => {
      setFlipped(true);
      playSound(tally.wasImpostor ? "correct" : "wrong");
      haptic(tally.wasImpostor ? 30 : [20, 40, 20]);
    }, 1800);
  }, [tally, later]);

  return (
    <div className="mx-auto w-full max-w-2xl px-5 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-8 text-center">
      <p className="eyebrow">The verdict</p>
      {entries.length > 1 && (
        <div className="panel mx-auto mt-6 max-w-md space-y-2 rounded-3xl p-4 text-left">
          {entries.map(([id, n], i) => (
            <div key={id} className="flex items-center gap-3">
              <span className="w-24 truncate text-sm text-ivory">{nameOf(state, id)}</span>
              <div className="h-3 flex-1 overflow-hidden rounded-full bg-ink/60">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-mystic to-blush"
                  initial={{ width: 0 }}
                  animate={{ width: `${(n / max) * 100}%` }}
                  transition={{ delay: 0.2 + i * 0.12, duration: 0.6 }}
                />
              </div>
              <span className="w-6 text-right font-display text-ivory">{n}</span>
            </div>
          ))}
        </div>
      )}

      {tally.eliminatedId ? (
        <>
          <div className="perspective mt-8 flex justify-center">
            <motion.div
              className="preserve-3d relative h-72 w-56"
              animate={{ rotateY: flipped ? 180 : 0 }}
              transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="backface-hidden absolute inset-0 flex flex-col items-center justify-center rounded-[24px] border-2 border-lavender/40 bg-[linear-gradient(160deg,#4a2d78,#1b1230)]">
                <Avatar name={nameOf(state, tally.eliminatedId)} size="xl" />
                <p className="mt-4 font-display text-2xl text-ivory">{nameOf(state, tally.eliminatedId)}</p>
                <motion.p className="mt-2 text-sm text-haze" animate={{ opacity: [0.4, 1, 0.4] }} transition={{ duration: 1.2, repeat: Infinity }}>
                  is revealed as...
                </motion.p>
              </div>
              <div
                className={`backface-hidden absolute inset-0 flex flex-col items-center justify-center rounded-[24px] border-2 [transform:rotateY(180deg)] ${
                  tally.wasImpostor ? "border-ember/70 bg-[linear-gradient(160deg,#3b1020,#12060c)]" : "border-gold/60 bg-[linear-gradient(160deg,#5a4a2a,#1b1230)]"
                }`}
              >
                {flipped && (
                  <>
                    <MaskEmblem kind={tally.wasImpostor ? "oni" : "lantern"} />
                    <p className={`mt-4 font-display text-2xl ${tally.wasImpostor ? "text-ember" : "text-gold"}`}>{tally.wasImpostor ? "An Impostor" : "A Civilian"}</p>
                    <p className="mt-1 text-sm text-haze">{nameOf(state, tally.eliminatedId)} leaves the game</p>
                  </>
                )}
              </div>
            </motion.div>
          </div>
        </>
      ) : (
        <div className="mt-10">
          <MaskEmblem kind="sparkle" className="mx-auto h-16 w-16 text-gold" />
          <h2 className="mt-4 font-display text-3xl font-semibold">A tied vote</h2>
          <p className="mx-auto mt-2 max-w-sm text-haze">No one leaves this round. The suspicion lingers.</p>
        </div>
      )}

      <motion.div initial={{ opacity: 0 }} animate={{ opacity: !tally.eliminatedId || flipped ? 1 : 0 }} className="mx-auto mt-8 max-w-sm">
        <GlassButton variant="primary" size="lg" className="w-full" disabled={!!tally.eliminatedId && !flipped} iconRight={<ArrowRight className="h-4 w-4" />} onClick={onContinue}>
          Continue
        </GlassButton>
      </motion.div>
    </div>
  );
}

function LastGuess({ state, impostorId, onGuess }: { state: PublicImp; impostorId: string; onGuess: (text: string) => void }) {
  const [text, setText] = useState("");
  return (
    <div className="mx-auto w-full max-w-xl px-5 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-10 text-center">
      <MaskEmblem kind="oni" className="mx-auto h-24 w-24" />
      <p className="eyebrow mt-6">One last chance</p>
      <h2 className="mt-2 font-display text-3xl font-semibold">{nameOf(state, impostorId)}, name the secret word</h2>
      <p className="mx-auto mt-3 max-w-md text-haze">Caught, but not finished. Guess the civilians&apos; word to steal the win. Category: {state.categoryLabel}.</p>
      <form
        className="panel mt-8 rounded-3xl p-4 text-left sm:p-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (text.trim()) onGuess(text);
        }}
      >
        <label htmlFor="last-guess" className="font-condensed text-xs font-semibold uppercase tracking-[0.25em] text-lavender">
          Your guess
        </label>
        <input id="last-guess" value={text} onChange={(e) => setText(e.target.value)} maxLength={32} autoComplete="off" className="field mt-2" />
        <GlassButton type="submit" variant="danger" size="lg" className="mt-4 w-full" disabled={!text.trim()} sound={false}>
          Lock the guess
        </GlassButton>
      </form>
    </div>
  );
}

function ImpResults({
  state,
  onRematch,
  onLobby,
  onDashboard,
}: {
  state: ImpState;
  onRematch: () => void;
  onLobby: () => void;
  onDashboard: () => void;
}) {
  if (state.phase.kind !== "over") return null;
  const { winner, reason } = state.phase;
  const impostors = state.impostorIds.map((id) => nameOf(state, id));
  const duration = Math.round(((state.endedAt ?? state.startedAt) - state.startedAt) / 1000);
  return (
    <div className="relative mx-auto w-full max-w-3xl px-4 pb-[calc(env(safe-area-inset-bottom)+40px)] pt-6 sm:px-8 sm:pt-10">
      <ResultsHero
        tone={winner === "civilians" ? "gold" : "dark"}
        emblem={<MaskEmblem kind={winner === "civilians" ? "lantern" : "oni"} className="h-20 w-20" />}
        eyebrow={winner === "civilians" ? "The masks fall" : "The shadows prevail"}
        title={winner === "civilians" ? "Civilians win" : impostors.length > 1 ? "Impostors win" : "The Impostor wins"}
        titleClass={winner === "civilians" ? "text-gold" : "text-ember"}
        subtitle={reason}
      />
      <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat icon={<Sparkles className="h-5 w-5" />} label="Rounds" value={state.round} />
        <Stat icon={<Users className="h-5 w-5" />} label="Players" value={state.players.length} />
        <Stat icon={<MessageCircle className="h-5 w-5" />} label="Clues" value={state.clues.length} />
        <Stat icon={<Gavel className="h-5 w-5" />} label="Time" value={formatDuration(duration)} />
      </div>
      <ResultsSection title="The secrets">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-gold/30 bg-gold/5 p-5 text-center">
            <MaskEmblem kind="lantern" className="mx-auto h-12 w-12" />
            <p className="mt-2 font-condensed text-xs uppercase tracking-[0.25em] text-haze">Civilian word</p>
            <p className="mt-1 font-display text-3xl text-gold">{state.civilianWord}</p>
          </div>
          <div className="rounded-2xl border border-ember/30 bg-ember/5 p-5 text-center">
            <MaskEmblem kind="oni" className="mx-auto h-12 w-12" />
            <p className="mt-2 font-condensed text-xs uppercase tracking-[0.25em] text-haze">{impostors.length > 1 ? "Impostors" : "Impostor"}</p>
            <p className="mt-1 font-display text-3xl text-ember">{impostors.join(" & ")}</p>
            <p className="mt-1 text-sm text-haze">{state.impostorWord ? `Their word was ${state.impostorWord}` : "Played without a word"}</p>
          </div>
        </div>
      </ResultsSection>
      {state.eliminated.length > 0 && (
        <ResultsSection title="Eliminations">
          <ol className="space-y-2">
            {state.eliminated.map((e, i) => (
              <li key={i} className="flex items-center gap-3 rounded-xl border border-lavender/10 bg-ink/40 px-4 py-2.5">
                <span className="font-condensed text-xs uppercase tracking-[0.2em] text-dusk">Round {e.round}</span>
                <span className="flex-1 text-ivory">{nameOf(state, e.id)}</span>
                <span className={e.wasImpostor ? "text-ember" : "text-gold"}>{e.wasImpostor ? "Impostor" : "Civilian"}</span>
              </li>
            ))}
          </ol>
        </ResultsSection>
      )}
      {state.clues.length > 0 && (
        <ResultsSection title="Every clue">
          <ClueLog state={state} clues={state.clues} />
        </ResultsSection>
      )}
      <ResultsActions onRematch={onRematch} onLobby={onLobby} onDashboard={onDashboard} rematchLabel="New secrets, same table" />
    </div>
  );
}

/* ------------------------------------------------------------------ */

export function ImpostorApp() {
  const gate = useGate();
  const later = useLater();
  const [stored, setLobby] = usePersistentState<ImpLobby>("imp:lobby", DEFAULT_LOBBY);
  const lobby = safeLobby(stored);
  const { state, loaded, dispatch, start, clear } = useGameSession<ImpState, ImpAction>({
    key: "imp:session",
    reducer: impReducer,
    secretFields: ["impostorIds", "civilianWord", "impostorWord", "votes"],
    sanitize: sanitizeImpostor,
  });
  const [dealing, setDealing] = useState(false);

  const launch = (names: { id: string; name: string }[], settings: ImpSettings) => {
    setDealing(true);
    playSound("whoosh");
    later(() => {
      start(createImpostor({ players: finalizeNames(names), settings, rng: cryptoRng(), now: Date.now() }));
      setDealing(false);
    }, 1300);
  };

  useEffect(() => {
    if (!state || state.phase.kind !== "over") return;
    const { winner, reason } = state.phase;
    const impostors = state.players.filter((p) => state.impostorIds.includes(p.id)).map((p) => p.name);
    recordGame({
      id: state.id,
      game: "impostor",
      at: state.endedAt ?? Date.now(),
      durationSec: Math.round(((state.endedAt ?? state.startedAt) - state.startedAt) / 1000),
      winnerLabel: winner === "civilians" ? "Civilians" : "Impostors",
      winnerTeam: null,
      players: state.players.map((p) => p.name),
      winners: winner === "civilians" ? state.players.map((p) => p.name).filter((n) => !impostors.includes(n)) : impostors,
      summary: reason,
    });
  }, [state]);

  const maxImp = maxImpostors(lobby.names.length);
  const set = (patch: Partial<ImpSettings>) => setLobby({ ...lobby, settings: { ...lobby.settings, ...patch } });

  let screen: React.ReactNode;
  let key: string;
  if (!loaded) {
    key = "loading";
    screen = <div className="flex-1" />;
  } else if (!state) {
    key = "lobby";
    screen = (
      <LobbyFrame
        gameId="impostor"
        playersHint="3 to 12 players"
        footnote="Names appear on the pass screens so everyone knows whose turn it is."
        error={null}
        ready={`${lobby.names.length} players ready. ${Math.min(lobby.settings.impostors, maxImp) > 1 ? "Two impostors" : "One impostor"} hides among you.`}
        onStart={() => launch(lobby.names, { ...lobby.settings, impostors: Math.min(lobby.settings.impostors, maxImp) as 1 | 2 })}
        players={<NameList names={lobby.names} onChange={(names) => setLobby({ ...lobby, names })} min={3} max={12} />}
        settings={
          <>
            <Field label="Impostor mode">
              <Segmented
                label="Impostor mode"
                value={lobby.settings.mode}
                onChange={(v) => set({ mode: v })}
                options={[
                  { value: "twin" as const, label: "Twin word", hint: "A similar word" },
                  { value: "blind" as const, label: "Blind", hint: "No word at all" },
                ]}
              />
            </Field>
            <Field label="Impostors" hint={maxImp < 2 ? "Two need 6 players" : undefined}>
              <Segmented
                label="Impostors"
                size="sm"
                value={Math.min(lobby.settings.impostors, maxImp) as 1 | 2}
                onChange={(v) => set({ impostors: v })}
                options={maxImp >= 2 ? [{ value: 1 as const, label: "One" }, { value: 2 as const, label: "Two" }] : [{ value: 1 as const, label: "One" }]}
              />
            </Field>
            <Field label="Category">
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Category">
                {(["random", ...Object.keys(CATEGORY_LABEL)] as (ImpostorCategory | "random")[]).map((c) => {
                  const active = lobby.settings.category === c;
                  return (
                    <button
                      key={c}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => {
                        playSound("tap");
                        set({ category: c });
                      }}
                      className={`rounded-full border px-3.5 py-1.5 font-condensed text-[0.8rem] font-semibold uppercase tracking-[0.12em] transition-all duration-300 ${
                        active ? "border-blush/60 bg-gradient-to-b from-mystic/60 to-royal/70 text-ivory" : "border-lavender/15 bg-ink/40 text-haze hover:text-ivory"
                      }`}
                    >
                      {c === "random" ? "Random" : CATEGORY_LABEL[c]}
                    </button>
                  );
                })}
              </div>
            </Field>
            <Field label="Voting">
              <Segmented
                label="Voting"
                value={lobby.settings.voteMode}
                onChange={(v) => set({ voteMode: v })}
                options={[
                  { value: "secret" as const, label: "Secret ballot", hint: "Pass the phone" },
                  { value: "open" as const, label: "Open table", hint: "Point on three" },
                ]}
              />
            </Field>
            {lobby.settings.mode === "blind" && (
              <Toggle
                checked={lobby.settings.lastGuess}
                onChange={(v) => set({ lastGuess: v })}
                label="Last chance guess"
                description="A caught impostor can still win by naming the secret word."
              />
            )}
          </>
        }
      />
    );
  } else {
    const p = state.phase;
    switch (p.kind) {
      case "reveal":
        key = `reveal-${p.index}`;
        screen = <RevealPhase state={state} index={p.index} onNext={() => dispatch({ type: "revealNext" })} />;
        break;
      case "clues":
        key = `clues-${state.round}-${p.index}`;
        screen = <CluePhase state={publicImp(state)} index={p.index} onSubmit={(text) => dispatch({ type: "submitClue", text })} />;
        break;
      case "discuss":
        key = `discuss-${state.round}`;
        screen = <DiscussPhase state={publicImp(state)} onMore={() => dispatch({ type: "moreClues" })} onVote={() => dispatch({ type: "startVote" })} />;
        break;
      case "vote":
        key = `vote-${state.round}-${p.index}`;
        screen = <SecretVote state={publicImp(state)} index={p.index} onVote={(voterId, targetId) => dispatch({ type: "castVote", voterId, targetId })} />;
        break;
      case "openVote":
        key = `open-${state.round}`;
        screen = <OpenVote state={publicImp(state)} onPick={(targetId) => dispatch({ type: "openVote", targetId })} />;
        break;
      case "tally":
        key = `tally-${state.round}`;
        screen = (
          <TallyView
            state={publicImp(state)}
            tally={p.tally}
            onContinue={() => {
              const next = impReducer(state, { type: "resolveTally", now: Date.now() });
              if (next.phase.kind === "over") playSound(next.phase.winner === "civilians" ? "victory" : "defeat");
              dispatch({ type: "resolveTally", now: Date.now() });
            }}
          />
        );
        break;
      case "lastGuess":
        key = "lastGuess";
        screen = (
          <LastGuess
            state={publicImp(state)}
            impostorId={p.impostorId}
            onGuess={(text) => {
              const correct = normalize(text) === normalize(state.civilianWord);
              playSound(correct ? "defeat" : "victory");
              dispatch({ type: "lastGuess", correct, now: Date.now() });
            }}
          />
        );
        break;
      default:
        key = `over-${state.id}`;
        screen = (
          <ImpResults
            state={state}
            onRematch={() => launch(lobby.names, state.settings)}
            onLobby={clear}
            onDashboard={() => {
              clear();
              gate("/play");
            }}
          />
        );
    }
  }

  return (
    <GameShell game="impostor" inProgress={!!state && state.phase.kind !== "over"} onQuit={clear}>
      <AnimatePresence mode="wait">
        <motion.div
          key={key}
          className="flex flex-1 flex-col"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -14 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        >
          {screen}
        </motion.div>
      </AnimatePresence>
      <AnimatePresence>{dealing && <DealOverlay label="Choosing the impostor" />}</AnimatePresence>
    </GameShell>
  );
}
