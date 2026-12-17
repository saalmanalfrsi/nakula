"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Dial } from "@/components/games/resonance/Dial";
import { GuessView, recordResonance, RES_COPY, ResResults, RevealView, RivalView, Scoreboard, SeerView, teamText } from "@/components/games/resonance/parts";
import { TourStage } from "@/components/tour/Tour";
import { PlateButton } from "@/components/ui/PlateButton";
import { currentSeer } from "@/lib/games/resonance/engine";
import { otherTeam } from "@/lib/games/teams";
import { defineCopy, useCopy } from "@/lib/i18n";
import { COMMON } from "@/lib/strings";
import { HostNext, idsOf, ResultActions, usePlay, useTurnCue, Waiting } from "./room";
import { ChatBar } from "./RoomChat";

const COPY = defineCopy({
  en: {
    seerThinks: (name: string) => `${name} is looking for a clue`,
    turning: (team: string) => `${team} is turning the dial`,
    calling: (team: string) => `${team} is making the call`,
  },
  id: {
    seerThinks: (name: string) => `${name} sedang mencari petunjuk`,
    turning: (team: string) => `${team} sedang memutar dial`,
    calling: (team: string) => `${team} sedang memilih`,
  },
});

/** How often a moving needle is sent to the others. */
const BEAT = 450;

/** Follows the shared needle, except while this player's own finger is on it. */
function useSharedDial(shared: number, send: (value: number) => Promise<boolean>) {
  const [mine, setMine] = useState<number | null>(null);
  const beat = useRef<{ timer: ReturnType<typeof setTimeout> | null; value: number }>({ timer: null, value: shared });

  useEffect(() => {
    const b = beat.current;
    return () => {
      if (b.timer) clearTimeout(b.timer);
    };
  }, []);

  const turn = (value: number) => {
    setMine(value);
    const b = beat.current;
    b.value = value;
    b.timer ??= setTimeout(() => {
      b.timer = null;
      void send(b.value);
    }, BEAT);
  };
  const release = useCallback(async () => {
    const b = beat.current;
    if (b.timer) clearTimeout(b.timer);
    b.timer = null;
    const sent = b.value;
    await send(sent);
    // Someone may have grabbed the needle again in the meantime.
    setMine((now) => (now === sent ? null : now));
  }, [send]);
  return { value: mine ?? shared, turn, release };
}

export function RoomResonance() {
  const t = useCopy(COPY);
  const r = useCopy(RES_COPY);
  const c = useCopy(COMMON);
  const { play, me, act } = usePlay("resonance");
  const { pub, full, target } = play;
  const phase = pub.phase.kind;
  const team = pub.currentTeam;
  const rival = otherTeam(team);
  const seer = currentSeer(pub);
  const side = pub.players.find((p) => p.id === me.id)?.team ?? null;
  const sendDial = useCallback((value: number) => act({ type: "dial", value }), [act]);
  const dial = useSharedDial(pub.dial, sendDial);

  useEffect(() => {
    if (full) recordResonance(full);
  }, [full]);

  const seeing = phase === "seer" && seer.id === me.id;
  const turning = phase === "guess" && side === team && seer.id !== me.id;
  const calling = phase === "rival" && side === rival;
  useTurnCue(seeing || turning || calling);

  let screen: React.ReactNode;
  if (phase === "over") {
    screen = full && (
      <ResResults state={full}>
        <ResultActions />
      </ResResults>
    );
  } else if (pub.phase.kind === "reveal") {
    screen = (
      <RevealView key={pub.turn} state={pub} result={pub.phase.result}>
        <HostNext />
        <TourStage game="resonance" stage="reveal" />
      </RevealView>
    );
  } else if (seeing && target != null) {
    screen = (
      <SeerView state={pub} target={target} name={seer.name} onClue={(text) => void act({ type: "clue", text })} onRedraw={() => void act({ type: "redraw" })}>
        <TourStage game="resonance" stage="seerTyped" />
      </SeerView>
    );
  } else if (phase === "seer") {
    screen = (
      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 pb-6 pt-4 sm:px-6">
        <Scoreboard state={pub} />
        <h2 className={`mt-7 text-balance text-center font-display text-2xl leading-tight sm:text-4xl ${teamText(team)}`}>{t.seerThinks(seer.name)}</h2>
        <div className="mt-6 flex flex-1 items-center">
          <Dial bare className="!max-w-[min(36rem,56svh)] short:!max-w-[70svh]" value={50} left={pub.spectrum.left} right={pub.spectrum.right} />
        </div>
        <Waiting ids={[seer.id]} className="mt-6" />
      </div>
    );
  } else if (phase === "guess") {
    screen = (
      <GuessView state={pub} dial={turning ? dial.value : pub.dial} onDial={turning ? dial.turn : undefined} onRelease={() => void dial.release()}>
        {turning ? (
          <>
            <PlateButton data-tour="lock" variant={team} size="lg" className="w-full" sound="reveal" onClick={() => void act({ type: "lockDial", value: dial.value })}>
              {r.lock}
            </PlateButton>
            <TourStage game="resonance" stage="guess" />
          </>
        ) : (
          <Waiting ids={idsOf(pub.players, team, seer.id)} label={t.turning(c.team[team])} />
        )}
      </GuessView>
    );
  } else {
    screen = (
      <RivalView state={pub} onCall={calling ? (call) => void act({ type: "call", side: call }) : undefined}>
        {calling ? <TourStage game="resonance" stage="rival" /> : <Waiting ids={idsOf(pub.players, rival)} label={t.calling(c.team[rival])} className="mt-6" />}
      </RivalView>
    );
  }

  return (
    <div className="flex flex-1 flex-col pb-16">
      {screen}
      <ChatBar />
    </div>
  );
}
