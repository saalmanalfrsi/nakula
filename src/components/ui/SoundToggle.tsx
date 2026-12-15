"use client";

import { Volume2, VolumeX } from "lucide-react";
import { useCopy } from "@/lib/i18n";
import { updateSettings, useSettings } from "@/lib/settings";
import { COMMON } from "@/lib/strings";
import { playSound, sound } from "@/lib/sound";

export function SoundToggle({ className = "" }: { className?: string }) {
  const settings = useSettings();
  const t = useCopy(COMMON);
  const on = settings.sound && settings.volume > 0;
  return (
    <button
      type="button"
      onClick={() => {
        const next = !on;
        updateSettings({ sound: next, volume: next && settings.volume === 0 ? 0.6 : settings.volume });
        sound.sync();
        if (next) {
          sound.unlock();
          playSound("select");
        }
      }}
      aria-pressed={on}
      aria-label={on ? t.soundOff : t.soundOn}
      title={on ? t.soundOff : t.soundOn}
      className={`glass-btn glass-btn--ghost glass-btn--icon ${className}`}
    >
      {on ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
    </button>
  );
}
