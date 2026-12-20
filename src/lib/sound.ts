"use client";

/**
 * NAKULA sound engine.
 *
 * Every sound is synthesized with the Web Audio API, so there are no audio
 * files to download. Plucked notes use the Karplus Strong string algorithm and
 * follow the Japanese "in" scale for a koto like color. Nothing plays until the
 * player interacts, and the master volume follows the saved settings.
 */

import { getSettings } from "./settings";

export type SoundName =
  | "tap"
  | "select"
  | "flip"
  | "correct"
  | "wrong"
  | "neutral"
  | "assassin"
  | "turn"
  | "tick"
  | "victory"
  | "defeat"
  | "whoosh"
  | "reveal"
  | "lantern"
  | "score"
  | "fireworks"
  | "swap"
  | "stamp";

// Miyako bushi ("in" scale) intervals: D Eb G A Bb
const SCALE = [0, 1, 5, 7, 8];
const BASE = 293.66; // D4

function scaleFreq(step: number): number {
  const octave = Math.floor(step / SCALE.length);
  const idx = ((step % SCALE.length) + SCALE.length) % SCALE.length;
  return BASE * Math.pow(2, (SCALE[idx] + 12 * octave) / 12);
}

type WebkitWindow = Window & { webkitAudioContext?: typeof AudioContext };

