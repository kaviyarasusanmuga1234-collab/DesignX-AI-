import { SoundPreset } from '../types/design';

const CUSTOM_SOUNDS_KEY = 'designx_custom_sounds_v1';

interface SynthTemplate {
  baseName: string;
  category: string;
  wave: OscillatorType | 'noise';
  freqStart: number;
  freqEnd: number;
  freqMid?: number;
  chord?: number[];
  attack: number;
  decay: number;
  filterFreq?: number;
  filterType?: BiquadFilterType;
  modRate?: number;
  modDepth?: number;
  pulses?: number;
  gain?: number;
  duration: number;
  tags: string[];
}

const GENERAL_SFX_TEMPLATES: SynthTemplate[] = [
  // UI Click & Button (2 categories)
  { baseName: 'Crystal UI Click', category: 'UI Click', wave: 'sine', freqStart: 1200, freqEnd: 520, attack: 0.004, decay: 0.06, duration: 0.08, tags: ['click', 'ui', 'tap'] },
  { baseName: 'Mechanical Key', category: 'UI Click', wave: 'triangle', freqStart: 420, freqEnd: 160, attack: 0.002, decay: 0.055, duration: 0.07, tags: ['key', 'click'] },
  { baseName: 'Soft Glass Tap', category: 'Button', wave: 'sine', freqStart: 880, freqEnd: 1180, attack: 0.006, decay: 0.11, duration: 0.13, tags: ['button', 'glass'] },
  { baseName: 'Tactile Press', category: 'Button', wave: 'triangle', freqStart: 300, freqEnd: 110, attack: 0.005, decay: 0.09, duration: 0.11, tags: ['button', 'press'] },
  // Hover & Notification
  { baseName: 'Air Hover Tick', category: 'Hover', wave: 'sine', freqStart: 1600, freqEnd: 1850, attack: 0.005, decay: 0.045, duration: 0.06, gain: 0.18, tags: ['hover', 'tick'] },
  { baseName: 'Soft Brush Hover', category: 'Hover', wave: 'noise', freqStart: 2200, freqEnd: 4000, filterType: 'bandpass', filterFreq: 3200, attack: 0.01, decay: 0.08, duration: 0.1, gain: 0.16, tags: ['hover', 'brush'] },
  { baseName: 'Chime Notify', category: 'Notification', wave: 'sine', freqStart: 660, freqEnd: 990, chord: [660, 880, 1320], attack: 0.01, decay: 0.42, duration: 0.48, tags: ['notify', 'chime'] },
  { baseName: 'Alert Double Ping', category: 'Notification', wave: 'triangle', freqStart: 780, freqEnd: 1040, pulses: 2, attack: 0.008, decay: 0.25, duration: 0.34, tags: ['alert', 'ping'] },
  // Transition & Cinematic
  { baseName: 'Silk Whoosh', category: 'Transition', wave: 'noise', freqStart: 260, freqEnd: 1800, filterType: 'bandpass', filterFreq: 900, attack: 0.08, decay: 0.32, duration: 0.44, gain: 0.28, tags: ['whoosh', 'swipe'] },
  { baseName: 'Reverse Sweep', category: 'Transition', wave: 'sawtooth', freqStart: 120, freqEnd: 920, filterType: 'lowpass', filterFreq: 1800, attack: 0.22, decay: 0.14, duration: 0.38, gain: 0.18, tags: ['sweep', 'rise'] },
  { baseName: 'Sub Boom Hit', category: 'Cinematic', wave: 'sine', freqStart: 150, freqEnd: 34, attack: 0.01, decay: 0.72, duration: 0.78, gain: 0.42, tags: ['boom', 'bass', 'cinema'] },
  { baseName: 'Tension Braam', category: 'Cinematic', wave: 'sawtooth', freqStart: 92, freqEnd: 88, chord: [92, 138, 184], filterType: 'lowpass', filterFreq: 480, attack: 0.08, decay: 0.9, duration: 1.05, gain: 0.24, tags: ['braam', 'trailer'] },
  // Gaming & Tech
  { baseName: 'Level Up Fanfare', category: 'Gaming', wave: 'square', freqStart: 440, freqEnd: 880, chord: [523, 659, 784, 1046], attack: 0.01, decay: 0.45, duration: 0.55, gain: 0.16, tags: ['level', 'win', 'game'] },
  { baseName: 'Coin Pickup', category: 'Gaming', wave: 'square', freqStart: 988, freqEnd: 1319, attack: 0.004, decay: 0.18, duration: 0.22, gain: 0.15, tags: ['coin', 'arcade'] },
  { baseName: 'Cyber Scan Pulse', category: 'Tech', wave: 'sawtooth', freqStart: 480, freqEnd: 1440, modRate: 14, modDepth: 120, filterType: 'bandpass', filterFreq: 1200, attack: 0.02, decay: 0.28, duration: 0.34, gain: 0.18, tags: ['tech', 'scan', 'hud'] },
  { baseName: 'Data Decode Blip', category: 'Tech', wave: 'square', freqStart: 1200, freqEnd: 640, pulses: 3, attack: 0.005, decay: 0.16, duration: 0.24, gain: 0.14, tags: ['data', 'computer'] },
  // Futuristic & Ambient / Nature / Background
  { baseName: 'Warp Gate Open', category: 'Futuristic', wave: 'sine', freqStart: 220, freqEnd: 1760, modRate: 8, modDepth: 90, attack: 0.08, decay: 0.52, duration: 0.65, gain: 0.26, tags: ['sci-fi', 'warp'] },
  { baseName: 'Laser Zap', category: 'Futuristic', wave: 'sawtooth', freqStart: 1800, freqEnd: 140, filterType: 'lowpass', filterFreq: 2400, attack: 0.004, decay: 0.18, duration: 0.22, gain: 0.22, tags: ['laser', 'zap'] },
  { baseName: 'Ocean Mist Pad', category: 'Nature', wave: 'noise', freqStart: 300, freqEnd: 300, filterType: 'lowpass', filterFreq: 420, attack: 0.35, decay: 1.15, duration: 1.6, gain: 0.18, tags: ['ocean', 'rain', 'nature'] },
  { baseName: 'Forest Wind Chime', category: 'Nature', wave: 'sine', freqStart: 1046, freqEnd: 1568, chord: [523, 784, 1175], attack: 0.04, decay: 0.9, duration: 1.0, gain: 0.18, tags: ['forest', 'wind', 'calm'] },
  { baseName: 'Warm Studio Drone', category: 'Ambient', wave: 'triangle', freqStart: 130, freqEnd: 132, chord: [130, 195, 261], attack: 0.3, decay: 1.2, duration: 1.6, gain: 0.15, tags: ['ambient', 'drone'] },
  { baseName: 'Lo-Fi Glow Chord', category: 'Background', wave: 'sine', freqStart: 261, freqEnd: 261, chord: [261, 329, 392, 493], attack: 0.12, decay: 1.1, duration: 1.35, gain: 0.16, tags: ['background', 'chord', 'warm'] },
  { baseName: 'Crystal Harp Arpeggio', category: 'Ambient', wave: 'sine', freqStart: 587, freqEnd: 1175, pulses: 4, attack: 0.02, decay: 0.72, duration: 0.85, gain: 0.18, tags: ['harp', 'ambient'] },
  { baseName: 'Success Harmonic', category: 'Notification', wave: 'sine', freqStart: 523, freqEnd: 784, chord: [523, 659, 784], attack: 0.015, decay: 0.45, duration: 0.52, gain: 0.22, tags: ['success', 'done'] },
  { baseName: 'Soft Error Thud', category: 'Notification', wave: 'triangle', freqStart: 240, freqEnd: 120, pulses: 2, attack: 0.008, decay: 0.24, duration: 0.3, gain: 0.22, tags: ['error', 'warn'] },
  { baseName: 'Pop Bubble', category: 'UI Click', wave: 'sine', freqStart: 320, freqEnd: 920, attack: 0.003, decay: 0.08, duration: 0.1, gain: 0.24, tags: ['pop', 'bubble'] },
];

