"use client";

import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { ClueSheet, ImpResults, IMP_COPY, longest, Mask, maskOf, recordImpostor, SecretScroll, SuspectGrid, TallyView } from "@/components/games/impostor/parts";
import { TourStage } from "@/components/tour/Tour";
import { PlateButton } from "@/components/ui/PlateButton";
import { aliveOrder, nameOf, type PublicImp, type SecretCard } from "@/lib/games/impostor/engine";
import { defineCopy, useCopy } from "@/lib/i18n";
import { playSound } from "@/lib/sound";
import { COMMON } from "@/lib/strings";
import { HostNext, ResultActions, usePlay, useRoomValue, useTurnCue, Waiting } from "./room";
import { ChatBar, ChatPanel } from "./RoomChat";

const COPY = defineCopy({
  en: {
    ready: "Got it",
    yourWord: "Your word",
    category: "Category",
    yourTurn: "Your turn. One word about it.",
    oneWord: "One word",
    send: "Send",
    writes: (name: string) => `${name} is writing a word`,
    who: "Who is the Impostor?",
    voted: "Your vote is in",
    out: "You are out of this game, but you can still watch.",
    guessWord: "You were caught. Name their word and you still win.",
    guessing: (name: string) => `${name} is guessing the word`,
    theWord: "The word",
    hostDecides: (name: string) => `${name} starts the vote`,
  },
  id: {
    ready: "Oke, paham",
    yourWord: "Katamu",
    category: "Kategori",
    yourTurn: "Giliranmu. Satu kata saja.",
    oneWord: "Satu kata",
    send: "Kirim",
    writes: (name: string) => `${name} sedang menulis`,
    who: "Siapa Impostornya?",
    voted: "Pilihanmu sudah masuk",
    out: "Kamu sudah keluar dari permainan, tapi masih bisa menonton.",
    guessWord: "Kamu ketahuan. Sebutkan kata mereka dan kamu tetap menang.",
    guessing: (name: string) => `${name} sedang menebak katanya`,
    theWord: "Katanya",
    hostDecides: (name: string) => `${name} yang memulai voting`,
  },
});

const SCREEN = "mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-4 sm:px-6";

/** This player's own secret, always in reach on their own phone. */
function MySecret({ card, category }: { card: SecretCard; category: string }) {
  const t = useCopy(COPY);
  const i = useCopy(IMP_COPY);
  return (
    <p className="flex items-baseline justify-between gap-4 border-y border-lavender/20 py-2.5">
      <span className="shrink-0 text-sm text-haze">{card.isImpostor ? i.youAre : t.yourWord}</span>
      <span className={`min-w-0 truncate font-display text-2xl ${card.isImpostor ? "text-ember" : "text-washi"}`}>{card.isImpostor ? i.impostor : card.word}</span>
      <span className="shrink-0 text-sm text-haze">{category}</span>
    </p>
  );
}

/** One word in a field. Used for clues and for the last guess. */
function WordForm({ label, placeholder, action, max, onSend }: { label: string; placeholder: string; action: string; max: number; onSend: (word: string) => Promise<boolean> }) {
  const [word, setWord] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form
      data-tour="clue"
      className="panel p-4 sm:p-6"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!word.trim() || busy) return;
        playSound("reveal");
        setBusy(true);
        await onSend(word.trim());
        setBusy(false);
      }}
    >
      <label className="block">
        <span className="block text-balance font-bold text-ivory">{label}</span>
        <input
          value={word}
          onChange={(e) => setWord(e.target.value)}
          maxLength={max}
          placeholder={placeholder}
          autoComplete="off"
          enterKeyHint="send"
          className="field mt-2.5 !h-14 font-display !text-2xl"
        />
      </label>
      <PlateButton type="submit" variant="primary" size="lg" className="mt-4 w-full" sound={false} loading={busy} disabled={!word.trim()}>
        {action}
      </PlateButton>
    </form>
  );
}

function Speaker({ state, id, children }: { state: PublicImp; id: string; children?: React.ReactNode }) {
  const name = nameOf(state, id);
  return (
    <div className="text-center">
      <motion.div key={id} initial={{ y: -90, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 130, damping: 14 }}>
        <Mask id={maskOf(state, id)} className="mx-auto h-28 w-28 sm:h-40 sm:w-40 short:h-20 short:w-20" />
      </motion.div>
      <h2 className="[container-type:inline-size]">
        <span className="big-name !text-[min(3.4rem,calc(110cqw/var(--len)))]" style={{ "--len": longest(name) } as React.CSSProperties}>
          {name}
        </span>
      </h2>
      {children}
    </div>
  );
}

