import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  Clock,
  Code2,
  Film,
  Layers,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { CodeImportModal } from './CodeImportModal';
import { AnimationPreset, DesignElement, ElementAnimationLayer } from '../types/design';
import {
  ANIMATION_CATEGORIES,
  createLayerFromPreset,
  deleteCustomAnimation,
  getAllAnimationPresets,
  parseImportedAnimationFile,
} from '../data/animationsCatalog1000';
import { MovableContextPopup } from './MovableContextPopup';

interface AnimationsLibraryPanelProps {
  selectedElement?: DesignElement | null;
  onAddAnimationLayer: (preset: AnimationPreset, customLayer?: ElementAnimationLayer) => void;
  onUpdateAnimationLayers?: (layers: ElementAnimationLayer[]) => void;
  onNotify: (msg: string) => void;
}

export const AnimationsLibraryPanel: React.FC<AnimationsLibraryPanelProps> = ({
  selectedElement,
  onAddAnimationLayer,
  onUpdateAnimationLayers,
  onNotify,
}) => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<AnimationPreset['category'] | 'All'>('All');
  const [showLimit, setShowLimit] = useState(40);
  const [refreshTick, setRefreshTick] = useState(0);
  const [codeModalOpen, setCodeModalOpen] = useState(false);
  const [editingCtx, setEditingCtx] = useState<{
    preset: AnimationPreset;
    x: number;
    y: number;
    layer: ElementAnimationLayer;
  } | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const allPresets = useMemo(() => getAllAnimationPresets(), [refreshTick]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allPresets.filter((item) => {
      if (category !== 'All' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.tags.some((t) => t.includes(q))
      );
    });
  }, [allPresets, category, search]);

  const visibleItems = filtered.slice(0, showLimit);
  const activeLayers = selectedElement?.animation?.multiAnimations || [];

  const handleImportFiles = async (files: FileList | null) => {
    if (!files || !files.length) return;
    let added = 0;
    for (const file of Array.from(files)) {
      const content = await file.text();
      const res = parseImportedAnimationFile(file.name, content);
      if (res.ok && res.preset) {
        added += 1;
      } else if (res.error) {
        onNotify(`Import failed: ${res.error}`);
      }
    }
    if (added > 0) {
      setRefreshTick((t) => t + 1);
      setCategory('Custom');
      onNotify(`Imported ${added} custom animation${added > 1 ? 's' : ''}!`);
    }
    if (fileRef.current) fileRef.current.value = '';
  };

  const openPresetCustomizer = (preset: AnimationPreset, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setEditingCtx({
      preset,
      x: Math.min(window.innerWidth - 330, Math.max(12, e.clientX)),
      y: Math.min(window.innerHeight - 460, Math.max(60, e.clientY)),
      layer: createLayerFromPreset(preset),
    });
  };

  return (
    <div className="flex flex-col h-full min-h-0 overflow-hidden text-xs text-slate-200">
      {/* Header & Import */}
      <div className="px-3 pt-2.5 pb-2 border-b border-white/10 space-y-2 shrink-0 bg-[#0B0F1C]">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5 font-bold text-white text-xs">
              <Film className="w-3.5 h-3.5 text-cyan-300" />
              Animations Studio
            </div>
            <div className="text-[10px] text-slate-400">
              {allPresets.length.toLocaleString()}+ presets · Drag or Right-click to tune
            </div>
          </div>
          <input
            ref={fileRef}
            type="file"
            multiple
            accept=".css,.json,.svg"
            className="hidden"
            onChange={(e) => void handleImportFiles(e.target.files)}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            title="Import CSS @keyframes, JSON, Lottie JSON, or SVG animation"
            className="px-2 py-1 rounded-lg bg-violet-600/30 hover:bg-violet-600/50 border border-violet-400/40 text-violet-200 text-[10px] font-semibold flex items-center gap-1 cursor-pointer"
          >
            <Upload className="w-3 h-3" />
            Import
          </button>
        </div>

        {/* CODE ANIMATIONS Button (directly below Import) */}
        <button
          type="button"
          onClick={() => setCodeModalOpen(true)}
          className="w-full py-1.5 rounded-lg bg-gradient-to-r from-cyan-500/20 to-violet-600/25 hover:from-cyan-500/35 hover:to-violet-600/40 border border-cyan-400/40 text-cyan-100 text-[10.5px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition"
        >
          <Code2 className="w-3.5 h-3.5 text-cyan-300" />
          CODE ANIMATIONS (CSS / JS / Lottie / SVG)
        </button>

        <CodeImportModal
          isOpen={codeModalOpen}
          mode="animation"
          onClose={() => setCodeModalOpen(false)}
          onNotify={onNotify}
          onApplyAnimation={(layer) => {
            const customPreset: AnimationPreset = {
              id: layer.presetId,
              name: layer.name,
              category: 'Custom',
              keyframeName: layer.keyframeName,
              keyframesCss: layer.keyframesCss,
              defaultDuration: layer.duration,
              defaultEasing: layer.easing,
              defaultRepeat: layer.repeatCount,
              tags: ['code', 'custom'],
              description: 'Custom code animation',
              isCustom: true,
            };
            onAddAnimationLayer(customPreset, layer);
          }}
        />

        {/* Search */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setShowLimit(40);
            }}
            placeholder="Search 1050+ (360, morph, hold 2s, fire...)"
            className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-white/6 border border-white/10 focus:border-cyan-400/50 text-[11px] text-white placeholder:text-slate-500 outline-none"
          />
        </div>

        {/* Category Pills */}
        <div className="flex gap-1 overflow-x-auto pb-1 no-scrollbar">
          {ANIMATION_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setCategory(cat);
                setShowLimit(40);
              }}
              className={`shrink-0 px-2 py-1 rounded-md text-[10px] font-semibold transition-colors cursor-pointer ${
                category === cat
                  ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/50'
                  : 'bg-white/5 text-slate-400 hover:text-white border border-transparent'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Active Multi-Animations Stack on Selected Element */}
      {selectedElement && activeLayers.length > 0 && onUpdateAnimationLayers && (
        <div className="px-3 py-2 border-b border-white/10 bg-violet-950/25 space-y-1.5">
          <div className="flex items-center justify-between text-[10px] font-semibold text-violet-200">
            <span className="flex items-center gap-1">
              <Layers className="w-3 h-3" />
              Active on {selectedElement.name} ({activeLayers.length})
            </span>
            <button
              type="button"
              onClick={() => onUpdateAnimationLayers([])}
              className="text-rose-300 hover:underline cursor-pointer"
            >
              Clear All
            </button>
          </div>
          <div className="space-y-1 max-h-28 overflow-y-auto">
            {activeLayers.map((layer) => (
              <div
                key={layer.id}
                onContextMenu={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  const fakePreset: AnimationPreset = {
                    id: layer.presetId,
                    name: layer.name,
                    category: (layer.category as AnimationPreset['category']) || 'Custom',
                    keyframeName: layer.keyframeName,
                    keyframesCss: layer.keyframesCss,
                    defaultDuration: layer.duration,
                    defaultEasing: layer.easing,
                    defaultRepeat: layer.repeatCount,
                    defaultDirection: layer.direction,
                    holdBeforeFade: layer.holdBeforeFade,
                    tags: [],
                    description: 'Active layer on element',
                  };
                  setEditingCtx({ preset: fakePreset, x: Math.min(window.innerWidth - 330, e.clientX), y: Math.min(window.innerHeight - 460, e.clientY), layer: { ...layer } });
                }}
                className="flex items-center justify-between gap-1.5 px-2 py-1 rounded bg-white/6 border border-white/10 text-[10px]"
              >
                <button
                  type="button"
                  onClick={() =>
                    onUpdateAnimationLayers(
                      activeLayers.map((l) => (l.id === layer.id ? { ...l, enabled: !l.enabled } : l))
                    )
                  }
                  className={`truncate text-left flex-1 cursor-pointer ${
                    layer.enabled ? 'text-white' : 'text-slate-500 line-through'
                  }`}
                  title="Click to toggle · Right-click to customize timing"
                >
                  {layer.name} · {layer.duration}s{layer.holdBeforeFade ? ` (hold ${layer.holdBeforeFade}s)` : ''}
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateAnimationLayers(activeLayers.filter((l) => l.id !== layer.id))}
                  className="text-slate-400 hover:text-rose-300 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Results List */}
      <div className="flex-1 min-h-0 overflow-y-auto p-2.5 space-y-1.5">
        {visibleItems.length === 0 ? (
          <div className="text-center py-8 text-slate-400 text-[11px]">
            No animations match "{search}".
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-1.5">
            {visibleItems.map((preset) => (
              <div
                key={preset.id}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData('application/designx-animation', JSON.stringify(preset));
                  e.dataTransfer.effectAllowed = 'copy';
                }}
                onClick={() => onAddAnimationLayer(preset)}
                onContextMenu={(e) => openPresetCustomizer(preset, e)}
                title={`${preset.description}\nClick or drag onto canvas element · Right-click to customize timing`}
                className="group p-2 rounded-xl bg-white/[0.04] hover:bg-cyan-500/15 border border-white/10 hover:border-cyan-400/45 transition-all cursor-grab active:cursor-grabbing flex flex-col gap-1"
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    style={{
                      animation: `${preset.keyframeName} ${Math.max(0.9, Math.min(2.6, preset.defaultDuration))}s ${preset.defaultEasing} infinite`,
                    }}
                    className="w-5 h-5 rounded-md bg-gradient-to-br from-violet-500 to-cyan-400 shrink-0 flex items-center justify-center text-[9px] text-white font-bold"
                  >
                    <Sparkles className="w-2.5 h-2.5" />
                  </span>
                  <div className="flex items-center gap-1">
                    {preset.isCustom && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteCustomAnimation(preset.id);
                          setRefreshTick((t) => t + 1);
                        }}
                        className="text-slate-500 hover:text-rose-400 cursor-pointer"
                        title="Delete custom animation"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                    <Plus className="w-3 h-3 text-slate-400 group-hover:text-cyan-300" />
                  </div>
                </div>
                <div className="text-[10.5px] font-semibold text-white leading-tight line-clamp-2">
                  {preset.name}
                </div>
                <div className="flex items-center justify-between text-[9px] text-slate-400">
                  <span>{preset.defaultDuration}s</span>
                  <span>{preset.holdBeforeFade ? `Hold ${preset.holdBeforeFade}s` : preset.defaultRepeat === 'infinite' ? '∞ Loop' : '1×'}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {filtered.length > showLimit && (
          <button
            type="button"
            onClick={() => setShowLimit((s) => s + 48)}
            className="w-full mt-2 py-2 rounded-xl bg-white/8 hover:bg-white/14 border border-white/12 text-[11px] font-semibold text-cyan-200 cursor-pointer"
          >
            Load More ({filtered.length - showLimit} remaining)
          </button>
        )}
      </div>

      {/* Right-Click Animation Timing & Keyframe Customizer Popup */}
      {editingCtx && (
        <MovableContextPopup
          initialX={editingCtx.x}
          initialY={editingCtx.y}
          storageKey="designx_anim_customizer_v1"
          headerIcon={<Clock className="w-3.5 h-3.5 text-cyan-300" />}
          headerTitle={`Tune: ${editingCtx.preset.name.slice(0, 22)}`}
          onClose={() => setEditingCtx(null)}
          className="w-[310px] rounded-2xl bg-[#0D1326]/96 border border-cyan-400/35 shadow-2xl backdrop-blur-xl text-[11px] text-slate-200 overflow-hidden"
        >
          <div className="p-3 space-y-2.5 max-h-[420px] overflow-y-auto">
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-0.5">
                <span className="text-[10px] text-slate-400">Duration (s)</span>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  max="30"
                  value={editingCtx.layer.duration}
                  onChange={(e) =>
                    setEditingCtx((prev) => prev && { ...prev, layer: { ...prev.layer, duration: Math.max(0.1, Number(e.target.value) || 1) } })
                  }
                  className="w-full px-2 py-1 rounded bg-white/6 border border-white/12 text-white"
                />
              </label>
              <label className="space-y-0.5">
                <span className="text-[10px] text-slate-400">Delay (s)</span>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max="20"
                  value={editingCtx.layer.delay}
                  onChange={(e) =>
                    setEditingCtx((prev) => prev && { ...prev, layer: { ...prev.layer, delay: Math.max(0, Number(e.target.value) || 0) } })
                  }
                  className="w-full px-2 py-1 rounded bg-white/6 border border-white/12 text-white"
                />
              </label>
              <label className="space-y-0.5">
                <span className="text-[10px] text-cyan-300 font-semibold">Hold & Fade (s)</span>
                <input
                  type="number"
                  step="0.2"
                  min="0"
                  max="20"
                  placeholder="e.g. 2"
                  value={editingCtx.layer.holdBeforeFade ?? 0}
                  onChange={(e) =>
                    setEditingCtx((prev) => prev && { ...prev, layer: { ...prev.layer, holdBeforeFade: Math.max(0, Number(e.target.value) || 0) } })
                  }
                  className="w-full px-2 py-1 rounded bg-cyan-950/40 border border-cyan-400/35 text-white"
                />
              </label>
              <label className="space-y-0.5">
                <span className="text-[10px] text-slate-400">Speed ×</span>
                <input
                  type="number"
                  step="0.1"
                  min="0.2"
                  max="5"
                  value={editingCtx.layer.speed}
                  onChange={(e) =>
                    setEditingCtx((prev) => prev && { ...prev, layer: { ...prev.layer, speed: Math.max(0.2, Number(e.target.value) || 1) } })
                  }
                  className="w-full px-2 py-1 rounded bg-white/6 border border-white/12 text-white"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-0.5">
                <span className="text-[10px] text-slate-400">Direction</span>
                <select
                  value={editingCtx.layer.direction}
                  onChange={(e) =>
                    setEditingCtx((prev) => prev && { ...prev, layer: { ...prev.layer, direction: e.target.value as ElementAnimationLayer['direction'] } })
                  }
                  className="w-full px-2 py-1 rounded bg-[#080D1C] border border-white/12 text-white"
                >
                  <option value="normal">Normal</option>
                  <option value="reverse">Reverse</option>
                  <option value="alternate">Alternate</option>
                  <option value="alternate-reverse">Alt Reverse</option>
                </select>
              </label>
              <label className="space-y-0.5">
                <span className="text-[10px] text-slate-400">Repeat</span>
                <select
                  value={String(editingCtx.layer.repeatCount)}
                  onChange={(e) =>
                    setEditingCtx((prev) => prev && { ...prev, layer: { ...prev.layer, repeatCount: e.target.value === 'infinite' ? 'infinite' : Math.max(1, Number(e.target.value)) } })
                  }
                  className="w-full px-2 py-1 rounded bg-[#080D1C] border border-white/12 text-white"
                >
                  <option value="1">1× Once</option>
                  <option value="2">2×</option>
                  <option value="3">3×</option>
                  <option value="5">5×</option>
                  <option value="infinite">∞ Infinite</option>
                </select>
              </label>
            </div>

            <label className="block space-y-0.5">
              <span className="text-[10px] text-slate-400">Easing Curve</span>
              <select
                value={editingCtx.layer.easing}
                onChange={(e) =>
                  setEditingCtx((prev) => prev && { ...prev, layer: { ...prev.layer, easing: e.target.value } })
                }
                className="w-full px-2 py-1 rounded bg-[#080D1C] border border-white/12 text-white"
              >
                <option value="ease">Ease</option>
                <option value="ease-in">Ease In</option>
                <option value="ease-out">Ease Out</option>
                <option value="ease-in-out">Ease In Out</option>
                <option value="linear">Linear</option>
                <option value="cubic-bezier(0.16, 1, 0.3, 1)">Smooth Expo</option>
                <option value="cubic-bezier(0.68, -0.55, 0.27, 1.55)">Elastic Bounce</option>
              </select>
            </label>

            <div className="grid grid-cols-3 gap-1.5">
              <label className="space-y-0.5">
                <span className="text-[9px] text-slate-400">Rotate°</span>
                <input
                  type="number"
                  placeholder="0"
                  value={editingCtx.layer.rotateDeg ?? ''}
                  onChange={(e) =>
                    setEditingCtx((prev) => prev && { ...prev, layer: { ...prev.layer, rotateDeg: e.target.value === '' ? undefined : Number(e.target.value) } })
                  }
                  className="w-full px-1.5 py-1 rounded bg-white/6 border border-white/12 text-white"
                />
              </label>
              <label className="space-y-0.5">
                <span className="text-[9px] text-slate-400">Scale To</span>
                <input
                  type="number"
                  step="0.1"
                  placeholder="1"
                  value={editingCtx.layer.scaleTo ?? ''}
                  onChange={(e) =>
                    setEditingCtx((prev) => prev && { ...prev, layer: { ...prev.layer, scaleTo: e.target.value === '' ? undefined : Number(e.target.value) } })
                  }
                  className="w-full px-1.5 py-1 rounded bg-white/6 border border-white/12 text-white"
                />
              </label>
              <label className="space-y-0.5">
                <span className="text-[9px] text-slate-400">Fade To</span>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max="1"
                  placeholder="0"
                  value={editingCtx.layer.opacityTo ?? ''}
                  onChange={(e) =>
                    setEditingCtx((prev) => prev && { ...prev, layer: { ...prev.layer, opacityTo: e.target.value === '' ? undefined : Number(e.target.value) } })
                  }
                  className="w-full px-1.5 py-1 rounded bg-white/6 border border-white/12 text-white"
                />
              </label>
            </div>

            <button
              type="button"
              onClick={() => {
                if (onUpdateAnimationLayers && activeLayers.some((l) => l.id === editingCtx.layer.id)) {
                  onUpdateAnimationLayers(
                    activeLayers.map((l) => (l.id === editingCtx.layer.id ? editingCtx.layer : l))
                  );
                } else {
                  onAddAnimationLayer(editingCtx.preset, editingCtx.layer);
                }
                setEditingCtx(null);
              }}
              className="w-full py-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              Apply Animation
            </button>
          </div>
        </MovableContextPopup>
      )}
    </div>
  );
};
