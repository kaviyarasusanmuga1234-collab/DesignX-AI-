import React, { useEffect, useRef, useState } from 'react';
import {
  ClipboardPaste,
  Copy,
  Film,
  GripHorizontal,
  Pause,
  Play,
  Repeat,
  SkipBack,
  SkipForward,
  Sparkles,
  Trash2,
  Wand2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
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
  const [playing, setPlaying] = useState(false);
  const [loop, setLoop] = useState(true);
  const [speed, setSpeed] = useState<0.5 | 1 | 1.5 | 2>(1);
  const [zoom, setZoom] = useState(1);
  const [playhead, setPlayhead] = useState(0);
  const [trackFilter, setTrackFilter] = useState<'all' | 'motion' | 'audio' | 'video'>('all');
  const [copiedKeyframe, setCopiedKeyframe] = useState<{
    entrance: AnimationType;
    duration: number;
    delay: number;
  } | null>(null);

  const maxTimelineSec = Number((4 / zoom).toFixed(2));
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

  useEffect(() => {
    if (!playing || !isOpen) return;
    let last = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const dt = ((now - last) / 1000) * speed;
      last = now;
      setPlayhead((prev) => {
        const next = prev + dt;
        if (next >= maxTimelineSec) {
          if (loop) {
            onReplayAnimations();
            return 0;
          }
          setPlaying(false);
          return maxTimelineSec;
        }
        return next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed, loop, maxTimelineSec, isOpen, onReplayAnimations]);

  if (!isOpen) return null;

  const visibleElements = (activeFrame?.elements || []).filter((el) => {
    if (trackFilter === 'audio') return el.type === 'audio' || (el.animation.soundBindings?.length || 0) > 0;
    if (trackFilter === 'video') return el.type === 'video' || Boolean(el.props.backgroundVideo);
    if (trackFilter === 'motion') {
      return el.animation.entrance !== 'none' || Boolean(el.animation.customName) || (el.animation.multiAnimations?.length || 0) > 0;
    }
    return true;
  });

  const playheadPct = Math.max(0, Math.min(100, (playhead / maxTimelineSec) * 100));

  return (
    <div
      style={{ transform: `translate3d(${offset.dx}px, ${offset.dy}px, 0)` }}
      className="absolute bottom-20 right-4 z-40 w-[560px] max-w-[calc(100vw-2rem)] rounded-2xl bg-[#0C1121]/96 border border-[#242F52] shadow-[0_24px_64px_rgba(0,0,0,0.78)] backdrop-blur-xl overflow-hidden"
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
        <div className="flex items-center gap-2 min-w-0">
          <GripHorizontal className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          <Film className="w-4 h-4 text-cyan-400 shrink-0" />
          <span className="text-xs font-bold text-white truncate">
            Animation & Keyframe Timeline
          </span>
        </div>
        <div onPointerDown={(e) => e.stopPropagation()} className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setPlayhead((p) => Math.max(0, Number((p - 0.1).toFixed(2))))}
            title="Step back 0.1s"
            className="p-1 rounded-lg bg-[#141D36] text-slate-300 hover:text-white"
          >
            <SkipBack className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => {
              if (!playing) onReplayAnimations();
              setPlaying((v) => !v);
            }}
            className="px-2.5 py-1 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-[11px] font-semibold flex items-center gap-1"
          >
            {playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3 fill-current" />}
            <span>{playing ? 'Pause' : 'Play'}</span>
          </button>
          <button
            type="button"
            onClick={() => setPlayhead((p) => Math.min(maxTimelineSec, Number((p + 0.1).toFixed(2))))}
            title="Step forward 0.1s"
            className="p-1 rounded-lg bg-[#141D36] text-slate-300 hover:text-white"
          >
            <SkipForward className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => setLoop((v) => !v)}
            title="Toggle loop"
            className={`p-1 rounded-lg ${loop ? 'bg-cyan-500/25 text-cyan-200' : 'bg-[#141D36] text-slate-400 hover:text-white'}`}
          >
            <Repeat className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 ml-1"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Transport Bar: Speed, Zoom, Playhead Scrubber, Track Filter */}
      <div className="px-3.5 py-2 border-b border-white/8 bg-[#0A0F1D] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          {(['all', 'motion', 'audio', 'video'] as const).map((tf) => (
            <button
              key={tf}
              type="button"
              onClick={() => setTrackFilter(tf)}
              className={`px-2 py-0.5 rounded text-[10px] font-semibold capitalize ${
                trackFilter === tf
                  ? 'bg-violet-600/35 text-white border border-violet-400/40'
                  : 'text-slate-400 hover:text-white bg-white/5'
              }`}
            >
              {tf}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <select
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value) as 0.5 | 1 | 1.5 | 2)}
            className="px-1.5 py-0.5 rounded bg-[#12192E] border border-white/10 text-[10px] text-cyan-200 outline-none"
          >
            <option value={0.5}>0.5×</option>
            <option value={1}>1×</option>
            <option value={1.5}>1.5×</option>
            <option value={2}>2×</option>
          </select>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
            title="Zoom out timeline"
            className="p-0.5 rounded text-slate-400 hover:text-white"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="text-[10px] font-mono text-slate-400">{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))}
            title="Zoom in timeline"
            className="p-0.5 rounded text-slate-400 hover:text-white"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Interactive Time Ruler / Playhead Scrubber */}
      <div className="px-4 py-1.5 border-b border-white/8 bg-[#080C17] flex items-center gap-2">
        <span className="text-[10px] font-mono text-cyan-300 w-10 shrink-0 tabular-nums">
          {playhead.toFixed(2)}s
        </span>
        <input
          type="range"
          min={0}
          max={maxTimelineSec}
          step={0.02}
          value={playhead}
          onChange={(e) => {
            setPlaying(false);
            setPlayhead(Number(e.target.value));
          }}
          className="flex-1 h-1.5 accent-cyan-400 cursor-pointer"
        />
        <span className="text-[10px] font-mono text-slate-500 w-10 text-right shrink-0 tabular-nums">
          {maxTimelineSec.toFixed(1)}s
        </span>
      </div>

      {/* Smooth Page Transition Selector */}
      <div className="px-4 py-1.5 border-b border-white/8 flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-slate-300">Page Transition</span>
        <div className="flex items-center gap-1">
          {(['fade', 'slide', 'scale', 'blur'] as PageTransitionType[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => onPageTransitionChange(mode)}
              className={`px-2 py-0.5 rounded-md text-[10px] capitalize transition-colors ${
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
        <div className="px-4 py-2 border-b border-white/8 bg-[#0A0F1D] space-y-1.5">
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
                className="px-2 py-1 rounded-lg bg-[#121A32] hover:bg-violet-600/30 border border-white/10 hover:border-violet-400/50 text-left transition-all"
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
              className="px-2 py-1 rounded-lg bg-white/5 hover:bg-rose-500/20 border border-white/10 text-left transition-all"
            >
              <div className="text-[10px] font-bold text-slate-300">Clear All</div>
              <div className="text-[9px] text-slate-500">Reset motion</div>
            </button>
          </div>
        </div>
      )}

      {/* Element Entrance Tracks */}
      <div className="max-h-56 overflow-y-auto p-3 space-y-2">
        {activeFrame && visibleElements.length > 0 ? (
          visibleElements.map((el) => {
            const leftPct = Math.min(88, (el.animation.delay / maxTimelineSec) * 100);
            const widthPct = Math.max(
              10,
              Math.min(100 - leftPct, (el.animation.duration / maxTimelineSec) * 100)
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
                  <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <select
                      value={el.animation.entrance}
                      onChange={(e) =>
                        onUpdateElementAnimation(activeFrame.id, el.id, {
                          entrance: e.target.value as AnimationType,
                        })
                      }
                      className="bg-[#090D18] border border-white/10 rounded px-1.5 py-0.5 text-[10px] text-cyan-200 outline-none"
                    >
                      <option value="none">None</option>
                      <option value="fadeIn">Fade In</option>
                      <option value="fadeOut">Fade Out</option>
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
                    <button
                      type="button"
                      title="Copy keyframe timing"
                      onClick={() =>
                        setCopiedKeyframe({
                          entrance: el.animation.entrance,
                          duration: el.animation.duration,
                          delay: el.animation.delay,
                        })
                      }
                      className="p-1 rounded bg-white/5 hover:bg-white/15 text-slate-400 hover:text-white"
                    >
                      <Copy className="w-2.5 h-2.5" />
                    </button>
                    {copiedKeyframe && (
                      <button
                        type="button"
                        title="Paste keyframe timing"
                        onClick={() => onUpdateElementAnimation(activeFrame.id, el.id, copiedKeyframe)}
                        className="p-1 rounded bg-cyan-500/20 hover:bg-cyan-500/35 text-cyan-200"
                      >
                        <ClipboardPaste className="w-2.5 h-2.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      title="Clear element keyframe"
                      onClick={() =>
                        onUpdateElementAnimation(activeFrame.id, el.id, {
                          entrance: 'none',
                          delay: 0,
                          duration: 0.6,
                        })
                      }
                      className="p-1 rounded bg-white/5 hover:bg-rose-500/25 text-slate-400 hover:text-rose-200"
                    >
                      <Trash2 className="w-2.5 h-2.5" />
                    </button>
                  </div>
                </div>

                {/* Interactive Timeline Track Bar with Playhead Marker */}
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
                  <div
                    style={{ left: `${playheadPct}%` }}
                    className="pointer-events-none absolute top-0 bottom-0 w-[1.5px] bg-cyan-300 shadow-[0_0_6px_rgba(34,211,238,0.9)]"
                  />
                </div>

                {/* Quick Delay & Duration Sliders */}
                <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                  <span className="text-[9px] text-slate-500">Delay</span>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(2.5, maxTimelineSec)}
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
                  <span className="text-[9px] font-mono text-slate-400 shrink-0 tabular-nums">
                    {el.animation.delay.toFixed(1)}s·{el.animation.duration.toFixed(1)}s
                  </span>
                </div>
              </div>
            );
          })
        ) : (
          <div className="py-6 text-center text-xs text-slate-400 flex flex-col items-center gap-1.5">
            <Sparkles className="w-5 h-5 text-violet-400" />
            <span>
              {trackFilter === 'all'
                ? 'Select a frame with elements to animate their entrance timeline.'
                : `No ${trackFilter} tracks found in this frame.`}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

