import React, { useEffect, useRef, useState } from 'react';
import { Film, GripHorizontal, Play, Sparkles, Wand2, X } from 'lucide-react';
import { AnimationType, DesignFrame, FxEffectType, PageTransitionType } from '../types/design';

export interface StaggerPresetConfig {
  id: string;
  label: string;
  subtitle: string;
  entrance: AnimationType;
  stepDelay: number;
  duration: number;
  easing: 'ease' | 'ease-in' | 'ease-out' | 'ease-in-out' | 'cubic-bezier(0.16, 1, 0.3, 1)';
  iterationCount: '1' | 'infinite';
  fxEffect?: FxEffectType;
  fxColor?: string;
}

export const PROFESSIONAL_STAGGER_PRESETS: StaggerPresetConfig[] = [
  {
    id: 'hero-cascade',
    label: 'Hero Cascade',
    subtitle: '0.08s spring rise',
    entrance: 'slideUp',
    stepDelay: 0.08,
    duration: 0.62,
    easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
    iterationCount: '1',
  },
  {
    id: 'cinematic-fade',
    label: 'Cinematic Fade',
    subtitle: '0.12s smooth dissolve',
    entrance: 'fadeIn',
    stepDelay: 0.12,
    duration: 0.72,
    easing: 'ease-out',
    iterationCount: '1',
  },
  {
    id: 'elastic-pop',
    label: 'Elastic Pop',
    subtitle: '0.07s scale wave',
    entrance: 'scale',
    stepDelay: 0.07,
    duration: 0.56,
    easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
    iterationCount: '1',
  },
  {
    id: 'side-sweep',
    label: 'Side Sweep',
    subtitle: '0.09s editorial slide',
    entrance: 'slideLeft',
    stepDelay: 0.09,
    duration: 0.6,
    easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
    iterationCount: '1',
  },
  {
    id: 'ambient-float',
    label: 'Ambient Float',
    subtitle: 'Continuous wave',
    entrance: 'float',
    stepDelay: 0.16,
    duration: 2.6,
    easing: 'ease-in-out',
    iterationCount: 'infinite',
  },
  {
    id: 'dot-morph',
    label: 'Dot → Morph',
    subtitle: 'Glowing dot bloom',
    entrance: 'dotMorph',
    stepDelay: 0.15,
    duration: 2.4,
    easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
    iterationCount: '1',
    fxEffect: 'neon-glow',
    fxColor: '#38BDF8',
  },
  {
    id: 'orbital-spin',
    label: 'Orbital Spin',
    subtitle: 'Rotational reveal',
    entrance: 'orbitalSpin',
    stepDelay: 0.1,
    duration: 0.95,
    easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
    iterationCount: '1',
    fxEffect: 'neon-glow',
    fxColor: '#8B5CF6',
  },
];

interface EntranceTimelineDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeFrame: DesignFrame | null;
  pageTransition: PageTransitionType;
  onPageTransitionChange: (next: PageTransitionType) => void;
  onSelectElement: (frameId: string, elementId: string) => void;
  onUpdateElementAnimation: (
    frameId: string,
    elementId: string,
    patch: { entrance?: AnimationType; duration?: number; delay?: number }
  ) => void;
  onAutoStaggerFrame: (frameId: string, entrance: AnimationType) => void;
  onApplyStaggerPreset?: (frameId: string, preset: StaggerPresetConfig) => void;
  onReplayAnimations: () => void;
}

const TIMELINE_POS_KEY = 'jarvis_timeline_drawer_offset_v1';

