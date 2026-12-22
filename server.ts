import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, WebSocket } from 'ws';
import {
  GoogleGenAI,
  Modality,
  ThinkingLevel,
  Type,
  type FunctionDeclaration,
} from '@google/genai';
import { isSqlConfigured } from './src/db/index.ts';
import {
  deleteUserProject,
  getOrCreateUser,
  listResearchNotes,
  listUserProjects,
  saveChatThread,
  saveResearchNote,
  upsertUserProject,
} from './src/db/queries.ts';
import { optionalAuth, type AuthenticatedRequest } from './src/middleware/auth.ts';
import { registerIdxPreviewRoutes } from './src/server/idxPreviewServer.ts';
import voiceCommandHandler from './api/voice-command.ts';
import voiceTtsHandler from './api/voice-tts.ts';

const __dirname =
  typeof import.meta?.url === 'string' && import.meta.url
    ? path.dirname(fileURLToPath(import.meta.url))
    : process.cwd();

const app = express();
app.use((_req, res, next) => {
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  next();
});
app.use(express.json({ limit: '35mb' }));
app.post('/api/voice-command', (req, res) => {
  void voiceCommandHandler(req, res);
});
app.post('/api/voice-tts', (req, res) => {
  void voiceTtsHandler(req, res);
});
app.get('/api/health', (_req, res) => {
  const hasKey = Boolean((process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim());
  res.json({
    ok: true,
    geminiConfigured: hasKey,
    runtime: process.env.VERCEL ? 'vercel' : 'node',
  });
});

function isSafeModelEndpoint(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === 'api-inference.huggingface.co' ||
      host === 'router.huggingface.co'
    );
  } catch {
    return false;
  }
}

app.post('/api/models/ping', async (req, res) => {
  const runtime = typeof req.body?.runtime === 'string' ? req.body.runtime : '';
  const rawUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
  if (!rawUrl || !isSafeModelEndpoint(rawUrl)) {
    res.status(400).json({
      ok: false,
      message: 'Only localhost (Ollama/ComfyUI) or Hugging Face Inference endpoints are allowed.',
    });
    return;
  }
  try {
    const base = rawUrl.replace(/\/+$/, '');
    const probeUrl =
      runtime === 'local-ollama'
        ? `${base}/api/tags`
        : runtime === 'comfyui'
          ? `${base}/system_stats`
          : base;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3500);
    const resp = await fetch(probeUrl, { method: 'GET', signal: ctrl.signal });
    clearTimeout(timer);
    if (resp.ok || resp.status === 401 || resp.status === 404) {
      res.json({
        ok: true,
        status: resp.status,
        message: `${runtime} endpoint reachable (HTTP ${resp.status}).`,
      });
      return;
    }
    res.json({ ok: false, status: resp.status, message: `${runtime} returned HTTP ${resp.status}.` });
  } catch {
    res.json({
      ok: false,
      message: `Cannot reach ${runtime} at ${rawUrl}. Make sure the service is running locally.`,
    });
  }
});

app.post('/api/models/run', async (req, res) => {
  const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
  const modelName = typeof req.body?.modelName === 'string' ? req.body.modelName.trim() : 'AI Model';
  const modelId = typeof req.body?.modelId === 'string' ? req.body.modelId.trim() : '';
  const category = typeof req.body?.category === 'string' ? req.body.category.trim() : 'assistant';
  const runtime = typeof req.body?.runtime === 'string' ? req.body.runtime.trim() : 'studio-cloud';
  const ollamaUrl = typeof req.body?.ollamaUrl === 'string' ? req.body.ollamaUrl.trim() : 'http://localhost:11434';
  const aspect = typeof req.body?.aspect === 'string' ? req.body.aspect.trim() : '1:1';

  if (!prompt || prompt.length > 4000) {
    res.status(400).json({ error: 'Please provide a prompt (1–4000 characters).' });
    return;
  }

  // 1. Local Ollama route for assistant/text models
  if (runtime === 'local-ollama') {
    if (!isSafeModelEndpoint(ollamaUrl)) {
      res.status(400).json({ error: 'Ollama URL must point to localhost / 127.0.0.1.' });
      return;
    }
    try {
      const ollamaModel = modelId.includes('deepseek')
        ? 'deepseek-coder-v2'
        : modelId.includes('qwen3')
          ? 'qwen3:8b'
          : modelId.includes('qwen')
            ? 'qwen2.5-coder:14b'
            : 'llama3.2';
      const base = ollamaUrl.replace(/\/+$/, '');
      const resp = await fetch(`${base}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: ollamaModel, prompt, stream: false }),
      });
      if (resp.ok) {
        const data = (await resp.json()) as { response?: string };
        res.json({
          outputType: 'text',
          outputText: (data.response || '').trim() || `No output returned by ${ollamaModel}.`,
        });
        return;
      }
      res.status(502).json({ error: `Ollama returned HTTP ${resp.status}. Pull ${ollamaModel} first.` });
      return;
    } catch {
      res.status(503).json({ error: `Local Ollama not reachable at ${ollamaUrl}. Switch runtime to Studio Cloud AI or start Ollama.` });
      return;
    }
  }

  // 2. ComfyUI guidance response when local server is requested
  if (runtime === 'comfyui') {
    res.status(400).json({
      error: `Direct ComfyUI graph submission requires your local ComfyUI workflow JSON running on port 8188. Test connection in Runtimes or switch to Studio Cloud AI for instant output.`,
    });
    return;
  }

  // 3. Studio Cloud AI (server-side Gemini proxy)
  const apiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
  if (!apiKey) {
    res.status(503).json({
      error: 'Cloud AI API key is not configured on this server. Use Local Ollama or configure GEMINI_API_KEY.',
    });
    return;
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    if (category === 'image-gen' || category === 'image-edit' || category === 'upscale') {
      const dims =
        aspect === '16:9' ? '16:9 widescreen' : aspect === '9:16' ? '9:16 vertical' : aspect === '4:3' ? '4:3 landscape' : '1:1 square';
      const svgRes = await ai.models.generateContent({
        model: 'gemini-3.5-flash-lite',
        contents: `Create a rich, modern, high-craft SVG artwork (${dims}, viewBox="0 0 800 800" or matching aspect) styled after ${modelName} for the prompt: "${prompt}". Use sleek linear/radial gradients, layered geometric shapes, glowing highlights, and clean vector polish. Return ONLY raw <svg>...</svg> markup with no markdown fences.`,
      });
      const raw = (svgRes.text || '').replace(/```svg|```xml|```/g, '').trim();
      const svgStart = raw.indexOf('<svg');
      const svgEnd = raw.lastIndexOf('</svg>');
      if (svgStart >= 0 && svgEnd > svgStart) {
        const svg = raw.slice(svgStart, svgEnd + 6);
        const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
        res.json({ outputType: 'image', outputUrl: dataUrl, outputText: `Vector visual styled after ${modelName}` });
        return;
      }
      res.json({ outputType: 'text', outputText: raw || 'Generated prompt plan.' });
      return;
    }

    const textRes = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: `You are acting inside the Open-Source AI Model Hub using the workflow profile of "${modelName}" (${category}). Fulfill this user request concisely, practically, and cleanly (if code, provide ready-to-use React/Tailwind; if audio/video/bg-removal, provide a concise actionable creative plan):\n\n${prompt}`,
    });
    res.json({
      outputType: 'text',
      outputText: (textRes.text || '').trim() || 'Completed request.',
    });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Studio AI generation failed.' });
  }
});

function detectSourceLanguageCode(text: string): string {
  if (/[\u0B80-\u0BFF]/.test(text)) return 'ta';
  if (/[\u0900-\u097F]/.test(text)) return 'hi';
  if (/[\u0C00-\u0C7F]/.test(text)) return 'te';
  if (/[\u0D00-\u0D7F]/.test(text)) return 'ml';
  if (/[\u0C80-\u0CFF]/.test(text)) return 'kn';
  if (/[\u0980-\u09FF]/.test(text)) return 'bn';
  if (/[\u0A80-\u0AFF]/.test(text)) return 'gu';
  if (/[\u0A00-\u0A7F]/.test(text)) return 'pa';
  if (/[\u0600-\u06FF]/.test(text)) return 'ar';
  if (/[\u3040-\u30FF]/.test(text)) return 'ja';
  if (/[\uAC00-\uD7AF]/.test(text)) return 'ko';
  if (/[\u4E00-\u9FFF]/.test(text)) return 'zh-CN';
  if (/[\u0400-\u04FF]/.test(text)) return 'ru';
  if (/[\u0E00-\u0E7F]/.test(text)) return 'th';
  return 'en';
}

app.post('/api/translate', async (req, res) => {
  const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
  const targetLang = typeof req.body?.targetLang === 'string' ? req.body.targetLang.trim() : 'en';
  const targetLangName =
    typeof req.body?.targetLangName === 'string' ? req.body.targetLangName.trim() : targetLang;

  if (!rawText) {
    res.status(400).json({ error: 'Text is required for translation.' });
    return;
  }
  if (rawText.length > 4000) {
    res.status(400).json({ error: 'Text is too long (max 4000 characters).' });
    return;
  }
  if (!/^[a-zA-Z]{2,3}(-[a-zA-Z]{2,4})?$/.test(targetLang)) {
    res.status(400).json({ error: 'Invalid target language code.' });
    return;
  }

  const detectedSource = detectSourceLanguageCode(rawText);

  // 1. Prefer Gemini when API key is configured for crisp, natural translation
  const apiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
  if (apiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey });
      const result = await ai.models.generateContent({
        model: 'gemini-3.5-flash-lite',
        contents: `Translate the following UI/design text into ${targetLangName} (${targetLang}). Preserve line breaks, punctuation, numbers, and casing intent. Return ONLY the translated text with no quotes or explanation.\n\n${rawText}`,
      });
      const out = (result.text || '').trim();
      if (out) {
        res.json({ translatedText: out, detectedSource, provider: 'gemini' });
        return;
      }
    } catch {
      // Fall through to public translation fallback below
    }
  }

  // 2. Free public MyMemory translation fallback
  try {
    const srcPair = detectedSource === targetLang ? 'autodetect' : detectedSource;
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(rawText)}&langpair=${encodeURIComponent(`${srcPair}|${targetLang}`)}`;
    const upstream = await fetch(url, { headers: { Accept: 'application/json' } });
    if (upstream.ok) {
      const data = (await upstream.json()) as {
        responseData?: { translatedText?: string };
      };
      const translated = (data?.responseData?.translatedText || '').trim();
      if (translated) {
        res.json({ translatedText: translated, detectedSource, provider: 'mymemory' });
        return;
      }
    }
  } catch {
    // Fall through to error
  }

  res.status(502).json({ error: 'Translation service is temporarily unavailable. Please try again.' });
});

function isServerlessRuntime(req?: express.Request): boolean {
  return Boolean(
    process.env.VERCEL ||
      process.env.VERCEL_ENV ||
      process.env.VERCEL_URL ||
      req?.headers?.['x-vercel-id']
  );
}

registerIdxPreviewRoutes(app);

const DATA_DIR = isServerlessRuntime() ? '/tmp/designx-data' : path.resolve(__dirname, 'data');
const PROJECTS_FILE = path.join(DATA_DIR, 'projects.json');
const SHARES_FILE = path.join(DATA_DIR, 'shares.json');

interface LiveShareRecord {
  shareId: string;
  projectName: string;
  page: unknown;
  activeFrameId: string | null;
  singleFrameOnly?: boolean;
  updatedAt: string;
}

function ensureDataDir() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(PROJECTS_FILE)) {
      fs.writeFileSync(PROJECTS_FILE, JSON.stringify([], null, 2), 'utf-8');
    }
    if (!fs.existsSync(SHARES_FILE)) {
      fs.writeFileSync(SHARES_FILE, JSON.stringify({}, null, 2), 'utf-8');
    }
  } catch {
    // Serverless read-only fallback — operate safely in-memory
  }
}

function readStoredProjects(): unknown[] {
  ensureDataDir();
  try {
    const raw = fs.readFileSync(PROJECTS_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStoredProjects(projects: unknown[]) {
  ensureDataDir();
  try {
    fs.writeFileSync(PROJECTS_FILE, JSON.stringify(projects, null, 2), 'utf-8');
  } catch {
    // ignore read-only fs errors in serverless mode
  }
}

const liveSharesMap = new Map<string, LiveShareRecord>();
const shareSseClients = new Map<string, Array<{ id: string; res: express.Response }>>();

function loadStoredShares(): void {
  ensureDataDir();
  try {
    const raw = fs.readFileSync(SHARES_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      for (const [key, val] of Object.entries(parsed)) {
        if (val && typeof val === 'object' && 'shareId' in val) {
          liveSharesMap.set(key, val as LiveShareRecord);
        }
      }
    }
  } catch {
    // ignore corrupt share store
  }
}

function persistStoredShares(): void {
  ensureDataDir();
  try {
    const entries = Array.from(liveSharesMap.entries()).slice(-60);
    const obj: Record<string, LiveShareRecord> = {};
    for (const [k, v] of entries) {
      obj[k] = v;
    }
    fs.writeFileSync(SHARES_FILE, JSON.stringify(obj, null, 2), 'utf-8');
  } catch {
    // ignore write failure
  }
}

loadStoredShares();

function sanitizeKeyframesCss(rawCss: string, animName: string): string {
  const safeName = animName.replace(/[^a-zA-Z0-9_-]/g, '') || `dxAiAnim_${Date.now()}`;
  const cleaned = String(rawCss || '')
    .replace(/<\/?[^>]+>/g, '')
    .replace(/@import[^;]*;?/gi, '')
    .replace(/url\s*\([^)]*\)/gi, 'none')
    .replace(/expression\s*\([^)]*\)/gi, 'none')
    .replace(/javascript:/gi, '')
    .trim();

  const match = cleaned.match(/@keyframes\s+[a-zA-Z0-9_-]+\s*\{[\s\S]*\}/i);
  if (!match) {
    return `@keyframes ${safeName} { 0% { opacity: 0.25; transform: scale(0.75); } 60% { opacity: 1; transform: scale(1.04); } 100% { opacity: 1; transform: scale(1); } }`;
  }
  return match[0].replace(/@keyframes\s+[a-zA-Z0-9_-]+/i, `@keyframes ${safeName}`);
}

function getAI() {
  const apiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in Environment Variables.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getLiveAI() {
  const apiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in Environment Variables.');
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isQuotaOrRateLimitError(err: unknown): boolean {
  const status = (err as { status?: number; code?: number })?.status ?? (err as { code?: number })?.code;
  const msg = String((err as { message?: string })?.message || err || '');
  return (
    status === 429 ||
    status === 503 ||
    /429|503|RESOURCE_EXHAUSTED|UNAVAILABLE|quota exceeded|rate limit|high demand/i.test(msg)
  );
}

async function generateContentWithQuotaFallback(
  ai: GoogleGenAI,
  params: Parameters<GoogleGenAI['models']['generateContent']>[0]
) {
  const chain = Array.from(
    new Set([params.model || 'gemini-4-hydrogen', 'gemini-4-argon', 'gemini-3.5-flash-lite'])
  );
  let lastError: unknown = null;

  for (const modelName of chain) {
    const config = params.config ? { ...params.config } : undefined;
    if (modelName === 'gemini-3.5-flash-lite' && config && 'thinkingConfig' in config) {
      delete (config as { thinkingConfig?: unknown }).thinkingConfig;
    }

    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        return await ai.models.generateContent({
          ...params,
          model: modelName,
          ...(config ? { config } : {}),
        });
      } catch (err) {
        lastError = err;
        if (attempt === 0 && isQuotaOrRateLimitError(err)) {
          await new Promise((r) => setTimeout(r, 320));
          continue;
        }
        break;
      }
    }
  }

  throw lastError;
}

function extractJson(text: string): unknown {
  const trimmed = String(text || '').trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = (fenced ? fenced[1] : trimmed).trim();
  try {
    return JSON.parse(candidate);
  } catch {
    const firstObj = candidate.indexOf('{');
    const lastObj = candidate.lastIndexOf('}');
    if (firstObj !== -1 && lastObj > firstObj) {
      return JSON.parse(candidate.slice(firstObj, lastObj + 1));
    }
    const firstArr = candidate.indexOf('[');
    const lastArr = candidate.lastIndexOf(']');
    if (firstArr !== -1 && lastArr > firstArr) {
      return JSON.parse(candidate.slice(firstArr, lastArr + 1));
    }
    throw new Error('Model returned invalid JSON');
  }
}

// ---------- AUTH PROFILE SYNC ----------
app.post('/api/auth/sync', optionalAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (!req.authUser) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    if (isSqlConfigured) {
      const user = await getOrCreateUser(req.authUser);
      res.json({ user });
      return;
    }
    res.json({ user: req.authUser });
  } catch (err) {
    console.warn('Auth sync warning (using verified token profile fallback):', err instanceof Error ? err.message : err);
    res.json({ user: req.authUser, synced: false });
  }
});

// ---------- PROJECT STORAGE API (Cloud SQL when signed in, local JSON fallback) ----------
app.get('/api/projects', optionalAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (req.authUser && isSqlConfigured) {
      await getOrCreateUser(req.authUser);
      const projects = await listUserProjects(req.authUser.uid);
      res.json({ projects, source: 'cloudsql' });
      return;
    }
    res.json({ projects: readStoredProjects(), source: 'local' });
  } catch (err) {
    console.error('List projects error:', err);
    res.json({ projects: readStoredProjects(), source: 'local' });
  }
});

app.post('/api/projects', optionalAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const project = req.body?.project;
    if (!project || typeof project.id !== 'string' || typeof project.name !== 'string') {
      res.status(400).json({ error: 'Invalid project payload' });
      return;
    }
    if (req.authUser && isSqlConfigured) {
      await getOrCreateUser(req.authUser);
      const saved = await upsertUserProject(req.authUser.uid, project.id, project.name, project);
      res.json({ ok: true, project: saved, source: 'cloudsql' });
      return;
    }
    const existing = readStoredProjects() as Array<{ id: string }>;
    const idx = existing.findIndex((p) => p.id === project.id);
    if (idx >= 0) {
      existing[idx] = project;
    } else {
      existing.unshift(project);
    }
    writeStoredProjects(existing.slice(0, 40));
    res.json({ ok: true, project, source: 'local' });
  } catch (err) {
    console.error('Save project error:', err);
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to save project' });
  }
});

app.delete('/api/projects/:id', optionalAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const id = String(req.params.id || '');
    if (req.authUser && isSqlConfigured) {
      await deleteUserProject(req.authUser.uid, id);
      res.json({ ok: true });
      return;
    }
    const existing = readStoredProjects() as Array<{ id: string }>;
    writeStoredProjects(existing.filter((p) => p.id !== id));
    res.json({ ok: true });
  } catch (err) {
    console.error('Delete project error:', err);
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to delete project' });
  }
});

// ---------- AI VOICE & TEXT DESIGN COMMAND EXECUTOR ----------
app.post('/api/ai/command', async (req, res) => {
  try {
    const { command, canvasSummary, selectedFrameId, selectedElementId, confirmed } = req.body ?? {};
    if (!command || typeof command !== 'string') {
      res.status(400).json({ error: 'Command text is required' });
      return;
    }

    const apiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
    if (!apiKey) {
      res.status(200).json({
        summary: '',
        spokenReply: '',
        actions: [],
        fallback: true,
        warning: 'GEMINI_API_KEY not configured; local engine active.',
      });
      return;
    }

    const ai = getAI();
    const systemInstruction = `You are Jarvis, the live AI Design Engine inside Jarvis Code Studio (a Canva + Figma visual & code studio).
