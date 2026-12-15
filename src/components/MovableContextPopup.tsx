import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { GripVertical, Move, Pin, PinOff, X } from 'lucide-react';

interface PinnedPopupState {
  pinned: boolean;
  x: number;
  y: number;
}

function readPinnedState(storageKey?: string): PinnedPopupState | null {
  if (!storageKey) return null;
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PinnedPopupState>;
    if (
      parsed?.pinned &&
      typeof parsed.x === 'number' &&
      Number.isFinite(parsed.x) &&
      typeof parsed.y === 'number' &&
      Number.isFinite(parsed.y)
    ) {
      return { pinned: true, x: parsed.x, y: parsed.y };
    }
  } catch {
    // ignore storage read errors
  }
  return null;
}

function writePinnedState(storageKey: string | undefined, state: PinnedPopupState | null) {
  if (!storageKey) return;
  try {
    if (!state || !state.pinned) {
      localStorage.removeItem(storageKey);
    } else {
      localStorage.setItem(storageKey, JSON.stringify(state));
    }
  } catch {
    // ignore storage write errors
  }
}

export interface MovableContextPopupProps {
  initialX: number;
  initialY: number;
  storageKey?: string;
  headerIcon?: React.ReactNode;
  headerTitle: React.ReactNode;
  onClose: () => void;
  className?: string;
  headerClassName?: string;
  compactHeader?: boolean;
  children: React.ReactNode;
}

/**
 * Fluid, GPU-accelerated draggable context popup with smooth spring settle transitions
 * and continuous viewport boundary collision detection (mount, drag, ResizeObserver, and window resize).
 */
