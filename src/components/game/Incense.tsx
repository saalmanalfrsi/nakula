"use client";

import { useState } from "react";
import { defineCopy, useCopy } from "@/lib/i18n";

const COPY = defineCopy({
  en: { secondsLeft: (n: number) => `${n} seconds left` },
  id: { secondsLeft: (n: number) => `${n} detik lagi` },
});

/** A stick of incense that burns down with the clock. Extra controls sit at its end. */
export function Incense({ left, total, children, className = "" }: { left: number; total: number; children?: React.ReactNode; className?: string }) {
  const t = useCopy(COPY);
  // Added time makes the stick longer, so the length always means "time left".
  const [longest, setLongest] = useState(Math.max(total, left));
  if (left > longest) setLongest(left);
  const low = left <= 10;
  return (
    <div className={`incense ${low ? "incense--low" : ""} ${className}`}>
      <div className="incense-rail" aria-hidden>
        <div className="incense-stick" style={{ width: `${(left / longest) * 100}%` }}>
          <svg viewBox="0 0 24 40" className="incense-smoke">
            <path d="M12 40C4 32 19 27 12 19C6 12 16 8 11 0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </div>
      </div>
      <span className="incense-time" role="timer" aria-label={t.secondsLeft(left)}>
        {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
      </span>
      {children}
    </div>
  );
}
