"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { GameArt } from "@/components/art/GameArt";
import { useGate } from "@/components/transitions/Gate";
import { getGame, type GameId } from "@/lib/games/registry";
import { useGames } from "@/lib/games/useGames";
import { defineCopy, useCopy, useLang } from "@/lib/i18n";
import { haptic } from "@/lib/settings";
import { playSound } from "@/lib/sound";
import { describeRecord, useHistory } from "@/lib/stats";
import { readJSON } from "@/lib/storage";
import { COMMON, TIME } from "@/lib/strings";
import { timeAgo, useNow } from "@/lib/useNow";
import { SettingsPanel } from "./SettingsPanel";

const COPY = defineCopy({
  en: {
    title: "Pick a game",
    people: (range: string) => `${range} people`,
    recent: "Last games",
    settings: "Settings",
  },
  id: {
    title: "Pilih game",
    people: (range: string) => `${range} orang`,
    recent: "Terakhir dimainkan",
    settings: "Pengaturan",
  },
});

const SESSION_KEYS: Record<GameId, string> = {
  codebreakers: "cb:session",
  cipher: "cipher:session",
  impostor: "imp:session",
  resonance: "res:session",
};

type Step = { kind: "turn" | "round"; n: number } | null;

/** Finds games that were left in progress on this device. Only public fields are read. */
function findActive(): Partial<Record<GameId, { step: Step }>> {
  const found: Partial<Record<GameId, { step: Step }>> = {};
  (Object.keys(SESSION_KEYS) as GameId[]).forEach((game) => {
    const s = readJSON<{ phase?: { kind?: string }; turn?: number; round?: number } | null>(SESSION_KEYS[game], null);
    if (!s || !s.phase || s.phase.kind === "over") return;
    found[game] = { step: typeof s.turn === "number" ? { kind: "turn", n: s.turn } : typeof s.round === "number" ? { kind: "round", n: s.round } : null };
  });
  return found;
}

/** Four painted sliding doors, one per game. An unfinished game glows behind its door. */
function Doors() {
  const t = useCopy(COPY);
  const c = useCopy(COMMON);
  const games = useGames();
  const gateTo = useGate();
  const [active, setActive] = useState<ReturnType<typeof findActive>>({});

  useEffect(() => {
    const look = () => setActive(findActive());
    const id = setTimeout(look, 0);
    window.addEventListener("focus", look);
    return () => {
      clearTimeout(id);
      window.removeEventListener("focus", look);
    };
  }, []);

  return (
    <ul className="doors">
      {games.map((g, i) => {
        const open = active[g.id];
        return (
          <li key={g.id} className="door" style={{ "--i": i } as React.CSSProperties}>
            <Link
              href={g.href}
              className="door-link"
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                e.preventDefault();
                playSound("tap");
                haptic(8);
                gateTo(g.href);
              }}
            >
              <span className="door-art">
                <GameArt id={g.id} />
              </span>
              <span className="door-label">
                {open && (
                  <span className="door-slip">
                    {c.continue}
                    {open.step && <small>{open.step.kind === "turn" ? c.turn(open.step.n) : c.round(open.step.n)}</small>}
                  </span>
                )}
                <span className="door-name">{g.title}</span>
                <span className="door-people">{t.people(g.players)}</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function Recent() {
  const t = useCopy(COPY);
  const time = useCopy(TIME);
  const lang = useLang();
  const history = useHistory();
  const now = useNow();
  if (!history.length) return null;
  return (
    <section aria-labelledby="recent-title" className="ledger-page">
      <h2 id="recent-title" className="font-display text-3xl">
        {t.recent}
      </h2>
      <ul className="mt-5">
        {history.slice(0, 6).map((r) => (
          <li key={r.id} className="grid grid-cols-[1fr_auto] items-baseline gap-x-4 py-3.5">
            <span className="font-bold text-ivory">{getGame(r.game, lang).title}</span>
            <span className="text-sm text-haze">{timeAgo(r.at, now, time)}</span>
            <span
              className={`text-sm font-bold ${r.winnerTeam === "red" ? "text-red-team" : r.winnerTeam === "blue" ? "text-blue-team" : "text-gold"}`}
            >
              {describeRecord(r, lang).winner}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Dashboard() {
  const t = useCopy(COPY);
  const played = useHistory().length > 0;
  return (
    <>
      <h1 className="sr-only">{t.title}</h1>
      <Doors />
      <div className="mat">
        <div className="ledger" data-spread={played}>
          <Recent />
          <section aria-labelledby="settings-title" className="ledger-page">
            <h2 id="settings-title" className="font-display text-3xl">
              {t.settings}
            </h2>
            <div className="mt-6">
              <SettingsPanel />
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
