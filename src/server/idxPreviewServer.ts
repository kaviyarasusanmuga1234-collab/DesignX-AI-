import type { Express, Request, Response } from 'express';
import crypto from 'crypto';
import path from 'path';
import esbuild from 'esbuild';

export interface IdxWorkspacePayload {
  sessionId?: string;
  projectName?: string;
  entryFile?: string;
  files: Record<string, string>;
  assets?: Record<string, string>;
}

export interface IdxCompiledBundle {
  sessionId: string;
  projectName: string;
  entryFile: string;
  indexHtml: string;
  inlineHtml?: string;
  bundleJs: string;
  bundleCss: string;
  staticFiles: Map<string, { content: Buffer; contentType: string }>;
  warnings: string[];
  errors: Array<{ file?: string; line?: number; column?: number; message: string }>;
  builtAt: number;
  buildTimeMs: number;
  lastAccessed: number;
}

const MAX_SESSIONS = 14;
const MAX_FILES = 320;
const MAX_FILE_BYTES = 1_500_000;
const SESSION_ID_RE = /^[a-f0-9]{16,32}$/;

const sessions = new Map<string, IdxCompiledBundle>();

function normalizeVirtualPath(rawPath: string): string | null {
  if (!rawPath || typeof rawPath !== 'string') return null;
  if (rawPath.includes('\0')) return null;
  const cleaned = rawPath.replace(/\\/g, '/').replace(/^\/+/, '').trim();
  if (!cleaned) return null;
  const segments = cleaned.split('/').filter(Boolean);
  if (segments.length === 0) return null;
  for (const seg of segments) {
    if (seg === '.' || seg === '..') return null;
  }
  return segments.join('/');
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getMimeType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  switch (ext) {
    case '.html':
    case '.htm':
      return 'text/html; charset=utf-8';
    case '.js':
    case '.mjs':
    case '.cjs':
      return 'application/javascript; charset=utf-8';
    case '.css':
      return 'text/css; charset=utf-8';
    case '.json':
      return 'application/json; charset=utf-8';
    case '.svg':
      return 'image/svg+xml';
    case '.png':
      return 'image/png';
    case '.jpg':
    case '.jpeg':
      return 'image/jpeg';
    case '.webp':
      return 'image/webp';
    case '.gif':
      return 'image/gif';
    case '.ico':
      return 'image/x-icon';
    case '.woff':
      return 'font/woff';
    case '.woff2':
      return 'font/woff2';
    case '.ttf':
      return 'font/ttf';
    case '.txt':
    case '.md':
      return 'text/plain; charset=utf-8';
    default:
      return 'application/octet-stream';
  }
}

function detectEntryFile(files: Record<string, string>, preferred?: string): string {
  const keys = Object.keys(files);
  if (preferred) {
    const norm = normalizeVirtualPath(preferred);
    if (norm && files[norm] !== undefined) return norm;
  }
  const priority = [
    'src/main.tsx',
    'src/main.jsx',
    'src/main.ts',
    'src/main.js',
    'src/index.tsx',
    'src/index.jsx',
    'src/index.ts',
    'src/index.js',
    'src/App.tsx',
    'src/App.jsx',
    'src/app/page.tsx',
    'src/app/page.jsx',
    'app/page.tsx',
    'app/page.jsx',
    'pages/index.tsx',
    'pages/index.jsx',
    'main.tsx',
    'main.jsx',
    'index.tsx',
    'index.jsx',
    'App.tsx',
    'App.jsx',
    'index.html',
  ];
  for (const p of priority) {
    if (files[p] !== undefined) return p;
    const found = keys.find((k) => k.toLowerCase() === p.toLowerCase());
    if (found) return found;
  }
  const anyReact = keys.find((k) => /\.(tsx|jsx)$/i.test(k) && !/\.d\.ts$/i.test(k));
  if (anyReact) return anyReact;
  const anyScript = keys.find((k) => /\.(ts|js)$/i.test(k) && !/vite\.config|tailwind\.config|postcss\.config/i.test(k));
  if (anyScript) return anyScript;
  const anyHtml = keys.find((k) => /\.html?$/i.test(k));
  return anyHtml || keys[0] || '';
}

function resolveVirtualFile(
  files: Record<string, string>,
  specifier: string,
  importerDir: string
): string | null {
  let candidateBase = specifier;
  if (specifier.startsWith('@/')) {
    candidateBase = 'src/' + specifier.slice(2);
  } else if (specifier.startsWith('~/')) {
    candidateBase = 'src/' + specifier.slice(2);
  } else if (specifier.startsWith('/')) {
    candidateBase = specifier.slice(1);
  } else {
    candidateBase = path.posix.normalize(path.posix.join(importerDir, specifier));
  }

  const normalized = normalizeVirtualPath(candidateBase);
  if (!normalized) return null;

  const exts = ['', '.tsx', '.ts', '.jsx', '.js', '.mjs', '.cjs', '.json', '.css', '.svg'];
  const indexExts = ['/index.tsx', '/index.ts', '/index.jsx', '/index.js', '/index.css'];

  for (const ext of exts) {
    const p = normalized + ext;
    if (files[p] !== undefined) return p;
  }
  for (const ext of indexExts) {
    const p = normalized + ext;
    if (files[p] !== undefined) return p;
  }

  // Fallback for "@/..." pointing to project root instead of src/
  if (specifier.startsWith('@/') || specifier.startsWith('~/')) {
    const rootBase = normalizeVirtualPath(specifier.slice(2));
    if (rootBase) {
      for (const ext of exts) {
        const p = rootBase + ext;
        if (files[p] !== undefined) return p;
      }
      for (const ext of indexExts) {
        const p = rootBase + ext;
        if (files[p] !== undefined) return p;
      }
    }
  }

  return null;
}

