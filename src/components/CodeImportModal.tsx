import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Code2,
  Download,
  FileCode,
  Play,
  Plus,
  Save,
  Sparkles,
  Upload,
  AlertTriangle,
  X,
} from 'lucide-react';
import { DesignElement, DesignFrame, ElementAnimationLayer } from '../types/design';
import { createDefaultStyle } from '../data/presets';
import { extractEditableFramesFromCode } from '../utils/domLayoutExtractor';

export type CodeImportMode = 'animation' | 'element' | 'template' | 'component';

interface SavedCodeItem {
  id: string;
  mode: CodeImportMode;
  name: string;
  format: string;
  code: string;
  css?: string;
  js?: string;
  createdAt: string;
}

const STORAGE_KEY = 'designx_saved_code_items_v1';

export function loadSavedCodeItems(mode?: CodeImportMode): SavedCodeItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const list: SavedCodeItem[] = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(list)) return [];
    return mode ? list.filter((i) => i.mode === mode) : list;
  } catch {
    return [];
  }
}

export function persistSavedCodeItem(item: SavedCodeItem): SavedCodeItem[] {
  const existing = loadSavedCodeItems().filter((i) => i.id !== item.id);
  const next = [item, ...existing].slice(0, 60);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore quota
  }
  return next;
}

const STARTER_SNIPPETS: Record<CodeImportMode, { name: string; format: string; html: string; css: string; js: string }> = {
  animation: {
    name: 'Neon Pulse Float',
    format: 'css',
    html: '',
    css: `@keyframes customNeonFloat {\n  0%, 100% {\n    transform: translateY(0px) scale(1);\n    filter: drop-shadow(0 0 8px #22d3ee);\n    opacity: 1;\n  }\n  50% {\n    transform: translateY(-14px) scale(1.06);\n    filter: drop-shadow(0 0 24px #a855f7);\n    opacity: 0.92;\n  }\n}`,
    js: '',
  },
  element: {
    name: 'Interactive Glow Card',
    format: 'html',
    html: `<div class="dx-card">\n  <span class="badge">LIVE ELEMENT</span>\n  <h3>Quantum UI Widget</h3>\n  <p>Edit this HTML, CSS & JS inside DesignX.</p>\n  <button id="act">Click Counter: <b id="cnt">0</b></button>\n</div>`,
    css: `body{margin:0;display:flex;align-items:center;justify-content:center;min-height:100vh;background:transparent;font-family:system-ui,sans-serif;}\n.dx-card{padding:20px;border-radius:16px;background:linear-gradient(135deg,#0f172a,#1e1b4b);border:1px solid #22d3ee66;color:#f8fafc;box-shadow:0 0 28px #22d3ee33;width:90%;}\n.badge{font-size:10px;padding:3px 8px;border-radius:99px;background:#22d3ee22;color:#67e8f9;font-weight:700;letter-spacing:1px;}\nh3{margin:10px 0 4px;font-size:18px;}\np{margin:0 0 12px;font-size:12px;color:#94a3b8;}\nbutton{padding:8px 14px;border-radius:10px;border:0;background:linear-gradient(90deg,#06b6d4,#8b5cf6);color:#fff;font-weight:700;cursor:pointer;}`,
    js: `let n=0;const btn=document.getElementById('act');const cnt=document.getElementById('cnt');if(btn&&cnt){btn.onclick=()=>{n++;cnt.textContent=String(n);};}`,
  },
  template: {
    name: 'SaaS Hero Template',
    format: 'html',
    html: `<div style="min-height:760px;background:#090d16;color:#f8fafc;font-family:system-ui,sans-serif;padding:32px;">\n  <header style="display:flex;justify-content:space-between;align-items:center;padding:12px 0;">\n    <h2 style="font-size:20px;font-weight:800;">NovaStudio</h2>\n    <button style="padding:8px 18px;border-radius:8px;background:#6d4aff;color:#fff;border:none;font-weight:600;">Get Started</button>\n  </header>\n  <main style="max-width:720px;margin:72px auto;text-align:center;">\n    <h1 style="font-size:48px;font-weight:800;margin-bottom:16px;">Design Faster With Live Code</h1>\n    <p style="font-size:17px;color:#94a3b8;margin-bottom:28px;">Import any HTML or React file and visually edit every button, card, and layout on the canvas.</p>\n    <div style="display:flex;gap:12px;justify-content:center;">\n      <button style="padding:12px 24px;border-radius:10px;background:#22d3ee;color:#020617;border:none;font-weight:700;">Launch App</button>\n      <button style="padding:12px 24px;border-radius:10px;background:transparent;color:#e2e8f0;border:1px solid #334155;font-weight:600;">View Demo</button>\n    </div>\n  </main>\n</div>`,
    css: '',
    js: '',
  },
  component: {
    name: 'Reusable Login Form',
    format: 'html',
    html: `<form class="login-box" onsubmit="return false;">\n  <h2>Sign In</h2>\n  <input type="email" placeholder="you@company.com" />\n  <input type="password" placeholder="••••••••" />\n  <button type="submit">Continue</button>\n</form>`,
    css: `body{margin:0;display:flex;align-items:center;justify-content:center;min-height:100vh;background:transparent;font-family:system-ui,sans-serif;}\n.login-box{width:92%;padding:22px;border-radius:16px;background:#0f172a;border:1px solid rgba(148,163,184,.25);color:#fff;display:flex;flex-direction:column;gap:10px;}\nh2{margin:0 0 6px;font-size:18px;}\ninput{padding:10px 12px;border-radius:8px;border:1px solid #334155;background:#020617;color:#fff;}\nbutton{padding:10px;border-radius:8px;border:0;background:linear-gradient(90deg,#7c3aed,#06b6d4);color:#fff;font-weight:700;cursor:pointer;}`,
    js: '',
  },
};

