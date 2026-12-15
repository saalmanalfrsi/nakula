"use client";

import { MotionConfig } from "motion/react";
import { useEffect } from "react";
import { applyLangToDocument, getLang, useLang } from "@/lib/i18n";
import { useSettings } from "@/lib/settings";
import { sound } from "@/lib/sound";
import { GateProvider } from "./transitions/Gate";

/** App wide client setup: motion preferences and the sound engine. */
export function Providers({ children }: { children: React.ReactNode }) {
  const settings = useSettings();
  const lang = useLang();

  // Mark the page ready once it shows the reader's language; CSS holds an
  // Indonesian page back until then so English never flashes first.
  useEffect(() => {
    if (lang !== getLang()) return;
    applyLangToDocument(lang);
    document.documentElement.dataset.i18n = "ready";
  }, [lang]);

  useEffect(() => {
    document.documentElement.dataset.motion = settings.motion;
    sound.sync();
  }, [settings]);

  useEffect(() => {
    const unlock = () => sound.unlock();
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  const reducedMotion = settings.motion === "reduced" ? "always" : settings.motion === "full" ? "never" : "user";
  return (
    <MotionConfig reducedMotion={reducedMotion} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}>
      <GateProvider>{children}</GateProvider>
    </MotionConfig>
  );
}