const VIRTUAL_SHIMS: Record<string, string> = {
  'react-router-dom': `
    import React, { createContext, useContext, useState, useEffect } from 'react';
    const RouterCtx = createContext({ path: '/', outlet: null, params: {}, navigate: () => {} });
    function RouterImpl({ children, initialEntries }) {
      const [path, setPath] = useState(() => {
        const h = window.location.hash.replace(/^#/, '');
        if (h) return h.startsWith('/') ? h : '/' + h;
        if (Array.isArray(initialEntries) && initialEntries[0]) return String(initialEntries[0]);
        return '/';
      });
      useEffect(() => {
        const onHash = () => {
          const h = window.location.hash.replace(/^#/, '');
          setPath(h ? (h.startsWith('/') ? h : '/' + h) : '/');
        };
        window.addEventListener('hashchange', onHash);
        return () => window.removeEventListener('hashchange', onHash);
      }, []);
      const navigate = (to) => {
        if (typeof to === 'number') { try { window.history.go(to); } catch {} return; }
        const target = typeof to === 'string' ? to : (to?.pathname || '/');
        const clean = target.startsWith('/') ? target : '/' + target;
        try { window.location.hash = '#' + clean; } catch {}
        setPath(clean);
      };
      return React.createElement(RouterCtx.Provider, { value: { path, outlet: null, params: {}, navigate } }, children);
    }
    export const BrowserRouter = RouterImpl;
    export const HashRouter = RouterImpl;
    export const MemoryRouter = RouterImpl;
    export function Routes({ children }) {
      const ctx = useContext(RouterCtx);
      const { path } = ctx;
      const list = React.Children.toArray(children).filter(Boolean);
      function matchList(routeList, parentPath) {
        let fallback = null;
        for (const child of routeList) {
          if (!React.isValidElement(child)) continue;
          const rp = child.props || {};
          const rawP = rp.index ? (parentPath || '/') : (rp.path ? (rp.path.startsWith('/') ? rp.path : ((parentPath === '/' ? '' : parentPath) + '/' + rp.path).replace(/\\/+/g, '/')) : (parentPath || '/'));
          if (rp.path === '*') { fallback = child; continue; }
          const nested = React.Children.toArray(rp.children).filter(Boolean);
          if (nested.length > 0) {
            const nestedHit = matchList(nested, rawP === '/' ? '' : rawP);
            if (nestedHit) {
              const el = rp.element ?? (rp.Component ? React.createElement(rp.Component) : nestedHit);
              return React.createElement(RouterCtx.Provider, { value: { ...ctx, outlet: nestedHit } }, el);
            }
          }
          if (rawP === path || (rawP === '/' && (path === '' || path === '/')) || (rp.index && (path === '' || path === '/'))) {
            return rp.element ?? (rp.Component ? React.createElement(rp.Component) : (rp.children ?? null));
          }
          if (typeof rawP === 'string' && rawP.includes(':')) {
            const rx = new RegExp('^' + rawP.replace(/:[^/]+/g, '[^/]+') + '$');
            if (rx.test(path)) return rp.element ?? (rp.Component ? React.createElement(rp.Component) : (rp.children ?? null));
          }
        }
        if (fallback && React.isValidElement(fallback)) {
          return fallback.props?.element ?? (fallback.props?.Component ? React.createElement(fallback.props.Component) : (fallback.props?.children ?? null));
        }
        const first = routeList.find((c) => React.isValidElement(c));
        return first && React.isValidElement(first) ? (first.props?.element ?? (first.props?.Component ? React.createElement(first.props.Component) : (first.props?.children ?? null))) : null;
      }
      return matchList(list, '');
    }
    export function Route({ element, children }) { return element ?? children ?? null; }
    export function Link({ to = '/', children, onClick, ...rest }) {
      const { navigate } = useContext(RouterCtx);
      const href = typeof to === 'string' ? to : (to?.pathname || '/');
      return React.createElement('a', {
        ...rest,
        href: '#' + (href.startsWith('/') ? href : '/' + href),
        onClick: (e) => {
          e.preventDefault();
          onClick?.(e);
          navigate(href);
        },
      }, children);
    }
    export const NavLink = ({ to = '/', className, style, children, ...rest }) => {
      const { path } = useContext(RouterCtx);
      const href = typeof to === 'string' ? to : (to?.pathname || '/');
      const isActive = path === href;
      const cls = typeof className === 'function' ? className({ isActive, isPending: false }) : className;
      const sty = typeof style === 'function' ? style({ isActive, isPending: false }) : style;
      return React.createElement(Link, { ...rest, to, className: cls, style: sty }, typeof children === 'function' ? children({ isActive, isPending: false }) : children);
    };
    export function Outlet({ children }) {
      const ctx = useContext(RouterCtx);
      return ctx.outlet ?? children ?? null;
    }
    export function useOutletContext() { return {}; }
    export function Navigate({ to }) {
      const { navigate } = useContext(RouterCtx);
      useEffect(() => { navigate(to); }, [to]);
      return null;
    }
    export function ScrollRestoration() { return null; }
    export function useNavigate() { return useContext(RouterCtx).navigate; }
    export function useLocation() {
      const { path } = useContext(RouterCtx);
      return { pathname: path, search: '', hash: '', state: null, key: 'idx' };
    }
    export function useParams() { return useContext(RouterCtx).params || {}; }
    export function useSearchParams() {
      const [params, setParams] = useState(() => new URLSearchParams());
      return [params, (next) => setParams(new URLSearchParams(next))];
    }
    function renderRouteObj(r, i) {
      return React.createElement(Route, { key: r.path || i, path: r.path, index: r.index, element: r.element, Component: r.Component }, Array.isArray(r.children) ? r.children.map(renderRouteObj) : null);
    }
    export function createBrowserRouter(routes) { return { routes: Array.isArray(routes) ? routes : [] }; }
    export const createHashRouter = createBrowserRouter;
    export const createMemoryRouter = createBrowserRouter;
    export function RouterProvider({ router }) {
      const routes = router?.routes || [];
      return React.createElement(RouterImpl, null, React.createElement(Routes, null, routes.map(renderRouteObj)));
    }
  `,
  'react-router': `export * from 'react-router-dom';`,
  clsx: `
    export function clsx(...args) {
      const out = [];
      for (const a of args) {
        if (!a) continue;
        if (typeof a === 'string' || typeof a === 'number') out.push(String(a));
        else if (Array.isArray(a)) out.push(clsx(...a));
        else if (typeof a === 'object') {
          for (const [k, v] of Object.entries(a)) if (v) out.push(k);
        }
      }
      return out.join(' ');
    }
    export default clsx;
  `,
  classnames: `export * from 'clsx'; export { default } from 'clsx';`,
  'tailwind-merge': `
    export function twMerge(...args) { return args.filter(Boolean).join(' '); }
    export function extendTailwindMerge() { return twMerge; }
    export default twMerge;
  `,
  'class-variance-authority': `
    export function cva(base, config) {
      return function(props) {
        const out = [base];
        const variants = config?.variants || {};
        const defaults = config?.defaultVariants || {};
        const merged = { ...defaults, ...(props || {}) };
        for (const [k, map] of Object.entries(variants)) {
          const val = merged[k];
          if (val !== undefined && map && map[val]) out.push(map[val]);
        }
        if (props?.className) out.push(props.className);
        if (props?.class) out.push(props.class);
        return out.filter(Boolean).join(' ');
      };
    }
    export default cva;
  `,
  axios: `
    async function request(method, url, data, config = {}) {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', ...(config.headers || {}) },
        body: data !== undefined ? JSON.stringify(data) : undefined,
      });
      const text = await res.text();
      let parsed = text;
      try { parsed = JSON.parse(text); } catch {}
      return { data: parsed, status: res.status, statusText: res.statusText, headers: res.headers };
    }
    const axios = {
      get: (u, c) => request('GET', u, undefined, c),
      post: (u, d, c) => request('POST', u, d, c),
      put: (u, d, c) => request('PUT', u, d, c),
      patch: (u, d, c) => request('PATCH', u, d, c),
      delete: (u, c) => request('DELETE', u, undefined, c),
      create: () => axios,
      defaults: { headers: { common: {} } },
      interceptors: { request: { use: () => 0 }, response: { use: () => 0 } },
    };
    export default axios;
  `,
  'react-hot-toast': `
    import React from 'react';
    const toast = Object.assign(
      (msg) => console.log('[Toast]', msg),
      {
        success: (m) => console.log('[Toast:success]', m),
        error: (m) => console.error('[Toast:error]', m),
        loading: (m) => console.log('[Toast:loading]', m),
        dismiss: () => {},
        promise: (p) => p,
      }
    );
    export const Toaster = () => null;
    export { toast };
    export default toast;
  `,
  'react-toastify': `
    export const ToastContainer = () => null;
    export const toast = Object.assign((m) => console.log('[Toast]', m), {
      success: (m) => console.log('[Toast:success]', m),
      error: (m) => console.error('[Toast:error]', m),
      info: (m) => console.log('[Toast:info]', m),
      warn: (m) => console.warn('[Toast:warn]', m),
    });
  `,
  'framer-motion': `
    import React from 'react';
    const stripMotionProps = (props) => {
      const {
        initial, animate, exit, transition, variants, whileHover, whileTap,
        whileInView, viewport, layout, layoutId, drag, dragConstraints, onAnimationComplete,
        ...rest
      } = props || {};
      return rest;
    };
    export const motion = new Proxy({}, {
      get(_, tag) {
        return React.forwardRef((props, ref) =>
          React.createElement(String(tag), { ...stripMotionProps(props), ref }, props?.children)
        );
      }
    });
    export const AnimatePresence = ({ children }) => React.createElement(React.Fragment, null, children);
    export const MotionConfig = ({ children }) => React.createElement(React.Fragment, null, children);
    export const useAnimation = () => ({ start: async () => {}, stop: () => {}, set: () => {} });
    export const useScroll = () => ({ scrollY: { get: () => 0 }, scrollYProgress: { get: () => 0 } });
    export const useTransform = (v) => v;
    export const useSpring = (v) => v;
    export const useInView = () => true;
  `,
};

