import React, { useEffect, useRef, useState } from 'react';
import { GripVertical } from 'lucide-react';

const HUD_STORAGE_KEY = 'jarvis_canvas_hud_offsets_v1';

export function resetAllHudPositions() {
  try {
    localStorage.removeItem(HUD_STORAGE_KEY);
    window.dispatchEvent(new CustomEvent('jarvis-hud-reset'));
  } catch {
    // ignore storage errors
  }
}

function readStoredOffset(widgetId: string): { dx: number; dy: number } {
  try {
    const raw = localStorage.getItem(HUD_STORAGE_KEY);
    if (!raw) return { dx: 0, dy: 0 };
    const parsed = JSON.parse(raw);
    const entry = parsed?.[widgetId];
    if (typeof entry?.dx === 'number' && typeof entry?.dy === 'number') {
      return { dx: entry.dx, dy: entry.dy };
    }
  } catch {
    // ignore
  }
  return { dx: 0, dy: 0 };
}

function writeStoredOffset(widgetId: string, offset: { dx: number; dy: number }) {
  try {
    const raw = localStorage.getItem(HUD_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    parsed[widgetId] = offset;
    localStorage.setItem(HUD_STORAGE_KEY, JSON.stringify(parsed));
  } catch {
    // ignore
  }
}

interface DraggableHudWidgetProps {
  widgetId: string;
  className?: string;
  handleTitle?: string;
  children: React.ReactNode;
}

/**
 * Wraps any floating canvas editing panel (Zoom, Timeline, Device Bar, Auto-Layout, Canvas Map)
 * so the user can freely drag and reposition it anywhere in the workspace.
 */
export const DraggableHudWidget: React.FC<DraggableHudWidgetProps> = ({
  widgetId,
  className = '',
  handleTitle = 'Drag to reposition panel anywhere',
  children,
}) => {
  const [offset, setOffset] = useState<{ dx: number; dy: number }>(() =>
    readStoredOffset(widgetId)
  );
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origDx: number;
    origDy: number;
  }>({ active: false, startX: 0, startY: 0, origDx: 0, origDy: 0 });

  useEffect(() => {
    const onReset = () => setOffset({ dx: 0, dy: 0 });
    window.addEventListener('jarvis-hud-reset', onReset);
    return () => window.removeEventListener('jarvis-hud-reset', onReset);
  }, []);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!dragRef.current.active) return;
      const nextDx = Math.round(dragRef.current.origDx + (e.clientX - dragRef.current.startX));
      const nextDy = Math.round(dragRef.current.origDy + (e.clientY - dragRef.current.startY));
      setOffset({ dx: nextDx, dy: nextDy });
    };
    const onUp = () => {
      if (!dragRef.current.active) return;
      dragRef.current.active = false;
      setDragging(false);
      setOffset((current) => {
        writeStoredOffset(widgetId, current);
        return current;
      });
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [widgetId]);

  return (
    <div
      style={{
        transform: `translate3d(${offset.dx}px, ${offset.dy}px, 0)`,
      }}
      onMouseDown={(e) => e.stopPropagation()}
      className={`group/hud flex items-center gap-0.5 ${dragging ? 'z-50 ring-1 ring-cyan-400/60 rounded-2xl' : ''} ${className}`}
    >
      <button
        type="button"
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.stopPropagation();
          dragRef.current = {
            active: true,
            startX: e.clientX,
            startY: e.clientY,
            origDx: offset.dx,
            origDy: offset.dy,
          };
          setDragging(true);
        }}
        onDoubleClick={() => {
          setOffset({ dx: 0, dy: 0 });
          writeStoredOffset(widgetId, { dx: 0, dy: 0 });
        }}
        title={`${handleTitle} · Double-click to reset`}
        className="w-5 self-stretch min-h-[28px] rounded-l-xl bg-[#0E1324]/90 hover:bg-cyan-500/20 border border-r-0 border-[#1E2642] text-slate-500 hover:text-cyan-300 flex items-center justify-center cursor-grab active:cursor-grabbing shrink-0 touch-none"
      >
        <GripVertical className="w-3 h-3" />
      </button>
      {children}
    </div>
  );
};