export const EntranceTimelineDrawer: React.FC<EntranceTimelineDrawerProps> = ({
  isOpen,
  onClose,
  activeFrame,
  pageTransition,
  onPageTransitionChange,
  onSelectElement,
  onUpdateElementAnimation,
  onAutoStaggerFrame,
  onApplyStaggerPreset,
  onReplayAnimations,
}) => {
  const [offset, setOffset] = useState<{ dx: number; dy: number }>(() => {
    try {
      const raw = localStorage.getItem(TIMELINE_POS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (typeof parsed?.dx === 'number' && typeof parsed?.dy === 'number') return parsed;
      }
    } catch {
      // ignore
    }
    return { dx: 0, dy: 0 };
  });
  const dragRef = useRef<{ active: boolean; sx: number; sy: number; ox: number; oy: number }>({
    active: false,
    sx: 0,
    sy: 0,
    ox: 0,
    oy: 0,
  });

  useEffect(() => {
    const onReset = () => {
      setOffset({ dx: 0, dy: 0 });
      try {
        localStorage.removeItem(TIMELINE_POS_KEY);
      } catch {
        // ignore
      }
    };
    window.addEventListener('jarvis-hud-reset', onReset);
    return () => window.removeEventListener('jarvis-hud-reset', onReset);
  }, []);

  if (!isOpen) return null;

  return (
    <div
      style={{ transform: `translate3d(${offset.dx}px, ${offset.dy}px, 0)` }}
      className="absolute bottom-20 right-4 z-40 w-[460px] max-w-[calc(100vw-2rem)] rounded-2xl bg-[#0C1121]/96 border border-[#242F52] shadow-[0_24px_64px_rgba(0,0,0,0.78)] backdrop-blur-xl overflow-hidden"
    >
      {/* Draggable Header */}
      <div
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          dragRef.current = { active: true, sx: e.clientX, sy: e.clientY, ox: offset.dx, oy: offset.dy };
        }}
        onPointerMove={(e) => {
          if (!dragRef.current.active) return;
          setOffset({
            dx: Math.round(dragRef.current.ox + (e.clientX - dragRef.current.sx)),
            dy: Math.round(dragRef.current.oy + (e.clientY - dragRef.current.sy)),
          });
        }}
        onPointerUp={() => {
          if (!dragRef.current.active) return;
          dragRef.current.active = false;
          setOffset((curr) => {
            try {
              localStorage.setItem(TIMELINE_POS_KEY, JSON.stringify(curr));
            } catch {
              // ignore
            }
            return curr;
          });
        }}
        onDoubleClick={() => {
          setOffset({ dx: 0, dy: 0 });
          try {
            localStorage.removeItem(TIMELINE_POS_KEY);
          } catch {
            // ignore
          }
        }}
        title="Drag header to move anywhere · Double-click to reset position"
        className="px-4 py-2.5 border-b border-white/10 flex items-center justify-between gap-2 bg-[#10162A] cursor-grab active:cursor-grabbing select-none"
      >
        <div className="flex items-center gap-2">
          <GripHorizontal className="w-3.5 h-3.5 text-slate-500" />
          <Film className="w-4 h-4 text-cyan-400" />
          <span className="text-xs font-bold text-white">Entrance Presets & Page Transitions</span>
        </div>
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="flex items-center gap-1.5"
        >
          <button
            type="button"
            onClick={onReplayAnimations}
            className="px-2.5 py-1 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-[11px] font-semibold flex items-center gap-1"
          >
            <Play className="w-3 h-3 fill-current" />
            <span>Play</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Smooth Page Transition Selector */}
      <div className="px-4 py-2 border-b border-white/8 flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-slate-300">Page Transition</span>
        <div className="flex items-center gap-1">
          {(['fade', 'slide', 'scale', 'blur'] as PageTransitionType[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => onPageTransitionChange(mode)}
              className={`px-2 py-1 rounded-md text-[11px] capitalize transition-colors ${
                pageTransition === mode
                  ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/40 font-semibold'
                  : 'bg-[#12192E] text-slate-400 hover:text-white'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      {/* Professional Stagger Entrance Presets Grid */}
      {activeFrame && (
        <div className="px-4 py-2.5 border-b border-white/8 bg-[#0A0F1D] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1">
              <Wand2 className="w-3 h-3" />
              <span>Pro Stagger Presets · {activeFrame.name}</span>
            </span>
            <span className="text-[10px] text-slate-500">{activeFrame.elements.length} layers</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {PROFESSIONAL_STAGGER_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  if (onApplyStaggerPreset) {
                    onApplyStaggerPreset(activeFrame.id, preset);
                  } else {
                    onAutoStaggerFrame(activeFrame.id, preset.entrance);
                  }
                  onReplayAnimations();
                }}
                className="px-2 py-1.5 rounded-lg bg-[#121A32] hover:bg-violet-600/30 border border-white/10 hover:border-violet-400/50 text-left transition-all"
              >
                <div className="text-[10px] font-bold text-white truncate">{preset.label}</div>
                <div className="text-[9px] text-slate-400 truncate">{preset.subtitle}</div>
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                onAutoStaggerFrame(activeFrame.id, 'none');
                onReplayAnimations();
              }}
              className="px-2 py-1.5 rounded-lg bg-white/5 hover:bg-rose-500/20 border border-white/10 text-left transition-all"
            >
              <div className="text-[10px] font-bold text-slate-300">Clear All</div>
              <div className="text-[9px] text-slate-500">Reset motion</div>
            </button>
          </div>
        </div>
      )}

      {/* Element Entrance Tracks */}
      <div className="max-h-52 overflow-y-auto p-3 space-y-2">
        {activeFrame && activeFrame.elements.length > 0 ? (
          activeFrame.elements.map((el) => {
            const leftPct = Math.min(82, (el.animation.delay / 3.5) * 100);
            const widthPct = Math.max(
              12,
              Math.min(100 - leftPct, (el.animation.duration / 3.5) * 100)
            );
            const trackLabel = el.animation.customName || el.animation.entrance;
            const hasMotion = Boolean(el.animation.customName || el.animation.entrance !== 'none');
            return (
              <div
                key={el.id}
                onClick={() => onSelectElement(activeFrame.id, el.id)}
                className="p-2 rounded-xl bg-[#11172B] border border-white/6 hover:border-violet-500/40 cursor-pointer space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-slate-200 truncate">{el.name}</span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <select
                      value={el.animation.entrance}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) =>
                        onUpdateElementAnimation(activeFrame.id, el.id, {
                          entrance: e.target.value as AnimationType,
                        })
                      }
                      className="bg-[#090D18] border border-white/10 rounded px-1.5 py-0.5 text-[10px] text-cyan-200 outline-none"
                    >
                      <option value="none">None</option>
                      <option value="fadeIn">Fade In</option>
                      <option value="slideUp">Slide Up</option>
                      <option value="slideLeft">Slide Left</option>
                      <option value="scale">Scale</option>
                      <option value="bounce">Bounce</option>
                      <option value="rotate">Rotate 360°</option>
                      <option value="float">Float</option>
                      <option value="dotMorph">Dot → Morph</option>
                      <option value="orbitalSpin">Orbital Spin</option>
                      <option value="neonPulse">Neon Pulse</option>
                    </select>
                    <span className="text-[10px] font-mono tabular-nums text-slate-400">
                      {el.animation.delay.toFixed(2)}s · {el.animation.duration.toFixed(1)}s
                    </span>
                  </div>
                </div>

                {/* Interactive Timeline Track Bar */}
                <div className="relative h-4 rounded-md bg-[#070A13] border border-white/5 overflow-hidden">
                  <div
                    style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                    className={`absolute top-0.5 bottom-0.5 rounded px-1.5 flex items-center text-[9px] font-semibold text-white truncate ${
                      !hasMotion
                        ? 'bg-slate-700/60'
                        : el.animation.customName
                          ? 'bg-gradient-to-r from-fuchsia-600 to-cyan-500'
                          : 'bg-gradient-to-r from-violet-600 to-cyan-500'
                    }`}
                  >
                    {trackLabel}
                  </div>
                </div>

                {/* Quick Delay & Duration Sliders */}
                <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                  <span className="text-[9px] text-slate-500">Delay</span>
                  <input
                    type="range"
                    min={0}
                    max={2.5}
                    step={0.05}
                    value={el.animation.delay}
                    onChange={(e) =>
                      onUpdateElementAnimation(activeFrame.id, el.id, {
                        delay: Number(e.target.value),
                      })
                    }
                    className="flex-1 h-1 accent-violet-500"
                  />
                  <span className="text-[9px] text-slate-500">Dur</span>
                  <input
                    type="range"
                    min={0.2}
                    max={5}
                    step={0.1}
                    value={el.animation.duration}
                    onChange={(e) =>
                      onUpdateElementAnimation(activeFrame.id, el.id, {
                        duration: Number(e.target.value),
                      })
                    }
                    className="flex-1 h-1 accent-cyan-400"
                  />
                </div>
              </div>
            );
          })
        ) : (
          <div className="py-6 text-center text-xs text-slate-400 flex flex-col items-center gap-1.5">
            <Sparkles className="w-5 h-5 text-violet-400" />
            <span>Select a frame with elements to animate their entrance timeline.</span>
          </div>
        )}
      </div>
    </div>
  );
};
