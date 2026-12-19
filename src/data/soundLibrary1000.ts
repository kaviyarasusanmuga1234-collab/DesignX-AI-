import { SoundFxArchetype, SoundPreset } from '../types/design';

const CUSTOM_SOUNDS_KEY = 'designx_custom_sounds_v1';

interface SynthTemplate {
  baseName: string;
  category: string;
  fxType: SoundFxArchetype;
  wave: OscillatorType | 'noise';
  freqStart: number;
  freqEnd: number;
  freqMid?: number;
  chord?: number[];
  attack: number;
  decay: number;
  filterFreq?: number;
  filterType?: BiquadFilterType;
  qFactor?: number;
  fmRatio?: number;
  fmIndex?: number;
  noiseMix?: number;
  modRate?: number;
  modDepth?: number;
  pulses?: number;
  gain?: number;
  duration: number;
  tags: string[];
}

const GENERAL_SFX_TEMPLATES: SynthTemplate[] = [
  // UI Click & Button
  { baseName: 'Crystal UI Click', category: 'UI Click', fxType: 'snap', wave: 'sine', freqStart: 1200, freqEnd: 520, attack: 0.002, decay: 0.06, duration: 0.08, tags: ['click', 'ui', 'tap'] },
  { baseName: 'Mechanical Key', category: 'UI Click', fxType: 'type-click', wave: 'triangle', freqStart: 420, freqEnd: 160, pulses: 2, attack: 0.002, decay: 0.07, duration: 0.1, tags: ['key', 'click'] },
  { baseName: 'Soft Glass Tap', category: 'Button', fxType: 'fm-bell', fmRatio: 2.0, fmIndex: 1.8, wave: 'sine', freqStart: 880, freqEnd: 1180, attack: 0.004, decay: 0.16, duration: 0.18, tags: ['button', 'glass'] },
  { baseName: 'Tactile Press', category: 'Button', fxType: 'tone', wave: 'triangle', freqStart: 300, freqEnd: 110, noiseMix: 0.35, attack: 0.004, decay: 0.09, duration: 0.11, tags: ['button', 'press'] },
  // Hover & Notification
  { baseName: 'Air Hover Tick', category: 'Hover', fxType: 'pop', wave: 'sine', freqStart: 1050, freqEnd: 1650, attack: 0.004, decay: 0.06, duration: 0.08, gain: 0.18, tags: ['hover', 'tick'] },
  { baseName: 'Soft Brush Hover', category: 'Hover', fxType: 'swipe', wave: 'noise', freqStart: 1400, freqEnd: 3800, filterType: 'bandpass', filterFreq: 3200, attack: 0.01, decay: 0.09, duration: 0.12, gain: 0.18, tags: ['hover', 'brush'] },
  { baseName: 'Chime Notify', category: 'Notification', fxType: 'fm-bell', fmRatio: 2.756, fmIndex: 3.1, wave: 'sine', freqStart: 660, freqEnd: 990, chord: [660, 880, 1320], attack: 0.008, decay: 0.48, duration: 0.56, tags: ['notify', 'chime'] },
  { baseName: 'Alert Double Ping', category: 'Notification', fxType: 'countdown', wave: 'triangle', freqStart: 780, freqEnd: 1040, pulses: 2, attack: 0.006, decay: 0.28, duration: 0.34, tags: ['alert', 'ping'] },
  // Transition & Cinematic
  { baseName: 'Silk Whoosh', category: 'Transition', fxType: 'whoosh', wave: 'noise', freqStart: 220, freqEnd: 2400, filterType: 'bandpass', filterFreq: 900, qFactor: 3.8, attack: 0.08, decay: 0.38, duration: 0.48, gain: 0.32, tags: ['whoosh', 'swipe'] },
  { baseName: 'Reverse Sweep', category: 'Transition', fxType: 'swipe', wave: 'sawtooth', freqStart: 160, freqEnd: 2100, filterType: 'lowpass', filterFreq: 1800, attack: 0.22, decay: 0.16, duration: 0.38, gain: 0.24, tags: ['sweep', 'rise'] },
  { baseName: 'Sub Boom Hit', category: 'Cinematic', fxType: 'sub-drop', wave: 'sine', freqStart: 165, freqEnd: 32, attack: 0.008, decay: 0.78, duration: 0.85, gain: 0.45, tags: ['boom', 'bass', 'cinema'] },
  { baseName: 'Tension Braam', category: 'Cinematic', fxType: 'brass', wave: 'sawtooth', freqStart: 92, freqEnd: 88, chord: [92, 138, 184], filterType: 'lowpass', filterFreq: 480, attack: 0.06, decay: 0.9, duration: 1.05, gain: 0.28, tags: ['braam', 'trailer'] },
  // Gaming & Tech
  { baseName: 'Level Up Fanfare', category: 'Gaming', fxType: 'arp', wave: 'square', freqStart: 523, freqEnd: 1046, chord: [523, 659, 784, 1046, 1318], attack: 0.01, decay: 0.5, duration: 0.62, gain: 0.2, tags: ['level', 'win', 'game'] },
  { baseName: 'Coin Pickup', category: 'Gaming', fxType: 'fm-bell', fmRatio: 1.5, fmIndex: 2.2, wave: 'square', freqStart: 988, freqEnd: 1319, chord: [988, 1319], attack: 0.004, decay: 0.22, duration: 0.26, gain: 0.22, tags: ['coin', 'arcade'] },
  { baseName: 'Cyber Scan Pulse', category: 'Tech', fxType: 'glitch', wave: 'sawtooth', freqStart: 480, freqEnd: 1440, modRate: 14, modDepth: 120, filterType: 'bandpass', filterFreq: 1200, attack: 0.02, decay: 0.28, duration: 0.34, gain: 0.22, tags: ['tech', 'scan', 'hud'] },
  { baseName: 'Data Decode Blip', category: 'Tech', fxType: 'type-click', wave: 'square', freqStart: 1200, freqEnd: 640, pulses: 5, attack: 0.005, decay: 0.18, duration: 0.26, gain: 0.2, tags: ['data', 'computer'] },
  // Futuristic & Ambient / Nature / Background
  { baseName: 'Warp Gate Open', category: 'Futuristic', fxType: 'whoosh', wave: 'sine', freqStart: 180, freqEnd: 2900, modRate: 8, modDepth: 90, qFactor: 5.0, attack: 0.08, decay: 0.56, duration: 0.68, gain: 0.3, tags: ['sci-fi', 'warp'] },
  { baseName: 'Laser Zap', category: 'Futuristic', fxType: 'laser', wave: 'sawtooth', freqStart: 1950, freqEnd: 110, filterType: 'lowpass', filterFreq: 2400, attack: 0.004, decay: 0.2, duration: 0.24, gain: 0.26, tags: ['laser', 'zap'] },
  { baseName: 'Ocean Mist Pad', category: 'Nature', fxType: 'whoosh', wave: 'noise', freqStart: 220, freqEnd: 520, filterType: 'lowpass', filterFreq: 420, qFactor: 1.0, attack: 0.4, decay: 1.2, duration: 1.6, gain: 0.22, tags: ['ocean', 'rain', 'nature'] },
  { baseName: 'Forest Wind Chime', category: 'Nature', fxType: 'sparkle', wave: 'sine', freqStart: 1046, freqEnd: 1568, attack: 0.03, decay: 0.9, duration: 1.0, gain: 0.24, tags: ['forest', 'wind', 'calm'] },
  { baseName: 'Warm Studio Drone', category: 'Ambient', fxType: 'brass', wave: 'triangle', freqStart: 130, freqEnd: 132, chord: [130, 195, 261], attack: 0.3, decay: 1.2, duration: 1.6, gain: 0.16, tags: ['ambient', 'drone'] },
  { baseName: 'Lo-Fi Glow Chord', category: 'Background', fxType: 'arp', wave: 'sine', freqStart: 261, freqEnd: 261, chord: [261, 329, 392, 493], attack: 0.12, decay: 1.1, duration: 1.35, gain: 0.2, tags: ['background', 'chord', 'warm'] },
  { baseName: 'Crystal Harp Arpeggio', category: 'Ambient', fxType: 'arp', wave: 'sine', freqStart: 587, freqEnd: 1175, chord: [587, 740, 880, 1175, 1480], attack: 0.02, decay: 0.72, duration: 0.85, gain: 0.22, tags: ['harp', 'ambient'] },
  { baseName: 'Success Harmonic', category: 'Notification', fxType: 'cash', wave: 'sine', freqStart: 523, freqEnd: 784, chord: [523, 659, 784], attack: 0.015, decay: 0.48, duration: 0.54, gain: 0.24, tags: ['success', 'done'] },
  { baseName: 'Water Drop Plink', category: 'Nature', fxType: 'water-drop', wave: 'sine', freqStart: 360, freqEnd: 1280, attack: 0.004, decay: 0.22, duration: 0.26, gain: 0.26, tags: ['water', 'drop'] },
  { baseName: 'Pop Bubble', category: 'UI Click', fxType: 'pop', wave: 'sine', freqStart: 320, freqEnd: 920, attack: 0.003, decay: 0.1, duration: 0.13, gain: 0.28, tags: ['pop', 'bubble'] },
];