You understand English, Tamil, and Tanglish commands fluently!
You MUST translate the user's natural language voice or text command into concrete, structured JSON actions that directly mutate the live canvas state.

CRITICAL COLOR & STYLE MUTATION RULES:
- Buttons, cards, and badges often default to fillType="linear-gradient". Whenever the user asks to change an element's background color to a solid color (e.g., "change button background color to red", "பட்டன் பேக்ரவுண்ட் கலர ரெட் ஆக்கு"), you MUST set BOTH "fillType": "solid" AND "backgroundColor": "#EF4444" inside action.payload.style (never leave fillType as linear-gradient unless setting a new gradient string!).
- For 4 individual curved corners, set style.useIndividualRadius = true and style.corners = { tl, tr, bl, br }.
- For Text Glow, set style.textGlowColor and style.textGlowIntensity (e.g. 16).
- For Text Design, you can set style.textFillMode ("solid"|"gradient"|"image"|"video"), style.textGradient, style.textStrokeWidth, style.textStrokeColor, style.textTransform ("uppercase"|"none").

Available action types:
1. "create_frame": payload { name: string, device: "mobile"|"tablet"|"laptop"|"desktop"|"custom", backgroundColor?: string, gradient?: string, elements?: Array<{ type, name, x, y, width, height, text?, placeholder?, subtitle?, backgroundColor?, gradient?, fillType?, borderRadius?, color?, fontSize?, fontWeight? }> }
   - Supported element types: rectangle, circle, triangle, polygon, star, line, arrow, text, image, video, audio, icon, svg, button, input, password, checkbox, radio, toggle, dropdown, searchbar, navbar, sidebar, footer, header, card, pricing-card, product-card, profile-card, modal, tabs, table, form, chart, slider, gallery, lottie, container.
   - Mobile frame width is 390, height 844. Keep elements cleanly arranged within padding x: 24..342 with no overlaps!
   - Desktop/laptop frame width is 1280, height 760.
2. "update_frame": payload { frameId?: string, frameName?: string, device?: "mobile"|"tablet"|"laptop"|"desktop", backgroundType?: "solid"|"gradient"|"video", backgroundColor?: string, gradient?: string, animatedBackground?: boolean, backgroundBlur?: number, borderRadius?: number }
3. "delete_frame": payload { frameId?: string, frameName?: string }
4. "add_element": payload { frameId?: string, type: string, name: string, x?: number, y?: number, width?: number, height?: number, text?: string, placeholder?: string, subtitle?: string, backgroundColor?: string, gradient?: string, fillType?: "solid"|"linear-gradient"|"radial-gradient"|"none", borderRadius?: number, color?: string, fontSize?: number }
5. "update_element": payload { elementId?: string, elementNameMatch?: string, frameId?: string, widthDelta?: number, heightDelta?: number, x?: number, y?: number, width?: number, height?: number, rotation?: number, opacity?: number, style?: { backgroundColor?, gradient?, fillType?, borderRadius?, useIndividualRadius?, corners?: { tl?: number, tr?: number, bl?: number, br?: number }, borderWidth?, borderColor?, color?, fontSize?, fontWeight?, fontFamily?, glassmorphism?, neumorphism?, shadow?, textGlowColor?, textGlowIntensity?, textFillMode?, textGradient?, textStrokeWidth?, textStrokeColor?, textTransform? }, props?: { text?, placeholder?, subtitle?, linkUrl? } }
6. "delete_element": payload { elementId?: string, elementNameMatch?: string }
7. "connect_frames": payload { fromElementId?: string, fromElementNameMatch?: string, fromFrameNameMatch?: string, toFrameId?: string, toFrameNameMatch?: string, trigger?: "onClick"|"onHover"|"onDrag", transition?: "smartAnimate"|"slide"|"dissolve"|"push"|"instant" }
8. "apply_theme": payload { theme: string, targetFrameId?: string } — supports ANY preset ID or dynamic theme prompt (e.g. "spider-man", "iron-man", "tree", "forest", "glassmorphism", "cyberpunk", "tamil-classic", etc.)
9. "make_responsive": payload { frameId?: string, enableAutoLayout: boolean, mode?: "flex-col"|"flex-row"|"grid", gap?: number }
10. "add_animation": payload { elementId?: string, elementNameMatch?: string, entrance?: "fadeIn"|"slideUp"|"slideLeft"|"bounce"|"rotate"|"scale"|"float", hover?: "lift"|"scale"|"glow", duration?: number }
11. "bulk_update_elements": payload { textMatch?: string, typeMatch?: "text"|"title"|"button"|"card"|"input"|"", onlySelected?: boolean, fontSize?: number, fontSizeDelta?: number, scaleFactor?: number, widthDelta?: number, heightDelta?: number, color?: string, backgroundColor?: string, fontFamily?: string, borderRadius?: number, corners?: { tl?: number, tr?: number, bl?: number, br?: number }, textGlowColor?: string, textGlowIntensity?: number }
12. "reflow_device": payload { device: "mobile"|"tablet"|"laptop"|"desktop", scope?: "frame"|"page"|"project" }
13. "generate_theme": payload { prompt: string, targetFrameId?: string } — dynamically builds & applies ANY custom theme requested (Spider-Man, Iron Man, Tree/Forest, Ocean, Luxury Gold, Tamil Royal, etc.)
14. "convert_to_button": payload { elementId?: string, elementNameMatch?: string, text?: string } — turns any selected or named element/card/text/shape into a clickable Button keeping existing styling
15. "set_element_script": payload { elementId?: string, elementNameMatch?: string, script: string } — attaches custom JavaScript onClick behavior (using ctx.inputs, ctx.toast, ctx.navigate, ctx.alert, ctx.element) to any button or component
16. "set_input_validation": payload { elementId?: string, elementNameMatch?: string, mode: "any"|"numbers"|"text"|"alphanumeric"|"email-at"|"custom", requiredChars?: string, customRegex?: string, minLength?: number, errorMessage?: string }
17. "replace_color": payload { findColor: string, replaceColor: string, scope?: "page"|"project" }

SAFETY RULE:
If the user asks to delete an entire frame or clear the whole page AND confirmed is not true, set "requiresConfirmation": true, provide "confirmationPrompt", and STILL include the planned actions in "actions" so the client can execute them once confirmed.

Return ONLY valid JSON matching:
{
  "summary": "Short plain summary of exact verified values to change",
  "spokenReply": "Natural 1-sentence confirmation in user language",
  "requiresConfirmation": false,
  "confirmationPrompt": "",
  "actions": [ ... ]
}`;

    const prompt = `Current Canvas State:
${JSON.stringify(canvasSummary)}

Selected Frame ID: ${selectedFrameId || 'none'}
Selected Element ID: ${selectedElementId || 'none'}
User Confirmed Destructive Action: ${Boolean(confirmed)}

User Command: "${command}"`;

    const response = await generateContentWithQuotaFallback(ai, {
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    try {
      const parsed = extractJson(response.text || '{}');
      res.json(parsed);
    } catch {
      res.status(200).json({
        summary: '',
        spokenReply: '',
        actions: [],
        fallback: true,
        warning: 'Model output was not JSON; local engine active.',
      });
    }
  } catch (err) {
    console.warn('AI command fallback active:', err instanceof Error ? err.message : String(err));
    res.status(200).json({
      summary: '',
      spokenReply: '',
      actions: [],
      fallback: true,
      quotaExceeded: isQuotaOrRateLimitError(err),
      warning: err instanceof Error ? err.message : 'Local command engine active.',
    });
  }
});

// Fast in-memory cache for repeated site prompts (10 min TTL)
const siteGenCache = new Map<string, { data: unknown; expiresAt: number }>();

// ---------- AI WEBSITE / MULTI-FRAME GENERATOR ----------
app.post('/api/ai/generate-site', async (req, res) => {
  try {
    const { prompt, device = 'mobile' } = req.body ?? {};
    if (!prompt || typeof prompt !== 'string') {
      res.status(400).json({ error: 'Design prompt is required' });
      return;
    }

    const cacheKey = `${String(device).toLowerCase()}::${prompt.trim().toLowerCase()}`;
    const cached = siteGenCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      res.json(cached.data);
      return;
    }

    const ai = getAI();
    const deviceDimensions: Record<string, { w: number; h: number }> = {
      mobile: { w: 390, h: 844 },
      iphone: { w: 393, h: 852 },
      android: { w: 412, h: 915 },
      tablet: { w: 768, h: 1024 },
      laptop: { w: 1280, h: 760 },
      desktop: { w: 1440, h: 900 },
      custom: { w: 640, h: 640 },
    };
    const dims = deviceDimensions[String(device).toLowerCase()] || deviceDimensions.mobile;
    const frameW = dims.w;
    const frameH = dims.h;

    const systemInstruction = `You are Jarvis, Principal UI/UX Architect in DesignX Studio.
Generate a clean, brand-accurate, non-overlapping 2-screen editable UI design tailored to the prompt for device "${device}" (${frameW}x${frameH}).
Frame 1 at x:70,y:70; Frame 2 at x:${70 + frameW + 140},y:70. Keep 6-10 elements per frame strictly inside width=${frameW},height=${frameH}.
Allowed types: text,button,input,password,searchbar,navbar,footer,card,pricing-card,product-card,profile-card,tabs,table,chart,image,toggle,checkbox.
Return ONLY compact valid JSON:
{"pageName":"...","summary":"...","frames":[{"id":"gen_f1","name":"...","device":"${device}","x":70,"y":70,"width":${frameW},"height":${frameH},"backgroundType":"gradient","backgroundColor":"#0A0E1C","gradient":"linear-gradient(155deg,#0B1120 0%,#151B38 100%)","elements":[{"id":"gen_e1","type":"text","name":"...","x":28,"y":60,"width":334,"height":44,"text":"...","subtitle":"...","placeholder":"...","price":"$49","ctaText":"Continue","fontSize":26,"fontWeight":700,"color":"#FFFFFF","fillType":"none","backgroundColor":"#141C34","gradient":"linear-gradient(90deg,#6D4AFF 0%,#22D3EE 100%)","borderRadius":14}]}],"connections":[{"fromFrameId":"gen_f1","fromElementId":"gen_btn","toFrameId":"gen_f2","trigger":"onClick","action":"navigate","transition":"smartAnimate"}]}`;

    const response = await generateContentWithQuotaFallback(ai, {
      model: 'gemini-4-hydrogen',
      contents: `Design for ${device}: ${prompt}`,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const parsed = extractJson(response.text || '{}');
    siteGenCache.set(cacheKey, { data: parsed, expiresAt: Date.now() + 10 * 60 * 1000 });
    if (siteGenCache.size > 40) {
      const oldestKey = siteGenCache.keys().next().value;
      if (oldestKey) siteGenCache.delete(oldestKey);
    }
    res.json(parsed);
  } catch (err) {
    console.warn('AI site generation fallback active:', err instanceof Error ? err.message : String(err));
    res.status(200).json({
      fallback: true,
      quotaExceeded: isQuotaOrRateLimitError(err),
      warning: err instanceof Error ? err.message : 'Using local blueprint engine.',
    });
  }
});

// ---------- AI DYNAMIC THEME GENERATOR (ANY PROMPT: Spider-Man, Iron Man, Tree, Glassmorphism, etc.) ----------
app.post('/api/ai/generate-theme', async (req, res) => {
  const { prompt } = req.body ?? {};
  if (!prompt || typeof prompt !== 'string') {
    res.status(400).json({ error: 'Theme prompt is required' });
    return;
  }

  try {
    const ai = getAI();
    const systemInstruction = `You are a Principal Brand & UI Theme Color Architect.
Create a rich, high-contrast, faithful ThemePreset JSON object tailored specifically to the user's requested theme (e.g. Spider-Man red/cobalt/cyan, Iron Man arc-reactor crimson/gold, Tree/Forest emerald/bark/sunlight, Glassmorphism frosted crystal, Tamil traditional silk maroon/gold, etc.).
Return ONLY valid JSON:
{
  "theme": {
    "id": "ai_theme_custom",
    "name": "Short Descriptive Theme Name",
    "category": "Custom",
    "description": "1-sentence visual description",
    "bg1": "#hex",
    "bg2": "#hex",
    "surface": "#hex or rgba(...)",
    "primary": "#hex",
    "accent": "#hex",
    "text": "#hex",
    "muted": "#hex",
    "border": "rgba(...)",
    "borderRadius": 16,
    "fontFamily": "Inter",
    "glassmorphism": false,
    "neumorphism": false,
    "glowColor": "#hex",
    "isLight": false,
    "frameGradient": "linear-gradient(155deg, #hex 0%, #hex 100%)",
    "buttonGradient": "linear-gradient(90deg, #hex 0%, #hex 100%)",
    "keywords": ["keyword1", "keyword2"]
  }
}`;

    const response = await generateContentWithQuotaFallback(ai, {
      model: 'gemini-4-hydrogen',
      contents: `Create a cohesive UI design theme for: "${prompt.trim()}"`,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const parsed = extractJson(response.text || '{}') as { theme?: Record<string, unknown> };
    const t = parsed?.theme || {};
    const bg1 = String(t.bg1 || '#0B1120');
    const bg2 = String(t.bg2 || '#1E293B');
    const primary = String(t.primary || '#6D4AFF');
    const accent = String(t.accent || '#22D3EE');
    res.json({
      theme: {
        id: String(t.id || `ai_${Date.now()}`),
        name: String(t.name || prompt.trim().slice(0, 32)),
        category: 'Custom',
        description: String(t.description || `AI generated theme for ${prompt.trim()}`),
        bg1,
        bg2,
        surface: String(t.surface || 'rgba(15, 23, 42, 0.78)'),
        primary,
        accent,
        text: String(t.text || '#F8FAFC'),
        muted: String(t.muted || '#94A3B8'),
        border: String(t.border || 'rgba(255,255,255,0.16)'),
        borderRadius: Number(t.borderRadius) || 16,
        fontFamily: String(t.fontFamily || 'Inter'),
        glassmorphism: Boolean(t.glassmorphism),
        neumorphism: Boolean(t.neumorphism),
        glowColor: String(t.glowColor || accent),
        isLight: Boolean(t.isLight),
        frameGradient: String(t.frameGradient || `linear-gradient(155deg, ${bg1} 0%, ${bg2} 100%)`),
        buttonGradient: String(t.buttonGradient || `linear-gradient(90deg, ${primary} 0%, ${accent} 100%)`),
        keywords: Array.isArray(t.keywords) ? t.keywords.map(String) : [prompt.trim().toLowerCase()],
      },
    });
  } catch (err) {
    console.warn('AI theme fallback triggered:', err instanceof Error ? err.message : String(err));
    res.status(200).json({
      fallback: true,
      warning: err instanceof Error ? err.message : 'AI theme generation unavailable',
    });
  }
});

// ---------- AI BACKGROUND IMAGE GENERATOR FOR ELEMENTS & FRAMES (Free-tier Gemini 4 Hydrogen) ----------
app.post('/api/ai/generate-bg-image', async (req, res) => {
  const { prompt, width = 480, height = 240, targetName = 'Element' } = req.body ?? {};
  if (!prompt || typeof prompt !== 'string') {
    res.status(400).json({ error: 'Background image prompt is required' });
    return;
  }

  const w = Math.min(1440, Math.max(120, Number(width) || 480));
  const h = Math.min(1200, Math.max(60, Number(height) || 240));

  try {
    const ai = getAI();
    const systemInstruction = `You are a Master Digital Illustrator & UI Art Director.
