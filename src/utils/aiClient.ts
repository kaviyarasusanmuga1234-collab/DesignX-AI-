import { authFetch } from '../lib/firebase';
import { buildDeterministicThemeFromPrompt, resolveThemeFromPrompt } from '../data/themesAndCatalogs';
import { AICommandResponse, DesignPage, DesignProject, DeviceType, ThemePreset } from '../types/design';
import {
  buildInstantSiteBlueprint,
  detectBlueprintCategory,
} from './instantBlueprintEngine';
import {
  generateOfflineArtSvg,
  generateOfflineSiteBlueprint,
  isOfflineAiPreferred,
  parseDeterministicStyleCommand,
  queryLocalLlamafile,
  runOfflineCommand,
} from './offlineAiEngine';

function tryInstantCommandFastPath(payload: {
  command: string;
  page: DesignPage;
  selectedFrameId: string | null;
  selectedElementId: string | null;
}): AICommandResponse | null {
  const cmd = (payload.command || '').trim();
  if (!cmd) return null;
  const lower = cmd.toLowerCase();

  // 1. Instant multi-screen / page creation (e-commerce, login, dashboard, portfolio, food, fintech, landing)
  const isCreationIntent =
    /(create|build|make|design|generate|new|உருவாக்கு|கிரியேட்|பண்ணு|டிசைன்)/i.test(cmd);
  const category = detectBlueprintCategory(cmd);
  if (isCreationIntent && category && !payload.selectedElementId) {
    const activeFrame =
      payload.page.frames.find((f) => f.id === payload.selectedFrameId) ||
      payload.page.frames[0];
    const targetDevice: DeviceType = /mobile|phone|மொபைல்/i.test(lower)
      ? 'mobile'
      : /tablet|டேப்/i.test(lower)
        ? 'tablet'
        : /desktop|டெஸ்க்டாப்/i.test(lower)
          ? 'desktop'
          : /laptop|லேப்டாப்/i.test(lower)
            ? 'laptop'
            : activeFrame?.device || 'desktop';
    const bp = buildInstantSiteBlueprint(cmd, targetDevice);
    return {
      summary: bp.summary,
      spokenReply: `Created ${bp.pageName} instantly.`,
      actions: bp.frames.map((frame) => ({
        type: 'create_frame',
        payload: {
          name: frame.name,
          device: frame.device,
          backgroundColor: frame.backgroundColor,
          gradient: frame.gradient,
          elements: frame.elements,
        },
      })),
    };
  }

  // 2. Instant device reflow
  if (
    /(mobile|phone|desktop|laptop|tablet|மொபைல்|டெஸ்க்டாப்|லேப்டாப்)/i.test(cmd) &&
    /(convert|reflow|switch|adapt|change|மாத்து|மாற்று)/i.test(cmd)
  ) {
    const device: DeviceType = /mobile|phone|மொபைல்/i.test(cmd)
      ? 'mobile'
      : /tablet/i.test(cmd)
        ? 'tablet'
        : /laptop|லேப்டாப்/i.test(cmd)
          ? 'laptop'
          : 'desktop';
    return {
      summary: `Reflowed design to ${device}`,
      spokenReply: `Switched your layout to ${device} view.`,
      actions: [{ type: 'reflow_device', payload: { device, scope: 'project' } }],
    };
  }

  // 3. Instant theme switch (matches Spiderman, Ironman, Tree, Glassmorphism, 100+ themes)
  if (/(theme|தீம்|spiderman|iron\s*man|glassmorphism|minimal\s*light|off-?green|off-?red|pastel)/i.test(lower) && cmd.length < 95 && !isCreationIntent) {
    const matchedTheme = resolveThemeFromPrompt(cmd);
    if (matchedTheme) {
      return {
        summary: `Applied ${matchedTheme.name} theme`,
        spokenReply: `Applied the ${matchedTheme.name} theme.`,
        actions: [{ type: 'apply_theme', payload: { theme: matchedTheme.id, prompt: cmd } }],
      };
    }
    const fallbackTheme = buildDeterministicThemeFromPrompt(cmd);
    return {
      summary: `Generated ${fallbackTheme.name} theme`,
      spokenReply: `Generated and applied the ${fallbackTheme.name} theme.`,
      actions: [{ type: 'generate_theme', payload: { prompt: cmd } }],
    };
  }

  // 4. Instant single element insertion (short commands)
  if (/^(add|insert|create)\s+(a\s+)?(button|card|input|searchbar|navbar|chart|table)\b/i.test(lower) && cmd.length < 60) {
    const typeMatch = lower.match(/\b(button|card|input|searchbar|navbar|chart|table)\b/);
    const elType = typeMatch?.[1] || 'button';
    return {
      summary: `Added ${elType}`,
      spokenReply: `Added a new ${elType} to your screen.`,
      actions: [
        {
          type: 'add_element',
          payload: {
            type: elType,
            name: elType.charAt(0).toUpperCase() + elType.slice(1),
            text: elType === 'button' ? 'Get Started →' : elType === 'card' ? 'Feature Card' : undefined,
          },
        },
      ],
    };
  }

  // 5. Instant deterministic style mutation (background color, text color, corners, text glow)
  const strippedCmd = cmd.includes('Request:')
    ? cmd.slice(cmd.lastIndexOf('Request:') + 'Request:'.length).trim()
    : cmd;
  if (
    strippedCmd.length > 0 &&
    strippedCmd.length < 90 &&
    !/(redesign|modern|professional|aesthetic|vision|like\s+apple|rebuild|animate)/i.test(strippedCmd)
  ) {
    const quickStyle = parseDeterministicStyleCommand(payload);
    if (quickStyle && quickStyle.actions.length > 0) {
      return quickStyle;
    }
  }

  return null;
}

