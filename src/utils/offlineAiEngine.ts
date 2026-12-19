import { DEVICE_PRESETS, uid } from '../data/presets';
import { resolveThemeFromPrompt } from '../data/themesAndCatalogs';
import { AICommandResponse, DesignPage, DeviceType } from '../types/design';
import { buildInstantSiteBlueprint } from './instantBlueprintEngine';

export interface OfflineStackConfig {
  preferOfflineAI: boolean;
  llamafileUrl: string;
  llamafileModel: string;
  vibeVoiceUrl: string;
  vibeVoiceSpeaker: 'Jarvis Neural' | 'Aria Studio' | 'Nova Calm' | 'Echo Tech';
  vibeVoiceAutoSpeak: boolean;
}

const OFFLINE_CONFIG_KEY = 'jarvis_offline_ai_config_v1';

export const DEFAULT_OFFLINE_CONFIG: OfflineStackConfig = {
  preferOfflineAI: false,
  llamafileUrl: 'http://127.0.0.1:8080/v1/chat/completions',
  llamafileModel: 'LLaMA_CPP',
  vibeVoiceUrl: 'http://127.0.0.1:8188',
  vibeVoiceSpeaker: 'Jarvis Neural',
  vibeVoiceAutoSpeak: true,
};

export function loadOfflineStackConfig(): OfflineStackConfig {
  try {
    const raw = localStorage.getItem(OFFLINE_CONFIG_KEY);
    if (raw) {
      return { ...DEFAULT_OFFLINE_CONFIG, ...JSON.parse(raw) };
    }
  } catch {
    // ignore
  }
  return { ...DEFAULT_OFFLINE_CONFIG };
}

export function saveOfflineStackConfig(cfg: OfflineStackConfig): void {
  try {
    localStorage.setItem(OFFLINE_CONFIG_KEY, JSON.stringify(cfg));
  } catch {
    // ignore
  }
}

export function isOfflineAiPreferred(): boolean {
  const cfg = loadOfflineStackConfig();
  if (cfg.preferOfflineAI) return true;
  if (typeof navigator !== 'undefined' && !navigator.onLine) return true;
  return false;
}

/**
 * Queries a locally running Mozilla Llamafile OpenAI-compatible server
 * (`https://github.com/mozilla-ai/llamafile`) if reachable on 127.0.0.1:8080.
 */
export async function queryLocalLlamafile(
  systemPrompt: string,
  userPrompt: string,
  expectJson = false
): Promise<string | null> {
  const cfg = loadOfflineStackConfig();
  if (!cfg.llamafileUrl || !cfg.preferOfflineAI) return null;
  if (
    typeof window !== 'undefined' &&
    !/^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname) &&
    /^https?:\/\/(localhost|127\.0\.0\.1)/i.test(cfg.llamafileUrl)
  ) {
    return null;
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1400);
    const res = await fetch(cfg.llamafileUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        model: cfg.llamafileModel || 'LLaMA_CPP',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.35,
        ...(expectJson ? { response_format: { type: 'json_object' } } : {}),
      }),
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content;
    return typeof content === 'string' && content.trim() ? content : null;
  } catch {
    return null;
  }
}

export async function pingLlamafileServer(customUrl?: string): Promise<{
  ok: boolean;
  latencyMs: number;
  model?: string;
}> {
  const cfg = loadOfflineStackConfig();
  const base = (customUrl || cfg.llamafileUrl || '').replace(/\/v1\/chat\/completions\/?$/i, '');
  const started = performance.now();
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1800);
    const res = await fetch(`${base}/v1/models`, { signal: controller.signal });
    clearTimeout(timer);
    const latencyMs = Math.round(performance.now() - started);
    if (!res.ok) return { ok: false, latencyMs };
    const json = await res.json().catch(() => ({}));
    const model = json?.data?.[0]?.id || 'llamafile-local';
    return { ok: true, latencyMs, model };
  } catch {
    return { ok: false, latencyMs: Math.round(performance.now() - started) };
  }
}

let activeTtsAudio: HTMLAudioElement | null = null;
let sharedTtsAudioCtx: AudioContext | null = null;
let activeTtsSource: AudioBufferSourceNode | null = null;
let ttsSpeakingFlag = false;
let ttsPlaybackId = 0;

/**
 * Call synchronously inside a click/tap handler (e.g. Mic button click) so browsers
 * unlock Web Audio playback for subsequent async Tamil/English neural TTS responses.
 */
export function unlockVoiceAudioContext(): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!sharedTtsAudioCtx || sharedTtsAudioCtx.state === 'closed') {
      sharedTtsAudioCtx = new AudioCtx();
    }
    if (sharedTtsAudioCtx.state === 'suspended') {
      void sharedTtsAudioCtx.resume();
    }
  } catch {
    // ignore
  }
}

export function isTtsAudioPlaying(): boolean {
  if (ttsSpeakingFlag) return true;
  if (typeof window !== 'undefined' && 'speechSynthesis' in window && window.speechSynthesis.speaking) {
    return true;
  }
  return false;
}

