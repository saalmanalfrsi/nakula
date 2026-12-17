"use client";

import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { PlateButton } from "@/components/ui/PlateButton";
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

/** Taps this soon after the curtain drops belong to the screen before it. */
const ARM_AFTER = 450;
/** The curtain rolls up before the secret shows. */
const ROLL_UP = 340;

/**
 * The privacy gate shown before any secret screen: a shop curtain with the
 * name of the person who should have the phone. One tap rolls it up; nothing
 * secret is in the page before that.
 */
export function PassScreen({
  name,
  team,
  note,
  title,
  message,
  openLabel,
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
  openLabel?: string;
  onReveal: () => void;
  footer?: React.ReactNode;
}) {
  const t = useCopy(COMMON);
  const [armed, setArmed] = useState(false);
  const [opening, setOpening] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => setArmed(true), ARM_AFTER);
    return () => clearTimeout(id);
  }, []);
  useEffect(() => {
    if (!opening) return;
    const id = setTimeout(onReveal, ROLL_UP);
    return () => clearTimeout(id);
    // The callback may be a new function on every render; the curtain rolls up once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opening]);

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
            animate={{ scaleY: opening ? 0.06 : 1 }}
            transition={opening ? { duration: 0.26, ease: "easeIn", delay: i * 0.03 } : { type: "spring", stiffness: 120, damping: 13, delay: i * 0.05 }}
          />
        ))}
        <motion.h2 className="noren-text" animate={{ opacity: opening ? 0 : 1, y: opening ? -40 : 0 }} transition={{ duration: 0.2 }}>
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
        </motion.h2>
      </div>

      {note && <p className={`mt-7 font-bold short:mt-3 ${team ? TEAM_TEXT[team] : "text-gold"}`}>{note}</p>}
      <p className="mx-auto mt-1.5 max-w-sm text-haze">{message ?? t.lookAway}</p>
      <div data-tour="open" className="mt-7 w-full max-w-sm short:mt-3">
        <PlateButton variant={team ?? "primary"} size="lg" className="w-full" sound="reveal" onClick={() => armed && setOpening(true)}>
          {openLabel ?? t.open}
        </PlateButton>
      </div>
      {footer && <div className="mt-7 w-full max-w-md">{footer}</div>}
    </div>
  );
}
