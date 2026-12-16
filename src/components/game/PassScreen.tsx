"use client";

import { motion } from "motion/react";
import { HoldButton } from "@/components/ui/HoldButton";
import type { Team } from "@/lib/games/teams";
import { useCopy } from "@/lib/i18n";
import { COMMON } from "@/lib/strings";

export const TEAM_TEXT: Record<Team, string> = { red: "text-red-team", blue: "text-blue-team" };

/** Breaks a call to the team into three lines at most, as short as they can be. */
function clothLines(text: string): string[] {
  const words = text.split(" ");
  for (let width = Math.max(...words.map((w) => w.length)); ; width++) {
    const lines = [words[0]];
    for (const word of words.slice(1)) {
      const joined = `${lines[lines.length - 1]} ${word}`;
      if (joined.length <= width) lines[lines.length - 1] = joined;
      else lines.push(word);
    }
    if (lines.length <= 3) return lines;
  }
}

/**
 * The privacy gate shown before any secret screen: a shop curtain with the
 * name of the person who should hold the phone. It only opens after a press
 * and hold, so nothing secret is in the page before that.
 */
export function PassScreen({
  name,
  team,
  note,
  title,
  message,
  holdLabel,
  onReveal,
  footer,
}: {
  name: string;
  team?: Team | null;
  /** Where the game stands, for example the turn number. */
  note?: string;
  /** Replaces the "pass the phone to" line for group screens. */
  title?: string;
  message?: string;
  holdLabel?: string;
  onReveal: () => void;
  footer?: React.ReactNode;
}) {
  const t = useCopy(COMMON);
  // The text fills the cloth: its longest line sets the width, its lines the height.
  const lines = title ? clothLines(title) : name.split(" ");
  const fit = { "--len": Math.max(...lines.map((l) => l.length), 5), "--lines": title ? lines.length : 1.7 } as React.CSSProperties;
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-5 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-4 text-center sm:pt-6 short:pb-3 short:pt-3">
      <div className="noren" data-team={team ?? undefined} data-tour="pass">
        {[0, 1, 2, 3].map((i) => (
          <motion.span
            key={i}
            aria-hidden
            className="noren-cloth"
            style={{ "--i": i } as React.CSSProperties}
            initial={{ scaleY: 0.25 }}
            animate={{ scaleY: 1 }}
            exit={{ scaleY: 0.1, transition: { duration: 0.26, ease: "easeIn", delay: i * 0.03 } }}
            transition={{ type: "spring", stiffness: 120, damping: 13, delay: i * 0.05 }}
          />
        ))}
        <h2 className="noren-text">
          {title ? (
            <span className="noren-name" style={fit}>
              {lines.map((line) => (
                <span key={line} className="block">
                  {line}{" "}
                </span>
              ))}
            </span>
          ) : (
            <>
              <span className="block text-lg sm:text-xl">{t.passTo("").trim()}</span>{" "}
              <span className="noren-name" style={fit}>
                {name}
              </span>
            </>
          )}
        </h2>
      </div>

      {note && <p className={`mt-7 font-bold short:mt-3 ${team ? TEAM_TEXT[team] : "text-gold"}`}>{note}</p>}
      <p className="mx-auto mt-1.5 max-w-sm text-haze">{message ?? t.lookAway}</p>
      <div data-tour="hold" className="mt-7 flex w-full max-w-sm justify-center short:mt-3">
        <HoldButton onComplete={onReveal} label={holdLabel ?? t.holdToReveal} variant={team === "red" ? "red" : team === "blue" ? "blue" : "primary"} />
      </div>
      {footer && <div className="mt-7 w-full max-w-md">{footer}</div>}
    </div>
  );
}
