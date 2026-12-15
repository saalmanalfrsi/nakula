"use client";

import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, EyeOff, Lock, RefreshCw, Send, ShieldAlert, Sparkles, Target, Trophy } from "lucide-react";
import { useEffect, useState } from "react";
import { DealOverlay } from "@/components/game/DealOverlay";
import { GameShell } from "@/components/game/GameShell";
import { LobbyFrame } from "@/components/game/LobbyFrame";
import { PassScreen } from "@/components/game/PassScreen";
import { ResultsActions, ResultsHero, ResultsSection, Stat, useDuration } from "@/components/game/ResultsParts";
import { defaultRoster, RosterEditor } from "@/components/game/RosterEditor";
import { useGameSession, usePersistentState } from "@/components/game/useGameSession";
import { useLater } from "@/components/game/useLater";
import { useGate } from "@/components/transitions/Gate";
import { TourStage } from "@/components/tour/Tour";
import { Field, Segmented, Toggle } from "@/components/ui/controls";
import { GlassButton } from "@/components/ui/GlassButton";
import { defineCopy, getLang, useCopy } from "@/lib/i18n";
import { cryptoRng } from "@/lib/random";
import { playSound } from "@/lib/sound";
import { recordGame } from "@/lib/stats";
import { COMMON } from "@/lib/strings";
import { pickFresh } from "@/lib/games/fresh";
import { SPECTRA_BY_LANG } from "@/lib/games/resonance/spectra";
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

/** Cards dealt per match. The deck reshuffles if a long game runs through it. */
const DECK_SIZE = 30;

const COPY = defineCopy({
  en: {
    seer: (team: string) => `${team} Seer`,
    hides: (name: string) => `${name}, the target hides here`,
    redraw: "Draw another card",
    clue: "Your clue",
    placeholder: "A thing, a name, a feeling",
    give: "Give clue",
    said: (team: string, name: string) => `${team} · ${name} said`,
    lock: "Lock the dial",
    rivalCall: "Rival call",
    leftOrRight: (team: string) => `${team}, left or right?`,
    rivalNote: (l: string, r: string) => `Closer to ${l} or to ${r}?`,
    left: "Left",
    right: "Right",
    skip: "Skip the call",
    points: { 4: "Bullseye", 3: "So close", 2: "In the zone", 0: "Off the mark" } as Record<number, string>,
    clueWas: (clue: string) => `The clue was ${clue}`,
    called: (team: string, side: string) => `${team} called ${side}.`,
    steal: "They steal a point.",
    noSteal: "No steal on a bullseye.",
    wrong: "Wrong call.",
    sides: { left: "left", right: "right" } as Record<"left" | "right", string>,
    inTune: "Perfectly in tune",
    finalScore: (r: number, b: number) => `Final score ${r} to ${b}.`,
    bullseyes: "Bullseyes",
    closest: "Closest read",
    to: (l: string, r: string) => `${l} to ${r}`,
    scored: (team: string, n: number) => `${team} scored ${n}`,
    everyTurn: "Every turn",
    rivalPlus: "rival +1",
    hint: "4 to 12",
    ready: (n: number) => `${n} players ready`,
    goal: "Points to win",
    rivalCalls: "Rival calls",
    handoff: (turn: number, team: string) => `Turn ${turn} · ${team} Seer`,
    onlyYou: (name: string) => `Only ${name} looks at the next screen.`,
    holdTarget: "Hold to see the target",
    dealing: "Tuning the dial",
  },
  id: {
    seer: (team: string) => `Peramal ${team}`,
    hides: (name: string) => `${name}, targetnya di sini`,
    redraw: "Ambil kartu lain",
    clue: "Petunjukmu",
    placeholder: "Benda, nama, perasaan",
    give: "Kirim petunjuk",
    said: (team: string, name: string) => `${team} · kata ${name}`,
    lock: "Kunci dial",
    rivalCall: "Tebakan lawan",
    leftOrRight: (team: string) => `${team}, kiri atau kanan?`,
    rivalNote: (l: string, r: string) => `Lebih dekat ke ${l} atau ke ${r}?`,
    left: "Kiri",
    right: "Kanan",
    skip: "Lewati",
    points: { 4: "Tepat sasaran", 3: "Nyaris", 2: "Masuk zona", 0: "Meleset" },
    clueWas: (clue: string) => `Petunjuknya ${clue}`,
    called: (team: string, side: string) => `${team} memilih ${side}.`,
    steal: "Mereka mencuri satu poin.",
    noSteal: "Tidak bisa mencuri dari tepat sasaran.",
    wrong: "Tebakan salah.",
    sides: { left: "kiri", right: "kanan" },
    inTune: "Selaras sempurna",
    finalScore: (r: number, b: number) => `Skor akhir ${r} lawan ${b}.`,
    bullseyes: "Tepat sasaran",
    closest: "Tebakan terdekat",
    to: (l: string, r: string) => `${l} ke ${r}`,
    scored: (team: string, n: number) => `${team} dapat ${n}`,
    everyTurn: "Semua giliran",
    rivalPlus: "lawan +1",
    hint: "4 sampai 12",
    ready: (n: number) => `${n} pemain siap`,
    goal: "Skor untuk menang",
    rivalCalls: "Tebakan lawan",
    handoff: (turn: number, team: string) => `Giliran ${turn} · Peramal ${team}`,
    onlyYou: (name: string) => `Hanya ${name} yang boleh melihat layar berikutnya.`,
    holdTarget: "Tahan untuk melihat target",
    dealing: "Menyetel dial",
  },
});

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