const COMPONENT_PRESETS = [
  { label: 'Custom Navbar', html: `<nav class="nb"><b>DesignX</b><div><a href="#">Home</a><a href="#">Features</a><a href="#">Pricing</a></div><button>Sign Up</button></nav>`, css: `body{margin:0;font-family:system-ui}.nb{display:flex;justify-content:space-between;align-items:center;padding:14px 20px;background:#0f172a;color:#fff;border-radius:12px;border:1px solid #334155}a{color:#94a3b8;text-decoration:none;margin:0 10px;font-size:13px}button{background:#7c3aed;color:#fff;border:0;padding:7px 14px;border-radius:8px;font-weight:600}` },
  { label: 'Animated Button', html: `<button class="btn">Launch Studio ✨</button>`, css: `body{margin:0;display:flex;align-items:center;justify-content:center;min-height:100vh;background:transparent}.btn{padding:14px 28px;border-radius:12px;border:1px solid #22d3ee;background:linear-gradient(90deg,#0891b2,#7c3aed);color:#fff;font-weight:700;font-size:15px;box-shadow:0 0 22px #22d3ee66;transition:transform .2s;cursor:pointer}.btn:hover{transform:scale(1.08)}` },
  { label: 'Product Card', html: `<div class="pc"><div class="img"></div><h3>Aero Headphones</h3><p>$249 · Spatial Audio</p><button>Add to Cart</button></div>`, css: `body{margin:0;display:flex;align-items:center;justify-content:center;min-height:100vh;font-family:system-ui}.pc{width:90%;padding:14px;border-radius:16px;background:#0f172a;color:#fff;border:1px solid #334155}.img{height:100px;border-radius:12px;background:linear-gradient(135deg,#06b6d4,#8b5cf6);margin-bottom:10px}h3{margin:0;font-size:15px}p{margin:4px 0 10px;font-size:12px;color:#94a3b8}button{width:100%;padding:8px;border-radius:8px;border:0;background:#10b981;color:#022c22;font-weight:700}` },
  { label: 'Dashboard Widget', html: `<div class="dw"><span class="l">REVENUE</span><h1>$84,290</h1><span class="g">+24.6% this month</span></div>`, css: `body{margin:0;display:flex;align-items:center;justify-content:center;min-height:100vh;font-family:system-ui}.dw{width:90%;padding:20px;border-radius:16px;background:linear-gradient(135deg,#0f172a,#1e293b);border:1px solid #334155;color:#fff}.l{font-size:10px;letter-spacing:1.5px;color:#94a3b8}h1{margin:6px 0;font-size:32px}.g{font-size:12px;color:#34d399;font-weight:600}` },
  { label: 'Modal Dialog', html: `<div class="m"><h3>Confirm Action</h3><p>Deploy live changes to production?</p><div class="r"><button class="c">Cancel</button><button class="o">Deploy</button></div></div>`, css: `body{margin:0;display:flex;align-items:center;justify-content:center;min-height:100vh;font-family:system-ui}.m{width:90%;padding:20px;border-radius:16px;background:#0f172a;border:1px solid #475569;color:#fff}h3{margin:0 0 6px}p{margin:0 0 14px;color:#94a3b8;font-size:13px}.r{display:flex;gap:8px;justify-content:flex-end}button{padding:7px 14px;border-radius:8px;border:0;font-weight:600}.c{background:#334155;color:#fff}.o{background:#6366f1;color:#fff}` },
  { label: 'Sidebar Menu', html: `<aside class="sb"><b>WORKSPACE</b><a class="on">Dashboard</a><a>Projects</a><a>Analytics</a><a>Settings</a></aside>`, css: `body{margin:0;font-family:system-ui}.sb{height:100vh;padding:16px;background:#090d16;color:#cbd5e1;display:flex;flex-direction:column;gap:8px;border-right:1px solid #1e293b}b{font-size:10px;color:#64748b;letter-spacing:1.5px;margin-bottom:6px}a{padding:8px 10px;border-radius:8px;font-size:13px}.on{background:#6d4aff33;color:#c4b5fd;font-weight:600}` },
];

