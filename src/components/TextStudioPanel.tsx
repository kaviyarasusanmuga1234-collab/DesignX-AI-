import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  Star,
  Copy,
  ClipboardPaste,
  RotateCcw,
  Trash2,
  Type,
  Upload,
  Video,
  Volume2,
  Zap,
} from 'lucide-react';
import { DesignElement, DesignFrame, ElementStyle } from '../types/design';
import {
  CustomImportedFont,
  FONT_CATEGORY_OPTIONS,
  FONT_WEIGHT_OPTIONS,
  FontFilterCategory,
  TEXT_STYLE_PRESETS_3D_GLOW_TAMIL,
  TRANSLATION_LANGUAGES,
  TextStylePreset,
  computeOutlineStrokeRgba,
  getAllFontEntries,
  importCustomFontFile,
  importCustomFontFromCode,
  injectCustomFontsToDocument,
  loadCustomFonts,
  loadFavoriteFonts,
  loadFontSafely,
  loadRecentFonts,
  recordRecentFont,
  removeCustomFont,
  toggleFavoriteFont,
  translateTextViaApi,
} from '../data/fontsCatalog500';
import {
  CustomSavedTextEffect,
  RESET_TEXT_EFFECT_PATCH,
  TEXT_EFFECTS_140,
  TEXT_EFFECT_CATEGORIES,
  TextEffectCategory,
  buildTextEffectCssString,
  copyTextStyleToClipboard,
  deleteCustomTextEffect,
  loadCustomTextEffects,
  readCopiedTextStyle,
  saveCustomTextEffect,
} from '../data/textEffects140';
import {
  createLayerFromPreset,
  getAllAnimationPresets,
} from '../data/animationsCatalog1000';
import { getAllSounds, findSoundById } from '../data/soundLibrary1000';
import { soundSynthEngine } from '../utils/soundSynthEngine';
import { SAMPLE_VIDEO_CLIPS } from '../data/presets';

interface TextStudioPanelProps {
  selectedFrame: DesignFrame | null;
  selectedElement: DesignElement | null;
  onAddTextPreset: (payload: {
    text: string;
    name: string;
    width: number;
    height: number;
    stylePatch: Partial<ElementStyle>;
    propsPatch?: Record<string, unknown>;
  }) => void;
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
  onNotify: (msg: string) => void;
}

type TextSubTab = 'fonts' | 'presets' | 'fx' | 'translate' | 'import';

const PAGE_SIZE = 48;

