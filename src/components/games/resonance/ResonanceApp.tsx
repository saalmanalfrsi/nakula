"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { DealOverlay } from "@/components/game/DealOverlay";
import { GameShell } from "@/components/game/GameShell";
import { LobbyFrame } from "@/components/game/LobbyFrame";
import { PassScreen } from "@/components/game/PassScreen";
import { ClothNumber, TeamCloth } from "@/components/game/TeamCloth";
import { ResultsActions, ResultsHero, ResultsSection, Stats, useDuration } from "@/components/game/ResultsParts";
import { defaultRoster, RosterEditor } from "@/components/game/RosterEditor";
import { useGameSession, usePersistentState } from "@/components/game/useGameSession";
import { useLater } from "@/components/game/useLater";
import { useGate } from "@/components/transitions/Gate";
import { TourStage } from "@/components/tour/Tour";
import { Field, Segmented, Toggle } from "@/components/ui/controls";
import { PlateButton } from "@/components/ui/PlateButton";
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
    hides: (name: string) => `${name}, the target hides here`,
    redraw: "Draw another card",
    clue: "Your clue",
    placeholder: "A thing, a name, a feeling",
    give: "Give clue",
    lock: "Lock the dial",
    leftOrRight: (team: string) => `${team}, left or right?`,
    left: "Left",
    right: "Right",
    skip: "Skip the call",
    points: { 4: "Bullseye", 3: "So close", 2: "In the zone", 0: "Off the mark" } as Record<number, string>,
    clueWas: (clue: string) => `Clue: ${clue}`,
    called: (team: string, side: string) => `${team} called ${side}.`,
    steal: "They steal a point.",
    noSteal: "No steal on a bullseye.",
    wrong: "Wrong call.",
    sides: { left: "left", right: "right" } as Record<"left" | "right", string>,
    ofGoal: (n: number) => `of ${n}`,
    finalScore: (r: number, b: number) => `Final score ${r} to ${b}.`,
    bullseyes: "Bullseyes",
    closest: "Closest read",
    to: (l: string, r: string) => `${l} to ${r}`,
    scored: (team: string, n: number) => `${team} scores ${n}`,
    everyTurn: "Every turn",
    rivalPlus: "rival +1",
    hint: "4 to 12",
    ready: (n: number) => `${n} players ready`,
    goal: "Points to win",
    rivalCalls: "Rival calls",
    handoff: (turn: number, team: string) => `Turn ${turn}, ${team} Seer`,
    holdTarget: "Hold to see the target",
    dealing: "Tuning the dial",
  },
  id: {
    hides: (name: string) => `${name}, targetnya di sini`,
    redraw: "Ambil kartu lain",
    clue: "Petunjukmu",
    placeholder: "Benda, nama, perasaan",
    give: "Kirim petunjuk",
    lock: "Kunci dial",
    leftOrRight: (team: string) => `${team}, kiri atau kanan?`,
    left: "Kiri",
    right: "Kanan",
    skip: "Lewati",
    points: { 4: "Tepat sasaran", 3: "Nyaris", 2: "Masuk zona", 0: "Meleset" },
    clueWas: (clue: string) => `Petunjuk: ${clue}`,
    called: (team: string, side: string) => `${team} memilih ${side}.`,
    steal: "Mereka mencuri satu poin.",
    noSteal: "Tidak bisa mencuri dari tepat sasaran.",
    wrong: "Tebakan salah.",
    sides: { left: "kiri", right: "kanan" },
    ofGoal: (n: number) => `dari ${n}`,
    finalScore: (r: number, b: number) => `Skor akhir ${r} lawan ${b}.`,
    bullseyes: "Tepat sasaran",
    closest: "Tebakan terdekat",
    to: (l: string, r: string) => `${l} ke ${r}`,
    scored: (team: string, n: number) => `${team} dapat ${n} poin`,
    everyTurn: "Semua giliran",
    rivalPlus: "lawan +1",
    hint: "4 sampai 12",
    ready: (n: number) => `${n} pemain siap`,
    goal: "Skor untuk menang",
    rivalCalls: "Tebakan lawan",
    handoff: (turn: number, team: string) => `Giliran ${turn}, Peramal ${team}`,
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
  const t = useCopy(COPY);
  const goal = state.settings.goal;
  return (
    <div data-tour={tour ? "score" : undefined} className="flex gap-2">
      {TEAMS.map((side) => (
        <TeamCloth key={side} team={side} active={state.currentTeam === side} fill={state.scores[side] / goal}>
          <ClothNumber value={state.scores[side]} of={t.ofGoal(goal)} />
        </TeamCloth>
      ))}
    </div>
  );
}

