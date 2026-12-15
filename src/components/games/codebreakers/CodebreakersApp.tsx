"use client";

import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useState } from "react";
import { DealOverlay } from "@/components/game/DealOverlay";
import { GameShell } from "@/components/game/GameShell";
import { useLater } from "@/components/game/useLater";
import { PassScreen } from "@/components/game/PassScreen";
import { defaultRoster } from "@/components/game/RosterEditor";
import { useGameSession, usePersistentState } from "@/components/game/useGameSession";
import { useGate } from "@/components/transitions/Gate";
import { Monogram } from "@/components/brand/Wordmark";
import { TourStage } from "@/components/tour/Tour";
import { defineCopy, getLang, useCopy } from "@/lib/i18n";
import { cryptoRng } from "@/lib/random";
import { haptic } from "@/lib/settings";
import { playSound } from "@/lib/sound";
import { recordGame } from "@/lib/stats";
import { COMMON } from "@/lib/strings";
import { pickFresh } from "@/lib/games/fresh";
import { WORD_DECKS_BY_LANG } from "@/lib/games/words";
import { ensureLeaders, finalizeNames, otherTeam, TEAM_LABEL, TEAMS, type NameFallback, type RosterPlayer } from "@/lib/games/teams";
import {
  createGame,
  DEFAULT_CB_SETTINGS,
  guessesLeft,
  publicBoard,
  reducer,
  remaining,
  sanitizeRestored,
  spymasterOf,
  summarize,
  totalFor,
  type CbAction,
  type CbPlayer,
  type CbSettings,
  type CbState,
} from "@/lib/games/codebreakers/engine";
import type { Flash } from "./CodeCard";
import { GuessView, type PublicView } from "./GuessView";
import { Lobby, type CbLobbyState } from "./Lobby";
import { Results } from "./Results";
import { RoleReveal } from "./RoleReveal";
import { SpymasterView } from "./SpymasterView";

const COPY = defineCopy({
  en: {
    dealing: "Shuffling the deck",
    eyebrow: (turn: number, team: string) => `Turn ${turn} · ${team} Spymaster`,
    onlyYou: (name: string) => `Only ${name} looks at the next screen.`,
    hold: "Hold to open the key",
    nextSpy: "the next Spymaster",
  },
  id: {
    dealing: "Mengocok kartu",
    eyebrow: (turn: number, team: string) => `Giliran ${turn} · Spymaster ${team}`,
    onlyYou: (name: string) => `Hanya ${name} yang boleh melihat layar berikutnya.`,
    hold: "Tahan untuk membuka kunci",
    nextSpy: "Spymaster berikutnya",
  },
});

const DEFAULT_LOBBY: CbLobbyState = { players: defaultRoster(4), settings: DEFAULT_CB_SETTINGS };

/** Accept a stored lobby only if it still has the expected shape. */
function safeLobby(value: CbLobbyState): CbLobbyState {
  const ok =
    value &&
    Array.isArray(value.players) &&
    value.players.length >= 4 &&
    value.players.length <= 12 &&
    value.players.every((p) => p && typeof p.id === "string" && typeof p.name === "string" && (p.team === "red" || p.team === "blue"));
  if (!ok) return DEFAULT_LOBBY;
  return { players: ensureLeaders(value.players), settings: { ...DEFAULT_CB_SETTINGS, ...(value.settings ?? {}) } };
}

function toPlayers(roster: RosterPlayer[], fallback: NameFallback): CbPlayer[] {
  return finalizeNames(ensureLeaders(roster), fallback).map((p) => ({
    id: p.id,
    name: p.name,
    team: p.team,
    role: p.leader ? "spymaster" : "guesser",
  }));
}

/** Next player in each team becomes Spymaster. */
function rotateLeaders(roster: RosterPlayer[], game: CbState): RosterPlayer[] {
  const next = roster.map((p) => ({ ...p, leader: false }));
  for (const team of TEAMS) {
    const members = next.filter((p) => p.team === team);
    if (!members.length) continue;
    const current = spymasterOf(game, team);
    const at = members.findIndex((p) => p.id === current?.id);
    members[(at + 1) % members.length].leader = true;
  }
  return next;
}