const SOCIAL_SFX_TEMPLATES: SynthTemplate[] = [
  // Dedicated InShot-Style SFX Pack
  { baseName: 'InShot Camera Shutter', category: 'InShot SFX', fxType: 'shutter', wave: 'noise', freqStart: 2400, freqEnd: 800, attack: 0.002, decay: 0.14, duration: 0.18, gain: 0.36, tags: ['inshot', 'camera', 'shutter', 'photo'] },
  { baseName: 'InShot Whip Whoosh', category: 'InShot SFX', fxType: 'whoosh', wave: 'noise', freqStart: 220, freqEnd: 3200, qFactor: 4.5, attack: 0.04, decay: 0.26, duration: 0.34, gain: 0.36, tags: ['inshot', 'whoosh', 'transition'] },
  { baseName: 'InShot Bubble Pop', category: 'InShot SFX', fxType: 'pop', wave: 'sine', freqStart: 340, freqEnd: 1180, attack: 0.002, decay: 0.11, duration: 0.14, gain: 0.32, tags: ['inshot', 'pop', 'bubble'] },
  { baseName: 'InShot Applause Burst', category: 'InShot SFX', fxType: 'applause', wave: 'noise', freqStart: 1400, freqEnd: 1200, attack: 0.01, decay: 0.9, duration: 1.05, gain: 0.3, tags: ['inshot', 'clap', 'applause', 'crowd'] },
  { baseName: 'InShot Meme Horn', category: 'InShot SFX', fxType: 'brass', wave: 'sawtooth', freqStart: 233, freqEnd: 230, chord: [233, 294, 349], attack: 0.015, decay: 0.55, duration: 0.62, gain: 0.3, tags: ['inshot', 'meme', 'horn', 'viral'] },
  { baseName: 'InShot Heartbeat', category: 'InShot SFX', fxType: 'heartbeat', wave: 'sine', freqStart: 96, freqEnd: 40, attack: 0.01, decay: 0.48, duration: 0.54, gain: 0.42, tags: ['inshot', 'heartbeat', 'drama'] },
  { baseName: 'InShot Finger Snap', category: 'InShot SFX', fxType: 'snap', wave: 'noise', freqStart: 2200, freqEnd: 1400, attack: 0.001, decay: 0.07, duration: 0.09, gain: 0.36, tags: ['inshot', 'snap', 'beat'] },
  { baseName: 'InShot Vinyl Stop', category: 'InShot SFX', fxType: 'scratch', wave: 'sawtooth', freqStart: 980, freqEnd: 52, attack: 0.004, decay: 0.34, duration: 0.38, gain: 0.3, tags: ['inshot', 'vinyl', 'scratch', 'stop'] },
  // Reels, Stories & Creator Alerts
  { baseName: 'Reel Snap Whoosh', category: 'Reels & Shorts', fxType: 'whoosh', wave: 'noise', freqStart: 350, freqEnd: 2600, filterType: 'bandpass', filterFreq: 1300, attack: 0.03, decay: 0.24, duration: 0.32, gain: 0.34, tags: ['reel', 'whoosh', 'viral'] },
  { baseName: 'Story Flip Swipe', category: 'Story Transitions', fxType: 'swipe', wave: 'noise', freqStart: 500, freqEnd: 3800, filterType: 'highpass', filterFreq: 1100, attack: 0.02, decay: 0.18, duration: 0.22, gain: 0.28, tags: ['story', 'flip', 'swipe'] },
  { baseName: 'Like Heart Chime', category: 'Reactions', fxType: 'fm-bell', fmRatio: 2.0, fmIndex: 2.4, wave: 'sine', freqStart: 784, freqEnd: 1568, chord: [784, 1046], attack: 0.005, decay: 0.26, duration: 0.3, gain: 0.26, tags: ['like', 'heart', 'ding'] },
  { baseName: 'Comment Pop Bubble', category: 'Reactions', fxType: 'pop', wave: 'sine', freqStart: 420, freqEnd: 1100, attack: 0.004, decay: 0.1, duration: 0.12, gain: 0.3, tags: ['comment', 'pop'] },
  { baseName: 'Follow Bell Ring', category: 'Creator Alerts', fxType: 'fm-bell', fmRatio: 2.76, fmIndex: 3.6, wave: 'sine', freqStart: 1046, freqEnd: 1568, chord: [1046, 1568], attack: 0.005, decay: 0.42, duration: 0.48, gain: 0.26, tags: ['follow', 'bell', 'subscribe'] },
  { baseName: 'Sub Hit Drop', category: 'Bass Drops', fxType: 'sub-drop', wave: 'sine', freqStart: 210, freqEnd: 36, attack: 0.006, decay: 0.68, duration: 0.78, gain: 0.46, tags: ['drop', 'bass', 'beat'] },
  { baseName: 'Fast Typing Tick', category: 'Caption & Text', fxType: 'type-click', wave: 'triangle', freqStart: 620, freqEnd: 290, pulses: 5, attack: 0.002, decay: 0.22, duration: 0.32, gain: 0.28, tags: ['typing', 'text', 'caption'] },
  { baseName: 'Glitch Cut Stutter', category: 'Glitch & Cuts', fxType: 'glitch', wave: 'sawtooth', freqStart: 320, freqEnd: 1640, attack: 0.004, decay: 0.24, duration: 0.28, gain: 0.26, tags: ['glitch', 'cut', 'edit'] },
  { baseName: 'Trending Sparkle', category: 'TrendyFX', fxType: 'sparkle', wave: 'sine', freqStart: 1046, freqEnd: 2093, attack: 0.01, decay: 0.48, duration: 0.56, gain: 0.26, tags: ['sparkle', 'magic', 'trend'] },
  { baseName: 'Comedy Boing', category: 'Meme & Fun', fxType: 'boing', wave: 'sine', freqStart: 180, freqEnd: 680, modRate: 18, modDepth: 110, attack: 0.006, decay: 0.38, duration: 0.44, gain: 0.28, tags: ['boing', 'funny'] },
  { baseName: 'Hype Riser Build', category: 'Reels & Shorts', fxType: 'whoosh', wave: 'sawtooth', freqStart: 180, freqEnd: 2800, filterType: 'bandpass', filterFreq: 1200, attack: 0.42, decay: 0.16, duration: 0.62, gain: 0.28, tags: ['riser', 'hype', 'intro'] },
  { baseName: 'Countdown Beep', category: 'Creator Alerts', fxType: 'countdown', wave: 'sine', freqStart: 880, freqEnd: 1320, pulses: 3, attack: 0.004, decay: 0.55, duration: 0.68, gain: 0.26, tags: ['countdown', 'timer'] },
  { baseName: 'Cash Register Ding', category: 'Creator Alerts', fxType: 'cash', wave: 'sine', freqStart: 1568, freqEnd: 2093, attack: 0.005, decay: 0.52, duration: 0.6, gain: 0.26, tags: ['cash', 'sale', 'shop'] },
  { baseName: 'Message Send Swoop', category: 'Reactions', fxType: 'water-drop', wave: 'sine', freqStart: 420, freqEnd: 1340, attack: 0.005, decay: 0.16, duration: 0.19, gain: 0.26, tags: ['send', 'chat', 'dm'] },
  { baseName: 'Zoom Punch Whoosh', category: 'Camera & Edit', fxType: 'sub-drop', wave: 'sine', freqStart: 180, freqEnd: 42, attack: 0.02, decay: 0.34, duration: 0.38, gain: 0.38, tags: ['zoom', 'punch', 'cut'] },
  { baseName: 'Vlog Intro Chord', category: 'Reels & Shorts', fxType: 'arp', wave: 'triangle', freqStart: 392, freqEnd: 784, chord: [392, 493, 587, 784, 988], attack: 0.02, decay: 0.6, duration: 0.72, gain: 0.24, tags: ['vlog', 'intro', 'chord'] },
  { baseName: 'Plot Twist Impact', category: 'Glitch & Cuts', fxType: 'brass', wave: 'sawtooth', freqStart: 110, freqEnd: 52, chord: [110, 130, 165], attack: 0.01, decay: 0.62, duration: 0.7, gain: 0.32, tags: ['twist', 'impact', 'dramatic'] },
  { baseName: '8-Bit Laser Meme', category: 'Meme & Fun', fxType: 'laser', wave: 'square', freqStart: 1680, freqEnd: 160, attack: 0.004, decay: 0.2, duration: 0.24, gain: 0.22, tags: ['8bit', 'laser', 'meme'] },
];