export function stopVibeVoiceSpeech(): void {
  ttsPlaybackId += 1;
  ttsSpeakingFlag = false;
  if (activeTtsSource) {
    try {
      activeTtsSource.stop();
      activeTtsSource.disconnect();
    } catch {
      // ignore
    }
    activeTtsSource = null;
  }
  if (activeTtsAudio) {
    try {
      activeTtsAudio.pause();
      activeTtsAudio.src = '';
    } catch {
      // ignore
    }
    activeTtsAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

function base64ToArrayBuffer(b64: string): ArrayBuffer {
  const binary = atob(b64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

export interface SpeakOptions {
  lang?: 'en-US' | 'ta-IN';
  onStart?: () => void;
  onEnd?: () => void;
}

function speakViaBrowserSynthesis(
  text: string,
  speaker: OfflineStackConfig['vibeVoiceSpeaker'],
  lang: 'en-US' | 'ta-IN',
  playbackToken: number,
  options?: SpeakOptions
) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    ttsSpeakingFlag = false;
    options?.onEnd?.();
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const hasTamil = /[\u0B80-\u0BFF]/.test(text);
    const isTamil = lang === 'ta-IN' || hasTamil;
    const voices = window.speechSynthesis.getVoices();

    if (isTamil) {
      utter.lang = 'ta-IN';
      const tamilVoice = voices.find((v) => /ta[-_]?in|tamil/i.test(`${v.lang} ${v.name}`));
      if (tamilVoice) utter.voice = tamilVoice;
    } else if (voices.length) {
      utter.lang = 'en-US';
      const preferred =
        speaker === 'Aria Studio'
          ? voices.find((v) => /aria|samantha|victoria|female|google us/i.test(v.name))
          : speaker === 'Nova Calm'
            ? voices.find((v) => /karen|daniel|serena|natural|en-gb/i.test(v.name))
            : speaker === 'Echo Tech'
              ? voices.find((v) => /alex|fred|google uk|male/i.test(v.name))
              : voices.find((v) => /jarvis|guy|daniel|en-us|natural/i.test(v.name));
      if (preferred) utter.voice = preferred;
    }

    utter.rate = speaker === 'Nova Calm' ? 0.96 : isTamil ? 0.98 : 1.04;
    utter.pitch = speaker === 'Aria Studio' ? 1.08 : speaker === 'Echo Tech' ? 0.92 : 1.0;
    utter.volume = 0.95;

    utter.onstart = () => {
      if (ttsPlaybackId === playbackToken) {
        ttsSpeakingFlag = true;
        options?.onStart?.();
      }
    };
    const finish = () => {
      if (ttsPlaybackId === playbackToken) {
        ttsSpeakingFlag = false;
        options?.onEnd?.();
      }
    };
    utter.onend = finish;
    utter.onerror = finish;
    window.speechSynthesis.speak(utter);
  } catch {
    if (ttsPlaybackId === playbackToken) {
      ttsSpeakingFlag = false;
      options?.onEnd?.();
    }
  }
}

/**
 * VibeVoice + Neural Gemini TTS Speech Synthesizer
 * Uses Gemini 3.8 Flash Lite TTS (/api/voice-tts) played through an unlocked AudioContext
 * so Tamil & English neural voice ALWAYS plays cleanly on Chrome/Edge/Vercel without autoplay blocks.
 */
export function speakWithVibeVoice(
  text: string,
  overrideSpeaker?: OfflineStackConfig['vibeVoiceSpeaker'],
  options?: SpeakOptions
): void {
  if (typeof window === 'undefined' || !text.trim()) return;
  const cfg = loadOfflineStackConfig();
  const speaker = overrideSpeaker || cfg.vibeVoiceSpeaker;
  const hasTamil = /[\u0B80-\u0BFF]/.test(text);
  const lang: 'en-US' | 'ta-IN' = options?.lang || (hasTamil ? 'ta-IN' : 'en-US');

  stopVibeVoiceSpeech();
  const token = ++ttsPlaybackId;
  ttsSpeakingFlag = true;
  options?.onStart?.();

  const canTryServerTts = typeof navigator === 'undefined' || navigator.onLine;
  const shouldUseNeuralTts = canTryServerTts && (lang === 'ta-IN' || hasTamil);

  if (shouldUseNeuralTts) {
    const mappedVoice =
      speaker === 'Aria Studio'
        ? 'Kore'
        : speaker === 'Nova Calm'
          ? 'Zephyr'
          : speaker === 'Echo Tech'
            ? 'Fenrir'
            : 'Zephyr';

    void (async () => {
      try {
        const res = await fetch('/api/voice-tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, lang, voice: mappedVoice }),
        });
        if (ttsPlaybackId !== token) return;
        if (res.ok) {
          const data = (await res.json()) as {
            audioBase64?: string;
            mimeType?: string;
            fallback?: boolean;
          };
          if (data?.audioBase64 && !data.fallback && ttsPlaybackId === token) {
            // Primary path: play via unlocked Web AudioContext (immune to Chrome async autoplay blocks)
            try {
              unlockVoiceAudioContext();
              if (sharedTtsAudioCtx) {
                if (sharedTtsAudioCtx.state === 'suspended') {
                  await sharedTtsAudioCtx.resume();
                }
                const decoded = await sharedTtsAudioCtx.decodeAudioData(
                  base64ToArrayBuffer(data.audioBase64)
                );
                if (ttsPlaybackId !== token) return;
                const source = sharedTtsAudioCtx.createBufferSource();
                source.buffer = decoded;
                source.connect(sharedTtsAudioCtx.destination);
                activeTtsSource = source;
                source.onended = () => {
                  if (ttsPlaybackId === token) {
                    ttsSpeakingFlag = false;
                    activeTtsSource = null;
                    options?.onEnd?.();
                  }
                };
                source.start(0);
                return;
              }
            } catch {
              // Fall through to HTMLAudioElement playback
            }

            // Secondary path: HTMLAudioElement
            const audio = new Audio(
              `data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`
            );
            activeTtsAudio = audio;
            audio.onended = () => {
              if (ttsPlaybackId === token) {
                ttsSpeakingFlag = false;
                activeTtsAudio = null;
                options?.onEnd?.();
              }
            };
            audio.onerror = () => {
              if (ttsPlaybackId === token) {
                activeTtsAudio = null;
                speakViaBrowserSynthesis(text, speaker, lang, token, options);
              }
            };
            await audio.play();
            return;
          }
        }
      } catch {
        // fallback cleanly to browser Web Speech synthesis
      }
      if (ttsPlaybackId === token) {
        speakViaBrowserSynthesis(text, speaker, lang, token, options);
      }
    })();
    return;
  }

  speakViaBrowserSynthesis(text, speaker, lang, token, options);
}

function hashPrompt(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

interface PaletteSpec {
  bg1: string;
  bg2: string;
  accent1: string;
  accent2: string;
  glow: string;
}

function pickPaletteFromPrompt(prompt: string): PaletteSpec {
  const lower = prompt.toLowerCase();
  if (/sunset|fire|gold|orange|warm|coffee|autumn|coral/.test(lower)) {
    return { bg1: '#1C0D18', bg2: '#5B1F33', accent1: '#F97316', accent2: '#FACC15', glow: '#FB7185' };
  }
  if (/forest|green|nature|eco|leaf|mint|emerald|fintech|money/.test(lower)) {
    return { bg1: '#051A15', bg2: '#0B3B2E', accent1: '#10B981', accent2: '#34D399', glow: '#2DD4BF' };
  }
  if (/ocean|water|sky|blue|ice|cyber|tech|futuristic|space|ai|neon/.test(lower)) {
    return { bg1: '#070C1E', bg2: '#1A1652', accent1: '#22D3EE', accent2: '#7C3AED', glow: '#38BDF8' };
  }
  if (/pink|rose|luxury|fashion|beauty|aurora|purple/.test(lower)) {
    return { bg1: '#180B29', bg2: '#3B125E', accent1: '#EC4899', accent2: '#A855F7', glow: '#F472B6' };
  }
  if (/light|minimal|clean|white|swiss|paper/.test(lower)) {
    return { bg1: '#E2E8F0', bg2: '#CBD5E1', accent1: '#4F46E5', accent2: '#0EA5E9', glow: '#6366F1' };
  }
  const palettes: PaletteSpec[] = [
    { bg1: '#0B1024', bg2: '#231651', accent1: '#7C3AED', accent2: '#22D3EE', glow: '#EC4899' },
    { bg1: '#071B24', bg2: '#123C4D', accent1: '#06B6D4', accent2: '#10B981', glow: '#38BDF8' },
    { bg1: '#1A0F2E', bg2: '#42164F', accent1: '#EC4899', accent2: '#F59E0B', glow: '#A855F7' },
  ];
  return palettes[hashPrompt(prompt) % palettes.length];
}

/**
 * Generates crisp, gallery-grade subject-aware SVG artwork & data URL offline
 * tailored to the exact target dimensions (button, card, banner, or full frame).
 */
export function generateOfflineArtSvg(
  prompt: string,
  width = 480,
  height = 240,
  kind: 'background' | 'logo' | 'icon' | 'illustration' = 'background'
): { title: string; svg: string; dataUrl: string } {
  const w = Math.min(1440, Math.max(120, Math.round(width)));
  const h = Math.min(1200, Math.max(60, Math.round(height)));
  const pal = pickPaletteFromPrompt(prompt);
  const seed = hashPrompt(prompt);
  const gradId = `dxGrad_${seed % 9999}`;
  const orbId = `dxOrb_${seed % 9999}`;
  const lower = prompt.toLowerCase();

  const isMountain = /mountain|nature|sunset|horizon|landscape|hill/.test(lower);
  const isWave = /wave|ocean|water|music|sound|audio|flow/.test(lower);
  const isGrid = /tech|cyber|dashboard|matrix|code|grid|fintech|chart/.test(lower);
  const isLogoOrIcon = kind === 'logo' || kind === 'icon';

  const cx = Math.round(w * (0.28 + (seed % 44) / 100));
  const cy = Math.round(h * (0.28 + ((seed >> 3) % 40) / 100));
  const r1 = Math.round(Math.min(w, h) * 0.45);
  const r2 = Math.round(Math.min(w, h) * 0.3);

  let motif = '';
  if (isLogoOrIcon) {
    motif = `
      <circle cx="${w / 2}" cy="${h / 2}" r="${Math.min(w, h) * 0.34}" fill="url(#${orbId})" opacity="0.92"/>
      <path d="M${w * 0.32} ${h * 0.56} L${w * 0.5} ${h * 0.26} L${w * 0.68} ${h * 0.56} L${w * 0.5} ${h * 0.74} Z" fill="none" stroke="#FFFFFF" stroke-width="${Math.max(3, Math.round(Math.min(w, h) * 0.04))}" stroke-linejoin="round"/>
      <circle cx="${w * 0.5}" cy="${h * 0.5}" r="${Math.min(w, h) * 0.08}" fill="#FFFFFF"/>
    `;
  } else if (isMountain) {
    motif = `
      <circle cx="${Math.round(w * 0.68)}" cy="${Math.round(h * 0.32)}" r="${Math.round(Math.min(w, h) * 0.22)}" fill="${pal.accent2}" opacity="0.88"/>
      <path d="M0 ${h} L0 ${Math.round(h * 0.72)} L${Math.round(w * 0.28)} ${Math.round(h * 0.44)} L${Math.round(w * 0.52)} ${Math.round(h * 0.68)} L${Math.round(w * 0.78)} ${Math.round(h * 0.38)} L${w} ${Math.round(h * 0.66)} L${w} ${h} Z" fill="${pal.bg1}" opacity="0.72"/>
      <path d="M0 ${h} L0 ${Math.round(h * 0.84)} L${Math.round(w * 0.36)} ${Math.round(h * 0.6)} L${Math.round(w * 0.68)} ${Math.round(h * 0.78)} L${w} ${Math.round(h * 0.58)} L${w} ${h} Z" fill="${pal.accent1}" opacity="0.45"/>
    `;
  } else if (isWave) {
    motif = `
      <path d="M0 ${Math.round(h * 0.58)} Q ${Math.round(w * 0.25)} ${Math.round(h * 0.34)} ${Math.round(w * 0.5)} ${Math.round(h * 0.58)} T ${w} ${Math.round(h * 0.54)} L${w} ${h} L0 ${h} Z" fill="${pal.accent1}" opacity="0.38"/>
      <path d="M0 ${Math.round(h * 0.72)} Q ${Math.round(w * 0.3)} ${Math.round(h * 0.92)} ${Math.round(w * 0.65)} ${Math.round(h * 0.68)} T ${w} ${Math.round(h * 0.75)} L${w} ${h} L0 ${h} Z" fill="${pal.accent2}" opacity="0.42"/>
    `;
  } else if (isGrid) {
    motif = `
      <g stroke="${pal.accent1}" stroke-opacity="0.24" stroke-width="1">
        <line x1="0" y1="${Math.round(h * 0.25)}" x2="${w}" y2="${Math.round(h * 0.25)}"/>
        <line x1="0" y1="${Math.round(h * 0.5)}" x2="${w}" y2="${Math.round(h * 0.5)}"/>
        <line x1="0" y1="${Math.round(h * 0.75)}" x2="${w}" y2="${Math.round(h * 0.75)}"/>
        <line x1="${Math.round(w * 0.25)}" y1="0" x2="${Math.round(w * 0.25)}" y2="${h}"/>
        <line x1="${Math.round(w * 0.5)}" y1="0" x2="${Math.round(w * 0.5)}" y2="${h}"/>
        <line x1="${Math.round(w * 0.75)}" y1="0" x2="${Math.round(w * 0.75)}" y2="${h}"/>
      </g>
      <path d="M${Math.round(w * 0.08)} ${Math.round(h * 0.78)} L${Math.round(w * 0.34)} ${Math.round(h * 0.52)} L${Math.round(w * 0.58)} ${Math.round(h * 0.62)} L${Math.round(w * 0.88)} ${Math.round(h * 0.26)}" fill="none" stroke="${pal.accent2}" stroke-width="4" stroke-linecap="round"/>
    `;
  } else {
    motif = `
      <circle cx="${Math.round(w * 0.78)}" cy="${Math.round(h * 0.24)}" r="${r2}" fill="${pal.glow}" opacity="0.32"/>
      <path d="M0 ${Math.round(h * 0.64)} C ${Math.round(w * 0.3)} ${Math.round(h * 0.4)}, ${Math.round(w * 0.65)} ${Math.round(h * 0.9)}, ${w} ${Math.round(h * 0.45)} L${w} ${h} L0 ${h} Z" fill="${pal.accent1}" opacity="0.28"/>
      <circle cx="${Math.round(w * 0.18)}" cy="${Math.round(h * 0.8)}" r="${Math.round(r2 * 0.55)}" fill="${pal.accent2}" opacity="0.35"/>
    `;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice">
  <defs>
    <linearGradient id="${gradId}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${pal.bg1}"/>
      <stop offset="55%" stop-color="${pal.bg2}"/>
      <stop offset="100%" stop-color="${pal.accent1}" stop-opacity="0.7"/>
    </linearGradient>
    <radialGradient id="${orbId}" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="${pal.accent2}" stop-opacity="0.88"/>
      <stop offset="55%" stop-color="${pal.accent1}" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="${pal.bg2}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#${gradId})"/>
  <circle cx="${cx}" cy="${cy}" r="${r1}" fill="url(#${orbId})"/>
  ${motif}
</svg>`.trim();

  const encoded =
    typeof btoa !== 'undefined'
      ? `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svg)))}`
      : `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;

  const cleanTitle =
    prompt
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 4)
      .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
      .join(' ') || 'Studio Artwork';

  return { title: cleanTitle, svg, dataUrl: encoded };
}

