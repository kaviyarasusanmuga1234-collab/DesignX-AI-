import React from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

interface ScrollAnchorDockOverlayProps {
  width: number;
  height: number;
  scrollTop: number;
  maxScroll: number;
  onScrollToFraction: (fraction: number) => void;
  onStepScroll?: (dir: 'up' | 'down') => void;
  isFixedViewport?: boolean;
}

const DOT_COUNT = 6;
const SECTION_LABELS = ['Top', 'Hero', 'Cards', 'Feed', 'Info', 'End'];

export const ScrollAnchorDockOverlay: React.FC<ScrollAnchorDockOverlayProps> = ({
  width,
  height,
  scrollTop,
  maxScroll,
  onScrollToFraction,
  onStepScroll,
  isFixedViewport = false,
}) => {
  const safeMax = Math.max(1, maxScroll);
  const progress = maxScroll > 0 ? Math.min(1, Math.max(0, scrollTop / safeMax)) : 0;
  const activeDotIdx = Math.min(DOT_COUNT - 1, Math.round(progress * (DOT_COUNT - 1)));

  const topBarY = 38;
  const topAnchorY = 66;
  const bottomAnchorY = height - 26;

  return (
    <div
      className={`${
        isFixedViewport ? 'fixed inset-0' : 'absolute inset-0'
      } pointer-events-none z-30 select-none`}
    >
      {/* Top Pinned Button Bar */}
      <div
        style={{ top: topBarY }}
        className="absolute inset-x-3 h-7 px-2 rounded-xl bg-[#090E1E]/88 border border-cyan-400/35 backdrop-blur-md shadow-[0_8px_24px_rgba(0,0,0,0.55)] flex items-center justify-between gap-1 pointer-events-auto"
      >
        <div className="flex items-center gap-1 min-w-0">
          {SECTION_LABELS.map((label, i) => {
            const frac = i / (DOT_COUNT - 1);
            const docked = progress >= frac - 0.08 && (i === activeDotIdx || progress >= frac);
            return (
              <button
                key={label}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onScrollToFraction(frac);
                }}
                title={`Jump to ${label}`}
                className={`px-1.5 py-0.5 rounded-md text-[9px] font-bold transition-all ${
                  activeDotIdx === i
                    ? 'bg-cyan-400 text-slate-950 shadow-[0_0_10px_rgba(34,211,238,0.85)]'
                    : docked
                      ? 'bg-violet-500/30 text-cyan-200 border border-cyan-400/30'
                      : 'text-slate-400 hover:text-white hover:bg-white/10'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {onStepScroll && maxScroll > 0 && (
          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onStepScroll('up');
              }}
              title="Scroll Up"
              className="w-5 h-5 rounded bg-white/10 hover:bg-cyan-500/30 text-cyan-200 flex items-center justify-center"
            >
              <ChevronUp className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onStepScroll('down');
              }}
              title="Scroll Down"
              className="w-5 h-5 rounded bg-white/10 hover:bg-cyan-500/30 text-cyan-200 flex items-center justify-center"
            >
              <ChevronDown className="w-3 h-3" />
            </button>
          </div>
        )}
      </div>

      {/* SVG 6-Dot Linked Motion Lines — Animate Upward to Top Sticky Bar on Scroll */}
      {!isFixedViewport && maxScroll > 0 && (
        <svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          className="absolute inset-0 pointer-events-none opacity-80"
        >
          <defs>
            <linearGradient id="dxScrollLinkLine" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.3" />
              <stop offset="60%" stopColor="#22D3EE" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#67E8F9" stopOpacity="1" />
            </linearGradient>
          </defs>
          {Array.from({ length: DOT_COUNT }).map((_, i) => {
            const xBottom = Math.round(((i + 1) / (DOT_COUNT + 1)) * width);
            const xTop = Math.round(38 + (i / (DOT_COUNT - 1)) * Math.max(120, width - 110));
            const threshold = i / DOT_COUNT;
            const localReach = Math.min(1, Math.max(0.14, (progress - threshold * 0.45) * 1.45));
            const currY = Math.round(bottomAnchorY - (bottomAnchorY - topAnchorY) * localReach);
            const currX = Math.round(xBottom + (xTop - xBottom) * localReach);
            const midY = Math.round((bottomAnchorY + currY) / 2);
            const isActive = i <= activeDotIdx;

            return (
              <g key={i}>
                <path
                  d={`M ${xBottom} ${bottomAnchorY} C ${xBottom} ${midY}, ${currX} ${midY}, ${currX} ${currY}`}
                  fill="none"
                  stroke="url(#dxScrollLinkLine)"
                  strokeWidth={isActive ? 1.8 : 1}
                  strokeDasharray={isActive ? undefined : '3 3'}
                  strokeOpacity={isActive ? 0.72 : 0.25}
                />
                <circle
                  cx={currX}
                  cy={currY}
                  r={isActive ? 3 : 2}
                  fill={isActive ? '#22D3EE' : '#8B5CF6'}
                />
              </g>
            );
          })}
        </svg>
      )}

      {/* Bottom 6-Dot Linked Scroll Dock */}
      <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-full bg-[#090E1E]/90 border border-cyan-400/40 backdrop-blur-md shadow-[0_8px_24px_rgba(0,0,0,0.65)] flex items-center gap-2 pointer-events-auto">
        {Array.from({ length: DOT_COUNT }).map((_, i) => {
          const frac = i / (DOT_COUNT - 1);
          const isCurrent = activeDotIdx === i;
          const isPassed = i < activeDotIdx;
          return (
            <button
              key={i}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onScrollToFraction(frac);
              }}
              title={`Scroll to ${SECTION_LABELS[i]} (${Math.round(frac * 100)}%)`}
              className={`rounded-full transition-all duration-300 ${
                isCurrent
                  ? 'w-4 h-2 bg-cyan-300 shadow-[0_0_12px_rgba(34,211,238,0.95)]'
                  : isPassed
                    ? 'w-2 h-2 bg-emerald-400'
                    : 'w-2 h-2 bg-slate-500 hover:bg-slate-300'
              }`}
            />
          );
        })}
      </div>
    </div>
  );
};
