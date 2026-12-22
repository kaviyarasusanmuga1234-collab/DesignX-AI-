import React, { useEffect, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpToLine,
  Code2,
  Copy,
  Eraser,
  FlipHorizontal2,
  FlipVertical2,
  Image as ImageIcon,
  Lock,
  Maximize2,
  Move,
  Pipette,
  Play,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Unlock,
  Video,
  Wand2,
  X,
} from 'lucide-react';
import { AnimationType, DesignElement, DesignFrame, ElementStyle } from '../types/design';
import { getAllFontEntries, loadFontSafely, recordRecentFont } from '../data/fontsCatalog500';
import { TEXT_EFFECTS_140 } from '../data/textEffects140';
import { executeElementCustomScript } from '../utils/inputValidation';
import { SocialComponentEditor } from './SocialComponentEditor';

export type CanvaSideEditorTab = 'edit' | 'position' | 'size' | 'script' | 'bg-remove';

interface CanvaSideEditorPanelProps {
  isOpen: boolean;
  activeTab: CanvaSideEditorTab;
  onTabChange: (tab: CanvaSideEditorTab) => void;
  onClose: () => void;
  frame: DesignFrame | null;
  element: DesignElement | null;
  onUpdateElement: (frameId: string, elementId: string, patch: Partial<DesignElement>, commit?: boolean) => void;
  onReorderElementZ?: (
    frameId: string,
    elementId: string,
    direction: 'front' | 'back' | 'forward' | 'backward' | 'background'
  ) => void;
  onCopyStyle?: (el: DesignElement) => void;
  onPasteStyle?: () => void;
  hasCopiedStyle?: boolean;
  onNotify: (msg: string) => void;
}

const SCRIPT_SNIPPETS = [
  { label: 'Toast Alert', code: `toast('Clicked ${'{name}'}!');` },
  { label: 'Open Link', code: `window.open('https://example.com', '_blank', 'noopener,noreferrer');` },
  { label: 'Toggle Glow', code: `toast('Glow action triggered!');` },
  { label: 'Counter +1', code: `const n = (window.__dxCount || 0) + 1;\nwindow.__dxCount = n;\ntoast('Count: ' + n);` },
  { label: 'Confirm Msg', code: `toast('Action completed successfully!');` },
];

function hexToRgbTuple(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [255, 255, 255];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [r, g, b]
      .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'))
      .join('')
  );
}

function colorDist(r1: number, g1: number, b1: number, r2: number, g2: number, b2: number): number {
  return Math.sqrt((r1 - r2) ** 2 + (g1 - g2) ** 2 + (b1 - b2) ** 2);
}