export async function runAICommand(payload: {
  command: string;
  page: DesignPage;
  selectedFrameId: string | null;
  selectedElementId: string | null;
  confirmed?: boolean;
}): Promise<AICommandResponse> {
  // Instant <5ms fast-path for common creation/layout/theme actions
  const instantHit = tryInstantCommandFastPath(payload);
  if (instantHit) {
    return instantHit;
  }

  if (isOfflineAiPreferred()) {
    return runOfflineCommand(payload);
  }

  const canvasSummary = {
    pageName: payload.page.name,
    frames: payload.page.frames.map((f) => ({
      id: f.id,
      name: f.name,
      device: f.device,
      width: f.width,
      height: f.height,
      backgroundType: f.backgroundType,
      backgroundColor: f.backgroundColor,
      elements: f.elements.map((e) => ({
        id: e.id,
        name: e.name,
        type: e.type,
        x: e.x,
        y: e.y,
        width: e.width,
        height: e.height,
        text: e.props.text || e.props.placeholder || '',
        fillType: e.style.fillType,
        backgroundColor: e.style.backgroundColor,
        color: e.style.color,
        fontSize: e.style.fontSize,
        borderRadius: e.style.borderRadius,
        useIndividualRadius: e.style.useIndividualRadius,
        corners: e.style.corners,
        textGlowColor: e.style.textGlowColor,
        textGlowIntensity: e.style.textGlowIntensity,
      })),
    })),
    connections: payload.page.connections,
  };

  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 9000);
    const res = await authFetch('/api/ai/command', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        command: payload.command,
        canvasSummary,
        selectedFrameId: payload.selectedFrameId,
        selectedElementId: payload.selectedElementId,
        confirmed: payload.confirmed,
      }),
    });
    window.clearTimeout(timer);
    const data = (await res.json()) as AICommandResponse & { fallback?: boolean };
    if (!res.ok) {
      throw new Error((data as { error?: string }).error || 'AI design command failed');
    }
    if (data.fallback || !Array.isArray(data.actions) || data.actions.length === 0) {
      const localFallback = parseDeterministicStyleCommand(payload);
      if (localFallback) return localFallback;
      if (data.fallback) return runOfflineCommand(payload);
    }
    return data;
  } catch {
    return runOfflineCommand(payload);
  }
}

