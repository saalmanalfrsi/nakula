"use client";

import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { ResultsHero, ResultsSection, Stats, useDuration } from "@/components/game/ResultsParts";
import { ClothNumber, TeamCloth } from "@/components/game/TeamCloth";
import { useLater } from "@/components/game/useLater";
import { Field, Segmented, Toggle } from "@/components/ui/controls";
import { PlateButton } from "@/components/ui/PlateButton";
import { defineCopy, useCopy } from "@/lib/i18n";
import { playSound } from "@/lib/sound";
import { recordGame } from "@/lib/stats";
import { COMMON } from "@/lib/strings";
import { otherTeam, TEAM_LABEL, TEAMS, type Team } from "@/lib/games/teams";
import { teamPlayers, type PublicRes, type ResSettings, type ResState, type ResTurn } from "@/lib/games/resonance/engine";
import { Dial } from "./Dial";

export const RES_COPY = defineCopy({
  en: {
    hides: (name: string) => `${name}, the target hides here`,
    redraw: "Draw another card",
    aloud: "Say a thing, a name or a feeling that sits right there.",
    said: "Said it, hide the target",
    clue: "Your clue",
    placeholder: "A thing, a name, a feeling",
    give: "Give clue",
    turnIt: (team: string) => `${team}, where does it sit?`,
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
    goal: "Points to win",
    rivalCalls: "Rival calls",
  },
  id: {
    hides: (name: string) => `${name}, targetnya di sini`,
    redraw: "Ambil kartu lain",
    aloud: "Sebutkan benda, nama, atau perasaan yang pas di titik itu.",
    said: "Sudah disebut, tutup target",
    clue: "Petunjukmu",
    placeholder: "Benda, nama, perasaan",
    give: "Kirim petunjuk",
    turnIt: (team: string) => `${team}, di mana letaknya?`,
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
    goal: "Skor untuk menang",
    rivalCalls: "Tebakan lawan",
  },
});

export const teamText = (t: Team) => (t === "red" ? "text-red-team" : "text-blue-team");

/** The card deck stays out of the screens; they only need the card on the table. */
export type ResView = Omit<PublicRes, "spectra" | "deck">;

const FRAME = "mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 pb-[calc(env(safe-area-inset-bottom)+20px)] pt-4 sm:px-6";
const DIAL = "!max-w-[min(36rem,calc(56svh-var(--foot,0px)*1.5))] short:!max-w-[92svh]";

export function Scoreboard({ state, tour }: { state: ResView; tour?: boolean }) {
  const t = useCopy(RES_COPY);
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

/** A typed clue, as large as its box allows. */
export function ClueLine({ clue }: { clue: string }) {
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

/** Private: the Seer's target, and a clue typed or said out loud. */
export function SeerView({
  state,
  target,
  name,
  spoken = false,
  onClue,
  onRedraw,
  children,
}: {
  state: ResView;
  target: number;
  name: string;
  spoken?: boolean;
  onClue: (clue: string) => void;
  onRedraw: () => void;
  children?: React.ReactNode;
}) {
  const team = state.currentTeam;
  const t = useCopy(RES_COPY);
  const [clue, setClue] = useState("");
  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-5 sm:px-6">
      <h2 className={`text-balance text-center font-display text-2xl leading-tight sm:text-3xl ${teamText(team)}`}>{t.hides(name)}</h2>
      <div data-tour="dial" className="mt-5">
        <Dial className={DIAL} bare value={target} target={target} left={state.spectrum.left} right={state.spectrum.right} />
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
          if (!spoken && !clue.trim()) return;
          playSound("reveal");
          onClue(clue);
        }}
      >
        {spoken ? (
          <p className="text-balance text-center text-lg font-bold leading-snug text-ivory">{t.aloud}</p>
        ) : (
          <>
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
          </>
        )}
        <PlateButton type="submit" variant={team} size="lg" className="mt-5 w-full" disabled={!spoken && !clue.trim()} sound={false}>
          {spoken ? t.said : t.give}
        </PlateButton>
      </form>
      {children}
    </div>
  );
}

/** The team looks for the target. Without `onDial` the dial can only be watched. */
export function GuessView({
  state,
  dial,
  onDial,
  onRelease,
  children,
}: {
  state: ResView;
  dial: number;
  onDial?: (v: number) => void;
  onRelease?: () => void;
  children: React.ReactNode;
}) {
  const t = useCopy(RES_COPY);
  const c = useCopy(COMMON);
  const team = state.currentTeam;
  return (
    <div className={FRAME}>
      <Scoreboard state={state} />
      <div className="mt-7 text-center">
        {state.clue ? (
          <ClueLine clue={state.clue} />
        ) : (
          <h2 className={`text-balance font-display text-3xl leading-tight sm:text-5xl ${teamText(team)}`}>{t.turnIt(c.team[team])}</h2>
        )}
      </div>
      <div data-tour="dial" className="mt-5 flex flex-1 items-center">
        <Dial className={DIAL} value={dial} onChange={onDial} onRelease={onRelease} interactive={!!onDial} left={state.spectrum.left} right={state.spectrum.right} />
      </div>
      <div className="mt-6">{children}</div>
    </div>
  );
}