export const CanvaSideEditorPanel: React.FC<CanvaSideEditorPanelProps> = ({
  isOpen,
  activeTab,
  onTabChange,
  onClose,
  frame,
  element,
  onUpdateElement,
  onReorderElementZ,
  onCopyStyle,
  onPasteStyle,
  hasCopiedStyle,
  onNotify,
}) => {
  const [fontSearch, setFontSearch] = useState('');
  const [lockAspect, setLockAspect] = useState(true);
  const [scriptDraft, setScriptDraft] = useState('');
  const [scriptStatus, setScriptStatus] = useState('');

  // Background removal & Color tracing state
  const [tracedColor, setTracedColor] = useState('#FFFFFF');
  const [tolerance, setTolerance] = useState(42);
  const [traceScope, setTraceScope] = useState<'global' | 'edges'>('global');
  const [origImgCache, setOrigImgCache] = useState<Record<string, string>>({});
  const [bgBusy, setBgBusy] = useState(false);
  const [pickingColor, setPickingColor] = useState(false);

  const imgBgInputRef = useRef<HTMLInputElement>(null);
  const vidBgInputRef = useRef<HTMLInputElement>(null);
  const imgTextInputRef = useRef<HTMLInputElement>(null);
  const vidTextInputRef = useRef<HTMLInputElement>(null);
  const traceCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (element) {
      setScriptDraft(element.props.customScript || '');
      setScriptStatus('');
    }
  }, [element?.id]);

  // Draw current element image onto trace preview canvas when bg-remove tab opens
  useEffect(() => {
    if (!isOpen || activeTab !== 'bg-remove' || !element?.props.imageSrc || !traceCanvasRef.current) return;
    const canvas = traceCanvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const maxW = 280;
      const scale = Math.min(1, maxW / (img.naturalWidth || 280));
      canvas.width = Math.max(1, Math.round((img.naturalWidth || 280) * scale));
      canvas.height = Math.max(1, Math.round((img.naturalHeight || 200) * scale));
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    };
    img.src = element.props.imageSrc;
  }, [isOpen, activeTab, element?.props.imageSrc, element?.id]);

  if (!isOpen || !frame || !element) return null;

  const s = element.style;
  const p = element.props;
  const isText = element.type === 'text' || element.type === 'button';
  const isImage = element.type === 'image' && Boolean(p.imageSrc);

  const updateStyle = (patch: Partial<ElementStyle>) => {
    onUpdateElement(frame.id, element.id, { style: { ...s, ...patch } }, true);
  };
  const updateProps = (patch: Partial<DesignElement['props']>) => {
    onUpdateElement(frame.id, element.id, { props: { ...p, ...patch } }, true);
  };
  const updateAnim = (patch: Partial<DesignElement['animation']>) => {
    onUpdateElement(frame.id, element.id, { animation: { ...element.animation, ...patch } }, true);
  };

  const allFonts = getAllFontEntries();
  const qFont = fontSearch.trim().toLowerCase();
  const filteredFonts = allFonts
    .filter((f) => !qFont || f.family.toLowerCase().includes(qFont) || f.category.toLowerCase().includes(qFont))
    .slice(0, 120);

  const handleMediaFile = (file: File, target: 'text-img' | 'text-vid' | 'bg-img' | 'bg-vid') => {
    const reader = new FileReader();
    reader.onload = () => {
      const url = String(reader.result || '');
      if (target === 'text-img') {
        onUpdateElement(frame.id, element.id, {
          style: { ...s, textFillMode: 'image' },
          props: { ...p, textImageSrc: url },
        }, true);
        onNotify('Applied image inside text letters');
      } else if (target === 'text-vid') {
        onUpdateElement(frame.id, element.id, {
          style: { ...s, textFillMode: 'video' },
          props: { ...p, textVideoSrc: url },
        }, true);
        onNotify('Applied video inside text letters');
      } else if (target === 'bg-img') {
        updateProps({ backgroundImage: url, backgroundOverlayOpacity: p.backgroundOverlayOpacity ?? 0.25 });
        onNotify('Applied background image');
      } else {
        updateProps({ backgroundVideo: url, backgroundOverlayOpacity: p.backgroundOverlayOpacity ?? 0.25 });
        onNotify('Applied background video');
      }
    };
    reader.readAsDataURL(file);
  };

  const runImageBgCutout = (mode: 'ai-auto' | 'trace-color') => {
    if (!p.imageSrc) return;
    if (!origImgCache[element.id]) {
      setOrigImgCache((prev) => ({ ...prev, [element.id]: p.imageSrc! }));
    }
    setBgBusy(true);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = img.naturalWidth || 640;
        const h = img.naturalHeight || 480;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas unavailable');
        ctx.drawImage(img, 0, 0, w, h);
        const imgData = ctx.getImageData(0, 0, w, h);
        const data = imgData.data;

        const targetSamples: [number, number, number][] =
          mode === 'trace-color'
            ? [hexToRgbTuple(tracedColor)]
            : [
                [data[0], data[1], data[2]],
                [data[(w - 1) * 4], data[(w - 1) * 4 + 1], data[(w - 1) * 4 + 2]],
                [data[(h - 1) * w * 4], data[(h - 1) * w * 4 + 1], data[(h - 1) * w * 4 + 2]],
                [data[((h - 1) * w + (w - 1)) * 4], data[((h - 1) * w + (w - 1)) * 4 + 1], data[((h - 1) * w + (w - 1)) * 4 + 2]],
              ];

        const tol = Math.max(8, tolerance * 1.45);
        const soft = tol * 0.35;

        const matchesBg = (idx: number) => {
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];
          let minD = 999;
          for (const [tr, tg, tb] of targetSamples) {
            const d = colorDist(r, g, b, tr, tg, tb);
            if (d < minD) minD = d;
          }
          return minD;
        };

        if (mode === 'trace-color' && traceScope === 'global') {
          for (let i = 0; i < data.length; i += 4) {
            const d = matchesBg(i);
            if (d <= tol) {
              data[i + 3] = 0;
            } else if (d <= tol + soft) {
              data[i + 3] = Math.round(((d - tol) / soft) * data[i + 3]);
            }
          }
        } else {
          // Edge flood-fill BFS so interior matching subjects stay protected
          const visited = new Uint8Array(w * h);
          const queue: number[] = [];
          const enqueue = (x: number, y: number) => {
            if (x < 0 || y < 0 || x >= w || y >= h) return;
            const pos = y * w + x;
            if (visited[pos]) return;
            visited[pos] = 1;
            queue.push(pos);
          };
          for (let x = 0; x < w; x++) {
            enqueue(x, 0);
            enqueue(x, h - 1);
          }
          for (let y = 0; y < h; y++) {
            enqueue(0, y);
            enqueue(w - 1, y);
          }
          while (queue.length > 0) {
            const pos = queue.pop()!;
            const idx = pos * 4;
            const d = matchesBg(idx);
            if (d <= tol) {
              data[idx + 3] = 0;
              const x = pos % w;
              const y = (pos - x) / w;
              enqueue(x + 1, y);
              enqueue(x - 1, y);
              enqueue(x, y + 1);
              enqueue(x, y - 1);
            } else if (d <= tol + soft) {
              data[idx + 3] = Math.round(((d - tol) / soft) * data[idx + 3]);
            }
          }
        }

        ctx.putImageData(imgData, 0, 0);
        const outUrl = canvas.toDataURL('image/png');
        updateProps({ imageSrc: outUrl });
        onNotify(
          mode === 'ai-auto'
            ? 'AI removed outer background!'
            : `Removed traced color ${tracedColor} across image!`
        );
      } catch {
        onNotify('CORS blocked pixel editing on this remote image. Upload the image locally to cut out its background.');
      } finally {
        setBgBusy(false);
      }
    };
    img.onerror = () => {
      setBgBusy(false);
      onNotify('Could not load image for background removal.');
    };
    img.src = p.imageSrc;
  };

  const handleTraceCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = traceCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * canvas.width);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * canvas.height);
    const px = ctx.getImageData(Math.max(0, x), Math.max(0, y), 1, 1).data;
    const hex = rgbToHex(px[0], px[1], px[2]);
    setTracedColor(hex);
    setPickingColor(false);
    onNotify(`Traced color ${hex} — click Remove Traced Color to erase it`);
  };

  const handleNativeEyeDropper = async () => {
    const EyeDropperCtor = (window as unknown as { EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> } }).EyeDropper;
    if (!EyeDropperCtor) {
      setPickingColor(true);
      onNotify('Click directly on the preview image below to pick any color');
      return;
    }
    try {
      const result = await new EyeDropperCtor().open();
      if (result?.sRGBHex) {
        setTracedColor(result.sRGBHex);
        onNotify(`Picked color ${result.sRGBHex}`);
      }
    } catch {
      // user cancelled
    }
  };

  const setResize = (nextW: number, nextH: number) => {
    const w = Math.max(24, Math.round(nextW));
    const h = Math.max(20, Math.round(nextH));
    onUpdateElement(frame.id, element.id, { width: w, height: h }, true);
  };

  return (
    <aside className="fixed lg:relative inset-y-14 lg:inset-y-0 right-0 w-[332px] max-w-[95vw] h-[calc(100vh-3.5rem)] lg:h-full bg-[#0A0F1E] border-l border-cyan-500/35 flex flex-col shrink-0 z-40 shadow-[0_0_45px_rgba(0,0,0,0.65)]">
      {/* Hidden Media Inputs */}
      <input ref={imgBgInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleMediaFile(f, 'bg-img'); e.target.value = ''; }} />
      <input ref={vidBgInputRef} type="file" accept="video/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleMediaFile(f, 'bg-vid'); e.target.value = ''; }} />
      <input ref={imgTextInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleMediaFile(f, 'text-img'); e.target.value = ''; }} />
      <input ref={vidTextInputRef} type="file" accept="video/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleMediaFile(f, 'text-vid'); e.target.value = ''; }} />

      {/* Header */}
      <div className="px-3.5 py-2.5 border-b border-white/10 bg-[#101830] flex items-center justify-between gap-2 shrink-0">
        <div className="min-w-0">
          <div className="text-xs font-bold text-white truncate flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span>{element.name}</span>
          </div>
          <div className="text-[10px] text-slate-400 uppercase">{element.type} · Contextual Studio Bar</div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {onCopyStyle && (
            <button
              type="button"
              onClick={() => onCopyStyle(element)}
              title="Copy Style (Ctrl+Alt+C)"
              className="p-1.5 rounded-lg bg-white/5 hover:bg-violet-600/30 text-slate-300 hover:text-white"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 5 Focused Editing Tabs */}
      <div className="grid grid-cols-5 gap-1 p-1.5 border-b border-white/10 bg-[#0C1326] shrink-0">
        {([
          { id: 'edit', label: 'Edit', icon: SlidersHorizontal },
          { id: 'position', label: 'Position', icon: Move },
          { id: 'size', label: 'Size', icon: Maximize2 },
          { id: 'script', label: 'Code', icon: Code2 },
          { id: 'bg-remove', label: 'BG Cut', icon: Eraser },
        ] as const).map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onTabChange(t.id)}
              className={`py-1.5 px-1 rounded-lg text-[9.5px] font-bold flex flex-col items-center gap-0.5 transition-colors cursor-pointer ${
                activeTab === t.id
                  ? 'bg-gradient-to-b from-violet-600 to-cyan-600 text-white'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Body */}
      <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-4 text-xs">
        {/* TAB 1: FULL EDIT (TEXT & OBJECT) */}
        {activeTab === 'edit' && (
          <div className="space-y-4">
            {hasCopiedStyle && onPasteStyle && (
              <button
                type="button"
                onClick={onPasteStyle}
                className="w-full py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-[11px] font-semibold text-cyan-100"
              >
                Paste Copied Style (Ctrl+Alt+V)
              </button>
            )}

            {element.type === 'code-element' && (
              <SocialComponentEditor frameId={frame.id} element={element} onUpdateElement={onUpdateElement} />
            )}

            {/* Text Content & 876+ Fonts */}
            {(isText || p.text !== undefined) && (
              <div className="space-y-2.5 p-3 rounded-xl bg-[#101830] border border-white/10">
                <div className="font-bold text-white flex items-center justify-between">
                  <span>Text & Typography</span>
                  <span className="text-[10px] text-cyan-300">{allFonts.length}+ Fonts</span>
                </div>
                <textarea
                  rows={2}
                  value={p.text || ''}
                  onChange={(e) => updateProps({ text: e.target.value })}
                  className="w-full p-2 rounded-lg bg-[#080D1B] border border-[#24325B] text-xs text-white outline-none focus:border-cyan-400 resize-none"
                />
                <input
                  value={fontSearch}
                  onChange={(e) => setFontSearch(e.target.value)}
                  placeholder="Search 876+ fonts (Tamil, 3D, Neon, Serif)..."
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#080D1B] border border-[#24325B] text-[11px] text-white outline-none focus:border-violet-400"
                />
                <select
                  value={s.fontFamily}
                  onChange={(e) => {
                    const fam = e.target.value;
                    loadFontSafely(fam);
                    recordRecentFont(fam);
                    updateStyle({ fontFamily: fam });
                  }}
                  style={{ fontFamily: `'${s.fontFamily}', sans-serif` }}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#080D1B] border border-[#24325B] text-xs text-white outline-none"
                >
                  {filteredFonts.map((f) => (
                    <option key={`${f.category}_${f.family}`} value={f.family}>
                      {f.family} ({f.category})
                    </option>
                  ))}
                </select>

                {/* Font Size -/+ Stepper + Color */}
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => updateStyle({ fontSize: Math.max(8, (s.fontSize || 16) - 2) })}
                    className="w-8 h-8 rounded-lg bg-white/10 hover:bg-violet-600/40 font-bold text-white"
                  >
                    −
                  </button>
                  <input
                    type="number"
                    min={8}
                    max={180}
                    value={s.fontSize}
                    onChange={(e) => updateStyle({ fontSize: Number(e.target.value) })}
                    className="w-16 h-8 rounded-lg bg-[#080D1B] border border-[#24325B] text-center font-mono text-white outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => updateStyle({ fontSize: Math.min(180, (s.fontSize || 16) + 2) })}
                    className="w-8 h-8 rounded-lg bg-white/10 hover:bg-violet-600/40 font-bold text-white"
                  >
                    +
                  </button>
                  <input
                    type="color"
                    title="Text Color"
                    value={s.color.startsWith('#') ? s.color : '#FFFFFF'}
                    onChange={(e) => updateStyle({ color: e.target.value, textFillMode: 'solid' })}
                    className="flex-1 h-8 rounded-lg bg-transparent cursor-pointer"
                  />
                </div>

                {/* Align */}
                <div className="grid grid-cols-3 gap-1">
                  {([
                    ['left', AlignLeft],
                    ['center', AlignCenter],
                    ['right', AlignRight],
                  ] as const).map(([al, Icon]) => (
                    <button
                      key={al}
                      type="button"
                      onClick={() => updateStyle({ textAlign: al })}
                      className={`py-1.5 rounded-lg flex items-center justify-center ${
                        s.textAlign === al ? 'bg-violet-600 text-white' : 'bg-[#080D1B] text-slate-400 hover:text-white'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </button>
                  ))}
                </div>

                {/* Text Glow */}
                <div className="space-y-1.5 pt-1 border-t border-white/10">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-cyan-200">Text Glow</span>
                    <input
                      type="color"
                      value={(s.textGlowColor || '#22D3EE').startsWith('#') ? s.textGlowColor || '#22D3EE' : '#22D3EE'}
                      onChange={(e) => updateStyle({ textGlowColor: e.target.value, textGlowIntensity: Math.max(12, s.textGlowIntensity || 16) })}
                      className="w-7 h-5 rounded bg-transparent cursor-pointer"
                    />
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={48}
                    value={s.textGlowIntensity || 0}
                    onChange={(e) => updateStyle({ textGlowIntensity: Number(e.target.value), textGlowColor: s.textGlowColor || '#22D3EE' })}
                    className="w-full h-1.5 accent-cyan-400"
                  />
                </div>

                {/* Image / Video INSIDE Text Letters */}
                <div className="space-y-1.5 pt-1 border-t border-white/10">
                  <div className="text-[10.5px] font-semibold text-violet-200">
                    Media Inside Text Letters
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => imgTextInputRef.current?.click()}
                      className="py-1.5 rounded-lg bg-[#162140] hover:bg-violet-600/30 border border-white/10 text-[10px] font-semibold text-slate-100 flex items-center justify-center gap-1"
                    >
                      <ImageIcon className="w-3 h-3 text-cyan-300" />
                      <span>Image in Text</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => vidTextInputRef.current?.click()}
                      className="py-1.5 rounded-lg bg-[#162140] hover:bg-pink-600/30 border border-white/10 text-[10px] font-semibold text-slate-100 flex items-center justify-center gap-1"
                    >
                      <Video className="w-3 h-3 text-pink-300" />
                      <span>Video in Text</span>
                    </button>
                  </div>
                  {(p.textImageSrc || p.textVideoSrc) && (
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateElement(frame.id, element.id, {
                          style: { ...s, textFillMode: 'solid' },
                          props: { ...p, textImageSrc: undefined, textVideoSrc: undefined },
                        }, true)
                      }
                      className="w-full py-1 rounded bg-rose-500/15 text-[10px] text-rose-200"
                    >
                      Clear Text Media Fill
                    </button>
                  )}
                </div>

                {/* Quick Text Effects */}
                <div className="space-y-1.5 pt-1 border-t border-white/10">
                  <div className="text-[10.5px] font-semibold text-amber-200">Text Effects</div>
                  <div className="grid grid-cols-2 gap-1 max-h-32 overflow-y-auto">
                    {TEXT_EFFECTS_140.slice(0, 20).map((fx) => (
                      <button
                        key={fx.id}
                        type="button"
                        onClick={() => updateStyle({ ...fx.stylePatch, textEffectClass: fx.id })}
                        className="px-2 py-1 rounded-md bg-[#080D1B] hover:bg-violet-600/30 border border-white/10 text-[10px] text-left text-slate-200 truncate"
                      >
                        {fx.name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Background Fill, Video/Image BG, Borders & Glow */}
            <div className="space-y-2.5 p-3 rounded-xl bg-[#101830] border border-white/10">
              <div className="font-bold text-white">Colors, Background & Glow</div>
              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1">
                  <span className="text-[10px] text-slate-400">Fill Color</span>
                  <input
                    type="color"
                    value={s.backgroundColor.startsWith('#') ? s.backgroundColor : '#6D4AFF'}
                    onChange={(e) => updateStyle({ fillType: 'solid', backgroundColor: e.target.value })}
                    className="w-full h-7 rounded bg-transparent cursor-pointer"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[10px] text-slate-400">Border Color</span>
                  <input
                    type="color"
                    value={s.borderColor.startsWith('#') ? s.borderColor : '#6D4AFF'}
                    onChange={(e) => updateStyle({ borderColor: e.target.value, borderWidth: Math.max(1, s.borderWidth || 2) })}
                    className="w-full h-7 rounded bg-transparent cursor-pointer"
                  />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => imgBgInputRef.current?.click()}
                  className="py-1.5 rounded-lg bg-[#162140] hover:bg-cyan-500/25 border border-white/10 text-[10px] font-semibold flex items-center justify-center gap-1"
                >
                  <ImageIcon className="w-3 h-3 text-cyan-300" />
                  <span>BG Image</span>
                </button>
                <button
                  type="button"
                  onClick={() => vidBgInputRef.current?.click()}
                  className="py-1.5 rounded-lg bg-[#162140] hover:bg-pink-500/25 border border-white/10 text-[10px] font-semibold flex items-center justify-center gap-1"
                >
                  <Video className="w-3 h-3 text-pink-300" />
                  <span>BG Video</span>
                </button>
              </div>
              <label className="block space-y-1">
                <span className="text-[10px] text-slate-400">Opacity ({Math.round((element.opacity ?? 1) * 100)}%)</span>
                <input
                  type="range"
                  min={0.05}
                  max={1}
                  step={0.05}
                  value={element.opacity ?? 1}
                  onChange={(e) => onUpdateElement(frame.id, element.id, { opacity: Number(e.target.value) }, true)}
                  className="w-full h-1.5 accent-violet-500"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[10px] text-slate-400">Outer Glow ({s.glowIntensity || 0}px)</span>
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min={0}
                    max={48}
                    value={s.glowIntensity || 0}
                    onChange={(e) => updateStyle({ glowIntensity: Number(e.target.value), glowColor: s.glowColor || '#22D3EE' })}
                    className="flex-1 h-1.5 accent-cyan-400"
                  />
                  <input
                    type="color"
                    value={(s.glowColor || '#22D3EE').startsWith('#') ? s.glowColor || '#22D3EE' : '#22D3EE'}
                    onChange={(e) => updateStyle({ glowColor: e.target.value, glowIntensity: Math.max(12, s.glowIntensity || 16) })}
                    className="w-7 h-5 rounded bg-transparent cursor-pointer"
                  />
                </div>
              </label>
            </div>

            {/* Entrance Animation */}
            <div className="space-y-2 p-3 rounded-xl bg-[#101830] border border-white/10">
              <div className="font-bold text-white">Animation</div>
              <select
                value={element.animation.entrance}
                onChange={(e) => updateAnim({ entrance: e.target.value as AnimationType })}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[#080D1B] border border-[#24325B] text-xs text-white outline-none"
              >
                <option value="none">None</option>
                <option value="fadeIn">Fade In</option>
                <option value="slideUp">Slide Up</option>
                <option value="slideLeft">Slide Left</option>
                <option value="scale">Scale Pop</option>
                <option value="bounce">Bounce</option>
                <option value="rotate">Rotate 360°</option>
                <option value="float">Float Loop</option>
                <option value="dotMorph">Dot → Morph</option>
                <option value="orbitalSpin">Orbital Spin</option>
                <option value="neonPulse">Neon Pulse</option>
              </select>
            </div>
          </div>
        )}

        {/* TAB 2: DEDICATED POSITION & DIRECTION SIDEBAR */}
        {activeTab === 'position' && (
          <div className="space-y-3.5">
            <div className="p-3 rounded-xl bg-[#101830] border border-white/10 space-y-2.5">
              <div className="font-bold text-white">Align in Frame</div>
              <div className="grid grid-cols-3 gap-1.5">
                <button type="button" onClick={() => onUpdateElement(frame.id, element.id, { x: 24 }, true)} className="py-1.5 rounded-lg bg-[#080D1B] hover:bg-violet-600/35 border border-white/10 text-[10.5px]">Left</button>
                <button type="button" onClick={() => onUpdateElement(frame.id, element.id, { x: Math.round((frame.width - element.width) / 2) }, true)} className="py-1.5 rounded-lg bg-[#080D1B] hover:bg-violet-600/35 border border-white/10 text-[10.5px]">Center X</button>
                <button type="button" onClick={() => onUpdateElement(frame.id, element.id, { x: Math.round(frame.width - element.width - 24) }, true)} className="py-1.5 rounded-lg bg-[#080D1B] hover:bg-violet-600/35 border border-white/10 text-[10.5px]">Right</button>
                <button type="button" onClick={() => onUpdateElement(frame.id, element.id, { y: 24 }, true)} className="py-1.5 rounded-lg bg-[#080D1B] hover:bg-violet-600/35 border border-white/10 text-[10.5px]">Top</button>
                <button type="button" onClick={() => onUpdateElement(frame.id, element.id, { y: Math.round((frame.height - element.height) / 2) }, true)} className="py-1.5 rounded-lg bg-[#080D1B] hover:bg-violet-600/35 border border-white/10 text-[10.5px]">Center Y</button>
                <button type="button" onClick={() => onUpdateElement(frame.id, element.id, { y: Math.round(frame.height - element.height - 24) }, true)} className="py-1.5 rounded-lg bg-[#080D1B] hover:bg-violet-600/35 border border-white/10 text-[10.5px]">Bottom</button>
              </div>
            </div>

            {/* Step Nudge & Opposite Direction */}
            <div className="p-3 rounded-xl bg-[#101830] border border-white/10 space-y-2.5">
              <div className="font-bold text-white">Nudge & Opposite Direction</div>
              <div className="grid grid-cols-3 gap-1.5">
                <div />
                <button type="button" onClick={() => onUpdateElement(frame.id, element.id, { y: Math.round(element.y - 16) }, true)} className="py-1.5 rounded-lg bg-[#162140] hover:bg-cyan-500/30 flex items-center justify-center"><ArrowUp className="w-4 h-4" /></button>
                <div />
                <button type="button" onClick={() => onUpdateElement(frame.id, element.id, { x: Math.round(element.x - 16) }, true)} className="py-1.5 rounded-lg bg-[#162140] hover:bg-cyan-500/30 flex items-center justify-center"><ArrowLeft className="w-4 h-4" /></button>
                <button type="button" onClick={() => onUpdateElement(frame.id, element.id, { x: Math.round(frame.width - element.x - element.width), y: Math.round(frame.height - element.y - element.height) }, true)} title="Opposite Direction" className="py-1.5 rounded-lg bg-violet-600/35 hover:bg-violet-600/60 text-[9.5px] font-bold">Opp</button>
                <button type="button" onClick={() => onUpdateElement(frame.id, element.id, { x: Math.round(element.x + 16) }, true)} className="py-1.5 rounded-lg bg-[#162140] hover:bg-cyan-500/30 flex items-center justify-center"><ArrowRight className="w-4 h-4" /></button>
                <div />
                <button type="button" onClick={() => onUpdateElement(frame.id, element.id, { y: Math.round(element.y + 16) }, true)} className="py-1.5 rounded-lg bg-[#162140] hover:bg-cyan-500/30 flex items-center justify-center"><ArrowDown className="w-4 h-4" /></button>
                <div />
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button type="button" onClick={() => onUpdateElement(frame.id, element.id, { x: Math.round(frame.width - element.x - element.width) }, true)} className="py-1.5 rounded-lg bg-[#080D1B] hover:bg-cyan-500/20 border border-white/10 text-[10px]">Mirror Opposite X</button>
                <button type="button" onClick={() => onUpdateElement(frame.id, element.id, { y: Math.round(frame.height - element.y - element.height) }, true)} className="py-1.5 rounded-lg bg-[#080D1B] hover:bg-cyan-500/20 border border-white/10 text-[10px]">Mirror Opposite Y</button>
              </div>
            </div>

            {/* 360° Direction & Flip & Rotating */}
            <div className="p-3 rounded-xl bg-[#101830] border border-white/10 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-white">360° Rotation & Flip</span>
                <span className="font-mono text-cyan-300">{Math.round(element.rotation || 0)}°</span>
              </div>
              <input
                type="range"
                min={0}
                max={360}
                value={element.rotation || 0}
                onChange={(e) => onUpdateElement(frame.id, element.id, { rotation: Number(e.target.value) }, true)}
                className="w-full h-1.5 accent-cyan-400"
              />
              <div className="grid grid-cols-6 gap-1">
                {[0, 45, 90, 180, 270, 360].map((deg) => (
                  <button
                    key={deg}
                    type="button"
                    onClick={() => onUpdateElement(frame.id, element.id, { rotation: deg === 360 ? 0 : deg }, true)}
                    className="py-1 rounded bg-[#080D1B] hover:bg-violet-600/35 border border-white/10 text-[9.5px] font-mono"
                  >
                    {deg}°
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button type="button" onClick={() => updateStyle({ flipX: !s.flipX })} className={`py-1.5 rounded-lg border text-[10.5px] font-semibold flex items-center justify-center gap-1 ${s.flipX ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100' : 'bg-[#080D1B] border-white/10 text-slate-300'}`}>
                  <FlipHorizontal2 className="w-3.5 h-3.5" /> Flip H
                </button>
                <button type="button" onClick={() => updateStyle({ flipY: !s.flipY })} className={`py-1.5 rounded-lg border text-[10.5px] font-semibold flex items-center justify-center gap-1 ${s.flipY ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100' : 'bg-[#080D1B] border-white/10 text-slate-300'}`}>
                  <FlipVertical2 className="w-3.5 h-3.5" /> Flip V
                </button>
                <button type="button" onClick={() => onUpdateElement(frame.id, element.id, { rotation: ((element.rotation || 0) - 15 + 360) % 360 }, true)} className="py-1.5 rounded-lg bg-[#080D1B] border border-white/10 text-[10px] flex items-center justify-center gap-1">
                  <RotateCcw className="w-3 h-3" /> −15° CCW
                </button>
                <button type="button" onClick={() => onUpdateElement(frame.id, element.id, { rotation: ((element.rotation || 0) + 15) % 360 }, true)} className="py-1.5 rounded-lg bg-[#080D1B] border border-white/10 text-[10px] flex items-center justify-center gap-1">
                  <RotateCw className="w-3 h-3" /> +15° CW
                </button>
              </div>
              <button
                type="button"
                onClick={() => updateAnim({ entrance: element.animation.entrance === 'rotate' ? 'none' : 'rotate', iterationCount: 'infinite', duration: 4 })}
                className="w-full py-1.5 rounded-lg bg-violet-600/25 hover:bg-violet-600/45 border border-violet-400/40 text-[10.5px] font-semibold text-violet-100"
              >
                {element.animation.entrance === 'rotate' ? 'Stop 360° Spin' : 'Continuous 360° Spin'}
              </button>
            </div>

            {/* Inside / Outside Frame */}
            <div className="p-3 rounded-xl bg-[#101830] border border-white/10 space-y-2">
              <div className="font-bold text-white">Inside / Outside Position</div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateElement(frame.id, element.id, {
                      x: Math.max(12, Math.min(frame.width - element.width - 12, element.x)),
                      y: Math.max(12, Math.min(frame.height - element.height - 12, element.y)),
                    }, true)
                  }
                  className="py-1.5 rounded-lg bg-[#080D1B] hover:bg-emerald-500/25 border border-white/10 text-[10.5px] font-semibold text-emerald-200"
                >
                  Snap Inside Frame
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateElement(frame.id, element.id, { x: Math.round(frame.width + 24) }, true)}
                  className="py-1.5 rounded-lg bg-[#080D1B] hover:bg-amber-500/25 border border-white/10 text-[10.5px] font-semibold text-amber-200"
                >
                  Move Outside Frame
                </button>
              </div>
            </div>

            {/* Layer Order: Background / Front */}
            {onReorderElementZ && (
              <div className="p-3 rounded-xl bg-[#101830] border border-white/10 space-y-2">
                <div className="font-bold text-white">Layer Order (Back / Front)</div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button type="button" onClick={() => onReorderElementZ(frame.id, element.id, 'front')} className="py-1.5 rounded-lg bg-[#080D1B] hover:bg-cyan-500/25 border border-white/10 text-[10px] font-semibold flex items-center justify-center gap-1">
                    <ArrowUpToLine className="w-3.5 h-3.5 text-cyan-300" /> Bring Front
                  </button>
                  <button type="button" onClick={() => onReorderElementZ(frame.id, element.id, 'forward')} className="py-1.5 rounded-lg bg-[#080D1B] hover:bg-cyan-500/20 border border-white/10 text-[10px] font-semibold">
                    Forward +1
                  </button>
                  <button type="button" onClick={() => onReorderElementZ(frame.id, element.id, 'backward')} className="py-1.5 rounded-lg bg-[#080D1B] hover:bg-violet-500/20 border border-white/10 text-[10px] font-semibold">
                    Backward −1
                  </button>
                  <button type="button" onClick={() => onReorderElementZ(frame.id, element.id, 'background')} className="py-1.5 rounded-lg bg-[#080D1B] hover:bg-violet-600/35 border border-white/10 text-[10px] font-semibold flex items-center justify-center gap-1">
                    <ArrowDownToLine className="w-3.5 h-3.5 text-violet-300" /> To Background
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: DEDICATED SIZE & SHARP/CURVED CORNERS SIDEBAR */}
        {activeTab === 'size' && (
          <div className="space-y-3.5">
            <div className="p-3 rounded-xl bg-[#101830] border border-white/10 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-white">Width & Height</span>
                <button
                  type="button"
                  onClick={() => setLockAspect((v) => !v)}
                  className={`px-2 py-0.5 rounded text-[10px] font-semibold flex items-center gap-1 border ${lockAspect ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200' : 'bg-white/5 border-white/10 text-slate-400'}`}
                >
                  {lockAspect ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                  {lockAspect ? 'Ratio Locked' : 'Free'}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1">
                  <span className="text-[10px] text-slate-400">Width (px)</span>
                  <input
                    type="number"
                    min={24}
                    value={Math.round(element.width)}
                    onChange={(e) => {
                      const nw = Number(e.target.value);
                      const ratio = element.height / Math.max(1, element.width);
                      setResize(nw, lockAspect ? nw * ratio : element.height);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#080D1B] border border-[#24325B] font-mono text-white outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[10px] text-slate-400">Height (px)</span>
                  <input
                    type="number"
                    min={20}
                    value={Math.round(element.height)}
                    onChange={(e) => {
                      const nh = Number(e.target.value);
                      const ratio = element.width / Math.max(1, element.height);
                      setResize(lockAspect ? nh * ratio : element.width, nh);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#080D1B] border border-[#24325B] font-mono text-white outline-none"
                  />
                </label>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                <button type="button" onClick={() => setResize(element.width * 0.85, element.height * 0.85)} className="py-1.5 rounded-lg bg-[#080D1B] hover:bg-violet-600/30 border border-white/10 text-[10px] font-bold">−15%</button>
                <button type="button" onClick={() => setResize(element.width * 1.15, element.height * 1.15)} className="py-1.5 rounded-lg bg-[#080D1B] hover:bg-violet-600/30 border border-white/10 text-[10px] font-bold">+15%</button>
                <button type="button" onClick={() => setResize(frame.width - 48, element.height)} className="py-1.5 rounded-lg bg-[#080D1B] hover:bg-cyan-500/25 border border-white/10 text-[10px]">Fit W</button>
                <button type="button" onClick={() => setResize(Math.max(element.width, element.height), Math.max(element.width, element.height))} className="py-1.5 rounded-lg bg-[#080D1B] hover:bg-cyan-500/25 border border-white/10 text-[10px]">1:1</button>
              </div>
            </div>

            {/* Individual Edge / Corner Sharp vs Curved */}
            <div className="p-3 rounded-xl bg-[#101830] border border-white/10 space-y-2.5">
              <div className="font-bold text-white">Edges & Corners (Sharp ↔ Curved)</div>
              <div className="grid grid-cols-4 gap-1">
                {([
                  ['Sharp', 0],
                  ['Soft', 12],
                  ['Curved', 28],
                  ['Pill', 999],
                ] as const).map(([lbl, r]) => (
                  <button
                    key={lbl}
                    type="button"
                    onClick={() =>
                      updateStyle({
                        useIndividualRadius: false,
                        borderRadius: r,
                        corners: { tl: r, tr: r, br: r, bl: r },
                      })
                    }
                    className="py-1.5 rounded-lg bg-[#080D1B] hover:bg-cyan-500/25 border border-white/10 text-[10px] font-semibold"
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                {([
                  ['tl', 'Top-Left'],
                  ['tr', 'Top-Right'],
                  ['bl', 'Bottom-Left'],
                  ['br', 'Bottom-Right'],
                ] as const).map(([key, label]) => (
                  <label key={key} className="space-y-1">
                    <span className="text-[10px] text-slate-400">
                      {label}: {s.useIndividualRadius ? s.corners[key] : s.borderRadius}px
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={120}
                      value={Math.min(120, s.useIndividualRadius ? s.corners[key] : s.borderRadius)}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        const base = s.useIndividualRadius
                          ? s.corners
                          : { tl: s.borderRadius, tr: s.borderRadius, br: s.borderRadius, bl: s.borderRadius };
                        updateStyle({
                          useIndividualRadius: true,
                          corners: { ...base, [key]: val },
                        });
                      }}
                      className="w-full h-1.5 accent-violet-500"
                    />
                  </label>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: WRITE CODE (CUSTOM OBJECT CLICK SCRIPT) */}
        {activeTab === 'script' && (
          <div className="space-y-3">
            <div className="p-3 rounded-xl bg-[#101830] border border-cyan-500/30 space-y-2.5">
              <div className="font-bold text-cyan-200 flex items-center gap-1.5">
                <Code2 className="w-4 h-4" />
                Write Code (Runs on Click)
              </div>
              <p className="text-[10.5px] text-slate-400 leading-relaxed">
                Write JavaScript executed whenever users click <b>{element.name}</b>. Use <code>toast('...')</code> or <code>alert('...')</code>.
              </p>
              <div className="flex flex-wrap gap-1">
                {SCRIPT_SNIPPETS.map((sn) => (
                  <button
                    key={sn.label}
                    type="button"
                    onClick={() => setScriptDraft(sn.code.replace('{name}', element.name))}
                    className="px-2 py-1 rounded bg-[#080D1B] hover:bg-violet-600/30 border border-white/10 text-[9.5px] text-cyan-200"
                  >
                    + {sn.label}
                  </button>
                ))}
              </div>
              <textarea
                rows={8}
                value={scriptDraft}
                onChange={(e) => setScriptDraft(e.target.value)}
                placeholder="toast('Hello from ' + ctx.element.name);"
                className="w-full p-2.5 rounded-xl bg-[#070A12] border border-[#24325B] font-mono text-[11px] text-emerald-300 outline-none focus:border-cyan-400 resize-y"
              />
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    updateProps({ customScript: scriptDraft });
                    setScriptStatus('Saved! Runs when clicked.');
                    onNotify(`Saved click script on "${element.name}"`);
                  }}
                  className="py-2 rounded-lg bg-gradient-to-r from-violet-600 to-cyan-500 text-white font-bold text-[11px]"
                >
                  OK / Save
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!scriptDraft.trim()) return;
                    const res = executeElementCustomScript(scriptDraft, {
                      element,
                      frame,
                      inputs: {},
                      toast: (msg) => onNotify(msg),
                      navigate: (target) => onNotify(`Navigate -> ${target}`),
                      goBack: () => onNotify('Go back'),
                    });
                    setScriptStatus(res.ok ? 'Script ran OK!' : res.error || 'Error');
                  }}
                  className="py-2 rounded-lg bg-emerald-600/30 hover:bg-emerald-600/50 border border-emerald-400/40 text-emerald-100 font-bold text-[11px] flex items-center justify-center gap-1"
                >
                  <Play className="w-3 h-3" /> Run
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setScriptDraft('');
                    updateProps({ customScript: '' });
                    setScriptStatus('Cleared script');
                  }}
                  className="py-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 border border-rose-500/30 text-rose-200 font-bold text-[11px] flex items-center justify-center gap-1"
                >
                  <Trash2 className="w-3 h-3" /> Clear
                </button>
              </div>
              {scriptStatus && (
                <div className="text-[10.5px] text-cyan-200 font-semibold">{scriptStatus}</div>
              )}
            </div>
          </div>
        )}

        {/* TAB 5: AI BACKGROUND REMOVAL & COLOR TRACING TOOL */}
        {activeTab === 'bg-remove' && (
          <div className="space-y-3">
            {isImage ? (
              <div className="p-3 rounded-xl bg-[#101830] border border-emerald-500/35 space-y-3">
                <div className="font-bold text-emerald-200 flex items-center gap-1.5">
                  <Wand2 className="w-4 h-4" />
                  AI Background Remover & Color Tracer
                </div>

                {/* Live Interactive Color-Pick Preview */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span>{pickingColor ? 'Click any pixel on image to trace color!' : 'Preview (click to trace a color)'}</span>
                    <button
                      type="button"
                      onClick={handleNativeEyeDropper}
                      className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-200 flex items-center gap-1"
                    >
                      <Pipette className="w-3 h-3" /> Trace
                    </button>
                  </div>
                  <div
                    className="rounded-xl overflow-hidden border border-white/15 flex items-center justify-center p-1"
                    style={{
                      backgroundImage:
                        'linear-gradient(45deg, #1e293b 25%, transparent 25%), linear-gradient(-45deg, #1e293b 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #1e293b 75%), linear-gradient(-45deg, transparent 75%, #1e293b 75%)',
                      backgroundSize: '12px 12px',
                      backgroundPosition: '0 0, 0 6px, 6px -6px, -6px 0px',
                    }}
                  >
                    <canvas
                      ref={traceCanvasRef}
                      onClick={handleTraceCanvasClick}
                      className="max-w-full max-h-48 cursor-crosshair rounded-lg"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={tracedColor}
                    onChange={(e) => setTracedColor(e.target.value)}
                    className="w-10 h-8 rounded bg-transparent cursor-pointer"
                  />
                  <div className="flex-1">
                    <div className="text-[10px] text-slate-400">Traced Color: <span className="font-mono text-white">{tracedColor}</span></div>
                    <div className="flex gap-1 mt-1">
                      <button
                        type="button"
                        onClick={() => setTraceScope('global')}
                        className={`px-2 py-0.5 rounded text-[9.5px] font-semibold ${traceScope === 'global' ? 'bg-violet-600 text-white' : 'bg-white/5 text-slate-400'}`}
                      >
                        Entire Image
                      </button>
                      <button
                        type="button"
                        onClick={() => setTraceScope('edges')}
                        className={`px-2 py-0.5 rounded text-[9.5px] font-semibold ${traceScope === 'edges' ? 'bg-cyan-600 text-white' : 'bg-white/5 text-slate-400'}`}
                      >
                        Outer Edges
                      </button>
                    </div>
                  </div>
                </div>

                <label className="block space-y-1">
                  <span className="text-[10px] text-slate-400">Sensitivity / Tolerance ({tolerance})</span>
                  <input
                    type="range"
                    min={8}
                    max={110}
                    value={tolerance}
                    onChange={(e) => setTolerance(Number(e.target.value))}
                    className="w-full h-1.5 accent-emerald-400"
                  />
                </label>

                <button
                  type="button"
                  disabled={bgBusy}
                  onClick={() => runImageBgCutout('ai-auto')}
                  className="w-full py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-cyan-500 text-white font-bold text-[11px] disabled:opacity-50"
                >
                  {bgBusy ? 'Processing...' : 'AI Auto Remove Background'}
                </button>
                <button
                  type="button"
                  disabled={bgBusy}
                  onClick={() => runImageBgCutout('trace-color')}
                  className="w-full py-2 rounded-xl bg-violet-600/35 hover:bg-violet-600/55 border border-violet-400/50 text-white font-bold text-[11px] disabled:opacity-50"
                >
                  Remove Traced Color ({tracedColor})
                </button>
                {origImgCache[element.id] && (
                  <button
                    type="button"
                    onClick={() => {
                      updateProps({ imageSrc: origImgCache[element.id] });
                      onNotify('Restored original image');
                    }}
                    className="w-full py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-[10.5px] text-slate-200"
                  >
                    Restore Original Image
                  </button>
                )}
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-[#101830] border border-emerald-500/35 space-y-3">
                <div className="font-bold text-emerald-200 flex items-center gap-1.5">
                  <Eraser className="w-4 h-4" />
                  Object Background Cutout (Shape Only)
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Removes the outer/inner fill color and glass backdrop so only <b>{element.name}</b>’s exact shape and outline remain visible.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    updateStyle({
                      fillType: 'none',
                      backgroundColor: 'transparent',
                      glassmorphism: false,
                      backdropBlur: 0,
                      borderWidth: Math.max(2, s.borderWidth || 2),
                      borderColor: s.borderColor && s.borderColor !== 'transparent' ? s.borderColor : '#22D3EE',
                    });
                    onNotify(`Removed background — keeping "${element.name}" shape only!`);
                  }}
                  className="w-full py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-cyan-500 text-white font-bold text-[11px]"
                >
                  Remove BG (Keep Shape Only)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    updateStyle({
                      fillType: 'solid',
                      backgroundColor: '#1E293B',
                    });
                    onNotify(`Restored fill color on "${element.name}"`);
                  }}
                  className="w-full py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-[10.5px] text-slate-200"
                >
                  Restore Background Fill
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
};
