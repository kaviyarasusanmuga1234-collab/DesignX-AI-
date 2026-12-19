import { MusicTrackPreset } from '../types/design';

export interface MusicPlaybackOptions {
  volume?: number; // 0..1
  speed?: number; // 0.5..2
  pitchShiftSemitones?: number; // -12..+12
  fadeIn?: number; // seconds
  fadeOut?: number; // seconds
  trimStart?: number; // 0..1 fraction
  trimEnd?: number; // 0..1 fraction
  loop?: boolean;
}

const midiToFreq = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

class ProceduralMusicComposerEngine {
  private ctx: AudioContext | null = null;
  private activeTimer: number | null = null;
  private masterGain: GainNode | null = null;
  private activeNodes: AudioNode[] = [];
  private currentTrackId: string | null = null;
  private onEndedCb: (() => void) | null = null;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public getCurrentTrackId(): string | null {
    return this.currentTrackId;
  }

  public stop() {
    if (this.activeTimer !== null) {
      window.clearTimeout(this.activeTimer);
      this.activeTimer = null;
    }
    for (const node of this.activeNodes) {
      try {
        if ('stop' in node && typeof (node as OscillatorNode).stop === 'function') {
          (node as OscillatorNode).stop();
        }
        node.disconnect();
      } catch {
        // already stopped
      }
    }
    this.activeNodes = [];
    if (this.masterGain) {
      try {
        this.masterGain.disconnect();
      } catch {
        // ignore
      }
      this.masterGain = null;
    }
    this.currentTrackId = null;
    const cb = this.onEndedCb;
    this.onEndedCb = null;
    if (cb) cb();
  }

