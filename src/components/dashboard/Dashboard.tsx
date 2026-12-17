"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { GameArt } from "@/components/art/GameArt";
import { useGate } from "@/components/transitions/Gate";
import { GAMES, getGame, type GameId } from "@/lib/games/registry";
import { savedMatch, type SavedMatch } from "@/lib/games/sessions";
import { useGames } from "@/lib/games/useGames";
import { defineCopy, useCopy, useLang } from "@/lib/i18n";
import { haptic } from "@/lib/settings";
import { playSound } from "@/lib/sound";
import { describeRecord, useHistory } from "@/lib/stats";
import { COMMON, TIME } from "@/lib/strings";
import { timeAgo, useNow } from "@/lib/useNow";

const COPY = defineCopy({
  en: {
    title: "Pick a game",
    people: (range: string) => `${range} people`,
    recent: "Last games",
  },
  id: {
    title: "Pilih game",
    people: (range: string) => `${range} orang`,
    recent: "Terakhir dimainkan",
  },
});

type Matches = Partial<Record<GameId, SavedMatch>>;

function findMatches(): Matches {
  const found: Matches = {};
  for (const { id } of GAMES) {
    const match = savedMatch(id);
    if (match) found[id] = match;
  }
  return found;
}

/** Four painted sliding doors, one per game. An unfinished game glows behind its door. */
function Doors() {
  const t = useCopy(COPY);
  const c = useCopy(COMMON);
  const games = useGames();
  const gateTo = useGate();
  const [active, setActive] = useState<Matches>({});

  useEffect(() => {
    const look = () => setActive(findMatches());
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

/** The last games, written in a ledger on the mat. */
function Recent() {
  const t = useCopy(COPY);
  const time = useCopy(TIME);
  const lang = useLang();
  const history = useHistory();
  const now = useNow();
  if (!history.length) return null;
  return (
    <section aria-labelledby="recent-title" className="mat">
      <div className="ledger">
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
      </div>
    </section>
  );
}

export function Dashboard() {
  const t = useCopy(COPY);
  return (
    <>
      <h1 className="sr-only">{t.title}</h1>
      <Doors />
      <Recent />
    </>
  );
}