export function CodebreakersApp() {
  const t = useCopy(COPY);
  const c = useCopy(COMMON);
  const gate = useGate();
  const [storedLobby, setLobby] = usePersistentState<CbLobbyState>("cb:lobby", DEFAULT_LOBBY);
  const lobby = safeLobby(storedLobby);
  const { state, loaded, dispatch, start, clear } = useGameSession<CbState, CbAction>({
    key: "cb:session",
    reducer,
    secretFields: ["key"],
    sanitize: sanitizeRestored,
  });
  const [flash, setFlash] = useState<Flash>(null);
  const [finale, setFinale] = useState<string | null>(null);
  const [dealing, setDealing] = useState(false);
  const later = useLater();

  const launch = (roster: RosterPlayer[], settings: CbSettings) => {
    setDealing(true);
    playSound("whoosh");
    later(() => {
      const rng = cryptoRng();
      const lang = getLang();
      // Each match draws words this device has not seen lately.
      const words = pickFresh(`cb:${lang}:${settings.difficulty}`, WORD_DECKS_BY_LANG[lang][settings.difficulty], settings.boardSize, rng);
      start(createGame({ players: toPlayers(roster, COMMON[lang].player), settings, words, rng, now: Date.now() }));
      setFlash(null);
      setDealing(false);
    }, 1300);
  };

  const phase = state?.phase.kind;

  // Record each finished game once. The id guard inside recordGame prevents double counting.
  useEffect(() => {
    if (!state || state.phase.kind !== "over") return;
    const s = summarize(state);
    const winner = state.phase.winner;
    const assassin = state.phase.reason === "assassin";
    recordGame({
      id: state.id,
      game: "codebreakers",
      at: state.endedAt ?? Date.now(),
      durationSec: s.durationSec,
      winnerLabel: TEAM_LABEL[winner],
      winnerTeam: winner,
      winnerKey: winner,
      outcome: assassin
        ? { code: "cb.assassin", loser: otherTeam(winner), turn: s.turns }
        : { code: "cb.complete", winner, agents: s.totals[winner], turns: s.turns },
      players: state.players.map((p) => p.name),
      winners: state.players.filter((p) => p.team === winner).map((p) => p.name),
      summary:
        state.phase.reason === "assassin"
          ? `${TEAM_LABEL[otherTeam(winner)]} found the Assassin on turn ${s.turns}.`
          : `${TEAM_LABEL[winner]} found all ${s.totals[winner]} agents in ${s.turns} turns.`,
      assassin,
      cardsRevealed: state.revealed.filter(Boolean).length,
    });
  }, [state]);

  // If the phone is locked or the tab is hidden while the key is open, close it.
  useEffect(() => {
    if (phase !== "spymaster") return;
    const onHide = () => {
      if (document.visibilityState === "hidden") dispatch({ type: "closeKey" });
    };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [phase, dispatch]);

  const onTick = useCallback(() => dispatch({ type: "tick", now: Date.now() }), [dispatch]);

  const onGuess = (index: number) => {
    if (!state || state.phase.kind !== "guessing" || state.revealed[index]) return;
    const action: CbAction = { type: "guess", index, now: Date.now() };
    const identity = state.key[index];
    const next = reducer(state, action);
    const kind = identity === "assassin" ? "doom" : identity === state.currentTeam ? "good" : "bad";
    playSound(identity === "assassin" ? "assassin" : identity === state.currentTeam ? "correct" : identity === "neutral" ? "neutral" : "wrong");
    haptic(kind === "good" ? 12 : kind === "doom" ? [40, 60, 120] : [20, 40, 20]);
    setFlash({ index, kind });
    later(() => setFlash((f) => (f && f.index === index ? null : f)), 1200);
    if (next.phase.kind === "over") {
      const id = next.id;
      setFinale(id);
      later(() => {
        playSound(identity === "assassin" ? "defeat" : "victory");
        setFinale((f) => (f === id ? null : f));
      }, 2300);
    }
    dispatch(action);
  };

  const rematch = () => {
    if (!state) return;
    const roster = rotateLeaders(lobby.players, state);
    setLobby({ ...lobby, players: roster });
    launch(roster, state.settings);
  };

  const quit = () => {
    clear();
    setFinale(null);
    setFlash(null);
  };

  let tint: "neutral" | "red" | "blue" = "neutral";
  if (state && phase !== "roles") tint = state.phase.kind === "over" ? state.phase.winner : state.currentTeam;

  let view: PublicView | null = null;
  if (state && (phase === "guessing" || phase === "turnEnd" || (phase === "over" && finale === state.id))) {
    const next = spymasterOf(state, otherTeam(state.currentTeam));
    view = {
      cards: publicBoard(state),
      size: state.settings.boardSize,
      team: state.currentTeam,
      turn: state.turn,
      clue: state.clue,
      guessesMade: state.guessesMade,
      guessesLeft: guessesLeft(state),
      timeLeft: state.timeLeft,
      timerTotal: state.settings.timer,
      remaining: { red: remaining(state, "red"), blue: remaining(state, "blue") },
      totals: { red: totalFor(state, "red"), blue: totalFor(state, "blue") },
      turnEnd: state.phase.kind === "turnEnd" ? { reason: state.phase.reason, lastIndex: state.phase.lastIndex } : null,
      nextSpymaster: next?.name ?? t.nextSpy,
      flash,
      locked: phase === "over",
    };
  }

  let screen: React.ReactNode;
  let screenKey: string;
  if (!loaded) {
    screenKey = "loading";
    screen = (
      <div className="flex flex-1 items-center justify-center" role="status">
        <Monogram className="anim-glow h-10 w-auto text-lavender/70" />
        <span className="sr-only">{c.loading}</span>
      </div>
    );
  } else if (!state) {
    screenKey = "lobby";
    screen = <Lobby lobby={lobby} onChange={setLobby} onStart={() => launch(lobby.players, lobby.settings)} />;
  } else if (state.phase.kind === "roles") {
    screenKey = `roles-${state.id}`;
    screen = (
      <RoleReveal
        players={state.players}
        seen={state.rolesSeen}
        onSeen={(id) => dispatch({ type: "markRoleSeen", playerId: id })}
        onDone={() => dispatch({ type: "finishRoles" })}
      />
    );
  } else if (state.phase.kind === "handoff") {
    const team = state.currentTeam;
    const spy = spymasterOf(state, team);
    screenKey = `handoff-${state.id}-${state.turn}`;
    screen = (
      <>
      <PassScreen
        name={spy?.name ?? "Spymaster"}
        team={team}
        eyebrow={t.eyebrow(state.turn, c.teamShort[team])}
        message={t.onlyYou(spy?.name ?? "Spymaster")}
        holdLabel={t.hold}
        onReveal={() => dispatch({ type: "openKey" })}
        footer={
          <div className="flex items-center justify-center gap-6 text-sm">
            {TEAMS.map((side) => (
              <span key={side} className={`flex items-center gap-2 ${side === "red" ? "text-red-team" : "text-blue-team"}`}>
                <svg viewBox="0 0 100 100" className="h-6 w-6" aria-hidden>
                  <use href={side === "red" ? "#nk-kitsune" : "#nk-wave"} />
                </svg>
                <span className="font-display text-lg text-ivory">{remaining(state, side)}</span>
                <span className="text-haze">{c.left}</span>
              </span>
            ))}
          </div>
        }
      />
      <TourStage game="codebreakers" stage="handoff" />
      </>
    );
  } else if (state.phase.kind === "spymaster") {
    screenKey = `spy-${state.id}-${state.turn}`;
    screen = (
      <SpymasterView
        state={state}
        onClue={(word, count) => dispatch({ type: "giveClue", word, count })}
        onHide={() => dispatch({ type: "closeKey" })}
      />
    );
  } else if (view) {
    screenKey = `board-${state.id}`;
    screen = (
      <GuessView
        view={view}
        onGuess={onGuess}
        onEndTurn={() => dispatch({ type: "endTurn" })}
        onNextTurn={() => dispatch({ type: "nextTurn" })}
        onTick={onTick}
      />
    );
  } else {
    screenKey = `results-${state.id}`;
    screen = (
      <Results
        state={state}
        onRematch={rematch}
        onLobby={quit}
        onDashboard={() => {
          quit();
          gate("/play");
        }}
      />
    );
  }

  return (
    <GameShell game="codebreakers" tint={tint} inProgress={!!state && phase !== "over"} onQuit={quit}>
      <AnimatePresence mode="wait">
        <motion.div
          key={screenKey}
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
