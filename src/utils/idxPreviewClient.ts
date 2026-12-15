export interface LocalPortPreset {
  port: number;
  label: string;
  framework: string;
}

export const COMMON_LOCAL_PORTS: LocalPortPreset[] = [
  { port: 5173, label: 'Vite', framework: 'Vite / React' },
  { port: 3000, label: 'React / Next', framework: 'CRA / Next.js' },
  { port: 5174, label: 'Vite Alt', framework: 'Vite Secondary' },
  { port: 8080, label: 'Webpack', framework: 'Webpack / Vue' },
  { port: 4321, label: 'Astro', framework: 'Astro' },
];

export interface IdxSyncResult {
  sessionId: string;
  previewUrl: string;
  inlineHtml?: string;
  entryFile: string;
  buildTimeMs: number;
  builtAt: number;
  warnings: string[];
  errors: Array<{ file?: string; line?: number; column?: number; message: string }>;
}

/**
 * Validates and normalizes a user-provided local dev server URL.
 * Strictly allows only http: or https: protocols (blocks javascript:, data:, file:, etc.).
 */
export function normalizeLocalServerUrl(raw: string): string | null {
  const trimmed = (raw || '').trim();
  if (!trimmed) return null;

  // Shorthand port number e.g. "5173" or ":5173"
  const portMatch = trimmed.match(/^:?(\d{2,5})(\/.*)?$/);
  if (portMatch) {
    const portNum = Number(portMatch[1]);
    if (portNum < 1 || portNum > 65535) return null;
    const suffix = portMatch[2] || '';
    return `http://localhost:${portNum}${suffix}`;
  }

  const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`;
  try {
    const parsed = new URL(withProto);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    if (!parsed.hostname) return null;
    return parsed.origin + (parsed.pathname === '/' ? '' : parsed.pathname.replace(/\/+$/, ''));
  } catch {
    return null;
  }
}

export function buildLocalPreviewUrl(baseUrl: string, routePath: string): string | null {
  const normalizedBase = normalizeLocalServerUrl(baseUrl);
  if (!normalizedBase) return null;

  const cleanRoute = (routePath || '/').trim();
  if (!cleanRoute || cleanRoute === '/') {
    return `${normalizedBase}/`;
  }
  const suffix = cleanRoute.startsWith('/') || cleanRoute.startsWith('#') || cleanRoute.startsWith('?')
    ? cleanRoute
    : `/${cleanRoute}`;

  try {
    const full = new URL(suffix, `${normalizedBase}/`);
    if (full.protocol !== 'http:' && full.protocol !== 'https:') return null;
    return full.toString();
  } catch {
    return `${normalizedBase}/`;
  }
}

type VirtualFileInput = Record<string, string> | Array<{ path: string; content: string }>;

function toFilesRecord(files: VirtualFileInput): Record<string, string> {
  if (!Array.isArray(files)) return files || {};
  const out: Record<string, string> = {};
  for (const f of files) {
    if (f && typeof f.path === 'string') {
      out[f.path] = f.content ?? '';
    }
  }
  return out;
}

/**
 * Detects the most likely local dev server URL from an imported project's package.json.
 */
export function detectSuggestedLocalServerUrl(files: VirtualFileInput): string {
  const map = toFilesRecord(files);
  const pkgRaw =
    map['package.json'] ||
    Object.entries(map).find(([p]) => p.toLowerCase().endsWith('/package.json'))?.[1];
  if (!pkgRaw) return 'http://localhost:5173';
  try {
    const pkg = JSON.parse(pkgRaw);
    const devScript = String(pkg?.scripts?.dev || pkg?.scripts?.start || '');
    const explicitPort = devScript.match(/(?:--port|-p|PORT=)\s*(\d{2,5})/i);
    if (explicitPort) {
      return `http://localhost:${explicitPort[1]}`;
    }
    const deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
    if (deps.vite) return 'http://localhost:5173';
    if (deps.next || deps['react-scripts']) return 'http://localhost:3000';
    if (deps.astro) return 'http://localhost:4321';
    if (deps['@angular/cli']) return 'http://localhost:4200';
  } catch {
    // ignore malformed package.json
  }
  return 'http://localhost:5173';
}

export async function syncIdxPreviewSession(params: {
  sessionId?: string;
  projectName?: string;
  kind?: 'react' | 'html';
  entryFile?: string;
  files: VirtualFileInput;
  assets?: Record<string, string>;
}): Promise<IdxSyncResult> {
  const response = await fetch('/api/idx-preview/sessions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...params,
      files: toFilesRecord(params.files),
    }),
  });

  if (!response.ok) {
    const errBody = await response.json().catch(() => ({}));
    throw new Error(errBody?.error || `Preview server returned HTTP ${response.status}`);
  }

  return (await response.json()) as IdxSyncResult;
}
