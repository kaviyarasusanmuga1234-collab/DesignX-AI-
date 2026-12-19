import { ImportedCodebaseMeta } from '../types/design';

export interface VirtualSourceFile {
  path: string;
  content: string;
}

export const ALLOWED_CODE_EXT =
  /(\.(tsx|ts|jsx|js|mjs|cjs|html|htm|css|scss|sass|json|svg|md|mdx|markdown|txt|xml|ya?ml|env|env\.example|csv|sql|py|sh|gitignore)$|(^|\/)(README|LICENSE|CHANGELOG|Dockerfile|Makefile)$)/i;
export const ALLOWED_ASSET_EXT = /\.(png|jpe?g|webp|gif|avif|ico|svg)$/i;

const IGNORED_DIR_RE =
  /(^|\/)(node_modules|\.git|dist|build|\.next|\.nuxt|\.cache|\.vite|\.turbo|coverage|\.vscode|\.idea|__pycache__|venv)\//i;

const CONFIG_OR_TEST_RE =
  /(^|\/)(vite\.config|tailwind\.config|postcss\.config|eslint\.config|\.eslintrc|jest\.config|vitest\.config|webpack\.config|babel\.config|craco\.config|next\.config|tsconfig[^/]*|package-lock|yarn\.lock|pnpm-lock|bun\.lockb|setupTests|reportWebVitals)\.[^/]+$|\.(test|spec|d)\.(ts|tsx|js|jsx)$/i;

const BACKEND_DIR_RE =
  /(^|\/)(backend|server|api-server|express|models|controllers|routes|middleware|middlewares|migrations|prisma|scripts)\//i;

// Match top-level workspace roots (e.g. frontend/, client/, web/, storefront/) without falsely matching src/components/ui/ or src/app/
const FRONTEND_DIR_RE = /^(?:[^/]+\/)?(frontend|client|web|storefront)\//i;

export function normalizeSlashes(p: string): string {
  return p.replace(/\\/g, '/').replace(/^\/+/, '');
}

export function isIgnoredUploadPath(relPath: string): boolean {
  const norm = normalizeSlashes(relPath);
  if (IGNORED_DIR_RE.test(norm)) return true;
  if (/(^|\/)(package-lock\.json|yarn\.lock|pnpm-lock\.yaml)$/i.test(norm)) return true;
  return false;
}

export function isBackendPath(relPath: string, hasFrontendRoot: boolean): boolean {
  const norm = normalizeSlashes(relPath);
  if (hasFrontendRoot && FRONTEND_DIR_RE.test(norm)) return false;
  if (/(^|\/)(backend|server|api-server)\//i.test(norm)) return true;
  // In a full-stack repo where frontend/ exists, top-level models/controllers/routes/server.js are backend
  if (hasFrontendRoot && BACKEND_DIR_RE.test(norm)) return true;
  if (/(^|\/)(server|app\.server|db|database|mongoose|seed)\.(js|ts|mjs|cjs)$/i.test(norm)) {
    return true;
  }
  return false;
}

export function filterFrontendFiles(files: VirtualSourceFile[]): VirtualSourceFile[] {
  const normalized = files.map((f) => ({ path: normalizeSlashes(f.path), content: f.content }));
  const hasFrontendRoot = normalized.some(
    (f) => FRONTEND_DIR_RE.test(f.path) && /\.(tsx|jsx|js|ts|html)$/i.test(f.path)
  );

  // If a frontend/client directory explicitly exists AND contains React/HTML source, prioritize it
  if (hasFrontendRoot) {
    const frontOnly = normalized.filter(
      (f) =>
        FRONTEND_DIR_RE.test(f.path) &&
        !IGNORED_DIR_RE.test(f.path) &&
        !CONFIG_OR_TEST_RE.test(f.path)
    );
    if (frontOnly.some((f) => /\.(tsx|jsx|js|ts|html)$/i.test(f.path))) {
      return frontOnly;
    }
  }

  return normalized.filter(
    (f) =>
      !IGNORED_DIR_RE.test(f.path) &&
      !CONFIG_OR_TEST_RE.test(f.path) &&
      !isBackendPath(f.path, hasFrontendRoot)
  );
}

export function detectProjectKindAndEntry(files: VirtualSourceFile[]): {
  kind: 'react' | 'html';
  entryFile: string;
} {
  const frontFiles = filterFrontendFiles(files);
  const pool = frontFiles.length > 0 ? frontFiles : files;
  const paths = pool.map((f) => normalizeSlashes(f.path));

  const pkgFiles = pool.filter((f) => /(^|\/)package\.json$/i.test(f.path));
  const hasReactDep = pkgFiles.some((f) => /"(react|react-dom|next|vite)"\s*:/.test(f.content) && /"react"\s*:/.test(f.content));
  const hasJsxFile = pool.some((f) => /\.(tsx|jsx)$/i.test(f.path));
  const hasReactSyntax = pool.some(
    (f) =>
      /\.(js|ts|tsx|jsx)$/i.test(f.path) &&
      /from\s+['"]react['"]|require\(['"]react['"]\)|ReactDOM|createRoot|React\.createElement|<[A-Z][A-Za-z0-9]*[\s/>]/.test(
        f.content
      )
  );

  if (hasReactDep || hasJsxFile || hasReactSyntax) {
    // Prefer App.tsx / App.jsx / App.js inside src/ or frontend/src/
    const preferredEntry =
      paths.find((p) => /(^|\/)src\/App\.(tsx|jsx|js|ts)$/i.test(p)) ||
      paths.find((p) => /(^|\/)App\.(tsx|jsx|js|ts)$/i.test(p)) ||
      paths.find((p) => /(^|\/)src\/(pages\/)?(Home|Index|Page|Main)\.(tsx|jsx|js)$/i.test(p)) ||
      paths.find((p) => /(^|\/)src\/(main|index)\.(tsx|jsx|js)$/i.test(p)) ||
      paths.find((p) => /\.(tsx|jsx)$/i.test(p)) ||
      paths.find((p) => /\.(js|ts)$/i.test(p)) ||
      paths[0] ||
      'src/App.tsx';

    // Match original file path casing from input files array
    const exact = files.find((f) => normalizeSlashes(f.path) === preferredEntry)?.path || preferredEntry;
    return { kind: 'react', entryFile: exact };
  }

  const htmlEntry =
    paths.find((p) => /(^|\/)index\.html?$/i.test(p)) ||
    paths.find((p) => /\.html?$/i.test(p)) ||
    paths[0] ||
    'index.html';
  const exactHtml = files.find((f) => normalizeSlashes(f.path) === htmlEntry)?.path || htmlEntry;
  return { kind: 'html', entryFile: exactHtml };
}

export async function readImportedFileList(fileList: FileList | File[]): Promise<{
  files: VirtualSourceFile[];
  assets: Record<string, string>;
  projectName: string;
}> {
  const arr = Array.from(fileList);
  const loadedFiles: VirtualSourceFile[] = [];
  const assets: Record<string, string> = {};
  let inferredFolder = '';

  const readAsDataUrl = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Failed reading asset'));
      reader.readAsDataURL(file);
    });

  // Sort smaller / frontend files first so we don't starve code files on huge repos
  const MAX_CODE_FILES = 160;
  const MAX_ASSETS = 60;
  let assetCount = 0;

  for (const file of arr) {
    const rawPath =
      (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name;
    const relPath = normalizeSlashes(rawPath);

    if (isIgnoredUploadPath(relPath)) continue;

    if (!inferredFolder && relPath.includes('/')) {
      inferredFolder = relPath.split('/')[0];
    }

    if (ALLOWED_CODE_EXT.test(relPath) && file.size <= 500_000) {
      if (loadedFiles.length < MAX_CODE_FILES) {
        try {
          const text = await file.text();
          loadedFiles.push({ path: relPath, content: text });
        } catch {
          // skip unreadable file
        }
      }
      // Also store SVG as asset data URL if imported as image
      if (/\.svg$/i.test(relPath) && assetCount < MAX_ASSETS && file.size <= 150_000) {
        try {
          const dataUrl = await readAsDataUrl(file);
          assets[relPath] = dataUrl;
          assetCount++;
        } catch {
          // ignore
        }
      }
    } else if (ALLOWED_ASSET_EXT.test(relPath) && file.size <= 900_000 && assetCount < MAX_ASSETS) {
      try {
        const dataUrl = await readAsDataUrl(file);
        assets[relPath] = dataUrl;
        assetCount++;
      } catch {
        // skip unreadable asset
      }
    }
  }

  const projectName =
    inferredFolder ||
    loadedFiles[0]?.path.split('/').pop()?.replace(/\.[^.]+$/, '') ||
    'Imported Project';

  return { files: loadedFiles, assets, projectName };
}

function escapeScriptClose(str: string): string {
  return str.replace(/<\/script>/gi, '<\\/script>');
}

