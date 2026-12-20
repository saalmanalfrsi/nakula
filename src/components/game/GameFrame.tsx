"use client";

import { SettingsTray } from "@/components/site/SettingsTray";
import { STRIPS } from "@/components/valley/tiles";
import { playSound } from "@/lib/sound";
import { COMMON } from "@/lib/strings";
import { useCopy } from "@/lib/i18n";

/** The sky over the table: a team on turn, or the color in force at a card table. */
export type Tint = "neutral" | "red" | "blue" | "gold" | "green";

const SKY: Record<Tint, string> = { neutral: "#352061", red: "#5a1533", blue: "#14356e", gold: "#4d3313", green: "#11402e" };

export const BAR_ICON = "plate plate--ghost plate--icon !h-10 !min-h-10 !w-10";

/** The valley seen from the table, under a floating bar. `back` stands at its left end. */
export function GameFrame({ title, tint = "neutral", back, onRules, children }: { title: string; tint?: Tint; back: React.ReactNode; onRules?: () => void; children: React.ReactNode }) {
  const c = useCopy(COMMON);
  const sky = SKY[tint];
  return (
    <div className="relative flex min-h-[100svh] flex-col overflow-x-clip bg-midnight">
      {/* The sky takes the color of the team on turn, or of the color in force. */}
      <div aria-hidden className="pointer-events-none fixed inset-0 transition-[background-color] duration-1000" style={{ backgroundColor: sky }}>
        <div className="absolute inset-0 bg-[linear-gradient(rgba(16,11,32,.35),#100b20_72%)]" />
        <div className="absolute inset-x-0 bottom-0 h-[34svh] bg-repeat-x opacity-70" style={{ backgroundImage: STRIPS.pines, backgroundSize: "auto 100%" }} />
      </div>

      <header className="pointer-events-none sticky top-0 z-40 px-2 short:static pt-[max(env(safe-area-inset-top),0.5rem)] sm:px-4 sm:pt-[max(env(safe-area-inset-top),0.75rem)]">
        <div className="float-bar pointer-events-auto relative mx-auto flex h-14 max-w-5xl items-center justify-between gap-1.5 px-2 sm:h-16 short:h-14 sm:gap-3 sm:px-3">
          {back}
          <h1 className="min-w-0 flex-1 truncate text-center font-display text-base text-washi max-[339px]:sr-only sm:text-xl">{title}</h1>
          <div className="flex items-center gap-1 sm:gap-2">
            {onRules && (
              <button
                type="button"
                onClick={() => {
                  playSound("tap");
                  onRules();
                }}
                className="plate plate--ghost plate--sm !h-10 !min-h-10 whitespace-nowrap !px-3 !text-sm"
              >
                {c.rules}
              </button>
            )}
            <SettingsTray language />
          </div>
        </div>
      </header>

      <main className="relative z-10 flex flex-1 flex-col">{children}</main>
    </div>
  );
}

export function RulesList({ rules }: { rules: string[] }) {
  return (
    <ol className="space-y-3.5">
      {rules.map((r, i) => (
        <li key={i} className="flex gap-3.5">
          <span className="w-5 shrink-0 font-display text-2xl leading-none text-gold">{i + 1}</span>
          <p className="leading-relaxed text-ivory/90">{r}</p>
        </li>
      ))}
    </ol>
  );
}
