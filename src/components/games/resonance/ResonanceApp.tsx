"use client";

import { AnimatePresence } from "motion/react";
import { useEffect, useState } from "react";
import { DealOverlay } from "@/components/game/DealOverlay";
import { GameShell } from "@/components/game/GameShell";
import { LobbyFrame } from "@/components/game/LobbyFrame";
import { PassScreen } from "@/components/game/PassScreen";
import { ScreenSwap } from "@/components/game/ScreenSwap";
import { ResultsActions } from "@/components/game/ResultsParts";
import { defaultRoster, RosterEditor } from "@/components/game/RosterEditor";
import { useGameSession, usePersistentState } from "@/components/game/useGameSession";
import { useLater } from "@/components/game/useLater";
import { useGate } from "@/components/transitions/Gate";
import { TourStage } from "@/components/tour/Tour";
import { PlateButton } from "@/components/ui/PlateButton";
import { defineCopy, getLang, useCopy } from "@/lib/i18n";
import { cryptoRng } from "@/lib/random";
import { playSound } from "@/lib/sound";
import { COMMON } from "@/lib/strings";
import { pickFresh } from "@/lib/games/fresh";
import { SPECTRA_BY_LANG } from "@/lib/games/resonance/spectra";
import { finalizeNames, otherTeam, validateTeams, type RosterPlayer } from "@/lib/games/teams";
import {
  createResonance,
  currentSeer,
  DEFAULT_RES_SETTINGS,
  publicRes,
  resReducer,
  sanitizeResonance,
  type ResAction,
  type ResSettings,
  type ResState,
} from "@/lib/games/resonance/engine";
import { GuessView, recordResonance, RES_COPY, ResResults, ResSettingsFields, RevealView, RivalView, Scoreboard, SeerView } from "./parts";

interface ResLobby {
  players: RosterPlayer[];
  settings: ResSettings;
}

/** Cards dealt per match. The deck reshuffles if a long game runs through it. */
const DECK_SIZE = 30;

const COPY = defineCopy({
  en: {
    hint: "4 to 12",
    ready: (n: number) => `${n} players ready`,
    handoff: (turn: number, team: string) => `Turn ${turn}, ${team} Seer`,
    seeTarget: "See the target",
    dealing: "Tuning the dial",
  },
  id: {
    hint: "4 sampai 12",
    ready: (n: number) => `${n} pemain siap`,
    handoff: (turn: number, team: string) => `Giliran ${turn}, Peramal ${team}`,
    seeTarget: "Lihat targetnya",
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

export function ResonanceApp() {
  const t = useCopy(COPY);
  const r = useCopy(RES_COPY);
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
    if (state) recordResonance(state);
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
        settings={<ResSettingsFields settings={lobby.settings} onChange={(settings) => setLobby({ ...lobby, settings })} />}
      />
    );
  } else {
    const team = state.currentTeam;
    const pub = publicRes(state);
    tint = state.phase.kind === "over" ? state.phase.winner : state.phase.kind === "rival" ? otherTeam(team) : team;
    switch (state.phase.kind) {
      case "handoff":
        key = `handoff-${state.turn}`;
        screen = (
          <>
            <PassScreen
              name={currentSeer(state).name}
              team={team}
              note={t.handoff(state.turn, c.teamShort[team])}
              openLabel={t.seeTarget}
              onReveal={() => dispatch({ type: "openSeer" })}
              footer={<Scoreboard state={pub} />}
            />
            <TourStage game="resonance" stage="handoff" />
          </>
        );
        break;
      case "seer":
        key = `seer-${state.turn}`;
        screen = (
          <SeerView
            state={pub}
            target={state.target}
            name={currentSeer(state).name}
            spoken
            onClue={() => dispatch({ type: "sayClue" })}
            onRedraw={() => dispatch({ type: "redraw", rng: cryptoRng() })}
          >
            <TourStage game="resonance" stage="seer" />
          </SeerView>
        );
        break;
      case "guess":
        key = `guess-${state.turn}`;
        screen = (
          <GuessView state={pub} dial={state.dial} onDial={(value) => dispatch({ type: "setDial", value })}>
            <PlateButton data-tour="lock" variant={team} size="lg" className="w-full" sound="reveal" onClick={() => dispatch({ type: "lockDial" })}>
              {r.lock}
            </PlateButton>
            <TourStage game="resonance" stage="guess" />
          </GuessView>
        );
        break;
      case "rival":
        key = `rival-${state.turn}`;
        screen = (
          <RivalView state={pub} onCall={(call) => dispatch({ type: "rivalCall", call })}>
            <TourStage game="resonance" stage="rival" />
          </RivalView>
        );
        break;
      case "reveal":
        key = `reveal-${state.turn}`;
        screen = (
          <RevealView state={pub} result={state.phase.result}>
            <PlateButton variant="primary" size="lg" className="w-full" sound="turn" onClick={() => dispatch({ type: "continue", rng: cryptoRng(), now: Date.now() })}>
              {c.continue}
            </PlateButton>
            <TourStage game="resonance" stage="reveal" />
          </RevealView>
        );
        break;
      default:
        key = `over-${state.id}`;
        screen = (
          <ResResults state={state}>
            <ResultsActions
              onRematch={() => launch(lobby.players, state.settings)}
              onLobby={clear}
              onDashboard={() => {
                clear();
                gate("/play");
              }}
            />
          </ResResults>
        );
    }
  }

  return (
    <GameShell game="resonance" tint={tint} inProgress={!!state && phase !== "over"} onQuit={clear}>
      <ScreenSwap name={key}>{screen}</ScreenSwap>
      <AnimatePresence>{dealing && <DealOverlay label={t.dealing} />}</AnimatePresence>
    </GameShell>
  );
}
