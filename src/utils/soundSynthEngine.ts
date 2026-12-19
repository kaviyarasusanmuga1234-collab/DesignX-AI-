import { ElementSoundBinding, SoundPreset } from '../types/design';
import { findSoundById } from '../data/soundLibrary1000';

export interface PlaySoundOptions {
  volume?: number; // 0..1
  playbackRate?: number; // 0.5..2
  fadeIn?: number; // seconds
  fadeOut?: number; // seconds
  loop?: boolean;
  duration?: number; // optional clip duration
}

class SoundSynthEngine {
  private ctx: AudioContext | null = null;
  private activeNodes: Array<{ stop: () => void }> = [];
  private activeAudioEl: HTMLAudioElement | null = null;
  private currentId: string | null = null;
  private loopTimer: number | null = null;
  private paused = false;

  private getCtx(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public stop(): void {
    this.paused = false;
    this.currentId = null;
    if (this.loopTimer !== null) {
      window.clearTimeout(this.loopTimer);
      this.loopTimer = null;
    }
    if (this.activeAudioEl) {
      try {
        this.activeAudioEl.pause();
        this.activeAudioEl.currentTime = 0;
      } catch {
        // ignore
      }
      this.activeAudioEl = null;
    }
    for (const node of this.activeNodes) {
      try {
        node.stop();
      } catch {
        // ignore
      }
    }
    this.activeNodes = [];
  }

  public pause(): void {
    this.paused = true;
    if (this.activeAudioEl) {
      try {
        this.activeAudioEl.pause();
      } catch {
        // ignore
      }
    } else if (this.ctx && this.ctx.state === 'running') {
      void this.ctx.suspend().catch(() => {});
    }
  }

  public resume(): void {
    if (!this.paused) return;
    this.paused = false;
    if (this.activeAudioEl) {
      void this.activeAudioEl.play().catch(() => {});
    } else if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
  }

  public getCurrentId(): string | null {
    return this.currentId;
  }

  public playPreset(preset: SoundPreset, opts: PlaySoundOptions = {}): void {
    this.stop();
    this.currentId = preset.id;

    const volume = Math.max(0, Math.min(1, opts.volume ?? 0.75));
    const rate = Math.max(0.4, Math.min(2.4, opts.playbackRate ?? 1));
    const fadeIn = Math.max(0, opts.fadeIn ?? 0);
    const fadeOut = Math.max(0.01, opts.fadeOut ?? 0.08);

    // Custom imported audio file playback
    if (preset.customAudioUrl) {
      try {
        const audio = new Audio(preset.customAudioUrl);
        audio.volume = volume;
        audio.playbackRate = rate;
        audio.loop = Boolean(opts.loop);
        this.activeAudioEl = audio;
        audio.onended = () => {
          if (this.activeAudioEl === audio) {
            this.currentId = null;
            this.activeAudioEl = null;
          }
        };
        void audio.play().catch(() => {});
      } catch {
        // ignore
      }
      return;
    }

    const ctx = this.getCtx();
    if (!ctx) return;

    const s = preset.synth;
    const now = ctx.currentTime;
    const maxDur = Math.max(0.06, (opts.duration ?? preset.duration) / rate);
    const gainPeak = Math.max(0.02, Math.min(0.85, (s.gain ?? 0.24) * volume));

    const playSingleVoice = (startOffset: number, freqMul = 1, pulseDur = maxDur) => {
      const start = now + startOffset;
      const end = start + Math.max(0.05, pulseDur);
      const gainNode = ctx.createGain();
      const att = Math.max(0.003, Math.min(pulseDur * 0.4, fadeIn > 0 ? fadeIn : s.attack));
      const relEnd = Math.max(start + att + 0.01, end - Math.min(pulseDur * 0.35, fadeOut));

      gainNode.gain.setValueAtTime(0.0001, start);
      gainNode.gain.linearRampToValueAtTime(gainPeak, start + att);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, Math.max(relEnd, end));

      let dest: AudioNode = gainNode;
      if (s.filterFreq) {
        const filter = ctx.createBiquadFilter();
        filter.type = s.filterType || 'lowpass';
        filter.frequency.setValueAtTime(Math.max(80, s.filterFreq * rate), start);
        filter.Q.setValueAtTime(1.6, start);
        filter.connect(gainNode);
        dest = filter;
      }
      gainNode.connect(ctx.destination);

      if (s.wave === 'noise') {
        const bufferSize = Math.max(512, Math.floor(ctx.sampleRate * (pulseDur + 0.05)));
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        noise.playbackRate.setValueAtTime(rate, start);
        noise.connect(dest);
        noise.start(start);
        noise.stop(end + 0.02);
        this.activeNodes.push(noise);
        return;
      }

      const osc = ctx.createOscillator();
      osc.type = s.wave;
      const f0 = Math.max(25, Math.min(14000, s.freqStart * freqMul * rate));
      const f1 = Math.max(25, Math.min(14000, s.freqEnd * freqMul * rate));
      osc.frequency.setValueAtTime(f0, start);
      if (f1 !== f0) {
        osc.frequency.exponentialRampToValueAtTime(f1, end);
      }
      if (s.modRate && s.modDepth) {
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.setValueAtTime(s.modRate, start);
        lfoGain.gain.setValueAtTime(s.modDepth, start);
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);
        lfo.start(start);
        lfo.stop(end + 0.02);
        this.activeNodes.push(lfo);
      }
      osc.connect(dest);
      osc.start(start);
      osc.stop(end + 0.02);
      this.activeNodes.push(osc);
    };

    const pulses = Math.max(1, Math.min(6, s.pulses ?? 1));
    if (s.chord && s.chord.length > 0) {
      s.chord.forEach((f, idx) => {
        const ratio = s.freqStart > 0 ? f / s.freqStart : 1;
        playSingleVoice(idx * 0.018, ratio, maxDur);
      });
    } else if (pulses > 1) {
      const step = maxDur / pulses;
      for (let i = 0; i < pulses; i++) {
        playSingleVoice(i * step, 1 + i * 0.06, Math.max(0.05, step * 0.85));
      }
    } else {
      playSingleVoice(0, 1, maxDur);
    }

    if (opts.loop) {
      this.loopTimer = window.setTimeout(() => {
        if (this.currentId === preset.id && !this.paused) {
          this.playPreset(preset, opts);
        }
      }, Math.max(140, maxDur * 1000 + 80));
    } else {
      this.loopTimer = window.setTimeout(() => {
        if (this.currentId === preset.id) {
          this.currentId = null;
        }
      }, Math.max(160, maxDur * 1000 + 60));
    }
  }

  public playBinding(binding: ElementSoundBinding): void {
    if (binding.customAudioUrl) {
      this.playPreset(
        {
          id: binding.soundId,
          name: binding.name,
          library: 'custom',
          category: 'Imported',
          duration: binding.duration ?? 2,
          synth: { wave: 'sine', freqStart: 440, freqEnd: 440, attack: 0.01, decay: 0.2 },
          customAudioUrl: binding.customAudioUrl,
          tags: [],
        },
        binding
      );
      return;
    }
    const preset = findSoundById(binding.soundId);
    if (preset) {
      this.playPreset(preset, binding);
    }
  }
}

export const soundSynthEngine = new SoundSynthEngine();