export const TextStudioPanel: React.FC<TextStudioPanelProps> = ({
  selectedFrame,
  selectedElement,
  onAddTextPreset,
  onUpdateElement,
  onReorderElementZ,
  onNotify,
}) => {
  const [subTab, setSubTab] = useState<TextSubTab>('fonts');
  const [fontSearch, setFontSearch] = useState('');
  const [fontCat, setFontCat] = useState<'All' | 'Favorites' | FontFilterCategory>('All');
  const [fontPage, setFontPage] = useState(0);
  const [presetGroup, setPresetGroup] = useState<'all' | '3d' | 'glow' | 'tamil'>('all');
  const [favoriteFonts, setFavoriteFonts] = useState<string[]>(() => loadFavoriteFonts());
  const [recentFonts, setRecentFonts] = useState<string[]>(() => loadRecentFonts());
  const [fxSearch, setFxSearch] = useState('');
  const [fxCat, setFxCat] = useState<'All' | TextEffectCategory>('All');
  const [customFxList, setCustomFxList] = useState<CustomSavedTextEffect[]>(() => loadCustomTextEffects());
  const [newFxName, setNewFxName] = useState('');

  // Translation state
  const [translateInput, setTranslateInput] = useState('');
  const [targetLang, setTargetLang] = useState('en');
  const [keepSameFont, setKeepSameFont] = useState(true);
  const [translating, setTranslating] = useState(false);

  // Import custom font state
  const [fontCodeInput, setFontCodeInput] = useState('');
  const [fontNameInput, setFontNameInput] = useState('');
  const [customFonts, setCustomFonts] = useState<CustomImportedFont[]>(() => loadCustomFonts());
  const fontFileInputRef = useRef<HTMLInputElement | null>(null);
  const textVidUploadRef = useRef<HTMLInputElement | null>(null);

  // Animations & Sounds catalogs
  const animPresets = useMemo(() => getAllAnimationPresets().slice(0, 60), []);
  const soundPresets = useMemo(() => getAllSounds().slice(0, 80), []);

  useEffect(() => {
    injectCustomFontsToDocument();
  }, []);

  const isTextSelected = Boolean(
    selectedElement &&
      selectedFrame &&
      (selectedElement.type === 'text' ||
        selectedElement.type === 'button' ||
        selectedElement.props.text !== undefined)
  );

  useEffect(() => {
    if (isTextSelected && selectedElement?.props.text && !translateInput) {
      setTranslateInput(selectedElement.props.text);
    }
  }, [selectedElement?.id]);

  const allFonts = useMemo(() => getAllFontEntries(), [customFonts]);

  const filteredFonts = useMemo(() => {
    const q = fontSearch.trim().toLowerCase();
    return allFonts.filter((f) => {
      const catOk =
        fontCat === 'All'
          ? true
          : fontCat === 'Favorites'
            ? favoriteFonts.includes(f.family)
            : f.category === fontCat;
      const qOk =
        !q ||
        f.family.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q) ||
        (f.previewTag || '').toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [allFonts, fontCat, fontSearch, favoriteFonts]);

  const filteredFx140 = useMemo(() => {
    const q = fxSearch.trim().toLowerCase();
    return TEXT_EFFECTS_140.filter((fx) => {
      const catOk = fxCat === 'All' || fx.category === fxCat;
      const qOk = !q || fx.name.toLowerCase().includes(q) || fx.category.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [fxCat, fxSearch]);

  const totalPages = Math.max(1, Math.ceil(filteredFonts.length / PAGE_SIZE));
  const safePage = Math.min(fontPage, totalPages - 1);
  const visibleFonts = useMemo(
    () => filteredFonts.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE),
    [filteredFonts, safePage]
  );

  useEffect(() => {
    visibleFonts.slice(0, 16).forEach((f) => loadFontSafely(f.family));
  }, [visibleFonts]);

  const applyStylePatch = (patch: Partial<ElementStyle>, propsPatch?: Record<string, unknown>) => {
    if (isTextSelected && selectedFrame && selectedElement) {
      onUpdateElement(
        selectedFrame.id,
        selectedElement.id,
        {
          style: { ...selectedElement.style, ...patch },
          ...(propsPatch ? { props: { ...selectedElement.props, ...propsPatch } } : {}),
        },
        true
      );
      return true;
    }
    return false;
  };

  const handlePickFont = (family: string) => {
    loadFontSafely(family);
    setRecentFonts(recordRecentFont(family));
    const applied = applyStylePatch({ fontFamily: family });
    if (applied) {
      onNotify(`Font changed to ${family}`);
    } else {
      onAddTextPreset({
        text: fontCat === 'Tamil' ? 'வணக்கம் தமிழ்' : 'Your Text Here',
        name: `${family} Text`,
        width: 320,
        height: 68,
        stylePatch: {
          fontFamily: family,
          fontSize: 32,
          fontWeight: 700,
          color: '#FFFFFF',
          textAlign: 'center',
        },
      });
    }
  };

  const handleInsertPreset = (preset: TextStylePreset) => {
    loadFontSafely(preset.fontFamily);
    if (isTextSelected && selectedFrame && selectedElement) {
      applyStylePatch(preset.stylePatch);
      onNotify(`Applied "${preset.name}" style`);
      return;
    }
    onAddTextPreset({
      text: preset.sampleText,
      name: preset.name,
      width: preset.width,
      height: preset.height,
      stylePatch: preset.stylePatch,
    });
  };

  const handleTranslate = async () => {
    const sourceText =
      (isTextSelected && selectedElement?.props.text?.trim()) || translateInput.trim();
    if (!sourceText) {
      onNotify('Enter or select text to translate first.');
      return;
    }
    const langObj = TRANSLATION_LANGUAGES.find((l) => l.code === targetLang);
    const langName = langObj?.name || targetLang;
    setTranslating(true);
    try {
      const result = await translateTextViaApi(sourceText, targetLang, langName);
      setTranslateInput(result.translatedText);
      if (isTextSelected && selectedFrame && selectedElement) {
        const nextFont = keepSameFont
          ? selectedElement.style.fontFamily
          : langObj?.recommendedFont || selectedElement.style.fontFamily;
        loadFontSafely(nextFont);
        onUpdateElement(
          selectedFrame.id,
          selectedElement.id,
          {
            props: { ...selectedElement.props, text: result.translatedText },
            style: { ...selectedElement.style, fontFamily: nextFont },
          },
          true
        );
        onNotify(`Translated to ${langName}${keepSameFont ? ' (kept font family)' : ''}`);
      } else {
        const nextFont = langObj?.recommendedFont || 'Noto Sans Tamil';
        loadFontSafely(nextFont);
        onAddTextPreset({
          text: result.translatedText,
          name: `${langName} Text`,
          width: 340,
          height: 70,
          stylePatch: {
            fontFamily: nextFont,
            fontSize: 30,
            fontWeight: 700,
            color: '#FFFFFF',
            textAlign: 'center',
          },
        });
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Translation failed.');
    } finally {
      setTranslating(false);
    }
  };

  const handleImportFontCode = () => {
    const res = importCustomFontFromCode(fontCodeInput, fontNameInput);
    if (!res.ok) {
      onNotify(res.error);
      return;
    }
    setCustomFonts(loadCustomFonts());
    setFontCodeInput('');
    setFontNameInput('');
    const firstFamily = res.fonts[0]?.family;
    if (firstFamily) {
      loadFontSafely(firstFamily);
      if (isTextSelected) {
        applyStylePatch({ fontFamily: firstFamily });
      }
    }
    setFontCat('Custom');
    setSubTab('fonts');
    onNotify(`Imported ${res.fonts.map((f) => f.family).join(', ')}!`);
  };

  const handleFontFileUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const res = importCustomFontFile(file.name, dataUrl, fontNameInput);
      if (!res.ok) {
        onNotify(res.error);
        return;
      }
      setCustomFonts(loadCustomFonts());
      setFontNameInput('');
      if (isTextSelected) applyStylePatch({ fontFamily: res.font.family });
      onNotify(`Uploaded custom font "${res.font.family}"`);
    };
    reader.readAsDataURL(file);
  };

  const s = selectedElement?.style;
  const visiblePresets = useMemo(
    () =>
      TEXT_STYLE_PRESETS_3D_GLOW_TAMIL.filter(
        (p) => presetGroup === 'all' || p.group === presetGroup
      ),
    [presetGroup]
  );

  return (
    <div className="flex-1 min-h-0 overflow-y-auto h-full">
      <input
        ref={fontFileInputRef}
        type="file"
        accept=".woff2,.woff,.ttf,.otf"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFontFileUpload(f);
          e.target.value = '';
        }}
      />
      <input
        ref={textVidUploadRef}
        type="file"
        accept="video/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          const url = URL.createObjectURL(f);
          applyStylePatch({ textFillMode: 'video', textVideoOpacity: 1 }, { textVideoSrc: url });
          onNotify(`Added video fill "${f.name}" on text`);
          e.target.value = '';
        }}
      />

      {/* Header */}
      <div className="p-3 border-b border-[#182037] space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Type className="w-4 h-4 text-cyan-300" />
            <h3 className="text-xs font-bold text-white tracking-wide">Text Studio</h3>
          </div>
          <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/30 text-[9px] font-bold text-cyan-200 tabular-nums">
            {allFonts.length}+ Fonts
          </span>
        </div>

        {/* Quick Add Text Buttons (Draggable!) */}
        <div className="grid grid-cols-3 gap-1">
          {[
            {
              label: 'Heading',
              text: 'Add Heading',
              size: 36,
              weight: 800,
              w: 320,
              h: 64,
              font: 'Plus Jakarta Sans',
            },
            {
              label: 'தமிழ்',
              text: 'வணக்கம் தமிழ்',
              size: 32,
              weight: 700,
              w: 320,
              h: 64,
              font: 'Noto Sans Tamil',
            },
            {
              label: 'Body',
              text: 'Edit body text',
              size: 16,
              weight: 500,
              w: 280,
              h: 48,
              font: 'Inter',
            },
          ].map((btn) => (
            <button
              key={btn.label}
              type="button"
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData(
                  'application/designx-text-preset',
                  JSON.stringify({
                    text: btn.text,
                    name: btn.label,
                    width: btn.w,
                    height: btn.h,
                    stylePatch: {
                      fontFamily: btn.font,
                      fontSize: btn.size,
                      fontWeight: btn.weight,
                      color: '#FFFFFF',
                    },
                  })
                );
              }}
              onClick={() => {
                loadFontSafely(btn.font);
                onAddTextPreset({
                  text: btn.text,
                  name: btn.label,
                  width: btn.w,
                  height: btn.h,
                  stylePatch: {
                    fontFamily: btn.font,
                    fontSize: btn.size,
                    fontWeight: btn.weight,
                    color: '#FFFFFF',
                  },
                });
              }}
              className="py-1.5 px-1.5 rounded-lg bg-[#121931] hover:bg-violet-600/30 border border-white/10 hover:border-violet-400/50 text-[10px] font-semibold text-slate-100 cursor-grab active:cursor-grabbing"
            >
              + {btn.label}
            </button>
          ))}
        </div>

        {/* Sub-Tabs */}
        <div className="grid grid-cols-5 gap-1 pt-0.5">
          {(
            [
              ['fonts', 'Fonts'],
              ['presets', '3D/தமிழ்'],
              ['fx', 'FX'],
              ['translate', 'Lang'],
              ['import', 'Code'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`py-1.5 rounded-lg text-[9px] font-bold border transition-colors ${
                subTab === id
                  ? 'bg-violet-600 border-violet-400 text-white shadow-[0_0_12px_rgba(109,74,255,0.45)]'
                  : 'bg-[#0E1428] border-white/10 text-slate-400 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Sub-Tab Content */}
      <div className="p-3 space-y-3">
        {/* ================= FONTS (500+) ================= */}
        {subTab === 'fonts' && (
          <div className="space-y-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                value={fontSearch}
                onChange={(e) => {
                  setFontSearch(e.target.value);
                  setFontPage(0);
                }}
                placeholder={`Search ${allFonts.length}+ fonts (Tamil, 3D, Neon)...`}
                className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-[#0D1326] border border-[#222C4D] text-[11px] text-white placeholder:text-slate-500 outline-none focus:border-cyan-400"
              />
            </div>

            {/* Font Weight (100-900) */}
            {isTextSelected && (
              <div className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-[#0D1326] border border-[#222C4D]">
                <span className="text-[9px] font-semibold uppercase tracking-wider text-slate-400">
                  Weight
                </span>
                <select
                  value={s?.fontWeight ?? 700}
                  onChange={(e) => applyStylePatch({ fontWeight: Number(e.target.value) })}
                  className="bg-[#080C18] border border-white/10 rounded px-1.5 py-0.5 text-[10px] text-white outline-none"
                >
                  {FONT_WEIGHT_OPTIONS.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Recently Used Fonts */}
            {recentFonts.length > 0 && (
              <div className="space-y-1">
                <span className="text-[8px] font-bold uppercase tracking-wider text-slate-500">
                  Recent Fonts
                </span>
                <div className="flex flex-wrap gap-1">
                  {recentFonts.slice(0, 6).map((fam) => (
                    <button
                      key={`rec_${fam}`}
                      type="button"
                      onClick={() => handlePickFont(fam)}
                      className="px-1.5 py-0.5 rounded bg-violet-500/15 hover:bg-violet-500/30 border border-violet-400/25 text-[9px] text-violet-100 truncate max-w-[115px]"
                    >
                      {fam}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-1">
              {(['All', 'Favorites', ...FONT_CATEGORY_OPTIONS.filter((c) => c !== 'All')] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setFontCat(cat);
                    setFontPage(0);
                  }}
                  className={`px-2 py-0.5 rounded-md text-[9px] font-semibold border ${
                    fontCat === cat
                      ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100'
                      : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                  }`}
                >
                  {cat === 'Favorites'
                    ? `★ ${favoriteFonts.length}`
                    : cat === '3D & Extruded'
                      ? '3D'
                      : cat === 'Neon & Glowing'
                        ? 'Glow'
                        : cat === 'Video & Image Text'
                          ? 'Video'
                          : cat === 'Geometric Sans'
                            ? 'Sans'
                            : cat === 'Editorial Serif'
                              ? 'Serif'
                              : cat}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between text-[9px] text-slate-400">
              <span>{filteredFonts.length} fonts · Click or drag to canvas</span>
              {totalPages > 1 && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={safePage === 0}
                    onClick={() => setFontPage((p) => Math.max(0, p - 1))}
                    className="px-1.5 py-0.5 rounded bg-white/8 disabled:opacity-40 text-white"
                  >
                    Prev
                  </button>
                  <span className="tabular-nums">
                    {safePage + 1}/{totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={safePage >= totalPages - 1}
                    onClick={() => setFontPage((p) => Math.min(totalPages - 1, p + 1))}
                    className="px-1.5 py-0.5 rounded bg-white/8 disabled:opacity-40 text-white"
                  >
                    Next
                  </button>
                </div>
              )}
            </div>

            <div className="space-y-1">
              {visibleFonts.map((f) => {
                const isActive = isTextSelected && s?.fontFamily === f.family;
                const isFav = favoriteFonts.includes(f.family);
                return (
                  <div
                    key={`${f.category}_${f.family}`}
                    draggable
                    onMouseEnter={() => loadFontSafely(f.family)}
                    onDragStart={(e) => {
                      loadFontSafely(f.family);
                      e.dataTransfer.setData(
                        'application/designx-text-preset',
                        JSON.stringify({
                          text: f.category === 'Tamil' ? 'வணக்கம் தமிழ்' : f.family,
                          name: `${f.family} Text`,
                          width: 320,
                          height: 68,
                          stylePatch: {
                            fontFamily: f.family,
                            fontSize: 30,
                            fontWeight: 700,
                            color: '#FFFFFF',
                            textAlign: 'center',
                          },
                        })
                      );
                    }}
                    className={`w-full px-2.5 py-1.5 rounded-lg border flex items-center justify-between gap-1.5 transition-colors cursor-grab active:cursor-grabbing ${
                      isActive
                        ? 'bg-violet-600/30 border-violet-400 text-white'
                        : 'bg-[#0C1223] hover:bg-[#131C36] border-white/8 text-slate-100'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handlePickFont(f.family)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div
                        className="text-[13px] truncate"
                        style={{ fontFamily: `'${f.family}', sans-serif` }}
                      >
                        {f.category === 'Tamil' ? `தமிழ் — ${f.family}` : f.family}
                      </div>
                      <div className="text-[9px] text-slate-500 truncate">{f.category}</div>
                    </button>
                    <div className="flex items-center gap-1 shrink-0">
                      {f.previewTag && (
                        <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 text-[8px] font-bold">
                          {f.previewTag}
                        </span>
                      )}
                      <button
                        type="button"
                        title={isFav ? 'Remove favorite' : 'Add to favorites'}
                        onClick={(e) => {
                          e.stopPropagation();
                          setFavoriteFonts(toggleFavoriteFont(f.family));
                        }}
                        className={`p-1 rounded hover:bg-white/10 ${
                          isFav ? 'text-amber-300' : 'text-slate-500 hover:text-amber-200'
                        }`}
                      >
                        <Star className={`w-3 h-3 ${isFav ? 'fill-amber-300' : ''}`} />
                      </button>
                    </div>
                  </div>
                );
              })}
              {visibleFonts.length === 0 && (
                <div className="py-6 text-center text-[11px] text-slate-500">
                  No fonts matched. Try importing a custom font in the Code tab.
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= 3D / GLOW / TAMIL PRESETS ================= */}
        {subTab === 'presets' && (
          <div className="space-y-2.5">
            <div className="grid grid-cols-4 gap-1">
              {(
                [
                  ['all', 'All'],
                  ['3d', '3D Text'],
                  ['glow', 'Glow'],
                  ['tamil', 'தமிழ்'],
                ] as const
              ).map(([g, label]) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setPresetGroup(g)}
                  className={`py-1 rounded-md text-[9px] font-bold border ${
                    presetGroup === g
                      ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100'
                      : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="space-y-2">
              {visiblePresets.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  draggable
                  onMouseEnter={() => loadFontSafely(preset.fontFamily)}
                  onDragStart={(e) => {
                    loadFontSafely(preset.fontFamily);
                    e.dataTransfer.setData(
                      'application/designx-text-preset',
                      JSON.stringify({
                        text: preset.sampleText,
                        name: preset.name,
                        width: preset.width,
                        height: preset.height,
                        stylePatch: preset.stylePatch,
                      })
                    );
                  }}
                  onClick={() => handleInsertPreset(preset)}
                  className="w-full p-2.5 rounded-xl bg-[#0B1020] hover:bg-[#131C36] border border-white/10 hover:border-violet-400/50 text-left space-y-1 transition-all cursor-grab active:cursor-grabbing"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold text-slate-300 truncate">
                      {preset.name}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[8px] font-bold uppercase ${
                        preset.group === '3d'
                          ? 'bg-amber-500/20 text-amber-300'
                          : preset.group === 'glow'
                            ? 'bg-cyan-500/20 text-cyan-300'
                            : 'bg-emerald-500/20 text-emerald-300'
                      }`}
                    >
                      {preset.badge}
                    </span>
                  </div>
                  <div
                    className={`py-1 text-center truncate ${preset.stylePatch.textLiveGlow ? 'dx-text-live-glow' : ''}`}
                    style={{
                      fontFamily: `'${preset.fontFamily}', sans-serif`,
                      fontSize: '20px',
                      fontWeight: preset.stylePatch.fontWeight ?? 700,
                      color: preset.stylePatch.color || '#FFFFFF',
                      textShadow:
                        preset.stylePatch.textGlowIntensity && preset.stylePatch.textGlowColor
                          ? `0 0 10px ${preset.stylePatch.textGlowColor}, 0 0 18px ${preset.stylePatch.textGlowColor}`
                          : preset.stylePatch.textShadow,
                      WebkitTextStroke:
                        (preset.stylePatch.textStrokeWidth ?? 0) > 0
                          ? `${Math.min(1, preset.stylePatch.textStrokeWidth ?? 0)}px ${preset.stylePatch.textStrokeColor || '#0F172A'}`
                          : undefined,
                    }}
                  >
                    {preset.sampleText}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ================= FX & FULL TEXT STYLE ================= */}
        {subTab === 'fx' && (
          <div className="space-y-3">
            {!isTextSelected && (
              <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-400/30 text-[10px] text-amber-200 leading-relaxed">
                Select any text (or imported text) on the canvas to edit size, outline, darkness, opacity, video fill, glow, animations, sounds, 140+ effects &amp; layer order.
              </div>
            )}

            {/* Quick Style Actions: Copy / Paste / CSS / Reset */}
            {isTextSelected && selectedElement && (
              <div className="grid grid-cols-4 gap-1">
                <button
                  type="button"
                  onClick={() => {
                    copyTextStyleToClipboard(selectedElement.style);
                    onNotify('Copied text style');
                  }}
                  className="py-1.5 rounded-lg bg-white/6 hover:bg-cyan-500/20 border border-white/10 text-[9px] font-semibold text-slate-200 flex items-center justify-center gap-1"
                >
                  <Copy className="w-2.5 h-2.5" />
                  <span>Copy</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const pasted = readCopiedTextStyle();
                    if (!pasted) {
                      onNotify('Copy a text style first');
                      return;
                    }
                    applyStylePatch(pasted);
                    onNotify('Pasted text style');
                  }}
                  className="py-1.5 rounded-lg bg-white/6 hover:bg-violet-500/20 border border-white/10 text-[9px] font-semibold text-slate-200 flex items-center justify-center gap-1"
                >
                  <ClipboardPaste className="w-2.5 h-2.5" />
                  <span>Paste</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const css = buildTextEffectCssString(selectedElement.style);
                    navigator.clipboard?.writeText(css).catch(() => {});
                    onNotify('Copied text effect CSS');
                  }}
                  className="py-1.5 rounded-lg bg-white/6 hover:bg-emerald-500/20 border border-white/10 text-[9px] font-semibold text-slate-200 flex items-center justify-center gap-1"
                >
                  <Code2 className="w-2.5 h-2.5" />
                  <span>CSS</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    applyStylePatch(RESET_TEXT_EFFECT_PATCH);
                    onNotify('Reset all text effects');
                  }}
                  className="py-1.5 rounded-lg bg-rose-500/12 hover:bg-rose-500/25 border border-rose-400/25 text-[9px] font-semibold text-rose-200 flex items-center justify-center gap-1"
                >
                  <RotateCcw className="w-2.5 h-2.5" />
                  <span>Reset</span>
                </button>
              </div>
            )}

            {/* 140+ Text Effects Library (Stackable) */}
            <div className="p-2.5 rounded-xl bg-[#0B1020] border border-cyan-500/25 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-cyan-300 uppercase tracking-wider">
                  140+ Text Effects Library
                </span>
                <span className="text-[9px] text-slate-400 tabular-nums">{filteredFx140.length}</span>
              </div>
              <input
                value={fxSearch}
                onChange={(e) => setFxSearch(e.target.value)}
                placeholder="Search Glitch, Gold Foil, 3D, Neon, Wave..."
                className="w-full px-2.5 py-1.5 rounded-lg bg-[#070B16] border border-[#222C4D] text-[10px] text-white placeholder:text-slate-500 outline-none focus:border-cyan-400"
              />
              <div className="flex flex-wrap gap-1">
                {TEXT_EFFECT_CATEGORIES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setFxCat(c)}
                    className={`px-1.5 py-0.5 rounded text-[8px] font-semibold border ${
                      fxCat === c
                        ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100'
                        : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
              <div className="max-h-44 overflow-y-auto grid grid-cols-2 gap-1 pr-0.5">
                {filteredFx140.map((fx) => {
                  const applied = s?.textEffectIds?.includes(fx.id);
                  return (
                    <button
                      key={fx.id}
                      type="button"
                      disabled={!isTextSelected}
                      onClick={() => {
                        const prevIds = s?.textEffectIds || [];
                        const nextIds = prevIds.includes(fx.id)
                          ? prevIds
                          : [...prevIds, fx.id].slice(-8);
                        applyStylePatch({
                          ...fx.stylePatch,
                          ...(fx.effectClass ? { textEffectClass: fx.effectClass } : {}),
                          textEffectIds: nextIds,
                        });
                        onNotify(`Applied "${fx.name}"`);
                      }}
                      className={`px-2 py-1.5 rounded-lg border text-left text-[9px] font-semibold truncate transition-colors disabled:opacity-40 ${
                        applied
                          ? 'bg-violet-600/35 border-violet-400 text-white'
                          : 'bg-[#070B16] hover:bg-[#141D36] border-white/10 text-slate-200'
                      }`}
                    >
                      {fx.name}
                    </button>
                  );
                })}
              </div>
              {isTextSelected && selectedElement && (
                <div className="flex items-center gap-1 pt-1 border-t border-white/10">
                  <input
                    value={newFxName}
                    onChange={(e) => setNewFxName(e.target.value)}
                    placeholder="Save current look as preset..."
                    className="flex-1 min-w-0 px-2 py-1 rounded bg-[#070B16] border border-white/10 text-[9px] text-white outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const next = saveCustomTextEffect(newFxName, selectedElement.style);
                      setCustomFxList(next);
                      setNewFxName('');
                      onNotify('Saved custom text effect preset!');
                    }}
                    className="px-2 py-1 rounded bg-violet-600 hover:bg-violet-500 text-white text-[9px] font-bold"
                  >
                    Save
                  </button>
                </div>
              )}
              {customFxList.length > 0 && (
                <div className="space-y-1">
                  <span className="text-[8px] font-bold uppercase tracking-wider text-slate-500">
                    Saved Presets ({customFxList.length})
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {customFxList.map((cfx) => (
                      <div key={cfx.id} className="inline-flex items-center rounded bg-violet-500/20 border border-violet-400/35">
                        <button
                          type="button"
                          disabled={!isTextSelected}
                          onClick={() => {
                            applyStylePatch(cfx.stylePatch);
                            onNotify(`Applied "${cfx.name}"`);
                          }}
                          className="px-1.5 py-0.5 text-[9px] font-semibold text-violet-100"
                        >
                          {cfx.name}
                        </button>
                        <button
                          type="button"
                          onClick={() => setCustomFxList(deleteCustomTextEffect(cfx.id))}
                          className="px-1 text-rose-300 hover:text-rose-100"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Text Content */}
            {isTextSelected && selectedFrame && selectedElement && (
              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-slate-300 uppercase tracking-wider">
                  Text Content
                </label>
                <textarea
                  rows={2}
                  value={selectedElement.props.text || ''}
                  onChange={(e) =>
                    onUpdateElement(
                      selectedFrame.id,
                      selectedElement.id,
                      { props: { ...selectedElement.props, text: e.target.value } },
                      true
                    )
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#0B1020] border border-[#222C4D] text-[11px] text-white outline-none focus:border-cyan-400 resize-none"
                />
              </div>
            )}

            {/* Color, Size (-/+), Opacity */}
            <div className="p-2.5 rounded-xl bg-[#0B1020] border border-white/10 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-semibold text-cyan-300 uppercase tracking-wider">
                  Color &amp; Size
                </span>
                <input
                  type="color"
                  disabled={!isTextSelected}
                  value={s?.color?.startsWith('#') ? s.color.slice(0, 7) : '#FFFFFF'}
                  onChange={(e) => applyStylePatch({ color: e.target.value, textFillMode: 'solid' })}
                  className="w-6 h-6 rounded bg-transparent cursor-pointer disabled:opacity-40"
                />
              </div>

              {/* Font Size - / slider / + */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={!isTextSelected}
                  onClick={() => applyStylePatch({ fontSize: Math.max(8, (s?.fontSize ?? 24) - 2) })}
                  className="p-1 rounded bg-white/8 hover:bg-white/15 text-slate-200 disabled:opacity-40"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <input
                  type="range"
                  disabled={!isTextSelected}
                  min={8}
                  max={160}
                  value={s?.fontSize ?? 24}
                  onChange={(e) => applyStylePatch({ fontSize: Number(e.target.value) })}
                  className="flex-1 accent-cyan-400"
                />
                <button
                  type="button"
                  disabled={!isTextSelected}
                  onClick={() => applyStylePatch({ fontSize: Math.min(200, (s?.fontSize ?? 24) + 2) })}
                  className="p-1 rounded bg-white/8 hover:bg-white/15 text-slate-200 disabled:opacity-40"
                >
                  <Plus className="w-3 h-3" />
                </button>
                <span className="text-[10px] font-mono text-white w-9 text-right">
                  {s?.fontSize ?? 24}px
                </span>
              </div>

              {/* Text Opacity */}
              <label className="flex items-center gap-2 text-[10px] text-slate-300">
                <span className="w-14">Opacity</span>
                <input
                  type="range"
                  disabled={!isTextSelected}
                  min={0.05}
                  max={1}
                  step={0.01}
                  value={selectedElement?.opacity ?? 1}
                  onChange={(e) => {
                    if (!selectedFrame || !selectedElement) return;
                    onUpdateElement(
                      selectedFrame.id,
                      selectedElement.id,
                      { opacity: Number(e.target.value) },
                      true
                    );
                  }}
                  className="flex-1 accent-violet-400"
                />
                <span className="font-mono w-9 text-right">
                  {Math.round((selectedElement?.opacity ?? 1) * 100)}%
                </span>
              </label>
            </div>

            {/* Outline Controls: Color, Thin Line Width, Darkness, Opacity */}
            <div className="p-2.5 rounded-xl bg-[#0B1020] border border-white/10 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold text-amber-300 uppercase tracking-wider">
                  Outline &amp; Thin Lines
                </span>
                <div className="flex items-center gap-1.5">
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-white/25"
                    style={{
                      backgroundColor: computeOutlineStrokeRgba(
                        s?.textStrokeColor || '#0F172A',
                        s?.textStrokeDarkness ?? 0,
                        s?.textStrokeOpacity ?? 1
                      ),
                    }}
                  />
                  <input
                    type="color"
                    disabled={!isTextSelected}
                    value={s?.textStrokeColor || '#0F172A'}
                    onChange={(e) =>
                      applyStylePatch({
                        textStrokeColor: e.target.value,
                        textStrokeWidth: (s?.textStrokeWidth ?? 0) > 0 ? s?.textStrokeWidth : 1,
                      })
                    }
                    className="w-5 h-5 rounded bg-transparent cursor-pointer disabled:opacity-40"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-[10px] text-slate-300">
                <span className="w-16">Thickness</span>
                <input
                  type="range"
                  disabled={!isTextSelected}
                  min={0}
                  max={12}
                  step={0.25}
                  value={s?.textStrokeWidth ?? 0}
                  onChange={(e) => applyStylePatch({ textStrokeWidth: Number(e.target.value) })}
                  className="flex-1 accent-amber-400"
                />
                <span className="font-mono w-10 text-right">{s?.textStrokeWidth ?? 0}px</span>
              </label>

              <label className="flex items-center gap-2 text-[10px] text-slate-300">
                <span className="w-16">Darkness</span>
                <input
                  type="range"
                  disabled={!isTextSelected}
                  min={0}
                  max={100}
                  value={s?.textStrokeDarkness ?? 0}
                  onChange={(e) => applyStylePatch({ textStrokeDarkness: Number(e.target.value) })}
                  className="flex-1 accent-slate-300"
                />
                <span className="font-mono w-10 text-right">{s?.textStrokeDarkness ?? 0}%</span>
              </label>

              <label className="flex items-center gap-2 text-[10px] text-slate-300">
                <span className="w-16">Opacity</span>
                <input
                  type="range"
                  disabled={!isTextSelected}
                  min={0}
                  max={1}
                  step={0.01}
                  value={s?.textStrokeOpacity ?? 1}
                  onChange={(e) => applyStylePatch({ textStrokeOpacity: Number(e.target.value) })}
                  className="flex-1 accent-amber-300"
                />
                <span className="font-mono w-10 text-right">
                  {Math.round((s?.textStrokeOpacity ?? 1) * 100)}%
                </span>
              </label>
            </div>

            {/* Live Glow Effects */}
            <div className="p-2.5 rounded-xl bg-[#0B1020] border border-cyan-500/25 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold text-cyan-300 uppercase tracking-wider flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  Live Glow Effect
                </span>
                <button
                  type="button"
                  disabled={!isTextSelected}
                  onClick={() =>
                    applyStylePatch({
                      textLiveGlow: !s?.textLiveGlow,
                      textGlowColor: s?.textGlowColor || '#22D3EE',
                      textGlowIntensity: s?.textGlowIntensity || 18,
                    })
                  }
                  className={`px-2 py-0.5 rounded text-[9px] font-bold border disabled:opacity-40 ${
                    s?.textLiveGlow
                      ? 'bg-cyan-500/30 border-cyan-400 text-white'
                      : 'bg-white/5 border-white/15 text-slate-400'
                  }`}
                >
                  {s?.textLiveGlow ? 'LIVE ON' : 'Pulse Off'}
                </button>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  disabled={!isTextSelected}
                  value={s?.textGlowColor || '#22D3EE'}
                  onChange={(e) =>
                    applyStylePatch({
                      textGlowColor: e.target.value,
                      textGlowIntensity: s?.textGlowIntensity || 18,
                    })
                  }
                  className="w-5 h-5 rounded bg-transparent cursor-pointer disabled:opacity-40"
                />
                <input
                  type="range"
                  disabled={!isTextSelected}
                  min={0}
                  max={44}
                  value={s?.textGlowIntensity ?? 0}
                  onChange={(e) =>
                    applyStylePatch({
                      textGlowColor: s?.textGlowColor || '#22D3EE',
                      textGlowIntensity: Number(e.target.value),
                    })
                  }
                  className="flex-1 accent-cyan-400"
                />
                <span className="text-[9px] font-mono text-cyan-200 w-8 text-right">
                  {s?.textGlowIntensity ?? 0}px
                </span>
              </div>
            </div>

            {/* Video On Text */}
            <div className="p-2.5 rounded-xl bg-[#0B1020] border border-fuchsia-500/25 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold text-fuchsia-300 uppercase tracking-wider flex items-center gap-1">
                  <Video className="w-3 h-3" />
                  Video On Text
                </span>
                {selectedElement?.props.textVideoSrc && (
                  <button
                    type="button"
                    onClick={() =>
                      applyStylePatch({ textFillMode: 'solid' }, { textVideoSrc: undefined })
                    }
                    className="text-[9px] text-rose-300 hover:underline"
                  >
                    Remove
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  disabled={!isTextSelected}
                  onClick={() => textVidUploadRef.current?.click()}
                  className="py-1.5 px-2 rounded-lg bg-fuchsia-500/20 hover:bg-fuchsia-500/35 border border-fuchsia-400/40 text-[10px] font-semibold text-fuchsia-100 disabled:opacity-40"
                >
                  Upload Video
                </button>
                <button
                  type="button"
                  disabled={!isTextSelected}
                  onClick={() => {
                    applyStylePatch(
                      { textFillMode: 'video', textVideoOpacity: 1 },
                      { textVideoSrc: SAMPLE_VIDEO_CLIPS[0].url }
                    );
                    onNotify('Applied live video inside text');
                  }}
                  className="py-1.5 px-2 rounded-lg bg-white/8 hover:bg-white/15 border border-white/10 text-[10px] font-semibold text-slate-200 disabled:opacity-40"
                >
                  Sample Video
                </button>
              </div>
              <label className="flex items-center gap-2 text-[10px] text-slate-300">
                <span className="w-16">Vid Opacity</span>
                <input
                  type="range"
                  disabled={!isTextSelected}
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={s?.textVideoOpacity ?? 1}
                  onChange={(e) => applyStylePatch({ textVideoOpacity: Number(e.target.value) })}
                  className="flex-1 accent-fuchsia-400"
                />
                <span className="font-mono w-9 text-right">
                  {Math.round((s?.textVideoOpacity ?? 1) * 100)}%
                </span>
              </label>
            </div>

            {/* UI Animations & Sound Effects */}
            <div className="p-2.5 rounded-xl bg-[#0B1020] border border-violet-500/25 space-y-2">
              <span className="text-[10px] font-semibold text-violet-300 uppercase tracking-wider flex items-center gap-1">
                <Zap className="w-3 h-3" />
                Animations &amp; Sounds
              </span>
              <select
                disabled={!isTextSelected}
                value=""
                onChange={(e) => {
                  const preset = animPresets.find((a) => a.id === e.target.value);
                  if (!preset || !selectedFrame || !selectedElement) return;
                  const layer = createLayerFromPreset(preset);
                  onUpdateElement(
                    selectedFrame.id,
                    selectedElement.id,
                    {
                      animation: {
                        ...selectedElement.animation,
                        multiAnimations: [layer],
                      },
                    },
                    true
                  );
                  onNotify(`Applied "${preset.name}" animation to text`);
                }}
                className="w-full px-2 py-1.5 rounded-lg bg-[#080C18] border border-[#232F54] text-[10px] text-white outline-none disabled:opacity-40"
              >
                <option value="">+ Apply UI Animation to Text...</option>
                {animPresets.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({a.category})
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-1">
                <select
                  disabled={!isTextSelected}
                  value={s?.soundEffectId || ''}
                  onChange={(e) => {
                    const id = e.target.value || undefined;
                    applyStylePatch({ soundEffectId: id });
                    if (id) {
                      const snd = findSoundById(id);
                      if (snd) soundSynthEngine.playPreset(snd);
                      onNotify(`Assigned sound "${snd?.name || id}" on click`);
                    }
                  }}
                  className="flex-1 min-w-0 px-2 py-1.5 rounded-lg bg-[#080C18] border border-[#232F54] text-[10px] text-white outline-none disabled:opacity-40"
                >
                  <option value="">Sound on Click: None</option>
                  {soundPresets.map((snd) => (
                    <option key={snd.id} value={snd.id}>
                      {snd.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!s?.soundEffectId}
                  onClick={() => {
                    const snd = s?.soundEffectId ? findSoundById(s.soundEffectId) : undefined;
                    if (snd) soundSynthEngine.playPreset(snd);
                  }}
                  title="Preview sound"
                  className="p-1.5 rounded-lg bg-cyan-500/20 border border-cyan-400/35 text-cyan-200 disabled:opacity-40"
                >
                  <Play className="w-3 h-3 fill-current" />
                </button>
              </div>
              <div className="flex items-center gap-1 text-[9px] text-slate-500">
                <Volume2 className="w-3 h-3" />
                <span>Plays automatically when clicked in Preview mode.</span>
              </div>
            </div>

            {/* Canva-Style Layer Optimize & Set Behind Elements */}
            <div className="p-2.5 rounded-xl bg-[#0B1020] border border-emerald-500/25 space-y-2">
              <span className="text-[10px] font-semibold text-emerald-300 uppercase tracking-wider flex items-center gap-1">
                <Layers className="w-3 h-3" />
                Layer Order (Canva Style)
              </span>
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
                    disabled={!isTextSelected || !selectedFrame || !selectedElement}
                    onClick={() => {
                      if (!selectedFrame || !selectedElement) return;
                      onReorderElementZ(selectedFrame.id, selectedElement.id, dir);
                      onNotify(`Moved layer: ${label}`);
                    }}
                    className="py-1.5 rounded-lg bg-white/6 hover:bg-emerald-500/20 border border-white/10 text-[9px] font-semibold text-slate-200 flex flex-col items-center gap-0.5 disabled:opacity-40"
                  >
                    <Icon className="w-3 h-3" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={!isTextSelected || !selectedFrame || !selectedElement}
                onClick={() => {
                  if (!selectedFrame || !selectedElement) return;
                  onReorderElementZ(selectedFrame.id, selectedElement.id, 'background');
                  onUpdateElement(
                    selectedFrame.id,
                    selectedElement.id,
                    {
                      opacity: Math.min(selectedElement.opacity ?? 1, 0.25),
                      style: { ...selectedElement.style, textIsBackground: true },
                    },
                    true
                  );
                  onNotify('Moved text behind elements as Background Layer');
                }}
                className="w-full py-1.5 px-2.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/40 text-emerald-100 text-[10px] font-bold flex items-center justify-center gap-1.5 disabled:opacity-40"
              >
                <Layers className="w-3 h-3" />
                <span>Set Behind Elements (Background)</span>
              </button>
            </div>
          </div>
        )}

        {/* ================= TRANSLATE TO ANY LANGUAGE ================= */}
        {subTab === 'translate' && (
          <div className="space-y-2.5">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold text-cyan-300 uppercase tracking-wider">
              <Globe2 className="w-3.5 h-3.5" />
              <span>Convert Text Language</span>
            </div>

            <textarea
              rows={3}
              value={isTextSelected ? selectedElement?.props.text || translateInput : translateInput}
              onChange={(e) => {
                setTranslateInput(e.target.value);
                if (isTextSelected && selectedFrame && selectedElement) {
                  onUpdateElement(
                    selectedFrame.id,
                    selectedElement.id,
                    { props: { ...selectedElement.props, text: e.target.value } },
                    false
                  );
                }
              }}
              placeholder="Write text in Tamil, English, or any language..."
              className="w-full px-2.5 py-2 rounded-lg bg-[#0B1020] border border-[#222C4D] text-[11px] text-white placeholder:text-slate-500 outline-none focus:border-cyan-400 resize-none"
            />

            <select
              value={targetLang}
              onChange={(e) => setTargetLang(e.target.value)}
              className="w-full px-2.5 py-2 rounded-lg bg-[#080C18] border border-[#232F54] text-[11px] text-white outline-none focus:border-cyan-400"
            >
              {TRANSLATION_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.name} — {l.nativeName}
                </option>
              ))}
            </select>

            <label className="flex items-center gap-2 text-[10px] text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={keepSameFont}
                onChange={(e) => setKeepSameFont(e.target.checked)}
                className="accent-cyan-400"
              />
              <span>Keep the exact same Font Family</span>
            </label>

            <button
              type="button"
              disabled={translating}
              onClick={() => void handleTranslate()}
              className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 hover:brightness-110 text-white text-[11px] font-bold flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              {translating ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Converting...</span>
                </>
              ) : (
                <>
                  <Globe2 className="w-3.5 h-3.5" />
                  <span>Convert Language</span>
                </>
              )}
            </button>
            <p className="text-[9px] text-slate-500 leading-relaxed">
              Converts Tamil ↔ English ↔ Hindi ↔ Telugu ↔ Malayalam ↔ Japanese ↔ Arabic ↔ 25+ languages while preserving your selected styles, glow, outline, and animations.
            </p>
          </div>
        )}

        {/* ================= IMPORT CUSTOM FONT BY CODE / FILE ================= */}
        {subTab === 'import' && (
          <div className="space-y-2.5">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold text-violet-300 uppercase tracking-wider">
              <Code2 className="w-3.5 h-3.5" />
              <span>Import Font Family via Code</span>
            </div>

            <input
              value={fontNameInput}
              onChange={(e) => setFontNameInput(e.target.value)}
              placeholder="Font name (optional, e.g. MyBrandFont)"
              className="w-full px-2.5 py-1.5 rounded-lg bg-[#0B1020] border border-[#222C4D] text-[11px] text-white placeholder:text-slate-500 outline-none focus:border-violet-400"
            />

            <textarea
              rows={5}
              value={fontCodeInput}
              onChange={(e) => setFontCodeInput(e.target.value)}
              spellCheck={false}
              placeholder={`Paste @font-face CSS, Google Fonts <link>, @import url(...), or .woff2/.ttf/.otf URL:\n\n@font-face {\n  font-family: 'MyFont';\n  src: url('https://.../font.woff2');\n}`}
              className="w-full px-2.5 py-2 rounded-lg bg-[#080C18] border border-[#222C4D] text-[10px] font-mono text-cyan-100 placeholder:text-slate-500 outline-none focus:border-violet-400 resize-none"
            />

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={handleImportFontCode}
                className="py-2 px-2.5 rounded-lg bg-gradient-to-r from-violet-600 to-cyan-500 hover:brightness-110 text-white text-[10px] font-bold flex items-center justify-center gap-1"
              >
                <Code2 className="w-3 h-3" />
                <span>Import Code</span>
              </button>
              <button
                type="button"
                onClick={() => fontFileInputRef.current?.click()}
                className="py-2 px-2.5 rounded-lg bg-white/8 hover:bg-white/15 border border-white/15 text-slate-100 text-[10px] font-semibold flex items-center justify-center gap-1"
              >
                <Upload className="w-3 h-3" />
                <span>Upload File</span>
              </button>
            </div>

            {customFonts.length > 0 && (
              <div className="space-y-1 pt-2 border-t border-white/10">
                <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                  Saved Custom Fonts ({customFonts.length})
                </span>
                {customFonts.map((cf) => (
                  <div
                    key={cf.id}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#0C1223] border border-white/10"
                  >
                    <button
                      type="button"
                      onClick={() => handlePickFont(cf.family)}
                      className="text-left min-w-0 flex-1"
                    >
                      <div
                        className="text-[12px] text-white truncate"
                        style={{ fontFamily: `'${cf.family}', sans-serif` }}
                      >
                        {cf.family}
                      </div>
                      <div className="text-[8px] text-slate-500 uppercase">{cf.sourceType}</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCustomFonts(removeCustomFont(cf.id));
                        onNotify(`Removed custom font "${cf.family}"`);
                      }}
                      className="p-1 rounded hover:bg-rose-500/20 text-slate-400 hover:text-rose-300"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
