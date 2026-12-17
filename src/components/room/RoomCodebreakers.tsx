"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { BoardStage, type PublicView } from "@/components/games/codebreakers/BoardStage";
import type { Flash } from "@/components/games/codebreakers/CodeCard";
import { recordCodebreakers, Results } from "@/components/games/codebreakers/Results";
import { SpymasterView } from "@/components/games/codebreakers/SpymasterView";
import { FromTop } from "@/components/game/ScreenSwap";
import { useLater } from "@/components/game/useLater";
import { TourStage } from "@/components/tour/Tour";
import { PlateButton } from "@/components/ui/PlateButton";
import { guessesAllowed } from "@/lib/games/codebreakers/engine";
import { defineCopy, useCopy } from "@/lib/i18n";
import { haptic } from "@/lib/settings";
import { playSound } from "@/lib/sound";
import { COMMON } from "@/lib/strings";
import { HostNext, idsOf, ResultActions, useCountdown, usePlay, useTurnCue, Waiting } from "./room";
import { ChatBar } from "./RoomChat";

const COPY = defineCopy({
  en: {
    thinking: (name: string) => `${name} is looking for a clue`,
    yourTeam: "Your team guesses. Tap a card twice to reveal it.",
    theirs: (team: string) => `${team} is guessing`,
    endTurn: "End turn",
  },
  id: {
    thinking: (name: string) => `${name} sedang mencari petunjuk`,
    yourTeam: "Giliran timmu menebak. Ketuk kartu dua kali untuk membuka.",
    theirs: (team: string) => `${team} sedang menebak`,
    endTurn: "Akhiri giliran",
  },
});

/** The same news for everyone: which card just turned over, and what it was. */
function useFlash(cards: PublicView["cards"], team: PublicView["team"], winner: string | null): Flash {
  const later = useLater();
  const [flash, setFlash] = useState<Flash>(null);
  const before = useRef(cards);
  useEffect(() => {
    const old = before.current;
    before.current = cards;
    const turned = cards.find((card, i) => card.revealed && !old[i]?.revealed);
    if (!turned?.identity) return;
    const { index, identity } = turned;
    const kind = identity === "assassin" ? "doom" : identity === team ? "good" : "bad";
    playSound(identity === "assassin" ? "assassin" : kind === "good" ? "correct" : identity === "neutral" ? "neutral" : "wrong");
    haptic(kind === "good" ? 12 : kind === "doom" ? [40, 60, 120] : [20, 40, 20]);
    later(() => setFlash({ index, kind }), 0);
    later(() => setFlash((f) => (f?.index === index ? null : f)), 1200);
    if (winner) later(() => playSound(identity === "assassin" ? "defeat" : "victory"), 2300);
  }, [cards, team, winner, later]);
  return flash;
}