const SOCIAL_SFX_TEMPLATES: SynthTemplate[] = [
  { baseName: 'Reel Snap Whoosh', category: 'Reels & Shorts', wave: 'noise', freqStart: 350, freqEnd: 2600, filterType: 'bandpass', filterFreq: 1300, attack: 0.03, decay: 0.24, duration: 0.3, gain: 0.3, tags: ['reel', 'whoosh', 'viral'] },
  { baseName: 'Story Flip Swipe', category: 'Story Transitions', wave: 'noise', freqStart: 500, freqEnd: 3200, filterType: 'highpass', filterFreq: 1100, attack: 0.02, decay: 0.16, duration: 0.21, gain: 0.24, tags: ['story', 'flip', 'swipe'] },
  { baseName: 'Like Heart Chime', category: 'Reactions', wave: 'sine', freqStart: 784, freqEnd: 1568, chord: [784, 1046], attack: 0.006, decay: 0.22, duration: 0.26, gain: 0.24, tags: ['like', 'heart', 'ding'] },
  { baseName: 'Comment Pop Bubble', category: 'Reactions', wave: 'sine', freqStart: 420, freqEnd: 1100, attack: 0.004, decay: 0.09, duration: 0.11, gain: 0.26, tags: ['comment', 'pop'] },
  { baseName: 'Follow Bell Ring', category: 'Creator Alerts', wave: 'sine', freqStart: 1046, freqEnd: 1568, pulses: 2, attack: 0.008, decay: 0.35, duration: 0.42, gain: 0.22, tags: ['follow', 'bell', 'subscribe'] },
  { baseName: 'Sub Hit Drop', category: 'Bass Drops', wave: 'sine', freqStart: 220, freqEnd: 42, attack: 0.008, decay: 0.62, duration: 0.7, gain: 0.44, tags: ['drop', 'bass', 'beat'] },
  { baseName: 'Camera Shutter Snap', category: 'Camera & Edit', wave: 'noise', freqStart: 1800, freqEnd: 600, filterType: 'bandpass', filterFreq: 2400, pulses: 2, attack: 0.003, decay: 0.09, duration: 0.12, gain: 0.32, tags: ['camera', 'shutter', 'photo'] },
  { baseName: 'Fast Typing Tick', category: 'Caption & Text', wave: 'triangle', freqStart: 620, freqEnd: 290, pulses: 4, attack: 0.002, decay: 0.14, duration: 0.2, gain: 0.2, tags: ['typing', 'text', 'caption'] },
  { baseName: 'Glitch Cut Stutter', category: 'Glitch & Cuts', wave: 'sawtooth', freqStart: 320, freqEnd: 1640, pulses: 3, filterType: 'bandpass', filterFreq: 1600, attack: 0.004, decay: 0.18, duration: 0.24, gain: 0.2, tags: ['glitch', 'cut', 'edit'] },
  { baseName: 'Trending Sparkle', category: 'TrendyFX', wave: 'sine', freqStart: 880, freqEnd: 2093, chord: [880, 1319, 1760], attack: 0.015, decay: 0.38, duration: 0.45, gain: 0.22, tags: ['sparkle', 'magic', 'trend'] },
  { baseName: 'Record Scratch Stop', category: 'Meme & Fun', wave: 'sawtooth', freqStart: 920, freqEnd: 85, filterType: 'bandpass', filterFreq: 750, attack: 0.005, decay: 0.26, duration: 0.3, gain: 0.24, tags: ['scratch', 'stop', 'meme'] },
  { baseName: 'Comedy Boing', category: 'Meme & Fun', wave: 'sine', freqStart: 180, freqEnd: 680, modRate: 18, modDepth: 95, attack: 0.008, decay: 0.34, duration: 0.38, gain: 0.24, tags: ['boing', 'funny'] },
  { baseName: 'Hype Riser Build', category: 'Reels & Shorts', wave: 'sawtooth', freqStart: 180, freqEnd: 1480, filterType: 'lowpass', filterFreq: 2200, attack: 0.42, decay: 0.12, duration: 0.56, gain: 0.2, tags: ['riser', 'hype', 'intro'] },
  { baseName: 'Whip Pan Transition', category: 'Story Transitions', wave: 'noise', freqStart: 180, freqEnd: 2900, filterType: 'bandpass', filterFreq: 1500, attack: 0.02, decay: 0.18, duration: 0.22, gain: 0.32, tags: ['whip', 'pan', 'transition'] },
  { baseName: 'Countdown Beep', category: 'Creator Alerts', wave: 'sine', freqStart: 880, freqEnd: 880, pulses: 3, attack: 0.005, decay: 0.4, duration: 0.48, gain: 0.22, tags: ['countdown', 'timer'] },
  { baseName: 'Neon Ping Hit', category: 'TrendyFX', wave: 'triangle', freqStart: 1320, freqEnd: 660, chord: [660, 1320], attack: 0.006, decay: 0.28, duration: 0.32, gain: 0.22, tags: ['neon', 'ping'] },
  { baseName: 'Cash Register Ding', category: 'Creator Alerts', wave: 'sine', freqStart: 1568, freqEnd: 2093, chord: [1568, 2093, 2637], attack: 0.005, decay: 0.46, duration: 0.52, gain: 0.2, tags: ['cash', 'sale', 'shop'] },
  { baseName: 'Message Send Swoop', category: 'Reactions', wave: 'sine', freqStart: 520, freqEnd: 1240, attack: 0.006, decay: 0.14, duration: 0.17, gain: 0.22, tags: ['send', 'chat', 'dm'] },
  { baseName: 'Zoom Punch Whoosh', category: 'Camera & Edit', wave: 'noise', freqStart: 140, freqEnd: 980, filterType: 'lowpass', filterFreq: 1100, attack: 0.03, decay: 0.22, duration: 0.27, gain: 0.34, tags: ['zoom', 'punch', 'cut'] },
  { baseName: 'Vlog Intro Chord', category: 'Reels & Shorts', wave: 'triangle', freqStart: 392, freqEnd: 523, chord: [392, 493, 587, 784], attack: 0.02, decay: 0.55, duration: 0.65, gain: 0.2, tags: ['vlog', 'intro', 'chord'] },
  { baseName: 'Plot Twist Impact', category: 'Glitch & Cuts', wave: 'sawtooth', freqStart: 140, freqEnd: 52, filterType: 'lowpass', filterFreq: 600, attack: 0.01, decay: 0.52, duration: 0.58, gain: 0.3, tags: ['twist', 'impact', 'dramatic'] },
  { baseName: 'Share Spark Pop', category: 'Reactions', wave: 'sine', freqStart: 660, freqEnd: 1480, attack: 0.005, decay: 0.12, duration: 0.15, gain: 0.22, tags: ['share', 'pop'] },
  { baseName: '8-Bit Jump Meme', category: 'Meme & Fun', wave: 'square', freqStart: 280, freqEnd: 740, attack: 0.004, decay: 0.16, duration: 0.2, gain: 0.14, tags: ['8bit', 'jump', 'meme'] },
  { baseName: 'Soft Lo-Fi Snap', category: 'Caption & Text', wave: 'noise', freqStart: 1400, freqEnd: 2800, filterType: 'bandpass', filterFreq: 2100, attack: 0.002, decay: 0.06, duration: 0.08, gain: 0.24, tags: ['snap', 'finger', 'lofi'] },
  { baseName: 'Beat Drop Impact', category: 'Bass Drops', wave: 'sine', freqStart: 180, freqEnd: 38, chord: [75, 112], attack: 0.008, decay: 0.68, duration: 0.76, gain: 0.4, tags: ['beat', 'drop', 'bass'] },
  { baseName: 'Viral Hook Ding', category: 'TrendyFX', wave: 'sine', freqStart: 1175, freqEnd: 1760, attack: 0.006, decay: 0.32, duration: 0.36, gain: 0.24, tags: ['hook', 'viral', 'ding'] },
];

