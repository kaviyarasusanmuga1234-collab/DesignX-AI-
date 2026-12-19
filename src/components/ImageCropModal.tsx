import React, { useEffect, useRef, useState } from 'react';
import { Check, Crop, RotateCw, RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react';

interface ImageCropModalProps {
  isOpen: boolean;
  imageSrc: string;
  title?: string;
  onClose: () => void;
  onApplyCrop: (croppedDataUrl: string) => void;
}

const ASPECT_OPTIONS: Array<{ label: string; value: number | null }> = [
  { label: 'Free', value: null },
  { label: '1:1', value: 1 },
  { label: '4:5', value: 4 / 5 },
  { label: '4:3', value: 4 / 3 },
  { label: '16:9', value: 16 / 9 },
  { label: '9:16', value: 9 / 16 },
];

export const ImageCropModal: React.FC<ImageCropModalProps> = ({
  isOpen,
  imageSrc,
  title = 'Crop Image',
  onClose,
  onApplyCrop,
}) => {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [rotation, setRotation] = useState(0);
  const [aspect, setAspect] = useState<number | null>(1);
  const [natural, setNatural] = useState<{ w: number; h: number }>({ w: 800, h: 800 });
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; px: number; py: number } | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setRotation(0);
    setAspect(1);
  }, [isOpen, imageSrc]);

  if (!isOpen || !imageSrc) return null;

  const boxW = aspect === null ? 300 : aspect >= 1 ? 300 : Math.round(300 * aspect);
  const boxH = aspect === null ? 240 : aspect >= 1 ? Math.round(300 / aspect) : 300;

  const handlePointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    setDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setPan({ x: dragStartRef.current.px + dx, y: dragStartRef.current.py + dy });
  };

  const handlePointerUp = () => {
    setDragging(false);
    dragStartRef.current = null;
  };

  const handleApply = () => {
    const img = imgRef.current;
    if (!img || !natural.w || !natural.h) return;

    const outputScale = 2.5;
    const outW = Math.round(boxW * outputScale);
    const outH = Math.round(boxH * outputScale);
    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, outW, outH);

    // Base cover scale relative to the preview crop box
    const isSwapped = Math.abs(rotation % 180) === 90;
    const effW = isSwapped ? natural.h : natural.w;
    const effH = isSwapped ? natural.w : natural.h;
    const coverScale = Math.max(boxW / effW, boxH / effH);
    const drawScale = coverScale * zoom * outputScale;

    ctx.save();
    ctx.translate(outW / 2 + pan.x * outputScale, outH / 2 + pan.y * outputScale);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.scale(drawScale, drawScale);
    ctx.drawImage(img, -natural.w / 2, -natural.h / 2, natural.w, natural.h);
    ctx.restore();

    try {
      const dataUrl = canvas.toDataURL('image/png', 0.94);
      onApplyCrop(dataUrl);
    } catch {
      // If cross-origin tainted, return original safely
      onApplyCrop(imageSrc);
    }
    onClose();
  };

  const isSwapped = Math.abs(rotation % 180) === 90;
  const effW = isSwapped ? natural.h : natural.w;
  const effH = isSwapped ? natural.w : natural.h;
  const previewCoverScale = Math.max(boxW / Math.max(1, effW), boxH / Math.max(1, effH));

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[440px] rounded-2xl bg-[#0D1326] border border-[#2B3966] shadow-[0_24px_80px_rgba(0,0,0,0.85)] overflow-hidden text-slate-200">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 bg-[#111933]">
          <div className="flex items-center gap-2">
            <Crop className="w-4 h-4 text-cyan-300" />
            <span className="text-sm font-bold text-white">{title}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Crop Viewport */}
        <div className="p-4 flex flex-col items-center gap-3">
          <div
            ref={stageRef}
            className="relative flex items-center justify-center w-full h-[320px] rounded-xl bg-[#060912] border border-white/10 overflow-hidden select-none"
          >
            {/* Active Crop Box */}
            <div
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="relative overflow-hidden border-2 border-cyan-400 shadow-[0_0_0_999px_rgba(3,7,18,0.68)] cursor-grab active:cursor-grabbing"
              style={{ width: boxW, height: boxH, touchAction: 'none' }}
            >
              <img
                ref={imgRef}
                src={imageSrc}
                alt="Crop target"
                crossOrigin="anonymous"
                draggable={false}
                onLoad={(e) => {
                  const t = e.currentTarget;
                  if (t.naturalWidth && t.naturalHeight) {
                    setNatural({ w: t.naturalWidth, h: t.naturalHeight });
                  }
                }}
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: '50%',
                  width: natural.w,
                  height: natural.h,
                  maxWidth: 'none',
                  maxHeight: 'none',
                  transform: `translate(calc(-50% + ${pan.x}px), calc(-50% + ${pan.y}px)) rotate(${rotation}deg) scale(${previewCoverScale * zoom})`,
                  transformOrigin: 'center center',
                  pointerEvents: 'none',
                }}
              />
              {/* Rule-of-thirds grid overlay */}
              <div className="absolute inset-0 pointer-events-none grid grid-cols-3 grid-rows-3">
                {Array.from({ length: 9 }).map((_, i) => (
                  <div key={i} className="border border-white/20" />
                ))}
              </div>
            </div>
          </div>

          <p className="text-[10.5px] text-slate-400">
            Drag inside the frame to reposition · Zoom &amp; rotate below
          </p>

          {/* Aspect Ratio Chips */}
          <div className="flex flex-wrap justify-center gap-1.5 w-full">
            {ASPECT_OPTIONS.map((opt) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => setAspect(opt.value)}
                className={`px-2.5 py-1 rounded-lg text-[10.5px] font-semibold border transition cursor-pointer ${
                  aspect === opt.value
                    ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100'
                    : 'bg-[#11172A] border-white/10 text-slate-400 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Zoom & Rotate Controls */}
          <div className="flex items-center gap-2 w-full bg-[#11172A] border border-white/10 rounded-xl px-3 py-2">
            <ZoomOut className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <input
              type="range"
              min={1}
              max={4}
              step={0.05}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              className="flex-1 accent-cyan-400"
            />
            <ZoomIn className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="text-[10px] font-mono text-cyan-200 w-9 text-right">
              {zoom.toFixed(1)}×
            </span>
            <button
              type="button"
              title="Rotate 90°"
              onClick={() => setRotation((r) => (r + 90) % 360)}
              className="p-1.5 rounded-lg bg-white/8 hover:bg-violet-500/30 text-slate-200 cursor-pointer"
            >
              <RotateCw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              title="Reset crop"
              onClick={() => {
                setZoom(1);
                setPan({ x: 0, y: 0 });
                setRotation(0);
              }}
              className="p-1.5 rounded-lg bg-white/8 hover:bg-white/15 text-slate-300 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-4 py-3 border-t border-white/10 bg-[#0A0F1F]">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg bg-white/8 hover:bg-white/15 text-xs font-semibold text-slate-200 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleApply}
            className="px-4 py-1.5 rounded-lg bg-gradient-to-r from-cyan-500 to-violet-600 hover:brightness-110 text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            Apply Crop
          </button>
        </div>
      </div>
    </div>
  );
};
