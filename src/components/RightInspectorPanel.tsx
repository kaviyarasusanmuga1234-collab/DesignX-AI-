import React, { useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Code2,
  Download,
  Image as ImageIcon,
  Link2,
  Loader2,
  Music,
  PanelRightClose,
  Play,
  Plus,
  Sparkles,
  Trash2,
  Video,
} from 'lucide-react';
import {
  COLOR_PALETTES,
  DEVICE_PRESETS,
  GRADIENT_PRESETS,
  SAMPLE_VIDEO_CLIPS,
  STUDIO_ASSETS,
  TEXT_GRADIENT_PRESETS,
} from '../data/presets';
import {
  COLOR_FAMILIES,
  ensureFontCategoryLoaded,
  ensureGoogleFontLoaded,
  EXTENDED_FONT_CATALOG,
  loadSavedCustomColors,
  saveCustomColor,
} from '../data/themesAndCatalogs';
import { getAllFontEntries, loadFontSafely, recordRecentFont } from '../data/fontsCatalog500';
import { SocialComponentEditor } from './SocialComponentEditor';
import {
  AnimationType,
  DesignElement,
  DesignFrame,
  DesignPage,
  DeviceType,
  HoverAnimationType,
  InputValidationMode,
  PrototypeAction,
  PrototypeConnection,
  PrototypeTransition,
  PrototypeTrigger,
  RightInspectorTab,
} from '../types/design';
import { downloadFrameSVG, exportFrameRaster } from '../utils/codeGenerator';
import {
  LIVE_GLOW_EFFECTS,
  VISUAL_EFFECTS_CATALOG,
  applyLiveGlowToStyle,
  applyVisualEffectToStyle,
  hexToRgb,
  rgbToHex,
} from '../data/glowEffectsCatalog';

interface RightInspectorPanelProps {
  activeTab: RightInspectorTab;
  onTabChange: (tab: RightInspectorTab) => void;
  page: DesignPage;
  selectedFrame: DesignFrame | null;
  selectedElement: DesignElement | null;
  selectedConnection: PrototypeConnection | null;
  onUpdateFrame: (frameId: string, patch: Partial<DesignFrame>, commit?: boolean) => void;
  onUpdateElement: (frameId: string, elementId: string, patch: Partial<DesignElement>, commit?: boolean) => void;
  onCreateConnection: (fromFrameId: string, fromElementId: string, toFrameId: string) => void;
  onUpdateConnection: (connId: string, patch: Partial<PrototypeConnection>) => void;
  onDeleteConnection: (connId: string) => void;
  onReplayAnimation: () => void;
  onOpenCodeStudio: () => void;
  onGenerateElementBgImage?: (frameId: string, elementId: string, prompt: string) => Promise<void>;
  isOpen: boolean;
  onClose: () => void;
}