const VARIATIONS = [
  { label: 'Deep', pitch: 0.72, dur: 1.25 },
  { label: 'Warm', pitch: 0.84, dur: 1.1 },
  { label: 'Classic', pitch: 1.0, dur: 1.0 },
  { label: 'Bright', pitch: 1.16, dur: 0.9 },
  { label: 'Crisp', pitch: 1.32, dur: 0.82 },
  { label: 'Airy', pitch: 1.48, dur: 0.78 },
  { label: 'Sub', pitch: 0.6, dur: 1.4 },
  { label: 'Studio', pitch: 0.92, dur: 1.05 },
  { label: 'Soft', pitch: 1.08, dur: 1.18 },
  { label: 'Pro', pitch: 1.24, dur: 0.92 },
  { label: 'Echo', pitch: 0.96, dur: 1.35 },
  { label: 'Snap', pitch: 1.38, dur: 0.68 },
  { label: 'Velvet', pitch: 0.78, dur: 1.15 },
  { label: 'Hyper', pitch: 1.56, dur: 0.62 },
  { label: 'Lush', pitch: 0.88, dur: 1.3 },
  { label: 'Punch', pitch: 0.95, dur: 0.76 },
  { label: 'Crystal', pitch: 1.66, dur: 0.88 },
  { label: 'Glow', pitch: 1.12, dur: 1.22 },
  { label: 'Mini', pitch: 1.42, dur: 0.56 },
  { label: 'Cinema', pitch: 0.68, dur: 1.48 },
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
        duration: Number(Math.max(0.05, t.duration * v.dur).toFixed(2)),
        synth: {
          wave: t.wave,
          freqStart: Math.round(t.freqStart * v.pitch),
          freqEnd: Math.round(t.freqEnd * v.pitch),
          freqMid: t.freqMid ? Math.round(t.freqMid * v.pitch) : undefined,
          chord: t.chord ? t.chord.map((f) => Math.round(f * v.pitch)) : undefined,
          attack: Number((t.attack * (v.dur > 1 ? 1.1 : 0.9)).toFixed(4)),
          decay: Number((t.decay * v.dur).toFixed(3)),
          filterFreq: t.filterFreq ? Math.round(t.filterFreq * (0.7 + v.pitch * 0.3)) : undefined,
          filterType: t.filterType,
          modRate: t.modRate,
          modDepth: t.modDepth,
          pulses: t.pulses,
          gain: t.gain ?? 0.24,
        },
        tags: [...t.tags, library, v.label.toLowerCase(), t.category.toLowerCase()],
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
]; // TOTAL: 1,040 synthesized sounds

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
