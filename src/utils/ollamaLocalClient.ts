export type ActiveAIEngine = 'gemini' | 'ollama';

export interface OllamaModelInfo {
  name: string;
  size?: number;
  modified_at?: string;
}

export interface AISettingsPrefs {
  engine: ActiveAIEngine;
  ollamaUrl: string;
  ollamaModel: string;
  offlineVoiceEnabled: boolean;
  offlineVoiceLang: 'en-US' | 'ta-IN';
  offlineVoiceRate: number;
  offlineVoicePitch: number;
}

const PREFS_KEY = 'designx_ai_engine_prefs_v1';

export const DEFAULT_AI_PREFS: AISettingsPrefs = {
  engine: 'gemini',
  ollamaUrl: 'http://localhost:11434',
  ollamaModel: '',
  offlineVoiceEnabled: true,
  offlineVoiceLang: 'ta-IN',
  offlineVoiceRate: 1.0,
  offlineVoicePitch: 1.0,
};

export function loadAISettingsPrefs(): AISettingsPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return { ...DEFAULT_AI_PREFS };
    const parsed = JSON.parse(raw) as Partial<AISettingsPrefs>;
    return {
      engine: parsed.engine === 'ollama' ? 'ollama' : 'gemini',
      ollamaUrl: typeof parsed.ollamaUrl === 'string' && parsed.ollamaUrl.trim()
        ? parsed.ollamaUrl.replace(/\/+$/, '')
        : DEFAULT_AI_PREFS.ollamaUrl,
      ollamaModel: typeof parsed.ollamaModel === 'string' ? parsed.ollamaModel : '',
      offlineVoiceEnabled: typeof parsed.offlineVoiceEnabled === 'boolean' ? parsed.offlineVoiceEnabled : true,
      offlineVoiceLang: parsed.offlineVoiceLang === 'en-US' ? 'en-US' : 'ta-IN',
      offlineVoiceRate: typeof parsed.offlineVoiceRate === 'number' ? Math.max(0.6, Math.min(1.6, parsed.offlineVoiceRate)) : 1.0,
      offlineVoicePitch: typeof parsed.offlineVoicePitch === 'number' ? Math.max(0.6, Math.min(1.5, parsed.offlineVoicePitch)) : 1.0,
    };
  } catch {
    return { ...DEFAULT_AI_PREFS };
  }
}

export function saveAISettingsPrefs(next: AISettingsPrefs): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}

export interface OllamaDetectResult {
  connected: boolean;
  url: string;
  models: OllamaModelInfo[];
  recommendedModel: string;
  error?: string;
}

/**
 * Probes locally installed Ollama daemon at http://localhost:11434 (or custom URL).
 * Returns installed models list if reachable, or graceful offline hint if missing/stopped.
 */
export async function detectLocalOllama(baseUrl = 'http://localhost:11434'): Promise<OllamaDetectResult> {
  const cleanUrl = (baseUrl || 'http://localhost:11434').replace(/\/+$/, '');
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 3200);

  try {
    const resp = await fetch(`${cleanUrl}/api/tags`, {
      method: 'GET',
      signal: controller.signal,
    });
    if (!resp.ok) {
      return {
        connected: false,
        url: cleanUrl,
        models: [],
        recommendedModel: '',
        error: `Ollama responded with HTTP ${resp.status}.`,
      };
    }
    const data = (await resp.json()) as { models?: OllamaModelInfo[] };
    const models = Array.isArray(data.models) ? data.models : [];
    const recommendedModel = models[0]?.name || '';
    return {
      connected: true,
      url: cleanUrl,
      models,
      recommendedModel,
    };
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'AbortError';
    return {
      connected: false,
      url: cleanUrl,
      models: [],
      recommendedModel: '',
      error: isTimeout
        ? 'Connection timed out. Make sure Ollama is installed and running locally.'
        : 'Ollama not detected on this computer. Download & run Ollama, then click Re-detect.',
    };
  } finally {
    window.clearTimeout(timeout);
  }
}