interface CodeImportModalProps {
  isOpen: boolean;
  mode: CodeImportMode;
  onClose: () => void;
  onApplyAnimation?: (layer: ElementAnimationLayer, keyframesCss: string) => void;
  onInsertCodeElement?: (element: DesignElement) => void;
  onInsertTemplateFrames?: (frames: DesignFrame[], rawHtml: string, name: string) => void;
  onNotify: (msg: string) => void;
}

export const CodeImportModal: React.FC<CodeImportModalProps> = ({
  isOpen,
  mode,
  onClose,
  onApplyAnimation,
  onInsertCodeElement,
  onInsertTemplateFrames,
  onNotify,
}) => {
  const starter = STARTER_SNIPPETS[mode];
  const [name, setName] = useState(starter.name);
  const [format, setFormat] = useState(starter.format);
  const [html, setHtml] = useState(starter.html);
  const [css, setCss] = useState(starter.css);
  const [js, setJs] = useState(starter.js);
  const [duration, setDuration] = useState(1.6);
  const [delay, setDelay] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [easing, setEasing] = useState('ease-in-out');
  const [direction, setDirection] = useState<'normal' | 'reverse' | 'alternate' | 'alternate-reverse'>('normal');
  const [loopInfinite, setLoopInfinite] = useState(true);
  const [savedItems, setSavedItems] = useState<SavedCodeItem[]>(() => loadSavedCodeItems(mode));
  const [previewKey, setPreviewKey] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);

  const detectedKeyframeName = useMemo(() => {
    const m = css.match(/@keyframes\s+([a-zA-Z0-9_-]+)/);
    return m ? m[1] : 'customNeonFloat';
  }, [css]);

  const analysis = useMemo(() => {
    const combined = `${html}\n${css}\n${js}`;
    const warnings: string[] = [];
    if (mode === 'animation' && !/@keyframes|transform|svg|animate/i.test(combined)) {
      warnings.push('No @keyframes or SVG animation detected yet.');
    }
    if (mode !== 'animation' && !html.trim()) {
      warnings.push('HTML / JSX markup is empty.');
    }
    if (format === 'json') {
      try {
        JSON.parse(html || css);
      } catch {
        warnings.push('Invalid JSON syntax.');
      }
    }
    const buttons = (html.match(/<button\b/gi) || []).length;
    const inputs = (html.match(/<input\b/gi) || []).length;
    const images = (html.match(/<img\b/gi) || []).length;
    const headings = (html.match(/<h[1-6]\b/gi) || []).length;
    const forms = (html.match(/<form\b/gi) || []).length;
    return { warnings, buttons, inputs, images, headings, forms, valid: warnings.length === 0 };
  }, [html, css, js, mode, format]);

  if (!isOpen) return null;

  const titleMap: Record<CodeImportMode, string> = {
    animation: 'Code Animations Import Studio',
    element: 'Code Elements Editor (HTML / CSS / JS / JSX / SVG)',
    template: 'Code Templates Analyzer & Importer',
    component: 'Reusable Code Components Builder',
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const ext = file.name.split('.').pop()?.toLowerCase() || 'html';
    setName(file.name.replace(/\.[^.]+$/, ''));
    setFormat(ext);
    if (ext === 'css') setCss(text);
    else if (ext === 'js' || ext === 'ts') setJs(text);
    else setHtml(text);
    setPreviewKey((k) => k + 1);
    onNotify(`Loaded ${file.name}`);
    e.target.value = '';
  };

  const srcDoc =
    mode === 'animation'
      ? `<!doctype html><html><head><style>body{margin:0;height:100vh;display:flex;align-items:center;justify-content:center;background:#070a12;font-family:system-ui;}${css}\n.box{width:110px;height:110px;border-radius:20px;background:linear-gradient(135deg,#06b6d4,#8b5cf6);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:13px;animation:${detectedKeyframeName} ${(duration / speed).toFixed(2)}s ${easing} ${delay}s ${loopInfinite ? 'infinite' : '1'} ${direction};}</style></head><body><div class="box">PREVIEW</div></body></html>`
      : `<!doctype html><html><head><style>${css}</style></head><body>${html}<script>${js}</script></body></html>`;

  const handleSaveReusable = () => {
    const item: SavedCodeItem = {
      id: `code_${mode}_${Date.now()}`,
      mode,
      name: name.trim() || 'Untitled',
      format,
      code: html,
      css,
      js,
      createdAt: new Date().toISOString(),
    };
    persistSavedCodeItem(item);
    setSavedItems(loadSavedCodeItems(mode));
    onNotify(`Saved "${item.name}" to reusable ${mode} library`);
  };

  const handleExport = () => {
    const payload = mode === 'animation' ? css : `<!doctype html><html><head><style>${css}</style></head><body>${html}<script>${js}</script></body></html>`;
    const blob = new Blob([payload], { type: mode === 'animation' ? 'text/css' : 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.${mode === 'animation' ? 'css' : 'html'}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePrimaryAction = async () => {
    if (mode === 'animation') {
      const layer: ElementAnimationLayer = {
        id: `code_anim_${Date.now()}`,
        presetId: `custom-code-${Date.now()}`,
        name: name.trim() || detectedKeyframeName,
        category: 'Custom',
        keyframeName: detectedKeyframeName,
        keyframesCss: css,
        duration,
        delay,
        speed,
        repeatCount: loopInfinite ? 'infinite' : 1,
        easing,
        direction,
        fillMode: 'both',
        enabled: true,
      };
      onApplyAnimation?.(layer, css);
      onNotify(`Applied code animation "${layer.name}"!`);
      onClose();
      return;
    }

    if (mode === 'template') {
      const fullHtml = `<!doctype html><html><head><style>${css}</style></head><body>${html}<script>${js}</script></body></html>`;
      try {
        const extracted = await extractEditableFramesFromCode(
          name.trim() || 'Code Template',
          'html',
          [{ path: 'index.html', content: fullHtml }],
          'index.html'
        );
        if (extracted.frames?.length) {
          onInsertTemplateFrames?.(extracted.frames, fullHtml, name.trim() || 'Code Template');
          onNotify(`Converted "${name}" into ${extracted.frames.length} editable canvas frame(s)!`);
          onClose();
          return;
        }
      } catch {
        // Fallback single code element
      }
      onNotify('Added template preview to canvas.');
      onClose();
      return;
    }

    // element or component -> insert editable sandboxed code-element on canvas
    const el: DesignElement = {
      id: `code_el_${Date.now()}`,
      type: 'code-element',
      name: name.trim() || (mode === 'component' ? 'Code Component' : 'Code Element'),
      x: 40,
      y: 40,
      width: mode === 'component' ? 360 : 320,
      height: mode === 'component' ? 240 : 210,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      zIndex: 20,
      style: {
        ...createDefaultStyle(),
        fillType: 'none',
        backgroundColor: 'transparent',
        borderWidth: 0,
        borderRadius: 12,
      },
      props: {
        codeHtml: html,
        codeCss: css,
        codeJs: js,
        codeKind: (format as DesignElement['props']['codeKind']) || 'html',
        codeTitle: name.trim() || 'Code Element',
      },
      animation: { entrance: 'fadeIn', hover: 'none', duration: 0.4, delay: 0, easing: 'ease-out', iterationCount: '1' },
    };
    onInsertCodeElement?.(el);
    onNotify(`Inserted live editable ${mode} "${el.name}" onto canvas!`);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[9998] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-5xl max-h-[90vh] bg-[#0B1020] border border-slate-700/80 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-200">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500/30 to-violet-600/30 border border-cyan-400/40 flex items-center justify-center">
              <Code2 className="w-5 h-5 text-cyan-300" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">{titleMap[mode]}</h2>
              <p className="text-[11px] text-slate-400">
                Paste or upload code → Validate → Sandboxed Live Preview → Apply or Save Reusable
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <input ref={fileRef} type="file" accept=".html,.css,.js,.jsx,.tsx,.json,.svg,.txt" className="hidden" onChange={handleUploadFile} />
            <button
              onClick={() => fileRef.current?.click()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-cyan-300"
            >
              <Upload className="w-3.5 h-3.5" /> Upload File
            </button>
            <button onClick={handleExport} className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300" title="Export code">
              <Download className="w-4 h-4" />
            </button>
            <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Presets Bar for Components */}
        {mode === 'component' && (
          <div className="px-5 py-2 border-b border-slate-800/80 flex items-center gap-1.5 overflow-x-auto bg-slate-950/50">
            <span className="text-[10px] font-bold text-slate-400 shrink-0 mr-1">PRESETS:</span>
            {COMPONENT_PRESETS.map((p) => (
              <button
                key={p.label}
                onClick={() => {
                  setName(p.label);
                  setHtml(p.html);
                  setCss(p.css);
                  setJs('');
                  setPreviewKey((k) => k + 1);
                }}
                className="shrink-0 px-2.5 py-1 rounded-md text-[10.5px] font-medium bg-slate-800 hover:bg-violet-600/30 border border-slate-700 text-slate-200"
              >
                {p.label}
              </button>
            ))}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-hidden grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-800">
          {/* Left: Code Editors */}
          <div className="flex flex-col overflow-y-auto p-4 space-y-3">
            <div className="grid grid-cols-3 gap-2">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Name..."
                className="col-span-2 px-3 py-1.5 rounded-lg text-xs bg-slate-950 border border-slate-700 text-white"
              />
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value)}
                className="px-2 py-1.5 rounded-lg text-xs bg-slate-950 border border-slate-700 text-cyan-300 font-mono"
              >
                {mode === 'animation' ? (
                  <>
                    <option value="css">CSS</option>
                    <option value="js">JS</option>
                    <option value="json">Lottie/JSON</option>
                    <option value="svg">SVG</option>
                  </>
                ) : (
                  <>
                    <option value="html">HTML</option>
                    <option value="jsx">JSX</option>
                    <option value="tsx">TSX</option>
                    <option value="svg">SVG</option>
                    <option value="json">JSON</option>
                  </>
                )}
              </select>
            </div>

            {mode !== 'animation' && (
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1">
                  <FileCode className="w-3 h-3 text-cyan-400" /> HTML / JSX / SVG Markup
                </label>
                <textarea
                  value={html}
                  onChange={(e) => setHtml(e.target.value)}
                  rows={6}
                  spellCheck={false}
                  className="w-full rounded-xl bg-slate-950 border border-slate-800 focus:border-cyan-500 p-2.5 text-[11px] font-mono text-emerald-200 outline-none"
                />
              </div>
            )}

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase">
                {mode === 'animation' ? 'Animation CSS (@keyframes) / SVG Code' : 'CSS Styles'}
              </label>
              <textarea
                value={css}
                onChange={(e) => setCss(e.target.value)}
                rows={mode === 'animation' ? 8 : 5}
                spellCheck={false}
                className="w-full rounded-xl bg-slate-950 border border-slate-800 focus:border-violet-500 p-2.5 text-[11px] font-mono text-cyan-200 outline-none"
              />
            </div>

            {mode !== 'animation' && (
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">JavaScript (Sandboxed)</label>
                <textarea
                  value={js}
                  onChange={(e) => setJs(e.target.value)}
                  rows={4}
                  spellCheck={false}
                  className="w-full rounded-xl bg-slate-950 border border-slate-800 focus:border-amber-500 p-2.5 text-[11px] font-mono text-amber-200 outline-none"
                />
              </div>
            )}

            {mode === 'animation' && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-[10px]">
                <label className="space-y-0.5">
                  <span className="text-slate-400">Duration: {duration}s</span>
                  <input type="range" min={0.2} max={10} step={0.1} value={duration} onChange={(e) => setDuration(Number(e.target.value))} className="w-full accent-cyan-400" />
                </label>
                <label className="space-y-0.5">
                  <span className="text-slate-400">Delay: {delay}s</span>
                  <input type="range" min={0} max={5} step={0.1} value={delay} onChange={(e) => setDelay(Number(e.target.value))} className="w-full accent-violet-400" />
                </label>
                <label className="space-y-0.5">
                  <span className="text-slate-400">Speed: {speed}×</span>
                  <input type="range" min={0.25} max={4} step={0.25} value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className="w-full accent-pink-400" />
                </label>
                <label className="space-y-0.5">
                  <span className="text-slate-400">Easing</span>
                  <select value={easing} onChange={(e) => setEasing(e.target.value)} className="w-full bg-slate-900 border border-slate-700 rounded px-1.5 py-1">
                    <option value="ease">ease</option>
                    <option value="ease-in">ease-in</option>
                    <option value="ease-out">ease-out</option>
                    <option value="ease-in-out">ease-in-out</option>
                    <option value="linear">linear</option>
                    <option value="cubic-bezier(0.16, 1, 0.3, 1)">spring-out</option>
                  </select>
                </label>
                <label className="space-y-0.5">
                  <span className="text-slate-400">Direction</span>
                  <select value={direction} onChange={(e) => setDirection(e.target.value as typeof direction)} className="w-full bg-slate-900 border border-slate-700 rounded px-1.5 py-1">
                    <option value="normal">normal</option>
                    <option value="reverse">reverse</option>
                    <option value="alternate">alternate</option>
                    <option value="alternate-reverse">alternate-reverse</option>
                  </select>
                </label>
                <label className="flex items-center gap-1.5 pt-3 cursor-pointer">
                  <input type="checkbox" checked={loopInfinite} onChange={(e) => setLoopInfinite(e.target.checked)} className="accent-cyan-400" />
                  <span>Infinite Loop</span>
                </label>
              </div>
            )}

            {/* Validation Summary */}
            <div className={`p-2.5 rounded-xl border text-[11px] flex items-center justify-between gap-2 ${
              analysis.valid
                ? 'bg-emerald-950/30 border-emerald-500/30 text-emerald-200'
                : 'bg-amber-950/30 border-amber-500/30 text-amber-200'
            }`}>
              <div className="flex items-center gap-1.5">
                {analysis.valid ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <AlertTriangle className="w-4 h-4 text-amber-400" />}
                <span>
                  {analysis.valid
                    ? mode === 'animation'
                      ? `Valid keyframe "${detectedKeyframeName}"`
                      : `Valid · ${analysis.buttons} btn, ${analysis.inputs} input, ${analysis.headings} heading, ${analysis.images} img, ${analysis.forms} form`
                    : analysis.warnings.join(' ')}
                </span>
              </div>
              <button
                onClick={() => setPreviewKey((k) => k + 1)}
                className="flex items-center gap-1 px-2 py-1 rounded bg-white/10 hover:bg-white/20 text-[10px] font-semibold"
              >
                <Play className="w-3 h-3" /> Reload
              </button>
            </div>
          </div>

          {/* Right: Live Sandboxed Preview + Saved Reusable Items */}
          <div className="flex flex-col p-4 space-y-3 bg-slate-950/40 overflow-y-auto">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Live Sandboxed Preview
              </span>
              <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
                sandbox="allow-scripts"
              </span>
            </div>
            <div className="flex-1 min-h-[260px] rounded-xl overflow-hidden border border-slate-700/80 bg-[#070a12]">
              <iframe
                key={previewKey}
                title="Code Import Preview"
                sandbox="allow-scripts"
                srcDoc={srcDoc}
                className="w-full h-full border-0"
              />
            </div>

            {savedItems.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[10px] font-bold text-slate-400 uppercase">Saved Library ({savedItems.length})</div>
                <div className="flex gap-1.5 overflow-x-auto pb-1">
                  {savedItems.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => {
                        setName(item.name);
                        setFormat(item.format);
                        setHtml(item.code);
                        setCss(item.css || '');
                        setJs(item.js || '');
                        setPreviewKey((k) => k + 1);
                      }}
                      className="shrink-0 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] text-slate-200"
                    >
                      {item.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3 border-t border-slate-800 flex items-center justify-between gap-2 bg-slate-950/60">
          <button
            onClick={handleSaveReusable}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200"
          >
            <Save className="w-3.5 h-3.5 text-emerald-400" /> Save to Reusable Library
          </button>
          <div className="flex items-center gap-2">
            <button onClick={onClose} className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white">
              Cancel
            </button>
            <button
              onClick={() => void handlePrimaryAction()}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-cyan-500 to-violet-600 hover:brightness-110 text-white shadow-lg"
            >
              {mode === 'animation' ? (
                <>
                  <Sparkles className="w-3.5 h-3.5" /> Apply to Selected Element
                </>
              ) : mode === 'template' ? (
                <>
                  <Plus className="w-3.5 h-3.5" /> Convert to Editable Canvas
                </>
              ) : (
                <>
                  <Plus className="w-3.5 h-3.5" /> Add to Canvas
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