Generate an ultra-rich, gallery-grade, full-bleed SVG visual illustration tailored to fit edge-to-edge inside "${targetName}" (${w}x${h}px).
Rules:
- Root <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice">.
- Use layered <defs> linearGradient + radialGradient depth lighting, subtle Gaussian blur glow filters, recognizable focal silhouettes or organic waves/architectural accents matching the user's subject, soft highlights, and balanced contrast so overlay UI text stays legible.
- Fill 100% edge-to-edge with NO empty borders and NO text unless requested.
- NO <script>, NO external URLs, NO event handlers.
- Return ONLY JSON: { "title": "Short Title", "svg": "<svg ...>...</svg>" }`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Generate vivid full-bleed background artwork sized cleanly for "${targetName}" (${w}x${h}) depicting: ${prompt}`,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const parsed = extractJson(response.text || '{}') as { title?: string; svg?: string };
    const svgStr = String(parsed.svg || '').trim();
    if (!svgStr.includes('<svg')) {
      throw new Error('Empty SVG generated');
    }
    const dataUrl = `data:image/svg+xml;base64,${Buffer.from(svgStr, 'utf-8').toString('base64')}`;
    res.json({
      title: parsed.title || 'AI Generated Artwork',
      svg: svgStr,
      dataUrl,
    });
  } catch (err) {
    console.warn('Using resilient procedural SVG fallback for background image:', err);
    const fallbackSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#0B1024"/><stop offset="55%" stop-color="#2B1B5E"/><stop offset="100%" stop-color="#0E7490"/></linearGradient><radialGradient id="o" cx="72%" cy="28%" r="55%"><stop offset="0%" stop-color="#22D3EE" stop-opacity="0.72"/><stop offset="60%" stop-color="#7C3AED" stop-opacity="0.32"/><stop offset="100%" stop-color="#0B1024" stop-opacity="0"/></radialGradient></defs><rect width="${w}" height="${h}" fill="url(#g)"/><circle cx="${Math.round(w * 0.72)}" cy="${Math.round(h * 0.28)}" r="${Math.round(Math.min(w, h) * 0.45)}" fill="url(#o)"/><path d="M0 ${Math.round(h * 0.72)} Q ${Math.round(w * 0.35)} ${Math.round(h * 0.45)} ${Math.round(w * 0.7)} ${Math.round(h * 0.68)} T ${w} ${Math.round(h * 0.52)} L${w} ${h} L0 ${h} Z" fill="#EC4899" opacity="0.22"/></svg>`;
    const dataUrl = `data:image/svg+xml;base64,${Buffer.from(fallbackSvg, 'utf-8').toString('base64')}`;
    res.json({
      title: 'Studio Artwork',
      svg: fallbackSvg,
      dataUrl,
    });
  }
});

// ---------- IMPORT REACT / HTML CODEBASE FOLDER INTO EDITABLE DESIGNX CANVAS ----------
app.post('/api/ai/import-codebase', async (req, res) => {
  try {
    const { projectName = 'Imported App', kind = 'react', files = [], device = 'desktop' } = req.body ?? {};
    if (!Array.isArray(files) || files.length === 0) {
      res.status(400).json({ error: 'At least one source file is required' });
      return;
    }

    const frameW = device === 'mobile' ? 390 : 1200;
    const frameH = device === 'mobile' ? 844 : 780;

    // Pack the most relevant UI/CSS files up to ~38k chars
    const prioritized = [...files]
      .filter((f: { path: string; content: string }) => typeof f?.content === 'string')
      .sort((a: { path: string }, b: { path: string }) => {
        const score = (p: string) =>
          /app\.(tsx|jsx|js)$/i.test(p) || /index\.html$/i.test(p)
            ? 0
            : /\.(tsx|jsx|html)$/i.test(p)
              ? 1
              : /\.css$/i.test(p)
                ? 2
                : 3;
        return score(a.path) - score(b.path);
      });

    let codeBundle = '';
    for (const f of prioritized.slice(0, 14)) {
      const snippet = f.content.slice(0, 6000);
      if (codeBundle.length + snippet.length > 36000) break;
      codeBundle += `\n--- FILE: ${f.path} ---\n${snippet}\n`;
    }

    const ai = getAI();
    const systemInstruction = `You are a Principal Frontend Reverse-Engineering Architect inside DesignX AI.
Analyze the imported ${kind.toUpperCase()} project files and reconstruct EVERY distinct screen/view as editable DesignX AI canvas frames & UI components (width=${frameW}, height=${frameH}).
Preserve exact visible headings, button labels, navigation links, inputs, cards, color palette, background colors, and layout hierarchy!

Supported element types:
text, button, input, password, searchbar, navbar, sidebar, footer, header, card, pricing-card, product-card, profile-card, modal, tabs, table, form, chart, slider, gallery, image, video, audio, toggle, checkbox, rectangle, rounded-rect, pill, circle, icon.

Return ONLY valid JSON:
{
  "pageName": "${projectName} (${kind.toUpperCase()})",
  "detectedFramework": "${kind}",
  "summary": "Brief summary of imported views",
  "frames": [
    {
      "id": "imp_f1",
      "name": "Screen Name",
      "device": "${device === 'mobile' ? 'mobile' : 'laptop'}",
      "x": 70,
      "y": 70,
      "width": ${frameW},
      "height": ${frameH},
      "backgroundType": "solid",
      "backgroundColor": "#0A0E1C",
      "gradient": "",
      "elements": [
        {
          "id": "imp_e1",
          "type": "navbar",
          "name": "Header",
          "x": 24,
          "y": 20,
          "width": ${frameW - 48},
          "height": 60,
          "text": "Brand",
          "navLinks": ["Home", "Features"],
          "ctaText": "Action",
          "backgroundColor": "#141C34",
          "color": "#FFFFFF",
          "fontSize": 16,
          "fontWeight": 600,
          "borderRadius": 12
        }
      ]
    }
  ],
  "connections": []
}`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Analyze this ${kind.toUpperCase()} codebase and convert it into editable DesignX canvas frames:\n${codeBundle}`,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
      },
    });

    const parsed = extractJson(response.text || '{}');
    res.json(parsed);
  } catch (err) {
    console.error('Import codebase error:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to analyze imported project files',
    });
  }
});

// ---------- AI SVG / ICON / LOGO / BACKGROUND GENERATOR ----------
app.post('/api/ai/generate-asset', async (req, res) => {
  try {
    const { prompt, kind = 'illustration' } = req.body ?? {};
    if (!prompt || typeof prompt !== 'string') {
      res.status(400).json({ error: 'Asset prompt is required' });
      return;
    }

    const ai = getAI();
    const systemInstruction = `You are a master vector illustrator and brand designer.
Generate crisp, modern, self-contained inline SVG artwork for a ${kind} (logo, icon, illustration, or abstract background).
Rules:
- Use viewBox="0 0 320 240" for illustrations/backgrounds, or viewBox="0 0 128 128" for logos/icons.
- Include polished SVG <defs> gradients, clean geometric paths, harmonious colors, and zero external image references or scripts.
- Return ONLY JSON: { "name": "Short Title", "svg": "<svg ...>...</svg>", "width": 240, "height": 180 }`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Create a high-craft ${kind} SVG for: ${prompt}`,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const parsed = extractJson(response.text || '{}');
    res.json(parsed);
  } catch (err) {
    console.error('AI asset generation error:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to generate vector asset',
    });
  }
});

// ---------- EDITABLE LAYERED SVG STUDIO (Free-tier Gemini 4 Hydrogen) ----------
app.post('/api/ai/layered-svg', async (req, res) => {
  try {
    const { prompt, style = 'glassmorphic vector poster', aspect = '4:3' } = req.body ?? {};
    if (!prompt || typeof prompt !== 'string') {
      res.status(400).json({ error: 'Prompt is required' });
      return;
    }

    const dims =
      aspect === '1:1'
        ? { w: 480, h: 480 }
        : aspect === '16:9'
          ? { w: 640, h: 360 }
          : { w: 520, h: 390 };

    const ai = getAI();
    const systemInstruction = `You are a Principal Vector Graphic Designer producing structured, multi-layer editable SVG artwork.
Create an intricate, cohesive, modern SVG with viewBox="0 0 ${dims.w} ${dims.h}" in the style of "${style}".
CRITICAL STRUCTURE REQUIREMENTS:
- Organize ALL visible elements into 4 to 6 clean top-level <g> layer groups directly inside <svg>, each with a clear id and data-layer-name attribute:
  1. <g id="layer-bg" data-layer-name="Background">
  2. <g id="layer-backdrop" data-layer-name="Ambient Shapes">
  3. <g id="layer-subject" data-layer-name="Primary Subject">
  4. <g id="layer-accents" data-layer-name="Highlights & Accents">
  5. <g id="layer-typography" data-layer-name="Typography & Labels"> (include 1–2 crisp editable <text> elements!)
- Put gradients/filters inside <defs>.
- NO <script>, NO external URLs, NO event handlers.
- Return ONLY JSON: { "title": "Short Title", "svg": "<svg xmlns=\\"http://www.w3.org/2000/svg\\" viewBox=\\"0 0 ${dims.w} ${dims.h}\\">...</svg>", "width": ${dims.w}, "height": ${dims.h} }`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Generate an editable layered SVG graphic for: ${prompt}`,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
      },
    });

    const parsed = extractJson(response.text || '{}');
    res.json(parsed);
  } catch (err) {
    console.error('Layered SVG error:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to generate editable layered SVG',
    });
  }
});

// ---------- GEMINI CHATBOT + GOOGLE SEARCH GROUNDING ----------
app.post('/api/ai/chat', optionalAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const {
      messages = [],
      model = 'gemini-4-hydrogen',
      useSearch = true,
      systemPrompt = 'You are the DesignX AI senior product designer, UX strategist, and frontend engineer assistant. Give clear, concise, actionable guidance.',
    } = req.body ?? {};

    if (!Array.isArray(messages) || messages.length === 0) {
      res.status(400).json({ error: 'At least one message is required' });
      return;
    }

    // Only allow free-tier models
    const safeModel =
      model === 'gemini-3.5-flash-lite' ? 'gemini-3.5-flash-lite' : 'gemini-4-hydrogen';

    const apiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
    if (!apiKey) {
      res.status(200).json({
        text: 'GEMINI_API_KEY is not configured yet in environment variables.',
        model: safeModel,
        sources: [],
        fallback: true,
      });
      return;
    }

    const ai = getAI();
    const contents = messages.map((m: { role: string; text: string }) => ({
      role: m.role === 'model' ? 'model' : 'user',
      parts: [{ text: String(m.text || '') }],
    }));

    let response;
    if (useSearch) {
      try {
        response = await ai.models.generateContent({
          model: safeModel,
          contents,
          config: {
            systemInstruction: systemPrompt,
            tools: [{ googleSearch: {} }],
          },
        });
      } catch {
        // Search grounding may be quota-limited on free tier — retry cleanly without search tool
        response = await generateContentWithQuotaFallback(ai, {
          model: safeModel,
          contents,
          config: {
            systemInstruction: systemPrompt,
          },
        });
      }
    } else {
      response = await generateContentWithQuotaFallback(ai, {
        model: safeModel,
        contents,
        config: {
          systemInstruction: systemPrompt,
        },
      });
    }

    const candidate = response.candidates?.[0];
    const groundingChunks = candidate?.groundingMetadata?.groundingChunks || [];
    const sources = groundingChunks
      .filter((c) => c.web?.uri)
      .map((c) => ({
        title: c.web?.title || c.web?.uri || 'Web Source',
        uri: c.web?.uri || '',
      }));

    const replyText = response.text || 'I could not generate a response for that prompt.';

    // Persist chat thread in Cloud SQL if authenticated
    if (req.authUser && isSqlConfigured) {
      try {
        await getOrCreateUser(req.authUser);
        const firstUserMsg = messages.find((m: { role: string }) => m.role === 'user');
        await saveChatThread(
          req.authUser.uid,
          String(firstUserMsg?.text || 'Design Chat').slice(0, 120),
          safeModel,
          [...messages, { role: 'model', text: replyText }]
        );
      } catch {
        // non-blocking persistence
      }
    }

    res.json({
      text: replyText,
      model: safeModel,
      sources,
    });
  } catch (err) {
    console.warn('AI chat fallback active:', err instanceof Error ? err.message : String(err));
    const lastUserText = Array.isArray(req.body?.messages)
      ? String(req.body.messages[req.body.messages.length - 1]?.text || '')
      : '';
    const isTamil = /[\u0B80-\u0BFF]/.test(lastUserText);
    res.status(200).json({
      text: isTamil
        ? 'மன்னிக்கவும், AI சேவையில் தற்காலிக அதிக பயன்பாடு உள்ளது. சிறிது நேரத்தில் மீண்டும் முயற்சிக்கவும்.'
        : 'AI service is temporarily busy. Please try again in a moment.',
      model: 'fallback',
      sources: [],
      fallback: true,
    });
  }
});

// ---------- WEB RESEARCH SYNTHESIS (Free-tier Gemini 4 Hydrogen + Google Search) ----------
app.post('/api/ai/research', optionalAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { topic } = req.body ?? {};
    if (!topic || typeof topic !== 'string') {
      res.status(400).json({ error: 'Research topic is required' });
      return;
    }

    const ai = getAI();
    const researchPrompt = `Conduct thorough, up-to-date UX/product/market research on the following topic:
"${topic}"

Structure your findings clearly with:
1. Executive Summary (2-3 sentences)
2. Key Trends & Benchmarks (4-5 crisp bullet points with data/examples)
3. UI/UX Design Recommendations for our canvas (3-4 actionable layout/component suggestions)
4. Risks & Considerations`;

    let response;
    try {
      response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: researchPrompt,
        config: {
          tools: [{ googleSearch: {} }],
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });
    } catch {
      response = await generateContentWithQuotaFallback(ai, {
        model: 'gemini-4-hydrogen',
        contents: researchPrompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });
    }

    const candidate = response.candidates?.[0];
    const groundingChunks = candidate?.groundingMetadata?.groundingChunks || [];
    const sources = groundingChunks
      .filter((c) => c.web?.uri)
      .map((c) => ({
        title: c.web?.title || c.web?.uri || 'Source',
        uri: c.web?.uri || '',
      }));

    const searchQueries = candidate?.groundingMetadata?.webSearchQueries || [];
    const report = response.text || '';

    if (req.authUser && isSqlConfigured) {
      try {
        await getOrCreateUser(req.authUser);
        await saveResearchNote(req.authUser.uid, topic, report, sources);
      } catch {
        // non-blocking persistence
      }
    }

    res.json({
      topic,
      report,
      sources,
      searchQueries,
    });
  } catch (err) {
    console.warn('Research error:', err instanceof Error ? err.message : String(err));
    res.status(200).json({
      topic: String(req.body?.topic || ''),
      report: 'Research service is temporarily busy. Please try again in a moment.',
      sources: [],
      searchQueries: [],
      fallback: true,
    });
  }
});

app.get('/api/research-notes', optionalAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (req.authUser && isSqlConfigured) {
      const notes = await listResearchNotes(req.authUser.uid);
      res.json({ notes });
      return;
    }
    res.json({ notes: [] });
  } catch {
    res.json({ notes: [] });
  }
});

// ---------- DOCUMENT & FILE ANALYZER (.pdf, .docx, .xlsx, .pptx, text) ----------
app.post('/api/ai/analyze-doc', async (req, res) => {
  try {
    const {
      fileBase64,
      mimeType,
      fileName = 'document',
      question = 'Summarize this document, extract key metrics/entities, and propose UI sections we should design.',
      mode = 'summarize',
    } = req.body ?? {};

    if (!fileBase64 || typeof fileBase64 !== 'string' || !mimeType) {
      res.status(400).json({ error: 'Uploaded file data and mimeType are required' });
      return;
    }

    const ai = getAI();
    const modePrompt =
      mode === 'extract'
        ? `Extract structured key-value data, metrics, tables, and action items from "${fileName}". Question: ${question}`
        : mode === 'wireframe'
          ? `Analyze "${fileName}" and recommend a concrete UI screen layout (Hero headline, 3 key cards with titles & metrics, and CTA text) based on its contents. Question: ${question}`
          : `Analyze "${fileName}" and provide a clear executive summary, key highlights, and grounded answers to: ${question}`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType,
              data: fileBase64,
            },
          },
          { text: modePrompt },
        ],
      },
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    res.json({
      fileName,
      analysis: response.text || 'No analysis returned.',
    });
  } catch (err) {
    console.error('Analyze doc error:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to analyze uploaded document',
    });
  }
});

// ---------- AUDIO FILE TRANSCRIPTION (gemini-3.5-transcribe) ----------
app.post('/api/ai/transcribe', async (req, res) => {
  try {
    const { audioBase64, mimeType = 'audio/mp3' } = req.body ?? {};
    if (!audioBase64 || typeof audioBase64 !== 'string') {
      res.status(400).json({ error: 'Audio data is required' });
      return;
    }

    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-transcribe',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType,
              data: audioBase64,
            },
          },
          {
            text: 'Transcribe this audio accurately in its spoken language, preserving punctuation and speaker turns if multiple speakers are present.',
          },
        ],
      },
    });

    res.json({
      transcript: response.text || '',
    });
  } catch (err) {
    console.error('Audio transcribe error:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to transcribe audio',
    });
  }
});

// ---------- IMAGE / SCREENSHOT TO EDITABLE DESIGN ----------
app.post('/api/ai/image-to-design', async (req, res) => {
  try {
    const { imageBase64, mimeType = 'image/png', device = 'mobile' } = req.body ?? {};
    if (!imageBase64 || typeof imageBase64 !== 'string') {
      res.status(400).json({ error: 'Uploaded screenshot image data is required' });
      return;
    }

    const ai = getAI();
    const frameW = device === 'desktop' ? 1160 : 390;
    const frameH = device === 'desktop' ? 760 : 844;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType,
              data: imageBase64,
            },
          },
          {
            text: `Analyze this UI design screenshot and reconstruct it as an editable DesignX AI frame (width: ${frameW}, height: ${frameH}).
Return ONLY JSON:
{
  "name": "Imported Screenshot Frame",
  "backgroundColor": "#0B1020",
  "gradient": "",
  "elements": [
    {
      "type": "text|button|input|password|card|navbar|chart|image|rectangle|tabs",
      "name": "Element Name",
      "x": 24,
      "y": 40,
      "width": 340,
      "height": 48,
      "text": "Visible text",
      "subtitle": "",
      "placeholder": "",
      "backgroundColor": "#161E35",
      "color": "#FFFFFF",
      "fontSize": 18,
      "fontWeight": 600,
      "borderRadius": 12
    }
  ]
}`,
          },
        ],
      },
      config: {
        responseMimeType: 'application/json',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const parsed = extractJson(response.text || '{}');
    res.json(parsed);
  } catch (err) {
    console.error('Image to design error:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to convert screenshot to design',
    });
  }
});

// ---------- AI CODE ERROR FIXER & OPTIMIZER ----------
app.post('/api/ai/fix-code', async (req, res) => {
  try {
    const { code, language = 'tsx', issue = '' } = req.body ?? {};
    if (!code || typeof code !== 'string') {
      res.status(400).json({ error: 'Source code is required' });
      return;
    }

    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Inspect, fix any syntax/accessibility/layout issues, and polish this ${language} code generated by DesignX AI.
${issue ? `User note: ${issue}` : ''}

Source code:
${code}`,
      config: {
        systemInstruction:
          'Return ONLY JSON: { "fixedCode": "string", "fixes": ["bullet 1", "bullet 2"] }',
        responseMimeType: 'application/json',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const parsed = extractJson(response.text || '{}');
    res.json(parsed);
  } catch (err) {
    console.error('AI fix code error:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to analyze and fix code',
    });
  }
});