const VARIATIONS: Array<{
  label: string;
  pitch: number;
  dur: number;
  qMul: number;
  fmMul: number;
  waveAlt?: OscillatorType;
  fxOverride?: SoundFxArchetype;
}> = [
  { label: 'Classic', pitch: 1.0, dur: 1.0, qMul: 1.0, fmMul: 1.0 },
  { label: 'Deep', pitch: 0.68, dur: 1.3, qMul: 0.8, fmMul: 1.4, waveAlt: 'triangle' },
  { label: 'Crisp', pitch: 1.36, dur: 0.78, qMul: 1.5, fmMul: 0.85, waveAlt: 'sine' },
  { label: 'InShot', pitch: 1.08, dur: 0.92, qMul: 1.35, fmMul: 1.25 },
  { label: 'Warm', pitch: 0.82, dur: 1.15, qMul: 0.65, fmMul: 0.75, waveAlt: 'triangle' },
  { label: 'Bright', pitch: 1.22, dur: 0.88, qMul: 1.4, fmMul: 1.3 },
  { label: 'Airy', pitch: 1.52, dur: 0.76, qMul: 1.7, fmMul: 0.9 },
  { label: 'Sub', pitch: 0.56, dur: 1.45, qMul: 0.7, fmMul: 1.6 },
  { label: 'Studio', pitch: 0.94, dur: 1.04, qMul: 1.1, fmMul: 1.05 },
  { label: 'Glitch', pitch: 1.18, dur: 0.84, qMul: 2.0, fmMul: 2.1, fxOverride: 'glitch' },
  { label: 'FM Bell', pitch: 1.04, dur: 1.12, qMul: 1.2, fmMul: 1.5, fxOverride: 'fm-bell' },
  { label: 'Pop', pitch: 1.14, dur: 0.68, qMul: 1.3, fmMul: 1.0, fxOverride: 'pop' },
  { label: 'Whoosh', pitch: 0.92, dur: 1.28, qMul: 1.6, fmMul: 1.0, fxOverride: 'whoosh' },
  { label: 'Snap', pitch: 1.44, dur: 0.62, qMul: 1.8, fmMul: 0.8, fxOverride: 'snap' },
  { label: 'Lush', pitch: 0.86, dur: 1.36, qMul: 0.9, fmMul: 1.15 },
  { label: 'Punch', pitch: 0.76, dur: 0.8, qMul: 1.1, fmMul: 1.3, fxOverride: 'sub-drop' },
  { label: 'Crystal', pitch: 1.62, dur: 0.9, qMul: 1.9, fmMul: 1.8, fxOverride: 'sparkle' },
  { label: 'Sweep', pitch: 1.12, dur: 1.18, qMul: 1.45, fmMul: 1.0, fxOverride: 'swipe' },
  { label: 'Mini', pitch: 1.46, dur: 0.56, qMul: 1.2, fmMul: 0.9 },
  { label: 'Cinema', pitch: 0.64, dur: 1.52, qMul: 0.75, fmMul: 1.7 },
];