/**
 * Sends a chat/voice prompt directly to the user's local Ollama instance (100% offline!).
 */
export async function chatWithLocalOllama(
  prompt: string,
  opts: {
    baseUrl?: string;
    model?: string;
    lang?: 'en-US' | 'ta-IN';
    history?: Array<{ role: 'user' | 'assistant'; text: string }>;
  } = {}
): Promise<{ ok: boolean; reply: string; error?: string }> {
  const prefs = loadAISettingsPrefs();
  const baseUrl = (opts.baseUrl || prefs.ollamaUrl || 'http://localhost:11434').replace(/\/+$/, '');
  const model = opts.model || prefs.ollamaModel || 'llama3.2';
  const lang = opts.lang || prefs.offlineVoiceLang || 'en-US';

  const systemPrompt =
    lang === 'ta-IN'
      ? 'நீங்கள் DesignX AI உதவியாளர் (Offline Local Ollama Voice Assistant). சுருக்கமாக, தெளிவாக, இயல்பான தமிழில் பதிலளிக்கவும்.'
      : 'You are DesignX AI, a concise offline local voice and UI design assistant running on Ollama. Keep spoken replies short (1-2 clear sentences).';

  const messages = [
    { role: 'system', content: systemPrompt },
    ...(opts.history || []).slice(-6).map((h) => ({ role: h.role, content: h.text })),
    { role: 'user', content: prompt },
  ];

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 28000);

  try {
    const resp = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        model,
        messages,
        stream: false,
      }),
    });

    if (!resp.ok) {
      return {
        ok: false,
        reply: '',
        error: `Ollama HTTP ${resp.status}. Make sure model "${model}" is pulled.`,
      };
    }
    const data = (await resp.json()) as { message?: { content?: string }; response?: string };
    const text = (data.message?.content || data.response || '').trim();
    return {
      ok: Boolean(text),
      reply: text || 'Ollama responded with empty text.',
    };
  } catch (err) {
    return {
      ok: false,
      reply: '',
      error: err instanceof Error ? err.message : 'Failed to communicate with local Ollama.',
    };
  } finally {
    window.clearTimeout(timeout);
  }
}

/**
 * Pure Offline Local Voice Synthesis using the OS/browser speechSynthesis voices.
 * Zero network or API key required — pairs seamlessly with local Ollama!
 */
export function speakOfflineLocalVoice(
  text: string,
  opts: {
    lang?: 'en-US' | 'ta-IN';
    rate?: number;
    pitch?: number;
    onStart?: () => void;
    onEnd?: () => void;
  } = {}
): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text.trim()) {
    return false;
  }
  const prefs = loadAISettingsPrefs();
  const lang = opts.lang || prefs.offlineVoiceLang || 'en-US';
  const rate = opts.rate ?? prefs.offlineVoiceRate ?? 1.0;
  const pitch = opts.pitch ?? prefs.offlineVoicePitch ?? 1.0;

  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang;
    utter.rate = rate;
    utter.pitch = pitch;

    const voices = window.speechSynthesis.getVoices();
    const langPrefix = lang.split('-')[0].toLowerCase();
    const matched =
      voices.find((v) => v.lang.toLowerCase() === lang.toLowerCase()) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix)) ||
      voices.find((v) => v.localService);
    if (matched) {
      utter.voice = matched;
    }

    if (opts.onStart) utter.onstart = opts.onStart;
    if (opts.onEnd) {
      utter.onend = opts.onEnd;
      utter.onerror = opts.onEnd;
    }
    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    if (opts.onEnd) opts.onEnd();
    return false;
  }
}

export function stopOfflineLocalVoice(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

export function formatModelSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  const gb = bytes / (1024 * 1024 * 1024);
  if (gb >= 1) return `${gb.toFixed(1)} GB`;
  return `${Math.round(bytes / (1024 * 1024))} MB`;
}