/**
 * Offline Site / Screen Blueprint Generator (used when offline or Llamafile active)
 */
export async function generateOfflineSiteBlueprint(prompt: string, device: DeviceType) {
  return buildInstantSiteBlueprint(prompt, device);
}

const COLOR_NAME_MAP: Array<[RegExp, string, string]> = [
  [/\b(?:dark\s*red|crimson|maroon)\b|அடர்\s*சிவப்ப|மெரூன்/i, '#B91C1C', 'Crimson Red'],
  [/\b(?:red|scarlet|sivappu)\b|ரெட்|சிவப்ப|சிகப்ப/i, '#EF4444', 'Red'],
  [/\b(?:navy|dark\s*blue)\b|அடர்\s*நீல|நேவி/i, '#1E3A8A', 'Navy Blue'],
  [/\b(?:sky\s*blue|sky|cyan|aqua)\b|ஸ்கை|சயான்|வான\s*நீல/i, '#22D3EE', 'Cyan'],
  [/\b(?:blue|cobalt|royal\s*blue|neelam)\b|ப்ளூ|நீல/i, '#3B82F6', 'Blue'],
  [/\b(?:green|emerald|mint|pachai)\b|பச்ச|க்ரீன்|கிரீன்/i, '#10B981', 'Green'],
  [/\b(?:yellow|gold|amber|manjal)\b|மஞ்சள|கோல்ட்|எல்லோ|யெல்லோ/i, '#FACC15', 'Gold Yellow'],
  [/\b(?:orange|tangerine|coral)\b|ஆரஞ்ச/i, '#F97316', 'Orange'],
  [/\b(?:pink|rose|magenta)\b|பிங்க்|ரோஸ்/i, '#EC4899', 'Pink'],
  [/\b(?:purple|violet|lavender)\b|பர்பிள்|வயலட்|ஊதா/i, '#7C3AED', 'Violet'],
  [/\b(?:indigo)\b|இண்டிகோ/i, '#4F46E5', 'Indigo'],
  [/\b(?:teal)\b|டீல்/i, '#14B8A6', 'Teal'],
  [/\b(?:black|dark|karuppu)\b|ப்ளாக்|பிளாக்|கருப்ப|கறுப்ப|டார்க்/i, '#090D16', 'Dark'],
  [/\b(?:white|vellai)\b|வொயிட்|ஒயிட்|வெள்ள|வெண்ம/i, '#FFFFFF', 'White'],
  [/\b(?:gray|grey|slate)\b|சாம்பல|கிரே/i, '#64748B', 'Slate Gray'],
];

