import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowDownToLine,
  ArrowUp,
  ArrowUpToLine,
  Code2,
  Globe2,
  Layers,
  Loader2,
  Minus,
  Play,
  Plus,
  Search,
  Sparkles,
  Volume2,
  Zap,
} from 'lucide-react';
import { DesignElement } from '../types/design';
import {
  FONT_CATEGORY_OPTIONS,
  FONT_WEIGHT_OPTIONS,
  FontFilterCategory,
  TRANSLATION_LANGUAGES,
  computeOutlineStrokeRgba,
  getAllFontEntries,
  loadFontSafely,
  recordRecentFont,
  translateTextViaApi,
} from '../data/fontsCatalog500';
import {
  RESET_TEXT_EFFECT_PATCH,
  TEXT_EFFECTS_140,
  copyTextStyleToClipboard,
  readCopiedTextStyle,
} from '../data/textEffects140';
import {
  createLayerFromPreset,
  getAllAnimationPresets,
} from '../data/animationsCatalog1000';
import { findSoundById, getAllSounds } from '../data/soundLibrary1000';
import { soundSynthEngine } from '../utils/soundSynthEngine';

interface TextContextMenuSectionProps {
  frameId: string;
  element: DesignElement;
  onUpdateElement: (
    frameId: string,
    elementId: string,
    patch: Partial<DesignElement>,
    recordHistory?: boolean
  ) => void;
  onReorderElementZ: (
    frameId: string,
    elementId: string,
    direction: 'front' | 'back' | 'forward' | 'backward' | 'background'
  ) => void;
  onOpenFontImporter?: () => void;
  onNotify?: (msg: string) => void;
}