/** The spoken clue, as large as its box allows. */
function ClueLine({ clue }: { clue: string }) {
  const words = clue.split(/\s+/);
  const len = Math.max(...words.map((w) => w.length), Math.ceil(clue.length / 2), 5);
  return (
    <motion.div
      className="[container-type:inline-size]"
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 150, damping: 15 }}
    >
      <p className="big-name text-balance" style={{ "--len": len } as React.CSSProperties}>
        {clue}
      </p>
    </motion.div>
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
      <h2 className={`text-balance text-center font-display text-2xl leading-tight sm:text-3xl ${teamText(team)}`}>{t.hides(seer.name)}</h2>
      <div data-tour="dial" className="mt-5">
        <Dial className="!max-w-[min(36rem,56svh)] short:!max-w-[92svh]" bare value={state.target} target={state.target} left={state.spectrum.left} right={state.spectrum.right} />
      </div>
      <div className="mt-2 flex justify-center">
        <button
          type="button"
          data-tour="redraw"
          className="min-h-11 px-3 font-bold text-haze underline-offset-4 hover:text-washi hover:underline"
          onClick={() => {
            playSound("flip");
            onRedraw();
          }}
        >
          {t.redraw}
        </button>
      </div>
      <form
        data-tour="clue"
        className="panel mt-3 p-4 sm:p-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (!clue.trim()) return;
          playSound("reveal");
          onClue(clue);
        }}
      >
        <label htmlFor="res-clue" className="font-bold text-ivory">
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
          className="field mt-2 !h-14 !text-xl"
        />
        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <PlateButton type="submit" variant={team} size="lg" className="flex-1" disabled={!clue.trim()} sound={false}>
            {t.give}
          </PlateButton>
          <PlateButton type="button" variant="ghost" size="lg" onClick={onHide}>
            {c.hide}
          </PlateButton>
        </div>
      </form>
      <TourStage game="resonance" stage="seer" />
    </div>
  );
}

