"use client";

import { SlidersHorizontal } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { Field, Segmented, Toggle } from "@/components/ui/controls";
import { LangToggle } from "@/components/ui/LangToggle";
import { PlateButton } from "@/components/ui/PlateButton";
import { defineCopy, useCopy } from "@/lib/i18n";
import { updateSettings, useSettings, type MotionPreference } from "@/lib/settings";
import { playSound, sound } from "@/lib/sound";
import { clearHistory, useHistory } from "@/lib/stats";
import { COMMON } from "@/lib/strings";

const COPY = defineCopy({
  en: {
    settings: "Settings",
    sound: "Sound",
    volume: "Volume",
    ambient: "Music",
    haptics: "Vibration",
    motion: "Motion",
    motionOptions: { system: "System", reduced: "Reduced", full: "Full" } as Record<MotionPreference, string>,
    reset: "Erase game history",
    confirm: (n: number) => (n === 1 ? "Erase 1 finished game?" : `Erase ${n} finished games?`),
    keep: "Keep",
    erase: "Erase",
  },
  id: {
    settings: "Pengaturan",
    sound: "Suara",
    volume: "Volume",
    ambient: "Musik",
    haptics: "Getar",
    motion: "Animasi",
    motionOptions: { system: "Sistem", reduced: "Sedikit", full: "Penuh" },
    reset: "Hapus riwayat game",
    confirm: (n: number) => `Hapus ${n} game yang sudah selesai?`,
    keep: "Jangan",
    erase: "Hapus",
  },
});

/**
 * The settings button of a floating bar. The tray hangs from that bar, so the
 * bar itself has to be `relative`.
 */
export function SettingsTray({ language = false }: { language?: boolean }) {
  const t = useCopy(COPY);
  const id = useId();
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const tray = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    tray.current?.focus({ preventScroll: true });
    const outside = (e: PointerEvent) => {
      const at = e.target as Node;
      if (!tray.current?.contains(at) && !button.current?.contains(at)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      <button
        ref={button}
        type="button"
        onClick={() => {
          playSound("tap");
          setOpen(!open);
        }}
        aria-expanded={open}
        aria-controls={id}
        aria-label={t.settings}
        className="plate plate--ghost plate--icon !h-10 !min-h-10 !w-10"
      >
        <SlidersHorizontal className="h-4 w-4" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            ref={tray}
            id={id}
            role="dialog"
            aria-label={t.settings}
            tabIndex={-1}
            className="panel tray scroll-thin"
            initial={{ clipPath: "inset(0 0 100% 0)", y: -10 }}
            animate={{ clipPath: "inset(0 0 0% 0)", y: 0 }}
            exit={{ clipPath: "inset(0 0 100% 0)", y: -10 }}
            transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
          >
            <TrayRows language={language} />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function TrayRows({ language }: { language: boolean }) {
  const t = useCopy(COPY);
  const c = useCopy(COMMON);
  const settings = useSettings();
  const games = useHistory().length;
  const [confirm, setConfirm] = useState(false);

  return (
    <div className="space-y-3">
      {language && (
        <div className="flex items-center justify-between gap-4">
          <span className="font-bold text-ivory">{c.language}</span>
          <LangToggle />
        </div>
      )}
      <Toggle
        checked={settings.sound}
        onChange={(v) => {
          updateSettings({ sound: v, volume: v && settings.volume === 0 ? 0.6 : settings.volume });
          sound.sync();
          if (v) {
            sound.unlock();
            playSound("select");
          }
        }}
        label={t.sound}
      />
      {settings.sound && (
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={settings.volume}
          onChange={(e) => updateSettings({ volume: Number(e.target.value) })}
          onPointerUp={() => playSound("select")}
          onKeyUp={() => playSound("select")}
          className="range w-full"
          aria-label={t.volume}
          style={{ "--fill": `${settings.volume * 100}%` } as React.CSSProperties}
        />
      )}
      <Toggle checked={settings.ambient} onChange={(v) => updateSettings({ ambient: v })} label={t.ambient} />
      {"vibrate" in navigator && window.matchMedia("(pointer: coarse)").matches && <Toggle checked={settings.haptics} onChange={(v) => updateSettings({ haptics: v })} label={t.haptics} />}
      <Field label={t.motion}>
        <Segmented<MotionPreference>
          label={t.motion}
          value={settings.motion}
          onChange={(v) => updateSettings({ motion: v })}
          options={(["system", "reduced", "full"] as const).map((value) => ({ value, label: t.motionOptions[value] }))}
        />
      </Field>
      {games > 0 &&
        (confirm ? (
          <div className="flex items-center gap-2 pt-1" role="alert">
            <p className="min-w-0 flex-1 text-sm font-bold leading-snug text-ivory">{t.confirm(games)}</p>
            <PlateButton variant="ghost" size="sm" onClick={() => setConfirm(false)}>
              {t.keep}
            </PlateButton>
            <PlateButton
              variant="danger"
              size="sm"
              onClick={() => {
                clearHistory();
                setConfirm(false);
              }}
            >
              {t.erase}
            </PlateButton>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              playSound("tap");
              setConfirm(true);
            }}
            className="min-h-11 text-sm font-bold text-haze underline-offset-4 hover:text-washi hover:underline"
          >
            {t.reset}
          </button>
        ))}
    </div>
  );
}