export const RightInspectorPanel: React.FC<RightInspectorPanelProps> = ({
  activeTab,
  onTabChange,
  page,
  selectedFrame,
  selectedElement,
  selectedConnection,
  onUpdateFrame,
  onUpdateElement,
  onCreateConnection,
  onUpdateConnection,
  onDeleteConnection,
  onReplayAnimation,
  onOpenCodeStudio,
  onGenerateElementBgImage,
  isOpen,
  onClose,
}) => {
  const [paletteGroup, setPaletteGroup] = useState<string>('Neon');
  const [fontCategoryFilter, setFontCategoryFilter] = useState<string>('All');
  const [savedColors, setSavedColors] = useState(() => loadSavedCustomColors());
  const [exportFormat, setExportFormat] = useState<'png' | 'jpg' | 'svg'>('png');
  const [exportScale, setExportScale] = useState<1 | 2 | 3 | 4>(3);
  const [bgAiPrompt, setBgAiPrompt] = useState('');
  const [generatingBg, setGeneratingBg] = useState(false);
  const [showEffectsCatalog, setShowEffectsCatalog] = useState(false);
  const [effectsTab, setEffectsTab] = useState<'glow' | 'fx'>('glow');
  const elBgImgRef = useRef<HTMLInputElement>(null);
  const elBgVidRef = useRef<HTMLInputElement>(null);
  const elBgAudRef = useRef<HTMLInputElement>(null);
  const elTextImgRef = useRef<HTMLInputElement>(null);
  const elTextVidRef = useRef<HTMLInputElement>(null);

  const updateElStyle = (stylePatch: Partial<DesignElement['style']>) => {
    if (!selectedFrame || !selectedElement) return;
    onUpdateElement(
      selectedFrame.id,
      selectedElement.id,
      { style: { ...selectedElement.style, ...stylePatch } },
      true
    );
  };

  const updateElProps = (propsPatch: Partial<DesignElement['props']>) => {
    if (!selectedFrame || !selectedElement) return;
    onUpdateElement(
      selectedFrame.id,
      selectedElement.id,
      { props: { ...selectedElement.props, ...propsPatch } },
      true
    );
  };

  const updateElAnim = (animPatch: Partial<DesignElement['animation']>) => {
    if (!selectedFrame || !selectedElement) return;
    onUpdateElement(
      selectedFrame.id,
      selectedElement.id,
      { animation: { ...selectedElement.animation, ...animPatch } },
      true
    );
  };

  const handleQuickExport = (forcedFormat?: 'png' | 'jpg' | 'svg') => {
    const targetFrame = selectedFrame || page.frames[0];
    if (!targetFrame) return;
    const fmt = forcedFormat || exportFormat;
    if (fmt === 'svg') {
      downloadFrameSVG(targetFrame);
    } else {
      exportFrameRaster(targetFrame, fmt, exportScale);
    }
  };

  const elementConnections = selectedElement
    ? page.connections.filter((c) => c.fromElementId === selectedElement.id)
    : [];

  if (!isOpen) return null;

  return (
    <aside className="fixed lg:relative inset-y-14 lg:inset-y-0 right-0 w-[300px] h-[calc(100vh-3.5rem)] lg:h-full bg-[#0B0F1C] border-l border-[#1C243D] flex flex-col shrink-0 z-30 shadow-2xl lg:shadow-none">
      {/* Top Tabs + Collapse Button */}
      <div className="flex items-center border-b border-[#182037] px-2 pt-2 gap-1">
        <div className="flex-1 grid grid-cols-3">
          {(
            [
              { id: 'design', label: 'Design' },
              { id: 'prototype', label: 'Prototype' },
              { id: 'inspect', label: 'Inspect' },
            ] as { id: RightInspectorTab; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`pb-2.5 text-xs font-semibold border-b-2 transition-colors ${
                activeTab === tab.id
                  ? 'border-violet-500 text-white'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onClose}
          title="Hide Right Inspector Panel"
          className="mb-2 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
        >
          <PanelRightClose className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Inspector Body */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
        {activeTab === 'design' && selectedElement && selectedFrame && (
          <>
            {/* Element Identity & Geometry */}
            <div className="space-y-2.5 pb-3.5 border-b border-white/8">
              <div className="flex items-center justify-between gap-2">
                <input
                  value={selectedElement.name}
                  onChange={(e) =>
                    onUpdateElement(selectedFrame.id, selectedElement.id, { name: e.target.value })
                  }
                  className="bg-transparent text-xs font-semibold text-white outline-none border-b border-transparent focus:border-violet-500 flex-1 min-w-0"
                />
                <span className="text-[10px] font-mono text-slate-500 uppercase">
                  {selectedElement.type}
                </span>
              </div>

              {selectedElement.type === 'code-element' && (
                <SocialComponentEditor
                  frameId={selectedFrame.id}
                  element={selectedElement}
                  onUpdateElement={onUpdateElement}
                />
              )}

              {selectedElement.type === 'model3d' && (
                <div className="p-2.5 rounded-xl bg-[#0F162B] border border-cyan-400/35 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-cyan-200">3D Component Studio</span>
                    <span className="text-[9px] text-slate-400">Three.js WebGL</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {([
                      ['torus-knot', 'Knot'],
                      ['cube', 'Cube'],
                      ['sphere', 'Sphere'],
                      ['pyramid', 'Pyramid'],
                      ['cylinder', 'Cyl'],
                      ['ring', 'Ring'],
                      ['icosahedron', 'Crystal'],
                      ['laptop', 'Laptop'],
                      ['phone', 'Phone'],
                    ] as const).map(([val, lbl]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() =>
                          onUpdateElement(selectedFrame.id, selectedElement.id, {
                            props: { ...selectedElement.props, model3dShape: val },
                          })
                        }
                        className={`py-1 rounded text-[10px] font-semibold border ${
                          (selectedElement.props.model3dShape || 'torus-knot') === val
                            ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100'
                            : 'bg-[#090D1A] border-[#1E2744] text-slate-300 hover:text-white'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-0.5">
                      <span className="text-[9px] text-slate-400">Base Color</span>
                      <input
                        type="color"
                        value={selectedElement.props.model3dColor || '#8B5CF6'}
                        onChange={(e) =>
                          onUpdateElement(selectedFrame.id, selectedElement.id, {
                            props: { ...selectedElement.props, model3dColor: e.target.value },
                          })
                        }
                        className="w-full h-6 rounded bg-transparent cursor-pointer"
                      />
                    </label>
                    <label className="space-y-0.5">
                      <span className="text-[9px] text-slate-400">Emissive Glow</span>
                      <input
                        type="color"
                        value={selectedElement.props.model3dEmissive || '#22D3EE'}
                        onChange={(e) =>
                          onUpdateElement(selectedFrame.id, selectedElement.id, {
                            props: { ...selectedElement.props, model3dEmissive: e.target.value },
                          })
                        }
                        className="w-full h-6 rounded bg-transparent cursor-pointer"
                      />
                    </label>
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {(['studio', 'neon', 'sunset', 'rim'] as const).map((lp) => (
                      <button
                        key={lp}
                        type="button"
                        onClick={() =>
                          onUpdateElement(selectedFrame.id, selectedElement.id, {
                            props: { ...selectedElement.props, model3dLightPreset: lp },
                          })
                        }
                        className={`py-1 rounded text-[9px] font-semibold capitalize border ${
                          (selectedElement.props.model3dLightPreset || 'neon') === lp
                            ? 'bg-violet-600/40 border-violet-400 text-white'
                            : 'bg-[#090D1A] border-[#1E2744] text-slate-400 hover:text-white'
                        }`}
                      >
                        {lp}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[10px]">
                    <label className="space-y-0.5">
                      <span className="text-slate-400">Metal {(selectedElement.props.model3dMetalness ?? 0.65).toFixed(1)}</span>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={selectedElement.props.model3dMetalness ?? 0.65}
                        onChange={(e) =>
                          onUpdateElement(selectedFrame.id, selectedElement.id, {
                            props: { ...selectedElement.props, model3dMetalness: Number(e.target.value) },
                          })
                        }
                        className="w-full h-1 accent-cyan-400"
                      />
                    </label>
                    <label className="space-y-0.5">
                      <span className="text-slate-400">Rough {(selectedElement.props.model3dRoughness ?? 0.22).toFixed(1)}</span>
                      <input
                        type="range"
                        min={0.05}
                        max={1}
                        step={0.05}
                        value={selectedElement.props.model3dRoughness ?? 0.22}
                        onChange={(e) =>
                          onUpdateElement(selectedFrame.id, selectedElement.id, {
                            props: { ...selectedElement.props, model3dRoughness: Number(e.target.value) },
                          })
                        }
                        className="w-full h-1 accent-violet-400"
                      />
                    </label>
                  </div>
                  <div className="flex items-center gap-2 text-[10px]">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateElement(selectedFrame.id, selectedElement.id, {
                          props: {
                            ...selectedElement.props,
                            model3dAutoRotate: selectedElement.props.model3dAutoRotate === false,
                          },
                        })
                      }
                      className={`flex-1 py-1 rounded border font-semibold ${
                        selectedElement.props.model3dAutoRotate !== false
                          ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                          : 'bg-[#090D1A] border-[#1E2744] text-slate-400'
                      }`}
                    >
                      Auto-Rotate
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateElement(selectedFrame.id, selectedElement.id, {
                          props: {
                            ...selectedElement.props,
                            model3dWireframe: !selectedElement.props.model3dWireframe,
                          },
                        })
                      }
                      className={`flex-1 py-1 rounded border font-semibold ${
                        selectedElement.props.model3dWireframe
                          ? 'bg-pink-500/20 border-pink-400/50 text-pink-200'
                          : 'bg-[#090D1A] border-[#1E2744] text-slate-400'
                      }`}
                    >
                      Wireframe
                    </button>
                  </div>
                  <label className="block space-y-0.5 text-[10px]">
                    <span className="text-slate-400">
                      Scale {(selectedElement.props.model3dScale ?? 1).toFixed(2)}× · Speed {(selectedElement.props.model3dSpeed ?? 1).toFixed(1)}×
                    </span>
                    <div className="flex gap-2">
                      <input
                        type="range"
                        min={0.4}
                        max={1.8}
                        step={0.05}
                        value={selectedElement.props.model3dScale ?? 1}
                        onChange={(e) =>
                          onUpdateElement(selectedFrame.id, selectedElement.id, {
                            props: { ...selectedElement.props, model3dScale: Number(e.target.value) },
                          })
                        }
                        className="flex-1 h-1 accent-cyan-400"
                      />
                      <input
                        type="range"
                        min={0.2}
                        max={3}
                        step={0.1}
                        value={selectedElement.props.model3dSpeed ?? 1}
                        onChange={(e) =>
                          onUpdateElement(selectedFrame.id, selectedElement.id, {
                            props: { ...selectedElement.props, model3dSpeed: Number(e.target.value) },
                          })
                        }
                        className="flex-1 h-1 accent-violet-400"
                      />
                    </div>
                  </label>
                </div>
              )}

              {selectedElement.type !== 'button' && (
                <button
                  type="button"
                  onClick={() =>
                    onUpdateElement(
                      selectedFrame.id,
                      selectedElement.id,
                      {
                        type: 'button',
                        name: selectedElement.name.toLowerCase().includes('button')
                          ? selectedElement.name
                          : `${selectedElement.name} Button`,
                        style: {
                          ...selectedElement.style,
                          textAlign: 'center',
                          fontWeight: Math.max(600, selectedElement.style.fontWeight || 600),
                        },
                        props: {
                          ...selectedElement.props,
                          text: selectedElement.props.text || selectedElement.name || 'Action Button',
                        },
                      },
                      true
                    )
                  }
                  className="w-full py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/45 text-[11px] font-bold text-emerald-100 cursor-pointer"
                >
                  Change into Button
                </button>
              )}

              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ['X', 'x'],
                    ['Y', 'y'],
                    ['W', 'width'],
                    ['H', 'height'],
                  ] as const
                ).map(([label, field]) => (
                  <label
                    key={field}
                    className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[#11172A] border border-[#1E2744]"
                  >
                    <span className="text-[11px] font-mono text-slate-400">{label}</span>
                    <input
                      type="number"
                      value={Math.round(selectedElement[field])}
                      onChange={(e) =>
                        onUpdateElement(
                          selectedFrame.id,
                          selectedElement.id,
                          { [field]: Number(e.target.value) },
                          true
                        )
                      }
                      className="w-full bg-transparent text-xs font-mono tabular-nums text-white outline-none text-right"
                    />
                  </label>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <label className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[#11172A] border border-[#1E2744]">
                  <span className="text-[11px] text-slate-400">Rot°</span>
                  <input
                    type="number"
                    value={selectedElement.rotation}
                    onChange={(e) =>
                      onUpdateElement(
                        selectedFrame.id,
                        selectedElement.id,
                        { rotation: Number(e.target.value) },
                        true
                      )
                    }
                    className="w-full bg-transparent text-xs font-mono tabular-nums text-white outline-none text-right"
                  />
                </label>
                <label className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[#11172A] border border-[#1E2744]">
                  <span className="text-[11px] text-slate-400">Opac</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={Math.round(selectedElement.opacity * 100)}
                    onChange={(e) =>
                      onUpdateElement(
                        selectedFrame.id,
                        selectedElement.id,
                        { opacity: Math.max(0, Math.min(1, Number(e.target.value) / 100)) },
                        true
                      )
                    }
                    className="w-full bg-transparent text-xs font-mono tabular-nums text-white outline-none text-right"
                  />
                </label>
              </div>
            </div>

            {/* Content Editor */}
            {(selectedElement.props.text !== undefined ||
              selectedElement.props.placeholder !== undefined ||
              selectedElement.props.subtitle !== undefined) && (
              <div className="space-y-2 pb-3.5 border-b border-white/8">
                <div className="text-xs font-semibold text-slate-200">Content</div>
                {selectedElement.props.text !== undefined && (
                  <input
                    value={selectedElement.props.text}
                    onChange={(e) => updateElProps({ text: e.target.value })}
                    placeholder="Label / Text"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#11172A] border border-[#1E2744] text-xs text-white outline-none focus:border-violet-500"
                  />
                )}
                {selectedElement.props.subtitle !== undefined && (
                  <input
                    value={selectedElement.props.subtitle}
                    onChange={(e) => updateElProps({ subtitle: e.target.value })}
                    placeholder="Subtitle"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#11172A] border border-[#1E2744] text-xs text-slate-200 outline-none focus:border-violet-500"
                  />
                )}
                {selectedElement.props.placeholder !== undefined && (
                  <input
                    value={selectedElement.props.placeholder}
                    onChange={(e) => updateElProps({ placeholder: e.target.value })}
                    placeholder="Placeholder text"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#11172A] border border-[#1E2744] text-xs text-slate-200 outline-none focus:border-violet-500"
                  />
                )}
                {selectedElement.props.price !== undefined && (
                  <input
                    value={selectedElement.props.price}
                    onChange={(e) => updateElProps({ price: e.target.value })}
                    placeholder="Price"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#11172A] border border-[#1E2744] text-xs text-cyan-200 outline-none focus:border-violet-500"
                  />
                )}
              </div>
            )}

            {/* Element Background Media (BEHIND Text) & Clickable Link */}
            <div className="space-y-2.5 pb-3.5 border-b border-white/8">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-200">
                  BG Media (Behind Text) &amp; Link
                </span>
                {(selectedElement.props.backgroundImage ||
                  selectedElement.props.backgroundVideo ||
                  selectedElement.props.backgroundAudio) && (
                  <button
                    type="button"
                    onClick={() =>
                      updateElProps({
                        backgroundImage: undefined,
                        backgroundVideo: undefined,
                        backgroundAudio: undefined,
                      })
                    }
                    className="text-[10px] text-rose-400 hover:text-rose-300"
                  >
                    Clear Media
                  </button>
                )}
              </div>

              {/* Hidden file uploaders */}
              <input
                ref={elBgImgRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    updateElProps({
                      backgroundImage: String(reader.result || ''),
                      backgroundOverlayOpacity: selectedElement.props.backgroundOverlayOpacity ?? 0.35,
                    });
                  };
                  reader.readAsDataURL(file);
                  e.target.value = '';
                }}
              />
              <input
                ref={elBgVidRef}
                type="file"
                accept="video/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    updateElProps({
                      backgroundVideo: String(reader.result || ''),
                      backgroundOverlayOpacity: selectedElement.props.backgroundOverlayOpacity ?? 0.35,
                    });
                  };
                  reader.readAsDataURL(file);
                  e.target.value = '';
                }}
              />
              <input
                ref={elBgAudRef}
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    updateElProps({ backgroundAudio: String(reader.result || '') });
                  };
                  reader.readAsDataURL(file);
                  e.target.value = '';
                }}
              />

              {/* AI Generate Background Image for this Element */}
              {onGenerateElementBgImage && (
                <div className="flex gap-1.5">
                  <input
                    value={bgAiPrompt}
                    onChange={(e) => setBgAiPrompt(e.target.value)}
                    placeholder="AI BG image prompt (e.g. neon galaxy)..."
                    className="flex-1 min-w-0 px-2 py-1.5 rounded-lg bg-[#11172A] border border-[#1E2744] text-[11px] text-white placeholder:text-slate-500 outline-none focus:border-cyan-400"
                  />
                  <button
                    type="button"
                    disabled={generatingBg || !bgAiPrompt.trim()}
                    onClick={async () => {
                      if (!bgAiPrompt.trim() || generatingBg) return;
                      setGeneratingBg(true);
                      try {
                        await onGenerateElementBgImage(
                          selectedFrame.id,
                          selectedElement.id,
                          bgAiPrompt.trim()
                        );
                        setBgAiPrompt('');
                      } finally {
                        setGeneratingBg(false);
                      }
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-violet-600 to-cyan-500 text-white text-[11px] font-semibold flex items-center gap-1 disabled:opacity-50"
                  >
                    {generatingBg ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Sparkles className="w-3 h-3" />
                    )}
                    <span>Gen</span>
                  </button>
                </div>
              )}

              {/* Upload Buttons */}
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => elBgImgRef.current?.click()}
                  className={`py-1.5 px-1.5 rounded-lg border text-[10px] font-medium flex items-center justify-center gap-1 ${
                    selectedElement.props.backgroundImage
                      ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                      : 'bg-[#11172A] border-[#1E2744] text-slate-300 hover:border-violet-400/50'
                  }`}
                >
                  <ImageIcon className="w-3 h-3" />
                  <span>Image</span>
                </button>
                <button
                  type="button"
                  onClick={() => elBgVidRef.current?.click()}
                  className={`py-1.5 px-1.5 rounded-lg border text-[10px] font-medium flex items-center justify-center gap-1 ${
                    selectedElement.props.backgroundVideo
                      ? 'bg-fuchsia-500/20 border-fuchsia-400/50 text-fuchsia-200'
                      : 'bg-[#11172A] border-[#1E2744] text-slate-300 hover:border-violet-400/50'
                  }`}
                >
                  <Video className="w-3 h-3" />
                  <span>Video</span>
                </button>
                <button
                  type="button"
                  onClick={() => elBgAudRef.current?.click()}
                  className={`py-1.5 px-1.5 rounded-lg border text-[10px] font-medium flex items-center justify-center gap-1 ${
                    selectedElement.props.backgroundAudio
                      ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                      : 'bg-[#11172A] border-[#1E2744] text-slate-300 hover:border-violet-400/50'
                  }`}
                >
                  <Music className="w-3 h-3" />
                  <span>Audio</span>
                </button>
              </div>

              {(selectedElement.props.backgroundImage || selectedElement.props.backgroundVideo) && (
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-slate-400 whitespace-nowrap">BG Dim</span>
                  <input
                    type="range"
                    min={0}
                    max={85}
                    value={Math.round((selectedElement.props.backgroundOverlayOpacity ?? 0.35) * 100)}
                    onChange={(e) =>
                      updateElProps({ backgroundOverlayOpacity: Number(e.target.value) / 100 })
                    }
                    className="flex-1 accent-cyan-400"
                  />
                  <span className="text-[10px] font-mono text-slate-300 w-8 text-right">
                    {Math.round((selectedElement.props.backgroundOverlayOpacity ?? 0.35) * 100)}%
                  </span>
                </div>
              )}

              {/* Clickable Link URL */}
              <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#11172A] border border-[#1E2744] focus-within:border-cyan-400">
                <Link2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <input
                  value={selectedElement.props.linkUrl || ''}
                  onChange={(e) => updateElProps({ linkUrl: e.target.value })}
                  placeholder="Link URL (https://...)"
                  className="w-full bg-transparent text-[11px] text-cyan-100 placeholder:text-slate-500 outline-none"
                />
              </div>
            </div>

            {/* Corner Radius & Individual Corners */}
            <div className="space-y-2.5 pb-3.5 border-b border-white/8">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-200">Corner Radius</span>
                <button
                  type="button"
                  onClick={() =>
                    updateElStyle({ useIndividualRadius: !selectedElement.style.useIndividualRadius })
                  }
                  className={`text-[11px] px-2 py-0.5 rounded ${
                    selectedElement.style.useIndividualRadius
                      ? 'bg-violet-600 text-white'
                      : 'bg-white/5 text-slate-400 hover:text-white'
                  }`}
                >
                  Individual
                </button>
              </div>

              {!selectedElement.style.useIndividualRadius ? (
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min={0}
                    max={64}
                    value={selectedElement.style.borderRadius}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      updateElStyle({ borderRadius: v, corners: { tl: v, tr: v, bl: v, br: v } });
                    }}
                    className="flex-1 accent-violet-500"
                  />
                  <span className="text-xs font-mono tabular-nums text-slate-300 w-10 text-right">
                    {selectedElement.style.borderRadius}px
                  </span>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="grid grid-cols-5 gap-1">
                    {(
                      [
                        { label: 'Leaf', tl: 26, tr: 4, br: 26, bl: 4 },
                        { label: 'Ticket', tl: 22, tr: 22, br: 0, bl: 0 },
                        { label: 'Drop', tl: 26, tr: 26, br: 26, bl: 4 },
                        { label: 'Pill', tl: 40, tr: 40, br: 40, bl: 40 },
                        { label: 'Sharp', tl: 0, tr: 0, br: 0, bl: 0 },
                      ] as const
                    ).map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() =>
                          updateElStyle({
                            useIndividualRadius: true,
                            corners: {
                              tl: preset.tl,
                              tr: preset.tr,
                              br: preset.br,
                              bl: preset.bl,
                            },
                          })
                        }
                        className="py-1 rounded bg-[#11172A] hover:bg-violet-600/30 border border-[#1E2744] text-[10px] font-medium text-slate-200"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        ['TL ⌜', 'tl'],
                        ['TR ⌝', 'tr'],
                        ['BL ⌞', 'bl'],
                        ['BR ⌟', 'br'],
                      ] as const
                    ).map(([lbl, key]) => {
                      const val = selectedElement.style.corners[key];
                      const updateCorner = (nextVal: number) =>
                        updateElStyle({
                          useIndividualRadius: true,
                          corners: {
                            ...selectedElement.style.corners,
                            [key]: Math.max(0, Math.min(120, nextVal)),
                          },
                        });
                      return (
                        <div
                          key={key}
                          className="p-2 rounded-lg bg-[#11172A] border border-[#1E2744] space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[10px] font-mono text-slate-300">{lbl}</span>
                            <div className="flex items-center gap-0.5">
                              <input
                                type="number"
                                min={0}
                                max={120}
                                value={val}
                                aria-label={`${lbl} corner radius`}
                                onChange={(e) => updateCorner(Number(e.target.value) || 0)}
                                className="w-11 bg-[#0B1020] border border-[#243054] rounded px-1 py-0.5 text-[11px] font-mono tabular-nums text-white outline-none text-right focus:border-violet-400"
                              />
                              <span className="text-[9px] text-slate-500">px</span>
                            </div>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={80}
                            value={Math.min(80, val)}
                            aria-label={`${lbl} corner curve slider`}
                            onChange={(e) => updateCorner(Number(e.target.value))}
                            className="w-full h-1.5 accent-violet-500 cursor-pointer"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Dedicated Shape Color / Thickness / Opacity (strictly separate from Box Background) */}
            {(Boolean(selectedElement.props.customShapePath) ||
              [
                'triangle',
                'diamond',
                'pentagon',
                'polygon',
                'octagon',
                'star',
                'starburst',
                'heart',
                'shield',
                'lightning',
                'arch',
                'blob',
                'cross',
                'half-circle',
                'wave',
                'arrow',
                'arrow-left',
                'arrow-double',
                'speech-bubble',
                'ribbon',
              ].includes(selectedElement.type)) && (
              <div className="space-y-2.5 pb-3.5 border-b border-white/8 p-2.5 rounded-xl bg-violet-500/8 border border-violet-500/25">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-violet-200">Shape Color &amp; Stroke</span>
                  <button
                    type="button"
                    onClick={() =>
                      updateElStyle({
                        shapeFillType: selectedElement.style.shapeFillType === 'none' ? 'solid' : 'none',
                      })
                    }
                    className="text-[10px] px-1.5 py-0.5 rounded bg-white/8 hover:bg-white/15 text-slate-200 cursor-pointer"
                  >
                    {selectedElement.style.shapeFillType === 'none' ? 'Fill Off' : 'Fill On'}
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={
                      (selectedElement.style.shapeColor || '#7C3AED').startsWith('#')
                        ? (selectedElement.style.shapeColor || '#7C3AED').slice(0, 7)
                        : '#7C3AED'
                    }
                    onChange={(e) =>
                      updateElStyle({ shapeFillType: 'solid', shapeColor: e.target.value })
                    }
                    className="w-8 h-8 rounded-lg bg-transparent cursor-pointer border-0"
                    title="Shape Color (changes ONLY the shape)"
                  />
                  <input
                    value={selectedElement.style.shapeColor || '#7C3AED'}
                    onChange={(e) =>
                      updateElStyle({ shapeFillType: 'solid', shapeColor: e.target.value })
                    }
                    className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#0D1326] border border-[#243054] text-xs font-mono text-white outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-slate-300">Thickness (Stroke)</span>
                    <span className="font-mono text-cyan-300">{selectedElement.style.shapeStrokeWidth ?? 0}px</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min={0}
                      max={20}
                      step={0.5}
                      value={selectedElement.style.shapeStrokeWidth ?? 0}
                      onChange={(e) => updateElStyle({ shapeStrokeWidth: Number(e.target.value) })}
                      className="flex-1 accent-cyan-400 cursor-pointer"
                    />
                    <input
                      type="color"
                      value={
                        (selectedElement.style.shapeStrokeColor || '#FFFFFF').startsWith('#')
                          ? (selectedElement.style.shapeStrokeColor || '#FFFFFF').slice(0, 7)
                          : '#FFFFFF'
                      }
                      onChange={(e) => updateElStyle({ shapeStrokeColor: e.target.value })}
                      className="w-6 h-6 rounded bg-transparent cursor-pointer border-0"
                      title="Shape Stroke Color"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-slate-300">Shape Opacity</span>
                    <span className="font-mono text-cyan-300">
                      {Math.round((selectedElement.style.shapeOpacity ?? 1) * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round((selectedElement.style.shapeOpacity ?? 1) * 100)}
                    onChange={(e) => updateElStyle({ shapeOpacity: Number(e.target.value) / 100 })}
                    className="w-full accent-violet-400 cursor-pointer"
                  />
                </div>
              </div>
            )}

            {/* Live RGB Color, Glow & 120+ Visual Effects */}
            <div className="space-y-2 pb-3.5 border-b border-white/8">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-amber-200 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  Live Glow &amp; Effects
                </span>
                <button
                  type="button"
                  onClick={() =>
                    updateElStyle({
                      liveRgbGlow: !selectedElement.style.liveRgbGlow,
                      glowIntensity: !selectedElement.style.liveRgbGlow ? Math.max(18, selectedElement.style.glowIntensity || 20) : selectedElement.style.glowIntensity,
                    })
                  }
                  className={`text-[9.5px] px-2 py-0.5 rounded font-bold cursor-pointer ${
                    selectedElement.style.liveRgbGlow
                      ? 'bg-gradient-to-r from-pink-500 via-violet-500 to-cyan-400 text-white'
                      : 'bg-white/8 text-slate-300 hover:text-white'
                  }`}
                >
                  {selectedElement.style.liveRgbGlow ? 'RGB Live ON' : 'RGB Live'}
                </button>
              </div>

              {/* RGB Sliders bound to Shape Color (for shapes) or Box BG (for boxes) */}
              {(() => {
                const isShapeEl =
                  Boolean(selectedElement.props.customShapePath) ||
                  ['triangle', 'diamond', 'pentagon', 'polygon', 'octagon', 'star', 'starburst', 'heart', 'shield', 'lightning', 'arch', 'blob', 'cross', 'half-circle', 'wave', 'arrow', 'arrow-left', 'arrow-double', 'speech-bubble', 'ribbon'].includes(selectedElement.type);
                const activeHex = isShapeEl
                  ? selectedElement.style.shapeColor || '#7C3AED'
                  : selectedElement.style.backgroundColor || '#6D4AFF';
                const rgb = hexToRgb(activeHex);
                return (
                  <div className="p-2 rounded-lg bg-[#0E1427] border border-white/8 space-y-1">
                    <div className="flex items-center justify-between text-[9px] text-slate-400">
                      <span>{isShapeEl ? 'Shape RGB' : 'Fill RGB'}</span>
                      <span className="font-mono text-cyan-300">{activeHex.toUpperCase()}</span>
                    </div>
                    {(['r', 'g', 'b'] as const).map((ch) => (
                      <div key={ch} className="flex items-center gap-1.5 text-[9px]">
                        <span className={`w-2.5 font-bold uppercase ${ch === 'r' ? 'text-rose-400' : ch === 'g' ? 'text-emerald-400' : 'text-sky-400'}`}>
                          {ch}
                        </span>
                        <input
                          type="range"
                          min={0}
                          max={255}
                          value={rgb[ch]}
                          onChange={(e) => {
                            const next = { ...rgb, [ch]: Number(e.target.value) };
                            const hex = rgbToHex(next.r, next.g, next.b);
                            updateElStyle(
                              isShapeEl
                                ? { shapeFillType: 'solid', shapeColor: hex }
                                : { fillType: 'solid', backgroundColor: hex }
                            );
                          }}
                          className="flex-1 h-1 accent-cyan-400 cursor-pointer"
                        />
                        <span className="w-6 text-right font-mono text-slate-400">{rgb[ch]}</span>
                      </div>
                    ))}
                  </div>
                );
              })()}

              {/* Glow Controls */}
              <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                <label className="p-1.5 rounded-lg bg-[#11172A] border border-white/8 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-300">Glow</span>
                    <input
                      type="color"
                      value={(selectedElement.style.glowColor || '#22D3EE').slice(0, 7)}
                      onChange={(e) =>
                        updateElStyle({
                          glowColor: e.target.value,
                          glowIntensity: Math.max(12, selectedElement.style.glowIntensity || 18),
                        })
                      }
                      className="w-4 h-4 rounded border-0 bg-transparent cursor-pointer"
                    />
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={48}
                    value={selectedElement.style.glowIntensity ?? 0}
                    onChange={(e) => updateElStyle({ glowIntensity: Number(e.target.value) })}
                    className="w-full h-1 accent-cyan-400 cursor-pointer"
                  />
                </label>
                <label className="p-1.5 rounded-lg bg-[#11172A] border border-white/8 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-300">Outline Glow</span>
                    <input
                      type="color"
                      value={(selectedElement.style.outlineGlowColor || '#A855F7').slice(0, 7)}
                      onChange={(e) =>
                        updateElStyle({
                          outlineGlowColor: e.target.value,
                          outlineGlowIntensity: Math.max(10, selectedElement.style.outlineGlowIntensity || 16),
                        })
                      }
                      className="w-4 h-4 rounded border-0 bg-transparent cursor-pointer"
                    />
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={48}
                    value={selectedElement.style.outlineGlowIntensity ?? 0}
                    onChange={(e) => updateElStyle({ outlineGlowIntensity: Number(e.target.value) })}
                    className="w-full h-1 accent-violet-400 cursor-pointer"
                  />
                </label>
                <label className="p-1.5 rounded-lg bg-[#11172A] border border-white/8 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-300">BG Glow</span>
                    <input
                      type="color"
                      value={(selectedElement.style.bgGlowColor || '#EC4899').slice(0, 7)}
                      onChange={(e) =>
                        updateElStyle({
                          bgGlowColor: e.target.value,
                          bgGlowIntensity: Math.max(16, selectedElement.style.bgGlowIntensity || 24),
                        })
                      }
                      className="w-4 h-4 rounded border-0 bg-transparent cursor-pointer"
                    />
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={60}
                    value={selectedElement.style.bgGlowIntensity ?? 0}
                    onChange={(e) => updateElStyle({ bgGlowIntensity: Number(e.target.value) })}
                    className="w-full h-1 accent-pink-400 cursor-pointer"
                  />
                </label>
                <label className="p-1.5 rounded-lg bg-[#11172A] border border-white/8 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-300">Shadow</span>
                    <input
                      type="color"
                      value={(selectedElement.style.shadowColor || '#000000').startsWith('#') ? (selectedElement.style.shadowColor || '#000000').slice(0, 7) : '#000000'}
                      onChange={(e) =>
                        updateElStyle({
                          shadowColor: e.target.value,
                          shadowBlur: Math.max(10, selectedElement.style.shadowBlur || 16),
                        })
                      }
                      className="w-4 h-4 rounded border-0 bg-transparent cursor-pointer"
                    />
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={60}
                    value={selectedElement.style.shadowBlur ?? 0}
                    onChange={(e) => updateElStyle({ shadowBlur: Number(e.target.value) })}
                    className="w-full h-1 accent-slate-300 cursor-pointer"
                  />
                </label>
              </div>

              <button
                type="button"
                onClick={() => setShowEffectsCatalog((v) => !v)}
                className="w-full py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-[10px] font-bold text-amber-100 cursor-pointer"
              >
                {showEffectsCatalog ? 'Hide Glow & Effects Library' : `Browse ${LIVE_GLOW_EFFECTS.length} Glow + ${VISUAL_EFFECTS_CATALOG.length} Effects`}
              </button>

              {showEffectsCatalog && (
                <div className="space-y-2 p-2 rounded-xl bg-[#090E1C] border border-white/10 max-h-56 overflow-y-auto">
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      onClick={() => setEffectsTab('glow')}
                      className={`py-1 rounded text-[9.5px] font-semibold cursor-pointer ${effectsTab === 'glow' ? 'bg-amber-500/30 text-amber-100' : 'bg-white/5 text-slate-400'}`}
                    >
                      Live Glow ({LIVE_GLOW_EFFECTS.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setEffectsTab('fx')}
                      className={`py-1 rounded text-[9.5px] font-semibold cursor-pointer ${effectsTab === 'fx' ? 'bg-violet-500/30 text-violet-100' : 'bg-white/5 text-slate-400'}`}
                    >
                      Effects ({VISUAL_EFFECTS_CATALOG.length})
                    </button>
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {effectsTab === 'glow'
                      ? LIVE_GLOW_EFFECTS.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            title={p.name}
                            onClick={() => updateElStyle(applyLiveGlowToStyle(selectedElement.style, p))}
                            className={`h-7 rounded border border-white/15 hover:scale-105 transition-transform cursor-pointer ${p.liveRgb ? 'dx-live-rgb-box' : ''}`}
                            style={{ background: p.previewBg }}
                          />
                        ))
                      : VISUAL_EFFECTS_CATALOG.map((fx) => (
                          <button
                            key={fx.id}
                            type="button"
                            title={fx.name}
                            onClick={() => updateElStyle(applyVisualEffectToStyle(selectedElement.style, fx))}
                            className="p-1 rounded bg-slate-900 border border-white/10 hover:border-violet-400 text-[8px] text-slate-300 truncate cursor-pointer"
                            style={{ boxShadow: fx.previewCss }}
                          >
                            {fx.name.split(' ')[0]}
                          </button>
                        ))}
                  </div>
                </div>
              )}
            </div>

            {/* Advanced Color & Gradient Generator (Container Box Background) */}
            <div className="space-y-2.5 pb-3.5 border-b border-white/8">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-200">Box Background Fill</span>
                <select
                  value={selectedElement.style.fillType}
                  onChange={(e) =>
                    updateElStyle({
                      fillType: e.target.value as DesignElement['style']['fillType'],
                    })
                  }
                  className="bg-[#11172A] border border-[#1E2744] rounded-md px-2 py-1 text-[11px] text-slate-200 outline-none"
                >
                  <option value="solid">Solid</option>
                  <option value="linear-gradient">Linear Gradient</option>
                  <option value="radial-gradient">Radial Gradient</option>
                  <option value="none">Transparent</option>
                </select>
              </div>

              {selectedElement.style.fillType === 'solid' && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={
                        selectedElement.style.backgroundColor.startsWith('#')
                          ? selectedElement.style.backgroundColor
                          : '#161D33'
                      }
                      onChange={(e) => updateElStyle({ backgroundColor: e.target.value })}
                      className="w-8 h-8 rounded-lg bg-transparent cursor-pointer border-0"
                    />
                    <input
                      value={selectedElement.style.backgroundColor}
                      onChange={(e) => updateElStyle({ backgroundColor: e.target.value })}
                      className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#11172A] border border-[#1E2744] text-xs font-mono text-slate-200 outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const hex = selectedElement.style.backgroundColor.startsWith('#')
                          ? selectedElement.style.backgroundColor.toUpperCase()
                          : '#6D4AFF';
                        setSavedColors(
                          saveCustomColor({
                            id: `col_${Date.now()}`,
                            name: hex,
                            value: hex,
                            createdAt: new Date().toISOString(),
                          })
                        );
                      }}
                      title="Save custom color"
                      className="px-2 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/40 text-[10px] font-bold text-emerald-200 shrink-0"
                    >
                      Save
                    </button>
                  </div>
                  {savedColors.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {savedColors.map((sc) => (
                        <button
                          key={sc.id}
                          type="button"
                          onClick={() => updateElStyle({ fillType: 'solid', backgroundColor: sc.value })}
                          title={`Saved: ${sc.name}`}
                          style={{ backgroundColor: sc.value }}
                          className="w-5 h-5 rounded border border-white/25 hover:scale-110 transition-transform"
                        />
                      ))}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto">
                    {Object.keys(COLOR_PALETTES).map((grp) => (
                      <button
                        key={grp}
                        type="button"
                        onClick={() => setPaletteGroup(grp)}
                        className={`px-1.5 py-0.5 rounded text-[9px] font-medium ${
                          paletteGroup === grp
                            ? 'bg-violet-600 text-white'
                            : 'bg-white/5 text-slate-400 hover:text-white'
                        }`}
                      >
                        {grp}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-8 gap-1">
                    {(COLOR_PALETTES[paletteGroup] || COLOR_FAMILIES[0].colors).map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => updateElStyle({ fillType: 'solid', backgroundColor: hex })}
                        title={hex}
                        style={{ backgroundColor: hex }}
                        className="h-5 rounded border border-white/15 hover:scale-110 transition-transform"
                      />
                    ))}
                  </div>
                </div>
              )}

              {(selectedElement.style.fillType === 'linear-gradient' ||
                selectedElement.style.fillType === 'radial-gradient') && (
                <div className="grid grid-cols-4 gap-1.5">
                  {GRADIENT_PRESETS.map((g) => (
                    <button
                      key={g.name}
                      type="button"
                      title={g.name}
                      onClick={() => updateElStyle({ fillType: g.type, gradient: g.value })}
                      style={{ background: g.value }}
                      className="h-8 rounded-lg border border-white/15 hover:scale-105 transition-transform"
                    />
                  ))}
                </div>
              )}

              {/* Stroke Controls */}
              <div className="grid grid-cols-3 gap-1.5 pt-1">
                <label className="flex items-center gap-1 px-2 py-1 rounded-lg bg-[#11172A] border border-[#1E2744]">
                  <span className="text-[10px] text-slate-400">Bdr</span>
                  <input
                    type="number"
                    min={0}
                    max={12}
                    value={selectedElement.style.borderWidth}
                    onChange={(e) => updateElStyle({ borderWidth: Number(e.target.value) })}
                    className="w-full bg-transparent text-xs font-mono text-white text-right outline-none"
                  />
                </label>
                <select
                  value={selectedElement.style.borderStyle}
                  onChange={(e) =>
                    updateElStyle({
                      borderStyle: e.target.value as DesignElement['style']['borderStyle'],
                    })
                  }
                  className="px-1.5 py-1 rounded-lg bg-[#11172A] border border-[#1E2744] text-[11px] text-slate-200 outline-none"
                >
                  <option value="solid">Solid</option>
                  <option value="dashed">Dashed</option>
                  <option value="dotted">Dotted</option>
                </select>
                <input
                  type="color"
                  value={
                    selectedElement.style.borderColor.startsWith('#')
                      ? selectedElement.style.borderColor
                      : '#6D4AFF'
                  }
                  onChange={(e) => updateElStyle({ borderColor: e.target.value })}
                  className="w-full h-7 rounded-lg bg-transparent cursor-pointer"
                />
              </div>
            </div>

            {/* Typography (876+ Google & Tamil Fonts incl. 3D, Neon, Video-Text) */}
            {(() => {
              const allFonts876 = getAllFontEntries();
              const fontCats = Array.from(new Set(allFonts876.map((f) => f.category)));
              return (
            <div className="space-y-2.5 pb-3.5 border-b border-white/8">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-200">Typography</span>
                <span className="text-[10px] text-cyan-300">{allFonts876.length}+ Fonts</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {(['All', ...fontCats.slice(0, 10)] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setFontCategoryFilter(cat);
                      if (cat !== 'All') {
                        allFonts876
                          .filter((f) => f.category === cat)
                          .slice(0, 12)
                          .forEach((f) => loadFontSafely(f.family));
                      }
                    }}
                    className={`px-1.5 py-0.5 rounded text-[9px] font-semibold border ${
                      fontCategoryFilter === cat
                        ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100'
                        : 'bg-[#11172A] border-[#1E2744] text-slate-400 hover:text-white'
                    }`}
                  >
                    {cat.split(' ')[0]}
                  </button>
                ))}
              </div>
              <select
                value={selectedElement.style.fontFamily}
                onChange={(e) => {
                  const fam = e.target.value;
                  loadFontSafely(fam);
                  recordRecentFont(fam);
                  ensureGoogleFontLoaded(fam);
                  updateElStyle({ fontFamily: fam });
                }}
                style={{ fontFamily: `'${selectedElement.style.fontFamily}', sans-serif` }}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[#11172A] border border-[#1E2744] text-xs text-white outline-none"
              >
                {(fontCategoryFilter === 'All' ? fontCats : [fontCategoryFilter]).map((cat) => (
                  <optgroup key={cat} label={cat} className="bg-[#0B0F1C] text-slate-400">
                    {allFonts876.filter((f) => f.category === cat).map((f) => (
                      <option key={`${cat}_${f.family}`} value={f.family} className="text-white bg-[#11172A]">
                        {f.family} {f.previewTag ? `(${f.previewTag})` : ''}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <div className="grid grid-cols-3 gap-1.5">
                <label className="flex items-center gap-1 px-2 py-1 rounded-lg bg-[#11172A] border border-[#1E2744]">
                  <span className="text-[10px] text-slate-400">Sz</span>
                  <input
                    type="number"
                    min={10}
                    max={96}
                    value={selectedElement.style.fontSize}
                    onChange={(e) => updateElStyle({ fontSize: Number(e.target.value) })}
                    className="w-full bg-transparent text-xs font-mono text-white text-right outline-none"
                  />
                </label>
                <select
                  value={selectedElement.style.fontWeight}
                  onChange={(e) => updateElStyle({ fontWeight: Number(e.target.value) })}
                  className="px-1.5 py-1 rounded-lg bg-[#11172A] border border-[#1E2744] text-[11px] text-slate-200 outline-none"
                >
                  <option value={400}>Reg</option>
                  <option value={500}>Med</option>
                  <option value={600}>Semi</option>
                  <option value={700}>Bold</option>
                  <option value={800}>Extra</option>
                </select>
                <input
                  type="color"
                  value={selectedElement.style.color.startsWith('#') ? selectedElement.style.color : '#FFFFFF'}
                  onChange={(e) => updateElStyle({ color: e.target.value })}
                  className="w-full h-7 rounded-lg bg-transparent cursor-pointer"
                />
              </div>
              <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#11172A] border border-[#1E2744]">
                {(
                  [
                    ['left', AlignLeft],
                    ['center', AlignCenter],
                    ['right', AlignRight],
                  ] as const
                ).map(([al, Icon]) => (
                  <button
                    key={al}
                    type="button"
                    onClick={() => updateElStyle({ textAlign: al })}
                    className={`py-1 rounded flex items-center justify-center ${
                      selectedElement.style.textAlign === al
                        ? 'bg-violet-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </button>
                ))}
              </div>
            </div>
              );
            })()}

            {/* Text Glow, Text Design & Media ON Text (Image/Video Clipped Inside Letters) */}
            <div className="space-y-2.5 pb-3.5 border-b border-white/8">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-cyan-200">
                  Text Glow &amp; Design (On Text)
                </span>
                <button
                  type="button"
                  onClick={() =>
                    updateElStyle({
                      textTransform:
                        selectedElement.style.textTransform === 'uppercase' ? 'none' : 'uppercase',
                    })
                  }
                  className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                    selectedElement.style.textTransform === 'uppercase'
                      ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100'
                      : 'bg-[#11172A] border-[#1E2744] text-slate-400 hover:text-white'
                  }`}
                >
                  AA
                </button>
              </div>

              <input
                ref={elTextImgRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    onUpdateElement(
                      selectedFrame.id,
                      selectedElement.id,
                      {
                        style: { ...selectedElement.style, textFillMode: 'image' },
                        props: { ...selectedElement.props, textImageSrc: String(reader.result || '') },
                      },
                      true
                    );
                  };
                  reader.readAsDataURL(file);
                  e.target.value = '';
                }}
              />
              <input
                ref={elTextVidRef}
                type="file"
                accept="video/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    onUpdateElement(
                      selectedFrame.id,
                      selectedElement.id,
                      {
                        style: { ...selectedElement.style, textFillMode: 'video' },
                        props: { ...selectedElement.props, textVideoSrc: String(reader.result || '') },
                      },
                      true
                    );
                  };
                  reader.readAsDataURL(file);
                  e.target.value = '';
                }}
              />

              {/* Text Glow Presets + Spread */}
              <div className="space-y-1.5">
                <div className="grid grid-cols-5 gap-1">
                  {[
                    { label: 'Off', color: '#22D3EE', val: 0 },
                    { label: 'Cyan', color: '#22D3EE', val: 14 },
                    { label: 'Violet', color: '#8B5CF6', val: 16 },
                    { label: 'Gold', color: '#FACC15', val: 14 },
                    { label: 'Rose', color: '#F43F5E', val: 16 },
                  ].map((g) => (
                    <button
                      key={g.label}
                      type="button"
                      onClick={() =>
                        updateElStyle({ textGlowColor: g.color, textGlowIntensity: g.val })
                      }
                      className={`py-1 rounded text-[10px] font-semibold border ${
                        (selectedElement.style.textGlowIntensity ?? 0) === g.val &&
                        (g.val === 0 || selectedElement.style.textGlowColor === g.color)
                          ? 'bg-cyan-500/25 border-cyan-400 text-white'
                          : 'bg-[#11172A] border-[#1E2744] text-slate-300'
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={selectedElement.style.textGlowColor || '#22D3EE'}
                    onChange={(e) =>
                      updateElStyle({
                        textGlowColor: e.target.value,
                        textGlowIntensity: selectedElement.style.textGlowIntensity || 14,
                      })
                    }
                    className="w-6 h-6 rounded bg-transparent cursor-pointer shrink-0"
                  />
                  <input
                    type="range"
                    min={0}
                    max={36}
                    value={selectedElement.style.textGlowIntensity ?? 0}
                    onChange={(e) =>
                      updateElStyle({
                        textGlowColor: selectedElement.style.textGlowColor || '#22D3EE',
                        textGlowIntensity: Number(e.target.value),
                      })
                    }
                    className="flex-1 accent-cyan-400"
                  />
                  <span className="text-[10px] font-mono text-cyan-200 w-8 text-right">
                    {selectedElement.style.textGlowIntensity ?? 0}px
                  </span>
                </div>
              </div>

              {/* Text Fill Mode: Solid / Gradient / Img ON Text / Vid ON Text */}
              <div className="grid grid-cols-4 gap-1">
                {(
                  [
                    ['solid', 'Solid'],
                    ['gradient', 'Gradient'],
                    ['image', 'Img Text'],
                    ['video', 'Vid Text'],
                  ] as const
                ).map(([mode, lbl]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => {
                      if (mode === 'image' && !selectedElement.props.textImageSrc) {
                        onUpdateElement(
                          selectedFrame.id,
                          selectedElement.id,
                          {
                            style: { ...selectedElement.style, textFillMode: 'image' },
                            props: { ...selectedElement.props, textImageSrc: STUDIO_ASSETS.heroGlass },
                          },
                          true
                        );
                      } else if (mode === 'video' && !selectedElement.props.textVideoSrc) {
                        onUpdateElement(
                          selectedFrame.id,
                          selectedElement.id,
                          {
                            style: { ...selectedElement.style, textFillMode: 'video' },
                            props: { ...selectedElement.props, textVideoSrc: SAMPLE_VIDEO_CLIPS[0].url },
                          },
                          true
                        );
                      } else {
                        updateElStyle({
                          textFillMode: mode,
                          ...(mode === 'gradient' && !selectedElement.style.textGradient
                            ? { textGradient: TEXT_GRADIENT_PRESETS[0].value }
                            : {}),
                        });
                      }
                    }}
                    className={`py-1 rounded text-[10px] font-semibold border ${
                      (selectedElement.style.textFillMode || 'solid') === mode
                        ? 'bg-violet-600/35 border-violet-400 text-white'
                        : 'bg-[#11172A] border-[#1E2744] text-slate-300'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>

              {selectedElement.style.textFillMode === 'gradient' && (
                <div className="grid grid-cols-6 gap-1">
                  {TEXT_GRADIENT_PRESETS.map((g) => (
                    <button
                      key={g.name}
                      type="button"
                      title={g.name}
                      onClick={() => updateElStyle({ textFillMode: 'gradient', textGradient: g.value })}
                      style={{ background: g.value }}
                      className="h-5 rounded border border-white/25 hover:scale-105 transition-transform"
                    />
                  ))}
                </div>
              )}

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => elTextImgRef.current?.click()}
                  className="py-1.5 px-2 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/35 text-[10px] font-semibold text-cyan-200 flex items-center justify-center gap-1"
                >
                  <ImageIcon className="w-3 h-3" />
                  <span>Img on Text</span>
                </button>
                <button
                  type="button"
                  onClick={() => elTextVidRef.current?.click()}
                  className="py-1.5 px-2 rounded-lg bg-fuchsia-500/15 hover:bg-fuchsia-500/25 border border-fuchsia-400/35 text-[10px] font-semibold text-fuchsia-200 flex items-center justify-center gap-1"
                >
                  <Video className="w-3 h-3" />
                  <span>Vid on Text</span>
                </button>
              </div>

              {/* Text Outline Stroke */}
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-slate-400">Stroke</span>
                <input
                  type="color"
                  value={selectedElement.style.textStrokeColor || '#0F172A'}
                  onChange={(e) =>
                    updateElStyle({
                      textStrokeColor: e.target.value,
                      textStrokeWidth: selectedElement.style.textStrokeWidth || 1,
                    })
                  }
                  className="w-6 h-6 rounded bg-transparent cursor-pointer shrink-0"
                />
                <input
                  type="range"
                  min={0}
                  max={4}
                  step={0.5}
                  value={selectedElement.style.textStrokeWidth ?? 0}
                  onChange={(e) => updateElStyle({ textStrokeWidth: Number(e.target.value) })}
                  className="flex-1 accent-violet-400"
                />
                <span className="text-[10px] font-mono text-slate-300 w-7 text-right">
                  {selectedElement.style.textStrokeWidth ?? 0}px
                </span>
              </div>
            </div>

            {/* Effects: Glassmorphism, Neumorphism, Shadow, Blur */}
            <div className="space-y-2.5 pb-3.5 border-b border-white/8">
              <div className="text-xs font-semibold text-slate-200">Effects & Surfaces</div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    updateElStyle({
                      glassmorphism: !selectedElement.style.glassmorphism,
                      backdropBlur: !selectedElement.style.glassmorphism ? 14 : 0,
                      backgroundColor: !selectedElement.style.glassmorphism
                        ? 'rgba(20, 27, 48, 0.55)'
                        : '#161D33',
                    })
                  }
                  className={`py-1.5 rounded-lg text-xs font-medium border ${
                    selectedElement.style.glassmorphism
                      ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                      : 'bg-[#11172A] border-[#1E2744] text-slate-300'
                  }`}
                >
                  Glassmorphism
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateElStyle({ neumorphism: !selectedElement.style.neumorphism })
                  }
                  className={`py-1.5 rounded-lg text-xs font-medium border ${
                    selectedElement.style.neumorphism
                      ? 'bg-violet-600/25 border-violet-400/50 text-violet-200'
                      : 'bg-[#11172A] border-[#1E2744] text-slate-300'
                  }`}
                >
                  Neumorphism
                </button>
              </div>
              <select
                value={selectedElement.style.shadow}
                onChange={(e) => updateElStyle({ shadow: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[#11172A] border border-[#1E2744] text-xs text-slate-200 outline-none"
              >
                <option value="none">No Drop Shadow</option>
                <option value="0 10px 25px -5px rgba(0, 0, 0, 0.55)">Soft Elevation</option>
                <option value="0 14px 36px -6px rgba(109, 74, 255, 0.45)">Violet Glow</option>
                <option value="0 14px 36px -6px rgba(34, 211, 238, 0.4)">Cyan Glow</option>
                <option value="0 24px 60px rgba(0, 0, 0, 0.72)">Deep Floating</option>
              </select>
              <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                <span>Layer Blur</span>
                <input
                  type="range"
                  min={0}
                  max={20}
                  value={selectedElement.style.blur}
                  onChange={(e) => updateElStyle({ blur: Number(e.target.value) })}
                  className="flex-1 accent-cyan-400"
                />
                <span className="font-mono tabular-nums w-8 text-right">{selectedElement.style.blur}px</span>
              </div>
            </div>

            {/* Animation Engine */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-200">Animation</span>
                <button
                  type="button"
                  onClick={onReplayAnimation}
                  className="flex items-center gap-1 px-2 py-0.5 rounded bg-violet-600/30 hover:bg-violet-600/50 text-[11px] text-violet-200"
                >
                  <Play className="w-2.5 h-2.5 fill-current" />
                  <span>Replay</span>
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <select
                  value={selectedElement.animation.entrance}
                  onChange={(e) => updateElAnim({ entrance: e.target.value as AnimationType })}
                  className="px-2 py-1.5 rounded-lg bg-[#11172A] border border-[#1E2744] text-xs text-slate-200 outline-none"
                >
                  <option value="none">No Entrance</option>
                  <option value="fadeIn">Fade In</option>
                  <option value="fadeOut">Fade Out</option>
                  <option value="slideUp">Slide Up</option>
                  <option value="slideLeft">Slide Left</option>
                  <option value="bounce">Bounce</option>
                  <option value="rotate">Rotate</option>
                  <option value="scale">Scale</option>
                  <option value="float">Float Loop</option>
                </select>
                <select
                  value={selectedElement.animation.hover}
                  onChange={(e) => updateElAnim({ hover: e.target.value as HoverAnimationType })}
                  className="px-2 py-1.5 rounded-lg bg-[#11172A] border border-[#1E2744] text-xs text-slate-200 outline-none"
                >
                  <option value="none">No Hover</option>
                  <option value="lift">Hover Lift</option>
                  <option value="scale">Hover Scale</option>
                  <option value="glow">Hover Glow</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[#11172A] border border-[#1E2744]">
                  <span className="text-[10px] text-slate-400">Dur(s)</span>
                  <input
                    type="number"
                    step={0.1}
                    min={0.1}
                    max={5}
                    value={selectedElement.animation.duration}
                    onChange={(e) => updateElAnim({ duration: Number(e.target.value) })}
                    className="w-full bg-transparent text-xs font-mono text-white text-right outline-none"
                  />
                </label>
                <label className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[#11172A] border border-[#1E2744]">
                  <span className="text-[10px] text-slate-400">Del(s)</span>
                  <input
                    type="number"
                    step={0.1}
                    min={0}
                    max={5}
                    value={selectedElement.animation.delay}
                    onChange={(e) => updateElAnim({ delay: Number(e.target.value) })}
                    className="w-full bg-transparent text-xs font-mono text-white text-right outline-none"
                  />
                </label>
              </div>
            </div>

            {/* Input Validation Rules & Custom JavaScript Script */}
            <div className="space-y-2.5 pt-3.5 border-t border-white/8">
              <div className="text-xs font-semibold text-amber-200">Input Validation Rules</div>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    ['any', 'Any'],
                    ['numbers', 'Numbers Only'],
                    ['text', 'Text Only'],
                    ['alphanumeric', 'Num + Text'],
                    ['email-at', 'Must have @'],
                    ['custom', 'Custom Symbol'],
                  ] as Array<[InputValidationMode, string]>
                ).map(([mode, lbl]) => {
                  const active = (selectedElement.props.inputValidation?.mode || 'any') === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() =>
                        updateElProps({
                          inputValidation: {
                            ...selectedElement.props.inputValidation,
                            mode,
                          },
                        })
                      }
                      className={`py-1 px-1 rounded-lg text-[10px] font-semibold border ${
                        active
                          ? 'bg-amber-500/25 border-amber-400 text-amber-100'
                          : 'bg-[#11172A] border-[#1E2744] text-slate-300'
                      }`}
                    >
                      {lbl}
                    </button>
                  );
                })}
              </div>
              {selectedElement.props.inputValidation?.mode === 'custom' && (
                <input
                  value={selectedElement.props.inputValidation.requiredChars || ''}
                  onChange={(e) =>
                    updateElProps({
                      inputValidation: {
                        ...selectedElement.props.inputValidation,
                        mode: 'custom',
                        requiredChars: e.target.value,
                      },
                    })
                  }
                  placeholder="Required characters e.g. @#$ or regex"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#11172A] border border-amber-400/35 text-xs text-white outline-none"
                />
              )}

              <div className="text-xs font-semibold text-emerald-200 pt-1">
                Interactive JS Script
              </div>
              <textarea
                rows={3}
                value={selectedElement.props.customScript || ''}
                onChange={(e) => updateElProps({ customScript: e.target.value })}
                placeholder="// Runs on click in Preview&#10;ctx.toast('Clicked ' + ctx.element.name);"
                className="w-full px-2.5 py-1.5 rounded-lg bg-[#080C17] border border-emerald-500/35 text-[11px] font-mono text-emerald-100 outline-none resize-y"
              />
            </div>
          </>
        )}

        {/* Frame Properties when Frame selected & no element selected */}
        {activeTab === 'design' && selectedFrame && !selectedElement && (
          <>
            <div className="space-y-2.5 pb-3.5 border-b border-white/8">
              <div className="text-xs font-semibold text-white">Frame Settings</div>
              <input
                value={selectedFrame.name}
                onChange={(e) => onUpdateFrame(selectedFrame.id, { name: e.target.value }, true)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[#11172A] border border-[#1E2744] text-xs font-medium text-white outline-none focus:border-violet-500"
              />
              <select
                value={selectedFrame.device}
                onChange={(e) => {
                  const dev = e.target.value as DeviceType;
                  const preset = DEVICE_PRESETS[dev];
                  onUpdateFrame(
                    selectedFrame.id,
                    {
                      device: dev,
                      width: preset.width,
                      height: preset.height,
                      borderRadius: preset.borderRadius,
                    },
                    true
                  );
                }}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[#11172A] border border-[#1E2744] text-xs text-slate-200 outline-none"
              >
                {(Object.keys(DEVICE_PRESETS) as DeviceType[]).map((dev) => (
                  <option key={dev} value={dev}>
                    {DEVICE_PRESETS[dev].label} ({DEVICE_PRESETS[dev].width}×{DEVICE_PRESETS[dev].height})
                  </option>
                ))}
              </select>

              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ['W', 'width'],
                    ['H', 'height'],
                    ['X', 'x'],
                    ['Y', 'y'],
                  ] as const
                ).map(([lbl, key]) => (
                  <label
                    key={key}
                    className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[#11172A] border border-[#1E2744]"
                  >
                    <span className="text-[11px] font-mono text-slate-400">{lbl}</span>
                    <input
                      type="number"
                      value={Math.round(selectedFrame[key])}
                      onChange={(e) =>
                        onUpdateFrame(selectedFrame.id, { [key]: Number(e.target.value) }, true)
                      }
                      className="w-full bg-transparent text-xs font-mono tabular-nums text-white text-right outline-none"
                    />
                  </label>
                ))}
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedFrame.clipContent}
                  onChange={(e) =>
                    onUpdateFrame(selectedFrame.id, { clipContent: e.target.checked }, true)
                  }
                  className="accent-violet-600"
                />
                <span>Clip content</span>
              </label>
            </div>

            {/* Responsive Auto Layout Engine */}
            <div className="space-y-2.5 pb-3.5 border-b border-white/8">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-white">Auto Layout (Responsive)</span>
                <input
                  type="checkbox"
                  checked={selectedFrame.autoLayout.enabled}
                  onChange={(e) =>
                    onUpdateFrame(
                      selectedFrame.id,
                      { autoLayout: { ...selectedFrame.autoLayout, enabled: e.target.checked } },
                      true
                    )
                  }
                  className="accent-violet-600"
                />
              </div>
              {selectedFrame.autoLayout.enabled && (
                <div className="space-y-2">
                  <div className="grid grid-cols-3 gap-1">
                    {(['flex-col', 'flex-row', 'grid'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() =>
                          onUpdateFrame(
                            selectedFrame.id,
                            { autoLayout: { ...selectedFrame.autoLayout, mode: m } },
                            true
                          )
                        }
                        className={`py-1 rounded text-[11px] font-medium ${
                          selectedFrame.autoLayout.mode === m
                            ? 'bg-violet-600 text-white'
                            : 'bg-[#11172A] text-slate-400'
                        }`}
                      >
                        {m === 'flex-col' ? 'Column' : m === 'flex-row' ? 'Row' : 'Grid'}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[#11172A] border border-[#1E2744]">
                      <span className="text-[10px] text-slate-400">Gap</span>
                      <input
                        type="number"
                        value={selectedFrame.autoLayout.gap}
                        onChange={(e) =>
                          onUpdateFrame(
                            selectedFrame.id,
                            { autoLayout: { ...selectedFrame.autoLayout, gap: Number(e.target.value) } },
                            true
                          )
                        }
                        className="w-full bg-transparent text-xs font-mono text-white text-right outline-none"
                      />
                    </label>
                    <label className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[#11172A] border border-[#1E2744]">
                      <span className="text-[10px] text-slate-400">Pad</span>
                      <input
                        type="number"
                        value={selectedFrame.autoLayout.paddingX}
                        onChange={(e) =>
                          onUpdateFrame(
                            selectedFrame.id,
                            {
                              autoLayout: {
                                ...selectedFrame.autoLayout,
                                paddingX: Number(e.target.value),
                                paddingY: Number(e.target.value),
                              },
                            },
                            true
                          )
                        }
                        className="w-full bg-transparent text-xs font-mono text-white text-right outline-none"
                      />
                    </label>
                  </div>
                </div>
              )}
            </div>

            {/* Frame Background Design System */}
            <div className="space-y-2.5 pb-3.5 border-b border-white/8">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-white">Frame Background</span>
                <select
                  value={selectedFrame.backgroundType}
                  onChange={(e) =>
                    onUpdateFrame(
                      selectedFrame.id,
                      { backgroundType: e.target.value as DesignFrame['backgroundType'] },
                      true
                    )
                  }
                  className="bg-[#11172A] border border-[#1E2744] rounded px-2 py-1 text-[11px] text-slate-200 outline-none"
                >
                  <option value="solid">Solid</option>
                  <option value="gradient">Gradient</option>
                  <option value="image">Image</option>
                  <option value="video">Video</option>
                </select>
              </div>

              {selectedFrame.backgroundType === 'solid' && (
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={selectedFrame.backgroundColor}
                    onChange={(e) =>
                      onUpdateFrame(selectedFrame.id, { backgroundColor: e.target.value }, true)
                    }
                    className="w-8 h-8 rounded cursor-pointer"
                  />
                  <input
                    value={selectedFrame.backgroundColor}
                    onChange={(e) =>
                      onUpdateFrame(selectedFrame.id, { backgroundColor: e.target.value }, true)
                    }
                    className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#11172A] border border-[#1E2744] text-xs font-mono text-white outline-none"
                  />
                </div>
              )}

              {selectedFrame.backgroundType === 'gradient' && (
                <div className="space-y-2">
                  <div className="grid grid-cols-4 gap-1.5">
                    {GRADIENT_PRESETS.map((g) => (
                      <button
                        key={g.name}
                        type="button"
                        onClick={() =>
                          onUpdateFrame(selectedFrame.id, { gradient: g.value }, true)
                        }
                        style={{ background: g.value }}
                        className="h-8 rounded-lg border border-white/15"
                        title={g.name}
                      />
                    ))}
                  </div>
                  <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedFrame.animatedBackground}
                      onChange={(e) =>
                        onUpdateFrame(
                          selectedFrame.id,
                          { animatedBackground: e.target.checked },
                          true
                        )
                      }
                      className="accent-violet-600"
                    />
                    <span>Animated gradient motion</span>
                  </label>
                </div>
              )}

              {selectedFrame.backgroundType === 'image' && (
                <input
                  value={selectedFrame.backgroundImage || ''}
                  onChange={(e) =>
                    onUpdateFrame(selectedFrame.id, { backgroundImage: e.target.value }, true)
                  }
                  placeholder="Image URL or upload from Uploads tab"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#11172A] border border-[#1E2744] text-xs text-slate-200 outline-none"
                />
              )}

              {selectedFrame.backgroundType === 'video' && (
                <input
                  value={selectedFrame.backgroundVideo || ''}
                  onChange={(e) =>
                    onUpdateFrame(selectedFrame.id, { backgroundVideo: e.target.value }, true)
                  }
                  placeholder="MP4 video URL or upload in Uploads tab"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#11172A] border border-[#1E2744] text-xs text-slate-200 outline-none"
                />
              )}

              <div className="flex items-center gap-2 text-[11px] text-slate-400">
                <span className="w-12">BG Blur</span>
                <input
                  type="range"
                  min={0}
                  max={24}
                  value={selectedFrame.backgroundBlur}
                  onChange={(e) =>
                    onUpdateFrame(selectedFrame.id, { backgroundBlur: Number(e.target.value) }, true)
                  }
                  className="flex-1 accent-cyan-400"
                />
                <span className="font-mono tabular-nums w-8 text-right">
                  {selectedFrame.backgroundBlur}px
                </span>
              </div>

              <div className="flex items-center gap-2 text-[11px] text-slate-400">
                <span className="w-12">Overlay</span>
                <input
                  type="range"
                  min={0}
                  max={85}
                  value={Math.round(selectedFrame.overlayOpacity * 100)}
                  onChange={(e) =>
                    onUpdateFrame(
                      selectedFrame.id,
                      { overlayOpacity: Number(e.target.value) / 100 },
                      true
                    )
                  }
                  className="flex-1 accent-violet-500"
                />
                <span className="font-mono tabular-nums w-8 text-right">
                  {Math.round(selectedFrame.overlayOpacity * 100)}%
                </span>
              </div>
            </div>

            {/* High-Resolution Frame Export (PNG 1x-4x & Vector SVG) */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-white">High-Res Frame Export</span>
                <span className="text-[10px] font-mono text-cyan-300">
                  {selectedFrame.width * exportScale}×{selectedFrame.height * exportScale}px
                </span>
              </div>

              <div className="grid grid-cols-4 gap-1">
                {([1, 2, 3, 4] as const).map((sc) => (
                  <button
                    key={sc}
                    type="button"
                    onClick={() => setExportScale(sc)}
                    className={`py-1 rounded-lg text-[11px] font-mono font-semibold border transition-colors ${
                      exportScale === sc
                        ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                        : 'bg-[#11172A] border-[#1E2744] text-slate-400 hover:text-white'
                    }`}
                  >
                    {sc}x
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => handleQuickExport('png')}
                  className="py-2 px-2 rounded-lg bg-gradient-to-r from-violet-600/80 to-cyan-500/80 hover:brightness-110 text-xs font-semibold text-white flex items-center justify-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>PNG {exportScale}x</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickExport('svg')}
                  className="py-2 px-2 rounded-lg bg-[#17203A] hover:bg-[#1E2A4D] border border-violet-500/40 text-xs font-semibold text-violet-200 flex items-center justify-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Vector SVG</span>
                </button>
              </div>

              <div className="flex gap-1.5">
                <select
                  value={exportFormat}
                  onChange={(e) => setExportFormat(e.target.value as 'png' | 'jpg' | 'svg')}
                  className="px-2.5 py-1.5 rounded-lg bg-[#11172A] border border-[#1E2744] text-xs text-slate-200 outline-none"
                >
                  <option value="png">PNG ({exportScale}x)</option>
                  <option value="jpg">JPG ({exportScale}x)</option>
                  <option value="svg">SVG Vector</option>
                </select>
                <button
                  type="button"
                  onClick={() => handleQuickExport()}
                  className="flex-1 py-1.5 rounded-lg bg-[#11172A] hover:bg-[#192340] border border-[#1E2744] text-xs font-medium text-slate-200 flex items-center justify-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const targetFrame = selectedFrame || page.frames[0];
                    if (!targetFrame) return;
                    const blob = new Blob([JSON.stringify(targetFrame, null, 2)], { type: 'application/json' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `${targetFrame.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'frame'}.json`;
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                  className="py-1.5 px-2 rounded-lg bg-[#11172A] hover:bg-[#192340] border border-[#1E2744] text-[10.5px] font-medium text-cyan-200"
                >
                  Export JSON
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="py-1.5 px-2 rounded-lg bg-[#11172A] hover:bg-[#192340] border border-[#1E2744] text-[10.5px] font-medium text-violet-200"
                >
                  Print / PDF
                </button>
              </div>
            </div>
          </>
        )}

        {activeTab === 'design' && !selectedFrame && !selectedElement && (
          <div className="py-12 text-center space-y-2">
            <Sparkles className="w-7 h-7 text-violet-400 mx-auto" />
            <div className="text-xs font-semibold text-slate-200">Select a Frame or Layer</div>
            <p className="text-[11px] text-slate-400">
              Click any artboard or element on the infinite canvas to customize styling, typography, effects, and animation.
            </p>
          </div>
        )}

        {/* Prototype Interaction Inspector */}
        {activeTab === 'prototype' && (
          <div className="space-y-4">
            {selectedConnection ? (
              <div className="p-3 rounded-xl bg-[#11172A] border border-cyan-400/35 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-cyan-200 flex items-center gap-1.5">
                    <Link2 className="w-3.5 h-3.5" />
                    Selected Connection
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteConnection(selectedConnection.id)}
                    className="p-1 text-slate-400 hover:text-rose-400"
                    title="Delete connection"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <label className="block space-y-1">
                  <span className="text-[11px] text-slate-400">Trigger</span>
                  <select
                    value={selectedConnection.trigger}
                    onChange={(e) =>
                      onUpdateConnection(selectedConnection.id, {
                        trigger: e.target.value as PrototypeTrigger,
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#090D18] border border-[#1E2744] text-xs text-white outline-none"
                  >
                    <option value="onClick">On Click</option>
                    <option value="onHover">On Hover</option>
                    <option value="whilePressing">While Pressing</option>
                    <option value="onDrag">On Drag</option>
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-[11px] text-slate-400">Action</span>
                  <select
                    value={selectedConnection.action}
                    onChange={(e) =>
                      onUpdateConnection(selectedConnection.id, {
                        action: e.target.value as PrototypeAction,
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#090D18] border border-[#1E2744] text-xs text-white outline-none"
                  >
                    <option value="navigate">Navigate To</option>
                    <option value="openOverlay">Open Overlay</option>
                    <option value="closeOverlay">Close Overlay</option>
                    <option value="back">Back</option>
                    <option value="scrollTo">Scroll To</option>
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-[11px] text-slate-400">Destination Frame</span>
                  <select
                    value={selectedConnection.toFrameId}
                    onChange={(e) =>
                      onUpdateConnection(selectedConnection.id, { toFrameId: e.target.value })
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#090D18] border border-[#1E2744] text-xs text-white outline-none"
                  >
                    {page.frames.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-[11px] text-slate-400">Transition</span>
                  <select
                    value={selectedConnection.transition}
                    onChange={(e) =>
                      onUpdateConnection(selectedConnection.id, {
                        transition: e.target.value as PrototypeTransition,
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#090D18] border border-[#1E2744] text-xs text-white outline-none"
                  >
                    <option value="smartAnimate">Smart Animate</option>
                    <option value="dissolve">Dissolve</option>
                    <option value="slide">Slide</option>
                    <option value="push">Push</option>
                    <option value="moveIn">Move In</option>
                    <option value="moveOut">Move Out</option>
                    <option value="instant">Instant</option>
                  </select>
                </label>
              </div>
            ) : selectedElement && selectedFrame ? (
              <div className="space-y-3">
                <div className="text-xs font-semibold text-white">
                  Interactions for {selectedElement.name}
                </div>
                {elementConnections.map((conn) => {
                  const target = page.frames.find((f) => f.id === conn.toFrameId);
                  return (
                    <div
                      key={conn.id}
                      className="p-2.5 rounded-xl bg-[#11172A] border border-[#1E2744] flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-cyan-300">{conn.trigger}</div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {conn.action} → {target?.name || 'Frame'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteConnection(conn.id)}
                        className="p-1 text-slate-400 hover:text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
                {page.frames.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      const nextFrame = page.frames.find((f) => f.id !== selectedFrame.id);
                      if (nextFrame) {
                        onCreateConnection(selectedFrame.id, selectedElement.id, nextFrame.id);
                      }
                    }}
                    className="w-full py-2 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-xs font-semibold text-cyan-200 flex items-center justify-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Navigation Link</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="text-xs font-semibold text-white">
                  Page Prototype Flows ({page.connections.length})
                </div>
                {page.connections.map((conn) => {
                  const fromF = page.frames.find((f) => f.id === conn.fromFrameId);
                  const fromEl = fromF?.elements.find((e) => e.id === conn.fromElementId);
                  const toF = page.frames.find((f) => f.id === conn.toFrameId);
                  return (
                    <div
                      key={conn.id}
                      className="p-2.5 rounded-xl bg-[#11172A] border border-[#1E2744] text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-white truncate">
                          {fromEl?.name || 'Trigger'}
                        </span>
                        <span className="text-[10px] font-mono text-cyan-300">{conn.trigger}</span>
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {fromF?.name} → {toF?.name} ({conn.transition})
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Inspect CSS / Tailwind / JSX Tab */}
        {activeTab === 'inspect' && (() => {
          const cssSnippet = selectedElement
            ? `/* ${selectedElement.name} */
position: absolute;
left: ${Math.round(selectedElement.x)}px;
top: ${Math.round(selectedElement.y)}px;
width: ${Math.round(selectedElement.width)}px;
height: ${Math.round(selectedElement.height)}px;
opacity: ${selectedElement.opacity ?? 1};
transform: rotate(${selectedElement.rotation ?? 0}deg);
border-radius: ${
  selectedElement.style.useIndividualRadius
    ? `${selectedElement.style.corners.tl}px ${selectedElement.style.corners.tr}px ${selectedElement.style.corners.br}px ${selectedElement.style.corners.bl}px`
    : `${selectedElement.style.borderRadius}px`
};
background: ${
  selectedElement.style.fillType === 'solid'
    ? selectedElement.style.backgroundColor
    : selectedElement.style.fillType === 'none'
      ? 'transparent'
      : selectedElement.style.gradient
};
font-family: '${selectedElement.style.fontFamily}', sans-serif;
font-size: ${selectedElement.style.fontSize}px;
font-weight: ${selectedElement.style.fontWeight};
color: ${selectedElement.style.color};`
            : '';
          const jsxSnippet = selectedElement
            ? `<div
  className="absolute"
  style={{
    left: ${Math.round(selectedElement.x)},
    top: ${Math.round(selectedElement.y)},
    width: ${Math.round(selectedElement.width)},
    height: ${Math.round(selectedElement.height)},
    borderRadius: ${selectedElement.style.borderRadius},
    background: '${selectedElement.style.fillType === 'solid' ? selectedElement.style.backgroundColor : selectedElement.style.fillType === 'none' ? 'transparent' : selectedElement.style.gradient}',
    color: '${selectedElement.style.color}',
    fontFamily: "'${selectedElement.style.fontFamily}', sans-serif",
    fontSize: ${selectedElement.style.fontSize},
  }}
>
  ${selectedElement.props.text || selectedElement.name}
</div>`
            : '';
          return (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-white">Live CSS Inspector</span>
                {selectedElement && (
                  <button
                    type="button"
                    onClick={() => navigator.clipboard?.writeText(cssSnippet)}
                    className="px-2 py-0.5 rounded bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/40 text-[10px] font-semibold text-cyan-100"
                  >
                    Copy CSS
                  </button>
                )}
              </div>
              {selectedElement ? (
                <>
                  <pre className="p-3 rounded-xl bg-[#070A12] border border-[#1E2744] text-[10.5px] font-mono text-cyan-200 overflow-x-auto leading-relaxed">
                    {cssSnippet}
                  </pre>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-white">Live React JSX</span>
                    <button
                      type="button"
                      onClick={() => navigator.clipboard?.writeText(jsxSnippet)}
                      className="px-2 py-0.5 rounded bg-violet-500/20 hover:bg-violet-500/35 border border-violet-400/40 text-[10px] font-semibold text-violet-100"
                    >
                      Copy JSX
                    </button>
                  </div>
                  <pre className="p-3 rounded-xl bg-[#070A12] border border-[#1E2744] text-[10.5px] font-mono text-violet-200 overflow-x-auto leading-relaxed">
                    {jsxSnippet}
                  </pre>
                </>
              ) : (
                <div className="text-xs text-slate-400">
                  Select any layer to inspect live CSS measurements, React JSX, and design tokens.
                </div>
              )}
            </div>
          );
        })()}
      </div>

      {/* Bottom Pinned Convert to Code CTA */}
      <div className="p-3 border-t border-[#182037] bg-[#080B15]">
        <button
          type="button"
          onClick={onOpenCodeStudio}
          className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#7C3AED] via-[#5B6CFF] to-[#22D3EE] hover:brightness-110 text-white text-xs font-bold tracking-wide shadow-[0_8px_28px_rgba(109,74,255,0.45)] flex items-center justify-center gap-2 transition-all cursor-pointer"
        >
          <Code2 className="w-4 h-4" />
          <span>Convert to Code</span>
        </button>
      </div>
    </aside>
  );
};