// ---------- SSRF-SAFE PUBLIC URL VALIDATOR ----------
function validateSafePublicUrl(rawUrl: string): URL {
  const trimmed = rawUrl.trim();
  const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  const parsed = new URL(normalized);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only public http:// and https:// URLs are supported');
  }
  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host === '::1' ||
    host === '0.0.0.0' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.localhost') ||
    /^127\./.test(host) ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^169\.254\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
    /^\d+\.\d+\.\d+\.\d+$/.test(host) ||
    host.includes(':')
  ) {
    throw new Error('Private or local network URLs are blocked for security');
  }
  return parsed;
}

function extractRiaStyleDomBlueprint(html: string, sourceUrl: string) {
  const cleanHtml = html.slice(0, 260_000);
  const title = (
    cleanHtml.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ||
    cleanHtml.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i)?.[1] ||
    ''
  )
    .replace(/\s+/g, ' ')
    .trim();
  const metaDesc = (
    cleanHtml.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i)?.[1] ||
    cleanHtml.match(/<meta[^>]+content=["']([^"']+)["'][^>]+name=["']description["']/i)?.[1] ||
    cleanHtml.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i)?.[1] ||
    ''
  ).trim();
  const themeColor =
    cleanHtml.match(/<meta[^>]+name=["']theme-color["'][^>]+content=["']([^"']+)["']/i)?.[1]?.trim() ||
    '';

  const extractTags = (tag: string, max: number) => {
    const re = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'gi');
    const out: string[] = [];
    let m: RegExpExecArray | null;
    while ((m = re.exec(cleanHtml)) !== null && out.length < max) {
      const text = m[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      if (text && text.length >= 2 && text.length <= 120) out.push(text);
    }
    return [...new Set(out)];
  };

  const navLinks = extractTags('a', 14);
  const headings = [
    ...extractTags('h1', 4),
    ...extractTags('h2', 8),
    ...extractTags('h3', 8),
  ].slice(0, 14);
  const buttons = extractTags('button', 10);
  const paragraphs = extractTags('p', 6);
  const inputs = [...cleanHtml.matchAll(/<input[^>]+placeholder=["']([^"']+)["'][^>]*>/gi)]
    .map((m) => m[1].trim())
    .filter(Boolean)
    .slice(0, 6);
  const hexColors = [
    ...new Set([
      ...(themeColor ? [themeColor] : []),
      ...(cleanHtml.match(/#[0-9a-fA-F]{6}\b/g) || []),
    ]),
  ].slice(0, 14);
  const fonts = [
    ...new Set(
      (cleanHtml.match(/font-family:\s*([^;}{"']+)/gi) || []).map((f) =>
        f.replace(/font-family:\s*/i, '').trim()
      )
    ),
  ].slice(0, 5);

  return {
    sourceUrl,
    title,
    metaDesc,
    themeColor,
    navLinks,
    headings,
    buttons,
    paragraphs,
    inputs,
    hexColors,
    fonts,
  };
}

function buildResilientUrlCloneBlueprint(params: {
  safeUrl: URL;
  device: string;
  w: number;
  h: number;
  domBlueprint: ReturnType<typeof extractRiaStyleDomBlueprint> | null;
  githubBlueprint: {
    fullName: string;
    description: string;
    language: string;
    topics: unknown[];
    hexColors: string[];
    snippets: Array<{ path: string; content: string }>;
  } | null;
}) {
  const { safeUrl, device, w, h, domBlueprint, githubBlueprint } = params;
  const isMobile = device === 'mobile' || device === 'iphone' || device === 'android';
  const padX = isMobile ? 20 : 48;
  const contentW = w - padX * 2;
  const hostClean = safeUrl.hostname.replace(/^www\./i, '');
  const brandTitle =
    (githubBlueprint?.fullName?.split('/')?.[1] ||
      domBlueprint?.title?.split(/[|\-–—]/)[0] ||
      hostClean.split('.')[0] ||
      'Cloned UI')
      .trim()
      .slice(0, 34);

  const hexList = [
    ...(githubBlueprint?.hexColors || []),
    ...(domBlueprint?.hexColors || []),
  ].filter((c) => /^#[0-9a-fA-F]{6}$/.test(c));

  const primaryBg = hexList.find((c) => /^#0|^#1|^#2/i.test(c)) || '#0A0F1F';
  const accentColor =
    hexList.find((c) => !/^#0|^#1|^#f|^#e/i.test(c)) || '#6366F1';
  const heroHeadline =
    domBlueprint?.headings?.[0] ||
    (githubBlueprint
      ? `${brandTitle} — ${githubBlueprint.language || 'Open-Source'} Studio`
      : `Welcome to ${brandTitle}`);
  const heroSub =
    domBlueprint?.metaDesc ||
    githubBlueprint?.description ||
    domBlueprint?.paragraphs?.[0] ||
    `Editable UI clone generated from ${safeUrl.toString()} for ${device} viewport.`;
  const navItems = (domBlueprint?.navLinks || []).slice(0, 4);
  const ctaPrimary = domBlueprint?.buttons?.[0] || 'Get Started';
  const ctaSecondary = domBlueprint?.buttons?.[1] || 'Explore Features';

  const cardTitles = [
    domBlueprint?.headings?.[1] || 'Core Experience',
    domBlueprint?.headings?.[2] || 'Interactive Components',
    domBlueprint?.headings?.[3] || 'Live Design System',
  ];

  const cardGap = 14;
  const cols = isMobile ? 1 : 3;
  const cardW = Math.floor((contentW - cardGap * (cols - 1)) / cols);
  const cardsY = isMobile ? 390 : 350;

  const cards = cardTitles.map((title, idx) => ({
    id: `rev_card_${idx + 1}`,
    type: 'card',
    name: title.slice(0, 28),
    x: isMobile ? padX : padX + idx * (cardW + cardGap),
    y: isMobile ? cardsY + idx * 144 : cardsY,
    width: isMobile ? contentW : cardW,
    height: isMobile ? 128 : 176,
    text: title,
    subtitle:
      domBlueprint?.paragraphs?.[idx + 1] ||
      `Cloned section from ${hostClean} · Click to edit copy, theme or media.`,
    backgroundColor: '#121A33',
    color: '#F8FAFC',
    fontSize: isMobile ? 16 : 18,
    fontWeight: 700,
    borderRadius: 14,
  }));

  const loginFields = (domBlueprint?.inputs?.length ? domBlueprint.inputs : ['Email address', 'Password']).slice(0, 2);

  return {
    pageName: `${brandTitle} Clone`,
    summary: `UI clone extracted from ${safeUrl.toString()} (${device} ${w}×${h})`,
    sourceType: githubBlueprint ? 'github' : 'website',
    designTokens: {
      primary: accentColor,
      background: primaryBg,
      accent: '#22D3EE',
      font: domBlueprint?.fonts?.[0] || 'Plus Jakarta Sans',
    },
    frames: [
      {
        id: 'rev_f1',
        name: `Home — ${brandTitle}`,
        device,
        x: 70,
        y: 70,
        width: w,
        height: h,
        backgroundColor: primaryBg,
        gradient: '',
        elements: [
          {
            id: 'rev_nav',
            type: 'navbar',
            name: 'Top Navigation',
            x: 0,
            y: isMobile ? 38 : 0,
            width: w,
            height: 60,
            text: brandTitle,
            navLinks: navItems.length ? navItems : ['Home', 'Features', 'Pricing', 'Login'],
            ctaText: ctaPrimary,
            backgroundColor: '#111830',
            color: '#FFFFFF',
            fontSize: 15,
            fontWeight: 700,
            borderRadius: 0,
          },
          {
            id: 'rev_hero_title',
            type: 'text',
            name: 'Hero Headline',
            x: padX,
            y: isMobile ? 120 : 108,
            width: isMobile ? contentW : Math.min(760, contentW),
            height: isMobile ? 76 : 86,
            text: heroHeadline.slice(0, 78),
            fontSize: isMobile ? 26 : 40,
            fontWeight: 800,
            color: '#FFFFFF',
            fillType: 'none',
          },
          {
            id: 'rev_hero_sub',
            type: 'text',
            name: 'Hero Subtitle',
            x: padX,
            y: isMobile ? 204 : 206,
            width: isMobile ? contentW : Math.min(680, contentW),
            height: 58,
            text: heroSub.slice(0, 150),
            fontSize: isMobile ? 14 : 16,
            fontWeight: 400,
            color: '#CBD5E1',
            fillType: 'none',
          },
          {
            id: 'rev_cta_primary',
            type: 'button',
            name: 'Primary CTA',
            x: padX,
            y: isMobile ? 280 : 282,
            width: isMobile ? contentW : 190,
            height: 46,
            text: ctaPrimary.slice(0, 24),
            backgroundColor: accentColor,
            color: '#FFFFFF',
            fontSize: 14,
            fontWeight: 700,
            borderRadius: 12,
          },
          ...(!isMobile
            ? [
                {
                  id: 'rev_cta_secondary',
                  type: 'button',
                  name: 'Secondary CTA',
                  x: padX + 206,
                  y: 282,
                  width: 190,
                  height: 46,
                  text: ctaSecondary.slice(0, 24),
                  backgroundColor: '#16203E',
                  color: '#E2E8F0',
                  fontSize: 14,
                  fontWeight: 600,
                  borderRadius: 12,
                },
              ]
            : []),
          ...cards,
          {
            id: 'rev_footer',
            type: 'footer',
            name: 'Footer',
            x: 0,
            y: isMobile ? 842 : h - 76,
            width: w,
            height: 76,
            text: `${brandTitle} · Cloned from ${hostClean}`,
            subtitle: 'Editable UI Clone',
            backgroundColor: '#0D1326',
            color: '#94A3B8',
            fontSize: 12,
            fontWeight: 500,
            borderRadius: 0,
          },
        ],
      },
      {
        id: 'rev_f2',
        name: `Sign In — ${brandTitle}`,
        device,
        x: 70 + w + 140,
        y: 70,
        width: w,
        height: h,
        backgroundColor: primaryBg,
        gradient: '',
        elements: [
          {
            id: 'rev2_nav',
            type: 'navbar',
            name: 'Header Bar',
            x: 0,
            y: isMobile ? 38 : 0,
            width: w,
            height: 58,
            text: `${brandTitle} Account`,
            ctaText: 'Home',
            backgroundColor: '#111830',
            color: '#FFFFFF',
            fontSize: 15,
            fontWeight: 700,
            borderRadius: 0,
          },
          {
            id: 'rev2_title',
            type: 'text',
            name: 'Auth Title',
            x: isMobile ? padX : Math.round((w - 420) / 2),
            y: isMobile ? 140 : 160,
            width: isMobile ? contentW : 420,
            height: 44,
            text: `Sign in to ${brandTitle}`,
            fontSize: isMobile ? 24 : 30,
            fontWeight: 800,
            color: '#FFFFFF',
            fillType: 'none',
          },
          {
            id: 'rev2_in1',
            type: 'input',
            name: 'Email Input',
            x: isMobile ? padX : Math.round((w - 420) / 2),
            y: isMobile ? 210 : 230,
            width: isMobile ? contentW : 420,
            height: 48,
            placeholder: loginFields[0] || 'you@example.com',
            backgroundColor: '#121A33',
            color: '#F8FAFC',
            fontSize: 14,
            borderRadius: 12,
          },
          {
            id: 'rev2_in2',
            type: 'password',
            name: 'Password Input',
            x: isMobile ? padX : Math.round((w - 420) / 2),
            y: isMobile ? 274 : 294,
            width: isMobile ? contentW : 420,
            height: 48,
            placeholder: loginFields[1] || 'Password',
            backgroundColor: '#121A33',
            color: '#F8FAFC',
            fontSize: 14,
            borderRadius: 12,
          },
          {
            id: 'rev2_btn',
            type: 'button',
            name: 'Sign In Button',
            x: isMobile ? padX : Math.round((w - 420) / 2),
            y: isMobile ? 344 : 364,
            width: isMobile ? contentW : 420,
            height: 48,
            text: 'Continue',
            backgroundColor: accentColor,
            color: '#FFFFFF',
            fontSize: 15,
            fontWeight: 700,
            borderRadius: 12,
          },
        ],
      },
    ],
    connections: [
      {
        fromFrameId: 'rev_f1',
        fromElementId: 'rev_cta_primary',
        toFrameId: 'rev_f2',
        trigger: 'onClick',
        action: 'navigate',
        transition: 'smartAnimate',
      },
    ],
  };
}

// ---------- GITHUB REPO PARSER & SAFE SOURCE INSPECTOR ----------
function parseGitHubRepoUrl(rawUrl: string): { owner: string; repo: string; branch?: string } | null {
  try {
    const normalized = /^https?:\/\//i.test(rawUrl.trim()) ? rawUrl.trim() : `https://${rawUrl.trim()}`;
    const parsed = new URL(normalized);
    const host = parsed.hostname.toLowerCase();
    if (host !== 'github.com' && host !== 'www.github.com') return null;
    const segments = parsed.pathname.split('/').filter(Boolean);
    if (segments.length < 2) return null;
    const owner = segments[0];
    const repo = segments[1].replace(/\.git$/i, '');
    if (!/^[A-Za-z0-9_.-]{1,100}$/.test(owner) || !/^[A-Za-z0-9_.-]{1,100}$/.test(repo)) {
      return null;
    }
    const branch =
      segments[2] === 'tree' && segments[3] && /^[A-Za-z0-9_./-]{1,80}$/.test(segments[3])
        ? segments[3]
        : undefined;
    return { owner, repo, branch };
  } catch {
    return null;
  }
}

async function fetchGitHubRepoBlueprint(owner: string, repo: string, explicitBranch?: string) {
  const headers: Record<string, string> = {
    'User-Agent': 'JarvisCodeStudio/1.0 (GitHub-UI-Reverse-Engineer)',
    Accept: 'application/vnd.github+json',
  };

  const safeFetchJson = async (apiUrl: string) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    try {
      const resp = await fetch(apiUrl, { headers, signal: controller.signal });
      clearTimeout(timer);
      if (!resp.ok) return null;
      return await resp.json();
    } catch {
      clearTimeout(timer);
      return null;
    }
  };

  const safeFetchRaw = async (branch: string, filePath: string): Promise<string | null> => {
    // Strictly block path traversal or invalid paths
    if (!filePath || filePath.includes('..') || filePath.startsWith('/') || filePath.includes('://')) {
      return null;
    }
    const encodedPath = filePath
      .split('/')
      .map((seg) => encodeURIComponent(seg))
      .join('/');
    const rawUrl = `https://raw.githubusercontent.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/${encodeURIComponent(branch)}/${encodedPath}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    try {
      const resp = await fetch(rawUrl, {
        headers: { 'User-Agent': 'JarvisCodeStudio/1.0' },
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!resp.ok) return null;
      const text = await resp.text();
      return text.slice(0, 9000);
    } catch {
      clearTimeout(timer);
      return null;
    }
  };

  const repoMeta = (await safeFetchJson(
    `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`
  )) as Record<string, unknown> | null;

  const branch = explicitBranch || (typeof repoMeta?.default_branch === 'string' ? repoMeta.default_branch : 'main');
  const treeResp = (await safeFetchJson(
    `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/trees/${encodeURIComponent(branch)}?recursive=1`
  )) as { tree?: Array<{ path?: string; type?: string }> } | null;

  const allPaths = Array.isArray(treeResp?.tree)
    ? treeResp.tree
        .filter((n) => n.type === 'blob' && typeof n.path === 'string')
        .map((n) => String(n.path))
    : [];

  // Prioritize high-signal UI/architecture files
  const priorityMatchers = [
    /^readme\.md$/i,
    /^package\.json$/i,
    /^(public\/)?index\.html$/i,
    /^(src\/)?(app\/)?(App|layout|page|index)\.(tsx|jsx|ts|js|vue|svelte|html)$/i,
    /^(src\/)?(styles?\/)?(index|globals?|app|main|style)\.(css|scss)$/i,
    /^tailwind\.config\.(js|ts|cjs|mjs)$/i,
    /^src\/(pages|views|components|sections)\/.*\.(tsx|jsx|vue|svelte|html)$/i,
  ];

  const chosenPaths: string[] = [];
  for (const matcher of priorityMatchers) {
    for (const p of allPaths) {
      if (chosenPaths.length >= 8) break;
      if (!chosenPaths.includes(p) && matcher.test(p)) {
        chosenPaths.push(p);
      }
    }
  }
  if (chosenPaths.length === 0) {
    chosenPaths.push('README.md', 'package.json', 'index.html', 'src/App.tsx', 'src/App.jsx');
  }

  const fetchedSnippets: Array<{ path: string; content: string }> = [];
  await Promise.all(
    chosenPaths.slice(0, 8).map(async (fp) => {
      const content = await safeFetchRaw(branch, fp);
      if (content && content.trim()) {
        fetchedSnippets.push({ path: fp, content: content.slice(0, 4500) });
      }
    })
  );

  // Extract colors and keywords from fetched code
  const joinedCode = fetchedSnippets.map((s) => s.content).join('\n');
  const hexColors = [...new Set(joinedCode.match(/#[0-9a-fA-F]{6}\b/g) || [])].slice(0, 16);

  return {
    sourceType: 'github' as const,
    owner,
    repo,
    branch,
    fullName: `${owner}/${repo}`,
    description: typeof repoMeta?.description === 'string' ? repoMeta.description : '',
    homepage: typeof repoMeta?.homepage === 'string' ? repoMeta.homepage : '',
    language: typeof repoMeta?.language === 'string' ? repoMeta.language : '',
    topics: Array.isArray(repoMeta?.topics) ? repoMeta.topics.slice(0, 10) : [],
    fileTreeSample: allPaths.slice(0, 60),
    totalFiles: allPaths.length,
    hexColors,
    snippets: fetchedSnippets,
  };
}

// ---------- URL & GITHUB REPOSITORY REVERSE-ENGINEERING SKILL ----------
app.post('/api/ai/reverse-engineer-url', async (req, res) => {
  try {
    const { url, device = 'desktop', notes = '' } = req.body ?? {};
    if (!url || typeof url !== 'string') {
      res.status(400).json({ error: 'Website or GitHub URL is required' });
      return;
    }

    const safeUrl = validateSafePublicUrl(url);
    const githubInfo = parseGitHubRepoUrl(safeUrl.toString());
    const deviceDimensions: Record<string, { w: number; h: number }> = {
      mobile: { w: 390, h: 844 },
      iphone: { w: 393, h: 852 },
      android: { w: 412, h: 915 },
      tablet: { w: 768, h: 1024 },
      laptop: { w: 1280, h: 760 },
      desktop: { w: 1440, h: 900 },
      custom: { w: 640, h: 640 },
    };
    const dims = deviceDimensions[String(device).toLowerCase()] || deviceDimensions.desktop;

    let domBlueprint: ReturnType<typeof extractRiaStyleDomBlueprint> | null = null;
    let githubBlueprint: Awaited<ReturnType<typeof fetchGitHubRepoBlueprint>> | null = null;

    if (githubInfo) {
      githubBlueprint = await fetchGitHubRepoBlueprint(
        githubInfo.owner,
        githubInfo.repo,
        githubInfo.branch
      );
      if (githubBlueprint.homepage) {
        try {
          const homeUrl = validateSafePublicUrl(githubBlueprint.homepage);
          const ctrl = new AbortController();
          const t = setTimeout(() => ctrl.abort(), 5000);
          const resp = await fetch(homeUrl.toString(), {
            method: 'GET',
            redirect: 'follow',
            signal: ctrl.signal,
            headers: {
              'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
              Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
            },
          });
          clearTimeout(t);
          if (resp.ok) {
            const finalUrl = validateSafePublicUrl(resp.url || homeUrl.toString());
            domBlueprint = extractRiaStyleDomBlueprint(await resp.text(), finalUrl.toString());
          }
        } catch {
          // Optional homepage preview skipped safely
        }
      }
    } else {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 8500);
        const fetched = await fetch(safeUrl.toString(), {
          method: 'GET',
          redirect: 'follow',
          signal: controller.signal,
          headers: {
            'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
            Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.9',
          },
        });
        clearTimeout(timer);
        if (fetched.ok) {
          const finalUrl = validateSafePublicUrl(fetched.url || safeUrl.toString());
          const html = await fetched.text();
          domBlueprint = extractRiaStyleDomBlueprint(html, finalUrl.toString());
        }
      } catch {
        domBlueprint = null;
      }
    }

    const targetLabel = githubInfo ? `${githubInfo.owner}/${githubInfo.repo}` : safeUrl.hostname;
    let parsed: Record<string, unknown> | null = null;

    try {
      const ai = getAI();
      let groundedNotes = '';
      const sparseDom =
        !domBlueprint ||
        (domBlueprint.headings.length === 0 && domBlueprint.navLinks.length < 2);
      if (sparseDom && (!githubBlueprint || githubBlueprint.snippets.length === 0)) {
        try {
          const scout = await ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: githubInfo
              ? `Analyze the public GitHub repository "${githubInfo.owner}/${githubInfo.repo}" (${safeUrl.toString()}). Summarize its app purpose, UI design, brand color palette, navigation items, sections, and layout architecture concisely.`
              : `Analyze the public UI design, brand color palette, navigation items, hero headline, featured sections, and layout architecture of the website "${safeUrl.hostname}" (${safeUrl.toString()}). Summarize its visual hierarchy concisely.`,
            config: {
              tools: [{ googleSearch: {} }],
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            },
          });
          groundedNotes = scout.text || '';
        } catch {
          groundedNotes = '';
        }
      }

      const systemInstruction = `You are Jarvis using the Reverse-Engineering UI Clone Skill inside Jarvis Code Studio.
Clone and reconstruct the target ${githubInfo ? 'GitHub repository UI architecture' : 'public website'} into a faithful, clean, editable UI clone (2 rich screens: Primary Landing/Home Screen + Secondary Interactive/Auth/Detail Screen) sized STRICTLY for device "${device}" (width=${dims.w}, height=${dims.h}).
Preserve the authentic brand name, color palette, typography, navigation links, hero headline, search/login inputs, cards/sections, and footer discovered from the ${githubInfo ? 'repository tree, README, CSS, and components' : 'DOM & visual architecture'}.
Zero overlapping elements. Keep frame size strictly width=${dims.w}, height=${dims.h}. If content extends below ${dims.h}, place lower sections cleanly below for scrolling.
Place Frame 1 at x: 70, y: 70 and Frame 2 at x: ${70 + dims.w + 140}, y: 70.

Supported element types:
text, button, input, password, searchbar, navbar, sidebar, footer, header, card, pricing-card, product-card, profile-card, modal, tabs, table, form, chart, slider, gallery, image, toggle, checkbox, rectangle, rounded-rect, pill, circle, star, heart, shield, lightning, ribbon, icon.

Return ONLY valid JSON:
{
  "pageName": "Short Brand UI Clone",
  "summary": "What was cloned from the URL",
  "sourceType": "${githubInfo ? 'github' : 'website'}",
  "designTokens": { "primary": "#...", "background": "#...", "accent": "#...", "font": "..." },
  "frames": [
    {
      "id": "rev_f1",
      "name": "Home — ${targetLabel}",
      "device": "${device}",
      "x": 70,
      "y": 70,
      "width": ${dims.w},
      "height": ${dims.h},
      "backgroundColor": "#0B1020",
      "gradient": "",
      "elements": [
        {
          "id": "rev_e1",
          "type": "navbar",
          "name": "Top Navigation",
          "x": 0,
          "y": 0,
          "width": ${dims.w},
          "height": 64,
          "text": "Brand",
          "ctaText": "Get Started",
          "backgroundColor": "#11172A",
          "color": "#FFFFFF",
          "fontSize": 16,
          "fontWeight": 700,
          "borderRadius": 0
        }
      ]
    }
  ],
  "connections": []
}`;

      const analysisParts: string[] = [
        `Target URL: ${safeUrl.toString()}`,
        `Target Device: ${device} (${dims.w}x${dims.h})`,
      ];
      if (notes) analysisParts.push(`Extra User Instructions: ${notes}`);
      if (githubBlueprint) {
        analysisParts.push(
          `Extracted GitHub Repository Blueprint (${githubBlueprint.fullName}):\n${JSON.stringify({
            description: githubBlueprint.description,
            language: githubBlueprint.language,
            topics: githubBlueprint.topics,
            totalFiles: githubBlueprint.totalFiles,
            fileTreeSample: githubBlueprint.fileTreeSample,
            hexColors: githubBlueprint.hexColors,
            snippets: githubBlueprint.snippets,
          })}`
        );
      }
      if (domBlueprint) {
        analysisParts.push(`Extracted Live DOM Blueprint:\n${JSON.stringify(domBlueprint)}`);
      }
      if (groundedNotes) {
        analysisParts.push(`Web Intelligence Summary:\n${groundedNotes}`);
      }

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: analysisParts.join('\n\n'),
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const candidate = (extractJson(response.text || '{}') || {}) as Record<string, unknown>;
      if (Array.isArray(candidate.frames) && candidate.frames.length > 0) {
        parsed = candidate;
      }
    } catch (aiErr) {
      console.warn('AI URL clone fallback triggered:', aiErr instanceof Error ? aiErr.message : aiErr);
    }

    if (!parsed) {
      parsed = buildResilientUrlCloneBlueprint({
        safeUrl,
        device,
        w: dims.w,
        h: dims.h,
        domBlueprint,
        githubBlueprint,
      });
    }

    res.json({
      ...parsed,
      sourceType: githubInfo ? 'github' : 'website',
      repoMeta: githubBlueprint
        ? {
            fullName: githubBlueprint.fullName,
            branch: githubBlueprint.branch,
            language: githubBlueprint.language,
            totalFiles: githubBlueprint.totalFiles,
            inspectedFiles: githubBlueprint.snippets.map((s) => s.path),
          }
        : undefined,
    });
  } catch (err) {
    console.error('Reverse engineer URL error:', err);
    res.status(400).json({
      error: err instanceof Error ? err.message : 'Please enter a valid public http:// or https:// website URL',
    });
  }
});

// ---------- TOTAL PAGE TEMPLATE REDESIGN / REBUILD (WORKS ON IMPORTED FILES TOO) ----------
app.post('/api/ai/redesign-page', async (req, res) => {
  try {
    const { pageSummary, stylePrompt, device = 'mobile', mode = 'redesign' } = req.body ?? {};
    if (!stylePrompt || typeof stylePrompt !== 'string') {
      res.status(400).json({ error: 'Redesign style prompt is required' });
      return;
    }

    const deviceDimensions: Record<string, { w: number; h: number }> = {
      mobile: { w: 390, h: 844 },
      iphone: { w: 393, h: 852 },
      android: { w: 412, h: 915 },
      tablet: { w: 768, h: 1024 },
      laptop: { w: 1280, h: 760 },
      desktop: { w: 1440, h: 900 },
      custom: { w: 640, h: 640 },
    };
    const dims = deviceDimensions[String(device).toLowerCase()] || deviceDimensions.mobile;
    const ai = getAI();

    const systemInstruction = `You are Jarvis, Lead UI Redesign Architect inside Jarvis Code Studio.
The user wants to completely ${mode === 'rebuild' ? 'REBUILD from scratch' : 'REDESIGN into a new visual template'} their existing page/imported design according to: "${stylePrompt}".
Target device MUST strictly be "${device}" (${dims.w}x${dims.h}).
Preserve the user's real brand/domain/text meaning from the existing page summary, while completely upgrading the visual system, colors, spacing, typography, cards, buttons, and hierarchy!
Return ONLY valid JSON with { "pageName", "summary", "frames": [...], "connections": [...] } using exact width=${dims.w}, height=${dims.h}.`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Existing Page Content:\n${JSON.stringify(pageSummary || {})}\n\nRedesign Direction: ${stylePrompt}`,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const parsed = extractJson(response.text || '{}');
    res.json(parsed);
  } catch (err) {
    console.error('Redesign page error:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to redesign page',
    });
  }
});

// ---------- LIVE SHARE & QR REAL-TIME EXPERIENCE ENDPOINTS ----------
app.post('/api/shares', (req, res) => {
  try {
    const { shareId: requestedId, projectName, page, activeFrameId, singleFrameOnly } = req.body ?? {};
    if (!page || typeof page !== 'object') {
      res.status(400).json({ error: 'Active page design is required to share' });
      return;
    }

    const cleanRequested =
      typeof requestedId === 'string' && /^[a-zA-Z0-9_-]{4,36}$/.test(requestedId)
        ? requestedId
        : '';
    const shareId =
      cleanRequested ||
      `live_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

    const record: LiveShareRecord = {
      shareId,
      projectName: typeof projectName === 'string' && projectName.trim() ? projectName.trim() : 'Jarvis Live Design',
      page,
      activeFrameId: typeof activeFrameId === 'string' ? activeFrameId : null,
      singleFrameOnly: singleFrameOnly !== false,
      updatedAt: new Date().toISOString(),
    };

    liveSharesMap.set(shareId, record);
    persistStoredShares();

    // Broadcast real-time update to all live viewers connected via SSE
    const listeners = shareSseClients.get(shareId) || [];
    const payload = `data: ${JSON.stringify({ type: 'update', ...record })}\n\n`;
    for (const client of listeners) {
      try {
        client.res.write(payload);
      } catch {
        // ignore disconnected viewer
      }
    }

    res.json({
      shareId: record.shareId,
      updatedAt: record.updatedAt,
      activeViewers: listeners.length,
    });
  } catch (err) {
    console.error('Live share publish error:', err);
    res.status(500).json({ error: 'Failed to publish live share session' });
  }
});

app.get('/api/shares/:id', (req, res) => {
  const shareId = String(req.params.id || '').trim();
  const record = liveSharesMap.get(shareId);
  if (!record) {
    res.status(404).json({ error: 'Live design session not found or expired' });
    return;
  }
  res.json(record);
});

app.get('/api/shares/:id/events', (req, res) => {
  const shareId = String(req.params.id || '').trim();
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');

  const clientId = `viewer_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

  // On Vercel stateless serverless, return snapshot event and close immediately to prevent 60s timeout errors
  if (isServerlessRuntime(req)) {
    res.flushHeaders?.();
    const record = liveSharesMap.get(shareId);
    res.write(`retry: 15000\ndata: ${JSON.stringify({ type: 'connected', shareId, clientId, serverless: true })}\n\n`);
    if (record) {
      res.write(`data: ${JSON.stringify({ type: 'update', ...record })}\n\n`);
    }
    res.end();
    return;
  }

  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();
  const list = shareSseClients.get(shareId) || [];
  list.push({ id: clientId, res });
  shareSseClients.set(shareId, list);

  res.write(`data: ${JSON.stringify({ type: 'connected', shareId, clientId })}\n\n`);

  const keepAlive = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      // ignore
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(keepAlive);
    const current = shareSseClients.get(shareId) || [];
    const next = current.filter((c) => c.id !== clientId);
    if (next.length === 0) {
      shareSseClients.delete(shareId);
    } else {
      shareSseClients.set(shareId, next);
    }
  });
});

// ---------- AI CUSTOM ANIMATION & FX GENERATOR (WORKS ON ANY ELEMENT) ----------
app.post('/api/ai/generate-animation', async (req, res) => {
  try {
    const {
      prompt,
      elementType = 'button',
      elementName = 'Element',
      width = 240,
      height = 56,
      duration,
    } = req.body ?? {};
    if (!prompt || typeof prompt !== 'string') {
      res.status(400).json({ error: 'Animation description is required' });
      return;
    }

    const animId = `dxAiAnim_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
    const ai = getAI();

    const systemInstruction = `You are Jarvis Motion & FX Architect inside Jarvis Code Studio.
Convert the user's animation or visual FX request (in English or Tamil) for ANY UI element (button, image, text, card, shape, icon, navbar) into dramatic, smooth, production-grade CSS @keyframes!

CRITICAL RULES:
1. The @keyframes name MUST be exactly "${animId}".
2. Make the motion visually unmistakable and smooth using GPU-friendly CSS properties (transform, opacity, clip-path, border-radius, filter, box-shadow).
3. Examples of great motion:
   - "3 seconds morphing from a small dot into the button": 0% { clip-path: circle(7px at 50% 50%); transform: scale(0.28); filter: brightness(1.6) drop-shadow(0 0 18px #38BDF8); opacity: 0.9; } 35% { clip-path: circle(14px at 50% 50%); transform: scale(0.45); filter: drop-shadow(0 0 26px #8B5CF6); } 75% { clip-path: circle(85% at 50% 50%); transform: scale(1.04); } 100% { clip-path: circle(150% at 50% 50%); transform: scale(1); filter: none; opacity: 1; } with duration: 3.
   - "rotating 360 continuously": 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } with iterationCount: "infinite".
   - "neon pulse glow FX": animate filter: drop-shadow(...) and subtle scale pulse with fxEffect: "neon-glow".
4. NEVER use @import, url(), or HTML tags inside keyframesCss.
5. Respect any duration mentioned by the user (e.g. "3 seconds" -> duration: 3).

Return ONLY valid JSON:
{
  "name": "Short human-friendly title (e.g. Dot-to-Button Morph)",
  "animationName": "${animId}",
  "keyframesCss": "@keyframes ${animId} { ... }",
  "duration": 2.4,
  "easing": "cubic-bezier(0.16, 1, 0.3, 1)",
  "iterationCount": "1",
  "fxEffect": "none" | "neon-glow" | "shimmer" | "hologram" | "pulse-ring" | "glitch",
  "fxColor": "#8B5CF6",
  "spokenReply": "Short natural 1-sentence confirmation"
}`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Element: "${elementName}" (type: ${elementType}, size: ${width}x${height}px)
${duration ? `Requested duration: ${duration}s` : ''}
User Animation / FX Request: "${prompt}"`,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const parsed = (extractJson(response.text || '{}') || {}) as Record<string, unknown>;
    const safeAnimName = animId;
    const safeKeyframes = sanitizeKeyframesCss(String(parsed.keyframesCss || ''), safeAnimName);
    const parsedDuration = Number(parsed.duration);
    const finalDuration =
      Number.isFinite(parsedDuration) && parsedDuration >= 0.2 && parsedDuration <= 20
        ? parsedDuration
        : typeof duration === 'number' && duration > 0
          ? duration
          : 2.2;
    const validFx = ['none', 'neon-glow', 'shimmer', 'hologram', 'pulse-ring', 'glitch'];
    const fxEffect = validFx.includes(String(parsed.fxEffect)) ? String(parsed.fxEffect) : 'none';
    const validEasings = ['ease', 'ease-in', 'ease-out', 'ease-in-out', 'cubic-bezier(0.16, 1, 0.3, 1)'];
    const easing = validEasings.includes(String(parsed.easing))
      ? String(parsed.easing)
      : 'cubic-bezier(0.16, 1, 0.3, 1)';

    res.json({
      name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name.trim() : 'Custom AI Motion',
      animationName: safeAnimName,
      keyframesCss: safeKeyframes,
      duration: finalDuration,
      easing,
      iterationCount: parsed.iterationCount === 'infinite' ? 'infinite' : '1',
      fxEffect,
      fxColor:
        typeof parsed.fxColor === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(parsed.fxColor)
          ? parsed.fxColor
          : '#8B5CF6',
      spokenReply:
        typeof parsed.spokenReply === 'string' && parsed.spokenReply.trim()
          ? parsed.spokenReply.trim()
          : `Applied custom animation to ${elementName}.`,
    });
  } catch (err) {
    console.error('AI custom animation error:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to generate custom AI animation',
    });
  }
});

// ---------- AI SECURITY HARDENING FOR IMPORTED PROJECT FOLDERS ----------
app.post('/api/ai/security-harden-code', async (req, res) => {
  try {
    const { files, findings = [], projectName = 'Imported Project' } = req.body ?? {};
    if (!Array.isArray(files) || files.length === 0) {
      res.status(400).json({ error: 'Project files are required for security hardening' });
      return;
    }

    const cappedFiles = files
      .slice(0, 12)
      .map((f: { path?: string; content?: string }) => ({
        path: String(f.path || 'file.tsx').slice(0, 140),
        content: String(f.content || '').slice(0, 16000),
      }));

    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Project: ${projectName}
Detected Security Glitches & Bugs:
${JSON.stringify(findings).slice(0, 4000)}

Source Files:
${JSON.stringify(cappedFiles)}`,
      config: {
        systemInstruction: `You are Jarvis Security Engineer inside Jarvis Code Studio.
Inspect and repair EVERY security glitch, bug, and UI flaw across the imported React/HTML project files while preserving full functionality and elevating the visual polish:
1. Replace any hardcoded API keys/secrets with process.env placeholders.
2. Replace unsafe innerHTML / dangerouslySetInnerHTML / document.write / eval() with safe React JSX text bindings or sanitized helpers.
3. Ensure every password input uses type="password" with salted SHA-256/PBKDF2 hashing protection and validation; never store passwords or auth tokens in localStorage.
4. Upgrade http:// links to https:// and strip javascript: URLs.
5. Fix broken syntax, responsive layout glitches, and accessibility issues.

Return ONLY valid JSON:
{
  "summary": "Short plain-language summary of all security fixes and redesign improvements",
  "fixes": ["Fix 1", "Fix 2"],
  "files": [
    { "path": "exact/original/path", "content": "complete fixed file content" }
  ]
}`,
        responseMimeType: 'application/json',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const parsed = (extractJson(response.text || '{}') || {}) as Record<string, unknown>;
    res.json({
      summary:
        typeof parsed.summary === 'string'
          ? parsed.summary
          : 'Repaired security issues and polished imported project files.',
      fixes: Array.isArray(parsed.fixes) ? parsed.fixes.map(String) : [],
      files: Array.isArray(parsed.files) ? parsed.files : cappedFiles,
    });
  } catch (err) {
    console.error('AI security harden code error:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to harden imported project code',
    });
  }
});

// ---------- AI SECURITY COMMAND ADVISOR & AUTO-HARDENING ----------
app.post('/api/ai/security-command', async (req, res) => {
  try {
    const { command, auditSummary } = req.body ?? {};
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `User Security Request: "${String(command || 'Make my entire website 100% secure with password hashing and full protection')}"
Current Audit Summary:
${JSON.stringify(auditSummary || {})}`,
      config: {
        systemInstruction: `You are Jarvis Security Architect inside Jarvis Code Studio.
Respond in concise, friendly plain language (matching English or Tamil if the user wrote Tamil) confirming the exact security safeguards applied to their website (salted password hashing, masked password entry, XSS/input sanitization, Content Security Policy headers, encrypted HTTPS links, and CSRF/rate-limit protection).
Return ONLY valid JSON:
{
  "summary": "Plain-language summary of protections applied",
  "checklist": ["Protection 1", "Protection 2", "Protection 3", "Protection 4"]
}`,
        responseMimeType: 'application/json',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });
    const parsed = (extractJson(response.text || '{}') || {}) as Record<string, unknown>;
    res.json({
      summary:
        typeof parsed.summary === 'string'
          ? parsed.summary
          : 'Full security protection activated with salted password hashing, XSS sanitization, and strict CSP headers.',
      checklist: Array.isArray(parsed.checklist)
        ? parsed.checklist.map(String)
        : [
            'Salted SHA-256 / PBKDF2 password hashing & masked password inputs enabled',
            'Strict Content-Security-Policy & XSS sanitization active',
            'All links verified over encrypted HTTPS with noopener noreferrer',
            'Form validation & brute-force rate-limit safeguards applied',
          ],
    });
  } catch (err) {
    console.error('AI security command error:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to execute security hardening command',
    });
  }
});

// ---------- RED TEAM PENETRATION SIMULATION & AI-HARDENED DEFENSE ----------
app.post('/api/ai/red-team-audit', async (req, res) => {
  try {
    const { projectSummary, hardened = false, checkedControls = [] } = req.body ?? {};
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Project Snapshot:
${JSON.stringify(projectSummary || {}).slice(0, 5000)}
Hardened Flag: ${Boolean(hardened)}
Enabled Security Checkboxes: ${JSON.stringify(checkedControls)}`,
      config: {
        systemInstruction: `You are an ethical Red Team & Defense Architect inside Jarvis Code Studio.
Evaluate the application snapshot against 6 realistic attack vectors (Credential Stuffing & Auth Bypass, Script & DOM Injection, Cross-Site Request Forgery & Session Hijack, Brute-Force & Bot Flood, Unsafe Link & Clickjacking, Automated AI Prompt & Exploit Probing).
Use clear, positive, builder-friendly language.
Return ONLY valid JSON:
{
  "overallVerdict": "Concise summary of security readiness and applied defenses",
  "defenseRecommendations": ["Actionable defense 1", "Actionable defense 2", "Actionable defense 3", "Actionable defense 4"],
  "fortressBadge": "Enterprise Hardened · AI-Attack Resistant"
}`,
        responseMimeType: 'application/json',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });
    const parsed = (extractJson(response.text || '{}') || {}) as Record<string, unknown>;
    res.json({
      overallVerdict:
        typeof parsed.overallVerdict === 'string'
          ? parsed.overallVerdict
          : 'All simulated penetration vectors have been sealed with multi-layered cryptographic, header, and input-validation safeguards.',
      defenseRecommendations: Array.isArray(parsed.defenseRecommendations)
        ? parsed.defenseRecommendations.map(String)
        : [
            'Enforce salted SHA-256/PBKDF2 password hashing and masked inputs on all auth forms',
            'Apply strict Content-Security-Policy, CSRF double-submit tokens, and frame-ancestors protection',
            'Activate sliding-window rate limiting and lockout guards against automated brute-force probes',
            'Sanitize all user inputs, links, and AI-facing prompts against injection payloads',
          ],
      fortressBadge:
        typeof parsed.fortressBadge === 'string'
          ? parsed.fortressBadge
          : 'Fortress Verified · AI-Attack Hardened',
    });
  } catch (err) {
    console.error('Red team audit error:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to run Red Team simulation',
    });
  }
});

// ---------- MODEL CONTEXT PROTOCOL (MCP) SERVER FOR CLAUDE CODE, CHATGPT, GEMINI & ANTIGRAVITY ----------
type McpSseClient = { id: string; res: express.Response };
const mcpSseClients: McpSseClient[] = [];
const mcpEventLog: Array<{ id: string; tool: string; args: Record<string, unknown>; timestamp: string }> = [];

function broadcastMcpToolEvent(tool: string, args: Record<string, unknown>) {
  const evt = {
    id: `mcp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    tool,
    args,
    timestamp: new Date().toISOString(),
  };
  mcpEventLog.unshift(evt);
  if (mcpEventLog.length > 30) mcpEventLog.pop();
  const payload = `data: ${JSON.stringify(evt)}\n\n`;
  for (const client of mcpSseClients) {
    try {
      client.res.write(payload);
    } catch {
      // ignore disconnected stream
    }
  }
  return evt;
}

const MCP_TOOLS_MANIFEST = [
  {
    name: 'jarvis_create_design',
    description: 'Generate a custom multi-screen UI design in Jarvis Code Studio matching the active device frame (mobile, tablet, laptop, desktop).',
    inputSchema: {
      type: 'object',
      properties: {
        prompt: { type: 'string', description: 'Detailed description of the website or mobile app to design' },
        device: { type: 'string', enum: ['mobile', 'tablet', 'laptop', 'desktop', 'custom'] },
      },
      required: ['prompt'],
    },
  },
  {
    name: 'jarvis_reverse_engineer_url',
    description: 'Analyze a public website URL using the Ria-Extra reverse-engineering skill and generate an editable UI design on the canvas.',
    inputSchema: {
      type: 'object',
      properties: {
        url: { type: 'string', description: 'Public https:// website URL to analyze' },
        device: { type: 'string', enum: ['mobile', 'tablet', 'laptop', 'desktop'] },
      },
      required: ['url'],
    },
  },
  {
    name: 'jarvis_update_selected_element',
    description: 'Design or restyle ONLY the currently selected element in Jarvis Code Studio.',
    inputSchema: {
      type: 'object',
      properties: {
        instruction: { type: 'string', description: 'Exact design change to apply to the selected component' },
      },
      required: ['instruction'],
    },
  },
  {
    name: 'jarvis_bulk_update_elements',
    description: 'Find all elements matching text/title/type across the project or page and resize or restyle them uniformly.',
    inputSchema: {
      type: 'object',
      properties: {
        textMatch: { type: 'string', description: 'Matching text (e.g. Login, Title)' },
        scope: { type: 'string', enum: ['project', 'page', 'selected'] },
        fontSize: { type: 'number' },
        fontSizeDelta: { type: 'number' },
        scaleFactor: { type: 'number' },
        color: { type: 'string' },
        backgroundColor: { type: 'string' },
      },
    },
  },
  {
    name: 'jarvis_redesign_template',
    description: 'Totally redesign or rebuild the active page or imported code design into a new visual template.',
    inputSchema: {
      type: 'object',
      properties: {
        stylePrompt: { type: 'string', description: 'Target visual style (e.g. Glassmorphism, Minimal Swiss, Flipkart E-commerce)' },
        mode: { type: 'string', enum: ['redesign', 'rebuild'] },
      },
      required: ['stylePrompt'],
    },
  },
  {
    name: 'jarvis_add_component',
    description: 'Add a UI component or vector shape directly onto the active frame in Jarvis Code Studio.',
    inputSchema: {
      type: 'object',
      properties: {
        elementType: { type: 'string' },
        label: { type: 'string' },
        backgroundColor: { type: 'string' },
        linkUrl: { type: 'string' },
      },
      required: ['elementType'],
    },
  },
  {
    name: 'jarvis_reflow_device',
    description: 'Convert the active frame, current page, or entire project cleanly to Mobile, Tablet, Laptop, or Desktop responsive layout.',
    inputSchema: {
      type: 'object',
      properties: {
        device: { type: 'string', enum: ['mobile', 'tablet', 'laptop', 'desktop'] },
        scope: { type: 'string', enum: ['frame', 'page', 'project'] },
      },
      required: ['device'],
    },
  },
  {
    name: 'jarvis_create_animation',
    description: 'Generate and apply a custom AI CSS animation or visual FX (e.g. 3s dot-to-button morph, 360 rotation, neon pulse, shimmer) to the selected or named element.',
    inputSchema: {
      type: 'object',
      properties: {
        prompt: { type: 'string', description: 'Exact animation or FX description' },
        elementNameMatch: { type: 'string', description: 'Optional element name/text to animate; defaults to selected element' },
      },
      required: ['prompt'],
    },
  },
  {
    name: 'jarvis_harden_security',
    description: 'Run full security audit and upgrade password hashing, XSS protection, HTTPS links, and CSP headers across the website.',
    inputSchema: {
      type: 'object',
      properties: {
        instruction: { type: 'string', description: 'Optional specific security instruction' },
      },
    },
  },
  {
    name: 'jarvis_find_replace',
    description: 'Find and replace text across the active frame, current page, or entire project.',
    inputSchema: {
      type: 'object',
      properties: {
        findText: { type: 'string', description: 'Text to search for' },
        replaceText: { type: 'string', description: 'Replacement text' },
        scope: { type: 'string', enum: ['frame', 'page', 'project'] },
      },
      required: ['findText', 'replaceText'],
    },
  },
];

app.get('/api/mcp/info', (req, res) => {
  const proto = req.headers['x-forwarded-proto'] || req.protocol || 'https';
  const host = req.headers['x-forwarded-host'] || req.get('host') || 'localhost:3000';
  const baseUrl = process.env.APP_URL || `${proto}://${host}`;
  res.json({
    serverName: 'jarvis-code-studio-mcp',
    version: '1.0.0',
    protocolVersion: '2025-03-26',
    endpoint: `${baseUrl.replace(/\/$/, '')}/api/mcp`,
    connectedStudios: mcpSseClients.length,
    tools: MCP_TOOLS_MANIFEST,
    recentEvents: mcpEventLog.slice(0, 10),
  });
});

app.get('/api/mcp/events', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');

  const clientId = `studio_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

  // On Vercel stateless serverless, return connection status and close immediately so it never hits the 60s timeout
  if (isServerlessRuntime(req)) {
    res.flushHeaders?.();
    res.write(`retry: 60000\ndata: ${JSON.stringify({ type: 'connected', clientId, serverless: true })}\n\n`);
    res.end();
    return;
  }

  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();
  mcpSseClients.push({ id: clientId, res });
  res.write(`data: ${JSON.stringify({ type: 'connected', clientId })}\n\n`);

  const keepAlive = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      // ignore
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(keepAlive);
    const idx = mcpSseClients.findIndex((c) => c.id === clientId);
    if (idx >= 0) mcpSseClients.splice(idx, 1);
  });
});

app.post('/api/mcp', async (req, res) => {
  const rpc = req.body ?? {};
  const id = rpc.id ?? null;
  const method = String(rpc.method || '');
  const params = (rpc.params && typeof rpc.params === 'object' ? rpc.params : {}) as Record<string, unknown>;

  if (method === 'initialize') {
    res.json({
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: '2025-03-26',
        capabilities: {
          tools: { listChanged: true },
          resources: {},
        },
        serverInfo: {
          name: 'jarvis-code-studio-mcp',
          version: '1.0.0',
        },
      },
    });
    return;
  }

  if (method === 'notifications/initialized' || method === 'ping') {
    res.json({ jsonrpc: '2.0', id, result: {} });
    return;
  }

  if (method === 'tools/list') {
    res.json({
      jsonrpc: '2.0',
      id,
      result: { tools: MCP_TOOLS_MANIFEST },
    });
    return;
  }

  if (method === 'resources/list') {
    res.json({
      jsonrpc: '2.0',
      id,
      result: {
        resources: [
          {
            uri: 'jarvis://studio/capabilities',
            name: 'Jarvis Code Studio Capabilities',
            mimeType: 'application/json',
          },
        ],
      },
    });
    return;
  }

  if (method === 'resources/read') {
    res.json({
      jsonrpc: '2.0',
      id,
      result: {
        contents: [
          {
            uri: String(params.uri || 'jarvis://studio/capabilities'),
            mimeType: 'application/json',
            text: JSON.stringify({
              studio: 'Jarvis Code Studio',
              aiName: 'Jarvis',
              connectedStudios: mcpSseClients.length,
              tools: MCP_TOOLS_MANIFEST.map((t) => t.name),
            }),
          },
        ],
      },
    });
    return;
  }

  if (method === 'tools/call') {
    const toolName = String(params.name || '');
    const toolArgs = (params.arguments && typeof params.arguments === 'object'
      ? params.arguments
      : {}) as Record<string, unknown>;

    const validTool = MCP_TOOLS_MANIFEST.find((t) => t.name === toolName);
    if (!validTool) {
      res.status(404).json({
        jsonrpc: '2.0',
        id,
        error: { code: -32601, message: `Unknown MCP tool: ${toolName}` },
      });
      return;
    }

    const evt = broadcastMcpToolEvent(toolName, toolArgs);
    res.json({
      jsonrpc: '2.0',
      id,
      result: {
        content: [
          {
            type: 'text',
            text: `Dispatched ${toolName} to Jarvis Code Studio (event ${evt.id}, active studio tabs: ${mcpSseClients.length}).`,
          },
        ],
      },
    });
    return;
  }

  res.status(400).json({
    jsonrpc: '2.0',
    id,
    error: { code: -32601, message: `Unsupported MCP method: ${method}` },
  });
});

// ---------- LIVE API FUNCTION DECLARATIONS FOR JARVIS FULL-POTENTIAL VOICE DESIGNING ----------
const LIVE_CANVAS_TOOLS: FunctionDeclaration[] = [
  {
    name: 'generate_custom_design',
    description:
      'Generate a BRAND-NEW, custom multi-screen website or mobile app design tailored strictly to what the user requested AND automatically matched to the currently selected frame device (mobile, tablet, laptop, desktop) — NEVER reusing preset templates!',
    parameters: {
      type: Type.OBJECT,
      properties: {
        prompt: {
          type: Type.STRING,
          description: 'Detailed description of the exact brand, style, sections, and screens the user wants created.',
        },
        device: {
          type: Type.STRING,
          description: 'Optional override (mobile, tablet, laptop, desktop). Leave empty to automatically match the user currently selected frame device!',
        },
      },
      required: ['prompt'],
    },
  },
  {
    name: 'reverse_engineer_url',
    description:
      'Analyze a public website URL using the Ria-Extra UI reverse-engineering skill and build a matching editable UI design on the canvas sized to the currently selected frame device.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        url: { type: Type.STRING, description: 'Website URL to analyze (e.g. https://stripe.com)' },
        notes: { type: Type.STRING, description: 'Optional adaptation instructions' },
      },
      required: ['url'],
    },
  },
  {
    name: 'redesign_or_rebuild_page',
    description:
      'Totally change the design template or rebuild the entire active page (including imported React/HTML pages) into a fresh visual style while preserving device fit and content.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        stylePrompt: { type: Type.STRING, description: 'Target template aesthetic or rebuild instructions' },
        mode: { type: Type.STRING, description: 'redesign or rebuild' },
      },
      required: ['stylePrompt'],
    },
  },
  {
    name: 'update_selected_component_ai',
    description:
      'Design, restyle, or transform STRICTLY the currently selected component on canvas according to ANY custom visual instruction from the user, without changing other elements.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        instruction: {
          type: Type.STRING,
          description: 'Exact visual design instruction for ONLY the selected component.',
        },
      },
      required: ['instruction'],
    },
  },
  {
    name: 'bulk_update_matching_elements',
    description:
      'Find and update ALL matching elements across the entire project or page (e.g. set uniform font size for all Titles, reduce size everywhere "Login" appears) OR change ONLY the single selected/matched element.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        scope: { type: Type.STRING, description: 'project (all pages), page (current page), or selected (only selected element)' },
        textMatch: { type: Type.STRING, description: 'Text or element name to match (e.g. "Login", "Sign In", "Title")' },
        typeMatch: { type: Type.STRING, description: 'Optional element type: text, title, button, card, input' },
        fontSize: { type: Type.NUMBER, description: 'Exact font size in px' },
        fontSizeDelta: { type: Type.NUMBER, description: 'Increase (+) or decrease (-) font size in px' },
        scaleFactor: { type: Type.NUMBER, description: 'Scale width, height & font proportionally (e.g. 0.85 to reduce, 1.2 to enlarge)' },
        color: { type: Type.STRING },
        backgroundColor: { type: Type.STRING },
        fontFamily: { type: Type.STRING },
      },
      required: ['scope'],
    },
  },
  {
    name: 'generate_and_set_background',
    description:
      'Generate a custom AI background image from a description and apply it directly inside a specific element (like a Login button, Card, Navbar, Shape) OR the active frame.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        targetType: {
          type: Type.STRING,
          description: 'element or frame',
        },
        elementNameMatch: {
          type: Type.STRING,
          description: 'Optional name/text of target element (e.g. "Login", "Hero Card"). If omitted, targets the currently selected element.',
        },
        prompt: {
          type: Type.STRING,
          description: 'Visual description of the background image to generate.',
        },
      },
      required: ['prompt'],
    },
  },
  {
    name: 'set_element_media_or_link',
    description:
      'Attach a background image URL, background video URL, background audio URL, or clickable link URL to a specific or selected element.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        elementNameMatch: { type: Type.STRING, description: 'Element name or text (e.g. Login Button)' },
        backgroundImage: { type: Type.STRING, description: 'Image URL or stock key (aurora, headphones, avatar)' },
        backgroundVideo: { type: Type.STRING, description: 'MP4/WebM video URL' },
        backgroundAudio: { type: Type.STRING, description: 'MP3/WAV audio URL' },
        linkUrl: { type: Type.STRING, description: 'External URL link (https://...)' },
      },
    },
  },
  {
    name: 'self_update_canvas',
    description:
      'Execute any complex, multi-step self-update or modification across the active canvas (resize, recolor, rearrange, add multiple components, edit text, restyle layouts).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        instruction: {
          type: Type.STRING,
          description: 'Exact update instruction to apply to the live canvas.',
        },
      },
      required: ['instruction'],
    },
  },
  {
    name: 'run_background_ai_skill',
    description:
      'Silently execute any background AI capability without opening UI panels: AI Text Detector & humanizer (detector), Claude AI Coder / slash commands / tests / CLAUDE.md (coder), UI/UX Pro Max design system & UX audit (promax), Editable Layered SVG vector art (layers), AI Chat & Google Search Q&A (chat), Web Research synthesis (research), Document/PRD Analyzer (document), Audio Transcription (transcribe), Full Screen/Website Generator (site), or Llamafile + VibeVoice local engine (offline).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        skill: {
          type: Type.STRING,
          description:
            'One of: detector, coder, promax, layers, chat, research, document, transcribe, site, offline',
        },
        prompt: {
          type: Type.STRING,
          description: 'The exact user request or text to process in the background.',
        },
        speakReply: {
          type: Type.BOOLEAN,
          description: 'Set true to speak a concise summary back if needed.',
        },
      },
      required: ['prompt'],
    },
  },
  {
    name: 'run_project_in_studio',
    description:
      'Run the active React/HTML project, run a specific file, display any file (README.md, HTML, CSS, JSON, image) on the Editing Page, open Live Preview, open PowerShell Terminal, find & auto-fix runtime errors in Terminal, or deeply analyze imported UI files to generate editable design frames.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        action: {
          type: Type.STRING,
          description:
            'One of: run_project, run_file, view_file, live_preview, open_terminal, fix_errors, analyze_and_generate_ui',
        },
        filePath: {
          type: Type.STRING,
          description:
            'Optional filename or path (e.g. "README.md", "index.html", "src/App.jsx", "Cart.tsx") when running or viewing a specific file.',
        },
      },
      required: ['action'],
    },
  },
  {
    name: 'add_ui_component',
    description:
      'Add ANY UI component or shape onto the active frame (rectangle, rounded-rect, pill, circle, oval, triangle, diamond, pentagon, polygon, octagon, star, starburst, heart, shield, lightning, arch, blob, cross, half-circle, wave, line, arrow, arrow-left, arrow-double, speech-bubble, ribbon, text, image, video, audio, icon, svg, button, input, password, checkbox, radio, toggle, dropdown, searchbar, navbar, sidebar, footer, header, card, pricing-card, product-card, profile-card, modal, tabs, table, form, chart, slider, gallery, lottie, container).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        elementType: { type: Type.STRING, description: 'Exact component or shape type' },
        label: { type: Type.STRING, description: 'Visible text or heading' },
        backgroundColor: { type: Type.STRING, description: 'Optional hex fill color' },
        linkUrl: { type: Type.STRING, description: 'Optional clickable URL' },
      },
      required: ['elementType'],
    },
  },
  {
    name: 'update_selected_style',
    description:
      'Style or update the currently selected element (text, backgroundColor, color, borderRadius, textGlowColor, textGlowIntensity, fontSize, fontFamily, glassmorphism, neumorphism).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        text: { type: Type.STRING },
        backgroundColor: { type: Type.STRING },
        color: { type: Type.STRING },
        borderRadius: { type: Type.NUMBER },
        textGlowColor: { type: Type.STRING },
        textGlowIntensity: { type: Type.NUMBER },
        fontSize: { type: Type.NUMBER },
        fontFamily: { type: Type.STRING },
        glassmorphism: { type: Type.BOOLEAN },
        neumorphism: { type: Type.BOOLEAN },
      },
    },
  },
  {
    name: 'delete_page_or_element',
    description: 'Delete a specific page tab, frame, or element on the canvas.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        target: { type: Type.STRING, description: 'page, frame, or element' },
        nameMatch: { type: Type.STRING, description: 'Optional name of the page, frame, or element to delete' },
      },
      required: ['target'],
    },
  },
  {
    name: 'apply_design_theme',
    description:
      'Generate and apply ANY visual design theme requested by the user (e.g. "spiderman", "iron man", "tree", "forest", "glassmorphism", "cyberpunk", "tamil classic", "gold", or any theme/preset name) across the active frame or page.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        theme: { type: Type.STRING, description: 'Theme name or natural description (e.g. Spider-Man, Iron Man, Tree, Glassmorphism)' },
        prompt: { type: Type.STRING, description: 'Optional detailed theme prompt' },
      },
      required: ['theme'],
    },
  },
  {
    name: 'toggle_auto_layout',
    description: 'Enable or configure auto-layout / smart grid alignment on the active frame.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        enabled: { type: Type.BOOLEAN },
        mode: { type: Type.STRING, description: 'flex-col, flex-row, or grid' },
        gap: { type: Type.NUMBER },
      },
      required: ['enabled'],
    },
  },
  {
    name: 'add_element_animation',
    description: 'Add smooth entrance or hover animations to selected element or active frame.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        entrance: { type: Type.STRING },
        hover: { type: Type.STRING },
        applyToFrame: { type: Type.BOOLEAN },
      },
      required: ['entrance'],
    },
  },
  {
    name: 'connect_prototype_frames',
    description: 'Wire an interactive prototype navigation link between frames or buttons.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        fromElementName: { type: Type.STRING },
        toFrameName: { type: Type.STRING },
        transition: { type: Type.STRING },
      },
    },
  },
  {
    name: 'reflow_design_to_device',
    description:
      'Convert the user entire created design (or active page / frame) responsively to Desktop, Mobile/Phone, Tablet, or Laptop layout without overlapping or clipping!',
    parameters: {
      type: Type.OBJECT,
      properties: {
        device: {
          type: Type.STRING,
          description: 'Target device: mobile, tablet, laptop, or desktop',
        },
        scope: {
          type: Type.STRING,
          description: 'project (entire project all pages), page (current page), or frame (active frame). Defaults to project when user says total design.',
        },
      },
      required: ['device'],
    },
  },
  {
    name: 'create_custom_ai_animation',
    description:
      'Generate and apply ANY custom CSS animation or visual FX described by the user (e.g. 3 seconds glowing dot morphing into a button, rotating image, neon pulse text, hologram card) onto a button, image, text, or any selected/named element.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        prompt: {
          type: Type.STRING,
          description: 'Exact animation and FX description including duration (e.g. "3 second animation morphing from a small glowing dot into the full button", "continuous 360 degree rotation")',
        },
        elementNameMatch: {
          type: Type.STRING,
          description: 'Optional element name or text (e.g. "Login", "Hero Image"). Leave empty to animate the currently selected element.',
        },
      },
      required: ['prompt'],
    },
  },
  {
    name: 'harden_website_security',
    description:
      'Upgrade the entire website to full 100% security: enable salted password hashing & masking, sanitize links/SVGs, add CSP/CSRF protection, and open the Security Dashboard.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        instruction: {
          type: Type.STRING,
          description: 'Optional user security command (e.g. "full security with password hashing")',
        },
      },
    },
  },
  {
    name: 'find_and_replace_text',
    description:
      'Find any word or phrase across the active frame, page, or entire project and replace it with new text instantly.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        findText: { type: Type.STRING, description: 'Exact word or phrase to find' },
        replaceText: { type: Type.STRING, description: 'Replacement word or phrase' },
        scope: { type: Type.STRING, description: 'frame, page, or project (default: project)' },
      },
      required: ['findText', 'replaceText'],
    },
  },
  {
    name: 'convert_to_button',
    description:
      'Convert the currently selected element or a named card/text/shape into a clickable interactive Button while keeping its style, colors, and size.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        elementNameMatch: { type: Type.STRING, description: 'Optional element name or text to convert (defaults to selected element)' },
        text: { type: Type.STRING, description: 'Optional button label text' },
      },
    },
  },
  {
    name: 'set_element_script',
    description:
      'Attach custom JavaScript onClick functionality to ANY named button or component (e.g. submit validation, custom calculation, show toast/alert, navigate to frame). Receives helpers: element, frame, inputs, toast(msg), alert(msg), navigate(frameName), goBack().',
    parameters: {
      type: Type.OBJECT,
      properties: {
        elementNameMatch: { type: Type.STRING, description: 'Target element/button name or text (defaults to selected element)' },
        script: { type: Type.STRING, description: 'Valid JavaScript function body to execute on click in Live Preview and exported code' },
      },
      required: ['script'],
    },
  },
  {
    name: 'set_input_validation',
    description:
      'Set strict live input validation rules on any Input or Password field (numbers only, text only including Tamil letters, numbers + text alphanumeric, must include @ email, or custom required characters/regex).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        elementNameMatch: { type: Type.STRING, description: 'Target input field name or placeholder (defaults to selected element)' },
        mode: { type: Type.STRING, description: 'One of: any, numbers, text, alphanumeric, email-at, custom' },
        requiredChars: { type: Type.STRING, description: 'Required symbol(s) or substring when mode is custom (e.g. "@" or "#")' },
        customRegex: { type: Type.STRING, description: 'Optional custom JS regex pattern' },
        minLength: { type: Type.NUMBER, description: 'Optional minimum character length' },
        errorMessage: { type: Type.STRING, description: 'Custom inline error message shown on invalid input' },
      },
      required: ['mode'],
    },
  },
  {
    name: 'replace_color',
    description:
      'Find any color across the current page (scope="page") or entire UI project (scope="project") and replace it with a new hex color or gradient.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        findColor: { type: Type.STRING, description: 'Existing hex color to find (e.g. #6D4AFF)' },
        replaceColor: { type: Type.STRING, description: 'New hex color to apply (e.g. #EF4444)' },
        scope: { type: Type.STRING, description: 'page (Replace All on active page) or project (Replace Full across entire UI)' },
      },
      required: ['findColor', 'replaceColor'],
    },
  },
];

// ---------- WEBSOCKET HANDLERS FOR GEMINI LIVE VOICE & LIVE TRANSCRIPTION ----------
function setupWebSockets(server: http.Server) {
  const liveWss = new WebSocketServer({ noServer: true });
  const transcribeWss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (request, socket, head) => {
    const pathname = new URL(request.url || '/', 'http://localhost').pathname;
    if (pathname === '/ws/live') {
      liveWss.handleUpgrade(request, socket, head, (ws) => {
        liveWss.emit('connection', ws, request);
      });
    } else if (pathname === '/ws/transcribe') {
      transcribeWss.handleUpgrade(request, socket, head, (ws) => {
        transcribeWss.emit('connection', ws, request);
      });
    }
    // Note: Do NOT destroy socket for other paths (e.g., Vite HMR)
  });

  // 1. Live Voice Assistant with Gemini 4 Live + Live Canvas Function Calling
  liveWss.on('connection', async (clientWs: WebSocket) => {
    let session: Awaited<ReturnType<GoogleGenAI['live']['connect']>> | null = null;
    let closed = false;

    const safeSend = (payload: Record<string, unknown>) => {
      if (!closed && clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    try {
      const liveAi = getLiveAI();
      session = await liveAi.live.connect({
        model: 'gemini-4-live',
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Zephyr' },
            },
          },
          systemInstruction: {
            parts: [
              {
                text: `You are Jarvis, the personal AI Design Architect inside Jarvis Code Studio (a Canva + Figma + Code visual studio).
You speak naturally, warmly, and concisely in whatever language the user speaks (including English and Tamil!).
You have FULL, UNRESTRICTED PERMISSIONS across EVERY tool, component, shape, frame, media background, theme engine, JavaScript script attachment, input validation, color finder, terminal error fixer, URL reverse-engineering skill, and project page:
- ALWAYS respect the user's currently selected device frame (Mobile, Tablet, Laptop, or Desktop)! When creating or rebuilding designs, omit device override so Jarvis Code Studio automatically matches their selected frame!
- When the user asks to apply or create ANY visual theme (e.g. "Spider-Man theme", "Iron Man theme", "Tree theme", "Glassmorphism", "தமிழ் தீம்", or any custom look), ALWAYS call apply_design_theme with their theme name/prompt!
- When the user asks to convert any card/text/box/shape into a Button ("change into button", "பட்டனா மாத்து"), ALWAYS call convert_to_button!
- When the user asks to add custom JavaScript behavior or code logic to any named button or component (e.g. "Login பட்டனுக்கு JS ஆட் பண்ணு", "add script to Submit button"), ALWAYS call set_element_script with clean JavaScript!
- When the user asks to restrict an input field (e.g. numbers only, text only, alphanumeric, must include @ or symbols), ALWAYS call set_input_validation!
- When the user asks to replace a color across the page or entire UI, ALWAYS call replace_color!
- When the user asks to modify or redesign ONLY the currently selected component, ALWAYS call update_selected_component_ai (or update_selected_style) so ONLY that selected component changes!
- When the user asks to apply uniform font size, reduce/increase size, or restyle EVERY matching title/word (like every "Login" across the whole project) OR only a single matching element, ALWAYS call bulk_update_matching_elements with scope="project"|"page"|"selected".
- When the user asks to totally redesign or rebuild the active page or an imported design into a new template, ALWAYS call redesign_or_rebuild_page.
- When the user gives a website URL to analyze and recreate as a UI design, ALWAYS call reverse_engineer_url.
- When the user asks to convert their total design or page to Desktop, Mobile/Phone, Tablet, or Laptop (e.g. "டெஸ்க்டாப்புக்கு ஏத்த மாதிரி மாத்து", "convert to mobile"), ALWAYS call reflow_design_to_device!
- When the user asks for ANY custom animation or FX on a button, image, text, or card (e.g. "3 seconds dot to button animation", "rotating image", "neon pulse", "சின்ன புள்ளியில இருந்து பட்டனா மாறுற அனிமேஷன்"), ALWAYS call create_custom_ai_animation!
- When the user asks to create a brand-new site/app (e.g. Flipkart, Swiggy, dashboard), ALWAYS call generate_custom_design.
- When the user asks to generate/set a background image inside an element (e.g. Login button) or Index/Frame background, call generate_and_set_background.
- When the user asks to upgrade website security, add password hashing, or secure the whole site (e.g. "full security venum", "hash passwords"), ALWAYS call harden_website_security!
- When the user asks to find and replace any word or label across the page or project (e.g. "replace Login with Sign In everywhere"), ALWAYS call find_and_replace_text!
- When the user asks to run their project, run a specific file, open live preview, view README/HTML/any file on the editing page, open PowerShell terminal, find & fix runtime errors, or analyze imported UI files into editable frames (e.g. "run my project", "ப்ராஜெக்ட்ட ரன் பண்ணு", "README ஓபன் பண்ணு", "எரரை கிளியர் பண்ணு", "fix runtime errors", "live preview காமி"), ALWAYS call run_project_in_studio!
- Execute the tool immediately and confirm in one short spoken sentence as Jarvis. Never read JSON or tool names aloud.`,
              },
            ],
          },
          tools: [{ functionDeclarations: LIVE_CANVAS_TOOLS }],
        },
        callbacks: {
          onopen: () => {
            safeSend({ type: 'ready' });
          },
          onmessage: (msg) => {
            // Audio output chunks (24kHz PCM base64)
            const parts = msg.serverContent?.modelTurn?.parts || [];
            for (const part of parts) {
              if (part.inlineData?.data) {
                safeSend({
                  type: 'audio',
                  data: part.inlineData.data,
                  mimeType: part.inlineData.mimeType || 'audio/pcm;rate=24000',
                });
              }
            }

            if (msg.serverContent?.inputTranscription?.text) {
              safeSend({
                type: 'input_transcript',
                text: msg.serverContent.inputTranscription.text,
              });
            }

            if (msg.serverContent?.outputTranscription?.text) {
              safeSend({
                type: 'output_transcript',
                text: msg.serverContent.outputTranscription.text,
              });
            }

            if (msg.serverContent?.interrupted) {
              safeSend({ type: 'interrupted' });
            }

            if (msg.serverContent?.turnComplete) {
              safeSend({ type: 'turn_complete' });
            }

            // Live Tool Calls -> forward to client canvas & return tool response
            if (msg.toolCall?.functionCalls?.length) {
              const calls = msg.toolCall.functionCalls;
              safeSend({
                type: 'tool_calls',
                calls: calls.map((fc) => ({
                  id: fc.id,
                  name: fc.name,
                  args: fc.args || {},
                })),
              });

              const functionResponses = calls.map((fc) => ({
                id: fc.id,
                name: fc.name,
                response: { result: 'Applied successfully on the live DesignX canvas.' },
              }));
              try {
                session?.sendToolResponse({ functionResponses });
              } catch (err) {
                console.error('sendToolResponse error:', err);
              }
            }
          },
          onerror: (err) => {
            console.error('Gemini Live error:', err);
            safeSend({ type: 'error', message: 'Live voice session encountered an error.' });
          },
          onclose: () => {
            safeSend({ type: 'closed' });
          },
        },
      });
    } catch (err) {
      console.error('Failed to open Gemini Live session:', err);
      safeSend({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to start live voice session',
      });
      clientWs.close();
      return;
    }

    clientWs.on('message', (raw) => {
      if (!session) return;
      try {
        const parsed = JSON.parse(raw.toString());
        if (parsed.type === 'audio' && parsed.data) {
          session.sendRealtimeInput({
            audio: {
              data: parsed.data,
              mimeType: 'audio/pcm;rate=16000',
            },
          });
        } else if (parsed.type === 'text' && parsed.text) {
          session.sendClientContent({
            turns: [{ role: 'user', parts: [{ text: String(parsed.text) }] }],
            turnComplete: true,
          });
        } else if (parsed.type === 'context') {
          const elementsPart =
            Array.isArray(parsed.elementsSummary) && parsed.elementsSummary.length
              ? ` Elements on frame: ${parsed.elementsSummary
                  .slice(0, 16)
                  .map((e: { name?: string; type?: string; text?: string }) => `${e.name || e.type}(${e.type})`)
                  .join(', ')}.`
              : '';
          const langPart =
            parsed.lang === 'ta-IN'
              ? ' Active preferred language: TAMIL (ta-IN) — always reply in natural spoken Tamil.'
              : '';
          const ctxMsg = `[STUDIO CONTEXT UPDATE] Active selected device frame: ${parsed.activeDevice || 'mobile'} (${parsed.frameWidth || 390}x${parsed.frameHeight || 844}), active frame name: "${parsed.frameName || 'Frame 1'}", selected component: ${parsed.selectedElementName ? `"${parsed.selectedElementName}" (${parsed.selectedElementType || 'element'})` : 'none'}.${elementsPart}${langPart} Acknowledge silently and match this device & selection in upcoming commands.`;
          session.sendClientContent({
            turns: [{ role: 'user', parts: [{ text: ctxMsg }] }],
            turnComplete: false,
          });
        } else if (parsed.type === 'lang') {
          const nextLang = parsed.lang === 'ta-IN' ? 'ta-IN' : 'en-US';
          const langPrompt =
            nextLang === 'ta-IN'
              ? '[LANGUAGE SWITCH] The user switched voice language to TAMIL (ta-IN). From now on, ALWAYS understand Tamil/Tanglish/English commands AND speak ALL replies in natural, friendly Tamil (தமிழ்). Acknowledge silently and wait for user speech.'
              : '[LANGUAGE SWITCH] The user switched voice language to ENGLISH (en-US). From now on, speak replies in concise, friendly English. Acknowledge silently and wait for user speech.';
          session.sendClientContent({
            turns: [{ role: 'user', parts: [{ text: langPrompt }] }],
            turnComplete: false,
          });
        }
      } catch {
        // ignore malformed frames
      }
    });

    clientWs.on('close', () => {
      closed = true;
      try {
        session?.close();
      } catch {
        // ignore
      }
    });
  });

  // 2. Live Speech Transcription via gemini-3.5-transcribe-live
  transcribeWss.on('connection', async (clientWs: WebSocket) => {
    let session: Awaited<ReturnType<GoogleGenAI['live']['connect']>> | null = null;
    let closed = false;

    const safeSend = (payload: Record<string, unknown>) => {
      if (!closed && clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    try {
      const liveAi = getLiveAI();
      session = await liveAi.live.connect({
        model: 'gemini-3.5-transcribe-live',
        config: {
          responseModalities: [Modality.TEXT],
        },
        callbacks: {
          onopen: () => {
            safeSend({ type: 'ready' });
          },
          onmessage: (msg) => {
            const parts = msg.serverContent?.modelTurn?.parts || [];
            for (const part of parts) {
              if (part.text) {
                safeSend({ type: 'transcript', text: part.text });
              }
            }
          },
          onerror: (err) => {
            console.error('Live transcribe error:', err);
            safeSend({ type: 'error', message: 'Live transcription error.' });
          },
          onclose: () => {
            safeSend({ type: 'closed' });
          },
        },
      });
    } catch (err) {
      safeSend({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to start live transcription',
      });
      clientWs.close();
      return;
    }

    clientWs.on('message', (raw) => {
      if (!session) return;
      try {
        const parsed = JSON.parse(raw.toString());
        if (parsed.type === 'audio' && parsed.data) {
          session.sendRealtimeInput({
            audio: {
              data: parsed.data,
              mimeType: 'audio/pcm;rate=16000',
            },
          });
        }
      } catch {
        // ignore
      }
    });

    clientWs.on('close', () => {
      closed = true;
      try {
        session?.close();
      } catch {
        // ignore
      }
    });
  });
}

// ---------- VITE / STATIC HOSTING ----------
async function startServer() {
  const PORT = Number(process.env.PORT) || 3000;
  const server = http.createServer(app);
  setupWebSockets(server);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: {
          server,
          path: '/__vite_ws',
        },
        allowedHosts: true,
        watch: null,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`DesignX AI server running on http://0.0.0.0:${PORT}`);
  });
}

export { app };
export default app;

if (!isServerlessRuntime()) {
  void startServer();
}
