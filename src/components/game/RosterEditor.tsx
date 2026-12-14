"use client";

import { AnimatePresence, motion } from "motion/react";
import { Crown, Shuffle } from "lucide-react";
import { Stepper } from "@/components/ui/controls";
import { GlassButton } from "@/components/ui/GlassButton";
import { cryptoRng } from "@/lib/random";
import { playSound } from "@/lib/sound";
import {
  balanceTeams,
  cleanName,
  MAX_NAME_LENGTH,
  moveToTeam,
  otherTeam,
  resizeRoster,
  setLeader,
  TEAM_LABEL,
  type RosterPlayer,
  type Team,
} from "@/lib/games/teams";

/** Deterministic starting roster, safe to render on the server. */
export function defaultRoster(count = 4): RosterPlayer[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `p${i + 1}`,
    name: "",
    team: (i % 2 === 0 ? "red" : "blue") as Team,
    leader: i < 2,
  }));
}

/**
 * Edit player names and two teams. Each row has a team switch and, when the
 * game uses one, a crown that marks the team leader.
 */
export function RosterEditor({
  players,
  onChange,
  min,
  max,
  leaderLabel,
}: {
  players: RosterPlayer[];
  onChange: (next: RosterPlayer[]) => void;
  min: number;
  max: number;
  leaderLabel?: string;
}) {
  const counts = { red: players.filter((p) => p.team === "red").length, blue: players.filter((p) => p.team === "blue").length };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Stepper label="Players" value={players.length} min={min} max={max} onChange={(n) => onChange(resizeRoster(players, n, cryptoRng()))} />
        <GlassButton
          size="sm"
          variant="ghost"
          icon={<Shuffle className="h-4 w-4" />}
          sound="flip"
          onClick={() => onChange(balanceTeams(players, cryptoRng()))}
        >
          Balance teams
        </GlassButton>
      </div>

      <div className="grid grid-cols-2 gap-2 text-center">
        {(["red", "blue"] as Team[]).map((team) => (
          <div
            key={team}
            className={`rounded-xl border px-3 py-2 ${team === "red" ? "border-red-team/30 bg-red-deep/20" : "border-blue-team/30 bg-blue-deep/20"}`}
          >
            <p className={`font-condensed text-xs font-semibold uppercase tracking-[0.25em] ${team === "red" ? "text-red-team" : "text-blue-team"}`}>
              {TEAM_LABEL[team]}
            </p>
            <motion.p key={counts[team]} initial={{ scale: 1.3 }} animate={{ scale: 1 }} className="font-display text-xl">
              {counts[team]}
            </motion.p>
          </div>
        ))}
      </div>

      <ul className="space-y-2">
        <AnimatePresence initial={false}>
          {players.map((p, i) => (
            <motion.li
              key={p.id}
              layout
              initial={{ opacity: 0, x: -20, height: 0 }}
              animate={{ opacity: 1, x: 0, height: "auto" }}
              exit={{ opacity: 0, x: 20, height: 0 }}
              transition={{ duration: 0.3 }}
            >
              <div
                className={`flex items-center gap-2 rounded-2xl border p-1.5 pl-1.5 transition-colors duration-300 ${
                  p.team === "red" ? "border-red-team/25 bg-red-deep/10" : "border-blue-team/25 bg-blue-deep/10"
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    playSound("tap");
                    onChange(moveToTeam(players, p.id, otherTeam(p.team)));
                  }}
                  className={`flex h-11 w-[4.6rem] shrink-0 items-center justify-center rounded-xl font-condensed text-xs font-semibold uppercase tracking-[0.2em] transition-colors ${
                    p.team === "red" ? "bg-red-team/80 text-ink" : "bg-blue-team/80 text-ink"
                  }`}
                  aria-label={`${p.name || `Player ${i + 1}`} is on the ${TEAM_LABEL[p.team]}. Tap to switch.`}
                >
                  {p.team}
                </button>
                <input
                  value={p.name}
                  maxLength={MAX_NAME_LENGTH}
                  onChange={(e) => onChange(players.map((x) => (x.id === p.id ? { ...x, name: e.target.value } : x)))}
                  onBlur={(e) => onChange(players.map((x) => (x.id === p.id ? { ...x, name: cleanName(e.target.value) } : x)))}
                  placeholder={`Player ${i + 1}`}
                  aria-label={`Name of player ${i + 1}`}
                  className="h-11 min-w-0 flex-1 rounded-xl bg-transparent px-2 text-base text-ivory placeholder:text-haze/50 focus:bg-ink/40 focus:outline-none"
                  autoComplete="off"
                  enterKeyHint="next"
                />
                {leaderLabel && (
                  <button
                    type="button"
                    onClick={() => {
                      playSound("select");
                      onChange(setLeader(players, p.id));
                    }}
                    aria-pressed={p.leader}
                    aria-label={p.leader ? `${p.name || `Player ${i + 1}`} is the ${leaderLabel}` : `Make ${p.name || `Player ${i + 1}`} the ${leaderLabel}`}
                    className={`flex h-11 shrink-0 items-center gap-1.5 rounded-xl px-3 transition-all duration-300 ${
                      p.leader ? "bg-gold/20 text-gold" : "text-haze/50 hover:bg-ink/40 hover:text-haze"
                    }`}
                  >
                    <Crown className={`h-4 w-4 ${p.leader ? "fill-gold/40" : ""}`} />
                    <span className="hidden font-condensed text-[0.7rem] font-semibold uppercase tracking-[0.15em] sm:inline">
                      {p.leader ? leaderLabel : "Guesser"}
                    </span>
                  </button>
                )}
              </div>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </div>
  );
}

/** Name list for games without teams. */
export function NameList({
  names,
  onChange,
  min,
  max,
}: {
  names: { id: string; name: string }[];
  onChange: (next: { id: string; name: string }[]) => void;
  min: number;
  max: number;
}) {
  return (
    <div className="space-y-5">
      <Stepper
        label="Players"
        value={names.length}
        min={min}
        max={max}
        onChange={(n) => {
          const rng = cryptoRng();
          let next = names.slice(0, n);
          while (next.length < n) next = [...next, { id: `n${Math.floor(rng() * 1e9).toString(36)}`, name: "" }];
          onChange(next);
        }}
      />
      <ul className="grid gap-2 sm:grid-cols-2">
        <AnimatePresence initial={false}>
          {names.map((p, i) => (
            <motion.li key={p.id} layout initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}>
              <label className="flex items-center gap-3 rounded-2xl border border-lavender/15 bg-ink/40 px-3 transition-colors focus-within:border-blush/50">
                <span className="font-display text-sm text-gold tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                <input
                  value={p.name}
                  maxLength={MAX_NAME_LENGTH}
                  onChange={(e) => onChange(names.map((x) => (x.id === p.id ? { ...x, name: e.target.value } : x)))}
                  onBlur={(e) => onChange(names.map((x) => (x.id === p.id ? { ...x, name: cleanName(e.target.value) } : x)))}
                  placeholder={`Player ${i + 1}`}
                  aria-label={`Name of player ${i + 1}`}
                  className="h-12 min-w-0 flex-1 bg-transparent text-base text-ivory placeholder:text-haze/50 focus:outline-none"
                  autoComplete="off"
                />
              </label>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </div>
  );
}
