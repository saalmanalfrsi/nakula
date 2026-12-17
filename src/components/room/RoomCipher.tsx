"use client";

import { useEffect } from "react";
import { ClueText } from "@/components/games/cipher/CodePicker";
import { CipherResults, DecodeView, EncodeView, History, InterceptView, recordCipher, RevealView, Scoreboard, Sigils, teamText, type Guess } from "@/components/games/cipher/parts";
import { TourStage } from "@/components/tour/Tour";
import { currentEncoder } from "@/lib/games/cipher/engine";
import { otherTeam } from "@/lib/games/teams";
import { defineCopy, useCopy } from "@/lib/i18n";
import { COMMON } from "@/lib/strings";
import { HostNext, idsOf, ResultActions, useEcho, usePlay, useTurnCue, Waiting } from "./room";
import { ChatBar } from "./RoomChat";

const COPY = defineCopy({
  en: {
    yourWords: "Your team's words",
    writing: (name: string) => `${name} is writing three clues`,
    listening: (team: string) => `${team} is listening in`,
    decoding: (team: string) => `${team} is decoding`,
  },
  id: {
    yourWords: "Kata timmu",
    writing: (name: string) => `${name} sedang menulis tiga petunjuk`,
    listening: (team: string) => `${team} sedang menyadap`,
    decoding: (team: string) => `${team} sedang memecahkan`,
  },
});

const BLANK: Guess = [null, null, null];

export function RoomCipher() {
  const t = useCopy(COPY);
  const c = useCopy(COMMON);
  const { play, me, act } = usePlay("cipher");
  const { pub, full, words, code } = play;
  const phase = pub.phase.kind;
  const team = pub.currentTeam;
  const rival = otherTeam(team);
  const encoder = currentEncoder(pub);
  const side = pub.players.find((p) => p.id === me.id)?.team ?? null;
  // Team mates turn the same wheels.
  const [draft, setDraft] = useEcho<Guess>(play.draft ?? BLANK, (guess) => void act({ type: "draft", guess }));

  useEffect(() => {
    if (full) recordCipher(full);
  }, [full]);

  const encoding = phase === "encode" && encoder.id === me.id;
  const intercepting = phase === "intercept" && side === rival;
  const decoding = phase === "decode" && side === team && encoder.id !== me.id;
  useTurnCue(encoding || intercepting || decoding);

  const pick = { state: pub, value: draft, onChange: setDraft, onLock: (guess: number[]) => void act({ type: "lock", guess }) };

  let screen: React.ReactNode;
  if (phase === "over") {
    screen = full && (
      <CipherResults state={full}>
        <ResultActions />
      </CipherResults>
    );
  } else if (pub.phase.kind === "reveal") {
    screen = (
      <RevealView state={pub} record={pub.phase.record}>
        <HostNext />
        <TourStage game="cipher" stage="reveal" />
      </RevealView>
    );
  } else if (encoding && words && code) {
    screen = (
      <EncodeView key={code.join("")} state={pub} words={words} code={code} name={encoder.name} onSubmit={(clues) => void act({ type: "clues", clues })}>
        <TourStage game="cipher" stage="encodeTyped" />
      </EncodeView>
    );
  } else if (intercepting) {
    screen = (
      <InterceptView {...pick}>
        <TourStage game="cipher" stage="intercept" />
      </InterceptView>
    );
  } else if (decoding && words) {
    screen = (
      <DecodeView {...pick} words={words} name={encoder.name}>
        <TourStage game="cipher" stage="decode" />
      </DecodeView>
    );
  } else {
    const waiting =
      phase === "encode" ? (
        <Waiting ids={[encoder.id]} label={t.writing(encoder.name)} />
      ) : phase === "intercept" ? (
        <Waiting ids={idsOf(pub.players, rival)} label={t.listening(c.team[rival])} />
      ) : (
        <Waiting ids={idsOf(pub.players, team, encoder.id)} label={t.decoding(c.team[team])} />
      );
    screen = (
      <div className="mx-auto w-full max-w-3xl space-y-6 px-4 pb-6 pt-4 sm:px-6">
        <Scoreboard state={pub} />
        {waiting}
        {pub.clues && (
          <div className="panel grid grid-cols-3 gap-2 p-4 sm:gap-4 sm:p-6">
            {pub.clues.map((clue, i) => (
              <ClueText key={i} clue={clue} />
            ))}
          </div>
        )}
        {side && words && (
          <section>
            <h2 className={`mb-3 font-display text-2xl ${teamText(side)}`}>{t.yourWords}</h2>
            <Sigils words={words} team={side} />
          </section>
        )}
        <History state={pub} team={team} />
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col pb-16">
      {screen}
      <ChatBar />
    </div>
  );
}
