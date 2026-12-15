"use client";

import { motion } from "motion/react";
import { EyeOff, Smartphone } from "lucide-react";
import { HoldButton } from "@/components/ui/HoldButton";
import type { Team } from "@/lib/games/teams";
import { useCopy } from "@/lib/i18n";
import { COMMON } from "@/lib/strings";

export const TEAM_TEXT: Record<Team, string> = { red: "text-red-team", blue: "text-blue-team" };

export function Avatar({ name, team, size = "md" }: { name: string; team?: Team | null; size?: "sm" | "md" | "lg" | "xl" }) {
  const initials = name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const ring =
    team === "red"
      ? "border-red-team/70 bg-gradient-to-b from-red-team/40 to-red-deep/60"
      : team === "blue"
        ? "border-blue-team/70 bg-gradient-to-b from-blue-team/40 to-blue-deep/60"
        : "border-lavender/50 bg-gradient-to-b from-mystic/50 to-royal/70";
  const dims = { sm: "h-8 w-8 text-xs", md: "h-11 w-11 text-sm", lg: "h-16 w-16 text-xl", xl: "h-24 w-24 text-3xl" }[size];
  return (
    <span className={`inline-flex shrink-0 items-center justify-center rounded-full border font-display font-semibold text-ivory ${ring} ${dims}`}>
      {initials || "?"}
    </span>
  );
}

/**
 * The privacy gate shown before any secret screen. It names who should hold
 * the phone, tells everyone else to look away, and requires a press and hold.
 */
export function PassScreen({
  name,
  team,
  eyebrow,
  title,
  message,
  holdLabel,
  onReveal,
  footer,
}: {
  name: string;
  team?: Team | null;
  eyebrow?: string;
  title?: string;
  message?: string;
  holdLabel?: string;
  onReveal: () => void;
  footer?: React.ReactNode;
}) {
  const t = useCopy(COMMON);
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 py-10 text-center">
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 200, damping: 18 }}
        className="relative"
      >
        <motion.span
          aria-hidden
          className={`absolute -inset-6 rounded-full ${team === "red" ? "bg-red-team/25" : team === "blue" ? "bg-blue-team/25" : "bg-mystic/30"} blur-2xl`}
          animate={{ opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 3, repeat: Infinity }}
        />
        <Avatar name={name} team={team} size="xl" />
        <motion.span
          className="absolute -bottom-2 -right-2 flex h-10 w-10 items-center justify-center rounded-full border border-lavender/30 bg-plum"
          animate={{ rotate: [0, -12, 12, 0] }}
          transition={{ duration: 2.4, repeat: Infinity, repeatDelay: 1 }}
        >
          <Smartphone className="h-4 w-4 text-gold" />
        </motion.span>
      </motion.div>

      {eyebrow && <p className={`eyebrow mt-10 ${team ? TEAM_TEXT[team] : ""}`}>{eyebrow}</p>}
      <h2 data-tour="pass" className="mt-3 text-balance font-display text-3xl font-semibold leading-tight sm:text-4xl">
        {title ?? t.passTo(name)}
      </h2>
      <p className="mx-auto mt-4 flex max-w-sm items-start justify-center gap-2 text-haze">
        <EyeOff className="mt-1 h-4 w-4 shrink-0 text-blush" aria-hidden />
        <span>{message ?? t.lookAway}</span>
      </p>
      <div data-tour="hold" className="mt-10 flex w-full max-w-sm justify-center">
        <HoldButton onComplete={onReveal} label={holdLabel ?? t.holdToReveal} variant={team === "red" ? "red" : team === "blue" ? "blue" : "primary"} />
      </div>
      {footer && <div className="mt-8 w-full max-w-md">{footer}</div>}
    </div>
  );
}