function Scoreboard({ state, tour }: { state: PublicRes; tour?: boolean }) {
  const c = useCopy(COMMON);
  const goal = state.settings.goal;
  return (
    <div data-tour={tour ? "score" : undefined} className="flex items-stretch justify-between gap-2">
      {TEAMS.map((side) => {
        const pct = Math.min(100, (state.scores[side] / goal) * 100);
        const active = state.currentTeam === side;
        return (
          <div
            key={side}
            className={`relative flex flex-1 items-center gap-3 overflow-hidden rounded-2xl border px-3 py-2 sm:max-w-[260px] sm:px-4 ${
              side === "red" ? "border-red-team/40 bg-red-deep/20" : "flex-row-reverse border-blue-team/40 bg-blue-deep/20 text-right"
            } ${active ? "" : "opacity-70"}`}
          >
            <motion.span
              aria-hidden
              className={`absolute inset-y-0 ${side === "red" ? "left-0 bg-red-team/15" : "right-0 bg-blue-team/15"}`}
              initial={false}
              animate={{ width: `${pct}%` }}
              transition={{ type: "spring", stiffness: 90, damping: 18 }}
            />
            <svg viewBox="0 0 100 100" className="relative h-8 w-8 shrink-0" aria-hidden>
              <use href={side === "red" ? "#nk-kitsune" : "#nk-wave"} />
            </svg>
            <div className="relative min-w-0">
              <p className={`font-condensed text-[0.62rem] font-semibold uppercase tracking-[0.2em] ${teamText(side)}`}>{c.team[side]}</p>
              <p className="font-display text-xl leading-tight text-ivory">
                <motion.span key={state.scores[side]} initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="inline-block">
                  {state.scores[side]}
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
  const t = useCopy(COPY);
  const c = useCopy(COMMON);
  const [clue, setClue] = useState("");
  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-5 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className={`eyebrow ${teamText(team)}`}>{t.seer(c.teamShort[team])}</p>
          <p className="mt-1 font-display text-2xl text-ivory">{t.hides(seer.name)}</p>
        </div>
        <span className="flex items-center gap-2 rounded-full border border-ember/40 bg-ember/10 px-3 py-1.5 text-xs text-ember">
          <ShieldAlert className="h-3.5 w-3.5" /> {c.privateScreen}
        </span>
      </div>
      <div data-tour="dial" className="mt-6">
        <Dial value={state.target} target={state.target} left={state.spectrum.left} right={state.spectrum.right} />
      </div>
      <div className="mt-3 flex justify-center">
        <GlassButton data-tour="redraw" variant="ghost" size="sm" icon={<RefreshCw className="h-4 w-4" />} sound="flip" onClick={onRedraw}>
          {t.redraw}
        </GlassButton>
      </div>
      <form
        data-tour="clue"
        className="panel mt-5 rounded-3xl p-4 sm:p-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (!clue.trim()) return;
          playSound("reveal");
          onClue(clue);
        }}
      >
        <label htmlFor="res-clue" className="font-condensed text-xs font-semibold uppercase tracking-[0.25em] text-lavender">
          {t.clue}
        </label>
        <input
          id="res-clue"
          value={clue}
          onChange={(e) => setClue(e.target.value)}
          maxLength={40}
          placeholder={t.placeholder}
          autoComplete="off"
          enterKeyHint="send"
          className="field mt-2 !text-xl"
        />
        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <GlassButton type="submit" variant={team === "red" ? "red" : "blue"} size="lg" className="flex-1" disabled={!clue.trim()} sound={false} icon={<Send className="h-4 w-4" />}>
            {t.give}
          </GlassButton>
          <GlassButton type="button" variant="ghost" size="lg" icon={<EyeOff className="h-4 w-4" />} onClick={onHide}>
            {c.hide}
          </GlassButton>
        </div>
      </form>
      <TourStage game="resonance" stage="seer" />
    </div>
  );
}

function GuessView({ state, onDial, onLock }: { state: PublicRes; onDial: (v: number) => void; onLock: () => void }) {
  const team = state.currentTeam;
  const seer = currentSeer(state);
  const t = useCopy(COPY);
  const c = useCopy(COMMON);
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 pb-[calc(env(safe-area-inset-bottom)+20px)] pt-4 sm:px-6">
      <Scoreboard state={state} />
      <div className="mt-6 text-center">
        <p className={`eyebrow ${teamText(team)}`}>{t.said(c.team[team], seer.name)}</p>
        <motion.p
          className="mt-2 font-display text-4xl font-semibold text-ivory sm:text-5xl"
          initial={{ opacity: 0, scale: 0.9, letterSpacing: "0.2em" }}
          animate={{ opacity: 1, scale: 1, letterSpacing: "0.02em" }}
        >
          {state.clue}
        </motion.p>
      </div>
      <div data-tour="dial" className="mt-6 flex flex-1 items-center">
        <Dial value={state.dial} onChange={onDial} interactive left={state.spectrum.left} right={state.spectrum.right} />
      </div>
      <GlassButton
        data-tour="lock"
        variant={team === "red" ? "red" : "blue"}
        size="lg"
        className="mt-6 w-full"
        icon={<Lock className="h-4 w-4" />}
        sound="reveal"
        onClick={onLock}
      >
        {t.lock}
      </GlassButton>
      <TourStage game="resonance" stage="guess" />
    </div>
  );
}

function RivalView({ state, onCall }: { state: PublicRes; onCall: (c: "left" | "right" | null) => void }) {
  const rival = otherTeam(state.currentTeam);
  const t = useCopy(COPY);
  const c = useCopy(COMMON);
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 pb-[calc(env(safe-area-inset-bottom)+20px)] pt-4 sm:px-6">
      <Scoreboard state={state} />
      <div className="mt-6 text-center">
        <p className={`eyebrow ${teamText(rival)}`}>{t.rivalCall}</p>
        <h2 className="mt-2 text-balance font-display text-3xl font-semibold">{t.leftOrRight(c.team[rival])}</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-haze">{t.rivalNote(state.spectrum.left, state.spectrum.right)}</p>
      </div>
      <div className="mt-6 flex flex-1 items-center">
        <Dial value={state.dial} left={state.spectrum.left} right={state.spectrum.right} />
      </div>
      <div data-tour="call" className="mt-6 grid grid-cols-2 gap-3">
        <GlassButton variant={rival === "red" ? "red" : "blue"} size="lg" icon={<ArrowLeft className="h-4 w-4" />} onClick={() => onCall("left")}>
          {t.left}
        </GlassButton>
        <GlassButton variant={rival === "red" ? "red" : "blue"} size="lg" iconRight={<ArrowRight className="h-4 w-4" />} onClick={() => onCall("right")}>
          {t.right}
        </GlassButton>
      </div>
      <button type="button" className="mx-auto mt-4 min-h-11 px-3 text-sm text-haze underline-offset-4 hover:text-ivory hover:underline" onClick={() => onCall(null)}>
        {t.skip}
      </button>
      <TourStage game="resonance" stage="rival" />
    </div>
  );
}

