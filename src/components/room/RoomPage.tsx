"use client";

import { ArrowLeft } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { GameArt } from "@/components/art/GameArt";
import { ModeArt } from "@/components/art/ModeArt";
import { BAR_ICON, GameFrame, RulesList, type Tint } from "@/components/game/GameFrame";
import { FromTop, ScreenSwap } from "@/components/game/ScreenSwap";
import { useGate } from "@/components/transitions/Gate";
import { Modal, useHydrated } from "@/components/ui/Modal";
import { PlateButton } from "@/components/ui/PlateButton";
import { otherTeam } from "@/lib/games/teams";
import { useGame } from "@/lib/games/useGames";
import { useCopy } from "@/lib/i18n";
import { forgetRoom, joinRoom, peekRoom, savedPass, useRoom } from "@/lib/rooms/client";
import { cleanCode, type PlayView, type RoomPass, type RoomPeek } from "@/lib/rooms/types";
import { playSound } from "@/lib/sound";
import { COMMON } from "@/lib/strings";
import { endTour, getTour, startTour } from "@/lib/tour";
import { ROOM_COPY, RoomProvider, useRoomValue } from "./room";
import { RoomCipher } from "./RoomCipher";
import { RoomCodebreakers } from "./RoomCodebreakers";
import { RoomImpostor } from "./RoomImpostor";
import { RoomKitsune } from "./RoomKitsune";
import { RoomLobby } from "./RoomLobby";
import { RoomResonance } from "./RoomResonance";
import { NameForm } from "./RoomSetup";

/** One room at its own address. Asks for a name first, unless this browser is already in. */
export function RoomPage() {
  const params = useParams<{ code: string }>();
  const hydrated = useHydrated();
  const code = cleanCode(params.code ?? "");
  return hydrated ? <RoomDoor key={code} code={code} /> : <Frame title="NAKULA" />;
}

/** The frame before anyone is in the room. */
function Frame({ title, children }: { title: string; children?: React.ReactNode }) {
  const c = useCopy(COMMON);
  return (
    <GameFrame
      title={title}
      back={
        <Link href="/play" onClick={() => playSound("tap")} className={BAR_ICON} aria-label={c.back}>
          <ArrowLeft className="h-4 w-4" />
        </Link>
      }
    >
      {children ?? <div className="flex-1" />}
    </GameFrame>
  );
}

function RoomDoor({ code }: { code: string }) {
  const [pass, setPass] = useState<RoomPass | null>(() => savedPass(code));
  if (!pass) return <Join code={code} onPass={setPass} />;
  return (
    <LiveRoom
      key={pass.token}
      code={code}
      pass={pass}
      onGone={() => {
        forgetRoom(code);
        setPass(null);
      }}
    />
  );
}

/* ───────── Outside the room ───────── */

function Join({ code, onPass }: { code: string; onPass: (pass: RoomPass) => void }) {
  const t = useCopy(ROOM_COPY);
  const [peek, setPeek] = useState<RoomPeek | "closed" | "offline" | null>(null);

  useEffect(() => {
    let alive = true;
    void peekRoom(code).then((found) => {
      if (!alive) return;
      setPeek("error" in found ? (found.error === "gone" ? "closed" : "offline") : found);
    });
    return () => {
      alive = false;
    };
  }, [code]);

  if (!peek) return <Frame title="NAKULA" />;
  if (peek === "closed" || peek === "offline" || peek.full) {
    const line = peek === "closed" ? t.closed : peek === "offline" ? t.offline : t.full;
    return (
      <Frame title="NAKULA">
        <div className="lobby">
          <div className="lobby-door">
            <ModeArt mode="own" className="lobby-art" />
            <div className="lobby-title">
              <h2 className="lobby-name text-balance">{line}</h2>
            </div>
          </div>
          <div className="lobby-form lobby-form--single">
            <PlateButton href="/play" gate variant="primary" size="lg" className="w-full">
              {t.newRoom}
            </PlateButton>
          </div>
        </div>
      </Frame>
    );
  }
  return <JoinGame code={code} peek={peek} onPass={onPass} />;
}

function JoinGame({ code, peek, onPass }: { code: string; peek: RoomPeek; onPass: (pass: RoomPass) => void }) {
  const t = useCopy(ROOM_COPY);
  const meta = useGame(peek.game);
  return (
    <Frame title={meta.title}>
      <div className="lobby">
        <div className="lobby-door">
          <GameArt id={peek.game} className="lobby-art" />
          <div className="lobby-title">
            <h2 className="lobby-name text-balance">{peek.host ? t.waitsForYou(peek.host) : t.room(code)}</h2>
          </div>
        </div>
        <div className="lobby-form lobby-form--single">
          <NameForm
            action={t.join}
            onSubmit={async (name) => {
              const entered = await joinRoom(code, name);
              if ("error" in entered) return entered.error === "full" ? t.full : entered.error === "gone" ? t.closed : entered.error === "busy" ? t.busy : t.offline;
              onPass(entered.pass);
              return null;
            }}
          />
        </div>
      </div>
    </Frame>
  );
}