export function RoomImpostor() {
  const t = useCopy(COPY);
  const i = useCopy(IMP_COPY);
  const c = useCopy(COMMON);
  const { play, me, act, host, amHost } = usePlay("impostor");
  const { pub, full, secret, voted, ballot } = play;
  const { phase } = pub;
  const playing = pub.players.some((p) => p.id === me.id);
  const alive = pub.alive.includes(me.id);
  const speakers = aliveOrder(pub);
  // The scroll unrolls once per match, then the word stays on a line at the top.
  const [read, setRead] = useState(phase.kind !== "clues" || phase.index > 0 || pub.round > 1);

  useEffect(() => {
    if (full) recordImpostor(full);
  }, [full]);

  const myTurn =
    (phase.kind === "clues" && speakers[phase.index] === me.id) || (phase.kind === "vote" && alive && !ballot) || (phase.kind === "lastGuess" && phase.impostorId === me.id);
  useTurnCue(myTurn && read);

  if (!read && secret) {
    return (
      <SecretScroll card={secret} category={pub.categoryLabel}>
        <PlateButton variant="primary" size="lg" className="w-full" onClick={() => setRead(true)}>
          {t.ready}
        </PlateButton>
      </SecretScroll>
    );
  }

  const mySecret = secret && <MySecret card={secret} category={pub.categoryLabel} />;

  switch (phase.kind) {
    case "over":
      return (
        <div className="pb-16">
          {full && (
            <ImpResults state={full}>
              <ResultActions />
            </ImpResults>
          )}
          <ChatBar />
        </div>
      );
    case "tally":
      return (
        <TallyView state={pub} tally={phase.tally}>
          <HostNext />
        </TallyView>
      );
    case "clues": {
      const speaker = speakers[phase.index];
      const mine = speaker === me.id;
      return (
        <div className={`${SCREEN} gap-6`}>
          {mySecret}
          <Speaker state={pub} id={speaker}>
            {pub.round > 1 && <p className="mt-1 font-bold text-gold">{c.round(pub.round)}</p>}
          </Speaker>
          {mine ? (
            <WordForm key={pub.round} label={t.yourTurn} placeholder={t.oneWord} action={t.send} max={24} onSend={(text) => act({ type: "clue", text })} />
          ) : (
            <Waiting ids={[speaker]} label={t.writes(nameOf(pub, speaker))} />
          )}
          <ClueSheet state={pub} />
          {playing && !alive && <p className="text-center text-sm text-haze">{t.out}</p>}
          {mine && <TourStage game="impostor" stage="cluesTyped" />}
        </div>
      );
    }
    case "discuss":
      return (
        <div className={`${SCREEN} gap-5`}>
          {mySecret}
          <h2 className="text-balance text-center font-display text-3xl leading-tight sm:text-5xl">{i.whoNot}</h2>
          <div data-tour="log">
            <ClueSheet state={pub} />
          </div>
          <ChatPanel className="panel h-52 p-4 sm:p-5" />
          {amHost ? (
            <div className="flex gap-3">
              <PlateButton variant="secondary" size="md" className="!min-h-14 flex-1" onClick={() => void act({ type: "moreClues" })}>
                {i.another}
              </PlateButton>
              <PlateButton data-tour="vote" variant="primary" size="md" className="!min-h-14 flex-1" sound="reveal" onClick={() => void act({ type: "startVote" })}>
                {i.startVote}
              </PlateButton>
            </div>
          ) : (
            <p className="text-center font-bold text-haze">{t.hostDecides(host.name)}</p>
          )}
          <TourStage game="impostor" stage="discuss" />
        </div>
      );
    case "vote": {
      const missing = speakers.filter((id) => !voted.includes(id));
      return (
        <div className={`${SCREEN} gap-6 pb-20`}>
          {mySecret}
          {alive && !ballot ? (
            <Ballot state={pub} onVote={(target) => act({ type: "ballot", target })} />
          ) : (
            <>
              <h2 className="text-balance text-center font-display text-3xl leading-tight sm:text-5xl">{alive ? t.voted : i.whoNot}</h2>
              <Waiting ids={missing} />
              <ClueSheet state={pub} />
            </>
          )}
          <ChatBar />
        </div>
      );
    }
    case "lastGuess": {
      const mine = phase.impostorId === me.id;
      return (
        <div className={`${SCREEN} justify-center gap-6 pb-20`}>
          <motion.div initial={{ y: -140 }} animate={{ y: 0 }} transition={{ type: "spring", stiffness: 120, damping: 13 }}>
            <Mask id="nk-oni" className="mx-auto h-36 w-36 sm:h-44 sm:w-44 short:h-20 short:w-20" />
          </motion.div>
          {mine ? (
            <WordForm label={t.guessWord} placeholder={t.theWord} action={t.send} max={32} onSend={(text) => act({ type: "clue", text })} />
          ) : (
            <Waiting ids={[phase.impostorId]} label={t.guessing(nameOf(pub, phase.impostorId))} />
          )}
          <ClueSheet state={pub} />
          <ChatBar />
        </div>
      );
    }
    default:
      return null;
  }
}

function Ballot({ state, onVote }: { state: PublicImp; onVote: (target: string) => Promise<boolean> }) {
  const t = useCopy(COPY);
  const i = useCopy(IMP_COPY);
  const { me } = useRoomValue();
  const [choice, setChoice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <div>
      <h2 className="text-balance text-center font-display text-3xl leading-tight sm:text-5xl">{t.who}</h2>
      <div className="mt-6">
        <SuspectGrid state={state} exclude={me.id} selected={choice} onSelect={setChoice} />
      </div>
      <PlateButton
        variant="primary"
        size="lg"
        className="mt-6 w-full"
        disabled={!choice}
        loading={busy}
        sound="score"
        onClick={async () => {
          if (!choice) return;
          setBusy(true);
          await onVote(choice);
          setBusy(false);
        }}
      >
        {i.cast}
      </PlateButton>
    </div>
  );
}
