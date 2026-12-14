"use client";

import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, EyeOff, Lock, RefreshCw, Send, ShieldAlert, Sparkles, Target, Trophy } from "lucide-react";
import { useEffect, useState } from "react";
import { DealOverlay } from "@/components/game/DealOverlay";
import { GameShell } from "@/components/game/GameShell";
import { LobbyFrame } from "@/components/game/LobbyFrame";
import { PassScreen } from "@/components/game/PassScreen";
import { formatDuration, ResultsActions, ResultsHero, ResultsSection, Stat } from "@/components/game/ResultsParts";
import { defaultRoster, RosterEditor } from "@/components/game/RosterEditor";
import { useGameSession, usePersistentState } from "@/components/game/useGameSession";
import { useLater } from "@/components/game/useLater";
import { useGate } from "@/components/transitions/Gate";
import { Field, Segmented, Toggle } from "@/components/ui/controls";
import { GlassButton } from "@/components/ui/GlassButton";
import { cryptoRng } from "@/lib/random";
import { playSound } from "@/lib/sound";
import { recordGame } from "@/lib/stats";
import { finalizeNames, otherTeam, TEAM_LABEL, TEAMS, validateTeams, type RosterPlayer, type Team } from "@/lib/games/teams";
import {
  currentSeer,
  createResonance,
  DEFAULT_RES_SETTINGS,
  resReducer,
  sanitizeResonance,
  teamPlayers,
  publicRes,
  type PublicRes,
  type ResAction,
  type ResSettings,
  type ResState,
  type ResTurn,
} from "@/lib/games/resonance/engine";
import { Dial } from "./Dial";

interface ResLobby {
  players: RosterPlayer[];
  settings: ResSettings;
}

const DEFAULT_LOBBY: ResLobby = { players: defaultRoster(4), settings: DEFAULT_RES_SETTINGS };

function safeLobby(v: ResLobby): ResLobby {
  const ok =
    v &&
    Array.isArray(v.players) &&
    v.players.length >= 4 &&
    v.players.length <= 12 &&
    v.players.every((p) => p && typeof p.id === "string" && typeof p.name === "string" && (p.team === "red" || p.team === "blue"));
  return ok ? { players: v.players, settings: { ...DEFAULT_RES_SETTINGS, ...(v.settings ?? {}) } } : DEFAULT_LOBBY;
}

const teamText = (t: Team) => (t === "red" ? "text-red-team" : "text-blue-team");