function expandTemplates(templates: SynthTemplate[], library: 'sfx' | 'social'): SoundPreset[] {
  const out: SoundPreset[] = [];
  templates.forEach((t, ti) => {
    VARIATIONS.forEach((v, vi) => {
      out.push({
        id: `${library}_${ti}_${vi}`,
        name: `${t.baseName} · ${v.label}`,
        library,
        category: t.category,
        duration: Number(Math.max(0.06, t.duration * v.dur).toFixed(2)),
        synth: {
          fxType: vi < 8 ? t.fxType : v.fxOverride || t.fxType,
          wave: t.wave === 'noise' ? 'noise' : v.waveAlt || t.wave,
          freqStart: Math.round(t.freqStart * v.pitch),
          freqEnd: Math.round(t.freqEnd * v.pitch),
          freqMid: t.freqMid ? Math.round(t.freqMid * v.pitch) : undefined,
          chord: t.chord ? t.chord.map((f) => Math.round(f * v.pitch)) : undefined,
          attack: Number((t.attack * (v.dur > 1 ? 1.15 : 0.85)).toFixed(4)),
          decay: Number((t.decay * v.dur).toFixed(3)),
          filterFreq: t.filterFreq ? Math.round(t.filterFreq * (0.65 + v.pitch * 0.35)) : undefined,
          filterType: t.filterType,
          qFactor: Number(((t.qFactor ?? 2.2) * v.qMul).toFixed(2)),
          fmRatio: t.fmRatio ? Number((t.fmRatio * v.fmMul).toFixed(3)) : undefined,
          fmIndex: t.fmIndex ? Number((t.fmIndex * v.fmMul).toFixed(2)) : undefined,
          noiseMix: t.noiseMix,
          modRate: t.modRate ? Number((t.modRate * (0.8 + v.pitch * 0.25)).toFixed(1)) : undefined,
          modDepth: t.modDepth,
          pulses: t.pulses,
          gain: t.gain ?? 0.28,
        },
        tags: [...t.tags, library, v.label.toLowerCase(), t.category.toLowerCase(), t.fxType],
      });
    });
  });
  return out;
}

