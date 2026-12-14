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
} from '../data/presets';
import { FONT_CATALOG } from '../data/expandedTemplates';
import {
  AnimationType,
  DesignElement,
  DesignFrame,
  DesignPage,
  DeviceType,
  HoverAnimationType,
  PrototypeAction,
  PrototypeConnection,
  PrototypeTransition,
  PrototypeTrigger,
  RightInspectorTab,
} from '../types/design';
import { downloadFrameSVG, exportFrameRaster } from '../utils/codeGenerator';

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
  const [paletteGroup, setPaletteGroup] = useState<keyof typeof COLOR_PALETTES>('Neon');
  const [exportFormat, setExportFormat] = useState<'png' | 'jpg' | 'svg'>('png');
  const [exportScale, setExportScale] = useState<1 | 2 | 3 | 4>(3);
  const [bgAiPrompt, setBgAiPrompt] = useState('');
  const [generatingBg, setGeneratingBg] = useState(false);
  const elBgImgRef = useRef<HTMLInputElement>(null);
  const elBgVidRef = useRef<HTMLInputElement>(null);
  const elBgAudRef = useRef<HTMLInputElement>(null);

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

            {/* Element Background Media (Image / Video / Audio / AI BG) & Clickable Link */}
            <div className="space-y-2.5 pb-3.5 border-b border-white/8">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-200">
                  Background Media &amp; Link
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
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      ['TL', 'tl'],
                      ['TR', 'tr'],
                      ['BL', 'bl'],
                      ['BR', 'br'],
                    ] as const
                  ).map(([lbl, key]) => (
                    <label
                      key={key}
                      className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[#11172A] border border-[#1E2744]"
                    >
                      <span className="text-[10px] font-mono text-slate-400">{lbl}</span>
                      <input
                        type="number"
                        min={0}
                        max={120}
                        value={selectedElement.style.corners[key]}
                        onChange={(e) =>
                          updateElStyle({
                            corners: {
                              ...selectedElement.style.corners,
                              [key]: Number(e.target.value),
                            },
                          })
                        }
                        className="w-full bg-transparent text-xs font-mono tabular-nums text-white outline-none text-right"
                      />
                    </label>
                  ))}
                </div>
              )}
            </div>

            {/* Advanced Color & Gradient Generator */}
            <div className="space-y-2.5 pb-3.5 border-b border-white/8">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-200">Fill & Palette</span>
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
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {(Object.keys(COLOR_PALETTES) as (keyof typeof COLOR_PALETTES)[]).map((grp) => (
                      <button
                        key={grp}
                        type="button"
                        onClick={() => setPaletteGroup(grp)}
                        className={`px-2 py-0.5 rounded text-[10px] font-medium ${
                          paletteGroup === grp
                            ? 'bg-violet-600 text-white'
                            : 'bg-white/5 text-slate-400 hover:text-white'
                        }`}
                      >
                        {grp}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-6 gap-1.5">
                    {COLOR_PALETTES[paletteGroup].map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => updateElStyle({ fillType: 'solid', backgroundColor: hex })}
                        title={hex}
                        style={{ backgroundColor: hex }}
                        className="h-6 rounded-md border border-white/15 hover:scale-110 transition-transform"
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

            {/* Typography */}
            <div className="space-y-2.5 pb-3.5 border-b border-white/8">
              <div className="text-xs font-semibold text-slate-200">Typography</div>
              <select
                value={selectedElement.style.fontFamily}
                onChange={(e) => updateElStyle({ fontFamily: e.target.value })}
                style={{ fontFamily: `'${selectedElement.style.fontFamily}', sans-serif` }}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[#11172A] border border-[#1E2744] text-xs text-white outline-none"
              >
                {(
                  [
                    'Geometric Sans',
                    'Display',
                    'Editorial Serif',
                    'Rounded',
                    'Script',
                    'Monospace',
                  ] as const
                ).map((cat) => (
                  <optgroup key={cat} label={cat} className="bg-[#0B0F1C] text-slate-400">
                    {FONT_CATALOG.filter((f) => f.category === cat).map((f) => (
                      <option key={f.family} value={f.family} className="text-white bg-[#11172A]">
                        {f.family}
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

        {/* Inspect CSS / Specs Tab */}
        {activeTab === 'inspect' && (
          <div className="space-y-3">
            <div className="text-xs font-semibold text-white">Live CSS Properties</div>
            {selectedElement ? (
              <pre className="p-3 rounded-xl bg-[#070A12] border border-[#1E2744] text-[11px] font-mono text-cyan-200 overflow-x-auto leading-relaxed">
{`/* ${selectedElement.name} */
position: absolute;
left: ${Math.round(selectedElement.x)}px;
top: ${Math.round(selectedElement.y)}px;
width: ${Math.round(selectedElement.width)}px;
height: ${Math.round(selectedElement.height)}px;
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
font-family: '${selectedElement.style.fontFamily}';
font-size: ${selectedElement.style.fontSize}px;
font-weight: ${selectedElement.style.fontWeight};
color: ${selectedElement.style.color};`}
              </pre>
            ) : (
              <div className="text-xs text-slate-400">
                Select any layer to inspect live CSS measurements and tokens.
              </div>
            )}
          </div>
        )}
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