export async function generateAISite(
  prompt: string,
  device: DeviceType,
  options?: { mode?: 'instant' | 'deep-ai' }
) {
  const mode = options?.mode || 'instant';

  // Instant mode (<10ms) for instant project, e-commerce, login, dashboard, landing generation
  if (mode === 'instant' || isOfflineAiPreferred()) {
    return buildInstantSiteBlueprint(prompt, device);
  }

  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 11000);
    const res = await authFetch('/api/ai/generate-site', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({ prompt, device }),
    });
    window.clearTimeout(timer);
    const data = await res.json();
    if (!res.ok || data?.fallback || !Array.isArray(data?.frames)) {
      return generateOfflineSiteBlueprint(prompt, device);
    }
    return data;
  } catch {
    return generateOfflineSiteBlueprint(prompt, device);
  }
}

export async function generateAIAsset(
  prompt: string,
  kind: 'logo' | 'icon' | 'illustration' | 'background',
  targetWidth = 240,
  targetHeight = 180
) {
  if (isOfflineAiPreferred()) {
    const art = generateOfflineArtSvg(prompt, targetWidth, targetHeight, kind);
    return { name: art.title, svg: art.svg, width: targetWidth, height: targetHeight };
  }
  try {
    const res = await authFetch('/api/ai/generate-asset', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, kind }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'AI asset generation failed');
    }
    return data as { name: string; svg: string; width?: number; height?: number };
  } catch {
    const art = generateOfflineArtSvg(prompt, targetWidth, targetHeight, kind);
    return { name: art.title, svg: art.svg, width: targetWidth, height: targetHeight };
  }
}

export async function generateLayeredSVG(
  prompt: string,
  style: string,
  aspect: '4:3' | '1:1' | '16:9'
) {
  const dims =
    aspect === '16:9'
      ? { width: 640, height: 360 }
      : aspect === '1:1'
        ? { width: 440, height: 440 }
        : { width: 520, height: 390 };

  if (isOfflineAiPreferred()) {
    const art = generateOfflineArtSvg(`${prompt} (${style})`, dims.width, dims.height, 'illustration');
    return { title: art.title, svg: art.svg, width: dims.width, height: dims.height };
  }
  try {
    const res = await authFetch('/api/ai/layered-svg', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, style, aspect }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Layered SVG generation failed');
    }
    return data as { title: string; svg: string; width: number; height: number };
  } catch {
    const art = generateOfflineArtSvg(`${prompt} (${style})`, dims.width, dims.height, 'illustration');
    return { title: art.title, svg: art.svg, width: dims.width, height: dims.height };
  }
}

export async function generateBgImage(
  prompt: string,
  width = 480,
  height = 240,
  targetName = 'Element'
) {
  if (isOfflineAiPreferred()) {
    return generateOfflineArtSvg(prompt, width, height, 'background');
  }
  try {
    const res = await authFetch('/api/ai/generate-bg-image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, width, height, targetName }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Background image generation failed');
    }
    return data as { title: string; svg: string; dataUrl: string };
  } catch {
    return generateOfflineArtSvg(prompt, width, height, 'background');
  }
}

export async function importCodebaseToCanvas(payload: {
  projectName: string;
  kind: 'react' | 'html';
  files: { path: string; content: string }[];
  device?: DeviceType;
}) {
  const res = await authFetch('/api/ai/import-codebase', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Codebase import failed');
  }
  return data;
}