export const BUILTIN_GENERAL_SOUNDS: SoundPreset[] = expandTemplates(GENERAL_SFX_TEMPLATES, 'sfx'); // 26 * 20 = 520
export const BUILTIN_SOCIAL_SOUNDS: SoundPreset[] = expandTemplates(SOCIAL_SFX_TEMPLATES, 'social'); // 26 * 20 = 520
export const BUILTIN_ALL_SOUNDS: SoundPreset[] = [
  ...BUILTIN_GENERAL_SOUNDS,
  ...BUILTIN_SOCIAL_SOUNDS,
]; // TOTAL: 1,040 genuinely varied synthesized sounds

export const SOUND_CATEGORIES_GENERAL = [
  'All',
  'UI Click',
  'Button',
  'Hover',
  'Notification',
  'Transition',
  'Gaming',
  'Tech',
  'Cinematic',
  'Futuristic',
  'Nature',
  'Ambient',
  'Background',
];

export const SOUND_CATEGORIES_SOCIAL = [
  'All',
  'InShot SFX',
  'Reels & Shorts',
  'Story Transitions',
  'Reactions',
  'Creator Alerts',
  'Bass Drops',
  'Camera & Edit',
  'Caption & Text',
  'Glitch & Cuts',
  'TrendyFX',
  'Meme & Fun',
];

