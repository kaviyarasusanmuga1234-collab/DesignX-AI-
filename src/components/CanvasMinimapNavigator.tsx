import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Compass,
  FolderOpen,
  Layers,
  Map as MapIcon,
  Maximize2,
  Minus,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { DesignFrame, DesignPage } from '../types/design';
import { resetAllHudPositions } from './DraggableHudWidget';

interface CanvasMinimapNavigatorProps {
  pages: DesignPage[];
  activePage: DesignPage;
  selectedFrameId: string | null;
  zoom: number;
  pan: { x: number; y: number };
  viewportSize: { width: number; height: number };
  onZoomStep: (direction: 'in' | 'out') => void;
  onFitAll: () => void;
  onPanToCanvasPoint: (canvasX: number, canvasY: number) => void;
  onJumpToPageFrame: (pageId: string, frameId?: string) => void;
}

export const CanvasMinimapNavigator: React.FC<CanvasMinimapNavigatorProps> = ({
  pages,
  activePage,
  selectedFrameId,
  zoom,
  pan,
  viewportSize,
  onZoomStep,
  onFitAll,
  onPanToCanvasPoint,
  onJumpToPageFrame,
}) => {
  const [expanded, setExpanded] = useState(true);
  const [tab, setTab] = useState<'map' | 'pages'>('map');

  const MAP_W = 228;
  const MAP_H = 128;

  const bounds = useMemo(() => {
    if (!activePage.frames.length) {
      return { minX: 0, minY: 0, maxX: 1000, maxY: 800, scale: 0.15, offsetX: 10, offsetY: 10 };
    }
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const f of activePage.frames) {
      minX = Math.min(minX, f.x);
      minY = Math.min(minY, f.y);
      maxX = Math.max(maxX, f.x + f.width);
      maxY = Math.max(maxY, f.y + f.height);
    }
    const pad = 160;
    minX -= pad;
    minY -= pad;
    maxX += pad;
    maxY += pad;
    const worldW = Math.max(400, maxX - minX);
    const worldH = Math.max(300, maxY - minY);
    const scale = Math.min((MAP_W - 16) / worldW, (MAP_H - 16) / worldH);
    const offsetX = (MAP_W - worldW * scale) / 2;
    const offsetY = (MAP_H - worldH * scale) / 2;
    return { minX, minY, maxX, maxY, scale, offsetX, offsetY };
  }, [activePage.frames]);

  // Live viewport rectangle in world coordinates
  const vpWorldX = -pan.x / zoom;
  const vpWorldY = -pan.y / zoom;
  const vpWorldW = (viewportSize.width || 900) / zoom;
  const vpWorldH = (viewportSize.height || 640) / zoom;

  const vpBox = {
    x: bounds.offsetX + (vpWorldX - bounds.minX) * bounds.scale,
    y: bounds.offsetY + (vpWorldY - bounds.minY) * bounds.scale,
    w: Math.max(16, vpWorldW * bounds.scale),
    h: Math.max(12, vpWorldH * bounds.scale),
  };

  const handleMinimapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;
    const worldX = bounds.minX + (clickX - bounds.offsetX) / bounds.scale;
    const worldY = bounds.minY + (clickY - bounds.offsetY) / bounds.scale;
    onPanToCanvasPoint(worldX, worldY);
  };

  return (
    <div className="flex flex-col gap-2 select-none">
      {/* Collapsible Minimap + Page/Frame Jump Card */}
      {expanded && (
        <div className="w-[248px] rounded-2xl bg-[#0C1121]/95 border border-[#232D4F] shadow-[0_18px_50px_rgba(0,0,0,0.65)] backdrop-blur-xl overflow-hidden">
          <div className="px-2.5 py-2 border-b border-white/8 flex items-center justify-between gap-1">
            <div className="flex items-center gap-1 bg-[#121930] p-0.5 rounded-lg">
              <button
                type="button"
                onClick={() => setTab('map')}
                className={`px-2 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1 transition-colors ${
                  tab === 'map' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <MapIcon className="w-3 h-3" />
                <span>Map</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('pages')}
                className={`px-2 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1 transition-colors ${
                  tab === 'pages' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Compass className="w-3 h-3" />
                <span>Pages ({pages.length})</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => setExpanded(false)}
              title="Minimize map"
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/5"
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
          </div>

          {tab === 'map' ? (
            <div className="p-2.5 space-y-2">
              <div
                onClick={handleMinimapClick}
                title="Click anywhere to jump viewport"
                className="relative rounded-xl bg-[#070A13] border border-white/10 overflow-hidden cursor-crosshair"
                style={{ width: MAP_W, height: MAP_H }}
              >
                {/* Miniature Frames */}
                {activePage.frames.map((frame: DesignFrame) => {
                  const fx = bounds.offsetX + (frame.x - bounds.minX) * bounds.scale;
                  const fy = bounds.offsetY + (frame.y - bounds.minY) * bounds.scale;
                  const fw = Math.max(8, frame.width * bounds.scale);
                  const fh = Math.max(10, frame.height * bounds.scale);
                  const isSel = selectedFrameId === frame.id;
                  return (
                    <div
                      key={frame.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        onJumpToPageFrame(activePage.id, frame.id);
                      }}
                      title={`Jump to ${frame.name}`}
                      style={{
                        left: fx,
                        top: fy,
                        width: fw,
                        height: fh,
                        background:
                          frame.backgroundType === 'gradient'
                            ? frame.gradient
                            : frame.backgroundColor,
                      }}
                      className={`absolute rounded-[3px] overflow-hidden cursor-pointer transition-all ${
                        isSel
                          ? 'ring-1.5 ring-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.65)]'
                          : 'ring-1 ring-white/25 opacity-85 hover:opacity-100'
                      }`}
                    >
                      {frame.elements.slice(0, 12).map((el) => (
                        <div
                          key={el.id}
                          style={{
                            left: `${(el.x / frame.width) * 100}%`,
                            top: `${(el.y / frame.height) * 100}%`,
                            width: `${Math.max(8, (el.width / frame.width) * 100)}%`,
                            height: `${Math.max(5, (el.height / frame.height) * 100)}%`,
                          }}
                          className="absolute bg-white/35 rounded-[1px]"
                        />
                      ))}
                    </div>
                  );
                })}

                {/* Live Viewport Box */}
                <div
                  style={{
                    left: vpBox.x,
                    top: vpBox.y,
                    width: vpBox.w,
                    height: vpBox.h,
                  }}
                  className="absolute border border-cyan-400 bg-cyan-400/12 rounded-[3px] pointer-events-none"
                />
              </div>

              {/* Quick Frame Jump Chips */}
              <div className="max-h-24 overflow-y-auto space-y-1 pr-0.5">
                {activePage.frames.map((frame, i) => (
                  <button
                    key={frame.id}
                    type="button"
                    onClick={() => onJumpToPageFrame(activePage.id, frame.id)}
                    className={`w-full px-2 py-1 rounded-lg text-[11px] flex items-center justify-between gap-2 transition-colors ${
                      selectedFrameId === frame.id
                        ? 'bg-violet-600/30 text-white border border-violet-500/40'
                        : 'text-slate-300 hover:bg-white/5'
                    }`}
                  >
                    <span className="truncate flex items-center gap-1.5">
                      <Layers className="w-3 h-3 text-cyan-400 shrink-0" />
                      <span className="truncate">{frame.name}</span>
                    </span>
                    <span className="text-[10px] font-mono text-slate-500 shrink-0">#{i + 1}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="p-2 max-h-56 overflow-y-auto space-y-1.5">
              {pages.map((p) => {
                const isActivePage = p.id === activePage.id;
                return (
                  <div
                    key={p.id}
                    className={`rounded-xl border overflow-hidden ${
                      isActivePage
                        ? 'bg-violet-600/12 border-violet-500/40'
                        : 'bg-[#101629] border-white/5'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onJumpToPageFrame(p.id, p.frames[0]?.id)}
                      className="w-full px-2.5 py-1.5 flex items-center justify-between text-xs font-semibold text-white hover:bg-white/5"
                    >
                      <span className="flex items-center gap-1.5 truncate">
                        <FolderOpen className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                        <span className="truncate">{p.name}</span>
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">{p.frames.length}</span>
                    </button>
                    <div className="px-1.5 pb-1.5 space-y-0.5">
                      {p.frames.map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => onJumpToPageFrame(p.id, f.id)}
                          className={`w-full px-2 py-1 rounded-md text-[11px] text-left truncate flex items-center justify-between ${
                            isActivePage && selectedFrameId === f.id
                              ? 'bg-cyan-500/20 text-cyan-200'
                              : 'text-slate-400 hover:text-white hover:bg-white/5'
                          }`}
                        >
                          <span className="truncate">↳ {f.name}</span>
                          <span className="text-[9px] font-mono opacity-70">{f.device}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Compact Zoom In / Zoom Out / Fit + Map Toggle Pill */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0C1121]/95 border border-[#232D4F] shadow-xl backdrop-blur-md w-fit">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          title={expanded ? 'Hide Canvas Map' : 'Show Canvas Map & Pages'}
          className={`p-1.5 rounded-lg transition-colors flex items-center gap-1 text-xs ${
            expanded
              ? 'bg-violet-600/25 text-violet-200'
              : 'text-slate-300 hover:text-white hover:bg-white/5'
          }`}
        >
          <MapIcon className="w-3.5 h-3.5" />
          {!expanded && <ChevronUp className="w-3 h-3" />}
        </button>

        <div className="w-px h-4 bg-white/10 mx-0.5" />

        <button
          type="button"
          onClick={() => onZoomStep('out')}
          title="Zoom Out (anchored to center)"
          className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={onFitAll}
          title="Fit all frames to screen"
          className="px-2 py-1 rounded-lg text-[11px] font-mono tabular-nums font-semibold text-slate-100 hover:bg-white/10 min-w-[46px] text-center"
        >
          {Math.round(zoom * 100)}%
        </button>

        <button
          type="button"
          onClick={() => onZoomStep('in')}
          title="Zoom In (anchored to center)"
          className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={onFitAll}
          title="Center & Fit Canvas"
          className="p-1.5 rounded-lg text-cyan-300 hover:text-white hover:bg-cyan-500/20"
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={resetAllHudPositions}
          title="Reset all movable toolbar positions"
          className="p-1.5 rounded-lg text-slate-400 hover:text-amber-300 hover:bg-white/10"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
