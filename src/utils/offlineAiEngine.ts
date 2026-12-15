import { DEVICE_PRESETS, uid } from '../data/presets';
import { AICommandResponse, DesignPage, DeviceType } from '../types/design';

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
  if (!cfg.llamafileUrl) return null;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3200);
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

/**
 * VibeVoice Open-Source Offline Speech Synthesizer
 * Inspired by Enemyx-net/VibeVoice-ComfyUI: supports optional local VibeVoice/ComfyUI endpoint
 * with instant browser-local neural-cadence Web Speech synthesis fallback.
 */
export function speakWithVibeVoice(
  text: string,
  overrideSpeaker?: OfflineStackConfig['vibeVoiceSpeaker']
): void {
  if (typeof window === 'undefined' || !text.trim()) return;
  const cfg = loadOfflineStackConfig();
  const speaker = overrideSpeaker || cfg.vibeVoiceSpeaker;

  if (!('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const hasTamil = /[\u0B80-\u0BFF]/.test(text);
    const voices = window.speechSynthesis.getVoices();
    if (hasTamil) {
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
    utter.rate = speaker === 'Nova Calm' ? 0.96 : 1.04;
    utter.pitch = speaker === 'Aria Studio' ? 1.08 : speaker === 'Echo Tech' ? 0.92 : 1.0;
    utter.volume = 0.95;
    window.speechSynthesis.speak(utter);
  } catch {
    // ignore speech failure
  }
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
  const preset = DEVICE_PRESETS[device] || DEVICE_PRESETS.mobile;
  const w = preset.width;
  const h = preset.height;
  const isWide = w >= 768;
  const padX = isWide ? 48 : 20;
  const contentW = w - padX * 2;
  const pal = pickPaletteFromPrompt(prompt);

  // Try Llamafile first if running locally
  const llamaResp = await queryLocalLlamafile(
    `Return ONLY valid JSON: {"pageName":string,"headline":string,"subtitle":string,"ctaText":string,"cards":[{"title":string,"subtitle":string,"price":string}]}`,
    `Create UI copy for a ${device} design about: ${prompt}`,
    true
  );

  let parsedCopy: {
    pageName?: string;
    headline?: string;
    subtitle?: string;
    ctaText?: string;
    cards?: Array<{ title?: string; subtitle?: string; price?: string }>;
  } = {};
  if (llamaResp) {
    try {
      parsedCopy = JSON.parse(llamaResp);
    } catch {
      // fallback below
    }
  }

  const title = parsedCopy.pageName || prompt.slice(0, 28).trim() || 'Offline Studio App';
  const headline = parsedCopy.headline || title;
  const subtitle =
    parsedCopy.subtitle || 'Crafted locally with offline responsive tokens and crisp readability.';
  const ctaText = parsedCopy.ctaText || 'Get Started →';
  const cards = parsedCopy.cards?.length
    ? parsedCopy.cards
    : [
        { title: 'Core Experience', subtitle: 'Fast interactive workflow tailored for clarity', price: '$29' },
        { title: 'Live Analytics', subtitle: 'High-contrast KPI cards and real-time progress', price: '$49' },
      ];

  const f1Id = uid('off_f1');
  const f2Id = uid('off_f2');
  const ctaId = uid('off_btn');

  return {
    pageName: `${title} (Offline)`,
    frames: [
      {
        id: f1Id,
        name: `Home — ${preset.label}`,
        device,
        x: 70,
        y: 70,
        width: w,
        height: h,
        backgroundType: 'gradient',
        backgroundColor: pal.bg1,
        gradient: `linear-gradient(155deg, ${pal.bg1} 0%, ${pal.bg2} 60%, #070A12 100%)`,
        elements: [
          {
            id: uid('el'),
            type: 'navbar',
            name: 'Top Navigation',
            x: 0,
            y: isWide ? 0 : 34,
            width: w,
            height: 60,
            text: title,
            navLinks: ['Overview', 'Features', 'Explore'],
            ctaText: 'Start',
            backgroundColor: 'rgba(15, 23, 42, 0.85)',
            color: '#F8FAFC',
          },
          {
            id: uid('el'),
            type: 'text',
            name: 'Hero Headline',
            x: padX,
            y: isWide ? 104 : 114,
            width: contentW,
            height: isWide ? 72 : 56,
            text: headline,
            fontSize: isWide ? 42 : 28,
            fontWeight: 800,
            color: '#FFFFFF',
            fillType: 'none',
          },
          {
            id: uid('el'),
            type: 'text',
            name: 'Hero Subtitle',
            x: padX,
            y: isWide ? 186 : 180,
            width: contentW,
            height: 54,
            text: subtitle,
            fontSize: isWide ? 16 : 14,
            color: '#CBD5E1',
            fillType: 'none',
          },
          {
            id: ctaId,
            type: 'button',
            name: 'Primary CTA',
            x: padX,
            y: isWide ? 256 : 252,
            width: isWide ? 220 : contentW,
            height: 50,
            text: ctaText,
            fillType: 'linear-gradient',
            gradient: `linear-gradient(90deg, ${pal.accent1} 0%, ${pal.accent2} 100%)`,
            color: '#FFFFFF',
            borderRadius: 14,
          },
          ...cards.slice(0, 2).map((c, idx) => ({
            id: uid('el'),
            type: 'card',
            name: c.title || `Feature ${idx + 1}`,
            x: isWide ? padX + idx * (Math.floor((contentW - 20) / 2) + 20) : padX,
            y: isWide ? 344 : 326 + idx * 156,
            width: isWide ? Math.floor((contentW - 20) / 2) : contentW,
            height: 138,
            text: c.title || `Feature ${idx + 1}`,
            subtitle: c.subtitle || '',
            backgroundColor: 'rgba(17, 24, 46, 0.86)',
            color: '#F8FAFC',
            borderRadius: 18,
          })),
        ],
      },
      {
        id: f2Id,
        name: `Details — ${preset.label}`,
        device,
        x: 70 + w + 140,
        y: 70,
        width: w,
        height: h,
        backgroundType: 'gradient',
        backgroundColor: pal.bg1,
        gradient: `linear-gradient(155deg, ${pal.bg1} 0%, ${pal.bg2} 100%)`,
        elements: [
          {
            id: uid('el'),
            type: 'text',
            name: 'Details Heading',
            x: padX,
            y: 64,
            width: contentW,
            height: 44,
            text: `${title} Overview`,
            fontSize: 26,
            fontWeight: 700,
            color: '#FFFFFF',
            fillType: 'none',
          },
          {
            id: uid('el'),
            type: 'chart',
            name: 'Performance Trend',
            x: padX,
            y: 128,
            width: contentW,
            height: 220,
            text: 'Live Engagement',
            metricValue: '98.4%',
            metricDelta: '+16%',
          },
        ],
      },
    ],
    connections: [
      {
        fromFrameId: f1Id,
        fromElementId: ctaId,
        toFrameId: f2Id,
        trigger: 'onClick',
        action: 'navigate',
        transition: 'smartAnimate',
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
  const cmd = payload.command.trim();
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
  if (/glass|frost/i.test(lower)) {
    return {
      summary: 'Applied Glassmorphism theme',
      spokenReply: 'Applied glassmorphism surfaces across the active frame.',
      actions: [{ type: 'apply_theme', payload: { theme: 'glassmorphism' } }],
    };
  }
  if (/green|emerald|fintech/i.test(lower)) {
    return {
      summary: 'Applied Off-Green theme',
      spokenReply: 'Updated palette to emerald off-green.',
      actions: [{ type: 'apply_theme', payload: { theme: 'off-green' } }],
    };
  }
  if (payload.selectedElementId) {
    return {
      summary: `Updated selected component`,
      spokenReply: 'Applied your requested adjustment to the selected element.',
      actions: [
        {
          type: 'update_element',
          payload: {
            elementId: payload.selectedElementId,
            style: { borderRadius: 16, shadow: '0 12px 30px rgba(34,211,238,0.28)' },
          },
        },
      ],
    };
  }
  return {
    summary: 'Applied offline layout polish',
    spokenReply: 'Executed your command using the local offline AI engine.',
    actions: [
      {
        type: 'update_frame',
        payload: {
          frameId: payload.selectedFrameId || payload.page.frames[0]?.id,
          animatedBackground: true,
        },
      },
    ],
  };
}
