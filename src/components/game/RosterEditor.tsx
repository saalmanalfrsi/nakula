"use client";

import { AnimatePresence, motion } from "motion/react";
import { Stepper } from "@/components/ui/controls";
import { PlateButton } from "@/components/ui/PlateButton";
import { defineCopy, useCopy } from "@/lib/i18n";
import { cryptoRng } from "@/lib/random";
import { COMMON } from "@/lib/strings";
import { playSound } from "@/lib/sound";
import {
  balanceTeams,
  cleanName,
  MAX_NAME_LENGTH,
  moveToTeam,
  otherTeam,
  resizeRoster,
  setLeader,
  type RosterPlayer,
  type Team,
} from "@/lib/games/teams";

const COPY = defineCopy({
  en: {
    balance: "Shuffle teams",
    nameOf: (n: number) => `Name of player ${n}`,
    onTeam: (name: string, team: string) => `${name} is on the ${team}. Tap to switch.`,
    isLeader: (name: string, role: string) => `${name} is the ${role}`,
    makeLeader: (name: string, role: string) => `Make ${name} the ${role}`,
    member: "Guesser",
  },
  id: {
    balance: "Acak tim",
    nameOf: (n: number) => `Nama pemain ${n}`,
    onTeam: (name: string, team: string) => `${name} ada di ${team}. Ketuk untuk pindah.`,
    isLeader: (name: string, role: string) => `${name} adalah ${role}`,
    makeLeader: (name: string, role: string) => `Jadikan ${name} ${role}`,
    member: "Penebak",
  },
});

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
 * game uses one, a gold tag on the team leader.
 */
export function RosterEditor({
  players,
  onChange,
  min,
  max,
  leaderLabel,
  memberLabel,
}: {
  players: RosterPlayer[];
  onChange: (next: RosterPlayer[]) => void;
  min: number;
  max: number;
  leaderLabel?: string;
  memberLabel?: string;
}) {
  const t = useCopy(COPY);
  const c = useCopy(COMMON);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Stepper label={c.players} value={players.length} min={min} max={max} onChange={(n) => onChange(resizeRoster(players, n, cryptoRng()))} />
        <PlateButton
          size="sm"
          variant="ghost"
          sound="flip"
          onClick={() => onChange(balanceTeams(players, cryptoRng()))}
        >
          {t.balance}
        </PlateButton>
      </div>

      <ul className="space-y-2" data-tour="players">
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
                className={`flex items-center gap-1.5 rounded-[5px] p-1 transition-colors duration-300 ${p.team === "red" ? "bg-[#4a1730]/70" : "bg-[#16305c]/70"}`}
              >
                <button
                  type="button"
                  onClick={() => {
                    playSound("tap");
                    onChange(moveToTeam(players, p.id, otherTeam(p.team)));
                  }}
                  className={`flex h-11 w-[4.5rem] shrink-0 items-center justify-center rounded-[4px] text-sm font-bold text-washi transition-colors ${p.team === "red" ? "bg-[#b5344b]" : "bg-[#245a9c]"}`}
                  aria-label={t.onTeam(p.name || c.player(i + 1), c.team[p.team])}
                >
                  {c.teamShort[p.team]}
                </button>
                <input
                  value={p.name}
                  maxLength={MAX_NAME_LENGTH}
                  onChange={(e) => onChange(players.map((x) => (x.id === p.id ? { ...x, name: e.target.value } : x)))}
                  onBlur={(e) => onChange(players.map((x) => (x.id === p.id ? { ...x, name: cleanName(e.target.value) } : x)))}
                  placeholder={c.player(i + 1)}
                  aria-label={t.nameOf(i + 1)}
                  className="h-11 min-w-0 flex-1 rounded-[4px] bg-transparent px-2.5 text-base font-bold text-ivory placeholder:font-medium placeholder:text-haze/60 focus:bg-ink/50 focus:outline-none"
                  autoComplete="off"
                  enterKeyHint="next"
                />
                {leaderLabel && (
                  <button
                    type="button"
                    data-tour={i === 0 ? "leader" : undefined}
                    onClick={() => {
                      playSound("select");
                      onChange(setLeader(players, p.id));
                    }}
                    aria-pressed={p.leader}
                    aria-label={p.leader ? t.isLeader(p.name || c.player(i + 1), leaderLabel) : t.makeLeader(p.name || c.player(i + 1), leaderLabel)}
                    className={`h-11 shrink-0 rounded-[4px] px-3 text-[0.8125rem] font-bold transition-colors duration-200 sm:text-sm ${
                      p.leader ? "bg-gold text-sumi" : "text-haze/70 hover:bg-ink/40 hover:text-ivory"
                    }`}
                  >
                    {p.leader ? leaderLabel : (memberLabel ?? t.member)}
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
  const t = useCopy(COPY);
  const c = useCopy(COMMON);
  return (
    <div className="space-y-5">
      <Stepper
        label={c.players}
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
      <ul className="grid gap-2 sm:grid-cols-2" data-tour="players">
        <AnimatePresence initial={false}>
          {names.map((p, i) => (
            <motion.li key={p.id} layout initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}>
              <label className="block rounded-[5px] bg-[#2b1b4c]/80 px-2 transition-colors focus-within:bg-[#3a2563]">
                <input
                  value={p.name}
                  maxLength={MAX_NAME_LENGTH}
                  onChange={(e) => onChange(names.map((x) => (x.id === p.id ? { ...x, name: e.target.value } : x)))}
                  onBlur={(e) => onChange(names.map((x) => (x.id === p.id ? { ...x, name: cleanName(e.target.value) } : x)))}
                  placeholder={c.player(i + 1)}
                  aria-label={t.nameOf(i + 1)}
                  className="h-12 w-full bg-transparent px-2 text-base font-bold text-ivory placeholder:font-medium placeholder:text-haze/60 focus:outline-none"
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