function RevealView({ state, result, onContinue }: { state: PublicRes; result: ResTurn; onContinue: () => void }) {
  const later = useLater();
  const t = useCopy(COPY);
  const c = useCopy(COMMON);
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
      <Scoreboard state={state} tour />
      <div className="mt-6 text-center">
        <p className={`eyebrow ${teamText(result.team)}`}>{t.clueWas(result.clue)}</p>
      </div>
      <div className="mt-4">
        <Dial value={result.dial} target={result.target} revealDelay={0.5} left={result.spectrum.left} right={result.spectrum.right} />
      </div>
      <AnimatePresence>
        {shown && (
          <motion.div className="mt-6 text-center" initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 200, damping: 14 }}>
            <p className="font-display text-5xl font-semibold text-gold text-glow">+{result.points}</p>
            <p className="mt-1 font-condensed text-sm uppercase tracking-[0.3em] text-ivory">{t.points[result.points]}</p>
            {result.rivalCall && (
              <p className="mt-3 text-sm text-haze">
                {t.called(c.team[rival], t.sides[result.rivalCall])}{" "}
                {result.rivalPoint ? <span className="text-gold">{t.steal}</span> : result.points === 4 ? t.noSteal : t.wrong}
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
      <motion.div className="mt-auto pt-6" initial={{ opacity: 0 }} animate={{ opacity: shown ? 1 : 0 }}>
        <GlassButton variant="primary" size="lg" className="w-full" disabled={!shown} sound="turn" onClick={onContinue}>
          {c.continue}
        </GlassButton>
      </motion.div>
      {shown && <TourStage game="resonance" stage="reveal" />}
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
  const t = useCopy(COPY);
  const c = useCopy(COMMON);
  const formatDuration = useDuration();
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
        eyebrow={t.inTune}
        title={c.wins(c.team[winner])}
        titleClass={teamText(winner)}
        subtitle={t.finalScore(state.scores.red, state.scores.blue)}
      />
      <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat icon={<Trophy className="h-5 w-5" />} label={c.teamShort.red} value={state.scores.red} />
        <Stat icon={<Trophy className="h-5 w-5" />} label={c.teamShort.blue} value={state.scores.blue} />
        <Stat icon={<Target className="h-5 w-5" />} label={t.bullseyes} value={bulls} />
        <Stat icon={<Sparkles className="h-5 w-5" />} label={c.time} value={formatDuration(duration)} />
      </div>
      {best && (
        <ResultsSection title={t.closest}>
          <div className="panel rounded-2xl p-4 text-center">
            <p className="text-sm text-haze">{t.to(best.spectrum.left, best.spectrum.right)}</p>
            <p className="mt-1 font-display text-2xl text-ivory">{best.clue}</p>
            <p className={`mt-1 text-sm ${teamText(best.team)}`}>{t.scored(c.team[best.team], best.points)}</p>
          </div>
        </ResultsSection>
      )}
      <ResultsSection title={t.everyTurn}>
        <ol className="space-y-2">
          {state.results.map((r) => (
            <li key={r.turn} className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border border-lavender/10 bg-ink/40 px-4 py-2.5 text-sm">
              <span className={`h-2 w-2 rounded-full ${r.team === "red" ? "bg-red-team" : "bg-blue-team"}`} aria-hidden />
              <span className="min-w-0 flex-1 text-haze">
                {t.to(r.spectrum.left, r.spectrum.right)}: <span className="text-ivory">{r.clue}</span>
              </span>
              <span className="font-display text-gold">+{r.points}</span>
              {r.rivalPoint && <span className="text-xs text-haze">{t.rivalPlus}</span>}
            </li>
          ))}
        </ol>
      </ResultsSection>
      <ResultsActions onRematch={onRematch} onLobby={onLobby} onDashboard={onDashboard} />
    </div>
  );
}

export function ResonanceApp() {
  const t = useCopy(COPY);
  const c = useCopy(COMMON);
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
      const rng = cryptoRng();
      const lang = getLang();
      const players = finalizeNames(roster, COMMON[lang].player).map((p) => ({ id: p.id, name: p.name, team: p.team }));
      // A fresh slice of the deck each match, skipping cards seen lately.
      const spectra = pickFresh(`res:${lang}`, SPECTRA_BY_LANG[lang], DECK_SIZE, rng, (s) => `${s.left}|${s.right}`);
      start(createResonance({ players, settings, spectra, rng, now: Date.now() }));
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
      winnerKey: winner,
      outcome: { code: "res", winner, score: state.scores[winner], rival: state.scores[otherTeam(winner)] },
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
    const lobbyProblem = validateTeams(lobby.players);
    screen = (
      <LobbyFrame
        gameId="resonance"
        playersHint={t.hint}
        error={lobbyProblem ? c.needPlayers(c.team[lobbyProblem.team], lobbyProblem.min) : null}
        ready={t.ready(lobby.players.length)}
        onStart={() => launch(lobby.players, lobby.settings)}
        players={<RosterEditor players={lobby.players} onChange={(p) => setLobby({ ...lobby, players: p })} min={4} max={12} />}
        settings={
          <>
            <Field label={t.goal}>
              <Segmented
                label={t.goal}
                value={lobby.settings.goal}
                onChange={(v) => setLobby({ ...lobby, settings: { ...lobby.settings, goal: v } })}
                options={[
                  { value: 7, label: "7" },
                  { value: 10, label: "10" },
                  { value: 15, label: "15" },
                ]}
              />
            </Field>
            <Toggle
              checked={lobby.settings.rivalCall}
              onChange={(v) => setLobby({ ...lobby, settings: { ...lobby.settings, rivalCall: v } })}
              label={t.rivalCalls}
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
          <>
            <PassScreen
              name={seer.name}
              team={state.currentTeam}
              eyebrow={t.handoff(state.turn, c.teamShort[state.currentTeam])}
              message={t.onlyYou(seer.name)}
              holdLabel={t.holdTarget}
              onReveal={() => dispatch({ type: "openSeer" })}
              footer={<Scoreboard state={publicRes(state)} />}
            />
            <TourStage game="resonance" stage="handoff" />
          </>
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
      <AnimatePresence>{dealing && <DealOverlay label={t.dealing} />}</AnimatePresence>
    </GameShell>
  );
}
