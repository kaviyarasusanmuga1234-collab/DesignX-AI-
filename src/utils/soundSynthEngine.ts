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

  private createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
    const len = Math.max(512, Math.floor(ctx.sampleRate * Math.max(0.05, durationSec)));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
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

  private track(node: { stop: (when?: number) => void }): void {
    this.activeNodes.push(node);
  }

  public playPreset(preset: SoundPreset, opts: PlaySoundOptions = {}): void {
    this.stop();
    this.currentId = preset.id;

    const volume = Math.max(0, Math.min(1, opts.volume ?? 0.8));
    const rate = Math.max(0.45, Math.min(2.2, opts.playbackRate ?? 1));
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
    const dur = Math.max(0.06, (opts.duration ?? preset.duration) / rate);
    const peak = Math.max(0.03, Math.min(0.9, (s.gain ?? 0.28) * volume));
    const fx = s.fxType || 'tone';

    const master = ctx.createGain();
    master.gain.setValueAtTime(1, now);
    master.connect(ctx.destination);

    const scheduleNoiseBurst = (
      start: number,
      len: number,
      fStart: number,
      fEnd: number,
      filterType: BiquadFilterType,
      q: number,
      gainAmt: number,
      att = 0.004
    ) => {
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, len + 0.04);
      const flt = ctx.createBiquadFilter();
      flt.type = filterType;
      flt.Q.setValueAtTime(q, start);
      flt.frequency.setValueAtTime(Math.max(60, fStart * rate), start);
      if (fEnd !== fStart) {
        flt.frequency.exponentialRampToValueAtTime(Math.max(60, fEnd * rate), start + len);
      }
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(gainAmt, start + Math.min(len * 0.45, att));
      g.gain.exponentialRampToValueAtTime(0.0001, start + len);
      src.connect(flt);
      flt.connect(g);
      g.connect(master);
      src.start(start);
      src.stop(start + len + 0.02);
      this.track(src);
    };

    const scheduleTone = (
      start: number,
      len: number,
      wave: OscillatorType,
      f0: number,
      f1: number,
      gainAmt: number,
      att = 0.005,
      filterFreq?: number,
      filterType: BiquadFilterType = 'lowpass',
      q = 1.5
    ) => {
      const osc = ctx.createOscillator();
      osc.type = wave;
      osc.frequency.setValueAtTime(Math.max(25, Math.min(14000, f0 * rate)), start);
      if (f1 !== f0) {
        osc.frequency.exponentialRampToValueAtTime(
          Math.max(25, Math.min(14000, f1 * rate)),
          start + len
        );
      }
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(gainAmt, start + Math.min(len * 0.45, Math.max(0.002, att)));
      g.gain.exponentialRampToValueAtTime(0.0001, start + len);
      if (filterFreq) {
        const flt = ctx.createBiquadFilter();
        flt.type = filterType;
        flt.frequency.setValueAtTime(Math.max(60, filterFreq * rate), start);
        flt.Q.setValueAtTime(q, start);
        osc.connect(flt);
        flt.connect(g);
      } else {
        osc.connect(g);
      }
      g.connect(master);
      osc.start(start);
      osc.stop(start + len + 0.02);
      this.track(osc);
    };

    const scheduleFmVoice = (
      start: number,
      len: number,
      carrierFreq: number,
      modRatio: number,
      modIndex: number,
      gainAmt: number
    ) => {
      const carrier = ctx.createOscillator();
      const mod = ctx.createOscillator();
      const modGain = ctx.createGain();
      const g = ctx.createGain();

      const cf = Math.max(40, carrierFreq * rate);
      carrier.type = 'sine';
      carrier.frequency.setValueAtTime(cf, start);
      mod.type = 'sine';
      mod.frequency.setValueAtTime(cf * modRatio, start);

      modGain.gain.setValueAtTime(cf * modIndex, start);
      modGain.gain.exponentialRampToValueAtTime(0.01, start + len * 0.72);

      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(gainAmt, start + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, start + len);

      mod.connect(modGain);
      modGain.connect(carrier.frequency);
      carrier.connect(g);
      g.connect(master);

      carrier.start(start);
      mod.start(start);
      carrier.stop(start + len + 0.03);
      mod.stop(start + len + 0.03);
      this.track(carrier);
      this.track(mod);
    };

    // === Distinct Multi-Stage Synthesis Archetypes ===
    switch (fx) {
      case 'shutter': {
        // Real dual-transient DSLR camera shutter (mirror slap + curtain close)
        scheduleNoiseBurst(now, 0.038, 2800, 1200, 'bandpass', 2.4, peak * 1.15, 0.002);
        scheduleTone(now, 0.025, 'triangle', 950, 220, peak * 0.55, 0.001);
        scheduleNoiseBurst(now + 0.068, 0.052, 1900, 750, 'bandpass', 1.8, peak * 0.95, 0.002);
        scheduleTone(now + 0.068, 0.035, 'sine', 620, 150, peak * 0.45, 0.002);
        break;
      }
      case 'whoosh': {
        // Sweeping cinematic bandpass wind whoosh with subtle sub air
        scheduleNoiseBurst(now, dur, Math.max(180, s.freqStart), Math.max(900, s.freqEnd), 'bandpass', s.qFactor ?? 3.6, peak * 1.1, dur * 0.36);
        scheduleNoiseBurst(now + dur * 0.06, dur * 0.85, s.freqEnd * 0.7, 260, 'highpass', 1.2, peak * 0.42, dur * 0.25);
        scheduleTone(now, dur * 0.7, 'sine', 160, 58, peak * 0.22, dur * 0.25);
        break;
      }
      case 'swipe': {
        // Fast crisp UI / Story whip swipe
        scheduleNoiseBurst(now, dur, 480, 4200, 'bandpass', 4.4, peak * 1.1, dur * 0.18);
        scheduleTone(now, dur * 0.65, 'sine', 380, 1480, peak * 0.25, 0.01);
        break;
      }
      case 'snap': {
        // Finger snap: woody transient + resonant high click
        scheduleNoiseBurst(now, 0.055, 2200, 1400, 'bandpass', 4.2, peak * 1.2, 0.0015);
        scheduleTone(now, 0.035, 'triangle', 1420, 620, peak * 0.65, 0.001);
        break;
      }
      case 'pop': {
        // Authentic glossy bubble pop (pitch sweep up + snappy envelope)
        const baseF = Math.max(180, s.freqStart * 0.75);
        scheduleTone(now, dur, 'sine', baseF, baseF * 3.1, peak * 1.05, 0.003);
        scheduleNoiseBurst(now, 0.022, 2600, 4800, 'highpass', 2.0, peak * 0.28, 0.001);
        break;
      }
      case 'water-drop': {
        // Liquid resonant droplet plink
        scheduleTone(now, dur, 'sine', 340, 1280, peak * 0.95, 0.004, 1500, 'bandpass', 6.0);
        scheduleTone(now + 0.02, dur * 0.7, 'sine', 820, 1960, peak * 0.35, 0.005);
        break;
      }
      case 'fm-bell': {
        // Glassy metallic FM bell chime
        const notes = s.chord && s.chord.length ? s.chord : [s.freqStart];
        notes.forEach((n, idx) => {
          scheduleFmVoice(now + idx * 0.035, dur, n, s.fmRatio ?? 2.756, s.fmIndex ?? 3.2, peak * (0.72 / Math.sqrt(notes.length)));
        });
        break;
      }
      case 'cash': {
        // Classic bright cash register ka-ching (dual metallic bell + drawer slide)
        scheduleNoiseBurst(now, 0.08, 2200, 5600, 'highpass', 2.0, peak * 0.45, 0.002);
        scheduleFmVoice(now + 0.02, dur * 0.85, 1975.5, 2.41, 4.2, peak * 0.65);
        scheduleFmVoice(now + 0.11, dur, 2637.0, 2.41, 3.8, peak * 0.72);
        break;
      }
      case 'sparkle': {
        // Shimmering fairy/trending twinkle arpeggio
        const sparkNotes = [1046, 1318, 1568, 2093, 2637, 3136];
        sparkNotes.forEach((n, i) => {
          scheduleFmVoice(now + i * Math.min(0.055, dur / 8), dur * 0.72, n * (s.freqStart / 1046), 3.0, 1.8, peak * 0.32);
        });
        break;
      }
      case 'sub-drop': {
        // Heavy cinematic 808 sub boom drop + punch transient
        scheduleTone(now, dur, 'sine', Math.max(150, s.freqStart), 32, peak * 1.25, 0.004);
        scheduleTone(now, 0.09, 'triangle', 320, 62, peak * 0.55, 0.002);
        scheduleNoiseBurst(now, 0.06, 900, 180, 'lowpass', 1.2, peak * 0.38, 0.002);
        break;
      }
      case 'heartbeat': {
        // Double lub-dub organic heartbeat
        scheduleTone(now, 0.14, 'sine', 96, 42, peak * 1.15, 0.012);
        scheduleTone(now + 0.22, 0.12, 'sine', 82, 38, peak * 0.88, 0.012);
        break;
      }
      case 'brass': {
        // Bold detuned viral/meme horn stab
        const freqs = s.chord && s.chord.length ? s.chord : [s.freqStart, s.freqStart * 1.25, s.freqStart * 1.5];
        freqs.forEach((f) => {
          scheduleTone(now, dur, 'sawtooth', f, f * 0.99, peak * 0.26, 0.016, 1450, 'lowpass', 2.8);
          scheduleTone(now, dur, 'sawtooth', f * 1.008, f * 1.002, peak * 0.22, 0.016, 1450, 'lowpass', 2.4);
        });
        break;
      }
      case 'boing': {
        // Cartoon spring boing with heavy LFO pitch bounce
        const osc = ctx.createOscillator();
        const lfo = ctx.createOscillator();
        const lfoG = ctx.createGain();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(Math.max(120, s.freqStart) * rate, now);
        osc.frequency.exponentialRampToValueAtTime(Math.max(380, s.freqEnd) * rate, now + dur * 0.45);
        osc.frequency.exponentialRampToValueAtTime(Math.max(220, s.freqStart * 1.35) * rate, now + dur);
        lfo.frequency.setValueAtTime(s.modRate ?? 17, now);
        lfoG.gain.setValueAtTime(s.modDepth ?? 110, now);
        lfoG.gain.exponentialRampToValueAtTime(8, now + dur);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(peak * 0.9, now + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        lfo.connect(lfoG);
        lfoG.connect(osc.frequency);
        osc.connect(g);
        g.connect(master);
        osc.start(now);
        lfo.start(now);
        osc.stop(now + dur + 0.02);
        lfo.stop(now + dur + 0.02);
        this.track(osc);
        this.track(lfo);
        break;
      }
      case 'glitch': {
        // Stepped digital stutter / cyber cut glitch
        const slices = 7;
        const step = dur / slices;
        for (let i = 0; i < slices; i++) {
          const st = now + i * step;
          const randF = 180 + Math.abs(Math.sin(i * 12.9898 + s.freqStart)) * 2200;
          if (i % 2 === 0) {
            scheduleTone(st, step * 0.85, i % 4 === 0 ? 'square' : 'sawtooth', randF, randF * 0.45, peak * 0.48, 0.001, 2400, 'bandpass', 3.5);
          } else {
            scheduleNoiseBurst(st, step * 0.72, randF * 1.5, randF * 0.6, 'bandpass', 5.0, peak * 0.65, 0.001);
          }
        }
        break;
      }
      case 'scratch': {
        // Turntable DJ vinyl record scratch / tape stop
        scheduleTone(now, dur, 'sawtooth', Math.max(480, s.freqStart), 48, peak * 0.7, 0.004, 1600, 'bandpass', 3.2);
        scheduleNoiseBurst(now, dur * 0.9, 2600, 320, 'bandpass', 4.5, peak * 0.55, 0.003);
        break;
      }
      case 'type-click': {
        // Rapid realistic mechanical keyboard clacks
        const taps = Math.max(2, Math.min(7, s.pulses ?? 4));
        const step = dur / taps;
        for (let i = 0; i < taps; i++) {
          const t = now + i * step;
          const jitter = (i % 2 === 0 ? 1.08 : 0.92);
          scheduleNoiseBurst(t, 0.024, 3400 * jitter, 1400, 'bandpass', 3.2, peak * 0.88, 0.001);
          scheduleTone(t, 0.02, 'triangle', 460 * jitter, 180, peak * 0.52, 0.001);
        }
        break;
      }
      case 'applause': {
        // Multi-burst crowd clap texture
        const claps = 10;
        const step = dur / claps;
        for (let i = 0; i < claps; i++) {
          const offset = i * step + (i % 3) * 0.008;
          scheduleNoiseBurst(now + offset, 0.09, 1200 + (i % 4) * 350, 900, 'bandpass', 1.4, peak * (0.45 + 0.35 * Math.sin((i / claps) * Math.PI)), 0.004);
        }
        break;
      }
      case 'laser': {
        // Sci-fi pew/laser zap with rapid resonant pitch drop
        scheduleTone(now, dur, 'sawtooth', Math.max(1200, s.freqStart), 95, peak * 0.72, 0.002, 2800, 'lowpass', 5.0);
        scheduleTone(now, dur * 0.8, 'sine', Math.max(1600, s.freqStart * 1.2), 140, peak * 0.45, 0.002);
        break;
      }
      case 'countdown': {
        // Clean studio countdown beeps (last beep higher pitch)
        const ticks = Math.max(2, Math.min(4, s.pulses ?? 3));
        const step = dur / ticks;
        for (let i = 0; i < ticks; i++) {
          const isFinal = i === ticks - 1;
          scheduleTone(now + i * step, step * 0.58, 'sine', isFinal ? 1320 : 880, isFinal ? 1320 : 880, peak * (isFinal ? 0.95 : 0.72), 0.004);
        }
        break;
      }
      case 'arp': {
        // Musical chord arpeggio sweep
        const arpNotes = s.chord && s.chord.length ? s.chord : [s.freqStart, s.freqStart * 1.25, s.freqStart * 1.5, s.freqStart * 2];
        const step = dur / arpNotes.length;
        arpNotes.forEach((n, i) => {
          scheduleTone(now + i * step, step * 1.35, s.wave === 'noise' ? 'triangle' : s.wave, n, n, peak * 0.52, 0.008, s.filterFreq, s.filterType || 'lowpass', 1.8);
        });
        break;
      }
      default: {
        // Enhanced default tone/chord/noise path with attack/filter/noiseMix
        const playSingleVoice = (startOffset: number, freqMul = 1, pulseDur = dur) => {
          const start = now + startOffset;
          const end = start + Math.max(0.05, pulseDur);
          const att = Math.max(0.003, Math.min(pulseDur * 0.4, fadeIn > 0 ? fadeIn : s.attack));
          const relEnd = Math.max(start + att + 0.01, end - Math.min(pulseDur * 0.35, fadeOut));

          if (s.wave === 'noise') {
            scheduleNoiseBurst(
              start,
              pulseDur,
              s.freqStart * freqMul,
              s.freqEnd * freqMul,
              s.filterType || 'bandpass',
              s.qFactor ?? 2.2,
              peak,
              att
            );
            return;
          }

          const gainNode = ctx.createGain();
          gainNode.gain.setValueAtTime(0.0001, start);
          gainNode.gain.linearRampToValueAtTime(peak, start + att);
          gainNode.gain.exponentialRampToValueAtTime(0.0001, Math.max(relEnd, end));

          let dest: AudioNode = gainNode;
          if (s.filterFreq) {
            const filter = ctx.createBiquadFilter();
            filter.type = s.filterType || 'lowpass';
            filter.frequency.setValueAtTime(Math.max(80, s.filterFreq * rate), start);
            filter.Q.setValueAtTime(s.qFactor ?? 2.0, start);
            filter.connect(gainNode);
            dest = filter;
          }
          gainNode.connect(master);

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
            this.track(lfo);
          }
          osc.connect(dest);
          osc.start(start);
          osc.stop(end + 0.02);
          this.track(osc);

          if (s.noiseMix && s.noiseMix > 0) {
            scheduleNoiseBurst(start, pulseDur * 0.45, 2200, 1100, 'highpass', 1.6, peak * s.noiseMix, 0.002);
          }
        };

        const pulses = Math.max(1, Math.min(6, s.pulses ?? 1));
        if (s.chord && s.chord.length > 0) {
          s.chord.forEach((f, idx) => {
            const ratio = s.freqStart > 0 ? f / s.freqStart : 1;
            playSingleVoice(idx * 0.022, ratio, dur);
          });
        } else if (pulses > 1) {
          const step = dur / pulses;
          for (let i = 0; i < pulses; i++) {
            playSingleVoice(i * step, 1 + i * 0.09, Math.max(0.05, step * 0.85));
          }
        } else {
          playSingleVoice(0, 1, dur);
        }
      }
    }

    if (opts.loop) {
      this.loopTimer = window.setTimeout(() => {
        if (this.currentId === preset.id && !this.paused) {
          this.playPreset(preset, opts);
        }
      }, Math.max(160, dur * 1000 + 80));
    } else {
      this.loopTimer = window.setTimeout(() => {
        if (this.currentId === preset.id) {
          this.currentId = null;
        }
      }, Math.max(180, dur * 1000 + 70));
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
