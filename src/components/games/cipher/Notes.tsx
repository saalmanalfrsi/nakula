"use client";

import { defineCopy, useCopy } from "@/lib/i18n";
import { COMMON } from "@/lib/strings";
import type { Team } from "@/lib/games/teams";

const COPY = defineCopy({
  en: { notes: (team: string) => `Clues from ${team} so far` },
  id: { notes: (team: string) => `Petunjuk ${team} sejauh ini` },
});

/**
 * Public notes: every clue a team has given, grouped by the secret slot it
 * pointed to. Built only from revealed records, never from the words.
 */
export function NotesGrid({ team, notes }: { team: Team; notes: string[][] }) {
  const t = useCopy(COPY);
  const c = useCopy(COMMON);
  if (notes.every((n) => n.length === 0)) return null;
  return (
    <div className="sheet">
      <p className={`font-bold ${team === "red" ? "text-[#b5344b]" : "text-[#245a9c]"}`}>{t.notes(c.team[team])}</p>
      <div className="mt-2 grid grid-cols-4 divide-x divide-sumi/15">
        {notes.map((list, i) => (
          <div key={i} className="min-w-0 px-2 first:pl-0 last:pr-0">
            <p className="font-display text-2xl leading-none">{i + 1}</p>
            <ul className="mt-1.5 space-y-1 text-sm leading-tight">
              {list.map((note, j) => (
                <li key={j} className="break-words">
                  {note}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
