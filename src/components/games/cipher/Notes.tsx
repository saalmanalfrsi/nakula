"use client";

import { defineCopy, useCopy } from "@/lib/i18n";
import { COMMON } from "@/lib/strings";
import type { Team } from "@/lib/games/teams";

const COPY = defineCopy({
  en: { notes: (team: string) => `${team} notes`, empty: "No clues yet." },
  id: { notes: (team: string) => `Catatan ${team}`, empty: "Belum ada petunjuk." },
});

/**
 * Public notes: every clue a team has given, grouped by the secret slot it
 * pointed to. Built only from revealed records, never from the words.
 */
export function NotesGrid({ team, notes, words }: { team: Team; notes: string[][]; words?: string[] }) {
  const t = useCopy(COPY);
  const c = useCopy(COMMON);
  const red = team === "red";
  const empty = notes.every((n) => n.length === 0);
  return (
    <div className={`rounded-2xl border p-3 sm:p-4 ${red ? "border-red-team/25 bg-red-deep/10" : "border-blue-team/25 bg-blue-deep/10"}`}>
      <p className={`mb-3 font-condensed text-[0.68rem] font-semibold uppercase tracking-[0.25em] ${red ? "text-red-team" : "text-blue-team"}`}>
        {t.notes(c.team[team])}
      </p>
      {empty ? (
        <p className="text-sm text-dusk">{t.empty}</p>
      ) : (
        <div className="grid grid-cols-4 gap-2">
          {notes.map((list, i) => (
            <div key={i} className="min-w-0 rounded-xl bg-ink/40 p-2">
              <p className="flex items-center gap-1.5 font-display text-lg text-gold">
                {i + 1}
                {words && <span className="truncate font-condensed text-[0.7rem] uppercase tracking-wider text-ivory">{words[i]}</span>}
              </p>
              <ul className="mt-1 space-y-0.5">
                {list.map((note, j) => (
                  <li key={j} className="truncate text-xs text-haze sm:text-sm">
                    {note}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