/** The rivals guess which side of the needle the target is on. */
export function RivalView({ state, onCall, children }: { state: ResView; onCall?: (c: "left" | "right" | null) => void; children?: React.ReactNode }) {
  const rival = otherTeam(state.currentTeam);
  const t = useCopy(RES_COPY);
  const c = useCopy(COMMON);
  return (
    <div className={FRAME}>
      <Scoreboard state={state} />
      <div className="mt-7 text-center">
        <h2 className={`text-balance font-display text-3xl leading-tight sm:text-5xl ${teamText(rival)}`}>{t.leftOrRight(c.team[rival])}</h2>
        {state.clue && <p className="mt-1.5 text-haze">{t.clueWas(state.clue)}</p>}
      </div>
      <div className="mt-5 flex flex-1 items-center">
        <Dial className={DIAL} value={state.dial} left={state.spectrum.left} right={state.spectrum.right} />
      </div>
      {onCall && (
        <>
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
        </>
      )}
      {children}
    </div>
  );
}

/** The fan opens on the target. `children` appear once it has. */
export function RevealView({ state, result, children }: { state: ResView; result: ResTurn; children: React.ReactNode }) {
  const later = useLater();
  const t = useCopy(RES_COPY);
  const c = useCopy(COMMON);
  const [shown, setShown] = useState(false);
  const points = result.points;
  useEffect(() => {
    playSound("whoosh");
    later(() => {
      setShown(true);
      playSound(points === 4 ? "victory" : points > 0 ? "correct" : "wrong");
    }, 1300);
  }, [points, later]);
  const rival = otherTeam(result.team);
  return (
    <div className={FRAME}>
      <Scoreboard state={state} tour />
      {result.clue && <p className={`mt-6 text-center font-display text-2xl leading-tight sm:text-3xl ${teamText(result.team)}`}>{result.clue}</p>}
      <div className="mt-4">
        <Dial className={DIAL} value={result.dial} target={result.target} revealDelay={0.5} left={result.spectrum.left} right={result.spectrum.right} />
      </div>
      <div className="mt-5 min-h-40 text-center" aria-live="polite">
        {shown && (
          <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 190, damping: 14 }}>
            <p className={`font-display text-5xl leading-tight sm:text-6xl ${points ? "text-gold" : "text-haze"}`}>{t.points[points]}</p>
            <p className="mt-1 text-lg text-washi">{t.scored(c.team[result.team], points)}</p>
            {result.rivalCall && (
              <p className="mt-2 text-haze">
                {t.called(c.team[rival], t.sides[result.rivalCall])} {result.rivalPoint ? <span className="font-bold text-washi">{t.steal}</span> : points === 4 ? t.noSteal : t.wrong}
              </p>
            )}
          </motion.div>
        )}
      </div>
      <div className="mt-auto min-h-[4.75rem] pt-5">
        {shown && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {children}
          </motion.div>
        )}
      </div>
    </div>
  );
}

export function ResResults({ state, children }: { state: ResState; children: React.ReactNode }) {
  const t = useCopy(RES_COPY);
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
          {best.clue && <p className={`mb-5 break-words font-display text-4xl leading-tight sm:text-5xl ${teamText(best.team)}`}>{best.clue}</p>}
          <Dial className={DIAL} value={best.dial} target={best.target} left={best.spectrum.left} right={best.spectrum.right} />
        </ResultsSection>
      )}
      <ResultsSection title={t.everyTurn}>
        <ol className="border-b border-lavender/15">
          {state.results.map((r) => (
            <li key={r.turn} className="flex items-baseline gap-4 border-t border-lavender/15 py-3">
              <span className="min-w-0 flex-1">
                <span className={`block break-words font-display text-xl leading-tight ${teamText(r.team)}`}>{r.clue || t.to(r.spectrum.left, r.spectrum.right)}</span>
                {r.clue && <span className="text-sm text-haze">{t.to(r.spectrum.left, r.spectrum.right)}</span>}
              </span>
              <span className="text-right">
                <span className="block font-display text-xl text-gold">{r.points}</span>
                {r.rivalPoint && <span className="text-sm text-haze">{t.rivalPlus}</span>}
              </span>
            </li>
          ))}
        </ol>
      </ResultsSection>
      {children}
    </div>
  );
}

/** The rules a table can change, shared by both ways of playing. */
export function ResSettingsFields({ settings, onChange }: { settings: ResSettings; onChange: (next: ResSettings) => void }) {
  const t = useCopy(RES_COPY);
  return (
    <>
      <Field label={t.goal}>
        <Segmented
          label={t.goal}
          value={settings.goal}
          onChange={(v) => onChange({ ...settings, goal: v })}
          options={[
            { value: 7, label: "7" },
            { value: 10, label: "10" },
            { value: 15, label: "15" },
          ]}
        />
      </Field>
      <Toggle checked={settings.rivalCall} onChange={(v) => onChange({ ...settings, rivalCall: v })} label={t.rivalCalls} />
    </>
  );
}

/** Saves a finished game on this device. Counted once, however often it is called. */
export function recordResonance(state: ResState): void {
  if (state.phase.kind !== "over") return;
  const winner = state.phase.winner;
  const [won, lost] = [state.scores[winner], state.scores[otherTeam(winner)]];
  recordGame({
    id: state.id,
    game: "resonance",
    at: state.endedAt ?? Date.now(),
    durationSec: Math.round(((state.endedAt ?? state.startedAt) - state.startedAt) / 1000),
    winnerLabel: TEAM_LABEL[winner],
    winnerTeam: winner,
    winnerKey: winner,
    outcome: { code: "res", winner, score: won, rival: lost },
    players: state.players.map((p) => p.name),
    winners: teamPlayers(state, winner).map((p) => p.name),
    summary: `${TEAM_LABEL[winner]} won ${won} to ${lost}.`,
  });
}
