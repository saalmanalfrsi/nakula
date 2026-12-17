"use client";

import { defineCopy, useCopy } from "@/lib/i18n";
import { COMMON } from "@/lib/strings";
import type { Team } from "@/lib/games/teams";

const COPY = defineCopy({
  en: { notes: (team: string) => `Clues from ${team} so far`, codes: (team: string) => `Codes from ${team} so far` },
  id: { notes: (team: string) => `Petunjuk ${team} sejauh ini`, codes: (team: string) => `Kode ${team} sejauh ini` },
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

/** The codes a team has used, for tables that say their clues and remember them. */
export function PastCodes({ team, codes }: { team: Team; codes: { round: number; code: number[] }[] }) {
  const t = useCopy(COPY);
  const c = useCopy(COMMON);
  if (!codes.length) return null;
  return (
    <div className="sheet">
      <p className={`font-bold ${team === "red" ? "text-[#b5344b]" : "text-[#245a9c]"}`}>{t.codes(c.team[team])}</p>
      <ol className="mt-2 flex flex-wrap gap-x-7 gap-y-1.5">
        {codes.map(({ round, code }) => (
          <li key={round} className="flex items-baseline gap-2">
            <span className="text-sm">{round}.</span>
            <span className="font-display text-2xl leading-none tracking-[0.12em]">{code.join("")}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