export const TextContextMenuSection: React.FC<TextContextMenuSectionProps> = ({
  frameId,
  element,
  onUpdateElement,
  onReorderElementZ,
  onOpenFontImporter,
  onNotify,
}) => {
  const [fontSearch, setFontSearch] = useState('');
  const [fontCat, setFontCat] = useState<'All' | FontFilterCategory>('All');
  const [targetLang, setTargetLang] = useState('en');
  const [keepSameFont, setKeepSameFont] = useState(true);
  const [translating, setTranslating] = useState(false);

  const s = element.style;
  const allFonts = useMemo(() => getAllFontEntries(), [fontCat, fontSearch]);
  const animPresets = useMemo(() => getAllAnimationPresets().slice(0, 40), []);
  const soundPresets = useMemo(() => getAllSounds().slice(0, 60), []);

  const filteredFonts = useMemo(() => {
    const q = fontSearch.trim().toLowerCase();
    return allFonts.filter((f) => {
      const catOk = fontCat === 'All' || f.category === fontCat;
      const qOk =
        !q ||
        f.family.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q) ||
        (f.previewTag || '').toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [allFonts, fontCat, fontSearch]);

  const updateStyle = (patch: Partial<DesignElement['style']>) => {
    onUpdateElement(frameId, element.id, { style: { ...s, ...patch } }, true);
  };

  const handleTranslate = async () => {
    const srcText = (element.props.text || '').trim();
    if (!srcText) {
      onNotify?.('This text element is empty.');
      return;
    }
    const langObj = TRANSLATION_LANGUAGES.find((l) => l.code === targetLang);
    const langName = langObj?.name || targetLang;
    setTranslating(true);
    try {
      const result = await translateTextViaApi(srcText, targetLang, langName);
      const nextFont = keepSameFont
        ? s.fontFamily
        : langObj?.recommendedFont || s.fontFamily;
      loadFontSafely(nextFont);
      onUpdateElement(
        frameId,
        element.id,
        {
          props: { ...element.props, text: result.translatedText },
          style: { ...s, fontFamily: nextFont },
        },
        true
      );
      onNotify?.(`Translated to ${langName}${keepSameFont ? ' (kept font)' : ''}`);
    } catch (err) {
      onNotify?.(err instanceof Error ? err.message : 'Translation failed.');
    } finally {
      setTranslating(false);
    }
  };

  return (
    <div className="p-2 rounded-xl bg-[#090F22] border border-cyan-500/25 space-y-2 mt-1">
      {/* Header + Import Custom Font button */}
      <div className="flex items-center justify-between gap-1">
        <span className="text-[9px] font-bold uppercase tracking-wider text-cyan-300">
          Text Pro · {allFonts.length}+ Fonts
        </span>
        {onOpenFontImporter && (
          <button
            type="button"
            onClick={onOpenFontImporter}
            className="px-1.5 py-0.5 rounded bg-violet-600/30 hover:bg-violet-600/50 border border-violet-400/40 text-[8px] font-bold text-violet-100 flex items-center gap-0.5"
          >
            <Code2 className="w-2.5 h-2.5" />
            <span>Import Font</span>
          </button>
        )}
      </div>

      {/* Searchable 520+ Font Picker */}
      <div className="space-y-1">
        <div className="relative">
          <Search className="w-2.5 h-2.5 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2" />
          <input
            value={fontSearch}
            onChange={(e) => setFontSearch(e.target.value)}
            placeholder={`Search ${allFonts.length}+ fonts...`}
            className="w-full pl-6 pr-2 py-1 rounded-md bg-[#060A15] border border-[#232F54] text-[10px] text-white placeholder:text-slate-500 outline-none focus:border-cyan-400"
          />
        </div>
        <div className="flex flex-wrap gap-0.5">
          {FONT_CATEGORY_OPTIONS.slice(0, 7).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFontCat(cat)}
              className={`px-1.5 py-0.5 rounded text-[8px] font-semibold border ${
                fontCat === cat
                  ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100'
                  : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
              }`}
            >
              {cat === '3D & Extruded'
                ? '3D'
                : cat === 'Neon & Glowing'
                  ? 'Glow'
                  : cat === 'Video & Image Text'
                    ? 'Vid'
                    : cat === 'Geometric Sans'
                      ? 'Sans'
                      : cat === 'Editorial Serif'
                        ? 'Serif'
                        : cat}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1">
          <select
            value={s.fontFamily}
            onChange={(e) => {
              const fam = e.target.value;
              loadFontSafely(fam);
              recordRecentFont(fam);
              updateStyle({ fontFamily: fam });
            }}
            style={{ fontFamily: `'${s.fontFamily}', sans-serif` }}
            className="flex-1 min-w-0 px-2 py-1 rounded-md bg-[#060A15] border border-[#232F54] text-[10px] text-white outline-none focus:border-cyan-400"
          >
            {!filteredFonts.some((f) => f.family === s.fontFamily) && (
              <option value={s.fontFamily}>{s.fontFamily}</option>
            )}
            {filteredFonts.slice(0, 320).map((f) => (
              <option key={`${f.category}_${f.family}`} value={f.family}>
                {f.family} {f.previewTag ? `(${f.previewTag})` : ''}
              </option>
            ))}
          </select>
          <select
            value={s.fontWeight ?? 700}
            title="Font Weight (100-900)"
            onChange={(e) => updateStyle({ fontWeight: Number(e.target.value) })}
            className="w-14 px-1 py-1 rounded-md bg-[#060A15] border border-[#232F54] text-[10px] text-white outline-none"
          >
            {FONT_WEIGHT_OPTIONS.map((w) => (
              <option key={w} value={w}>
                {w}
              </option>
            ))}
          </select>
        </div>

        {/* 140+ Text Effects Quick Picker + Copy/Paste/Reset */}
        <div className="flex items-center gap-1 pt-0.5">
          <select
            value=""
            onChange={(e) => {
              const fx = TEXT_EFFECTS_140.find((x) => x.id === e.target.value);
              if (!fx) return;
              updateStyle({
                ...fx.stylePatch,
                ...(fx.effectClass ? { textEffectClass: fx.effectClass } : {}),
                textEffectIds: Array.from(new Set([...(s.textEffectIds || []), fx.id])).slice(-8),
              });
              onNotify?.(`Applied "${fx.name}"`);
            }}
            className="flex-1 min-w-0 px-1.5 py-1 rounded-md bg-[#060A15] border border-violet-400/30 text-[9px] text-violet-100 outline-none"
          >
            <option value="">✨ 140+ Text Effects...</option>
            {TEXT_EFFECTS_140.map((fx) => (
              <option key={fx.id} value={fx.id}>
                [{fx.category}] {fx.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            title="Copy Text Style"
            onClick={() => {
              copyTextStyleToClipboard(s);
              onNotify?.('Copied text style');
            }}
            className="px-1.5 py-1 rounded bg-white/8 hover:bg-cyan-500/25 text-[8px] font-bold text-slate-200"
          >
            Copy
          </button>
          <button
            type="button"
            title="Paste Text Style"
            onClick={() => {
              const pasted = readCopiedTextStyle();
              if (!pasted) {
                onNotify?.('Copy a text style first');
                return;
              }
              updateStyle(pasted);
              onNotify?.('Pasted text style');
            }}
            className="px-1.5 py-1 rounded bg-white/8 hover:bg-violet-500/25 text-[8px] font-bold text-slate-200"
          >
            Paste
          </button>
          <button
            type="button"
            title="Reset Text Effects"
            onClick={() => {
              updateStyle(RESET_TEXT_EFFECT_PATCH);
              onNotify?.('Reset text effects');
            }}
            className="px-1.5 py-1 rounded bg-rose-500/15 hover:bg-rose-500/30 text-[8px] font-bold text-rose-200"
          >
            Reset
          </button>
        </div>
      </div>

      {/* Size (-/slider/+) & Opacity */}
      <div className="space-y-1">
        <div className="flex items-center gap-1">
          <span className="text-[9px] text-slate-400 w-9">Size</span>
          <button
            type="button"
            onClick={() => updateStyle({ fontSize: Math.max(8, (s.fontSize ?? 20) - 2) })}
            className="p-0.5 rounded bg-white/8 hover:bg-white/15 text-slate-200"
          >
            <Minus className="w-2.5 h-2.5" />
          </button>
          <input
            type="range"
            min={8}
            max={160}
            value={s.fontSize ?? 20}
            onChange={(e) => updateStyle({ fontSize: Number(e.target.value) })}
            className="flex-1 accent-cyan-400 h-1"
          />
          <button
            type="button"
            onClick={() => updateStyle({ fontSize: Math.min(200, (s.fontSize ?? 20) + 2) })}
            className="p-0.5 rounded bg-white/8 hover:bg-white/15 text-slate-200"
          >
            <Plus className="w-2.5 h-2.5" />
          </button>
          <span className="text-[9px] font-mono text-white w-7 text-right">{s.fontSize ?? 20}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-[9px] text-slate-400 w-9">Opacity</span>
          <input
            type="range"
            min={0.05}
            max={1}
            step={0.02}
            value={element.opacity ?? 1}
            onChange={(e) =>
              onUpdateElement(frameId, element.id, { opacity: Number(e.target.value) }, true)
            }
            className="flex-1 accent-violet-400 h-1"
          />
          <span className="text-[9px] font-mono text-slate-200 w-7 text-right">
            {Math.round((element.opacity ?? 1) * 100)}%
          </span>
        </div>
      </div>

      {/* Outline Color, Thin Line Width, Darkness & Opacity */}
      <div className="p-1.5 rounded-lg bg-[#060A15] border border-white/10 space-y-1">
        <div className="flex items-center justify-between">
          <span className="text-[8px] font-bold uppercase tracking-wider text-amber-300">
            Outline (Thin / Dark / Opacity)
          </span>
          <div className="flex items-center gap-1">
            <span
              className="w-3 h-3 rounded-full border border-white/30"
              style={{
                backgroundColor: computeOutlineStrokeRgba(
                  s.textStrokeColor || '#0F172A',
                  s.textStrokeDarkness ?? 0,
                  s.textStrokeOpacity ?? 1
                ),
              }}
            />
            <input
              type="color"
              value={s.textStrokeColor || '#0F172A'}
              onChange={(e) =>
                updateStyle({
                  textStrokeColor: e.target.value,
                  textStrokeWidth: (s.textStrokeWidth ?? 0) > 0 ? s.textStrokeWidth : 1,
                })
              }
              className="w-4 h-4 rounded bg-transparent cursor-pointer"
            />
          </div>
        </div>
        <div className="flex items-center gap-1">
          <span className="text-[8px] text-slate-400 w-10">Line</span>
          <input
            type="range"
            min={0}
            max={10}
            step={0.25}
            value={s.textStrokeWidth ?? 0}
            onChange={(e) => updateStyle({ textStrokeWidth: Number(e.target.value) })}
            className="flex-1 accent-amber-400 h-1"
          />
          <span className="text-[8px] font-mono text-slate-200 w-7 text-right">
            {s.textStrokeWidth ?? 0}px
          </span>
        </div>
        <div className="flex items-center gap-1">
          <span className="text-[8px] text-slate-400 w-10">Dark</span>
          <input
            type="range"
            min={0}
            max={100}
            value={s.textStrokeDarkness ?? 0}
            onChange={(e) => updateStyle({ textStrokeDarkness: Number(e.target.value) })}
            className="flex-1 accent-slate-300 h-1"
          />
          <span className="text-[8px] font-mono text-slate-200 w-7 text-right">
            {s.textStrokeDarkness ?? 0}%
          </span>
        </div>
        <div className="flex items-center gap-1">
          <span className="text-[8px] text-slate-400 w-10">Alpha</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={s.textStrokeOpacity ?? 1}
            onChange={(e) => updateStyle({ textStrokeOpacity: Number(e.target.value) })}
            className="flex-1 accent-amber-300 h-1"
          />
          <span className="text-[8px] font-mono text-slate-200 w-7 text-right">
            {Math.round((s.textStrokeOpacity ?? 1) * 100)}%
          </span>
        </div>
      </div>

      {/* Live Glow Pulse Toggle + Video Fill Opacity */}
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() =>
            updateStyle({
              textLiveGlow: !s.textLiveGlow,
              textGlowColor: s.textGlowColor || '#22D3EE',
              textGlowIntensity: s.textGlowIntensity || 18,
            })
          }
          className={`flex-1 py-1 rounded-md border text-[9px] font-bold flex items-center justify-center gap-1 ${
            s.textLiveGlow
              ? 'bg-cyan-500/30 border-cyan-400 text-white'
              : 'bg-white/5 border-white/10 text-slate-300 hover:bg-cyan-500/15'
          }`}
        >
          <Sparkles className="w-2.5 h-2.5" />
          <span>{s.textLiveGlow ? 'Live Glow ON' : 'Live Glow'}</span>
        </button>
        {element.props.textVideoSrc && (
          <label className="flex-1 flex items-center gap-1 px-1.5 py-1 rounded-md bg-white/5 border border-fuchsia-400/25 text-[8px] text-fuchsia-200">
            <span>Vid</span>
            <input
              type="range"
              min={0.1}
              max={1}
              step={0.05}
              value={s.textVideoOpacity ?? 1}
              onChange={(e) => updateStyle({ textVideoOpacity: Number(e.target.value) })}
              className="flex-1 accent-fuchsia-400 h-1"
            />
          </label>
        )}
      </div>

      {/* Translate Text to Any Language */}
      <div className="p-1.5 rounded-lg bg-[#060A15] border border-cyan-500/20 space-y-1">
        <div className="flex items-center justify-between">
          <span className="text-[8px] font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1">
            <Globe2 className="w-2.5 h-2.5" />
            Convert Language
          </span>
          <label className="flex items-center gap-1 text-[8px] text-slate-400 cursor-pointer">
            <input
              type="checkbox"
              checked={keepSameFont}
              onChange={(e) => setKeepSameFont(e.target.checked)}
              className="accent-cyan-400"
            />
            <span>Same font</span>
          </label>
        </div>
        <div className="flex items-center gap-1">
          <select
            value={targetLang}
            onChange={(e) => setTargetLang(e.target.value)}
            className="flex-1 min-w-0 px-1.5 py-1 rounded bg-[#0C1223] border border-[#232F54] text-[9px] text-white outline-none"
          >
            {TRANSLATION_LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.name} ({l.nativeName})
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={translating}
            onClick={() => void handleTranslate()}
            className="px-2 py-1 rounded bg-gradient-to-r from-cyan-500 to-violet-600 text-white text-[9px] font-bold flex items-center gap-1 disabled:opacity-50"
          >
            {translating ? <Loader2 className="w-2.5 h-2.5 animate-spin" /> : 'Convert'}
          </button>
        </div>
      </div>

      {/* Quick UI Animation & Sound Effect */}
      <div className="grid grid-cols-2 gap-1">
        <div className="flex items-center gap-1">
          <Zap className="w-2.5 h-2.5 text-violet-400 shrink-0" />
          <select
            value=""
            onChange={(e) => {
              const preset = animPresets.find((a) => a.id === e.target.value);
              if (!preset) return;
              onUpdateElement(
                frameId,
                element.id,
                {
                  animation: {
                    ...element.animation,
                    multiAnimations: [createLayerFromPreset(preset)],
                  },
                },
                true
              );
              onNotify?.(`Applied "${preset.name}" animation`);
            }}
            className="w-full px-1 py-1 rounded bg-[#060A15] border border-white/10 text-[9px] text-slate-200 outline-none"
          >
            <option value="">+ Animation</option>
            {animPresets.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-1">
          <Volume2 className="w-2.5 h-2.5 text-cyan-400 shrink-0" />
          <select
            value={s.soundEffectId || ''}
            onChange={(e) => {
              const id = e.target.value || undefined;
              updateStyle({ soundEffectId: id });
              if (id) {
                const snd = findSoundById(id);
                if (snd) soundSynthEngine.playPreset(snd);
              }
            }}
            className="w-full px-1 py-1 rounded bg-[#060A15] border border-white/10 text-[9px] text-slate-200 outline-none"
          >
            <option value="">SFX: None</option>
            {soundPresets.map((snd) => (
              <option key={snd.id} value={snd.id}>
                {snd.name}
              </option>
            ))}
          </select>
          {s.soundEffectId && (
            <button
              type="button"
              onClick={() => {
                const snd = s.soundEffectId ? findSoundById(s.soundEffectId) : undefined;
                if (snd) soundSynthEngine.playPreset(snd);
              }}
              className="p-0.5 rounded bg-cyan-500/20 text-cyan-300"
            >
              <Play className="w-2.5 h-2.5 fill-current" />
            </button>
          )}
        </div>
      </div>

      {/* Canva-Style Layer Order & Background Text */}
      <div className="space-y-1 pt-1 border-t border-white/10">
        <div className="grid grid-cols-4 gap-1">
          {[
            { dir: 'front' as const, label: 'Front', Icon: ArrowUpToLine },
            { dir: 'forward' as const, label: 'Up', Icon: ArrowUp },
            { dir: 'backward' as const, label: 'Down', Icon: ArrowDown },
            { dir: 'back' as const, label: 'Back', Icon: ArrowDownToLine },
          ].map(({ dir, label, Icon }) => (
            <button
              key={dir}
              type="button"
              onClick={() => onReorderElementZ(frameId, element.id, dir)}
              className="py-1 rounded bg-white/6 hover:bg-emerald-500/20 border border-white/10 text-[8px] font-semibold text-slate-200 flex items-center justify-center gap-0.5"
            >
              <Icon className="w-2.5 h-2.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            onReorderElementZ(frameId, element.id, 'background');
            onUpdateElement(
              frameId,
              element.id,
              {
                opacity: Math.min(element.opacity ?? 1, 0.28),
                style: { ...s, textIsBackground: true },
              },
              true
            );
            onNotify?.('Sent text behind elements as Background Layer');
          }}
          className="w-full py-1 px-2 rounded-md bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/40 text-emerald-100 text-[9px] font-bold flex items-center justify-center gap-1"
        >
          <Layers className="w-3 h-3" />
          <span>Set Behind Elements (Background Text)</span>
        </button>
      </div>
    </div>
  );
};