function buildUnknownPackageShim(pkgName: string): string {
  return `
    import React from 'react';
    const FallbackComponent = ({ children, ...props }) => {
      return React.createElement('div', { 'data-idx-fallback': ${JSON.stringify(pkgName)}, style: props?.style, className: props?.className }, children || null);
    };
    const proxy = new Proxy(FallbackComponent, {
      get(target, prop) {
        if (prop === '__esModule') return true;
        if (prop === 'default') return proxy;
        if (typeof prop === 'symbol') return undefined;
        return FallbackComponent;
      },
      apply(target, thisArg, args) {
        return FallbackComponent(args[0] || {});
      }
    });
    export default proxy;
  `;
}

function buildLiveBridgeScript(sessionId: string): string {
  return `
(function() {
  var SESSION_ID = ${JSON.stringify(sessionId)};
  function postToParent(type, payload) {
    try {
      window.parent && window.parent.postMessage(Object.assign({ type: type, sessionId: SESSION_ID }, payload || {}), '*');
    } catch (e) {}
  }

  window.process = window.process || { env: { NODE_ENV: 'development', PUBLIC_URL: '' } };
  window.global = window;

  function showRuntimeBannerIfEmpty(msg) {
    try {
      var root = document.getElementById('root') || document.getElementById('app');
      if (root && root.childElementCount > 0 && !root.querySelector('[data-idx-loading="1"]')) return;
      if (!root) {
        root = document.body.appendChild(document.createElement('div'));
      }
      var safe = String(msg || 'Runtime error').replace(/&/g, '&amp;').replace(/</g, '&lt;');
      root.innerHTML = '<div style="min-height:100vh;background:#0B101B;color:#FCA5A5;font-family:ui-monospace,SFMono-Regular,monospace;padding:24px;box-sizing:border-box;"><div style="font-size:13px;font-weight:700;color:#F8FAFC;margin-bottom:8px;">React Preview Runtime Error</div><pre style="margin:0;white-space:pre-wrap;word-break:break-word;font-size:12px;line-height:1.5;background:#131B2E;border:1px solid #451A1A;border-left:3px solid #EF4444;padding:12px;border-radius:6px;">' + safe + '</pre></div>';
    } catch (err) {}
  }

  function reportRoute() {
    var rel = window.location.pathname.replace(/^\\/idx-preview\\/[^/]+/, '') || '/';
    if (rel === 'srcdoc') rel = '/';
    var full = rel + (window.location.search || '') + (window.location.hash || '');
    postToParent('__JARVIS_IDX_URL__', { path: full });
  }
  window.addEventListener('hashchange', reportRoute);
  window.addEventListener('popstate', reportRoute);
  var origPush = history.pushState;
  history.pushState = function(state, title, url) {
    try {
      origPush.apply(history, arguments);
    } catch (err) {
      if (typeof url === 'string' && url) {
        try { window.location.hash = '#' + (url.charAt(0) === '/' ? url : '/' + url); } catch (e2) {}
      }
    }
    reportRoute();
  };
  var origReplace = history.replaceState;
  history.replaceState = function(state, title, url) {
    try {
      origReplace.apply(history, arguments);
    } catch (err) {
      if (typeof url === 'string' && url) {
        try { window.location.hash = '#' + (url.charAt(0) === '/' ? url : '/' + url); } catch (e2) {}
      }
    }
    reportRoute();
  };
  setTimeout(reportRoute, 80);

  window.addEventListener('error', function(e) {
    var msg = e.message || String(e.error || 'Runtime error');
    postToParent('__JARVIS_RUNTIME_ERROR__', {
      message: msg,
      source: e.filename || 'preview',
      line: e.lineno || 0
    });
    showRuntimeBannerIfEmpty((e.error && e.error.stack) || msg);
  });
  window.addEventListener('unhandledrejection', function(e) {
    var msg = (e.reason && (e.reason.message || String(e.reason))) || 'Unhandled promise rejection';
    postToParent('__JARVIS_RUNTIME_ERROR__', {
      message: msg,
      source: 'promise'
    });
    showRuntimeBannerIfEmpty((e.reason && e.reason.stack) || msg);
  });

  var origError = console.error;
  console.error = function() {
    var msg = Array.prototype.slice.call(arguments).map(function(a) {
      if (a && a.message) return a.message;
      try { return typeof a === 'object' ? JSON.stringify(a) : String(a); } catch (e) { return String(a); }
    }).join(' ');
    postToParent('__JARVIS_CONSOLE__', { level: 'error', message: msg.slice(0, 600) });
    return origError.apply(console, arguments);
  };

  var liveEditActive = false;
  var editStyleEl = null;
  var selectedEl = null;
  var hoveredEl = null;
  var hoverTagEl = null;
  var originalSelectedText = '';

  function rgbToHex(rgb) {
    if (!rgb) return '';
    if (rgb.charAt(0) === '#') return rgb;
    var m = rgb.match(/rgba?\\(\\s*(\\d+),\\s*(\\d+),\\s*(\\d+)/i);
    if (!m) return '';
    var toHex = function(n) { return ('0' + parseInt(n, 10).toString(16)).slice(-2); };
    return '#' + toHex(m[1]) + toHex(m[2]) + toHex(m[3]);
  }

  function buildCssPath(el) {
    if (!el || !el.tagName) return '';
    var parts = [];
    var cur = el;
    var depth = 0;
    while (cur && cur.tagName && cur !== document.body && depth < 5) {
      var seg = cur.tagName.toLowerCase();
      if (cur.id) { seg += '#' + cur.id; parts.unshift(seg); break; }
      var sibs = cur.parentElement ? Array.prototype.filter.call(cur.parentElement.children, function(c) { return c.tagName === cur.tagName; }) : [];
      if (sibs.length > 1) {
        seg += ':nth-of-type(' + (sibs.indexOf(cur) + 1) + ')';
      }
      parts.unshift(seg);
      cur = cur.parentElement;
      depth++;
    }
    return parts.join(' > ');
  }

  function ensureHoverBadge() {
    if (hoverTagEl) return hoverTagEl;
    hoverTagEl = document.createElement('div');
    hoverTagEl.setAttribute('data-designx-ui', '1');
    hoverTagEl.style.cssText = 'position:fixed;z-index:2147483646;pointer-events:none;display:none;padding:2px 7px;border-radius:6px;background:rgba(8,14,30,0.94);border:1px solid rgba(34,211,238,0.65);color:#67e8f9;font:700 10px ui-monospace,SFMono-Regular,monospace;box-shadow:0 6px 18px rgba(0,0,0,0.45);';
    document.body.appendChild(hoverTagEl);
    return hoverTagEl;
  }

  function clearSelected() {
    if (selectedEl) {
      selectedEl.removeAttribute('data-dx-selected');
      selectedEl.removeAttribute('contenteditable');
    }
    selectedEl = null;
    originalSelectedText = '';
  }

  function setLiveEdit(enabled) {
    liveEditActive = !!enabled;
    if (liveEditActive) {
      if (!editStyleEl) {
        editStyleEl = document.createElement('style');
        editStyleEl.textContent =
          '[data-idx-editing="true"] [data-dx-hovered="1"]{outline:1.5px dashed #38bdf8 !important;outline-offset:2px !important;}' +
          '[data-idx-editing="true"] [data-dx-selected="1"]{outline:2px solid #22d3ee !important;outline-offset:2px !important;box-shadow:0 0 0 4px rgba(34,211,238,0.18) !important;}' +
          '[data-idx-editing="true"] [contenteditable="true"]:focus{outline:2px solid #8b5cf6 !important;background:rgba(139,92,246,0.08);}';
        document.head.appendChild(editStyleEl);
      }
      document.body.setAttribute('data-idx-editing', 'true');
      ensureHoverBadge();
    } else {
      document.body.removeAttribute('data-idx-editing');
      if (hoveredEl) { hoveredEl.removeAttribute('data-dx-hovered'); hoveredEl = null; }
      if (hoverTagEl) hoverTagEl.style.display = 'none';
      clearSelected();
      postToParent('__JARVIS_PREVIEW_ELEMENT_SELECTED__', { element: null });
    }
  }

  function isOverlayUi(el) {
    return !el || el === document.body || el === document.documentElement || (el.closest && el.closest('[data-designx-ui="1"]'));
  }

  document.addEventListener('mouseover', function(ev) {
    if (!liveEditActive) return;
    var el = ev.target;
    if (isOverlayUi(el)) return;
    if (hoveredEl && hoveredEl !== el) hoveredEl.removeAttribute('data-dx-hovered');
    hoveredEl = el;
    el.setAttribute('data-dx-hovered', '1');
    var badge = ensureHoverBadge();
    var rect = el.getBoundingClientRect();
    badge.textContent = '<' + el.tagName.toLowerCase() + '>' + (el.className && typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\\s+/)[0] : '');
    badge.style.left = Math.max(6, Math.min(window.innerWidth - 160, rect.left)) + 'px';
    badge.style.top = Math.max(6, rect.top - 22) + 'px';
    badge.style.display = 'block';
  }, true);

  document.addEventListener('mouseout', function(ev) {
    if (!liveEditActive) return;
    var el = ev.target;
    if (el && el.removeAttribute) el.removeAttribute('data-dx-hovered');
    if (hoverTagEl) hoverTagEl.style.display = 'none';
  }, true);

  document.addEventListener('click', function(ev) {
    if (!liveEditActive) return;
    var el = ev.target;
    if (isOverlayUi(el) || !el.tagName) return;
    ev.preventDefault();
    ev.stopPropagation();
    clearSelected();
    selectedEl = el;
    el.setAttribute('data-dx-selected', '1');
    var tag = el.tagName.toLowerCase();
    var isTextLeaf = el.children.length === 0 || ['h1','h2','h3','h4','h5','h6','p','span','button','a','li','label','td','th'].indexOf(tag) !== -1;
    originalSelectedText = (el.textContent || '').trim();
    if (isTextLeaf && originalSelectedText) {
      el.setAttribute('contenteditable', 'true');
      el.focus();
      var onBlur = function() {
        if (!el) return;
        el.removeEventListener('blur', onBlur);
        var newText = (el.textContent || '').trim();
        if (newText && originalSelectedText && newText !== originalSelectedText) {
          postToParent('__JARVIS_LIVE_TEXT_PATCH__', { oldText: originalSelectedText, newText: newText });
          originalSelectedText = newText;
        }
      };
      el.addEventListener('blur', onBlur);
    }
    var cs = window.getComputedStyle(el);
    postToParent('__JARVIS_PREVIEW_ELEMENT_SELECTED__', {
      element: {
        tagName: tag,
        selector: buildCssPath(el),
        text: originalSelectedText.slice(0, 240),
        className: typeof el.className === 'string' ? el.className : '',
        isTextEditable: isTextLeaf,
        computedStyle: {
          color: rgbToHex(cs.color) || '#ffffff',
          backgroundColor: cs.backgroundColor === 'rgba(0, 0, 0, 0)' ? '' : (rgbToHex(cs.backgroundColor) || ''),
          fontSize: parseInt(cs.fontSize, 10) || 16,
          fontWeight: String(cs.fontWeight || '500'),
          borderRadius: parseInt(cs.borderRadius, 10) || 0,
          padding: parseInt(cs.paddingTop, 10) || 0
        }
      }
    });
  }, true);

  window.addEventListener('message', function(ev) {
    if (!ev.data || typeof ev.data !== 'object') return;
    if (ev.data.type === '__JARVIS_LIVE_EDIT_MODE__') {
      setLiveEdit(!!ev.data.enabled);
    } else if (ev.data.type === '__JARVIS_LIVE_STYLE_PATCH__' && selectedEl) {
      var st = ev.data.style || {};
      if (st.color !== undefined) selectedEl.style.color = st.color;
      if (st.backgroundColor !== undefined) selectedEl.style.backgroundColor = st.backgroundColor;
      if (st.fontSize !== undefined) selectedEl.style.fontSize = st.fontSize + 'px';
      if (st.fontWeight !== undefined) selectedEl.style.fontWeight = String(st.fontWeight);
      if (st.borderRadius !== undefined) selectedEl.style.borderRadius = st.borderRadius + 'px';
      if (st.padding !== undefined) selectedEl.style.padding = st.padding + 'px';
      if (ev.data.text !== undefined) {
        var nextTxt = String(ev.data.text);
        if (selectedEl.children.length === 0 || ['h1','h2','h3','h4','h5','h6','p','span','button','a','li','label'].indexOf(selectedEl.tagName.toLowerCase()) !== -1) {
          selectedEl.textContent = nextTxt;
        }
      }
    } else if (ev.data.type === '__JARVIS_LIVE_DELETE_SELECTED__' && selectedEl) {
      selectedEl.remove();
      clearSelected();
      postToParent('__JARVIS_PREVIEW_ELEMENT_SELECTED__', { element: null });
    } else if (ev.data.type === '__JARVIS_IDX_NAVIGATE__') {
      var target = String(ev.data.path || '/');
      if (target.startsWith('#')) {
        window.location.hash = target;
      } else {
        window.location.hash = '#' + (target.startsWith('/') ? target : '/' + target);
      }
      reportRoute();
    } else if (ev.data.type === '__JARVIS_IDX_HISTORY__') {
      if (ev.data.delta === -1) window.history.back();
      else if (ev.data.delta === 1) window.history.forward();
    }
  });
})();
`;
}