export function RoomCodebreakers() {
  const t = useCopy(COPY);
  const c = useCopy(COMMON);
  const { play, me, act } = usePlay("codebreakers");
  const { pub, full, marks, deadline } = play;
  const later = useLater();
  const phase = pub.phase.kind;
  const seat = pub.players.find((p) => p.id === me.id);
  const team = pub.currentTeam;
  const mine = seat?.team === team;
  const spymaster = pub.players.find((p) => p.team === team && p.role === "spymaster");
  const timeLeft = useCountdown(deadline);
  const flash = useFlash(pub.cards, team, pub.phase.kind === "over" ? pub.phase.winner : null);

  // The last card gets its moment before the results come up.
  const [finale, setFinale] = useState(phase === "over");
  useEffect(() => {
    if (phase === "over") later(() => setFinale(true), 2400);
  }, [phase, later]);
  useEffect(() => {
    if (full) recordCodebreakers(full);
  }, [full]);

  const myTurn = mine && ((phase === "spymaster" && seat?.role === "spymaster") || (phase === "guessing" && seat?.role === "guesser"));
  useTurnCue(myTurn);

  if (phase === "over" && finale && full) {
    return (
      <>
        <FromTop />
        <Results state={full}>
          <ResultActions />
        </Results>
        <ChatBar />
      </>
    );
  }

  if (phase === "spymaster" && mine && seat?.role === "spymaster" && full) {
    return (
      <div className="flex flex-1 flex-col">
        <SpymasterView state={full} timeLeft={timeLeft} onClue={(word, count) => void act({ type: "clue", text: word, count })} onMoreTime={() => void act({ type: "moreTime" })}>
          <TourStage game="codebreakers" stage="spymasterTyped" />
        </SpymasterView>
      </div>
    );
  }

  const guessing = phase === "guessing" && mine && seat?.role === "guesser";
  const selected = guessing ? (marks[me.id] ?? null) : null;
  const pointers: Record<number, string[]> = {};
  for (const [id, index] of Object.entries(marks)) {
    const name = pub.players.find((p) => p.id === id)?.name;
    if (name && id !== me.id) (pointers[index] ??= []).push(name);
  }

  const view: PublicView = {
    cards: pub.cards,
    size: pub.settings.boardSize,
    team,
    turn: pub.turn,
    clue: pub.clue,
    guessesMade: pub.guessesMade,
    guessesLeft: pub.clue ? guessesAllowed(pub.clue.count) - pub.guessesMade : 0,
    timeLeft: phase === "over" ? null : timeLeft,
    timerTotal: phase === "spymaster" ? pub.settings.clueTimer : pub.settings.timer,
    remaining: pub.remaining,
    totals: pub.totals,
    turnEnd: pub.phase.kind === "turnEnd" ? { reason: pub.phase.reason, lastIndex: pub.phase.lastIndex } : null,
    flash,
  };

  return (
    <div className="flex flex-1 flex-col pb-16">
      <PickBoard
        view={view}
        guessing={guessing}
        marked={selected}
        pointers={phase === "guessing" ? pointers : {}}
        secretKey={seat?.role === "spymaster" && full ? full.key : undefined}
        waiting={phase === "spymaster" && spymaster ? <Waiting ids={[spymaster.id]} label={t.thinking(spymaster.name)} className="flex-1" /> : null}
        onMark={(index) => void act({ type: "mark", index })}
        onOpen={(index) => void act({ type: "open", index })}
      >
        <div className="flex min-h-12 items-center justify-between gap-3">
          {phase === "guessing" &&
            (guessing ? (
              <>
                <p className="text-balance text-sm text-haze">{t.yourTeam}</p>
                <PlateButton data-tour="end-turn" variant="ghost" size="md" className="shrink-0" disabled={pub.guessesMade < 1} onClick={() => void act({ type: "endTurn" })}>
                  {t.endTurn}
                </PlateButton>
              </>
            ) : (
              <Waiting ids={idsOf(pub.players, team, spymaster?.id)} label={t.theirs(c.team[team])} className="mx-auto" />
            ))}
        </div>
        {guessing && <TourStage game="codebreakers" stage="guess" />}
      </PickBoard>
      <AnimatePresence>
        {phase !== "over" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <ChatBar />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Tapping a card points at it for the whole team; tapping it again turns it over. */
function PickBoard({
  view,
  guessing,
  marked,
  pointers,
  secretKey,
  waiting,
  onMark,
  onOpen,
  children,
}: {
  view: PublicView;
  guessing: boolean;
  marked: number | null;
  pointers: Record<number, string[]>;
  secretKey?: React.ComponentProps<typeof BoardStage>["secretKey"];
  waiting: React.ReactNode;
  onMark: (index: number) => void;
  onOpen: (index: number) => void;
  children: React.ReactNode;
}) {
  // The finger lands at once; the server hears about it in its own time.
  const [local, setLocal] = useState<{ index: number; turn: number } | null>(null);
  const open = (index: number | null | undefined) => index != null && !view.cards[index].revealed;
  const selected = guessing ? (local && local.turn === view.turn && open(local.index) ? local.index : open(marked) ? marked : null) : null;
  return (
    <BoardStage
      view={view}
      selected={selected}
      canPick={guessing}
      pointers={pointers}
      secretKey={secretKey}
      notice={waiting}
      turnEndAction={<HostNext />}
      onPress={(index) => {
        if (!guessing) return;
        if (selected === index) {
          setLocal(null);
          onOpen(index);
          return;
        }
        playSound("select");
        haptic(8);
        setLocal({ index, turn: view.turn });
        onMark(index);
      }}
    >
      {children}
    </BoardStage>
  );
}