/* ───────── Inside the room ───────── */

function LiveRoom({ code, pass, onGone }: { code: string; pass: RoomPass; onGone: () => void }) {
  const { view, line, skew, send, act } = useRoom(code, pass);

  useEffect(() => {
    if (line === "gone") onGone();
    // The parent only ever drops the pass, so its newest callback does the same.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [line]);

  if (!view) return <Frame title="NAKULA" />;
  return (
    <RoomProvider view={view} skew={skew} send={send} act={act}>
      <Inside code={code} lost={line === "lost"} />
    </RoomProvider>
  );
}

/** The sky takes the color of whoever is on turn. */
function tintOf(play: PlayView | null): Tint {
  if (!play) return "neutral";
  const { phase } = play.pub;
  if (phase.kind === "over") return phase.winner === "red" || phase.winner === "blue" ? phase.winner : "neutral";
  if (play.game === "kitsune") return phase.kind === "play" ? play.pub.color : "neutral";
  if (play.game === "impostor") return "neutral";
  const team = play.pub.currentTeam;
  return phase.kind === "intercept" || phase.kind === "rival" ? otherTeam(team) : team;
}

/** Names the step of a match. A board that only turns a card stays where it was scrolled. */
function stepOf({ game, pub: { phase } }: PlayView): string {
  return game === "codebreakers" && phase.kind !== "spymaster" ? "board" : phase.kind;
}

function Inside({ code, lost }: { code: string; lost: boolean }) {
  const t = useCopy(ROOM_COPY);
  const c = useCopy(COMMON);
  const gate = useGate();
  const { view, amHost, send } = useRoomValue();
  const meta = useGame(view.game);
  const { play } = view;
  const over = play?.pub.phase.kind === "over";
  const [rules, setRules] = useState(false);
  const [leaving, setLeaving] = useState(false);

  // A tour that was left open on one phone would cover this screen, and it ends with the match.
  useEffect(() => {
    if (!play || over) {
      const { game } = getTour();
      if (game) endTour(game);
    }
  }, [play, over]);

  const leave = () => {
    setLeaving(false);
    void send({ op: "leave" });
    forgetRoom(code);
    gate("/play");
  };

  return (
    <GameFrame
      title={meta.title}
      tint={tintOf(play)}
      onRules={() => setRules(true)}
      back={
        <button
          type="button"
          className={BAR_ICON}
          aria-label={t.leave}
          onClick={() => {
            playSound("tap");
            setLeaving(true);
          }}
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
      }
    >
      <AnimatePresence>
        {lost && (
          <motion.p
            role="status"
            className="fixed inset-x-0 top-[calc(max(env(safe-area-inset-top),0.5rem)+4rem)] z-50 mx-auto w-fit rounded-[4px] bg-washi px-4 py-1.5 text-sm font-bold text-sumi sm:top-[5.2rem]"
            initial={{ y: -30, opacity: 0 }}
            animate={{ y: 0, opacity: 1, transition: { delay: 1.2 } }}
            exit={{ y: -30, opacity: 0 }}
          >
            {t.reconnecting}
            <span className="dots" aria-hidden />
          </motion.p>
        )}
      </AnimatePresence>

      <ScreenSwap name={play ? play.pub.id : "lobby"} className="room-screen">
        {!play && <RoomLobby />}
        {play?.game === "codebreakers" && <RoomCodebreakers />}
        {play?.game === "cipher" && <RoomCipher />}
        {play?.game === "impostor" && <RoomImpostor />}
        {play?.game === "resonance" && <RoomResonance />}
        {play?.game === "kitsune" && <RoomKitsune />}
        {play && <FromTop key={stepOf(play)} />}
      </ScreenSwap>

      <Modal open={rules} onClose={() => setRules(false)} title={c.rules}>
        <RulesList rules={meta.rules} />
        {play && !over && (
          <PlateButton
            variant="primary"
            className="mt-7 w-full"
            sound="select"
            onClick={() => {
              setRules(false);
              startTour(view.game);
            }}
          >
            {t.startTutorial}
          </PlateButton>
        )}
      </Modal>

      <Modal open={leaving} onClose={() => setLeaving(false)} title={t.leaveTitle}>
        <p className="text-haze">{t.leaveBody(code)}</p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <PlateButton variant="primary" className="flex-1" onClick={() => setLeaving(false)}>
            {t.stay}
          </PlateButton>
          {amHost && play && !view.quick && (
            <PlateButton
              variant="secondary"
              className="flex-1 whitespace-nowrap"
              onClick={() => {
                setLeaving(false);
                void send({ op: "lobby" });
              }}
            >
              {t.toLobby}
            </PlateButton>
          )}
          <PlateButton variant="danger" className="flex-1" onClick={leave}>
            {t.leave}
          </PlateButton>
        </div>
      </Modal>
    </GameFrame>
  );
}