class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private wet: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private pluckCache = new Map<number, AudioBuffer>();
  private ambient: { stop: () => void } | null = null;
  private visibilityBound = false;

  private level(): number {
    const s = getSettings();
    return s.sound ? Math.max(0, Math.min(1, s.volume)) * 0.85 : 0;
  }

  private ensure(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const Ctor = window.AudioContext || (window as WebkitWindow).webkitAudioContext;
      if (!Ctor) return null;
      const ctx = new Ctor();
      const master = ctx.createGain();
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -16;
      compressor.ratio.value = 4;
      master.connect(compressor).connect(ctx.destination);

      // A soft echo gives every sound a sense of space, like a temple hall.
      const delay = ctx.createDelay(1);
      delay.delayTime.value = 0.29;
      const feedback = ctx.createGain();
      feedback.gain.value = 0.3;
      const tone = ctx.createBiquadFilter();
      tone.type = "lowpass";
      tone.frequency.value = 2200;
      const wet = ctx.createGain();
      wet.gain.value = 0.32;
      wet.connect(delay);
      delay.connect(tone);
      tone.connect(feedback);
      feedback.connect(delay);
      tone.connect(master);

      this.ctx = ctx;
      this.master = master;
      this.wet = wet;
      this.bindVisibility();
    }
    if (this.ctx.state === "suspended") void this.ctx.resume().catch(() => {});
    if (this.master) this.master.gain.value = this.level();
    return this.ctx;
  }

  private bindVisibility() {
    if (this.visibilityBound || typeof document === "undefined") return;
    this.visibilityBound = true;
    document.addEventListener("visibilitychange", () => {
      if (!this.ctx) return;
      if (document.hidden) void this.ctx.suspend().catch(() => {});
      else if (this.ambient) void this.ctx.resume().catch(() => {});
    });
  }

  /** Apply the latest settings: volume and ambient music. */
  sync(): void {
    const s = getSettings();
    if (this.master) this.master.gain.value = this.level();
    if (s.sound && s.ambient) {
      if (this.ctx) this.startAmbient();
    } else {
      this.stopAmbient();
    }
  }

  /** Called on a user gesture so ambient music may begin legally. */
  unlock(): void {
    const s = getSettings();
    if (!s.sound) return;
    this.ensure();
    if (s.ambient) this.startAmbient();
  }

  private noise(ctx: AudioContext): AudioBuffer {
    if (!this.noiseBuffer) {
      const length = ctx.sampleRate;
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
      this.noiseBuffer = buffer;
    }
    return this.noiseBuffer;
  }

  private pluckBuffer(ctx: AudioContext, freq: number): AudioBuffer {
    const key = Math.round(freq * 10);
    const cached = this.pluckCache.get(key);
    if (cached) return cached;
    const sr = ctx.sampleRate;
    const length = Math.floor(sr * 1.8);
    const buffer = ctx.createBuffer(1, length, sr);
    const data = buffer.getChannelData(0);
    const period = Math.max(2, Math.round(sr / freq));
    const ring = new Float32Array(period);
    for (let i = 0; i < period; i++) ring[i] = Math.random() * 2 - 1;
    let idx = 0;
    for (let i = 0; i < length; i++) {
      const next = (idx + 1) % period;
      const v = ring[idx];
      data[i] = v;
      ring[idx] = 0.4985 * (v + ring[next]);
      idx = next;
    }
    this.pluckCache.set(key, buffer);
    return buffer;
  }

  private out(ctx: AudioContext, gain: number, wetAmount = 1, pan = 0): GainNode {
    const g = ctx.createGain();
    g.gain.value = gain;
    let node: AudioNode = g;
    if (pan !== 0 && "createStereoPanner" in ctx) {
      const p = ctx.createStereoPanner();
      p.pan.value = pan;
      g.connect(p);
      node = p;
    }
    node.connect(this.master!);
    if (wetAmount > 0 && this.wet) {
      const send = ctx.createGain();
      send.gain.value = wetAmount;
      node.connect(send).connect(this.wet);
    }
    return g;
  }

  private pluck(ctx: AudioContext, freq: number, when: number, gain = 0.4, pan = 0, length = 1.6) {
    const src = ctx.createBufferSource();
    src.buffer = this.pluckBuffer(ctx, freq);
    const env = ctx.createGain();
    env.gain.setValueAtTime(gain, when);
    env.gain.exponentialRampToValueAtTime(0.0008, when + length);
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = Math.min(9000, freq * 7);
    src.connect(filter).connect(env).connect(this.out(ctx, 1, 0.9, pan));
    src.start(when);
    src.stop(when + length + 0.05);
  }

  private bell(ctx: AudioContext, freq: number, when: number, gain = 0.18, decay = 2.2) {
    const partials: [number, number][] = [
      [1, 1],
      [2.76, 0.45],
      [5.4, 0.22],
      [8.93, 0.1],
    ];
    const bus = this.out(ctx, 1, 1.1);
    for (const [ratio, amp] of partials) {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = freq * ratio;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0, when);
      env.gain.linearRampToValueAtTime(gain * amp, when + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0005, when + decay / ratio ** 0.35);
      osc.connect(env).connect(bus);
      osc.start(when);
      osc.stop(when + decay + 0.1);
    }
  }

  private gong(ctx: AudioContext, when: number, base = 98, gain = 0.22, decay = 3.6) {
    const ratios = [1, 1.48, 2.02, 2.44, 3.01, 4.17];
    const bus = this.out(ctx, 1, 0.8);
    ratios.forEach((ratio, i) => {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(base * ratio * 1.012, when);
      osc.frequency.exponentialRampToValueAtTime(base * ratio, when + 0.6);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0, when);
      env.gain.linearRampToValueAtTime(gain / (i + 1.2), when + 0.02);
      env.gain.exponentialRampToValueAtTime(0.0005, when + decay / (1 + i * 0.25));
      osc.connect(env).connect(bus);
      osc.start(when);
      osc.stop(when + decay + 0.1);
    });
  }

  private noiseSweep(ctx: AudioContext, when: number, from: number, to: number, duration: number, gain: number) {
    const src = ctx.createBufferSource();
    src.buffer = this.noise(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = 1.4;
    filter.frequency.setValueAtTime(from, when);
    filter.frequency.exponentialRampToValueAtTime(to, when + duration);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, when);
    env.gain.linearRampToValueAtTime(gain, when + duration * 0.35);
    env.gain.exponentialRampToValueAtTime(0.0005, when + duration);
    src.connect(filter).connect(env).connect(this.out(ctx, 1, 0.5));
    src.start(when);
    src.stop(when + duration + 0.05);
  }

  private drum(ctx: AudioContext, when: number, gain = 0.8) {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(150, when);
    osc.frequency.exponentialRampToValueAtTime(42, when + 0.45);
    const env = ctx.createGain();
    env.gain.setValueAtTime(gain, when);
    env.gain.exponentialRampToValueAtTime(0.0008, when + 1.3);
    osc.connect(env).connect(this.out(ctx, 1, 0.3));
    osc.start(when);
    osc.stop(when + 1.4);

    const src = ctx.createBufferSource();
    src.buffer = this.noise(ctx);
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 700;
    const nEnv = ctx.createGain();
    nEnv.gain.setValueAtTime(gain * 0.5, when);
    nEnv.gain.exponentialRampToValueAtTime(0.0008, when + 0.25);
    src.connect(lp).connect(nEnv).connect(this.out(ctx, 1, 0.2));
    src.start(when);
    src.stop(when + 0.3);
  }

  private wood(ctx: AudioContext, when: number, freq = 1250, gain = 0.25) {
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, when);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.7, when + 0.06);
    const env = ctx.createGain();
    env.gain.setValueAtTime(gain, when);
    env.gain.exponentialRampToValueAtTime(0.0005, when + 0.09);
    osc.connect(env).connect(this.out(ctx, 1, 0.15));
    osc.start(when);
    osc.stop(when + 0.12);
  }

  play(name: SoundName): void {
    if (this.level() === 0) return;
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    const t = ctx.currentTime + 0.01;
    const jitter = () => (Math.random() - 0.5) * 0.4;

    switch (name) {
      case "tap":
        this.wood(ctx, t, 1500, 0.16);
        break;
      case "select":
        this.pluck(ctx, scaleFreq(7), t, 0.32, jitter());
        break;
      case "flip":
        this.noiseSweep(ctx, t, 900, 3600, 0.22, 0.12);
        this.pluck(ctx, scaleFreq(5), t + 0.05, 0.2);
        break;
      case "correct":
        [5, 7, 10].forEach((s, i) => this.pluck(ctx, scaleFreq(s), t + i * 0.075, 0.34, (i - 1) * 0.3));
        this.bell(ctx, scaleFreq(10), t + 0.2, 0.08);
        break;
      case "wrong":
        this.pluck(ctx, scaleFreq(-5), t, 0.42, -0.1);
        this.pluck(ctx, scaleFreq(-4), t + 0.02, 0.32, 0.1);
        this.wood(ctx, t, 320, 0.25);
        break;
      case "neutral":
        this.pluck(ctx, scaleFreq(2), t, 0.3, 0, 0.9);
        this.wood(ctx, t + 0.02, 700, 0.12);
        break;
      case "assassin":
        this.drum(ctx, t, 0.9);
        this.drum(ctx, t + 0.42, 0.6);
        this.gong(ctx, t + 0.05, 61, 0.28, 4.2);
        this.noiseSweep(ctx, t, 2400, 200, 1.4, 0.12);
        break;
      case "turn":
        this.bell(ctx, scaleFreq(5), t, 0.14);
        this.bell(ctx, scaleFreq(8), t + 0.16, 0.1);
        break;
      case "tick":
        this.wood(ctx, t, 1900, 0.14);
        break;
      case "victory":
        [0, 2, 3, 5, 7, 8, 10].forEach((s, i) =>
          this.pluck(ctx, scaleFreq(s), t + i * 0.085, 0.3, Math.sin(i) * 0.5),
        );
        this.gong(ctx, t + 0.62, 130.8, 0.2, 3.2);
        this.bell(ctx, scaleFreq(12), t + 0.7, 0.1, 3);
        break;
      case "defeat":
        [7, 5, 3, 1, 0].forEach((s, i) => this.pluck(ctx, scaleFreq(s - 5), t + i * 0.16, 0.3));
        this.gong(ctx, t + 0.8, 73.4, 0.24, 3.8);
        break;
      case "whoosh":
        this.noiseSweep(ctx, t, 260, 2600, 0.5, 0.16);
        break;
      case "reveal":
        this.noiseSweep(ctx, t, 600, 4200, 0.35, 0.08);
        this.bell(ctx, scaleFreq(7), t + 0.05, 0.12);
        this.pluck(ctx, scaleFreq(12), t + 0.12, 0.16, 0.3);
        break;
      case "lantern":
        this.noiseSweep(ctx, t, 300, 1400, 0.9, 0.07);
        this.bell(ctx, scaleFreq(5 + Math.floor(Math.random() * 5)), t + 0.1, 0.1, 2.6);
        break;
      case "score":
        [5, 8].forEach((s, i) => this.pluck(ctx, scaleFreq(s), t + i * 0.06, 0.26));
        break;
      case "fireworks":
        // A whistle going up, then pops with sparks falling after them.
        this.noiseSweep(ctx, t, 500, 3800, 0.42, 0.05);
        [0, 0.16, 0.3, 0.5].forEach((d, i) => {
          this.drum(ctx, t + 0.42 + d, 0.32);
          this.noiseSweep(ctx, t + 0.42 + d, 4200, 700, 0.45, 0.07);
          this.bell(ctx, scaleFreq(10 + i), t + 0.5 + d, 0.05, 1.4);
        });
        break;
      case "swap":
        this.noiseSweep(ctx, t, 2600, 380, 0.32, 0.12);
        this.noiseSweep(ctx, t + 0.16, 380, 2600, 0.32, 0.12);
        this.pluck(ctx, scaleFreq(8), t + 0.3, 0.22, 0.4);
        break;
      case "stamp":
        this.drum(ctx, t, 0.45);
        this.wood(ctx, t, 520, 0.22);
        break;
    }
  }

  private startAmbient() {
    const ctx = this.ctx;
    if (!ctx || !this.master || this.ambient) return;
    const now = ctx.currentTime;
    const out = ctx.createGain();
    out.gain.setValueAtTime(0, now);
    out.gain.linearRampToValueAtTime(0.55, now + 4);
    out.connect(this.master);

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = "lowpass";
    lowpass.frequency.value = 480;
    lowpass.connect(out);

    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.045;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 160;
    lfo.connect(lfoGain).connect(lowpass.frequency);
    lfo.start();

    const voices = [73.42, 110, 146.83, 220.0].map((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = i % 2 ? "triangle" : "sine";
      osc.frequency.value = freq;
      osc.detune.value = (i - 1.5) * 4;
      const g = ctx.createGain();
      g.gain.value = 0.05 / (1 + i * 0.6);
      osc.connect(g).connect(lowpass);
      osc.start();
      return osc;
    });

    let timer: ReturnType<typeof setTimeout> | null = null;
    const schedule = () => {
      timer = setTimeout(() => {
        if (!this.ctx || !this.ambient) return;
        const step = 4 + Math.floor(Math.random() * 9);
        const when = this.ctx.currentTime + 0.02;
        const src = this.ctx.createBufferSource();
        src.buffer = this.pluckBuffer(this.ctx, scaleFreq(step));
        const env = this.ctx.createGain();
        env.gain.setValueAtTime(0.09, when);
        env.gain.exponentialRampToValueAtTime(0.0005, when + 1.7);
        src.connect(env);
        env.connect(out);
        if (this.wet) env.connect(this.wet);
        src.start(when);
        src.stop(when + 1.8);
        schedule();
      }, 2400 + Math.random() * 3800);
    };
    schedule();

    this.ambient = {
      stop: () => {
        if (timer) clearTimeout(timer);
        const end = ctx.currentTime;
        out.gain.cancelScheduledValues(end);
        out.gain.setValueAtTime(out.gain.value, end);
        out.gain.linearRampToValueAtTime(0, end + 1.2);
        setTimeout(() => {
          voices.forEach((v) => v.stop());
          lfo.stop();
          out.disconnect();
        }, 1400);
      },
    };
  }

  private stopAmbient() {
    if (!this.ambient) return;
    const a = this.ambient;
    this.ambient = null;
    a.stop();
  }
}

export const sound = new SoundEngine();

export function playSound(name: SoundName): void {
  sound.play(name);
}