function extractColorFromCommand(cmd: string): { hex: string; label: string } | null {
  const hexMatch = cmd.match(/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/);
  if (hexMatch) {
    const raw = hexMatch[0].toUpperCase();
    return { hex: raw, label: raw };
  }
  for (const [pattern, hex, label] of COLOR_NAME_MAP) {
    if (pattern.test(cmd)) {
      return { hex, label };
    }
  }
  return null;
}

function stripScopedPrefix(cmd: string): string {
  // Remove leading wrapper added by App.tsx e.g. 'Modify ONLY the single selected element "..." (...). Request: '
  const reqIdx = cmd.lastIndexOf('Request:');
  if (reqIdx >= 0) {
    return cmd.slice(reqIdx + 'Request:'.length).trim();
  }
  return cmd.trim();
}

export function parseDeterministicStyleCommand(payload: {
  command: string;
  page: DesignPage;
  selectedFrameId: string | null;
  selectedElementId: string | null;
}): AICommandResponse | null {
  const rawCmd = stripScopedPrefix(payload.command);
  const activeFrame =
    payload.page.frames.find((f) => f.id === payload.selectedFrameId) || payload.page.frames[0];
  if (!activeFrame) return null;

  const selectedEl = payload.selectedElementId
    ? activeFrame.elements.find((e) => e.id === payload.selectedElementId) ||
      payload.page.frames.flatMap((f) => f.elements).find((e) => e.id === payload.selectedElementId)
    : undefined;

  const wantsAllButtons = /\b(all\s+buttons|every\s+button)\b|எல்லா\s*பட்டன|அனைத்து\s*பட்டன/i.test(rawCmd);
  const mentionsButton = /\b(btn|button|cta)\b|பட்டன்|பட்டன/i.test(rawCmd);
  const mentionsText = /\b(text|heading|title|label|font)\b|டெக்ஸ்ட்|டெக்ஸ்ட|எழுத்த|தலைப்ப/i.test(rawCmd);
  const mentionsCard = /\b(card|container|box|panel)\b|கார்டு|கார்ட|பாக்ஸ்/i.test(rawCmd);
  const mentionsFrame =
    (/\b(frame|screen|page|canvas)\b|ஸ்கிரீன்|ஸ்கிரீன|பேஜ்|பக்கம்/i.test(rawCmd)) &&
    !mentionsButton &&
    !mentionsCard &&
    !selectedEl;

  // Target element resolution when no element was explicitly clicked
  const matchedByKeyword =
    selectedEl ||
    (mentionsButton
      ? activeFrame.elements.find((e) => e.type === 'button') ||
        payload.page.frames.flatMap((f) => f.elements).find((e) => e.type === 'button')
      : mentionsCard
        ? activeFrame.elements.find((e) =>
            ['card', 'pricing-card', 'product-card', 'profile-card', 'container'].includes(e.type)
          )
        : mentionsText
          ? activeFrame.elements.find((e) => e.type === 'text')
          : undefined);

  const colorInfo = extractColorFromCommand(rawCmd);
  const wantsBg =
    /\b(bg|background|fill|back)\b|பேக்ரவுண்ட்|பேக்ரவுண்ட|பின்னணி/i.test(rawCmd) ||
    (mentionsButton && Boolean(colorInfo) && !/\b(text\s*color|font\s*color)\b|எழுத்து\s*கலர்|டெக்ஸ்ட்\s*கலர்/i.test(rawCmd));
  const wantsTextColor =
    /\b(text\s*color|font\s*color|foreground)\b|எழுத்து\s*கலர்|டெக்ஸ்ட்\s*கலர்|எழுத்த.*நிற/i.test(rawCmd);
  const wantsGlow = /\b(glow|neon\s*text|text\s*glow)\b|குளோ|மின்ன/i.test(rawCmd);
  const wantsCorner =
    /\b(corner|corners|curve|radius|rounded|pill|sharp|leaf|ticket|drop)\b|கார்னர்|வளை|(?:^|[\s,])ரவுண்ட்/i.test(rawCmd);
  const wantsSize = /\b(font\s*size|bigger|larger|smaller|width|height)\b|பெரிச|சிறிச|சைஸ்|பெரிதா/i.test(rawCmd);
  const wantsUppercase = /\b(uppercase|all\s*caps)\b/i.test(rawCmd);
  const wantsGlass = /\b(glass|glassmorphism|frost)\b|கிளாஸ்/i.test(rawCmd);

  // Explicit quoted text replacement e.g. change text to "Buy Now"
  const textChangeMatch = rawCmd.match(/(?:text|label|rename|title)\s*(?:to|as|=)\s*["']([^"']+)["']/i);

  // 0A. Convert element to button
  if (/(?:change|convert|turn|make).*\b(?:into|to|as)\s+button\b|பட்டனாக\s*மாத்து/i.test(rawCmd) && selectedEl) {
    return {
      summary: `Converted "${selectedEl.name}" into a Button`,
      spokenReply: `Converted ${selectedEl.name} into an interactive button.`,
      actions: [{ type: 'convert_to_button', payload: { elementId: selectedEl.id } }],
    };
  }

  // 0B. Replace color command ("replace #6D4AFF with #22D3EE")
  const hexMatches = rawCmd.match(/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g);
  if (hexMatches && hexMatches.length >= 2 && /\b(replace|swap|change)\b|மாத்து/i.test(rawCmd)) {
    return {
      summary: `Replaced color ${hexMatches[0]} with ${hexMatches[1]}`,
      spokenReply: `Replaced color ${hexMatches[0]} with ${hexMatches[1]}.`,
      actions: [
        {
          type: 'replace_color',
          payload: { findColor: hexMatches[0], replaceColor: hexMatches[1] },
        },
      ],
    };
  }

  // 0C. Custom JS script command ("write script on login button: ...")
  const scriptMatch = rawCmd.match(/(?:script|javascript|js|code)\s*(?:on|for|to)?[^:]*[:=]\s*([\s\S]+)$/i);
  if (scriptMatch?.[1] && (selectedEl || mentionsButton)) {
    const target = selectedEl || activeFrame.elements.find((e) => e.type === 'button') || activeFrame.elements[0];
    if (target) {
      return {
        summary: `Attached custom JS script to "${target.name}"`,
        spokenReply: `Added your JavaScript action to ${target.name}.`,
        actions: [
          {
            type: 'set_element_script',
            payload: { elementId: target.id, script: scriptMatch[1].trim() },
          },
        ],
      };
    }
  }

  // 0D. Input validation rules ("numbers only", "letters only", "require @")
  if (/(?:only\s+numbers|numbers\s+only|digits\s+only|only\s+letters|text\s+only|letters\s+only|require\s+@|must\s+include\s+@|alphanumeric)/i.test(rawCmd)) {
    const target =
      selectedEl ||
      activeFrame.elements.find((e) => e.type === 'input' || e.type === 'password' || e.type === 'button');
    if (target) {
      const mode = /numbers\s+only|only\s+numbers|digits\s+only/i.test(rawCmd)
        ? 'numbers'
        : /text\s+only|letters\s+only|only\s+letters/i.test(rawCmd)
          ? 'text'
          : /alphanumeric/i.test(rawCmd)
            ? 'alphanumeric'
            : 'email-at';
      return {
        summary: `Set "${mode}" input validation rule on "${target.name}"`,
        spokenReply: `Applied ${mode} input rule to ${target.name}.`,
        actions: [{ type: 'set_input_validation', payload: { elementId: target.id, mode } }],
      };
    }
  }

  // 0E. Named theme matching (Spiderman, Ironman, Tree, Glassmorphism, etc.)
  const matchedTheme = /(theme|தீம்|style)/i.test(rawCmd) ? resolveThemeFromPrompt(rawCmd) : null;
  if (matchedTheme && !selectedEl) {
    return {
      summary: `Applied "${matchedTheme.name}" theme`,
      spokenReply: `Applied the ${matchedTheme.name} theme to your design.`,
      actions: [{ type: 'apply_theme', payload: { theme: matchedTheme.id, prompt: rawCmd } }],
    };
  }

  // 1. Frame background color request (when user specifically targets frame/page or nothing is selected & no element keyword)
  if (colorInfo && (mentionsFrame || (!matchedByKeyword && /\b(bg|background)\b|பேக்ரவுண்ட்|பேக்ரவுண்ட/i.test(rawCmd)))) {
    return {
      summary: `Changed "${activeFrame.name}" background to ${colorInfo.label} (${colorInfo.hex})`,
      spokenReply: `Updated ${activeFrame.name} background color to ${colorInfo.label}.`,
      actions: [
        {
          type: 'update_frame',
          payload: {
            frameId: activeFrame.id,
            backgroundType: 'solid',
            backgroundColor: colorInfo.hex,
          },
        },
      ],
    };
  }

  // 2. Bulk update all buttons if explicitly requested
  if (wantsAllButtons && colorInfo) {
    return {
      summary: `Updated all buttons background to ${colorInfo.label} (${colorInfo.hex})`,
      spokenReply: `Updated all buttons to ${colorInfo.label}.`,
      actions: [
        {
          type: 'bulk_update_elements',
          payload: {
            typeMatch: 'button',
            backgroundColor: colorInfo.hex,
          },
        },
      ],
    };
  }

  const targetEl = matchedByKeyword;
  if (!targetEl) {
    return null;
  }

  const stylePatch: Record<string, unknown> = {};
  const propsPatch: Record<string, unknown> = {};
  const descParts: string[] = [];
  const isShapeTarget =
    Boolean(targetEl.props.customShapePath) ||
    [
      'triangle',
      'diamond',
      'pentagon',
      'polygon',
      'octagon',
      'star',
      'starburst',
      'heart',
      'shield',
      'lightning',
      'arch',
      'blob',
      'cross',
      'half-circle',
      'wave',
      'arrow',
      'arrow-left',
      'arrow-double',
      'speech-bubble',
      'ribbon',
    ].includes(targetEl.type);
  const wantsShapeOnly = /\bshape\s*color\b|\bshape\b|ஷேப்\s*கலர்|ஷேப்/i.test(rawCmd) && !wantsBg;
  const wantsLiveRgb = /\blive\s*rgb\b|\brainbow\s*glow\b|\brgb\s*glow\b|\brgb\b/i.test(rawCmd);
  const wantsOutlineGlow = /\boutline\s*glow\b|\bborder\s*glow\b/i.test(rawCmd);
  const wantsThickness = /\bthickness\b|\bstroke\s*(?:width)?\b|\boutline\s*width\b/i.test(rawCmd);
  const wantsOpacity = /\bopacity\b|\btransparent\b|\bfade\b/i.test(rawCmd);
  const wantsFlipH = /\bflip\s*(?:horizontal|h|left|right)\b/i.test(rawCmd);
  const wantsFlipV = /\bflip\s*(?:vertical|v|up|down)\b/i.test(rawCmd);
  const wantsSetBg = /\bset\s*as\s*(?:layer\s*)?background\b|\bmove\s*behind\b/i.test(rawCmd);

  if (wantsLiveRgb) {
    stylePatch.liveRgbGlow = true;
    stylePatch.liveRgbSpeed = 3.0;
    stylePatch.glowIntensity = 22;
    descParts.push('live RGB glow');
  }

  if (wantsOutlineGlow) {
    stylePatch.outlineGlowColor = colorInfo?.hex || '#22D3EE';
    stylePatch.outlineGlowIntensity = 18;
    descParts.push(`outline glow ${colorInfo?.label || 'cyan'}`);
  }

  if (wantsThickness) {
    const numMatch = rawCmd.match(/(\d{1,2}(?:\.\d)?)/);
    const val = numMatch ? Math.min(24, Math.max(0, Number(numMatch[1]))) : 4;
    stylePatch.shapeStrokeWidth = val;
    if (!stylePatch.shapeStrokeColor && colorInfo) stylePatch.shapeStrokeColor = colorInfo.hex;
    descParts.push(`stroke thickness ${val}px`);
  }

  if (wantsOpacity) {
    const numMatch = rawCmd.match(/(\d{1,3})\s*%?/);
    const op = numMatch ? Math.min(100, Math.max(0, Number(numMatch[1]))) / 100 : 0.6;
    stylePatch.shapeOpacity = op;
    descParts.push(`opacity ${Math.round(op * 100)}%`);
  }

  if (wantsFlipH) {
    stylePatch.flipX = !targetEl.style.flipX;
    descParts.push('flip horizontal');
  }
  if (wantsFlipV) {
    stylePatch.flipY = !targetEl.style.flipY;
    descParts.push('flip vertical');
  }
  if (wantsSetBg) {
    propsPatch.isLayerBackground = true;
    descParts.push('set as background layer');
  }

  if (colorInfo) {
    if (wantsGlow) {
      if (isShapeTarget) {
        stylePatch.glowColor = colorInfo.hex;
        stylePatch.glowIntensity = 22;
        descParts.push(`shape glow ${colorInfo.label}`);
      } else {
        stylePatch.textGlowColor = colorInfo.hex;
        stylePatch.textGlowIntensity = 18;
        stylePatch.glowColor = colorInfo.hex;
        stylePatch.glowIntensity = 16;
        descParts.push(`glow ${colorInfo.label}`);
      }
    } else if (wantsTextColor) {
      stylePatch.color = colorInfo.hex;
      descParts.push(`text color ${colorInfo.label}`);
    } else if (isShapeTarget && (wantsShapeOnly || !wantsBg)) {
      stylePatch.shapeFillType = 'solid';
      stylePatch.shapeColor = colorInfo.hex;
      descParts.push(`shape color ${colorInfo.label} (${colorInfo.hex})`);
    } else if (wantsBg || !wantsTextColor) {
      if (targetEl.type === 'text' && !wantsBg) {
        stylePatch.color = colorInfo.hex;
        descParts.push(`text color ${colorInfo.label}`);
      } else {
        stylePatch.fillType = 'solid';
        stylePatch.backgroundColor = colorInfo.hex;
        descParts.push(`background ${colorInfo.label} (${colorInfo.hex})`);
      }
    }
  } else if (wantsGlow && !wantsLiveRgb) {
    if (isShapeTarget) {
      stylePatch.glowColor = '#22D3EE';
      stylePatch.glowIntensity = 22;
      descParts.push('cyan shape glow');
    } else {
      stylePatch.textGlowColor = '#22D3EE';
      stylePatch.textGlowIntensity = 18;
      descParts.push('cyan text glow');
    }
  }

  if (wantsCorner) {
    if (/\bleaf\b/i.test(rawCmd)) {
      stylePatch.useIndividualRadius = true;
      stylePatch.corners = { tl: 26, tr: 4, br: 26, bl: 4 };
      descParts.push('leaf corners (26/4/26/4)');
    } else if (/\bticket\b/i.test(rawCmd)) {
      stylePatch.useIndividualRadius = true;
      stylePatch.corners = { tl: 22, tr: 22, br: 0, bl: 0 };
      descParts.push('ticket corners (22/22/0/0)');
    } else if (/\bdrop\b/i.test(rawCmd)) {
      stylePatch.useIndividualRadius = true;
      stylePatch.corners = { tl: 26, tr: 26, br: 26, bl: 4 };
      descParts.push('drop corners (26/26/26/4)');
    } else if (/\bpill\b|round/i.test(rawCmd)) {
      stylePatch.borderRadius = 999;
      descParts.push('pill rounded corners');
    } else if (/\bsharp|square\b/i.test(rawCmd)) {
      stylePatch.borderRadius = 0;
      descParts.push('sharp 0px corners');
    } else {
      const pxMatch = rawCmd.match(/(\d{1,3})\s*(?:px)?/);
      const rad = pxMatch ? Math.min(80, Math.max(0, Number(pxMatch[1]))) : 20;
      stylePatch.borderRadius = rad;
      descParts.push(`corner radius ${rad}px`);
    }
  }

  if (wantsSize) {
    const pxMatch = rawCmd.match(/(\d{2,3})\s*(?:px)?/);
    if (pxMatch) {
      stylePatch.fontSize = Math.min(96, Math.max(10, Number(pxMatch[1])));
      descParts.push(`font size ${stylePatch.fontSize}px`);
    } else if (/bigger|larger|increase|பெரிசு/i.test(rawCmd)) {
      stylePatch.fontSize = Math.min(96, targetEl.style.fontSize + 4);
      descParts.push(`font size ${stylePatch.fontSize}px`);
    } else if (/smaller|reduce|decrease|சிறிசு/i.test(rawCmd)) {
      stylePatch.fontSize = Math.max(10, targetEl.style.fontSize - 3);
      descParts.push(`font size ${stylePatch.fontSize}px`);
    }
  }

  if (wantsUppercase) {
    stylePatch.textTransform = 'uppercase';
    descParts.push('uppercase text');
  }

  if (wantsGlass) {
    stylePatch.glassmorphism = true;
    stylePatch.backdropBlur = 14;
    stylePatch.fillType = 'solid';
    stylePatch.backgroundColor = 'rgba(20, 27, 48, 0.55)';
    descParts.push('glassmorphism');
  }

  if (textChangeMatch?.[1]) {
    propsPatch.text = textChangeMatch[1];
    descParts.push(`text "${textChangeMatch[1]}"`);
  }

  if (Object.keys(stylePatch).length === 0 && Object.keys(propsPatch).length === 0) {
    return null;
  }

  return {
    summary: `Updated "${targetEl.name}": ${descParts.join(', ')}`,
    spokenReply: `Updated ${targetEl.name} with ${descParts.join(', ')}.`,
    actions: [
      {
        type: 'update_element',
        payload: {
          elementId: targetEl.id,
          ...(Object.keys(stylePatch).length ? { style: stylePatch } : {}),
          ...(Object.keys(propsPatch).length ? { props: propsPatch } : {}),
        },
      },
    ],
  };
}