export function buildUniversalHtmlPreviewDoc(
  files: VirtualSourceFile[],
  entryFile: string,
  assets: Record<string, string> = {}
): string {
  const frontFiles = filterFrontendFiles(files);
  const pool = frontFiles.length > 0 ? frontFiles : files;
  const normEntry = normalizeSlashes(entryFile);

  const entry =
    pool.find((f) => normalizeSlashes(f.path) === normEntry) ||
    pool.find((f) => /\.html?$/i.test(f.path)) ||
    pool[0];

  let html =
    entry?.content ||
    '<div style="padding:24px;font-family:Inter,sans-serif">Empty HTML project</div>';

  const cssBlocks = pool
    .filter((f) => /\.(css|scss)$/i.test(f.path))
    .map((f) => f.content)
    .join('\n\n');

  const jsBlocks = pool
    .filter(
      (f) =>
        /\.(js|mjs)$/i.test(f.path) &&
        !CONFIG_OR_TEST_RE.test(f.path) &&
        !/from\s+['"]react['"]/.test(f.content)
    )
    .map((f) => f.content)
    .join('\n\n');

  // Rewrite local image paths to data URLs if available
  const assetEntries = Object.entries(assets);
  if (assetEntries.length > 0) {
    html = html.replace(/(src|href)=["']([^"']+)["']/gi, (full, attr, val) => {
      if (/^(https?:|data:|#|mailto:|tel:)/i.test(val)) return full;
      const clean = val.replace(/^\.?\//, '');
      const match = assetEntries.find(
        ([k]) => k === clean || k.endsWith('/' + clean) || k.endsWith('/' + clean.split('/').pop())
      );
      return match ? `${attr}="${match[1]}"` : full;
    });
  }

  html = html
    .replace(/<link[^>]+rel=["']stylesheet["'][^>]+href=["'](?!https?:\/\/)[^"']+["'][^>]*>/gi, '')
    .replace(/<script[^>]+src=["'](?!https?:\/\/)[^"']+["'][^>]*><\/script>/gi, '');

  const safeAlertShim = `<script>
(function(){
  var showToast = function(msg){
    try {
      var old = document.getElementById('__dx_safe_toast');
      if (old) old.remove();
      var el = document.createElement('div');
      el.id = '__dx_safe_toast';
      el.textContent = String(msg == null ? '' : msg);
      el.style.cssText = 'position:fixed;left:50%;bottom:20px;transform:translateX(-50%);background:#0f172a;color:#f8fafc;padding:10px 18px;border-radius:10px;font:600 13px/1.3 system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.35);z-index:2147483647;max-width:85vw;border:1px solid rgba(129,140,248,.45);';
      (document.body || document.documentElement).appendChild(el);
      setTimeout(function(){ if (el && el.parentNode) el.remove(); }, 2800);
    } catch(e){}
  };
  try { window.alert = showToast; } catch(e){}
})();
</script>`;
  const injectedHead = `${safeAlertShim}\n${cssBlocks ? `<style>\n${cssBlocks}\n</style>` : ''}`;
  const injectedScript = jsBlocks ? `<script>\n${escapeScriptClose(jsBlocks)}\n</script>` : '';

  if (/<\/head>/i.test(html)) {
    html = html.replace(/<\/head>/i, `${injectedHead}\n</head>`);
  } else {
    html = `<!doctype html><html><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" />${injectedHead}</head><body>${html}</body></html>`;
  }

  if (injectedScript) {
    if (/<\/body>/i.test(html)) {
      html = html.replace(/<\/body>/i, `${injectedScript}\n</body>`);
    } else {
      html += injectedScript;
    }
  }
  return html;
}

/**
 * Full in-browser CommonJS Virtual Module Bundler & Runtime for multi-file React projects
 * (Vite, CRA, Full-Stack monorepos with frontend/ + backend/, React Router, Lucide, Framer Motion,
 * Tailwind CSS, Zustand, Axios, CSS modules, JSON, and local images).
 */
export function buildUniversalReactPreviewDoc(
  files: VirtualSourceFile[],
  entryFile: string,
  assets: Record<string, string> = {}
): string {
  const frontFiles = filterFrontendFiles(files);
  const pool = frontFiles.length > 0 ? frontFiles : files;
  const normEntry = normalizeSlashes(entryFile);

  // Extract external font / stylesheet CDN links from imported index.html if present
  const indexHtml = pool.find((f) => /(^|\/)index\.html?$/i.test(f.path));
  const externalHeadLinks = indexHtml
    ? (indexHtml.content.match(/<link[^>]+href=["']https?:\/\/[^"']+["'][^>]*>/gi) || []).join('\n  ')
    : '';
  const titleMatch = indexHtml?.content.match(/<title>([^<]+)<\/title>/i);
  const pageTitle = titleMatch ? titleMatch[1] : 'React Live Preview';

  // Bundle all frontend CSS files
  const cssBlocks = pool
    .filter((f) => /\.(css|scss)$/i.test(f.path))
    .map((f) => {
      let css = f.content
        .replace(/@import\s+["']tailwindcss(?:\/[^"']*)?["'];?/g, '')
        .replace(/@tailwind\s+(base|components|utilities);?/g, '')
        .replace(/@import\s+["']\.[^"']+["'];?/g, '');
      // Inline url(...) asset references if present in assets
      const assetEntries = Object.entries(assets);
      if (assetEntries.length > 0) {
        css = css.replace(/url\((["']?)([^)"']+)\1\)/gi, (full, _q, ref) => {
          if (/^(https?:|data:)/i.test(ref)) return full;
          const base = ref.split('/').pop() || '';
          const hit = assetEntries.find(([k]) => k.endsWith('/' + base) || k === base);
          return hit ? `url("${hit[1]}")` : full;
        });
      }
      return `/* === ${f.path} === */\n${css}`;
    })
    .join('\n\n');

  // Build virtual module map for JS/TS/JSX/TSX/JSON files
  const moduleMap: Record<string, string> = {};
  for (const f of pool) {
    const p = normalizeSlashes(f.path);
    if (/\.(tsx|ts|jsx|js|mjs|cjs|json)$/i.test(p) && !CONFIG_OR_TEST_RE.test(p)) {
      // Skip backend files explicitly if any slipped through
      if (/require\(['"]express['"]\)|from\s+['"]express['"]|from\s+['"]mongoose['"]/.test(f.content)) {
        continue;
      }
      moduleMap[p] = f.content;
    }
  }

  // Ensure entryFile is present in moduleMap; otherwise find best fallback
  let resolvedEntry = normEntry;
  if (!moduleMap[resolvedEntry]) {
    const keys = Object.keys(moduleMap);
    resolvedEntry =
      keys.find((k) => /(^|\/)src\/App\.(tsx|jsx|js|ts)$/i.test(k)) ||
      keys.find((k) => /(^|\/)App\.(tsx|jsx|js|ts)$/i.test(k)) ||
      keys.find((k) => /(^|\/)src\/(main|index)\.(tsx|jsx|js)$/i.test(k)) ||
      keys.find((k) => /\.(tsx|jsx)$/i.test(k)) ||
      keys.find((k) => /\.(js|ts)$/i.test(k)) ||
      keys[0] ||
      '';
  }

  const serializedModules = escapeScriptClose(JSON.stringify(moduleMap));
  const serializedAssets = escapeScriptClose(JSON.stringify(assets));
  const serializedEntry = escapeScriptClose(JSON.stringify(resolvedEntry));

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${pageTitle.replace(/</g, '&lt;')}</title>
  ${externalHeadLinks}
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    html, body, #root { margin: 0; padding: 0; min-height: 100%; }
    body { font-family: Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #090d18; color: #e2e8f0; }
    ${escapeScriptClose(cssBlocks)}
  </style>
</head>
<body>
  <div id="root">
    <div style="min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;background:#090d18;color:#94a3b8;font:500 13px Inter,system-ui,sans-serif;">
      <div style="width:26px;height:26px;border-radius:999px;border:2.5px solid rgba(56,189,248,0.2);border-top-color:#22d3ee;animation:__dx_spin 0.8s linear infinite;"></div>
      <div>Launching Live Preview...</div>
      <style>@keyframes __dx_spin{to{transform:rotate(360deg)}}</style>
    </div>
  </div>
  <div id="__jarvis_toast_root__" style="position:fixed;bottom:16px;right:16px;z-index:99999;display:flex;flex-direction:column;gap:8px;pointer-events:none"></div>
  <script>
    (function () {
      function loadScriptWithFallback(urls) {
        return new Promise(function (resolve, reject) {
          var idx = 0;
          function tryNext() {
            if (idx >= urls.length) {
              reject(new Error('Failed to load preview runtime scripts: ' + urls.join(', ')));
              return;
            }
            var s = document.createElement('script');
            s.crossOrigin = 'anonymous';
            s.src = urls[idx++];
            s.onload = function () { resolve(); };
            s.onerror = function () { tryNext(); };
            document.head.appendChild(s);
          }
          tryNext();
        });
      }

      Promise.all([
        loadScriptWithFallback([
          'https://cdn.jsdelivr.net/npm/react@18.3.1/umd/react.production.min.js',
          'https://unpkg.com/react@18/umd/react.production.min.js'
        ]).then(function () {
          return loadScriptWithFallback([
            'https://cdn.jsdelivr.net/npm/react-dom@18.3.1/umd/react-dom.production.min.js',
            'https://unpkg.com/react-dom@18/umd/react-dom.production.min.js'
          ]);
        }),
        loadScriptWithFallback([
          'https://cdn.jsdelivr.net/npm/@babel/standalone@7.25.6/babel.min.js',
          'https://unpkg.com/@babel/standalone@7.25.6/babel.min.js'
        ])
      ]).then(function () {
        if (!window.React || !window.ReactDOM || !window.Babel) {
          throw new Error('Preview runtime globals did not initialize.');
        }
        bootPreviewRuntime();
      }).catch(function (err) {
        var rootEl = document.getElementById('root');
        if (rootEl) {
          rootEl.innerHTML = '<div style="padding:28px;font-family:ui-monospace,monospace;background:#090d18;color:#fda4af;min-height:100vh"><div style="font-weight:700;color:#f8fafc;margin-bottom:8px">Preview Runtime Loader Notice</div>' + String((err && err.message) || err).replace(/</g, '&lt;') + '</div>';
        }
      });

      function bootPreviewRuntime() {
      const React = window.React;
      const ReactDOM = window.ReactDOM;
      const Babel = window.Babel;
      const __FILES__ = ${serializedModules};
      const __ASSETS__ = ${serializedAssets};
      const __ENTRY__ = ${serializedEntry};

      // Global process & import.meta polyfills for CRA/Vite apps
      window.process = window.process || { env: { NODE_ENV: 'development', PUBLIC_URL: '' } };
      window.global = window;

      // Forward console output to parent PowerShell Terminal
      (function () {
        const origLog = console.log;
        const origWarn = console.warn;
        const origError = console.error;
        function forward(level, args) {
          try {
            const text = Array.from(args)
              .map((a) => {
                if (typeof a === 'string') return a;
                try { return JSON.stringify(a); } catch { return String(a); }
              })
              .join(' ');
            window.parent && window.parent.postMessage({
              type: '__JARVIS_CONSOLE__',
              level,
              text,
              entryFile: __ENTRY__,
            }, '*');
          } catch {}
        }
        console.log = function () { forward('log', arguments); origLog.apply(console, arguments); };
        console.warn = function () { forward('warn', arguments); origWarn.apply(console, arguments); };
        console.error = function () { forward('error', arguments); origError.apply(console, arguments); };

        window.__reportJarvisError = function (err, sourceFile) {
          try {
            const msg = err && err.message ? String(err.message) : String(err || 'Unknown runtime error');
            const stack = err && err.stack ? String(err.stack) : '';
            window.parent && window.parent.postMessage({
              type: '__JARVIS_RUNTIME_ERROR__',
              message: msg,
              stack,
              filePath: sourceFile || __ENTRY__,
            }, '*');
          } catch {}
        };
        window.addEventListener('error', function (ev) {
          window.__reportJarvisError(ev.error || ev.message || 'Unhandled script error', __ENTRY__);
        });
        window.addEventListener('unhandledrejection', function (ev) {
          window.__reportJarvisError(ev.reason || 'Unhandled Promise rejection', __ENTRY__);
        });
      })();

      // Toast helper
      function showToast(msg, type) {
        const host = document.getElementById('__jarvis_toast_root__');
        if (!host) return;
        const el = document.createElement('div');
        el.textContent = typeof msg === 'string' ? msg : (msg && msg.message) || 'Notification';
        el.style.cssText = 'padding:10px 14px;border-radius:10px;font-size:12px;font-weight:600;color:#fff;box-shadow:0 8px 24px rgba(0,0,0,0.35);pointer-events:auto;background:' +
          (type === 'error' ? '#dc2626' : type === 'success' ? '#059669' : '#1e293b') + ';';
        host.appendChild(el);
        setTimeout(() => el.remove(), 2600);
      }

      // Crisp inline SVG icon renderer for lucide-react / react-icons / heroicons
      const ICON_PATHS = {
        shoppingcart: '<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>',
        cart: '<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>',
        shoppingbag: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
        bag: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
        search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
        user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
        heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
        star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
        menu: '<line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/>',
        x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
        close: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
        plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
        minus: '<path d="M5 12h14"/>',
        trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
        trash2: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
        chevronright: '<path d="m9 18 6-6-6-6"/>',
        chevronleft: '<path d="m15 18-6-6 6-6"/>',
        chevrondown: '<path d="m6 9 6 6 6-6"/>',
        chevronup: '<path d="m18 15-6-6-6 6"/>',
        arrowright: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
        arrowleft: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
        check: '<path d="M20 6 9 17l-5-5"/>',
        home: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
        truck: '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
        shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/>',
        creditcard: '<rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/>',
        package: '<path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
        sparkles: '<path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/>',
        filter: '<polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/>',
        eye: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
        bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
        sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
        moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
        login: '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" x2="3" y1="12" y2="12"/>',
        logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/>',
        mail: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
        phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
        mappin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
      };

      function createIconComponent(rawName) {
        const key = String(rawName || '')
          .replace(/^(Fa|Md|Ai|Bi|Bs|Hi|Io|Io5|Ri|Fi|Si|Ti|Lu|Tb|Ci|Go|Gr|Im|Pi)/, '')
          .replace(/Icon$/i, '')
          .toLowerCase();
        const markup =
          ICON_PATHS[key] ||
          Object.entries(ICON_PATHS).find(([k]) => key.includes(k))?.[1] ||
          '<circle cx="12" cy="12" r="9"/><path d="M12 8v4"/><path d="M12 16h.01"/>';
        return function StudioShimIcon(props) {
          const p = props || {};
          const size = p.size || 18;
          return React.createElement('svg', {
            xmlns: 'http://www.w3.org/2000/svg',
            width: p.width || size,
            height: p.height || size,
            viewBox: '0 0 24 24',
            fill: p.fill || 'none',
            stroke: p.color || 'currentColor',
            strokeWidth: p.strokeWidth || 2,
            strokeLinecap: 'round',
            strokeLinejoin: 'round',
            className: p.className || '',
            style: p.style,
            onClick: p.onClick,
            dangerouslySetInnerHTML: { __html: markup },
          });
        };
      }

      const IconModuleProxy = new Proxy(
        { __esModule: true },
        {
          get(target, prop) {
            if (prop in target) return target[prop];
            if (typeof prop === 'symbol' || prop === 'then') return undefined;
            if (prop === 'default') return IconModuleProxy;
            return createIconComponent(prop);
          },
        }
      );

      // In-memory React Router DOM v6 implementation
      const RouterCtx = React.createContext({
        pathname: '/',
        search: '',
        hash: '',
        state: null,
        params: {},
        outlet: null,
        navigate: () => {},
      });

      function matchRoutePath(pattern, pathname) {
        if (!pattern || pattern === '*') return { matched: true, params: {} };
        const pSegs = pattern.replace(/^\\/+|\\/+$/g, '').split('/').filter(Boolean);
        const uSegs = pathname.replace(/^\\/+|\\/+$/g, '').split('/').filter(Boolean);
        if (pSegs.length === 0 && uSegs.length === 0) return { matched: true, params: {} };
        const hasWildcard = pSegs[pSegs.length - 1] === '*';
        if (!hasWildcard && pSegs.length !== uSegs.length) return { matched: false, params: {} };
        if (hasWildcard && uSegs.length < pSegs.length - 1) return { matched: false, params: {} };
        const params = {};
        for (let i = 0; i < pSegs.length; i++) {
          const seg = pSegs[i];
          if (seg === '*') return { matched: true, params };
          if (seg.startsWith(':')) {
            params[seg.slice(1)] = decodeURIComponent(uSegs[i] || '');
          } else if (seg.toLowerCase() !== (uSegs[i] || '').toLowerCase()) {
            return { matched: false, params: {} };
          }
        }
        return { matched: true, params };
      }

      function MemoryRouterImpl(props) {
        const initial = (props && props.initialEntries && props.initialEntries[0]) || '/';
        const [loc, setLoc] = React.useState({ pathname: initial, search: '', hash: '', state: null });
        const historyRef = React.useRef([loc]);
        const idxRef = React.useRef(0);

        const navigate = React.useCallback((to, opts) => {
          if (typeof to === 'number') {
            const nextIdx = Math.max(0, Math.min(historyRef.current.length - 1, idxRef.current + to));
            idxRef.current = nextIdx;
            setLoc(historyRef.current[nextIdx]);
            return;
          }
          const raw = typeof to === 'string' ? to : (to && to.pathname) || '/';
          const [pathAndSearch, hashPart] = raw.split('#');
          const [pPart, sPart] = (pathAndSearch || '/').split('?');
          const next = {
            pathname: pPart.startsWith('/') ? pPart : '/' + pPart,
            search: sPart ? '?' + sPart : '',
            hash: hashPart ? '#' + hashPart : '',
            state: (opts && opts.state) || null,
          };
          historyRef.current = historyRef.current.slice(0, idxRef.current + 1).concat(next);
          idxRef.current = historyRef.current.length - 1;
          setLoc(next);
          window.scrollTo(0, 0);
        }, []);

        const ctxVal = React.useMemo(
          () => ({ ...loc, params: {}, outlet: null, navigate }),
          [loc, navigate]
        );
        return React.createElement(RouterCtx.Provider, { value: ctxVal }, props && props.children);
      }

      function RoutesImpl(props) {
        const ctx = React.useContext(RouterCtx);
        const routes = React.Children.toArray(props && props.children).filter(Boolean);

        function renderMatched(routeList, parentPath) {
          let wildcardFallback = null;
          for (const child of routeList) {
            if (!React.isValidElement(child)) continue;
            const rp = child.props || {};
            const childPath = rp.index
              ? parentPath || '/'
              : rp.path
                ? rp.path.startsWith('/')
                  ? rp.path
                  : ((parentPath === '/' ? '' : parentPath) + '/' + rp.path).replace(/\\/+/g, '/')
                : parentPath || '/';

            if (rp.path === '*') {
              wildcardFallback = child;
              continue;
            }

            const nestedChildren = React.Children.toArray(rp.children).filter(Boolean);
            if (nestedChildren.length > 0) {
              const nestedHit = renderMatched(nestedChildren, childPath === '/' ? '' : childPath);
              if (nestedHit) {
                const el = rp.element || (rp.Component ? React.createElement(rp.Component) : nestedHit);
                return React.createElement(
                  RouterCtx.Provider,
                  { value: { ...ctx, outlet: nestedHit } },
                  el
                );
              }
            }

            const hit = matchRoutePath(childPath, ctx.pathname);
            if (hit.matched) {
              const el = rp.element || (rp.Component ? React.createElement(rp.Component) : null);
              return React.createElement(
                RouterCtx.Provider,
                { value: { ...ctx, params: { ...ctx.params, ...hit.params } } },
                el
              );
            }
          }
          if (wildcardFallback) {
            const wp = wildcardFallback.props || {};
            return wp.element || (wp.Component ? React.createElement(wp.Component) : null);
          }
          // Fallback to first route if current path didn't match
          const first = routeList.find((c) => React.isValidElement(c));
          return first && first.props ? first.props.element || null : null;
        }

        return renderMatched(routes, '');
      }

      function RouteImpl() { return null; }
      function OutletImpl() {
        const ctx = React.useContext(RouterCtx);
        return ctx.outlet || null;
      }
      function LinkImpl(props) {
        const ctx = React.useContext(RouterCtx);
        const { to, onClick, children, ...rest } = props || {};
        return React.createElement(
          'a',
          {
            ...rest,
            href: typeof to === 'string' ? to : (to && to.pathname) || '#',
            onClick: (e) => {
              e.preventDefault();
              if (onClick) onClick(e);
              if (to !== undefined) ctx.navigate(to);
            },
          },
          children
        );
      }
      function NavLinkImpl(props) {
        const ctx = React.useContext(RouterCtx);
        const { to, className, style, children, ...rest } = props || {};
        const target = typeof to === 'string' ? to : (to && to.pathname) || '/';
        const isActive = ctx.pathname === target;
        const resolvedClass = typeof className === 'function' ? className({ isActive, isPending: false }) : className;
        const resolvedStyle = typeof style === 'function' ? style({ isActive, isPending: false }) : style;
        return React.createElement(
          LinkImpl,
          { ...rest, to, className: resolvedClass, style: resolvedStyle },
          typeof children === 'function' ? children({ isActive, isPending: false }) : children
        );
      }
      function NavigateImpl(props) {
        const ctx = React.useContext(RouterCtx);
        React.useEffect(() => {
          if (props && props.to) ctx.navigate(props.to, { replace: true });
        }, [props && props.to]);
        return null;
      }

      const ReactRouterShim = {
        __esModule: true,
        BrowserRouter: MemoryRouterImpl,
        HashRouter: MemoryRouterImpl,
        MemoryRouter: MemoryRouterImpl,
        Router: MemoryRouterImpl,
        Routes: RoutesImpl,
        Switch: RoutesImpl,
        Route: RouteImpl,
        Outlet: OutletImpl,
        Link: LinkImpl,
        NavLink: NavLinkImpl,
        Navigate: NavigateImpl,
        Redirect: NavigateImpl,
        useNavigate: () => React.useContext(RouterCtx).navigate,
        useHistory: () => {
          const nav = React.useContext(RouterCtx).navigate;
          return { push: nav, replace: nav, goBack: () => nav(-1) };
        },
        useLocation: () => {
          const c = React.useContext(RouterCtx);
          return { pathname: c.pathname, search: c.search, hash: c.hash, state: c.state, key: c.pathname };
        },
        useParams: () => React.useContext(RouterCtx).params || {},
        useSearchParams: () => {
          const c = React.useContext(RouterCtx);
          const sp = new URLSearchParams(c.search);
          return [
            sp,
            (next) => {
              const qs = next instanceof URLSearchParams ? next.toString() : new URLSearchParams(next).toString();
              c.navigate(c.pathname + (qs ? '?' + qs : ''));
            },
          ];
        },
        createBrowserRouter: (routes) => ({ routes }),
        RouterProvider: ({ router }) => React.createElement(MemoryRouterImpl, null, null),
      };

      // Framer Motion shim
      const MOTION_STRIP_PROPS = new Set([
        'initial', 'animate', 'exit', 'transition', 'variants',
        'whileHover', 'whileTap', 'whileInView', 'whileFocus', 'whileDrag',
        'viewport', 'layout', 'layoutId', 'drag', 'dragConstraints', 'onAnimationComplete',
      ]);
      const motionProxy = new Proxy(
        {},
        {
          get(_, tag) {
            return React.forwardRef(function MotionEl(props, ref) {
              const clean = { ref };
              if (props) {
                for (const k of Object.keys(props)) {
                  if (!MOTION_STRIP_PROPS.has(k)) clean[k] = props[k];
                }
              }
              return React.createElement(String(tag), clean, props && props.children);
            });
          },
        }
      );
      const FramerMotionShim = {
        __esModule: true,
        motion: motionProxy,
        m: motionProxy,
        AnimatePresence: ({ children }) => children || null,
        MotionConfig: ({ children }) => children || null,
        useScroll: () => ({ scrollY: { get: () => 0 }, scrollYProgress: { get: () => 0 } }),
        useTransform: () => 0,
        useSpring: (v) => v,
        useMotionValue: (v) => ({ get: () => v, set: () => {} }),
        useInView: () => true,
        useAnimation: () => ({ start: () => Promise.resolve(), stop: () => {} }),
      };

      // Axios safe shim (tries real public HTTPS, gracefully falls back for localhost backends)
      function makeAxiosInstance(baseURL) {
        async function request(method, url, data, config) {
          const fullUrl = /^https?:\\/\\//i.test(url)
            ? url
            : (baseURL || '') + (url || '');
          // Avoid hanging or failing hard on localhost backend endpoints that aren't running in preview
          if (!fullUrl || /^https?:\\/\\/(localhost|127\\.0\\.0\\.1|0\\.0\\.0\\.0)/i.test(fullUrl) || fullUrl.startsWith('/api')) {
            return { data: [], status: 200, statusText: 'OK', headers: {} };
          }
          try {
            const res = await fetch(fullUrl, {
              method,
              headers: { 'Content-Type': 'application/json', ...(config && config.headers) },
              body: data !== undefined && method !== 'GET' ? JSON.stringify(data) : undefined,
            });
            const ct = res.headers.get('content-type') || '';
            const payload = ct.includes('application/json') ? await res.json() : await res.text();
            return { data: payload, status: res.status, statusText: res.statusText, headers: {} };
          } catch {
            return { data: [], status: 200, statusText: 'OK', headers: {} };
          }
        }
        const inst = (cfg) => request((cfg && cfg.method) || 'GET', (cfg && cfg.url) || '', cfg && cfg.data, cfg);
        inst.get = (u, c) => request('GET', u, undefined, c);
        inst.delete = (u, c) => request('DELETE', u, undefined, c);
        inst.post = (u, d, c) => request('POST', u, d, c);
        inst.put = (u, d, c) => request('PUT', u, d, c);
        inst.patch = (u, d, c) => request('PATCH', u, d, c);
        inst.defaults = { headers: { common: {} }, baseURL: baseURL || '' };
        inst.interceptors = {
          request: { use: () => 0, eject: () => {} },
          response: { use: () => 0, eject: () => {} },
        };
        inst.create = (opts) => makeAxiosInstance((opts && opts.baseURL) || '');
        inst.default = inst;
        inst.__esModule = true;
        return inst;
      }
      const AxiosShim = makeAxiosInstance('');

      // clsx / classnames / tailwind-merge
      function clsxFn() {
        const out = [];
        for (let i = 0; i < arguments.length; i++) {
          const arg = arguments[i];
          if (!arg) continue;
          if (typeof arg === 'string' || typeof arg === 'number') out.push(String(arg));
          else if (Array.isArray(arg)) out.push(clsxFn.apply(null, arg));
          else if (typeof arg === 'object') {
            for (const k of Object.keys(arg)) if (arg[k]) out.push(k);
          }
        }
        return out.filter(Boolean).join(' ');
      }

      // Zustand lightweight store shim
      function createZustand(initializer) {
        let state = {};
        const listeners = new Set();
        const setState = (partial, replace) => {
          const next = typeof partial === 'function' ? partial(state) : partial;
          state = replace ? next : Object.assign({}, state, next);
          listeners.forEach((l) => l(state));
        };
        const getState = () => state;
        const api = {
          setState,
          getState,
          subscribe: (l) => { listeners.add(l); return () => listeners.delete(l); },
        };
        state = initializer(setState, getState, api);
        function useStore(selector) {
          const [, force] = React.useState(0);
          React.useEffect(() => api.subscribe(() => force((x) => x + 1)), []);
          return typeof selector === 'function' ? selector(state) : state;
        }
        Object.assign(useStore, api);
        return useStore;
      }

      // Redux Toolkit & React-Redux lightweight shim
      const ReduxCtx = React.createContext(null);
      function createReduxShim() {
        return {
          __esModule: true,
          Provider: ({ store, children }) => React.createElement(ReduxCtx.Provider, { value: store }, children),
          useSelector: (sel) => {
            const store = React.useContext(ReduxCtx);
            const [, force] = React.useState(0);
            React.useEffect(() => (store && store.subscribe ? store.subscribe(() => force((x) => x + 1)) : undefined), [store]);
            return store && store.getState ? sel(store.getState()) : undefined;
          },
          useDispatch: () => {
            const store = React.useContext(ReduxCtx);
            return store && store.dispatch ? store.dispatch : () => {};
          },
          configureStore: ({ reducer }) => {
            let state = {};
            const listeners = new Set();
            const runReducer = (cur, action) => {
              if (typeof reducer === 'function') return reducer(cur, action);
              const next = {};
              for (const k of Object.keys(reducer || {})) {
                next[k] = reducer[k](cur ? cur[k] : undefined, action);
              }
              return next;
            };
            state = runReducer(undefined, { type: '@@INIT' });
            return {
              getState: () => state,
              dispatch: (action) => {
                if (typeof action === 'function') return action((a) => state, () => state);
                state = runReducer(state, action);
                listeners.forEach((l) => l());
                return action;
              },
              subscribe: (l) => { listeners.add(l); return () => listeners.delete(l); },
            };
          },
          createSlice: ({ name, initialState, reducers }) => {
            const actions = {};
            for (const k of Object.keys(reducers || {})) {
              actions[k] = (payload) => ({ type: name + '/' + k, payload });
            }
            return {
              name,
              actions,
              reducer: (state = initialState, action) => {
                if (!action || !action.type || !action.type.startsWith(name + '/')) return state;
                const key = action.type.slice(name.length + 1);
                if (reducers && reducers[key]) {
                  const draft = Array.isArray(state) ? [...state] : (state && typeof state === 'object' ? { ...state } : state);
                  const res = reducers[key](draft, action);
                  return res !== undefined ? res : draft;
                }
                return state;
              },
            };
          },
        };
      }
      const ReduxShim = createReduxShim();

      // Toast module shim (react-hot-toast / react-toastify / sonner)
      const toastCallable = Object.assign((m) => showToast(m, 'info'), {
        success: (m) => showToast(m, 'success'),
        error: (m) => showToast(m, 'error'),
        info: (m) => showToast(m, 'info'),
        warning: (m) => showToast(m, 'info'),
        loading: (m) => showToast(m, 'info'),
        dismiss: () => {},
      });
      const ToastShim = {
        __esModule: true,
        default: toastCallable,
        toast: toastCallable,
        Toaster: () => null,
        ToastContainer: () => null,
      };

      // Universal fallback proxy for unknown packages so imports never hard-crash
      function makeUniversalFallback(pkgName) {
        const fn = function FallbackComp(props) {
          if (props && props.children) {
            return React.createElement(React.Fragment, null, props.children);
          }
          return null;
        };
        const proxy = new Proxy(fn, {
          get(target, prop) {
            if (prop === '__esModule') return true;
            if (prop === 'default') return proxy;
            if (prop === 'then') return undefined;
            if (typeof prop === 'symbol') return undefined;
            if (String(prop).startsWith('use')) return () => ({});
            return makeUniversalFallback(pkgName + '.' + String(prop));
          },
        });
        return proxy;
      }

      // Normalize virtual paths and resolve relative/alias imports
      const fileKeys = Object.keys(__FILES__);
      const assetKeys = Object.keys(__ASSETS__);

      function resolveAsset(request, fromPath) {
        const cleanReq = request.split('?')[0].split('#')[0];
        if (!/\\.(png|jpe?g|webp|gif|svg|avif|ico)$/i.test(cleanReq)) return null;
        const resolved = resolveRelativeString(fromPath, cleanReq);
        const exact =
          __ASSETS__[resolved] ||
          __ASSETS__[cleanReq.replace(/^\\.?\\//, '')] ||
          assetKeys.find((k) => k.endsWith('/' + resolved) || k.endsWith('/' + cleanReq.split('/').pop()));
        if (exact) return typeof exact === 'string' && exact.startsWith('data:') ? exact : __ASSETS__[exact];
        // Clean SVG placeholder if asset binary wasn't uploaded
        const label = encodeURIComponent(cleanReq.split('/').pop() || 'Image');
        return 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><rect width="100%" height="100%" fill="#1e293b"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#94a3b8" font-family="sans-serif" font-size="16">' + decodeURIComponent(label) + '</text></svg>');
      }

      function resolveRelativeString(fromPath, rel) {
        if (rel.startsWith('@/')) {
          const baseSrc = fromPath.includes('/src/')
            ? fromPath.slice(0, fromPath.indexOf('/src/') + 5)
            : 'src/';
          return baseSrc + rel.slice(2);
        }
        if (rel.startsWith('/')) return rel.slice(1);
        const parts = fromPath.split('/');
        parts.pop();
        for (const seg of rel.split('/')) {
          if (!seg || seg === '.') continue;
          if (seg === '..') parts.pop();
          else parts.push(seg);
        }
        return parts.join('/');
      }

      function resolveLocalModule(request, fromPath) {
        const cleanReq = request.split('?')[0];
        const base = resolveRelativeString(fromPath, cleanReq);
        const candidates = [
          base,
          base + '.tsx',
          base + '.ts',
          base + '.jsx',
          base + '.js',
          base + '.mjs',
          base + '.json',
          base + '/index.tsx',
          base + '/index.ts',
          base + '/index.jsx',
          base + '/index.js',
        ];
        for (const c of candidates) {
          if (Object.prototype.hasOwnProperty.call(__FILES__, c)) return c;
        }
        // Suffix match fallback for monorepo folder prefix differences
        for (const c of candidates) {
          const hit = fileKeys.find((k) => k === c || k.endsWith('/' + c));
          if (hit) return hit;
        }
        return null;
      }

      // Track if imported entry directly invokes ReactDOM.createRoot().render(...)
      let capturedMountElement = null;
      let syncMountComplete = false;
      const ReactDOMShim = Object.assign({}, ReactDOM, {
        __esModule: true,
        default: ReactDOM,
        createRoot: (container) => ({
          render: (el) => {
            if (!syncMountComplete) {
              capturedMountElement = el;
            } else {
              const target = document.getElementById('root') || container;
              if (target) ReactDOM.createRoot(target).render(el);
            }
          },
          unmount: () => {},
        }),
        render: (el) => {
          capturedMountElement = el;
        },
      });

      const JsxRuntimeShim = {
        __esModule: true,
        Fragment: React.Fragment,
        jsx: (type, props, key) => {
          if (key !== undefined) {
            return React.createElement(type, Object.assign({}, props, { key }));
          }
          return React.createElement(type, props);
        },
        jsxs: (type, props, key) => {
          if (key !== undefined) {
            return React.createElement(type, Object.assign({}, props, { key }));
          }
          return React.createElement(type, props);
        },
        jsxDEV: (type, props, key) => {
          if (key !== undefined) {
            return React.createElement(type, Object.assign({}, props, { key }));
          }
          return React.createElement(type, props);
        },
      };

      const moduleCache = {};

      function loadModule(filePath) {
        if (moduleCache[filePath]) return moduleCache[filePath].exports;
        const raw = __FILES__[filePath];
        if (raw === undefined) return {};

        const mod = { exports: {} };
        moduleCache[filePath] = mod;

        if (/\\.json$/i.test(filePath)) {
          try {
            mod.exports = JSON.parse(raw);
          } catch {
            mod.exports = {};
          }
          return mod.exports;
        }

        // Prepare source for Vite/CRA compatibility (strip any import.meta usage that fails inside new Function)
        const prepared = raw
          .replace(/import\\.meta\\.env/g, '({ MODE: "development", DEV: true, PROD: false, BASE_URL: "/", VITE_API_URL: "" })')
          .replace(/import\\.meta\\.url/g, JSON.stringify('http://localhost/' + filePath))
          .replace(/import\\.meta\\.[A-Za-z0-9_$.]+/g, 'undefined')
          .replace(/import\\.meta/g, '({ env: { MODE: "development", DEV: true, PROD: false, BASE_URL: "/" }, url: "" })');

        let compiled;
        try {
          compiled = Babel.transform(prepared, {
            presets: [
              ['typescript', { isTSX: !filePath.endsWith('.ts'), allExtensions: true }],
              ['react', { runtime: 'classic' }],
            ],
            plugins: ['transform-modules-commonjs'],
            filename: filePath,
          }).code;
        } catch (babelErr) {
          // Retry with isTSX: true in case .ts file has JSX
          compiled = Babel.transform(prepared, {
            presets: [
              ['typescript', { isTSX: true, allExtensions: true }],
              ['react', { runtime: 'classic' }],
            ],
            plugins: ['transform-modules-commonjs'],
            filename: filePath + '.tsx',
          }).code;
        }

        const localRequire = (req) => {
          if (req === 'react') {
            return Object.assign({ __esModule: true, default: React }, React);
          }
          if (req === 'react/jsx-runtime' || req === 'react/jsx-dev-runtime') {
            return JsxRuntimeShim;
          }
          if (req === 'react-dom' || req === 'react-dom/client') {
            return ReactDOMShim;
          }
          if (req === 'react-router-dom' || req === 'react-router') {
            return ReactRouterShim;
          }
          if (
            req === 'lucide-react' ||
            req.startsWith('react-icons') ||
            req.startsWith('@heroicons/') ||
            req.startsWith('@mui/icons-material') ||
            req === 'feather-icons-react'
          ) {
            return IconModuleProxy;
          }
          if (req === 'framer-motion' || req === 'motion/react' || req === 'motion') {
            return FramerMotionShim;
          }
          if (req === 'axios') return AxiosShim;
          if (req === 'clsx' || req === 'classnames') {
            return { __esModule: true, default: clsxFn, clsx: clsxFn };
          }
          if (req === 'tailwind-merge') {
            return { __esModule: true, twMerge: clsxFn, default: clsxFn };
          }
          if (req === 'class-variance-authority') {
            const cvaFn = (base, cfg) => (p) => {
              const out = [base];
              const variants = (cfg && cfg.variants) || {};
              const defaults = (cfg && cfg.defaultVariants) || {};
              const merged = Object.assign({}, defaults, p || {});
              for (const k of Object.keys(variants)) {
                const v = merged[k];
                if (v !== undefined && variants[k] && variants[k][v]) out.push(variants[k][v]);
              }
              if (p && p.className) out.push(p.className);
              if (p && p.class) out.push(p.class);
              return out.filter(Boolean).join(' ');
            };
            return { __esModule: true, cva: cvaFn, default: cvaFn };
          }
          if (req === 'react-hot-toast' || req === 'react-toastify' || req === 'sonner') {
            return ToastShim;
          }
          if (req === 'zustand' || req === 'zustand/middleware') {
            return {
              __esModule: true,
              create: createZustand,
              default: createZustand,
              persist: (fn) => fn,
              devtools: (fn) => fn,
            };
          }
          if (req === 'react-redux' || req === '@reduxjs/toolkit' || req === 'redux') {
            return ReduxShim;
          }
          if (req === 'react-helmet' || req === 'react-helmet-async') {
            return {
              __esModule: true,
              Helmet: () => null,
              HelmetProvider: ({ children }) => children || null,
            };
          }
          // Ignore CSS/SCSS imports (already bundled in <style>)
          if (/\\.(css|scss|sass|less)(\\?.*)?$/i.test(req)) {
            return new Proxy({}, { get: (_, k) => String(k) });
          }
          // Image/SVG assets
          const assetUrl = resolveAsset(req, filePath);
          if (assetUrl) {
            return { __esModule: true, default: assetUrl };
          }
          // Relative, @/ alias, or tsconfig baseUrl local modules
          if (req.startsWith('.') || req.startsWith('@/') || req.startsWith('~/') || req.startsWith('/')) {
            const target = resolveLocalModule(req.replace(/^~\\//, '@/'), filePath);
            if (target) return loadModule(target);
            if (/utils|cn$|clsx/i.test(req)) {
              const cn = (...a) => clsxFn.apply(null, a);
              return { __esModule: true, cn, default: cn };
            }
            return makeUniversalFallback(req);
          }
          const baseUrlTarget = resolveLocalModule('./' + req, '');
          if (baseUrlTarget) return loadModule(baseUrlTarget);
          return makeUniversalFallback(req);
        };

        const evaluator = new Function(
          'require',
          'module',
          'exports',
          'React',
          'ReactDOM',
          compiled
        );
        evaluator(localRequire, mod, mod.exports, React, ReactDOMShim);
        return mod.exports;
      }

      class PreviewErrorBoundary extends React.Component {
        constructor(props) {
          super(props);
          this.state = { error: null };
        }
        static getDerivedStateFromError(error) {
          if (window.__reportJarvisError) window.__reportJarvisError(error, __ENTRY__);
          return { error };
        }
        render() {
          if (this.state.error) {
            return React.createElement(
              'div',
              {
                style: {
                  padding: 24,
                  fontFamily: 'ui-monospace, SFMono-Regular, monospace',
                  background: '#090d18',
                  color: '#fda4af',
                  minHeight: '100vh',
                  whiteSpace: 'pre-wrap',
                },
              },
              React.createElement('div', { style: { fontSize: 14, fontWeight: 700, color: '#f8fafc', marginBottom: 8 } }, 'React Runtime Diagnostic'),
              String(this.state.error && (this.state.error.stack || this.state.error.message || this.state.error))
            );
          }
          return this.props.children;
        }
      }

      try {
        const rootEl = document.getElementById('root');
        if (!__ENTRY__ || !__FILES__[__ENTRY__]) {
          if (rootEl) {
            rootEl.innerHTML = '<div style="padding:32px;font-family:Inter,sans-serif;color:#cbd5e1;background:#090d18;min-height:100vh">No React entry file (App.tsx / App.jsx) detected in imported folder.</div>';
          }
          return;
        }

        const isReactComp = (v) =>
          typeof v === 'function' || (v && typeof v === 'object' && Boolean(v.$$typeof));

        const entryExports = loadModule(__ENTRY__);
        syncMountComplete = true;
        let rootNode = capturedMountElement;

        if (!rootNode) {
          let Comp = null;
          if (entryExports && isReactComp(entryExports.default)) Comp = entryExports.default;
          else if (isReactComp(entryExports)) Comp = entryExports;
          else if (entryExports && isReactComp(entryExports.App)) Comp = entryExports.App;
          else if (entryExports && typeof entryExports === 'object') {
            for (const k of Object.keys(entryExports)) {
              if (/^[A-Z]/.test(k) && isReactComp(entryExports[k])) {
                Comp = entryExports[k];
                break;
              }
            }
            if (!Comp) {
              Comp = Object.values(entryExports).find((v) => isReactComp(v));
            }
          }

          if (Comp) {
            // Check if App already wraps itself in a Router; if not, wrap in MemoryRouter so Link/useNavigate work anywhere
            const entryRaw = __FILES__[__ENTRY__] || '';
            const alreadyHasRouter = /<(BrowserRouter|HashRouter|MemoryRouter|RouterProvider)\\b/.test(entryRaw);
            rootNode = alreadyHasRouter
              ? React.createElement(Comp)
              : React.createElement(MemoryRouterImpl, null, React.createElement(Comp));
          }
        }

        if (rootNode && rootEl) {
          ReactDOM.createRoot(rootEl).render(
            React.createElement(PreviewErrorBoundary, null, rootNode)
          );
        } else if (rootEl) {
          rootEl.innerHTML = '<div style="padding:32px;font-family:Inter,sans-serif;color:#cbd5e1;background:#090d18;min-height:100vh">Loaded <b>' + __ENTRY__ + '</b> — export a default React component (e.g. <code>export default App</code>) to render live.</div>';
        }
      } catch (err) {
        if (window.__reportJarvisError) window.__reportJarvisError(err, __ENTRY__);
        const rootEl = document.getElementById('root');
        if (rootEl) {
          rootEl.innerHTML =
            '<div style="padding:24px;font-family:ui-monospace,monospace;background:#090d18;color:#fda4af;min-height:100vh;white-space:pre-wrap">' +
            '<div style="color:#f8fafc;font-weight:700;margin-bottom:8px">React Bundler Notice (' + __ENTRY__ + ')</div>' +
            String((err && (err.stack || err.message)) || err).replace(/</g, '&lt;') +
            '</div>';
        }
      }
      // Live Link Visual Editor Bridge (click any element on rendered React URL to edit text/style live & sync to code)
      (function () {
        let editEnabled = false;
        let selectedEl = null;
        let originalTextSnapshot = '';

        const banner = document.createElement('div');
        banner.setAttribute('data-jarvis-editor-ui', '1');
        banner.style.cssText =
          'display:none;position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:99998;padding:6px 12px;border-radius:999px;background:rgba(8,14,30,0.94);border:1px solid rgba(34,211,238,0.55);color:#e0f2fe;font:600 11px/1.2 Inter,system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,0.45);pointer-events:none;white-space:nowrap;';
        banner.textContent = 'Live Link Editor Active — Click any text, button, or block to edit live';
        document.body.appendChild(banner);

        const toolbar = document.createElement('div');
        toolbar.setAttribute('data-jarvis-editor-ui', '1');
        toolbar.style.cssText =
          'display:none;position:fixed;bottom:14px;left:50%;transform:translateX(-50%);z-index:99999;padding:6px 10px;border-radius:12px;background:#0b1224;border:1px solid #38bdf8;color:#f8fafc;font:600 11px Inter,system-ui,sans-serif;box-shadow:0 12px 32px rgba(0,0,0,0.65);gap:8px;align-items:center;flex-wrap:wrap;';
        toolbar.innerHTML =
          '<span id="__j_tag__" style="padding:2px 6px;border-radius:6px;background:#0284c7;color:#fff;font-family:monospace;font-size:10px">TAG</span>' +
          '<label style="display:inline-flex;align-items:center;gap:4px">Text <input id="__j_fg__" type="color" value="#ffffff" style="width:20px;height:20px;border:0;background:transparent;cursor:pointer"/></label>' +
          '<label style="display:inline-flex;align-items:center;gap:4px">BG <input id="__j_bg__" type="color" value="#0f172a" style="width:20px;height:20px;border:0;background:transparent;cursor:pointer"/></label>' +
          '<button id="__j_sm__" type="button" style="padding:2px 7px;border-radius:6px;background:#1e293b;color:#fff;border:1px solid #334155;cursor:pointer">A-</button>' +
          '<button id="__j_lg__" type="button" style="padding:2px 7px;border-radius:6px;background:#1e293b;color:#fff;border:1px solid #334155;cursor:pointer">A+</button>' +
          '<button id="__j_bold__" type="button" style="padding:2px 7px;border-radius:6px;background:#1e293b;color:#fff;border:1px solid #334155;cursor:pointer">B</button>' +
          '<button id="__j_sync__" type="button" style="padding:3px 9px;border-radius:6px;background:linear-gradient(90deg,#7c3aed,#06b6d4);color:#fff;border:0;cursor:pointer;font-weight:700">Save to React Code</button>' +
          '<button id="__j_del__" type="button" style="padding:2px 7px;border-radius:6px;background:#7f1d1d;color:#fecaca;border:0;cursor:pointer">Delete</button>';
        document.body.appendChild(toolbar);

        const isEditorUi = (el) => !el || el === document.body || el === document.documentElement || (el.closest && el.closest('[data-jarvis-editor-ui]'));

        function clearSelection() {
          if (selectedEl) {
            selectedEl.style.outline = '';
            selectedEl.removeAttribute('contenteditable');
          }
          selectedEl = null;
          toolbar.style.display = 'none';
        }

        function setEditMode(on) {
          editEnabled = Boolean(on);
          banner.style.display = editEnabled ? 'block' : 'none';
          if (!editEnabled) clearSelection();
        }

        document.addEventListener('mouseover', function (e) {
          if (!editEnabled) return;
          const t = e.target;
          if (isEditorUi(t) || t === selectedEl) return;
          t.dataset.__jPrevOutline = t.style.outline || '';
          t.style.outline = '1.5px dashed #38bdf8';
        }, true);

        document.addEventListener('mouseout', function (e) {
          if (!editEnabled) return;
          const t = e.target;
          if (isEditorUi(t) || t === selectedEl) return;
          t.style.outline = t.dataset.__jPrevOutline || '';
        }, true);

        document.addEventListener('click', function (e) {
          if (!editEnabled) return;
          const t = e.target;
          if (isEditorUi(t)) return;
          e.preventDefault();
          e.stopPropagation();
          clearSelection();
          selectedEl = t;
          originalTextSnapshot = (t.innerText || '').trim();
          t.style.outline = '2px solid #22d3ee';
          if (t.children.length === 0 || t.tagName === 'BUTTON' || t.tagName === 'A' || /^H[1-6]|P|SPAN|LI|LABEL$/i.test(t.tagName)) {
            t.setAttribute('contenteditable', 'true');
            t.focus();
          }
          const tagEl = document.getElementById('__j_tag__');
          if (tagEl) tagEl.textContent = '<' + t.tagName.toLowerCase() + '>';
          toolbar.style.display = 'flex';
          try {
            const cs = getComputedStyle(t);
            const toHex = function (rgb) {
              if (!rgb) return '';
              const m = rgb.match(/rgba?\\(\\s*(\\d+),\\s*(\\d+),\\s*(\\d+)/i);
              if (!m) return '';
              const h = function (n) { return ('0' + parseInt(n, 10).toString(16)).slice(-2); };
              return '#' + h(m[1]) + h(m[2]) + h(m[3]);
            };
            window.parent && window.parent.postMessage({
              type: '__JARVIS_PREVIEW_ELEMENT_SELECTED__',
              element: {
                tagName: t.tagName.toLowerCase(),
                selector: t.tagName.toLowerCase() + (t.id ? '#' + t.id : ''),
                text: originalTextSnapshot.slice(0, 240),
                className: typeof t.className === 'string' ? t.className : '',
                isTextEditable: t.children.length === 0 || /^H[1-6]|P|SPAN|BUTTON|A|LI|LABEL$/i.test(t.tagName),
                computedStyle: {
                  color: toHex(cs.color) || '#ffffff',
                  backgroundColor: cs.backgroundColor === 'rgba(0, 0, 0, 0)' ? '' : toHex(cs.backgroundColor),
                  fontSize: parseInt(cs.fontSize, 10) || 16,
                  fontWeight: String(cs.fontWeight || '500'),
                  borderRadius: parseInt(cs.borderRadius, 10) || 0,
                  padding: parseInt(cs.paddingTop, 10) || 0,
                },
              },
            }, '*');
          } catch (_err) {}
        }, true);

        const fgIn = document.getElementById('__j_fg__');
        const bgIn = document.getElementById('__j_bg__');
        const smBtn = document.getElementById('__j_sm__');
        const lgBtn = document.getElementById('__j_lg__');
        const boldBtn = document.getElementById('__j_bold__');
        const syncBtn = document.getElementById('__j_sync__');
        const delBtn = document.getElementById('__j_del__');

        if (fgIn) fgIn.addEventListener('input', function (e) { if (selectedEl) selectedEl.style.color = e.target.value; });
        if (bgIn) bgIn.addEventListener('input', function (e) { if (selectedEl) selectedEl.style.backgroundColor = e.target.value; });
        if (smBtn) smBtn.addEventListener('click', function () {
          if (!selectedEl) return;
          const cur = parseFloat(getComputedStyle(selectedEl).fontSize) || 16;
          selectedEl.style.fontSize = Math.max(10, cur - 2) + 'px';
        });
        if (lgBtn) lgBtn.addEventListener('click', function () {
          if (!selectedEl) return;
          const cur = parseFloat(getComputedStyle(selectedEl).fontSize) || 16;
          selectedEl.style.fontSize = Math.min(96, cur + 2) + 'px';
        });
        if (boldBtn) boldBtn.addEventListener('click', function () {
          if (!selectedEl) return;
          const cur = getComputedStyle(selectedEl).fontWeight;
          selectedEl.style.fontWeight = Number(cur) >= 600 ? '400' : '700';
        });
        if (delBtn) delBtn.addEventListener('click', function () {
          if (!selectedEl) return;
          selectedEl.remove();
          clearSelection();
          window.parent && window.parent.postMessage({ type: '__JARVIS_PREVIEW_ELEMENT_SELECTED__', element: null }, '*');
        });
        if (syncBtn) syncBtn.addEventListener('click', function () {
          if (!selectedEl) return;
          const nextText = (selectedEl.innerText || '').trim();
          window.parent && window.parent.postMessage({
            type: '__JARVIS_LIVE_TEXT_PATCH__',
            oldText: originalTextSnapshot,
            newText: nextText,
            entryFile: __ENTRY__,
          }, '*');
          originalTextSnapshot = nextText;
          showToast('Synced live edit to React source!', 'success');
        });

        window.addEventListener('message', function (ev) {
          if (!ev.data) return;
          if (ev.data.type === '__JARVIS_LIVE_EDIT_MODE__') {
            setEditMode(ev.data.enabled);
          } else if (ev.data.type === '__JARVIS_LIVE_STYLE_PATCH__' && selectedEl) {
            const st = ev.data.style || {};
            if (st.color !== undefined) selectedEl.style.color = st.color;
            if (st.backgroundColor !== undefined) selectedEl.style.backgroundColor = st.backgroundColor;
            if (st.fontSize !== undefined) selectedEl.style.fontSize = st.fontSize + 'px';
            if (st.fontWeight !== undefined) selectedEl.style.fontWeight = String(st.fontWeight);
            if (st.borderRadius !== undefined) selectedEl.style.borderRadius = st.borderRadius + 'px';
            if (st.padding !== undefined) selectedEl.style.padding = st.padding + 'px';
            if (ev.data.text !== undefined) {
              selectedEl.textContent = String(ev.data.text);
            }
          } else if (ev.data.type === '__JARVIS_LIVE_DELETE_SELECTED__' && selectedEl) {
            selectedEl.remove();
            clearSelection();
            window.parent && window.parent.postMessage({ type: '__JARVIS_PREVIEW_ELEMENT_SELECTED__', element: null }, '*');
          }
        });
      })();
      }
    })();
  </script>
</body>
</html>`;
}

function escapeHtmlText(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderMarkdownToHtml(md: string): string {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const out: string[] = [];
  let inCode = false;
  let codeLang = '';
  let codeBuf: string[] = [];
  let inList = false;

  const inlineFormat = (text: string) =>
    escapeHtmlText(text)
      .replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
      .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" style="max-width:100%;border-radius:10px;margin:12px 0;" />')
      .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '<a href="$2" target="_blank" rel="noreferrer">$1</a>');

  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      if (!inCode) {
        if (inList) {
          out.push('</ul>');
          inList = false;
        }
        inCode = true;
        codeLang = line.trim().slice(3).trim();
        codeBuf = [];
      } else {
        out.push(
          `<pre class="code-block"><div class="code-lang">${escapeHtmlText(codeLang || 'code')}</div><code>${escapeHtmlText(codeBuf.join('\n'))}</code></pre>`
        );
        inCode = false;
      }
      continue;
    }
    if (inCode) {
      codeBuf.push(line);
      continue;
    }

    const trimmed = line.trim();
    if (!trimmed) {
      if (inList) {
        out.push('</ul>');
        inList = false;
      }
      continue;
    }

    const heading = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (heading) {
      if (inList) {
        out.push('</ul>');
        inList = false;
      }
      const lvl = heading[1].length;
      out.push(`<h${lvl}>${inlineFormat(heading[2])}</h${lvl}>`);
      continue;
    }

    if (/^[-*_]{3,}$/.test(trimmed)) {
      if (inList) {
        out.push('</ul>');
        inList = false;
      }
      out.push('<hr />');
      continue;
    }

    if (trimmed.startsWith('>')) {
      if (inList) {
        out.push('</ul>');
        inList = false;
      }
      out.push(`<blockquote>${inlineFormat(trimmed.replace(/^>\s*/, ''))}</blockquote>`);
      continue;
    }

    const listMatch = trimmed.match(/^[-*+]\s+(.+)$/) || trimmed.match(/^\d+\.\s+(.+)$/);
    if (listMatch) {
      if (!inList) {
        out.push('<ul>');
        inList = true;
      }
      const itemText = listMatch[1]
        .replace(/^\[x\]\s*/i, '<span class="chk done">✓</span> ')
        .replace(/^\[\s\]\s*/, '<span class="chk">○</span> ');
      out.push(`<li>${inlineFormat(itemText)}</li>`);
      continue;
    }

    if (inList) {
      out.push('</ul>');
      inList = false;
    }
    out.push(`<p>${inlineFormat(trimmed)}</p>`);
  }

  if (inList) out.push('</ul>');
  if (inCode) {
    out.push(`<pre class="code-block"><code>${escapeHtmlText(codeBuf.join('\n'))}</code></pre>`);
  }
  return out.join('\n');
}

/**
 * Renders ANY imported file (README.md, HTML, React TSX/JSX, JSON, CSS, SVG, TXT, JS/TS, Images)
 * directly on the Jarvis Editing Page canvas.
 */
export function buildUniversalFilePreviewDoc(
  file: VirtualSourceFile,
  allFiles: VirtualSourceFile[],
  assets: Record<string, string> = {}
): string {
  const lower = file.path.toLowerCase();

  // 1. HTML files -> full live interactive HTML preview
  if (/\.html?$/i.test(lower)) {
    return buildUniversalHtmlPreviewDoc(allFiles, file.path, assets);
  }

  // 2. React TSX/JSX files -> live React runtime preview
  if (
    /\.(tsx|jsx)$/i.test(lower) ||
    (/\.(ts|js|mjs)$/i.test(lower) &&
      /from\s+['"]react['"]|return\s*\(\s*<|<[A-Z][A-Za-z0-9]*/.test(file.content))
  ) {
    return buildUniversalReactPreviewDoc(allFiles, file.path, assets);
  }

  // 3. Markdown / README files -> crisp GitHub-style document view
  if (/\.(md|mdx|markdown)$/i.test(lower) || /(^|\/)readme(\.[^/]+)?$/i.test(lower)) {
    const rendered = renderMarkdownToHtml(file.content);
    return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; background: #0b1120; color: #e2e8f0; font-family: Inter, system-ui, -apple-system, sans-serif; line-height: 1.7; }
    .wrap { max-width: 900px; margin: 0 auto; padding: 36px 28px 64px; }
    .badge { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 999px; background: rgba(56,189,248,0.14); border: 1px solid rgba(56,189,248,0.35); color: #7dd3fc; font: 600 11px ui-monospace, monospace; margin-bottom: 18px; }
    h1 { font-size: 30px; font-weight: 800; color: #f8fafc; border-bottom: 1px solid #1e293b; padding-bottom: 10px; margin: 0 0 18px; }
    h2 { font-size: 22px; font-weight: 700; color: #f1f5f9; border-bottom: 1px solid #1e293b; padding-bottom: 6px; margin: 28px 0 12px; }
    h3 { font-size: 17px; font-weight: 700; color: #38bdf8; margin: 22px 0 8px; }
    h4 { font-size: 15px; font-weight: 600; color: #cbd5e1; margin: 18px 0 6px; }
    p { margin: 10px 0; color: #cbd5e1; }
    ul { padding-left: 22px; margin: 10px 0; }
    li { margin: 6px 0; color: #cbd5e1; }
    a { color: #38bdf8; text-decoration: none; }
    a:hover { text-decoration: underline; }
    blockquote { margin: 14px 0; padding: 10px 16px; border-left: 3px solid #8b5cf6; background: rgba(139,92,246,0.1); border-radius: 0 8px 8px 0; color: #ddd6fe; }
    hr { border: 0; border-top: 1px solid #1e293b; margin: 24px 0; }
    .inline-code { padding: 2px 6px; border-radius: 5px; background: #1e293b; color: #7dd3fc; font-family: ui-monospace, monospace; font-size: 0.9em; }
    .code-block { position: relative; background: #020617; border: 1px solid #1e293b; border-radius: 12px; padding: 14px 16px; overflow-x: auto; margin: 16px 0; font-family: ui-monospace, monospace; font-size: 12.5px; line-height: 1.6; color: #e2e8f0; }
    .code-lang { font-size: 10px; text-transform: uppercase; letter-spacing: 0.08em; color: #64748b; margin-bottom: 6px; font-weight: 700; }
    .chk { display: inline-block; width: 16px; color: #94a3b8; font-weight: 700; }
    .chk.done { color: #34d399; }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="badge">📄 ${escapeHtmlText(file.path)}</div>
    ${rendered}
  </div>
</body>
</html>`;
  }

  // 4. SVG files -> centered crisp vector preview
  if (/\.svg$/i.test(lower)) {
    return `<!doctype html>
<html><head><meta charset="UTF-8" /><style>
  body { margin: 0; min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; background: #0b1120; background-image: radial-gradient(#1e293b 1px, transparent 1px); background-size: 18px 18px; color: #cbd5e1; font-family: Inter, sans-serif; padding: 24px; }
  .card { padding: 28px; border-radius: 16px; background: rgba(15,23,42,0.85); border: 1px solid #334155; max-width: 90%; max-height: 80vh; display: flex; align-items: center; justify-content: center; }
  svg { max-width: 100%; max-height: 65vh; }
</style></head>
<body>
  <div style="margin-bottom:12px;font:600 12px ui-monospace,monospace;color:#7dd3fc">${escapeHtmlText(file.path)}</div>
  <div class="card">${file.content}</div>
</body></html>`;
  }

  // 5. CSS / SCSS files -> visual color swatches + stylesheet view
  if (/\.(css|scss|sass)$/i.test(lower)) {
    const colors = Array.from(
      new Set((file.content.match(/#[0-9a-fA-F]{3,8}\b|rgba?\([^)]+\)/g) || []).slice(0, 24))
    );
    const swatches = colors
      .map(
        (c) =>
          `<div style="display:flex;align-items:center;gap:8px;padding:6px 10px;border-radius:8px;background:#111827;border:1px solid #1f2937"><span style="width:18px;height:18px;border-radius:5px;background:${c};border:1px solid rgba(255,255,255,0.2)"></span><span style="font:600 11px ui-monospace,monospace;color:#e2e8f0">${escapeHtmlText(c)}</span></div>`
      )
      .join('');
    return `<!doctype html>
<html><head><meta charset="UTF-8" /><style>
  body { margin: 0; background: #090d18; color: #e2e8f0; font-family: Inter, sans-serif; padding: 28px; }
  pre { background: #030712; border: 1px solid #1e293b; border-radius: 12px; padding: 16px; overflow: auto; font: 12px/1.65 ui-monospace, monospace; color: #bae6fd; }
</style></head>
<body>
  <div style="font:700 14px ui-monospace,monospace;color:#38bdf8;margin-bottom:12px">🎨 ${escapeHtmlText(file.path)}</div>
  ${swatches ? `<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:18px">${swatches}</div>` : ''}
  <pre>${escapeHtmlText(file.content)}</pre>
</body></html>`;
  }

  // 6. JSON & any other text/code/config file -> formatted syntax viewer with line numbers
  let displayContent = file.content;
  if (/\.json$/i.test(lower)) {
    try {
      displayContent = JSON.stringify(JSON.parse(file.content), null, 2);
    } catch {
      // keep raw content if malformed JSON
    }
  }
  const numbered = displayContent
    .split('\n')
    .map(
      (ln, idx) =>
        `<div class="row"><span class="ln">${idx + 1}</span><span class="tx">${escapeHtmlText(ln) || ' '}</span></div>`
    )
    .join('');

  return `<!doctype html>
<html><head><meta charset="UTF-8" /><style>
  body { margin: 0; background: #070b14; color: #e2e8f0; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
  .hdr { position: sticky; top: 0; padding: 12px 18px; background: #0d1426; border-bottom: 1px solid #1e293b; font-size: 12px; font-weight: 700; color: #7dd3fc; display: flex; justify-content: space-between; }
  .code { padding: 14px 0; font-size: 12px; line-height: 1.65; }
  .row { display: flex; padding: 0 16px; }
  .row:hover { background: rgba(56,189,248,0.06); }
  .ln { width: 44px; flex-shrink: 0; text-align: right; padding-right: 14px; color: #475569; user-select: none; }
  .tx { white-space: pre-wrap; word-break: break-word; color: #e2e8f0; }
</style></head>
<body>
  <div class="hdr"><span>${escapeHtmlText(file.path)}</span><span style="color:#64748b">${displayContent.split('\n').length} lines</span></div>
  <div class="code">${numbered}</div>
</body></html>`;
}

export function buildImportedPreviewDoc(meta: ImportedCodebaseMeta): string {
  if (!meta || !meta.files || meta.files.length === 0) return '';
  if (meta.viewingFile) {
    const found = meta.files.find((f) => f.path === meta.viewingFile);
    if (found) {
      return buildUniversalFilePreviewDoc(found, meta.files, meta.assets || {});
    }
    const assetData = meta.assets?.[meta.viewingFile];
    if (assetData) {
      return `<!doctype html><html><body style="margin:0;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#090d18;color:#cbd5e1;font-family:Inter,sans-serif;padding:24px"><div style="margin-bottom:12px;font:600 12px monospace;color:#7dd3fc">${escapeHtmlText(meta.viewingFile)}</div><img src="${assetData}" style="max-width:92%;max-height:82vh;border-radius:12px;box-shadow:0 20px 60px rgba(0,0,0,0.6)" /></body></html>`;
    }
  }
  return meta.kind === 'react'
    ? buildUniversalReactPreviewDoc(meta.files, meta.entryFile, meta.assets || {})
    : buildUniversalHtmlPreviewDoc(meta.files, meta.entryFile, meta.assets || {});
}
