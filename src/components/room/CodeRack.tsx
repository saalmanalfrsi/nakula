"use client";

import { motion } from "motion/react";
import { useRef, useState } from "react";
import { playSound } from "@/lib/sound";
import { haptic } from "@/lib/settings";
import { cleanCode, CODE_LENGTH } from "@/lib/rooms/types";

/** The room's letters, each on a plaque that hangs from one beam. */
export function CodeRack({ code, active = -1 }: { code: string; active?: number }) {
  return (
    <div className="rack short:w-60" aria-hidden>
      {Array.from({ length: CODE_LENGTH }, (_, i) => (
        <motion.span
          key={i}
          className="rack-slot"
          data-active={active === i || undefined}
          initial={{ y: -60 }}
          animate={{ y: 0 }}
          transition={{ type: "spring", stiffness: 170, damping: 11, delay: i * 0.08 }}
        >
          <span className="rack-cords" />
          <span className="plaque plaque--wood rack-plaque">
            <motion.span key={code[i] ?? ""} initial={{ y: -14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 420, damping: 18 }}>
              {code[i] ?? ""}
            </motion.span>
          </span>
        </motion.span>
      ))}
    </div>
  );
}

/** Four empty plaques to write a friend's code on. Takes a pasted link too. */
export function CodeInput({ label, onCode }: { label: string; onCode: (code: string) => void }) {
  const [code, setCode] = useState("");
  const [focused, setFocused] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  return (
    <label className="relative block cursor-text">
      <CodeRack code={code} active={focused ? Math.min(code.length, CODE_LENGTH - 1) : -1} />
      <input
        ref={input}
        value={code}
        onChange={(e) => {
          const raw = e.target.value;
          const link = raw.match(/\/r\/([a-z]{4})/i);
          const next = cleanCode(link ? link[1] : raw);
          if (next.length > code.length) {
            playSound("select");
            haptic(6);
          }
          setCode(next);
          if (next.length === CODE_LENGTH && next !== code) {
            input.current?.blur();
            onCode(next);
          }
        }}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        aria-label={label}
        autoComplete="off"
        autoCapitalize="characters"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="go"
        className="absolute inset-0 h-full w-full cursor-text bg-transparent text-[1rem] text-transparent caret-transparent outline-none selection:bg-transparent"
      />
    </label>
  );
}