function Scoreboard({ state }: { state: PublicRes }) {
  const goal = state.settings.goal;
  return (
    <div className="flex items-stretch justify-between gap-2">
      {TEAMS.map((t) => {
        const pct = Math.min(100, (state.scores[t] / goal) * 100);
        const active = state.currentTeam === t;
        return (
          <div
            key={t}
            className={`relative flex flex-1 items-center gap-3 overflow-hidden rounded-2xl border px-3 py-2 sm:max-w-[260px] sm:px-4 ${
              t === "red" ? "border-red-team/40 bg-red-deep/20" : "flex-row-reverse border-blue-team/40 bg-blue-deep/20 text-right"
            } ${active ? "" : "opacity-70"}`}
          >
            <motion.span
              aria-hidden
              className={`absolute inset-y-0 ${t === "red" ? "left-0 bg-red-team/15" : "right-0 bg-blue-team/15"}`}
              initial={false}
              animate={{ width: `${pct}%` }}
              transition={{ type: "spring", stiffness: 90, damping: 18 }}
            />
            <svg viewBox="0 0 100 100" className="relative h-8 w-8 shrink-0" aria-hidden>
              <use href={t === "red" ? "#nk-kitsune" : "#nk-wave"} />
            </svg>
            <div className="relative min-w-0">
              <p className={`font-condensed text-[0.62rem] font-semibold uppercase tracking-[0.2em] ${teamText(t)}`}>{TEAM_LABEL[t]}</p>
              <p className="font-display text-xl leading-tight text-ivory">
                <motion.span key={state.scores[t]} initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="inline-block">
                  {state.scores[t]}
                </motion.span>
                <span className="text-sm text-dusk"> / {goal}</span>
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function SeerView({ state, onClue, onRedraw, onHide }: { state: ResState; onClue: (c: string) => void; onRedraw: () => void; onHide: () => void }) {
  const team = state.currentTeam;
  const seer = currentSeer(state);
  const [clue, setClue] = useState("");
  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-5 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className={`eyebrow ${teamText(team)}`}>{TEAM_LABEL[team]} Seer</p>
          <p className="mt-1 font-display text-2xl text-ivory">{seer.name}, the target hides here</p>
        </div>
        <span className="flex items-center gap-2 rounded-full border border-ember/40 bg-ember/10 px-3 py-1.5 text-xs text-ember">
          <ShieldAlert className="h-3.5 w-3.5" /> Private screen
        </span>
      </div>
      <div className="mt-6">
        <Dial value={state.target} target={state.target} left={state.spectrum.left} right={state.spectrum.right} />
      </div>
      <div className="mt-3 flex justify-center">
        <GlassButton variant="ghost" size="sm" icon={<RefreshCw className="h-4 w-4" />} sound="flip" onClick={onRedraw}>
          Draw another card
        </GlassButton>
      </div>
      <form
        className="panel mt-5 rounded-3xl p-4 sm:p-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (!clue.trim()) return;
          playSound("reveal");
          onClue(clue);
        }}
      >
        <label htmlFor="res-clue" className="font-condensed text-xs font-semibold uppercase tracking-[0.25em] text-lavender">
          Your clue
        </label>
        <input
          id="res-clue"
          value={clue}
          onChange={(e) => setClue(e.target.value)}
          maxLength={40}
          placeholder="A thing, a name, a feeling"
          autoComplete="off"
          enterKeyHint="send"
          className="field mt-2 !text-xl"
        />
        <p className="mt-2 text-xs text-dusk">
          Something that sits right at the target between {state.spectrum.left} and {state.spectrum.right}. No numbers.
        </p>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <GlassButton type="submit" variant={team === "red" ? "red" : "blue"} size="lg" className="flex-1" disabled={!clue.trim()} sound={false} icon={<Send className="h-4 w-4" />}>
            Give clue
          </GlassButton>
          <GlassButton type="button" variant="ghost" size="lg" icon={<EyeOff className="h-4 w-4" />} onClick={onHide}>
            Hide
          </GlassButton>
        </div>
      </form>
    </div>
  );
}

function GuessView({ state, onDial, onLock }: { state: PublicRes; onDial: (v: number) => void; onLock: () => void }) {
  const team = state.currentTeam;
  const seer = currentSeer(state);
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 pb-[calc(env(safe-area-inset-bottom)+20px)] pt-4 sm:px-6">
      <Scoreboard state={state} />
      <div className="mt-6 text-center">
        <p className={`eyebrow ${teamText(team)}`}>
          {TEAM_LABEL[team]} · {seer.name} said
        </p>
        <motion.p
          className="mt-2 font-display text-4xl font-semibold text-ivory sm:text-5xl"
          initial={{ opacity: 0, scale: 0.9, letterSpacing: "0.2em" }}
          animate={{ opacity: 1, scale: 1, letterSpacing: "0.02em" }}
        >
          {state.clue}
        </motion.p>
        <p className="mt-2 text-sm text-haze">Drag the needle or use the arrow keys. {seer.name} stays silent.</p>
      </div>
      <div className="mt-6 flex flex-1 items-center">
        <Dial value={state.dial} onChange={onDial} interactive left={state.spectrum.left} right={state.spectrum.right} />
      </div>
      <GlassButton variant={team === "red" ? "red" : "blue"} size="lg" className="mt-6 w-full" icon={<Lock className="h-4 w-4" />} sound="reveal" onClick={onLock}>
        Lock the dial
      </GlassButton>
    </div>
  );
}

function RivalView({ state, onCall }: { state: PublicRes; onCall: (c: "left" | "right" | null) => void }) {
  const rival = otherTeam(state.currentTeam);
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 pb-[calc(env(safe-area-inset-bottom)+20px)] pt-4 sm:px-6">
      <Scoreboard state={state} />
      <div className="mt-6 text-center">
        <p className={`eyebrow ${teamText(rival)}`}>Rival call</p>
        <h2 className="mt-2 font-display text-3xl font-semibold">{TEAM_LABEL[rival]}, left or right?</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-haze">
          Is the true target further toward {state.spectrum.left} or toward {state.spectrum.right}? A correct call steals a point unless they hit the center.
        </p>
      </div>
      <div className="mt-6 flex flex-1 items-center">
        <Dial value={state.dial} left={state.spectrum.left} right={state.spectrum.right} />
      </div>
      <div className="mt-6 grid grid-cols-2 gap-3">
        <GlassButton variant={rival === "red" ? "red" : "blue"} size="lg" icon={<ArrowLeft className="h-4 w-4" />} onClick={() => onCall("left")}>
          Left
        </GlassButton>
        <GlassButton variant={rival === "red" ? "red" : "blue"} size="lg" iconRight={<ArrowRight className="h-4 w-4" />} onClick={() => onCall("right")}>
          Right
        </GlassButton>
      </div>
      <button type="button" className="mx-auto mt-4 text-sm text-haze underline-offset-4 hover:text-ivory hover:underline" onClick={() => onCall(null)}>
        Skip the call
      </button>
    </div>
  );
}

const POINT_TEXT: Record<number, string> = { 4: "Bullseye", 3: "So close", 2: "In the zone", 0: "Off the mark" };

function RevealView({ state, result, onContinue }: { state: PublicRes; result: ResTurn; onContinue: () => void }) {
  const later = useLater();
  const [shown, setShown] = useState(false);
  useEffect(() => {
    playSound("whoosh");
    later(() => {
      setShown(true);
      playSound(result.points === 4 ? "victory" : result.points > 0 ? "correct" : "wrong");
    }, 1300);
  }, [result, later]);
  const rival = otherTeam(result.team);
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 pb-[calc(env(safe-area-inset-bottom)+20px)] pt-4 sm:px-6">
      <Scoreboard state={state} />
      <div className="mt-6 text-center">
        <p className={`eyebrow ${teamText(result.team)}`}>The clue was {result.clue}</p>
      </div>
      <div className="mt-4">
        <Dial value={result.dial} target={result.target} revealDelay={0.5} left={result.spectrum.left} right={result.spectrum.right} />
      </div>
      <AnimatePresence>
        {shown && (
          <motion.div className="mt-6 text-center" initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 200, damping: 14 }}>
            <p className="font-display text-5xl font-semibold text-gold text-glow">+{result.points}</p>
            <p className="mt-1 font-condensed text-sm uppercase tracking-[0.3em] text-ivory">{POINT_TEXT[result.points]}</p>
            {result.rivalCall && (
              <p className="mt-3 text-sm text-haze">
                {TEAM_LABEL[rival]} called {result.rivalCall}.{" "}
                {result.rivalPoint ? <span className="text-gold">They steal a point.</span> : result.points === 4 ? "No steal on a bullseye." : "Wrong call."}
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
      <motion.div className="mt-auto pt-6" initial={{ opacity: 0 }} animate={{ opacity: shown ? 1 : 0 }}>
        <GlassButton variant="primary" size="lg" className="w-full" disabled={!shown} sound="turn" onClick={onContinue}>
          Continue
        </GlassButton>
      </motion.div>
    </div>
  );
}

function ResResults({
  state,
  onRematch,
  onLobby,
  onDashboard,
}: {
  state: ResState;
  onRematch: () => void;
  onLobby: () => void;
  onDashboard: () => void;
}) {
  if (state.phase.kind !== "over") return null;
  const winner = state.phase.winner;
  const duration = Math.round(((state.endedAt ?? state.startedAt) - state.startedAt) / 1000);
  const bulls = state.results.filter((r) => r.points === 4).length;
  const best = [...state.results].sort((a, b) => b.points - a.points || Math.abs(a.target - a.dial) - Math.abs(b.target - b.dial))[0];
  return (
    <div className="relative mx-auto w-full max-w-3xl px-4 pb-[calc(env(safe-area-inset-bottom)+40px)] pt-6 sm:px-8 sm:pt-10">
      <ResultsHero
        tone={winner}
        emblem={
          <svg viewBox="0 0 100 100" className="h-20 w-20" aria-hidden>
            <use href={winner === "red" ? "#nk-kitsune" : "#nk-wave"} />
          </svg>
        }
        eyebrow="Perfectly in tune"
        title={`${TEAM_LABEL[winner]} wins`}
        titleClass={teamText(winner)}
        subtitle={`Final score ${state.scores.red} to ${state.scores.blue}.`}
      />
      <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat icon={<Trophy className="h-5 w-5" />} label="Red" value={state.scores.red} />
        <Stat icon={<Trophy className="h-5 w-5" />} label="Blue" value={state.scores.blue} />
        <Stat icon={<Target className="h-5 w-5" />} label="Bullseyes" value={bulls} />
        <Stat icon={<Sparkles className="h-5 w-5" />} label="Time" value={formatDuration(duration)} />
      </div>
      {best && (
        <ResultsSection title="Closest read">
          <div className="panel rounded-2xl p-4 text-center">
            <p className="text-sm text-haze">
              {best.spectrum.left} to {best.spectrum.right}
            </p>
            <p className="mt-1 font-display text-2xl text-ivory">{best.clue}</p>
            <p className={`mt-1 text-sm ${teamText(best.team)}`}>
              {TEAM_LABEL[best.team]} scored {best.points}
            </p>
          </div>
        </ResultsSection>
      )}
      <ResultsSection title="Every turn">
        <ol className="space-y-2">
          {state.results.map((r) => (
            <li key={r.turn} className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border border-lavender/10 bg-ink/40 px-4 py-2.5 text-sm">
              <span className={`h-2 w-2 rounded-full ${r.team === "red" ? "bg-red-team" : "bg-blue-team"}`} aria-hidden />
              <span className="min-w-0 flex-1 text-haze">
                {r.spectrum.left} to {r.spectrum.right}: <span className="text-ivory">{r.clue}</span>
              </span>
              <span className="font-display text-gold">+{r.points}</span>
              {r.rivalPoint && <span className="text-xs text-haze">rival +1</span>}
            </li>
          ))}
        </ol>
      </ResultsSection>
      <ResultsActions onRematch={onRematch} onLobby={onLobby} onDashboard={onDashboard} rematchLabel="Play again" />
    </div>
  );
}

export function ResonanceApp() {
  const gate = useGate();
  const later = useLater();
  const [stored, setLobby] = usePersistentState<ResLobby>("res:lobby", DEFAULT_LOBBY);
  const lobby = safeLobby(stored);
  const { state, loaded, dispatch, start, clear } = useGameSession<ResState, ResAction>({
    key: "res:session",
    reducer: resReducer,
    secretFields: ["target"],
    sanitize: sanitizeResonance,
  });
  const [dealing, setDealing] = useState(false);

  const launch = (roster: RosterPlayer[], settings: ResSettings) => {
    setDealing(true);
    playSound("whoosh");
    later(() => {
      const players = finalizeNames(roster).map((p) => ({ id: p.id, name: p.name, team: p.team }));
      start(createResonance({ players, settings, rng: cryptoRng(), now: Date.now() }));
      setDealing(false);
    }, 1300);
  };

  useEffect(() => {
    if (!state || state.phase.kind !== "over") return;
    const winner = state.phase.winner;
    recordGame({
      id: state.id,
      game: "resonance",
      at: state.endedAt ?? Date.now(),
      durationSec: Math.round(((state.endedAt ?? state.startedAt) - state.startedAt) / 1000),
      winnerLabel: TEAM_LABEL[winner],
      winnerTeam: winner,
      players: state.players.map((p) => p.name),
      winners: teamPlayers(state, winner).map((p) => p.name),
      summary: `${TEAM_LABEL[winner]} won ${state.scores[winner]} to ${state.scores[otherTeam(winner)]}.`,
    });
  }, [state]);

  const phase = state?.phase.kind;
  useEffect(() => {
    if (phase !== "seer") return;
    const onHide = () => document.visibilityState === "hidden" && dispatch({ type: "closeSeer" });
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [phase, dispatch]);

  let screen: React.ReactNode;
  let key: string;
  let tint: "neutral" | "red" | "blue" = "neutral";
  if (!loaded) {
    key = "loading";
    screen = <div className="flex-1" />;
  } else if (!state) {
    key = "lobby";
    screen = (
      <LobbyFrame
        gameId="resonance"
        playersHint="4 to 12 players"
        footnote="Tap a team badge to switch teams. Every player takes a turn as Seer."
        error={validateTeams(lobby.players)}
        ready={`${lobby.players.length} players ready. First to ${lobby.settings.goal} points wins.`}
        onStart={() => launch(lobby.players, lobby.settings)}
        players={<RosterEditor players={lobby.players} onChange={(p) => setLobby({ ...lobby, players: p })} min={4} max={12} />}
        settings={
          <>
            <Field label="Points to win">
              <Segmented
                label="Points to win"
                value={lobby.settings.goal}
                onChange={(v) => setLobby({ ...lobby, settings: { ...lobby.settings, goal: v } })}
                options={[
                  { value: 7, label: "Quick", hint: "7 points" },
                  { value: 10, label: "Classic", hint: "10 points" },
                  { value: 15, label: "Epic", hint: "15 points" },
                ]}
              />
            </Field>
            <Toggle
              checked={lobby.settings.rivalCall}
              onChange={(v) => setLobby({ ...lobby, settings: { ...lobby.settings, rivalCall: v } })}
              label="Rival calls"
              description="After each guess the other team calls left or right to steal a point."
            />
          </>
        }
      />
    );
  } else {
    tint = state.phase.kind === "over" ? state.phase.winner : state.phase.kind === "rival" ? otherTeam(state.currentTeam) : state.currentTeam;
    switch (state.phase.kind) {
      case "handoff": {
        const seer = currentSeer(state);
        key = `handoff-${state.turn}`;
        screen = (
          <PassScreen
            name={seer.name}
            team={state.currentTeam}
            eyebrow={`Turn ${state.turn} · ${TEAM_LABEL[state.currentTeam]} Seer`}
            message={`Only ${seer.name} may see where the target hides. Everyone else, eyes off the phone.`}
            holdLabel="Hold to see the target"
            onReveal={() => dispatch({ type: "openSeer" })}
            footer={<Scoreboard state={publicRes(state)} />}
          />
        );
        break;
      }
      case "seer":
        key = `seer-${state.turn}`;
        screen = (
          <SeerView
            state={state}
            onClue={(clue) => dispatch({ type: "giveClue", clue })}
            onRedraw={() => dispatch({ type: "redraw", rng: cryptoRng() })}
            onHide={() => dispatch({ type: "closeSeer" })}
          />
        );
        break;
      case "guess":
        key = `guess-${state.turn}`;
        screen = <GuessView state={publicRes(state)} onDial={(value) => dispatch({ type: "setDial", value })} onLock={() => dispatch({ type: "lockDial" })} />;
        break;
      case "rival":
        key = `rival-${state.turn}`;
        screen = <RivalView state={publicRes(state)} onCall={(call) => dispatch({ type: "rivalCall", call })} />;
        break;
      case "reveal":
        key = `reveal-${state.turn}`;
        screen = <RevealView state={publicRes(state)} result={state.phase.result} onContinue={() => dispatch({ type: "continue", rng: cryptoRng(), now: Date.now() })} />;
        break;
      default:
        key = `over-${state.id}`;
        screen = (
          <ResResults
            state={state}
            onRematch={() => launch(lobby.players, state.settings)}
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
    <GameShell game="resonance" tint={tint} inProgress={!!state && phase !== "over"} onQuit={clear}>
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
      <AnimatePresence>{dealing && <DealOverlay label="Tuning the dial" />}</AnimatePresence>
    </GameShell>
  );
}