export async function sendChatMessage(payload: {
  messages: { role: 'user' | 'model'; text: string }[];
  model: 'gemini-4-hydrogen' | 'gemini-3.5-flash-lite';
  useSearch: boolean;
  systemPrompt?: string;
}) {
  const lastUserMsg =
    [...payload.messages].reverse().find((m) => m.role === 'user')?.text || '';

  if (isOfflineAiPreferred()) {
    const localReply = await queryLocalLlamafile(
      payload.systemPrompt || 'You are Jarvis Code Studio offline design & code assistant.',
      lastUserMsg
    );
    return {
      text:
        localReply ||
        `Offline AI ready: "${lastUserMsg.slice(0, 80)}". Start a local Mozilla Llamafile server on port 8080 for full local LLM responses, or use Canvas Voice/AI Media directly offline.`,
      model: localReply ? 'llamafile-local' : 'offline-assistant',
      sources: [],
    };
  }

  try {
    const res = await authFetch('/api/ai/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Chat request failed');
    }
    return data as {
      text: string;
      model: string;
      sources: { title: string; uri: string }[];
    };
  } catch {
    const localReply = await queryLocalLlamafile(
      payload.systemPrompt || 'You are Jarvis Code Studio offline design & code assistant.',
      lastUserMsg
    );
    return {
      text:
        localReply ||
        'Network unavailable — switched to Offline Engine. Configure Mozilla Llamafile in the Offline AI tab for local chat inference.',
      model: localReply ? 'llamafile-local' : 'offline-fallback',
      sources: [],
    };
  }
}

export async function runWebResearch(topic: string) {
  const res = await authFetch('/api/ai/research', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ topic }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Web research failed');
  }
  return data as {
    topic: string;
    report: string;
    sources: { title: string; uri: string }[];
    searchQueries: string[];
  };
}

export async function analyzeDocumentFile(payload: {
  fileBase64: string;
  mimeType: string;
  fileName: string;
  question: string;
  mode: 'summarize' | 'extract' | 'wireframe';
}) {
  const res = await authFetch('/api/ai/analyze-doc', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Document analysis failed');
  }
  return data as { fileName: string; analysis: string };
}

export async function transcribeAudioFile(audioBase64: string, mimeType: string) {
  const res = await authFetch('/api/ai/transcribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ audioBase64, mimeType }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Audio transcription failed');
  }
  return data as { transcript: string };
}

export async function convertImageToDesign(
  imageBase64: string,
  mimeType: string,
  device: DeviceType
) {
  const res = await authFetch('/api/ai/image-to-design', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ imageBase64, mimeType, device }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Screenshot-to-Design failed');
  }
  return data;
}

export async function fixCodeWithAI(code: string, language: string, issue?: string) {
  const res = await authFetch('/api/ai/fix-code', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, language, issue }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'AI code fix failed');
  }
  return data as { fixedCode: string; fixes: string[] };
}

export async function syncAuthProfile() {
  try {
    await authFetch('/api/auth/sync', { method: 'POST' });
  } catch {
    // ignore
  }
}

export async function fetchServerProjects(): Promise<DesignProject[]> {
  try {
    const res = await authFetch('/api/projects');
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data.projects) ? data.projects : [];
  } catch {
    return [];
  }
}

export async function saveServerProject(project: DesignProject): Promise<void> {
  await authFetch('/api/projects', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ project }),
  });
}