function buildErrorOverlayHtml(
  projectName: string,
  errors: Array<{ file?: string; line?: number; column?: number; message: string }>,
  sessionId: string
): string {
  const rows = errors
    .map(
      (err) => `
      <div class="err-card">
        <div class="err-loc">${escapeHtml(err.file || 'build')}${err.line ? `:${err.line}${err.column ? `:${err.column}` : ''}` : ''}</div>
        <pre class="err-msg">${escapeHtml(err.message)}</pre>
      </div>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(projectName)} — Build Error</title>
  <style>
    body { margin: 0; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; background: #0B101B; color: #E2E8F0; padding: 24px; }
    .hdr { display: flex; align-items: center; gap: 10px; border-bottom: 1px solid #293548; padding-bottom: 14px; margin-bottom: 18px; }
    .tag { background: #7F1D1D; color: #FCA5A5; font-size: 11px; font-weight: 700; padding: 3px 8px; border-radius: 4px; text-transform: uppercase; }
    .title { font-size: 14px; font-weight: 700; color: #F8FAFC; }
    .err-card { background: #131B2E; border: 1px solid #451A1A; border-left: 3px solid #EF4444; border-radius: 6px; padding: 14px; margin-bottom: 12px; }
    .err-loc { font-size: 12px; color: #FCA5A5; margin-bottom: 6px; font-weight: 600; }
    .err-msg { margin: 0; font-size: 12px; color: #F1F5F9; white-space: pre-wrap; word-break: break-word; line-height: 1.5; }
    .hint { font-family: system-ui, sans-serif; font-size: 12px; color: #94A3B8; margin-top: 16px; }
  </style>
</head>
<body>
  <div class="hdr">
    <span class="tag">Build Error</span>
    <span class="title">${escapeHtml(projectName)}</span>
  </div>
  ${rows}
  <div class="hint">Tip: Open the Terminal and click <strong>Find Errors</strong> or switch to <strong>Local Server</strong> if your project requires custom local plugins or backend packages.</div>
  <script>${buildLiveBridgeScript(sessionId)}</script>
</body>
</html>`;
}

function buildIndexHtml(
  sessionId: string,
  projectName: string,
  files: Record<string, string>,
  hasCssBundle: boolean
): string {
  const rawHtml =
    files['index.html'] ||
    files['public/index.html'] ||
    `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(projectName)}</title>
</head>
<body>
  <div id="root"></div>
</body>
</html>`;

  const baseHref = `/idx-preview/${sessionId}/`;

  // Strip local dev script tags (e.g. /src/main.tsx, ./src/main.tsx) and /@vite/client so our bundle controls mounting
  let html = rawHtml
    .replace(/<script\b[^>]*src=["'](?:\.?\/?(?:src|app|pages)\/|\.?\/?(?:main|index)\.|\/@vite|\/@react-refresh|%PUBLIC_URL%)[^"']*["'][^>]*>\s*<\/script>/gi, '')
    .replace(/<link\b[^>]*href=["']\.?\/?src\/[^"']*\.css["'][^>]*\/?>/gi, '');

  const headInjections = [
    `<base href="${baseHref}" />`,
    `<script src="https://cdn.tailwindcss.com"></script>`,
    hasCssBundle ? `<link rel="stylesheet" href="${baseHref}__bundle.css" />` : '',
    `<style>html,body,#root{min-height:100%;} body{margin:0;}</style>`,
    `<script>${buildLiveBridgeScript(sessionId)}</script>`,
  ]
    .filter(Boolean)
    .join('\n  ');

  if (/<head[^>]*>/i.test(html)) {
    html = html.replace(/<head[^>]*>/i, (m) => `${m}\n  ${headInjections}`);
  } else {
    html = `<head>${headInjections}</head>${html}`;
  }

  // Ensure a mount root exists
  if (!/id=["'](?:root|app)["']/i.test(html)) {
    if (/<body[^>]*>/i.test(html)) {
      html = html.replace(/<body[^>]*>/i, (m) => `${m}\n  <div id="root"></div>`);
    } else {
      html += '\n<div id="root"></div>';
    }
  }

  const bundleScript = `<script type="module" src="${baseHref}__bundle.js"></script>`;
  if (/<\/body>/i.test(html)) {
    html = html.replace(/<\/body>/i, () => `  ${bundleScript}\n</body>`);
  } else {
    html += `\n${bundleScript}`;
  }

  return html;
}

function escapeInlineScript(code: string): string {
  return code
    .replace(/<\/script/gi, '<\\/script')
    .replace(/<!--/g, '<\\!--');
}

function escapeInlineStyle(css: string): string {
  return css.replace(/<\/style/gi, '<\\/style');
}

function buildInlineIndexHtml(
  sessionId: string,
  projectName: string,
  files: Record<string, string>,
  bundleJs: string,
  bundleCss: string
): string {
  const rawHtml =
    files['index.html'] ||
    files['public/index.html'] ||
    `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(projectName)}</title>
</head>
<body>
  <div id="root"></div>
</body>
</html>`;

  let html = rawHtml
    .replace(/<script\b[^>]*src=["'](?:\.?\/?(?:src|app|pages)\/|\.?\/?(?:main|index)\.|\/@vite|\/@react-refresh|%PUBLIC_URL%)[^"']*["'][^>]*>\s*<\/script>/gi, '')
    .replace(/<link\b[^>]*href=["']\.?\/?src\/[^"']*\.css["'][^>]*\/?>/gi, '');

  const headInjections = [
    `<script src="https://cdn.tailwindcss.com"></script>`,
    `<style>html,body,#root{min-height:100%;} body{margin:0;}</style>`,
    bundleCss ? `<style>${escapeInlineStyle(bundleCss)}</style>` : '',
    `<script>${escapeInlineScript(buildLiveBridgeScript(sessionId))}</script>`,
  ]
    .filter(Boolean)
    .join('\n  ');

  if (/<head[^>]*>/i.test(html)) {
    html = html.replace(/<head[^>]*>/i, (m) => `${m}\n  ${headInjections}`);
  } else {
    html = `<head>${headInjections}</head>${html}`;
  }

  if (!/id=["'](?:root|app)["']/i.test(html)) {
    if (/<body[^>]*>/i.test(html)) {
      html = html.replace(/<body[^>]*>/i, (m) => `${m}\n  <div id="root"></div>`);
    } else {
      html += '\n<div id="root"></div>';
    }
  }

  const bundleScript = `<script type="module">\n${escapeInlineScript(bundleJs)}\n</script>`;
  if (/<\/body>/i.test(html)) {
    // Use function replacer so $& / $' / $` inside bundled React/JS never expands into HTML tags
    html = html.replace(/<\/body>/i, () => `  ${bundleScript}\n</body>`);
  } else {
    html += `\n${bundleScript}`;
  }

  return html;
}

export async function compileIdxWorkspace(payload: IdxWorkspacePayload): Promise<IdxCompiledBundle> {
  const startMs = Date.now();
  const sessionId =
    payload.sessionId && SESSION_ID_RE.test(payload.sessionId)
      ? payload.sessionId
      : crypto.randomBytes(10).toString('hex');

  const rawFiles = payload.files || {};
  const normalizedFiles: Record<string, string> = {};
  const entries = Object.entries(rawFiles).slice(0, MAX_FILES);

  for (const [rawKey, content] of entries) {
    if (typeof content !== 'string') continue;
    if (Buffer.byteLength(content, 'utf8') > MAX_FILE_BYTES) continue;
    const norm = normalizeVirtualPath(rawKey);
    if (!norm) continue;
    normalizedFiles[norm] = content;
  }

  const projectName = String(payload.projectName || 'React Project').slice(0, 100);
  const entryFile = detectEntryFile(normalizedFiles, payload.entryFile);

  // Build static file map (public/* and raw assets)
  const staticFiles = new Map<string, { content: Buffer; contentType: string }>();
  for (const [filePath, content] of Object.entries(normalizedFiles)) {
    const contentType = getMimeType(filePath);
    const buf = Buffer.from(content, 'utf8');
    staticFiles.set(filePath, { content: buf, contentType });
    if (filePath.startsWith('public/')) {
      staticFiles.set(filePath.slice('public/'.length), { content: buf, contentType });
    }
  }

  // Pure static HTML project (no JS/TS React entry)
  if (!entryFile || /\.html?$/i.test(entryFile)) {
    const rawHtml =
      (entryFile && normalizedFiles[entryFile]) ||
      normalizedFiles['index.html'] ||
      `<!DOCTYPE html><html><body style="font-family:sans-serif;padding:24px;">No entry file found in project.</body></html>`;
    const baseTag = `<base href="/idx-preview/${sessionId}/" /><script>${buildLiveBridgeScript(sessionId)}</script>`;
    const inlineBridge = `<script>${escapeInlineScript(buildLiveBridgeScript(sessionId))}</script>`;
    const indexHtml = /<head[^>]*>/i.test(rawHtml)
      ? rawHtml.replace(/<head[^>]*>/i, (m) => `${m}\n${baseTag}`)
      : `${baseTag}${rawHtml}`;
    const inlineHtml = /<head[^>]*>/i.test(rawHtml)
      ? rawHtml.replace(/<head[^>]*>/i, (m) => `${m}\n${inlineBridge}`)
      : `${inlineBridge}${rawHtml}`;

    const bundle: IdxCompiledBundle = {
      sessionId,
      projectName,
      entryFile: entryFile || 'index.html',
      indexHtml,
      inlineHtml,
      bundleJs: '',
      bundleCss: '',
      staticFiles,
      warnings: [],
      errors: [],
      builtAt: Date.now(),
      buildTimeMs: Date.now() - startMs,
      lastAccessed: Date.now(),
    };
    saveSession(bundle);
    return bundle;
  }

  // Determine whether entryFile mounts React itself or just exports a root component
  const entrySource = normalizedFiles[entryFile] || '';
  const selfMounts =
    /createRoot\s*\(|ReactDOM\.render\s*\(|hydrateRoot\s*\(/.test(entrySource);

  // Collect global CSS files that might not be imported by an App.tsx entry
  const extraCssImports: string[] = [];
  if (!selfMounts) {
    for (const cssCandidate of ['src/index.css', 'src/App.css', 'src/styles.css', 'src/globals.css', 'index.css', 'styles.css']) {
      if (normalizedFiles[cssCandidate]) {
        extraCssImports.push(`import ${JSON.stringify('./' + cssCandidate)};`);
      }
    }
  }

  const normalizedAssets: Record<string, string> = {};
  if (payload.assets && typeof payload.assets === 'object') {
    for (const [ak, av] of Object.entries(payload.assets)) {
      if (typeof av !== 'string') continue;
      const normA = normalizeVirtualPath(ak);
      if (normA) normalizedAssets[normA] = av;
    }
  }

  const bootstrapCode = selfMounts
    ? `
      import ${JSON.stringify('./' + entryFile)};
    `
    : `
      import React from 'react';
      import { createRoot } from 'react-dom/client';
      ${extraCssImports.join('\n')}
      import * as EntryMod from ${JSON.stringify('./' + entryFile)};

      function isRenderableComp(v) {
        if (typeof v === 'function') return true;
        if (v && typeof v === 'object' && v.$$typeof) return true;
        return false;
      }
      function pickRootComponent(mod) {
        if (!mod) return null;
        if (isRenderableComp(mod.default)) return mod.default;
        if (mod.default && typeof mod.default === 'object' && isRenderableComp(mod.default.default)) {
          return mod.default.default;
        }
        if (isRenderableComp(mod.App)) return mod.App;
        for (const [k, v] of Object.entries(mod)) {
          if (/^[A-Z]/.test(k) && isRenderableComp(v)) return v;
        }
        for (const v of Object.values(mod)) {
          if (isRenderableComp(v)) return v;
        }
        return null;
      }

      class IdxErrorBoundary extends React.Component {
        constructor(props) { super(props); this.state = { error: null }; }
        static getDerivedStateFromError(error) { return { error }; }
        render() {
          if (this.state.error) {
            return React.createElement(
              'div',
              { style: { minHeight: '100vh', background: '#0B101B', color: '#FCA5A5', fontFamily: 'ui-monospace, monospace', padding: '24px', boxSizing: 'border-box' } },
              React.createElement('div', { style: { fontSize: '14px', fontWeight: 700, color: '#F8FAFC', marginBottom: '8px' } }, 'React Preview Runtime Error'),
              React.createElement('pre', { style: { margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontSize: '12px', lineHeight: 1.5 } }, String(this.state.error?.stack || this.state.error?.message || this.state.error))
            );
          }
          return this.props.children;
        }
      }

      function applyContrastFallback(containerEl) {
        try {
          requestAnimationFrame(() => {
            const first = containerEl && containerEl.firstElementChild;
            if (!first) return;
            const bodyBg = getComputedStyle(document.body).backgroundColor;
            const isTransparentBody = !bodyBg || bodyBg === 'rgba(0, 0, 0, 0)' || bodyBg === 'transparent';
            const rootBg = getComputedStyle(first).backgroundColor;
            const isTransparentRoot = !rootBg || rootBg === 'rgba(0, 0, 0, 0)' || rootBg === 'transparent';
            const txt = getComputedStyle(first).color || '';
            const m = txt.match(/rgba?\\(\\s*(\\d+),\\s*(\\d+),\\s*(\\d+)/);
            if (isTransparentBody && isTransparentRoot && m) {
              const lum = (Number(m[1]) * 299 + Number(m[2]) * 587 + Number(m[3]) * 114) / 1000;
              if (lum > 180) {
                document.body.style.backgroundColor = '#090D18';
              }
            }
          });
        } catch {}
      }

      const RootComponent = pickRootComponent(EntryMod);
      const container = document.getElementById('root') || document.getElementById('app') || document.body.appendChild(document.createElement('div'));
      if (RootComponent) {
        createRoot(container).render(
          React.createElement(IdxErrorBoundary, null, React.createElement(RootComponent))
        );
        applyContrastFallback(container);
      } else {
        container.innerHTML = '<div style="padding:24px;font-family:sans-serif;color:#e2e8f0;background:#0f172a;min-height:100vh;">Entry file loaded, but no React component export was found in ' + ${JSON.stringify(entryFile)} + '.</div>';
      }
    `;

  const workspaceCwd = process.cwd();

  const virtualPlugin: esbuild.Plugin = {
    name: 'idx-virtual-workspace',
    setup(build) {
      build.onResolve({ filter: /^__idx_bootstrap__$/ }, () => ({
        path: '__idx_bootstrap__',
        namespace: 'idx-bootstrap',
      }));

      build.onLoad({ filter: /^__idx_bootstrap__$/, namespace: 'idx-bootstrap' }, () => ({
        contents: bootstrapCode,
        loader: 'tsx',
        resolveDir: workspaceCwd,
      }));

      // Relative, alias (@/, ~/), or virtual root imports
      build.onResolve({ filter: /^(\.\.?\/|@\/|~\/)/ }, (args) => {
        if (args.pluginData?.skipVirtual) return undefined;
        const importerDir =
          args.namespace === 'idx-virtual'
            ? path.posix.dirname(args.path === '__idx_bootstrap__' ? '' : args.importer)
            : '';
        const cleanImporterDir = importerDir === '.' ? '' : importerDir;
        const resolved = resolveVirtualFile(normalizedFiles, args.path, cleanImporterDir);
        if (resolved) {
          return { path: resolved, namespace: 'idx-virtual' };
        }
        // Gracefully handle missing asset/CSS imports
        if (/\.(css|scss|sass|less)(\?.*)?$/i.test(args.path)) {
          return { path: args.path, namespace: 'idx-empty-css' };
        }
        if (/\.(png|jpe?g|gif|webp|svg|avif|ico|woff2?|ttf|mp4|mp3)(\?.*)?$/i.test(args.path)) {
          const cleanReq = args.path.split('?')[0].split('#')[0];
          const baseName = cleanReq.split('/').pop() || '';
          const matchedAsset =
            normalizedAssets[cleanReq.replace(/^\.?\//, '')] ||
            Object.entries(normalizedAssets).find(([k]) => k.endsWith('/' + baseName) || k === baseName)?.[1];
          return {
            path: matchedAsset || args.path,
            namespace: matchedAsset ? 'idx-inline-asset' : 'idx-asset-url',
          };
        }
        // Graceful fallback for missing local utility/component imports (e.g. single-file imports)
        if (/utils|cn$|clsx/i.test(args.path)) {
          return { path: args.path, namespace: 'idx-utils-shim' };
        }
        return { path: args.path, namespace: 'idx-fallback-pkg' };
      });

      // Bare package imports (react, lucide-react, etc.) or tsconfig baseUrl virtual paths
      build.onResolve({ filter: /^[^./~]|^@[^/]+\// }, async (args) => {
        // CRITICAL: prevent infinite recursion when calling build.resolve()
        if (args.pluginData?.skipVirtual) return undefined;
        if (args.path === '__idx_bootstrap__') return undefined;

        // Check tsconfig baseUrl virtual paths first (e.g. 'src/components/Foo' or 'components/Foo')
        const virtualBase = resolveVirtualFile(normalizedFiles, args.path, '');
        if (virtualBase) {
          return { path: virtualBase, namespace: 'idx-virtual' };
        }

        // Next check built-in lightweight shims (react-router-dom, axios, framer-motion, clsx, etc.)
        const basePkg = args.path.startsWith('@')
          ? args.path.split('/').slice(0, 2).join('/')
          : args.path.split('/')[0];

        if (VIRTUAL_SHIMS[args.path] || VIRTUAL_SHIMS[basePkg]) {
          return {
            path: VIRTUAL_SHIMS[args.path] ? args.path : basePkg,
            namespace: 'idx-shim',
          };
        }

        // Check host's installed node_modules via esbuild's native resolver
        const hostResolved = await build.resolve(args.path, {
          kind: args.kind,
          resolveDir: workspaceCwd,
          pluginData: { skipVirtual: true },
        });
        if (hostResolved && hostResolved.errors.length === 0 && hostResolved.path) {
          return { path: hostResolved.path };
        }

        // Fallback proxy shim so preview doesn't crash on exotic uninstalled packages
        return {
          path: args.path,
          namespace: 'idx-fallback-pkg',
        };
      });

      build.onLoad({ filter: /.*/, namespace: 'idx-virtual' }, (args) => {
        const filePath = args.path;
        let contents = normalizedFiles[filePath] ?? '';
        const ext = path.extname(filePath).toLowerCase();

        if (ext === '.css') {
          // Strip Tailwind v3/v4 directives since Tailwind CDN handles utilities in preview
          contents = contents
            .replace(/@import\s+["']tailwindcss(?:\/[^"']*)?["']\s*;?/g, '')
            .replace(/@tailwind\s+(?:base|components|utilities)\s*;?/g, '')
            .replace(/@theme\s*\{[\s\S]*?\}/g, '')
            .replace(/@plugin\s+["'][^"']+["']\s*;?/g, '')
            .replace(/@source\s+["'][^"']+["']\s*;?/g, '')
            .replace(/@utility\s+[\w-]+\s*\{[\s\S]*?\}/g, '')
            .replace(/@custom-variant[^\n;]*;?/g, '');
          return { contents, loader: 'css' };
        }
        if (ext === '.json') return { contents, loader: 'json' };
        if (ext === '.svg') {
          const dataUrl = `data:image/svg+xml;base64,${Buffer.from(contents, 'utf8').toString('base64')}`;
          return { contents: `export default ${JSON.stringify(dataUrl)};`, loader: 'js' };
        }
        if (ext === '.ts') return { contents, loader: 'ts' };
        if (ext === '.tsx') return { contents, loader: 'tsx' };
        if (ext === '.jsx') return { contents, loader: 'jsx' };
        if (ext === '.js' || ext === '.mjs' || ext === '.cjs') {
          return { contents, loader: 'jsx' };
        }
        return { contents: `export default ${JSON.stringify(contents)};`, loader: 'js' };
      });

      build.onLoad({ filter: /.*/, namespace: 'idx-empty-css' }, () => ({
        contents: '',
        loader: 'css',
      }));

      build.onLoad({ filter: /.*/, namespace: 'idx-inline-asset' }, (args) => ({
        contents: `export default ${JSON.stringify(args.path)};`,
        loader: 'js',
      }));

      build.onLoad({ filter: /.*/, namespace: 'idx-asset-url' }, (args) => {
        const label = path.posix.basename(args.path.split('?')[0]) || 'Image';
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="280"><rect width="100%" height="100%" fill="#1e293b"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#94a3b8" font-family="sans-serif" font-size="14">${escapeHtml(label)}</text></svg>`;
        const dataUrl = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
        return { contents: `export default ${JSON.stringify(dataUrl)};`, loader: 'js' };
      });

      build.onLoad({ filter: /.*/, namespace: 'idx-utils-shim' }, () => ({
        contents: `
          export function cn(...args) { return args.flat(Infinity).filter((v) => typeof v === 'string' && v.trim()).join(' '); }
          export default cn;
        `,
        loader: 'js',
      }));

      build.onLoad({ filter: /.*/, namespace: 'idx-shim' }, (args) => ({
        contents: VIRTUAL_SHIMS[args.path] || '',
        loader: 'jsx',
        resolveDir: workspaceCwd,
      }));

      build.onLoad({ filter: /.*/, namespace: 'idx-fallback-pkg' }, (args) => ({
        contents: buildUnknownPackageShim(args.path),
        loader: 'jsx',
        resolveDir: workspaceCwd,
      }));
    },
  };

  try {
    const result = await esbuild.build({
      entryPoints: ['__idx_bootstrap__'],
      bundle: true,
      minify: true,
      write: false,
      format: 'esm',
      target: ['es2020'],
      jsx: 'automatic',
      outdir: 'out',
      entryNames: '__bundle',
      define: {
        'process.env.NODE_ENV': '"production"',
        global: 'globalThis',
        'import.meta.env.DEV': 'true',
        'import.meta.env.PROD': 'false',
        'import.meta.env.MODE': '"development"',
        'import.meta.env.BASE_URL': JSON.stringify(`/idx-preview/${sessionId}/`),
      },
      plugins: [virtualPlugin],
      logLevel: 'silent',
    });

    let bundleJs = '';
    let bundleCss = '';
    for (const out of result.outputFiles || []) {
      if (out.path.endsWith('.js')) bundleJs = out.text;
      else if (out.path.endsWith('.css')) bundleCss = out.text;
    }

    const warnings = (result.warnings || []).map((w) => w.text);
    const indexHtml = buildIndexHtml(sessionId, projectName, normalizedFiles, bundleCss.length > 0);
    const inlineHtml =
      bundleJs.length + bundleCss.length < 5_500_000
        ? buildInlineIndexHtml(sessionId, projectName, normalizedFiles, bundleJs, bundleCss)
        : undefined;

    const bundle: IdxCompiledBundle = {
      sessionId,
      projectName,
      entryFile,
      indexHtml,
      inlineHtml,
      bundleJs,
      bundleCss,
      staticFiles,
      warnings,
      errors: [],
      builtAt: Date.now(),
      buildTimeMs: Date.now() - startMs,
      lastAccessed: Date.now(),
    };
    saveSession(bundle);
    return bundle;
  } catch (err: any) {
    const esbuildErrors: Array<{ file?: string; line?: number; column?: number; message: string }> =
      Array.isArray(err?.errors) && err.errors.length > 0
        ? err.errors.map((e: any) => ({
            file: e.location?.file?.replace(/^idx-virtual:/, ''),
            line: e.location?.line,
            column: e.location?.column,
            message: e.text || 'Build error',
          }))
        : [{ message: err?.message || 'Failed to bundle React project' }];

    const indexHtml = buildErrorOverlayHtml(projectName, esbuildErrors, sessionId);
    const bundle: IdxCompiledBundle = {
      sessionId,
      projectName,
      entryFile,
      indexHtml,
      inlineHtml: indexHtml,
      bundleJs: '',
      bundleCss: '',
      staticFiles,
      warnings: [],
      errors: esbuildErrors,
      builtAt: Date.now(),
      buildTimeMs: Date.now() - startMs,
      lastAccessed: Date.now(),
    };
    saveSession(bundle);
    return bundle;
  }
}

function saveSession(bundle: IdxCompiledBundle) {
  sessions.set(bundle.sessionId, bundle);
  if (sessions.size > MAX_SESSIONS) {
    let oldestKey: string | null = null;
    let oldestTime = Infinity;
    for (const [k, v] of sessions.entries()) {
      if (v.lastAccessed < oldestTime) {
        oldestTime = v.lastAccessed;
        oldestKey = k;
      }
    }
    if (oldestKey) sessions.delete(oldestKey);
  }
}

export function registerIdxPreviewRoutes(app: Express) {
  app.post('/api/idx-preview/sessions', async (req: Request, res: Response) => {
    try {
      const body = req.body as IdxWorkspacePayload;
      if (!body || typeof body !== 'object' || !body.files || typeof body.files !== 'object') {
        res.status(400).json({ error: 'Missing project files payload.' });
        return;
      }

      const compiled = await compileIdxWorkspace(body);
      res.json({
        sessionId: compiled.sessionId,
        previewUrl: `/idx-preview/${compiled.sessionId}/`,
        inlineHtml: compiled.inlineHtml,
        entryFile: compiled.entryFile,
        buildTimeMs: compiled.buildTimeMs,
        builtAt: compiled.builtAt,
        warnings: compiled.warnings,
        errors: compiled.errors,
      });
    } catch (err: any) {
      res.status(500).json({
        error: err?.message || 'Failed to create IDX preview session.',
      });
    }
  });

  app.use('/idx-preview/:sessionId', (req: Request, res: Response) => {
    const { sessionId } = req.params;
    if (!SESSION_ID_RE.test(sessionId)) {
      res.status(400).send('Invalid preview session.');
      return;
    }

    // Only redirect when the exact base URL lacks a trailing slash (needed for <base href>)
    const baseWithoutSlash = `/idx-preview/${sessionId}`;
    if (req.originalUrl.split('?')[0] === baseWithoutSlash) {
      const qs = req.originalUrl.includes('?') ? req.originalUrl.slice(req.originalUrl.indexOf('?')) : '';
      res.redirect(302, `${baseWithoutSlash}/${qs}`);
      return;
    }

    const session = sessions.get(sessionId);
    if (!session) {
      res
        .status(404)
        .type('text/html; charset=utf-8')
        .send(
          `<!DOCTYPE html><html><body style="margin:0;background:#0B101B;color:#94A3B8;font-family:system-ui,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;"><div>Preview session expired. Click <strong>Rebuild</strong> in the toolbar to re-sync your project.</div></body></html>`
        );
      return;
    }

    session.lastAccessed = Date.now();
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');

    const rawSubPath = (req.path || '').replace(/^\/+/, '');

    if (!rawSubPath || rawSubPath === 'index.html') {
      res.type('text/html; charset=utf-8').send(session.indexHtml);
      return;
    }
    if (rawSubPath === '__bundle.js') {
      res.type('application/javascript; charset=utf-8').send(session.bundleJs);
      return;
    }
    if (rawSubPath === '__bundle.css') {
      res.type('text/css; charset=utf-8').send(session.bundleCss);
      return;
    }

    const normSub = normalizeVirtualPath(rawSubPath);
    if (normSub && session.staticFiles.has(normSub)) {
      const asset = session.staticFiles.get(normSub)!;
      res.type(asset.contentType).send(asset.content);
      return;
    }

    // SPA fallback for client-side routes
    res.type('text/html; charset=utf-8').send(session.indexHtml);
  });
}
