import React, { useRef, useState } from 'react';
import {
  Image as ImageIcon,
  Video,
  Sparkles,
  Upload,
  LayoutGrid,
  Scissors,
  Sliders,
  Maximize2,
} from 'lucide-react';
import { DesignElement } from '../types/design';

interface MediaAndEffectsContextSectionProps {
  element: DesignElement;
  onUpdate: (patch: Partial<DesignElement>) => void;
  onOpenCollage?: () => void;
  onOpenAiMedia?: () => void;
  onOpenAnimations?: () => void;
  onNotify?: (msg: string) => void;
}

const IMAGE_MASKS = [
  { id: 'none', label: 'None' },
  { id: 'circle', label: 'Circle' },
  { id: 'rounded', label: 'Rounded' },
  { id: 'diamond', label: 'Diamond' },
  { id: 'heart', label: 'Heart' },
  { id: 'arch', label: 'Arch' },
  { id: 'hex', label: 'Hexagon' },
  { id: 'star', label: 'Star' },
  { id: 'blob', label: 'Blob' },
] as const;

export const MediaAndEffectsContextSection: React.FC<MediaAndEffectsContextSectionProps> = ({
  element,
  onUpdate,
  onOpenCollage,
  onOpenAiMedia,
  onOpenAnimations,
  onNotify,
}) => {
  const [section, setSection] = useState<'none' | 'media' | 'hover' | 'border' | 'shadow'>('none');
  const imgInputRef = useRef<HTMLInputElement>(null);
  const vidInputRef = useRef<HTMLInputElement>(null);
  const posterInputRef = useRef<HTMLInputElement>(null);
  const s = element.style;
  const p = element.props;

  const patchStyle = (stylePatch: Partial<DesignElement['style']>) => {
    onUpdate({ style: { ...s, ...stylePatch } });
  };
  const patchProps = (propsPatch: Partial<DesignElement['props']>) => {
    onUpdate({ props: { ...p, ...propsPatch } });
  };

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const url = String(reader.result || '');
      if (url) {
        // Strictly preserve existing element width/height dimensions on replace!
        patchProps({ imageSrc: url });
        onNotify?.(`Replaced image (${element.width}×${element.height} preserved)`);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleVideoPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    patchProps({ videoSrc: url, videoControls: true, videoAutoPlay: true, videoLoop: true });
    onNotify?.(`Imported video "${file.name}"`);
    e.target.value = '';
  };

  const handlePosterPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const url = String(reader.result || '');
      if (url) {
        patchProps({ videoPoster: url });
        onNotify?.('Updated video thumbnail poster');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="pt-1.5 border-t border-white/10 space-y-1.5 text-[10px]">
      <input ref={imgInputRef} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="hidden" onChange={handleImagePick} />
      <input ref={vidInputRef} type="file" accept="video/mp4,video/webm,video/ogg" className="hidden" onChange={handleVideoPick} />
      <input ref={posterInputRef} type="file" accept="image/*" className="hidden" onChange={handlePosterPick} />

      {/* Quick Toggle Pills for Advanced FX + Image/Video Studio */}
      <div className="grid grid-cols-2 gap-1">
        {element.type === 'image' && (
          <button
            type="button"
            onClick={() => setSection(section === 'media' ? 'none' : 'media')}
            className={`flex items-center justify-center gap-1 py-1 px-1.5 rounded-lg border font-bold cursor-pointer ${
              section === 'media'
                ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-200'
                : 'bg-white/5 border-white/10 text-emerald-300 hover:bg-white/10'
            }`}
          >
            <ImageIcon className="w-3 h-3" /> Image Tools (18)
          </button>
        )}
        {element.type === 'video' && (
          <button
            type="button"
            onClick={() => setSection(section === 'media' ? 'none' : 'media')}
            className={`flex items-center justify-center gap-1 py-1 px-1.5 rounded-lg border font-bold cursor-pointer ${
              section === 'media'
                ? 'bg-sky-500/25 border-sky-400/60 text-sky-200'
                : 'bg-white/5 border-white/10 text-sky-300 hover:bg-white/10'
            }`}
          >
            <Video className="w-3 h-3" /> Video Tools (11)
          </button>
        )}
        <button
          type="button"
          onClick={() => setSection(section === 'hover' ? 'none' : 'hover')}
          className={`flex items-center justify-center gap-1 py-1 px-1.5 rounded-lg border font-bold cursor-pointer ${
            section === 'hover' || s.hoverScaleEnabled
              ? 'bg-cyan-500/25 border-cyan-400/60 text-cyan-200'
              : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
          }`}
        >
          <Maximize2 className="w-3 h-3" /> Hover Scale
        </button>
        <button
          type="button"
          onClick={() => setSection(section === 'border' ? 'none' : 'border')}
          className={`flex items-center justify-center gap-1 py-1 px-1.5 rounded-lg border font-bold cursor-pointer ${
            section === 'border' || s.glowBorderEnabled
              ? 'bg-violet-500/25 border-violet-400/60 text-violet-200'
              : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
          }`}
        >
          <Sparkles className="w-3 h-3" /> Glowing Border
        </button>
        <button
          type="button"
          onClick={() => setSection(section === 'shadow' ? 'none' : 'shadow')}
          className={`flex items-center justify-center gap-1 py-1 px-1.5 rounded-lg border font-bold cursor-pointer ${
            section === 'shadow' || s.dropShadowEnabled
              ? 'bg-amber-500/25 border-amber-400/60 text-amber-200'
              : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
          }`}
        >
          <Sliders className="w-3 h-3" /> Drop Shadow
        </button>
      </div>

      {/* === 18 IMAGE COMPONENT RIGHT-CLICK TOOLS === */}
      {section === 'media' && element.type === 'image' && (
        <div className="p-2 rounded-xl bg-[#07101f] border border-emerald-500/35 space-y-2 max-h-60 overflow-y-auto">
          <div className="text-[9.5px] font-bold text-emerald-300">Image Studio Actions</div>
          <div className="grid grid-cols-2 gap-1">
            <button onClick={() => imgInputRef.current?.click()} className="flex items-center gap-1 px-1.5 py-1 rounded bg-white/8 hover:bg-white/15 text-slate-100 cursor-pointer">
              <Upload className="w-3 h-3 text-emerald-300" /> Import / Replace
            </button>
            <button onClick={() => imgInputRef.current?.click()} className="flex items-center gap-1 px-1.5 py-1 rounded bg-white/8 hover:bg-white/15 text-slate-100 cursor-pointer">
              <ImageIcon className="w-3 h-3 text-cyan-300" /> Change Image
            </button>
            <button onClick={() => onOpenAiMedia?.()} className="flex items-center gap-1 px-1.5 py-1 rounded bg-violet-600/30 hover:bg-violet-600/50 text-violet-100 cursor-pointer">
              <Sparkles className="w-3 h-3" /> AI Generate
            </button>
            <button onClick={() => onOpenCollage?.()} className="flex items-center gap-1 px-1.5 py-1 rounded bg-pink-600/25 hover:bg-pink-600/40 text-pink-100 cursor-pointer">
              <LayoutGrid className="w-3 h-3" /> Image Collage
            </button>
            <button onClick={() => patchStyle({ imageBgRemove: !s.imageBgRemove })} className="flex items-center gap-1 px-1.5 py-1 rounded bg-white/8 hover:bg-white/15 text-slate-100 cursor-pointer">
              <Scissors className="w-3 h-3 text-amber-300" /> {s.imageBgRemove ? 'Restore BG' : 'Remove BG'}
            </button>
            <button onClick={() => onOpenAnimations?.()} className="flex items-center gap-1 px-1.5 py-1 rounded bg-white/8 hover:bg-white/15 text-slate-100 cursor-pointer">
              <Sparkles className="w-3 h-3 text-cyan-300" /> Animation
            </button>
          </div>

          {/* Image Crop / Fit & Opacity */}
          <div className="grid grid-cols-2 gap-1.5">
            <label className="text-[8.5px] text-slate-300">
              Crop / Fit
              <select
                value={s.imageObjectFit || 'cover'}
                onChange={(e) => patchStyle({ imageObjectFit: e.target.value as DesignElement['style']['imageObjectFit'] })}
                className="w-full mt-0.5 bg-slate-950 border border-slate-700 rounded px-1 py-0.5 text-[9.5px]"
              >
                <option value="cover">Cover (Crop)</option>
                <option value="contain">Contain</option>
                <option value="fill">Stretch Fill</option>
                <option value="scale-down">Scale Down</option>
              </select>
            </label>
            <label className="text-[8.5px] text-slate-300">
              Opacity {Math.round(element.opacity * 100)}%
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={element.opacity}
                onChange={(e) => onUpdate({ opacity: Number(e.target.value) })}
                className="w-full accent-emerald-400"
              />
            </label>
          </div>

          {/* Image Mask */}
          <div>
            <span className="text-[8.5px] text-slate-400 block mb-1">Image Mask Shape</span>
            <div className="flex flex-wrap gap-1">
              {IMAGE_MASKS.map((m) => (
                <button
                  key={m.id}
                  onClick={() => patchStyle({ imageMask: m.id })}
                  className={`px-1.5 py-0.5 rounded text-[8.5px] border cursor-pointer ${
                    (s.imageMask || 'none') === m.id
                      ? 'bg-emerald-500/30 border-emerald-400 text-emerald-100'
                      : 'bg-slate-900 border-slate-700 text-slate-300'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Resize, Position & Properties */}
          <div className="grid grid-cols-4 gap-1 text-[8.5px]">
            <label>W<input type="number" value={Math.round(element.width)} onChange={(e) => onUpdate({ width: Math.max(24, Number(e.target.value)) })} className="w-full bg-slate-950 border border-slate-700 rounded px-1 py-0.5" /></label>
            <label>H<input type="number" value={Math.round(element.height)} onChange={(e) => onUpdate({ height: Math.max(24, Number(e.target.value)) })} className="w-full bg-slate-950 border border-slate-700 rounded px-1 py-0.5" /></label>
            <label>X<input type="number" value={Math.round(element.x)} onChange={(e) => onUpdate({ x: Number(e.target.value) })} className="w-full bg-slate-950 border border-slate-700 rounded px-1 py-0.5" /></label>
            <label>Y<input type="number" value={Math.round(element.y)} onChange={(e) => onUpdate({ y: Number(e.target.value) })} className="w-full bg-slate-950 border border-slate-700 rounded px-1 py-0.5" /></label>
          </div>
          {/* Filter sliders */}
          <div className="grid grid-cols-3 gap-1 text-[8px] text-slate-300">
            <label>Sat {s.imageSaturate ?? 100}%<input type="range" min={0} max={200} value={s.imageSaturate ?? 100} onChange={(e) => patchStyle({ imageSaturate: Number(e.target.value) })} className="w-full accent-pink-400" /></label>
            <label>Hue {s.imageHueRotate ?? 0}°<input type="range" min={0} max={360} value={s.imageHueRotate ?? 0} onChange={(e) => patchStyle({ imageHueRotate: Number(e.target.value) })} className="w-full accent-cyan-400" /></label>
            <label>B&amp;W {s.imageGrayscale ?? 0}%<input type="range" min={0} max={100} value={s.imageGrayscale ?? 0} onChange={(e) => patchStyle({ imageGrayscale: Number(e.target.value) })} className="w-full accent-slate-400" /></label>
          </div>
        </div>
      )}

      {/* === 11 VIDEO COMPONENT RIGHT-CLICK TOOLS === */}
      {section === 'media' && element.type === 'video' && (
        <div className="p-2 rounded-xl bg-[#07101f] border border-sky-500/35 space-y-2 max-h-60 overflow-y-auto">
          <div className="text-[9.5px] font-bold text-sky-300">Video Studio Actions</div>
          <div className="grid grid-cols-2 gap-1">
            <button onClick={() => vidInputRef.current?.click()} className="flex items-center gap-1 px-1.5 py-1 rounded bg-white/8 hover:bg-white/15 text-slate-100 cursor-pointer">
              <Upload className="w-3 h-3 text-sky-300" /> Import / Replace
            </button>
            <button onClick={() => posterInputRef.current?.click()} className="flex items-center gap-1 px-1.5 py-1 rounded bg-white/8 hover:bg-white/15 text-slate-100 cursor-pointer">
              <ImageIcon className="w-3 h-3 text-amber-300" /> Thumbnail Poster
            </button>
            <button onClick={() => patchProps({ videoControls: !(p.videoControls ?? true) })} className="px-1.5 py-1 rounded bg-white/8 hover:bg-white/15 text-slate-100 cursor-pointer">
              Controls: {(p.videoControls ?? true) ? 'ON' : 'OFF'}
            </button>
            <button onClick={() => onOpenAnimations?.()} className="px-1.5 py-1 rounded bg-white/8 hover:bg-white/15 text-slate-100 cursor-pointer">
              Animation FX
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1.5 text-[8.5px]">
            <label>Speed {(p.videoPlaybackRate ?? 1).toFixed(1)}×
              <input type="range" min={0.25} max={2.5} step={0.25} value={p.videoPlaybackRate ?? 1} onChange={(e) => patchProps({ videoPlaybackRate: Number(e.target.value) })} className="w-full accent-sky-400" />
            </label>
            <label>Opacity {Math.round(element.opacity * 100)}%
              <input type="range" min={0.1} max={1} step={0.05} value={element.opacity} onChange={(e) => onUpdate({ opacity: Number(e.target.value) })} className="w-full accent-cyan-400" />
            </label>
          </div>
          <div className="flex flex-wrap gap-1.5 text-[9px]">
            <label className="flex items-center gap-1 cursor-pointer"><input type="checkbox" checked={p.videoLoop ?? true} onChange={(e) => patchProps({ videoLoop: e.target.checked })} />Loop</label>
            <label className="flex items-center gap-1 cursor-pointer"><input type="checkbox" checked={p.videoMuted ?? true} onChange={(e) => patchProps({ videoMuted: e.target.checked })} />Muted</label>
            <label className="flex items-center gap-1 cursor-pointer"><input type="checkbox" checked={p.videoAutoPlay ?? true} onChange={(e) => patchProps({ videoAutoPlay: e.target.checked })} />AutoPlay</label>
          </div>
          <div className="grid grid-cols-2 gap-1 text-[8.5px]">
            <label>W<input type="number" value={Math.round(element.width)} onChange={(e) => onUpdate({ width: Math.max(80, Number(e.target.value)) })} className="w-full bg-slate-950 border border-slate-700 rounded px-1 py-0.5" /></label>
            <label>H<input type="number" value={Math.round(element.height)} onChange={(e) => onUpdate({ height: Math.max(60, Number(e.target.value)) })} className="w-full bg-slate-950 border border-slate-700 rounded px-1 py-0.5" /></label>
          </div>
        </div>
      )}

      {/* === HOVER SCALE LIVE EFFECT === */}
      {section === 'hover' && (
        <div className="p-2 rounded-xl bg-[#07101f] border border-cyan-500/35 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-bold text-cyan-300">Hover Scale Effect</span>
            <button
              type="button"
              onClick={() => patchStyle({ hoverScaleEnabled: !s.hoverScaleEnabled, hoverScaleAmount: s.hoverScaleAmount ?? 1.08 })}
              className={`px-2 py-0.5 rounded text-[9px] font-bold cursor-pointer ${s.hoverScaleEnabled ? 'bg-cyan-500 text-slate-950' : 'bg-white/10 text-slate-300'}`}
            >
              {s.hoverScaleEnabled ? 'ON' : 'OFF'}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1.5 text-[8.5px]">
            <label>Scale {(s.hoverScaleAmount ?? 1.08).toFixed(2)}×
              <input type="range" min={0.9} max={1.5} step={0.02} value={s.hoverScaleAmount ?? 1.08} onChange={(e) => patchStyle({ hoverScaleEnabled: true, hoverScaleAmount: Number(e.target.value) })} className="w-full accent-cyan-400" />
            </label>
            <label>Duration {s.hoverScaleDuration ?? 220}ms
              <input type="range" min={60} max={900} step={20} value={s.hoverScaleDuration ?? 220} onChange={(e) => patchStyle({ hoverScaleEnabled: true, hoverScaleDuration: Number(e.target.value) })} className="w-full accent-cyan-400" />
            </label>
            <label>Delay {s.hoverScaleDelay ?? 0}ms
              <input type="range" min={0} max={500} step={20} value={s.hoverScaleDelay ?? 0} onChange={(e) => patchStyle({ hoverScaleEnabled: true, hoverScaleDelay: Number(e.target.value) })} className="w-full accent-violet-400" />
            </label>
            <label>Easing
              <select value={s.hoverScaleEasing || 'cubic-bezier(0.16, 1, 0.3, 1)'} onChange={(e) => patchStyle({ hoverScaleEnabled: true, hoverScaleEasing: e.target.value as DesignElement['style']['hoverScaleEasing'] })} className="w-full bg-slate-950 border border-slate-700 rounded px-1 py-0.5">
                <option value="cubic-bezier(0.16, 1, 0.3, 1)">Spring</option>
                <option value="ease">Ease</option>
                <option value="ease-out">Ease Out</option>
                <option value="ease-in-out">Ease In-Out</option>
              </select>
            </label>
          </div>
        </div>
      )}

      {/* === GLOWING BORDER LIVE EFFECT === */}
      {section === 'border' && (
        <div className="p-2 rounded-xl bg-[#07101f] border border-violet-500/35 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-bold text-violet-300">Glowing Border</span>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => patchStyle({ glowBorderEnabled: true, glowBorderAnimated: !s.glowBorderAnimated })}
                className={`px-1.5 py-0.5 rounded text-[8.5px] font-bold cursor-pointer ${s.glowBorderAnimated ? 'bg-pink-500 text-white' : 'bg-white/10 text-slate-300'}`}
              >
                Anim
              </button>
              <button
                type="button"
                onClick={() => patchStyle({ glowBorderEnabled: !s.glowBorderEnabled, glowBorderColor: s.glowBorderColor || '#22D3EE', glowBorderIntensity: s.glowBorderIntensity ?? 18 })}
                className={`px-2 py-0.5 rounded text-[8.5px] font-bold cursor-pointer ${s.glowBorderEnabled ? 'bg-violet-500 text-white' : 'bg-white/10 text-slate-300'}`}
              >
                {s.glowBorderEnabled ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>
          <div className="flex items-center gap-2 text-[8.5px]">
            <label className="flex items-center gap-1">Color 1 <input type="color" value={s.glowBorderColor || '#22d3ee'} onChange={(e) => patchStyle({ glowBorderEnabled: true, glowBorderColor: e.target.value })} className="w-5 h-4 bg-transparent border-0 cursor-pointer" /></label>
            <label className="flex items-center gap-1">Color 2 <input type="color" value={s.glowBorderColor2 || '#a855f7'} onChange={(e) => patchStyle({ glowBorderEnabled: true, glowBorderColor2: e.target.value })} className="w-5 h-4 bg-transparent border-0 cursor-pointer" /></label>
          </div>
          <div className="grid grid-cols-3 gap-1 text-[8.5px]">
            <label>Glow {s.glowBorderIntensity ?? 18}px
              <input type="range" min={4} max={48} value={s.glowBorderIntensity ?? 18} onChange={(e) => patchStyle({ glowBorderEnabled: true, glowBorderIntensity: Number(e.target.value) })} className="w-full accent-violet-400" />
            </label>
            <label>Width {s.glowBorderWidth ?? 2}px
              <input type="range" min={1} max={10} value={s.glowBorderWidth ?? 2} onChange={(e) => patchStyle({ glowBorderEnabled: true, glowBorderWidth: Number(e.target.value) })} className="w-full accent-cyan-400" />
            </label>
            <label>Speed {(s.glowBorderSpeed ?? 2.4).toFixed(1)}s
              <input type="range" min={0.6} max={6} step={0.2} value={s.glowBorderSpeed ?? 2.4} onChange={(e) => patchStyle({ glowBorderEnabled: true, glowBorderSpeed: Number(e.target.value) })} className="w-full accent-pink-400" />
            </label>
          </div>
        </div>
      )}

      {/* === REALISTIC DROP SHADOW === */}
      {section === 'shadow' && (
        <div className="p-2 rounded-xl bg-[#07101f] border border-amber-500/35 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-bold text-amber-300">Realistic Drop Shadow</span>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => patchStyle({ dropShadowEnabled: true, dropShadowInset: !s.dropShadowInset })}
                className={`px-1.5 py-0.5 rounded text-[8.5px] font-bold cursor-pointer ${s.dropShadowInset ? 'bg-cyan-500 text-slate-950' : 'bg-white/10 text-slate-300'}`}
              >
                {s.dropShadowInset ? 'Inset' : 'Outset'}
              </button>
              <button
                type="button"
                onClick={() => patchStyle({ dropShadowEnabled: !s.dropShadowEnabled })}
                className={`px-2 py-0.5 rounded text-[8.5px] font-bold cursor-pointer ${s.dropShadowEnabled ? 'bg-amber-500 text-slate-950' : 'bg-white/10 text-slate-300'}`}
              >
                {s.dropShadowEnabled ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>
          <div className="flex items-center gap-2 text-[8.5px]">
            <label className="flex items-center gap-1">Color <input type="color" value={s.dropShadowColor || '#000000'} onChange={(e) => patchStyle({ dropShadowEnabled: true, dropShadowColor: e.target.value })} className="w-5 h-4 bg-transparent border-0 cursor-pointer" /></label>
            <label className="flex-1">Opacity {Math.round((s.dropShadowOpacity ?? 0.52) * 100)}%
              <input type="range" min={0} max={1} step={0.05} value={s.dropShadowOpacity ?? 0.52} onChange={(e) => patchStyle({ dropShadowEnabled: true, dropShadowOpacity: Number(e.target.value) })} className="w-full accent-amber-400" />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-1 text-[8.5px]">
            <label>X {s.dropShadowX ?? 0}px<input type="range" min={-40} max={40} value={s.dropShadowX ?? 0} onChange={(e) => patchStyle({ dropShadowEnabled: true, dropShadowX: Number(e.target.value) })} className="w-full accent-amber-400" /></label>
            <label>Y {s.dropShadowY ?? 14}px<input type="range" min={-40} max={50} value={s.dropShadowY ?? 14} onChange={(e) => patchStyle({ dropShadowEnabled: true, dropShadowY: Number(e.target.value) })} className="w-full accent-amber-400" /></label>
            <label>Blur {s.dropShadowBlur ?? 28}px<input type="range" min={0} max={80} value={s.dropShadowBlur ?? 28} onChange={(e) => patchStyle({ dropShadowEnabled: true, dropShadowBlur: Number(e.target.value) })} className="w-full accent-cyan-400" /></label>
            <label>Spread {s.dropShadowSpread ?? -2}px<input type="range" min={-20} max={30} value={s.dropShadowSpread ?? -2} onChange={(e) => patchStyle({ dropShadowEnabled: true, dropShadowSpread: Number(e.target.value) })} className="w-full accent-violet-400" /></label>
          </div>
        </div>
      )}
    </div>
  );
};