export async function deleteServerProject(id: string): Promise<void> {
  await authFetch(`/api/projects/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export async function reverseEngineerUrl(payload: {
  url: string;
  device: DeviceType;
  notes?: string;
}) {
  const cleanHost = payload.url
    .trim()
    .replace(/^https?:\/\//i, '')
    .split('/')[0] || 'website';

  if (isOfflineAiPreferred()) {
    return generateOfflineSiteBlueprint(
      `UI clone of ${cleanHost} ${payload.notes || ''}`.trim(),
      payload.device
    );
  }
  try {
    const res = await authFetch('/api/ai/reverse-engineer-url', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'URL reverse-engineering failed');
    }
    return data;
  } catch (err) {
    if (err instanceof Error && /private|local network|valid/i.test(err.message)) {
      throw err;
    }
    return generateOfflineSiteBlueprint(
      `UI clone of ${cleanHost} ${payload.notes || ''}`.trim(),
      payload.device
    );
  }
}

export async function redesignPageWithAI(payload: {
  pageSummary: unknown;
  stylePrompt: string;
  device: DeviceType;
  mode?: 'redesign' | 'rebuild';
}) {
  const res = await authFetch('/api/ai/redesign-page', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Page redesign failed');
  }
  return data;
}

export async function fetchMcpInfo() {
  const res = await authFetch('/api/mcp/info');
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to load MCP server info');
  return data as {
    serverName: string;
    version: string;
    protocolVersion: string;
    endpoint: string;
    connectedStudios: number;
    tools: Array<{ name: string; description: string; inputSchema: Record<string, unknown> }>;
    recentEvents: Array<{ id: string; tool: string; args: Record<string, unknown>; timestamp: string }>;
  };
}

export async function invokeMcpRpc(method: string, params: Record<string, unknown> = {}) {
  const res = await authFetch('/api/mcp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: Date.now(),
      method,
      params,
    }),
  });
  return res.json();
}

export interface GeneratedAIAnimation {
  name: string;
  animationName: string;
  keyframesCss: string;
  duration: number;
  easing: 'ease' | 'ease-in' | 'ease-out' | 'ease-in-out' | 'cubic-bezier(0.16, 1, 0.3, 1)';
  iterationCount: '1' | 'infinite';
  fxEffect: 'none' | 'neon-glow' | 'shimmer' | 'hologram' | 'pulse-ring' | 'glitch';
  fxColor: string;
  spokenReply: string;
}

export async function generateCustomAIAnimation(payload: {
  prompt: string;
  elementType?: string;
  elementName?: string;
  width?: number;
  height?: number;
  duration?: number;
}): Promise<GeneratedAIAnimation> {
  const res = await authFetch('/api/ai/generate-animation', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'AI animation generation failed');
  }
  return data as GeneratedAIAnimation;
}

export async function publishLiveShare(payload: {
  shareId?: string | null;
  projectName: string;
  page: DesignPage;
  activeFrameId: string | null;
  singleFrameOnly?: boolean;
}): Promise<{ shareId: string; updatedAt: string; activeViewers: number }> {
  const res = await fetch('/api/shares', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Failed to publish live share');
  }
  return data;
}

export async function fetchLiveShare(shareId: string): Promise<{
  shareId: string;
  projectName: string;
  page: DesignPage;
  activeFrameId: string | null;
  singleFrameOnly?: boolean;
  updatedAt: string;
}> {
  const res = await fetch(`/api/shares/${encodeURIComponent(shareId)}`);
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Live design not found');
  }
  return data;
}

export async function hardenImportedCodeWithAI(payload: {
  projectName: string;
  files: Array<{ path: string; content: string }>;
  findings: unknown[];
}): Promise<{
  summary: string;
  fixes: string[];
  files: Array<{ path: string; content: string }>;
}> {
  const res = await authFetch('/api/ai/security-harden-code', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Failed to harden imported code');
  }
  return data;
}

export async function runAISecurityCommand(payload: {
  command: string;
  auditSummary: unknown;
}): Promise<{ summary: string; checklist: string[] }> {
  const res = await authFetch('/api/ai/security-command', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Failed to execute AI security hardening');
  }
  return data;
}

export async function generateAIThemeWithServer(prompt: string): Promise<ThemePreset> {
  const matched = resolveThemeFromPrompt(prompt);
  if (matched) return matched;
  if (isOfflineAiPreferred()) {
    return buildDeterministicThemeFromPrompt(prompt);
  }
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 7000);
    const res = await authFetch('/api/ai/generate-theme', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({ prompt }),
    });
    window.clearTimeout(timer);
    if (!res.ok) throw new Error('Theme API unavailable');
    const data = (await res.json()) as { theme?: ThemePreset };
    if (data?.theme?.frameGradient && data?.theme?.buttonGradient) {
      return data.theme;
    }
  } catch {
    // fallback gracefully to deterministic theme generator
  }
  return buildDeterministicThemeFromPrompt(prompt);
}

export async function runRedTeamAuditWithAI(payload: {
  projectSummary: unknown;
  hardened: boolean;
  checkedControls: string[];
}): Promise<{
  overallVerdict: string;
  defenseRecommendations: string[];
  fortressBadge: string;
}> {
  const res = await authFetch('/api/ai/red-team-audit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Failed to run Red Team simulation');
  }
  return data;
}