function GuessView({ state, onDial, onLock }: { state: PublicRes; onDial: (v: number) => void; onLock: () => void }) {
  const team = state.currentTeam;
  const t = useCopy(COPY);
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 pb-[calc(env(safe-area-inset-bottom)+20px)] pt-4 sm:px-6">
      <Scoreboard state={state} />
      <div className="mt-7 text-center">
        <ClueLine clue={state.clue ?? ""} />
      </div>
      <div data-tour="dial" className="mt-5 flex flex-1 items-center">
        <Dial className="!max-w-[min(36rem,56svh)] short:!max-w-[92svh]" value={state.dial} onChange={onDial} interactive left={state.spectrum.left} right={state.spectrum.right} />
      </div>
      <PlateButton data-tour="lock" variant={team} size="lg" className="mt-6 w-full" sound="reveal" onClick={onLock}>
        {t.lock}
      </PlateButton>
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
      <div className="mt-7 text-center">
        <h2 className={`text-balance font-display text-3xl leading-tight sm:text-5xl ${teamText(rival)}`}>{t.leftOrRight(c.team[rival])}</h2>
        <p className="mt-1.5 text-haze">{t.clueWas(state.clue ?? "")}</p>
      </div>
      <div className="mt-5 flex flex-1 items-center">
        <Dial className="!max-w-[min(36rem,56svh)] short:!max-w-[92svh]" value={state.dial} left={state.spectrum.left} right={state.spectrum.right} />
      </div>
      <div data-tour="call" className="mt-6 grid grid-cols-2 gap-3">
        <PlateButton variant={rival} size="lg" onClick={() => onCall("left")}>
          {t.left}
        </PlateButton>
        <PlateButton variant={rival} size="lg" onClick={() => onCall("right")}>
          {t.right}
        </PlateButton>
      </div>
      <button type="button" className="mx-auto mt-2 min-h-11 px-3 font-bold text-haze underline-offset-4 hover:text-washi hover:underline" onClick={() => onCall(null)}>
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
      <p className={`mt-6 text-center font-display text-2xl leading-tight sm:text-3xl ${teamText(result.team)}`}>{result.clue}</p>
      <div className="mt-4">
        <Dial className="!max-w-[min(36rem,56svh)] short:!max-w-[92svh]" value={result.dial} target={result.target} revealDelay={0.5} left={result.spectrum.left} right={result.spectrum.right} />
      </div>
      <div className="mt-5 min-h-40 text-center" aria-live="polite">
        {shown && (
          <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 190, damping: 14 }}>
            <p className={`font-display text-5xl leading-tight sm:text-6xl ${result.points ? "text-gold" : "text-haze"}`}>{t.points[result.points]}</p>
            <p className="mt-1 text-lg text-washi">{t.scored(c.team[result.team], result.points)}</p>
            {result.rivalCall && (
              <p className="mt-2 text-haze">
                {t.called(c.team[rival], t.sides[result.rivalCall])} {result.rivalPoint ? <span className="font-bold text-washi">{t.steal}</span> : result.points === 4 ? t.noSteal : t.wrong}
              </p>
            )}
          </motion.div>
        )}
      </div>
      <motion.div className="mt-auto pt-5" initial={{ opacity: 0 }} animate={{ opacity: shown ? 1 : 0 }}>
        <PlateButton variant="primary" size="lg" className="w-full" disabled={!shown} sound="turn" onClick={onContinue}>
          {c.continue}
        </PlateButton>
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
        emblem={winner === "red" ? "nk-kitsune" : "nk-wave"}
        title={c.wins(c.team[winner])}
        titleClass={teamText(winner)}
        subtitle={t.finalScore(state.scores.red, state.scores.blue)}
      />
      <Stats
        className="mt-10"
        items={[
          { label: c.turns, value: state.results.length },
          { label: t.bullseyes, value: bulls },
          { label: c.time, value: formatDuration(duration) },
        ]}
      />
      {best && best.points > 0 && (
        <ResultsSection title={t.closest}>
          <p className={`break-words font-display text-4xl leading-tight sm:text-5xl ${teamText(best.team)}`}>{best.clue}</p>
          <div className="mt-5">
            <Dial className="!max-w-[min(36rem,56svh)] short:!max-w-[92svh]" value={best.dial} target={best.target} left={best.spectrum.left} right={best.spectrum.right} />
          </div>
        </ResultsSection>
      )}
      <ResultsSection title={t.everyTurn}>
        <ol className="border-b border-lavender/15">
          {state.results.map((r) => (
            <li key={r.turn} className="flex items-baseline gap-4 border-t border-lavender/15 py-3">
              <span className="min-w-0 flex-1">
                <span className={`block break-words font-display text-xl leading-tight ${teamText(r.team)}`}>{r.clue}</span>
                <span className="text-sm text-haze">{t.to(r.spectrum.left, r.spectrum.right)}</span>
              </span>
              <span className="text-right">
                <span className="block font-display text-xl text-gold">{r.points}</span>
                {r.rivalPoint && <span className="text-sm text-haze">{t.rivalPlus}</span>}
              </span>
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
              note={t.handoff(state.turn, c.teamShort[state.currentTeam])}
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
