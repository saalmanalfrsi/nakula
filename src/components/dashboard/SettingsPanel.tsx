"use client";

import { Trash2, Volume1, Volume2, VolumeX } from "lucide-react";
import { useState } from "react";
import { Field, Segmented, Toggle } from "@/components/ui/controls";
import { GlassButton } from "@/components/ui/GlassButton";
import { LangToggle } from "@/components/ui/LangToggle";
import { Modal } from "@/components/ui/Modal";
import { defineCopy, useCopy } from "@/lib/i18n";
import { updateSettings, useSettings, type MotionPreference } from "@/lib/settings";
import { playSound } from "@/lib/sound";
import { clearHistory, useHistory } from "@/lib/stats";
import { COMMON } from "@/lib/strings";

const COPY = defineCopy({
  en: {
    sound: "Sound effects",
    volume: "Volume",
    ambient: "Ambient music",
    haptics: "Vibration",
    motion: "Motion",
    motionOptions: { system: "System", reduced: "Reduced", full: "Full" } as Record<MotionPreference, string>,
    history: "Game history",
    saved: (n: number) => `${n} games saved`,
    nothing: "Nothing saved yet",
    reset: "Reset",
    confirmTitle: "Reset all history?",
    careful: "Careful",
    confirmBody: "Finished games and the leaderboard are removed from this device. Settings stay.",
    keep: "Keep history",
    resetAll: "Reset history",
  },
  id: {
    sound: "Efek suara",
    volume: "Volume",
    ambient: "Musik latar",
    haptics: "Getar",
    motion: "Animasi",
    motionOptions: { system: "Sistem", reduced: "Sedikit", full: "Penuh" },
    history: "Riwayat game",
    saved: (n: number) => `${n} game tersimpan`,
    nothing: "Belum ada yang tersimpan",
    reset: "Hapus",
    confirmTitle: "Hapus semua riwayat?",
    careful: "Perhatian",
    confirmBody: "Game yang selesai dan papan peringkat dihapus dari perangkat ini. Pengaturan tetap.",
    keep: "Simpan riwayat",
    resetAll: "Hapus riwayat",
  },
});

export function SettingsPanel() {
  const t = useCopy(COPY);
  const c = useCopy(COMMON);
  const settings = useSettings();
  const history = useHistory();
  const [confirm, setConfirm] = useState(false);
  const VolIcon = !settings.sound || settings.volume === 0 ? VolumeX : settings.volume < 0.5 ? Volume1 : Volume2;

  return (
    <div className="space-y-6">
      <Field label={c.language}>
        <LangToggle />
      </Field>

      <Toggle checked={settings.sound} onChange={(v) => updateSettings({ sound: v })} label={t.sound} />

      <div className={settings.sound ? "" : "pointer-events-none opacity-40"}>
        <Field label={t.volume} hint={`${Math.round(settings.volume * 100)}%`}>
          <div className="flex items-center gap-3">
            <VolIcon className="h-5 w-5 shrink-0 text-lavender" aria-hidden />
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
          </div>
        </Field>
      </div>

      <Toggle checked={settings.ambient} onChange={(v) => updateSettings({ ambient: v })} label={t.ambient} />
      <Toggle checked={settings.haptics} onChange={(v) => updateSettings({ haptics: v })} label={t.haptics} />

      <Field label={t.motion}>
        <Segmented<MotionPreference>
          label={t.motion}
          value={settings.motion}
          onChange={(v) => updateSettings({ motion: v })}
          options={(["system", "reduced", "full"] as const).map((value) => ({ value, label: t.motionOptions[value] }))}
        />
      </Field>

      <div className="hairline" />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[0.95rem] font-semibold text-ivory">{t.history}</p>
          <p className="text-sm text-haze">{history.length ? t.saved(history.length) : t.nothing}</p>
        </div>
        <GlassButton variant="danger" size="sm" icon={<Trash2 className="h-4 w-4" />} disabled={!history.length} onClick={() => setConfirm(true)}>
          {t.reset}
        </GlassButton>
      </div>

      <Modal open={confirm} onClose={() => setConfirm(false)} title={t.confirmTitle} eyebrow={t.careful}>
        <p className="text-haze">{t.confirmBody}</p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <GlassButton variant="secondary" className="flex-1" onClick={() => setConfirm(false)}>
            {t.keep}
          </GlassButton>
          <GlassButton
            variant="danger"
            className="flex-1"
            icon={<Trash2 className="h-4 w-4" />}
            onClick={() => {
              clearHistory();
              setConfirm(false);
            }}
          >
            {t.resetAll}
          </GlassButton>
        </div>
      </Modal>
    </div>
  );
}