  private scheduleNote(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    wave: OscillatorType,
    startTime: number,
    dur: number,
    gainPeak: number,
    filterCutoff: number
  ) {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, startTime);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(18000, filterCutoff), startTime);
    filter.Q.value = wave === 'sawtooth' ? 1.8 : 0.7;

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(gainPeak, startTime + Math.min(0.03, dur * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    osc.start(startTime);
    osc.stop(startTime + dur + 0.02);
    this.activeNodes.push(osc, filter, gain);
  }

  private scheduleKick(ctx: AudioContext, dest: AudioNode, t: number, gainPeak: number) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, t);
    osc.frequency.exponentialRampToValueAtTime(38, t + 0.14);
    g.gain.setValueAtTime(gainPeak, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    osc.connect(g);
    g.connect(dest);
    osc.start(t);
    osc.stop(t + 0.26);
    this.activeNodes.push(osc, g);
  }

  private scheduleNoiseDrum(ctx: AudioContext, dest: AudioNode, t: number, dur: number, freq: number, gainPeak: number, isHp: boolean) {
    const sampleCount = Math.max(128, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = isHp ? 'highpass' : 'bandpass';
    filter.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gainPeak, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(dest);
    src.start(t);
    src.stop(t + dur + 0.01);
    this.activeNodes.push(src, filter, g);
  }

  public playTrack(track: MusicTrackPreset, opts: MusicPlaybackOptions = {}, onEnded?: () => void) {
    this.stop();
    const ctx = this.ensureContext();
    const speed = Math.max(0.5, Math.min(2, opts.speed ?? 1));
    const volume = Math.max(0, Math.min(1, opts.volume ?? 0.68));
    const pitch = opts.pitchShiftSemitones ?? 0;
    const fadeIn = Math.max(0.01, opts.fadeIn ?? 0.08);
    const fadeOut = Math.max(0.05, opts.fadeOut ?? 0.35);
    const trimStart = Math.max(0, Math.min(0.85, opts.trimStart ?? 0));
    const trimEnd = Math.max(trimStart + 0.1, Math.min(1, opts.trimEnd ?? 1));

    const master = ctx.createGain();
    const delay = ctx.createDelay(0.6);
    delay.delayTime.value = 0.24 / speed;
    const delayFeedback = ctx.createGain();
    delayFeedback.gain.value = Math.min(0.52, track.reverbMix * 0.62);
    const delayMix = ctx.createGain();
    delayMix.gain.value = track.reverbMix * 0.45;

    master.connect(ctx.destination);
    master.connect(delay);
    delay.connect(delayFeedback);
    delayFeedback.connect(delay);
    delay.connect(delayMix);
    delayMix.connect(ctx.destination);

    this.masterGain = master;
    this.currentTrackId = track.id;
    this.onEndedCb = onEnded ?? null;

    const effectiveBpm = track.bpm * speed;
    const stepDur = 60 / effectiveBpm / 4; // 16th note
    const totalSteps = 16;
    const startStep = Math.floor(trimStart * totalSteps);
    const endStep = Math.max(startStep + 2, Math.ceil(trimEnd * totalSteps));
    const playedDur = (endStep - startStep) * stepDur;
    const now = ctx.currentTime + 0.03;

    master.gain.setValueAtTime(0.0001, now);
    master.gain.linearRampToValueAtTime(volume, now + Math.min(fadeIn, playedDur * 0.35));
    if (!opts.loop) {
      master.gain.setValueAtTime(volume, Math.max(now + fadeIn, now + playedDur - fadeOut));
      master.gain.linearRampToValueAtTime(0.0001, now + playedDur + 0.05);
    }

    const schedulePass = (passStart: number) => {
      const chords = track.chordProgression;
      const numChords = Math.max(1, chords.length);
      const stepsPerChord = Math.max(1, Math.floor((endStep - startStep) / numChords));

      // Schedule lush chords/pads
      chords.forEach((chordDegrees, cIdx) => {
        const chordStart = passStart + cIdx * stepsPerChord * stepDur;
        const chordDur = stepsPerChord * stepDur * 1.12;
        chordDegrees.forEach((deg) => {
          const octave = Math.floor(deg / track.scale.length);
          const interval = track.scale[((deg % track.scale.length) + track.scale.length) % track.scale.length];
          const midi = track.keyRoot + pitch + 12 + octave * 12 + interval;
          this.scheduleNote(ctx, master, midiToFreq(midi), track.padWave, chordStart, chordDur, 0.085, track.filterCutoff * 0.85);
        });
      });

      // Schedule 16-step melody, bass & drums
      for (let i = startStep; i < endStep; i++) {
        const localIdx = i - startStep;
        const swingOffset = track.swing && i % 2 === 1 ? stepDur * track.swing : 0;
        const t = passStart + localIdx * stepDur + swingOffset;

        const leadDeg = track.leadPattern[i % track.leadPattern.length];
        if (leadDeg >= 0) {
          const oct = Math.floor(leadDeg / track.scale.length);
          const iv = track.scale[leadDeg % track.scale.length];
          const midi = track.keyRoot + pitch + 24 + oct * 12 + iv;
          this.scheduleNote(ctx, master, midiToFreq(midi), track.leadWave, t, stepDur * 1.65, 0.14, track.filterCutoff * 1.35);
        }

        const bassDeg = track.bassPattern[i % track.bassPattern.length];
        if (bassDeg >= 0) {
          const oct = Math.floor(bassDeg / track.scale.length);
          const iv = track.scale[bassDeg % track.scale.length];
          const midi = track.keyRoot + pitch + oct * 12 + iv;
          this.scheduleNote(ctx, master, midiToFreq(midi), track.bassWave, t, stepDur * 1.4, 0.22, track.filterCutoff * 0.65);
        }

        if (track.kickPattern[i % track.kickPattern.length]) {
          this.scheduleKick(ctx, master, t, 0.5);
        }
        if (track.snarePattern[i % track.snarePattern.length]) {
          this.scheduleNoiseDrum(ctx, master, t, 0.12, 1800, 0.2, false);
        }
        if (track.hatPattern[i % track.hatPattern.length]) {
          this.scheduleNoiseDrum(ctx, master, t, 0.045, 7200, 0.09, true);
        }
      }
    };

    const runLoop = (startAt: number) => {
      schedulePass(startAt);
      this.activeTimer = window.setTimeout(() => {
        if (this.currentTrackId !== track.id) return;
        if (opts.loop) {
          runLoop(ctx.currentTime + 0.02);
        } else {
          this.stop();
        }
      }, Math.max(120, Math.round(playedDur * 1000)));
    };

    runLoop(now);
  }

  // Generate deterministic visual waveform amplitudes for <canvas> preview
  public computeWaveformBars(track: MusicTrackPreset, bars = 48): number[] {
    const out: number[] = [];
    for (let i = 0; i < bars; i++) {
      const step = Math.floor((i / bars) * 16);
      const kick = track.kickPattern[step % 16] ? 0.42 : 0;
      const snare = track.snarePattern[step % 16] ? 0.28 : 0;
      const lead = track.leadPattern[step % 16] >= 0 ? 0.24 : 0.05;
      const bass = track.bassPattern[step % 16] >= 0 ? 0.18 : 0;
      const harmonic = 0.08 * Math.abs(Math.sin((i + track.keyRoot) * 0.72));
      out.push(Math.min(1, Math.max(0.12, kick + snare + lead + bass + harmonic)));
    }
    return out;
  }
}

export const musicComposerEngine = new ProceduralMusicComposerEngine();
