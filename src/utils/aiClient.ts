import { authFetch } from '../lib/firebase';
import { AICommandResponse, DesignPage, DesignProject, DeviceType } from '../types/design';
import {
  generateOfflineArtSvg,
  generateOfflineSiteBlueprint,
  isOfflineAiPreferred,
  queryLocalLlamafile,
  runOfflineCommand,
} from './offlineAiEngine';

export async function runAICommand(payload: {
  command: string;
  page: DesignPage;
  selectedFrameId: string | null;
  selectedElementId: string | null;
  confirmed?: boolean;
}): Promise<AICommandResponse> {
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
      elements: f.elements.map((e) => ({
        id: e.id,
        name: e.name,
        type: e.type,
        x: e.x,
        y: e.y,
        width: e.width,
        height: e.height,
        text: e.props.text || e.props.placeholder || '',
        borderRadius: e.style.borderRadius,
      })),
    })),
    connections: payload.page.connections,
  };

  try {
    const res = await authFetch('/api/ai/command', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        command: payload.command,
        canvasSummary,
        selectedFrameId: payload.selectedFrameId,
        selectedElementId: payload.selectedElementId,
        confirmed: payload.confirmed,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'AI design command failed');
    }
    return data as AICommandResponse;
  } catch {
    return runOfflineCommand(payload);
  }
}

export async function generateAISite(prompt: string, device: DeviceType) {
  if (isOfflineAiPreferred()) {
    return generateOfflineSiteBlueprint(prompt, device);
  }
  try {
    const res = await authFetch('/api/ai/generate-site', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, device }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'AI website generation failed');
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