export const MovableContextPopup: React.FC<MovableContextPopupProps> = ({
  initialX,
  initialY,
  storageKey = 'designx_context_popup_pinned_pos_v1',
  headerIcon,
  headerTitle,
  onClose,
  className = '',
  headerClassName = 'bg-[#121A34]',
  compactHeader = false,
  children,
}) => {
  const popupRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const [pinned, setPinned] = useState<boolean>(() => Boolean(readPinnedState(storageKey)?.pinned));
  const [pos, setPos] = useState<{ x: number; y: number }>(() => {
    const saved = readPinnedState(storageKey);
    return saved ? { x: saved.x, y: saved.y } : { x: initialX, y: initialY };
  });
  const [dragging, setDragging] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [edgeHit, setEdgeHit] = useState(false);

  const dragRef = useRef<{
    active: boolean;
    pointerId: number | null;
    captureEl: HTMLElement | null;
    startPointerX: number;
    startPointerY: number;
    origX: number;
    origY: number;
    width: number;
    height: number;
    lastDx: number;
    lastDy: number;
    hitBoundary: boolean;
  }>({
    active: false,
    pointerId: null,
    captureEl: null,
    startPointerX: 0,
    startPointerY: 0,
    origX: pos.x,
    origY: pos.y,
    width: 312,
    height: 360,
    lastDx: 0,
    lastDy: 0,
    hitBoundary: false,
  });

  const clampWithCollision = useCallback((x: number, y: number, w?: number, h?: number) => {
    const pad = 8;
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
    const rect = popupRef.current?.getBoundingClientRect();
    const boxW = Math.max(120, w ?? popupRef.current?.offsetWidth ?? rect?.width ?? 312);
    const boxH = Math.max(80, h ?? popupRef.current?.offsetHeight ?? rect?.height ?? 360);
    const maxX = Math.max(pad, vw - boxW - pad);
    const maxY = Math.max(pad, vh - Math.min(boxH, vh - pad * 2) - pad);

    const clampedX = Math.round(Math.min(maxX, Math.max(pad, x)));
    const clampedY = Math.round(Math.min(maxY, Math.max(pad, y)));
    const collided = clampedX !== Math.round(x) || clampedY !== Math.round(y);
    return { x: clampedX, y: clampedY, collided };
  }, []);

  // Gentle spring mount entrance
  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  // Re-sync position when right-clicked at a new spot (unless pinned)
  useEffect(() => {
    const saved = readPinnedState(storageKey);
    if (saved) {
      setPinned(true);
      const { x, y } = clampWithCollision(saved.x, saved.y);
      setPos({ x, y });
    } else {
      setPinned(false);
      const { x, y } = clampWithCollision(initialX, initialY);
      setPos({ x, y });
    }
  }, [initialX, initialY, storageKey, clampWithCollision]);

  // Clamp accurately before paint once rendered dimensions are known
  useLayoutEffect(() => {
    setPos((prev) => {
      const next = clampWithCollision(prev.x, prev.y);
      if (next.x === prev.x && next.y === prev.y) return prev;
      return { x: next.x, y: next.y };
    });
  }, [clampWithCollision]);

  // Continuous boundary collision detection on popup size change & viewport resize
  useEffect(() => {
    const reclamp = () => {
      if (dragRef.current.active) return;
      setPos((prev) => {
        const next = clampWithCollision(prev.x, prev.y);
        if (next.x === prev.x && next.y === prev.y) return prev;
        return { x: next.x, y: next.y };
      });
    };

    window.addEventListener('resize', reclamp);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && popupRef.current) {
      observer = new ResizeObserver(() => reclamp());
      observer.observe(popupRef.current);
    }

    return () => {
      window.removeEventListener('resize', reclamp);
      observer?.disconnect();
    };
  }, [clampWithCollision]);

  const flushVisualTransform = useCallback(() => {
    rafRef.current = null;
    if (popupRef.current && dragRef.current.active) {
      popupRef.current.style.transform = `translate3d(${dragRef.current.lastDx}px, ${dragRef.current.lastDy}px, 0) scale(1.015)`;
    }
  }, []);

  const finishDrag = useCallback(() => {
    if (!dragRef.current.active) return;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (dragRef.current.captureEl && dragRef.current.pointerId !== null) {
      try {
        if (dragRef.current.captureEl.hasPointerCapture(dragRef.current.pointerId)) {
          dragRef.current.captureEl.releasePointerCapture(dragRef.current.pointerId);
        }
      } catch {
        // ignore pointer capture errors
      }
    }

    const liveRect = popupRef.current?.getBoundingClientRect();
    const finalPos = clampWithCollision(
      dragRef.current.origX + dragRef.current.lastDx,
      dragRef.current.origY + dragRef.current.lastDy,
      liveRect?.width ?? dragRef.current.width,
      liveRect?.height ?? dragRef.current.height
    );

    dragRef.current.active = false;
    dragRef.current.pointerId = null;
    dragRef.current.captureEl = null;
    dragRef.current.lastDx = 0;
    dragRef.current.lastDy = 0;
    dragRef.current.hitBoundary = false;

    if (popupRef.current) {
      popupRef.current.style.transform = '';
    }
    setEdgeHit(false);
    setDragging(false);
    setPos({ x: finalPos.x, y: finalPos.y });
    if (pinned) {
      writePinnedState(storageKey, { pinned: true, x: finalPos.x, y: finalPos.y });
    }
  }, [clampWithCollision, pinned, storageKey]);

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      if (!dragRef.current.active) return;
      const rawDx = e.clientX - dragRef.current.startPointerX;
      const rawDy = e.clientY - dragRef.current.startPointerY;
      const liveW = popupRef.current?.offsetWidth ?? dragRef.current.width;
      const liveH = popupRef.current?.offsetHeight ?? dragRef.current.height;
      dragRef.current.width = liveW;
      dragRef.current.height = liveH;

      const clamped = clampWithCollision(
        dragRef.current.origX + rawDx,
        dragRef.current.origY + rawDy,
        liveW,
        liveH
      );
      dragRef.current.lastDx = clamped.x - dragRef.current.origX;
      dragRef.current.lastDy = clamped.y - dragRef.current.origY;

      if (clamped.collided !== dragRef.current.hitBoundary) {
        dragRef.current.hitBoundary = clamped.collided;
        setEdgeHit(clamped.collided);
      }

      if (rafRef.current === null) {
        rafRef.current = requestAnimationFrame(flushVisualTransform);
      }
    };

    const onPointerUp = () => finishDrag();

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, [clampWithCollision, finishDrag, flushVisualTransform]);

  const startDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, input, textarea, select, a, [data-no-drag]')) {
      return;
    }
    e.stopPropagation();
    const w = popupRef.current?.offsetWidth ?? 312;
    const h = popupRef.current?.offsetHeight ?? 360;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if capture unsupported
    }
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      captureEl: e.currentTarget,
      startPointerX: e.clientX,
      startPointerY: e.clientY,
      origX: pos.x,
      origY: pos.y,
      width: w,
      height: h,
      lastDx: 0,
      lastDy: 0,
      hitBoundary: false,
    };
    setEdgeHit(false);
    setDragging(true);
  };

  const resetPosition = () => {
    setPinned(false);
    writePinnedState(storageKey, null);
    const { x, y } = clampWithCollision(initialX, initialY);
    setPos({ x, y });
  };

  const togglePin = () => {
    setPinned((prev) => {
      const next = !prev;
      if (next) {
        writePinnedState(storageKey, { pinned: true, x: pos.x, y: pos.y });
      } else {
        writePinnedState(storageKey, null);
      }
      return next;
    });
  };

  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;

  return (
    <div
      ref={popupRef}
      style={{
        left: pos.x,
        top: pos.y,
        maxHeight: `${Math.max(240, vh - 16)}px`,
        willChange: dragging ? 'transform' : 'left, top, transform',
      }}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      onContextMenu={(e) => e.preventDefault()}
      className={`fixed z-50 ${
        dragging
          ? `transition-none select-none ${
              edgeHit
                ? 'ring-2 ring-amber-400/80 shadow-[0_24px_70px_rgba(251,191,36,0.24)]'
                : 'ring-2 ring-cyan-400/80 shadow-[0_28px_80px_rgba(34,211,238,0.3)]'
            }`
          : 'transition-[left,top,transform,opacity,box-shadow] duration-300 ease-[cubic-bezier(0.22,1.2,0.36,1)]'
      } ${mounted ? 'opacity-100 scale-100' : 'opacity-0 scale-95'} ${className}`}
    >
      {/* Draggable Header Bar */}
      <div
        onPointerDown={startDrag}
        onDoubleClick={resetPosition}
        title="Drag anywhere inside viewport · Double-click to reset position"
        className={`${
          compactHeader ? 'px-2.5 py-1.5' : 'px-3 py-2'
        } border-b border-white/10 ${headerClassName} flex items-center justify-between gap-2 cursor-grab active:cursor-grabbing select-none touch-none`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <GripVertical
            className="w-3.5 h-3.5 text-slate-400 hover:text-cyan-300 shrink-0"
            aria-hidden="true"
          />
          {headerIcon}
          <span className="font-bold text-[11px] text-white truncate">{headerTitle}</span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <span
            className={`hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-medium transition-colors ${
              dragging
                ? edgeHit
                  ? 'bg-amber-500/25 text-amber-200'
                  : 'bg-cyan-500/25 text-cyan-200'
                : 'bg-white/5 text-slate-400'
            }`}
          >
            <Move className="w-2.5 h-2.5" />
            <span>{dragging ? (edgeHit ? 'Edge' : 'Moving') : 'Move'}</span>
          </span>
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={togglePin}
            title={
              pinned
                ? 'Pinned to this screen position (click to unpin)'
                : 'Pin this popup position across right-clicks'
            }
            className={`p-1 rounded transition-colors ${
              pinned
                ? 'bg-cyan-500/25 text-cyan-300 hover:bg-cyan-500/35'
                : 'text-slate-400 hover:text-cyan-300 hover:bg-white/5'
            }`}
          >
            {pinned ? <Pin className="w-3 h-3" /> : <PinOff className="w-3 h-3" />}
          </button>
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={onClose}
            title="Close popup"
            className="p-0.5 rounded text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="overflow-y-auto" style={{ maxHeight: `${Math.max(190, vh - 58)}px` }}>
        {children}
      </div>
    </div>
  );
};