/**
 * Deterministic Offline Command Interpreter (handles edits/theme/reflow/elements when offline)
 */
export async function runOfflineCommand(payload: {
  command: string;
  page: DesignPage;
  selectedFrameId: string | null;
  selectedElementId: string | null;
}): Promise<AICommandResponse> {
  const cmd = stripScopedPrefix(payload.command);
  const lower = cmd.toLowerCase();

  // Optional Llamafile local LLM inference first
  const llama = await queryLocalLlamafile(
    `You translate UI commands into JSON actions: {"summary":string,"spokenReply":string,"actions":[{"type":"add_element"|"update_element"|"apply_theme"|"reflow_device"|"update_frame","payload":{}}]}`,
    `Command: ${cmd}`,
    true
  );
  if (llama) {
    try {
      const parsed = JSON.parse(llama) as AICommandResponse;
      if (parsed && Array.isArray(parsed.actions) && parsed.actions.length) {
        return parsed;
      }
    } catch {
      // fall through to deterministic engine
    }
  }

  // Try deterministic style/color/corner/glow parser first so "change button background color to red" ALWAYS applies!
  const deterministic = parseDeterministicStyleCommand(payload);
  if (deterministic) {
    return deterministic;
  }

  if (/(mobile|phone|போன்)/i.test(lower) && /(convert|reflow|switch|adapt|மாத்த)/i.test(lower)) {
    return {
      summary: 'Reflowed design to Mobile viewport',
      spokenReply: 'Converted your design to Mobile view with crisp contrast.',
      actions: [{ type: 'reflow_device', payload: { device: 'mobile', scope: 'project' } }],
    };
  }
  if (/(desktop|laptop|டெஸ்க்டாப்|லேப்டாப்)/i.test(lower) && /(convert|reflow|switch|adapt|மாத்த)/i.test(lower)) {
    const dev = /laptop|லேப்டாப்/i.test(lower) ? 'laptop' : 'desktop';
    return {
      summary: `Reflowed design to ${dev} viewport`,
      spokenReply: `Converted your design to ${dev} layout.`,
      actions: [{ type: 'reflow_device', payload: { device: dev, scope: 'project' } }],
    };
  }
  if (/add.*button|create.*button/i.test(lower)) {
    return {
      summary: 'Added primary button (Offline Engine)',
      spokenReply: 'Added a new button to the active screen.',
      actions: [
        {
          type: 'add_element',
          payload: { type: 'button', name: 'Action Button', text: 'Continue →' },
        },
      ],
    };
  }
  if (/add.*card|create.*card/i.test(lower)) {
    return {
      summary: 'Added feature card (Offline Engine)',
      spokenReply: 'Added a feature card onto the active screen.',
      actions: [
        {
          type: 'add_element',
          payload: {
            type: 'card',
            name: 'Studio Card',
            text: 'New Feature Card',
            subtitle: 'Generated offline and ready to customize.',
          },
        },
      ],
    };
  }
  const resolvedTheme = resolveThemeFromPrompt(cmd);
  if (resolvedTheme) {
    return {
      summary: `Applied "${resolvedTheme.name}" theme`,
      spokenReply: `Applied the ${resolvedTheme.name} theme to your design.`,
      actions: [{ type: 'apply_theme', payload: { theme: resolvedTheme.id, prompt: cmd } }],
    };
  }

  // Never pretend a mutation happened when no concrete change was matched!
  return {
    summary: 'No matching UI change detected',
    spokenReply: 'No changes were applied. Please specify the element, color, or style you want to update.',
    actions: [],
  };
}
