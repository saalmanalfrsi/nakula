"use client";

import { Trash2, Volume1, Volume2, VolumeX } from "lucide-react";
import { useState } from "react";
import { Field, Segmented, Toggle } from "@/components/ui/controls";
import { GlassButton } from "@/components/ui/GlassButton";
import { Modal } from "@/components/ui/Modal";
import { updateSettings, useSettings, type MotionPreference } from "@/lib/settings";
import { playSound } from "@/lib/sound";
import { clearHistory, useHistory } from "@/lib/stats";

export function SettingsPanel() {
  const settings = useSettings();
  const history = useHistory();
  const [confirm, setConfirm] = useState(false);
  const VolIcon = !settings.sound || settings.volume === 0 ? VolumeX : settings.volume < 0.5 ? Volume1 : Volume2;

  return (
    <div className="space-y-6">
      <Toggle checked={settings.sound} onChange={(v) => updateSettings({ sound: v })} label="Sound effects" description="Soft koto plucks, bells and drums for every action." />

      <div className={settings.sound ? "" : "pointer-events-none opacity-40"}>
        <Field label="Volume" hint={`${Math.round(settings.volume * 100)}%`}>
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
              aria-label="Volume"
              style={{ "--fill": `${settings.volume * 100}%` } as React.CSSProperties}
            />
          </div>
        </Field>
      </div>

      <Toggle
        checked={settings.ambient}
        onChange={(v) => updateSettings({ ambient: v })}
        label="Ambient music"
        description="A quiet generative melody while you play. Off by default."
      />
      <Toggle checked={settings.haptics} onChange={(v) => updateSettings({ haptics: v })} label="Vibration" description="Gentle taps on phones that support it." />

      <Field label="Motion">
        <Segmented<MotionPreference>
          label="Motion"
          value={settings.motion}
          onChange={(v) => updateSettings({ motion: v })}
          options={[
            { value: "system", label: "System", hint: "Follow device" },
            { value: "reduced", label: "Reduced", hint: "Calm" },
            { value: "full", label: "Full", hint: "Every effect" },
          ]}
        />
      </Field>

      <div className="hairline" />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[0.95rem] font-semibold text-ivory">Game history</p>
          <p className="text-sm text-haze">{history.length ? `${history.length} games saved on this device.` : "Nothing saved yet."}</p>
        </div>
        <GlassButton variant="danger" size="sm" icon={<Trash2 className="h-4 w-4" />} disabled={!history.length} onClick={() => setConfirm(true)}>
          Reset
        </GlassButton>
      </div>

      <Modal open={confirm} onClose={() => setConfirm(false)} title="Reset all history?" eyebrow="Careful">
        <p className="text-haze">This removes every finished game and the leaderboard from this device. Your settings stay as they are.</p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <GlassButton variant="secondary" className="flex-1" onClick={() => setConfirm(false)}>
            Keep history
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
            Reset history
          </GlassButton>
        </div>
      </Modal>
    </div>
  );
}