export function loadCustomSounds(): SoundPreset[] {
  try {
    const raw = localStorage.getItem(CUSTOM_SOUNDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomSounds(list: SoundPreset[]): void {
  try {
    localStorage.setItem(CUSTOM_SOUNDS_KEY, JSON.stringify(list.slice(0, 40)));
  } catch {
    // ignore storage quota errors
  }
}

export function addCustomSoundFile(fileName: string, dataUrl: string): SoundPreset {
  const cleanName = fileName.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'Imported Audio';
  const preset: SoundPreset = {
    id: `custom_snd_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: cleanName,
    library: 'custom',
    category: 'Imported',
    duration: 2.0,
    synth: { wave: 'sine', freqStart: 440, freqEnd: 440, attack: 0.01, decay: 0.2, gain: 0.2 },
    customAudioUrl: dataUrl,
    tags: ['custom', 'imported', 'audio'],
  };
  saveCustomSounds([preset, ...loadCustomSounds()]);
  return preset;
}

export function deleteCustomSound(id: string): SoundPreset[] {
  const next = loadCustomSounds().filter((s) => s.id !== id);
  saveCustomSounds(next);
  return next;
}

export function getAllSounds(): SoundPreset[] {
  return [...loadCustomSounds(), ...BUILTIN_ALL_SOUNDS];
}

export function findSoundById(id: string): SoundPreset | undefined {
  return getAllSounds().find((s) => s.id === id);
}
