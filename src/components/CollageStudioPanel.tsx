import React, { useMemo, useRef, useState } from 'react';
import {
  Search,
  Plus,
  Upload,
  LayoutGrid,
  Sparkles,
  Trash2,
  RotateCw,
  Layers,
  Image as ImageIcon,
  Save,
  Wand2,
  Palette,
  Crop,
  Move,
} from 'lucide-react';
import { ImageCropModal } from './ImageCropModal';
import {
  COLLAGE_BACKGROUND_LIBRARY,
  COLLAGE_CATALOG_500,
  COLLAGE_CATEGORIES,
  CollageBgGroup,
  CollageCategory,
  CollageSlot,
  CollageTemplate,
  deleteCustomCollage,
  loadCustomCollages,
  saveCustomCollage,
} from '../data/collageCatalog500';
import { DesignElement } from '../types/design';
import { createDefaultStyle } from '../data/presets';

interface CollageStudioPanelProps {
  onInsertCollageToCanvas: (elements: DesignElement[], bgCss: string, collageName: string) => void;
  frameWidth: number;
  frameHeight: number;
  onRequestAiBg?: (prompt: string) => void;
}

const SAMPLE_STOCK_GRADIENTS = [
  'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)',
  'linear-gradient(135deg, #ec4899 0%, #f43f5e 100%)',
  'linear-gradient(135deg, #10b981 0%, #06b6d4 100%)',
  'linear-gradient(135deg, #f59e0b 0%, #ef4444 100%)',
  'linear-gradient(135deg, #6366f1 0%, #22d3ee 100%)',
  'linear-gradient(135deg, #14b8a6 0%, #84cc16 100%)',
];

export const CollageStudioPanel: React.FC<CollageStudioPanelProps> = ({
  onInsertCollageToCanvas,
  frameWidth,
  frameHeight,
}) => {
  const [subTab, setSubTab] = useState<'templates' | 'custom' | 'backgrounds'>('templates');
  const [category, setCategory] = useState<CollageCategory | 'All' | 'Custom'>('All');
  const [query, setQuery] = useState('');
  const [showLimit, setShowLimit] = useState(36);
  const [customTemplates, setCustomTemplates] = useState<CollageTemplate[]>(() => loadCustomCollages());
  const [selectedTemplate, setSelectedTemplate] = useState<CollageTemplate>(COLLAGE_CATALOG_500[0]);

  // Live customization state
  const [slotImages, setSlotImages] = useState<Record<number, string>>({});
  const [gap, setGap] = useState<number>(6);
  const [radius, setRadius] = useState<number>(10);
  const [borderWidth, setBorderWidth] = useState<number>(0);
  const [borderColor, setBorderColor] = useState<string>('#ffffff');
  const [glowColor, setGlowColor] = useState<string>('');
  const [shadowBlur, setShadowBlur] = useState<number>(12);
  const [filterPreset, setFilterPreset] = useState<'none' | 'vivid' | 'noir' | 'warm' | 'cool'>('none');
  const [collageBg, setCollageBg] = useState<string>('#090d16');
  const [bgGroup, setBgGroup] = useState<CollageBgGroup | 'All'>('All');

  // Custom collage builder state
  const [builderName, setBuilderName] = useState('My Custom Collage');
  const [builderSlots, setBuilderSlots] = useState<CollageSlot[]>([
    { x: 4, y: 4, w: 54, h: 92, borderRadius: 12 },
    { x: 61, y: 4, w: 35, h: 44, borderRadius: 12 },
    { x: 61, y: 52, w: 35, h: 44, borderRadius: 12 },
  ]);
  const [activeBuilderSlot, setActiveBuilderSlot] = useState<number>(0);
  const [cropSlotIdx, setCropSlotIdx] = useState<number | null>(null);
  const stageContainerRef = useRef<HTMLDivElement>(null);
  const slotDragRef = useRef<{
    idx: number;
    mode: 'move' | 'resize';
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
  } | null>(null);

  const multiFileRef = useRef<HTMLInputElement>(null);
  const singleSlotRef = useRef<HTMLInputElement>(null);
  const bgUploadRef = useRef<HTMLInputElement>(null);
  const pendingSlotIdxRef = useRef<number>(0);

  const allTemplates = useMemo(
    () => [...customTemplates, ...COLLAGE_CATALOG_500],
    [customTemplates]
  );

  const filteredTemplates = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allTemplates.filter((t) => {
      if (category === 'Custom' && !t.isCustom) return false;
      if (category !== 'All' && category !== 'Custom' && t.category !== category) return false;
      if (q && !t.name.toLowerCase().includes(q) && !t.category.toLowerCase().includes(q) && !t.tags.some((tg) => tg.includes(q))) {
        return false;
      }
      return true;
    });
  }, [allTemplates, category, query]);

  const activeSlots = subTab === 'custom' ? builderSlots : selectedTemplate.slots;

  const readFilesAsDataUrls = async (files: FileList | File[]) => {
    const urls: string[] = [];
    for (const file of Array.from(files)) {
      if (!file.type.startsWith('image/')) continue;
      const url = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => resolve('');
        reader.readAsDataURL(file);
      });
      if (url) urls.push(url);
    }
    return urls;
  };

  const handleMultiImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return;
    const urls = await readFilesAsDataUrls(e.target.files);
    if (!urls.length) return;
    setSlotImages((prev) => {
      const next = { ...prev };
      urls.forEach((url, idx) => {
        next[idx % activeSlots.length] = url;
      });
      return next;
    });
    e.target.value = '';
  };

  const handleSlotFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return;
    const urls = await readFilesAsDataUrls(e.target.files);
    if (urls[0]) {
      setSlotImages((prev) => ({ ...prev, [pendingSlotIdxRef.current]: urls[0] }));
    }
    e.target.value = '';
  };

  const handleDropImageOnSlot = async (slotIdx: number, e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files?.length) {
      const urls = await readFilesAsDataUrls(e.dataTransfer.files);
      if (urls[0]) {
        setSlotImages((prev) => ({ ...prev, [slotIdx]: urls[0] }));
      }
      return;
    }
    const textUrl = e.dataTransfer.getData('text/uri-list') || e.dataTransfer.getData('text/plain');
    if (textUrl && (textUrl.startsWith('http') || textUrl.startsWith('data:image'))) {
      setSlotImages((prev) => ({ ...prev, [slotIdx]: textUrl }));
    }
  };

  const handleBgUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return;
    const urls = await readFilesAsDataUrls(e.target.files);
    if (urls[0]) {
      setCollageBg(`url("${urls[0]}") center/cover no-repeat`);
    }
    e.target.value = '';
  };

  const buildFilterCss = () => {
    if (filterPreset === 'vivid') return { imageSaturate: 145, imageContrast: 112, imageBrightness: 105 };
    if (filterPreset === 'noir') return { imageGrayscale: 100, imageContrast: 130, imageBrightness: 95 };
    if (filterPreset === 'warm') return { imageSepia: 38, imageSaturate: 120, imageBrightness: 104 };
    if (filterPreset === 'cool') return { imageHueRotate: 195, imageSaturate: 110, imageContrast: 106 };
    return {};
  };

  const handleInsertCollage = () => {
    const pad = Math.min(28, Math.round(frameWidth * 0.04));
    const maxW = Math.max(260, frameWidth - pad * 2);
    const aspect = subTab === 'custom' ? 'square' : selectedTemplate.aspect;
    let cw = maxW;
    let ch = aspect === 'wide' ? Math.round(cw * 0.56) : aspect === 'landscape' ? Math.round(cw * 0.68) : aspect === 'portrait' ? Math.round(cw * 1.2) : cw;
    if (ch > frameHeight - pad * 2) {
      ch = Math.max(220, frameHeight - pad * 2);
      cw = aspect === 'wide' ? Math.round(ch / 0.56) : aspect === 'landscape' ? Math.round(ch / 0.68) : aspect === 'portrait' ? Math.round(ch / 1.2) : ch;
    }
    const startX = Math.round((frameWidth - cw) / 2);
    const startY = Math.round((frameHeight - ch) / 2);
    const collageId = `collage-${Date.now()}`;
    const filterProps = buildFilterCss();

    const bgEl: DesignElement = {
      id: `${collageId}-bg`,
      type: 'container',
      name: `${subTab === 'custom' ? builderName : selectedTemplate.name} BG`,
      x: startX,
      y: startY,
      width: cw,
      height: ch,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      groupId: collageId,
      zIndex: 1,
      style: {
        ...createDefaultStyle(),
        fillType: collageBg.includes('gradient') || collageBg.includes('url(') ? 'linear-gradient' : collageBg === 'transparent' ? 'none' : 'solid',
        backgroundColor: collageBg.includes('gradient') || collageBg.includes('url(') ? 'transparent' : collageBg,
        gradient: collageBg.includes('gradient') || collageBg.includes('url(') ? collageBg : '',
        borderRadius: Math.max(4, radius),
        borderWidth: 0,
        shadow: shadowBlur > 0 ? `0 18px ${shadowBlur * 2}px rgba(0,0,0,0.42)` : 'none',
      },
      props: {
        collageId,
        collageBg,
        isLayerBackground: true,
      },
      animation: { entrance: 'none', hover: 'none', duration: 0.5, delay: 0, easing: 'ease-out', iterationCount: '1' },
    };

    const slotElements: DesignElement[] = activeSlots.map((slot, idx) => {
      const halfGap = gap / 2;
      const sx = Math.round(startX + (slot.x / 100) * cw + halfGap);
      const sy = Math.round(startY + (slot.y / 100) * ch + halfGap);
      const sw = Math.max(24, Math.round((slot.w / 100) * cw - gap));
      const sh = Math.max(24, Math.round((slot.h / 100) * ch - gap));
      const imgUrl = slotImages[idx];
      const finalRadius = slot.borderRadius !== undefined ? slot.borderRadius : radius;

      return {
        id: `${collageId}-slot-${idx}`,
        type: 'image',
        name: `Collage Slot ${idx + 1}`,
        x: sx,
        y: sy,
        width: sw,
        height: sh,
        rotation: slot.rotate || 0,
        opacity: 1,
        visible: true,
        locked: false,
        groupId: collageId,
        zIndex: (slot.zIndex || 1) + 2,
        style: {
          ...createDefaultStyle(),
          fillType: imgUrl ? 'none' : 'linear-gradient',
          backgroundColor: 'transparent',
          gradient: imgUrl ? '' : SAMPLE_STOCK_GRADIENTS[idx % SAMPLE_STOCK_GRADIENTS.length],
          borderRadius: finalRadius,
          borderWidth,
          borderColor,
          shadow: shadowBlur > 0 ? `0 10px ${shadowBlur * 1.6}px rgba(0,0,0,0.35)` : 'none',
          glowColor: glowColor || undefined,
          glowIntensity: glowColor ? 18 : undefined,
          glowBorderEnabled: Boolean(glowColor),
          glowBorderColor: glowColor || undefined,
          glowBorderIntensity: glowColor ? 16 : undefined,
          glowBorderWidth: glowColor ? Math.max(1, borderWidth || 2) : undefined,
          imageObjectFit: 'cover',
          ...filterProps,
        },
        props: {
          imageSrc: imgUrl || '',
          text: imgUrl ? '' : `Drop Image ${idx + 1}`,
          collageId,
          collageSlotIndex: idx,
        },
        animation: { entrance: 'fadeIn', hover: 'scale', duration: 0.45, delay: idx * 0.06, easing: 'ease-out', iterationCount: '1' },
      };
    });

    onInsertCollageToCanvas([bgEl, ...slotElements], collageBg, subTab === 'custom' ? builderName : selectedTemplate.name);
  };

  const handleSaveCustomTemplate = () => {
    const newTpl: CollageTemplate = {
      id: `custom-collage-${Date.now()}`,
      name: builderName.trim() || `Custom Collage ${customTemplates.length + 1}`,
      category: 'Freestyle',
      aspect: 'square',
      slotCount: builderSlots.length,
      slots: builderSlots.map((s) => ({ ...s })),
      defaultGap: gap,
      defaultRadius: radius,
      defaultBg: collageBg,
      tags: ['custom', `${builderSlots.length}-photo`, 'saved'],
      isCustom: true,
    };
    const next = saveCustomCollage(newTpl);
    setCustomTemplates(next);
    setSelectedTemplate(newTpl);
    setCategory('Custom');
    setSubTab('templates');
  };

  const handleAddBuilderSlot = () => {
    const offset = (builderSlots.length * 6) % 36;
    const next: CollageSlot[] = [
      ...builderSlots,
      { x: 12 + offset, y: 12 + offset, w: 34, h: 34, borderRadius: radius, rotate: 0, zIndex: builderSlots.length + 1 },
    ];
    setBuilderSlots(next);
    setActiveBuilderSlot(next.length - 1);
  };

  const updateBuilderSlot = (idx: number, patch: Partial<CollageSlot>) => {
    setBuilderSlots((prev) => prev.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  };

  const handleSlotPointerDown = (idx: number, mode: 'move' | 'resize', e: React.PointerEvent) => {
    if (subTab !== 'custom') return;
    e.preventDefault();
    e.stopPropagation();
    setActiveBuilderSlot(idx);
    const slot = builderSlots[idx];
    if (!slot) return;
    slotDragRef.current = {
      idx,
      mode,
      startX: e.clientX,
      startY: e.clientY,
      origX: slot.x,
      origY: slot.y,
      origW: slot.w,
      origH: slot.h,
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handleSlotPointerMove = (e: React.PointerEvent) => {
    const drag = slotDragRef.current;
    const box = stageContainerRef.current?.getBoundingClientRect();
    if (!drag || !box || !box.width || !box.height) return;
    const dxPct = ((e.clientX - drag.startX) / box.width) * 100;
    const dyPct = ((e.clientY - drag.startY) / box.height) * 100;
    if (drag.mode === 'move') {
      const nextX = Math.max(0, Math.min(100 - drag.origW, Math.round(drag.origX + dxPct)));
      const nextY = Math.max(0, Math.min(100 - drag.origH, Math.round(drag.origY + dyPct)));
      updateBuilderSlot(drag.idx, { x: nextX, y: nextY });
    } else {
      const nextW = Math.max(10, Math.min(100 - drag.origX, Math.round(drag.origW + dxPct)));
      const nextH = Math.max(10, Math.min(100 - drag.origY, Math.round(drag.origH + dyPct)));
      updateBuilderSlot(drag.idx, { w: nextW, h: nextH });
    }
  };

  const handleSlotPointerUp = () => {
    slotDragRef.current = null;
  };

  const renderSlotPreview = (slots: CollageSlot[], bg: string, interactive = false) => (
    <div
      ref={interactive ? stageContainerRef : undefined}
      onPointerMove={interactive && subTab === 'custom' ? handleSlotPointerMove : undefined}
      onPointerUp={interactive && subTab === 'custom' ? handleSlotPointerUp : undefined}
      onPointerCancel={interactive && subTab === 'custom' ? handleSlotPointerUp : undefined}
      className="relative w-full h-full overflow-hidden rounded-lg"
      style={{
        background: bg === 'transparent' ? 'repeating-conic-gradient(#1e293b 0% 25%, #0f172a 0% 50%) 50% / 12px 12px' : bg,
        touchAction: interactive && subTab === 'custom' ? 'none' : undefined,
      }}
    >
      {slots.map((slot, idx) => {
        const img = interactive ? slotImages[idx] : undefined;
        const isCustomActive = subTab === 'custom' && interactive && activeBuilderSlot === idx;
        return (
          <div
            key={idx}
            onPointerDown={interactive && subTab === 'custom' ? (e) => handleSlotPointerDown(idx, 'move', e) : undefined}
            onClick={interactive ? () => {
              if (subTab === 'custom') setActiveBuilderSlot(idx);
              else {
                pendingSlotIdxRef.current = idx;
                singleSlotRef.current?.click();
              }
            } : undefined}
            onDragOver={interactive ? (e) => e.preventDefault() : undefined}
            onDrop={interactive ? (e) => handleDropImageOnSlot(idx, e) : undefined}
            className={`group/slot absolute overflow-hidden flex items-center justify-center transition-shadow ${
              interactive ? (subTab === 'custom' ? 'cursor-move hover:ring-2 hover:ring-cyan-400' : 'cursor-pointer hover:ring-2 hover:ring-cyan-400') : ''
            } ${isCustomActive ? 'ring-2 ring-violet-400 shadow-[0_0_12px_rgba(139,92,246,0.5)]' : ''}`}
            style={{
              left: `${slot.x}%`,
              top: `${slot.y}%`,
              width: `${slot.w}%`,
              height: `${slot.h}%`,
              padding: interactive ? `${Math.max(1, gap / 4)}px` : '1px',
              transform: `rotate(${slot.rotate || 0}deg)${slot.skewX ? ` skewX(${slot.skewX}deg)` : ''}${slot.rotateY ? ` perspective(${slot.perspective || 500}px) rotateY(${slot.rotateY}deg)` : ''}`,
              zIndex: slot.zIndex || 1,
            }}
          >
            <div
              className="relative w-full h-full overflow-hidden flex items-center justify-center"
              style={{
                borderRadius: `${interactive ? (slot.borderRadius ?? radius) : Math.min(4, slot.borderRadius ?? 2)}px`,
                clipPath: slot.clipPath || undefined,
                border: interactive && borderWidth > 0 ? `${Math.min(3, borderWidth)}px solid ${borderColor}` : 'none',
                boxShadow: interactive && glowColor ? `0 0 10px ${glowColor}` : undefined,
                background: img
                  ? undefined
                  : interactive
                  ? SAMPLE_STOCK_GRADIENTS[idx % SAMPLE_STOCK_GRADIENTS.length]
                  : 'linear-gradient(135deg, rgba(56,189,248,0.65), rgba(139,92,246,0.72))',
              }}
            >
              {img ? (
                <img src={img} alt={`Slot ${idx + 1}`} draggable={false} className="w-full h-full object-cover pointer-events-none" />
              ) : interactive ? (
                <span className="text-[9px] font-semibold text-white/90 drop-shadow text-center px-0.5 pointer-events-none">
                  {subTab === 'custom' ? `#${idx + 1}` : `+${idx + 1}`}
                </span>
              ) : null}

              {/* Quick Crop button when slot has an image */}
              {interactive && img && (
                <button
                  type="button"
                  title="Crop this image"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    setCropSlotIdx(idx);
                  }}
                  className="absolute top-1 right-1 p-1 rounded bg-black/70 hover:bg-cyan-500 text-white opacity-90 sm:opacity-0 sm:group-hover/slot:opacity-100 transition cursor-pointer"
                >
                  <Crop className="w-2.5 h-2.5" />
                </button>
              )}
            </div>

            {/* Bottom-right resize handle in Custom mode */}
            {interactive && subTab === 'custom' && (
              <div
                onPointerDown={(e) => handleSlotPointerDown(idx, 'resize', e)}
                onClick={(e) => e.stopPropagation()}
                title="Drag to resize frame"
                className="absolute bottom-0.5 right-0.5 w-3 h-3 rounded-sm bg-cyan-400 border border-slate-950 cursor-nwse-resize opacity-80 hover:opacity-100 z-20"
              />
            )}
          </div>
        );
      })}
    </div>
  );

  const activeSlotObj = builderSlots[activeBuilderSlot] || builderSlots[0];
  const visibleBgs = COLLAGE_BACKGROUND_LIBRARY.filter((b) => bgGroup === 'All' || b.group === bgGroup);

  return (
    <div className="flex flex-col h-full min-h-0 overflow-hidden text-slate-200 select-none">
      {/* Hidden File Pickers */}
      <input ref={multiFileRef} type="file" accept="image/*" multiple className="hidden" onChange={handleMultiImageUpload} />
      <input ref={singleSlotRef} type="file" accept="image/*" className="hidden" onChange={handleSlotFileChange} />
      <input ref={bgUploadRef} type="file" accept="image/*" className="hidden" onChange={handleBgUpload} />

      {/* Header */}
      <div className="px-3 pt-2.5 pb-2 border-b border-slate-800/80 shrink-0 bg-[#0B0F1C]">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5">
            <LayoutGrid className="w-4 h-4 text-cyan-400" />
            <span className="text-xs font-bold tracking-wide text-white">Collage Studio</span>
            <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
              {allTemplates.length}+
            </span>
          </div>
          <button
            onClick={() => {
              setSubTab('custom');
            }}
            className="flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-semibold bg-violet-600/90 hover:bg-violet-500 text-white transition cursor-pointer"
            title="Create a custom reusable collage layout"
          >
            <Plus className="w-3 h-3" />
            Create Custom
          </button>
        </div>

        {/* Sub Tabs */}
        <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-slate-900/90 border border-slate-800">
          {[
            { id: 'templates', label: 'Templates', icon: LayoutGrid },
            { id: 'custom', label: 'Custom', icon: Layers },
            { id: 'backgrounds', label: 'BG Library', icon: Palette },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setSubTab(id as typeof subTab)}
              className={`flex items-center justify-center gap-1 py-1 rounded-md text-[10px] font-medium transition cursor-pointer ${
                subTab === id
                  ? 'bg-gradient-to-r from-violet-600 to-cyan-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="w-3 h-3" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Fully Scrollable Stage + Body */}
      <div className="flex-1 min-h-0 overflow-y-auto">
      {/* Live Preview & Action Stage */}
      <div className="px-3 py-2.5 border-b border-slate-800/80 bg-slate-950/60 space-y-2">
        <div className={`relative w-full rounded-lg border border-slate-700/80 overflow-hidden shadow-inner ${subTab === 'custom' ? 'h-48' : 'h-32'}`}>
          {renderSlotPreview(activeSlots, collageBg, true)}
        </div>
        {subTab === 'custom' && (
          <div className="flex items-center gap-1 text-[9.5px] text-cyan-200/90 bg-cyan-500/10 border border-cyan-400/25 rounded-md px-2 py-1">
            <Move className="w-3 h-3 shrink-0" />
            <span>Drag any box to move · Drag cyan corner to resize</span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={() => multiFileRef.current?.click()}
            className="flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[10px] font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 transition"
          >
            <Upload className="w-3 h-3 text-cyan-400" />
            Import Multi Images
          </button>
          <button
            onClick={handleInsertCollage}
            className="flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[10px] font-semibold bg-gradient-to-r from-cyan-500 to-violet-600 hover:brightness-110 text-white shadow transition"
          >
            <Sparkles className="w-3 h-3" />
            Insert to Canvas
          </button>
        </div>

        {/* Quick Style Sliders */}
        <div className="grid grid-cols-3 gap-1.5 text-[9px] text-slate-400">
          <label className="flex flex-col gap-0.5">
            <span>Gap {gap}px</span>
            <input type="range" min={0} max={24} value={gap} onChange={(e) => setGap(Number(e.target.value))} className="accent-cyan-400 h-1" />
          </label>
          <label className="flex flex-col gap-0.5">
            <span>Radius {radius}px</span>
            <input type="range" min={0} max={48} value={radius} onChange={(e) => setRadius(Number(e.target.value))} className="accent-violet-400 h-1" />
          </label>
          <label className="flex flex-col gap-0.5">
            <span>Border {borderWidth}px</span>
            <input type="range" min={0} max={10} value={borderWidth} onChange={(e) => setBorderWidth(Number(e.target.value))} className="accent-pink-400 h-1" />
          </label>
        </div>
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1">
            <span className="text-[9px] text-slate-400">Border</span>
            <input type="color" value={borderColor} onChange={(e) => setBorderColor(e.target.value)} className="w-4 h-4 rounded cursor-pointer bg-transparent border-0" />
            <span className="text-[9px] text-slate-400 ml-1">Glow</span>
            <input type="color" value={glowColor || '#22d3ee'} onChange={(e) => setGlowColor(e.target.value)} className="w-4 h-4 rounded cursor-pointer bg-transparent border-0" />
            {glowColor && (
              <button onClick={() => setGlowColor('')} className="text-[9px] text-slate-500 hover:text-rose-400">×</button>
            )}
          </div>
          <select
            value={filterPreset}
            onChange={(e) => setFilterPreset(e.target.value as typeof filterPreset)}
            className="text-[9px] bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-slate-300"
          >
            <option value="none">No Filter</option>
            <option value="vivid">Vivid</option>
            <option value="noir">Noir B&W</option>
            <option value="warm">Warm Film</option>
            <option value="cool">Cool Cyan</option>
          </select>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="px-3 py-2.5 space-y-2.5">
        {subTab === 'templates' && (
          <>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2" />
              <input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setShowLimit(36);
                }}
                placeholder="Search 510+ layouts (Grid, Fashion, 3D...)"
                className="w-full pl-8 pr-2.5 py-1.5 rounded-lg text-[11px] bg-slate-900 border border-slate-800 focus:border-cyan-500/60 focus:outline-none text-slate-200"
              />
            </div>

            <div className="flex gap-1 overflow-x-auto pb-1">
              {(['All', 'Custom', ...COLLAGE_CATEGORIES] as const).map((cat) => (
                <button
                  key={cat}
                  onClick={() => {
                    setCategory(cat);
                    setShowLimit(36);
                  }}
                  className={`shrink-0 px-2 py-0.5 rounded text-[10px] font-medium border transition ${
                    category === cat
                      ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2">
              {filteredTemplates.slice(0, showLimit).map((tpl) => {
                const isSelected = selectedTemplate.id === tpl.id;
                return (
                  <div
                    key={tpl.id}
                    onClick={() => {
                      setSelectedTemplate(tpl);
                      setGap(tpl.defaultGap);
                      setRadius(tpl.defaultRadius);
                      setCollageBg(tpl.defaultBg);
                    }}
                    className={`group relative rounded-lg p-1.5 border cursor-pointer transition ${
                      isSelected
                        ? 'border-cyan-400 bg-cyan-500/10 shadow-[0_0_12px_rgba(34,211,238,0.2)]'
                        : 'border-slate-800 bg-slate-900/70 hover:border-slate-600'
                    }`}
                  >
                    <div className="h-16 w-full mb-1">
                      {renderSlotPreview(tpl.slots, tpl.defaultBg, false)}
                    </div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[9px] font-medium text-slate-200 truncate">{tpl.name}</span>
                      <span className="text-[8px] font-mono text-slate-500 shrink-0">{tpl.slotCount}p</span>
                    </div>
                    {tpl.isCustom && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setCustomTemplates(deleteCustomCollage(tpl.id));
                        }}
                        className="absolute top-1 right-1 p-0.5 rounded bg-slate-950/80 text-rose-400 opacity-0 group-hover:opacity-100 transition"
                        title="Delete custom template"
                      >
                        <Trash2 className="w-2.5 h-2.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {filteredTemplates.length > showLimit && (
              <button
                onClick={() => setShowLimit((l) => l + 36)}
                className="w-full py-1.5 rounded-lg text-[10px] font-semibold bg-slate-900 hover:bg-slate-800 border border-slate-700 text-cyan-300 transition"
              >
                Load More ({filteredTemplates.length - showLimit} remaining)
              </button>
            )}
          </>
        )}

        {subTab === 'custom' && (
          <div className="space-y-2.5">
            <div className="flex items-center gap-1.5">
              <input
                value={builderName}
                onChange={(e) => setBuilderName(e.target.value)}
                placeholder="Template name..."
                className="flex-1 px-2 py-1 rounded-md text-[11px] bg-slate-900 border border-slate-700 text-white"
              />
              <button
                onClick={handleSaveCustomTemplate}
                className="flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-semibold bg-emerald-600 hover:bg-emerald-500 text-white"
              >
                <Save className="w-3 h-3" /> Save
              </button>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold text-slate-300">Frames ({builderSlots.length})</span>
              <button
                onClick={handleAddBuilderSlot}
                className="flex items-center gap-1 px-2 py-0.5 rounded text-[10px] bg-cyan-500/20 text-cyan-300 border border-cyan-500/40"
              >
                <Plus className="w-3 h-3" /> Add Frame
              </button>
            </div>

            <div className="flex flex-wrap gap-1">
              {builderSlots.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveBuilderSlot(idx)}
                  className={`px-2 py-0.5 rounded text-[10px] font-mono border ${
                    activeBuilderSlot === idx
                      ? 'bg-violet-600 text-white border-violet-400'
                      : 'bg-slate-900 text-slate-400 border-slate-800'
                  }`}
                >
                  #{idx + 1}
                </button>
              ))}
            </div>

            {activeSlotObj && (
              <div className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-800 space-y-2 text-[10px]">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-violet-300">Edit Frame #{activeBuilderSlot + 1}</span>
                  {builderSlots.length > 1 && (
                    <button
                      onClick={() => {
                        setBuilderSlots((prev) => prev.filter((_, i) => i !== activeBuilderSlot));
                        setActiveBuilderSlot(0);
                      }}
                      className="text-rose-400 hover:text-rose-300 flex items-center gap-0.5"
                    >
                      <Trash2 className="w-3 h-3" /> Remove
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-0.5">
                    <span className="text-slate-400">X: {activeSlotObj.x}%</span>
                    <input type="range" min={0} max={90} value={activeSlotObj.x} onChange={(e) => updateBuilderSlot(activeBuilderSlot, { x: Number(e.target.value) })} className="w-full accent-cyan-400" />
                  </label>
                  <label className="space-y-0.5">
                    <span className="text-slate-400">Y: {activeSlotObj.y}%</span>
                    <input type="range" min={0} max={90} value={activeSlotObj.y} onChange={(e) => updateBuilderSlot(activeBuilderSlot, { y: Number(e.target.value) })} className="w-full accent-cyan-400" />
                  </label>
                  <label className="space-y-0.5">
                    <span className="text-slate-400">W: {activeSlotObj.w}%</span>
                    <input type="range" min={10} max={100} value={activeSlotObj.w} onChange={(e) => updateBuilderSlot(activeBuilderSlot, { w: Number(e.target.value) })} className="w-full accent-violet-400" />
                  </label>
                  <label className="space-y-0.5">
                    <span className="text-slate-400">H: {activeSlotObj.h}%</span>
                    <input type="range" min={10} max={100} value={activeSlotObj.h} onChange={(e) => updateBuilderSlot(activeBuilderSlot, { h: Number(e.target.value) })} className="w-full accent-violet-400" />
                  </label>
                  <label className="space-y-0.5">
                    <span className="text-slate-400 flex items-center gap-1"><RotateCw className="w-2.5 h-2.5" /> Rot: {activeSlotObj.rotate || 0}°</span>
                    <input type="range" min={-45} max={45} value={activeSlotObj.rotate || 0} onChange={(e) => updateBuilderSlot(activeBuilderSlot, { rotate: Number(e.target.value) })} className="w-full accent-pink-400" />
                  </label>
                  <label className="space-y-0.5">
                    <span className="text-slate-400">Radius: {activeSlotObj.borderRadius ?? radius}px</span>
                    <input type="range" min={0} max={999} value={Math.min(100, activeSlotObj.borderRadius ?? radius)} onChange={(e) => updateBuilderSlot(activeBuilderSlot, { borderRadius: Number(e.target.value) })} className="w-full accent-emerald-400" />
                  </label>
                </div>
                <label className="block space-y-0.5">
                  <span className="text-slate-400">Shape Mask</span>
                  <select
                    value={activeSlotObj.clipPath || ''}
                    onChange={(e) => updateBuilderSlot(activeBuilderSlot, { clipPath: e.target.value || undefined })}
                    className="w-full bg-slate-950 border border-slate-700 rounded px-1.5 py-1 text-[10px]"
                  >
                    <option value="">Rectangle</option>
                    <option value="ellipse(48% 48% at 50% 50%)">Circle / Oval</option>
                    <option value="polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)">Diamond</option>
                    <option value="polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)">Hexagon</option>
                    <option value="polygon(50% 0%, 100% 38%, 82% 100%, 18% 100%, 0% 38%)">Pentagon</option>
                    <option value="polygon(0% 0%, 100% 0%, 86% 100%, 0% 100%)">Slanted Right</option>
                  </select>
                </label>
                <div className="flex items-center gap-1.5 pt-1">
                  <button
                    onClick={() => {
                      pendingSlotIdxRef.current = activeBuilderSlot;
                      singleSlotRef.current?.click();
                    }}
                    className="flex-1 flex items-center justify-center gap-1 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-cyan-300 cursor-pointer"
                  >
                    <ImageIcon className="w-3 h-3" /> Set Image
                  </button>
                  {slotImages[activeBuilderSlot] && (
                    <button
                      onClick={() => setCropSlotIdx(activeBuilderSlot)}
                      className="flex items-center justify-center gap-1 px-2 py-1 rounded bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/40 text-cyan-200 cursor-pointer"
                    >
                      <Crop className="w-3 h-3" /> Crop
                    </button>
                  )}
                </div>
                <label className="text-[9px] text-slate-400 flex items-center justify-between gap-2 pt-0.5">
                  <span>Shadow {shadowBlur}px</span>
                  <input type="range" min={0} max={28} value={shadowBlur} onChange={(e) => setShadowBlur(Number(e.target.value))} className="flex-1 accent-amber-400" />
                </label>
              </div>
            )}
          </div>
        )}

        {subTab === 'backgrounds' && (
          <div className="space-y-2.5">
            <div className="flex gap-1.5">
              <button
                onClick={() => bgUploadRef.current?.click()}
                className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg text-[10px] font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-cyan-300"
              >
                <Upload className="w-3 h-3" /> Upload BG Image
              </button>
              <button
                onClick={() => {
                  const grads = COLLAGE_BACKGROUND_LIBRARY.filter((b) => b.group === 'Abstract' || b.group === 'Gradient' || b.group === 'Cinematic');
                  const pick = grads[Math.floor(Math.random() * grads.length)];
                  setCollageBg(pick.css);
                }}
                className="flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-semibold bg-violet-600/90 hover:bg-violet-500 text-white"
              >
                <Wand2 className="w-3 h-3" /> AI Mix
              </button>
            </div>

            <div className="flex gap-1 overflow-x-auto pb-1">
              {(['All', 'Solid', 'Gradient', 'Abstract', 'Nature', 'Cinematic', 'Texture', 'Transparent'] as const).map((g) => (
                <button
                  key={g}
                  onClick={() => setBgGroup(g)}
                  className={`shrink-0 px-2 py-0.5 rounded text-[10px] border ${
                    bgGroup === g
                      ? 'bg-violet-500/20 border-violet-400/50 text-violet-200'
                      : 'bg-slate-900 border-slate-800 text-slate-400'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {visibleBgs.map((bg) => (
                <button
                  key={bg.id}
                  onClick={() => setCollageBg(bg.css)}
                  className={`rounded-lg overflow-hidden border text-left transition ${
                    collageBg === bg.css ? 'border-cyan-400 ring-1 ring-cyan-400/40' : 'border-slate-800 hover:border-slate-600'
                  }`}
                >
                  <div
                    className="h-11 w-full"
                    style={{
                      background:
                        bg.css === 'transparent'
                          ? 'repeating-conic-gradient(#334155 0% 25%, #0f172a 0% 50%) 50% / 12px 12px'
                          : bg.css,
                    }}
                  />
                  <div className="px-1.5 py-1 bg-slate-900/90 flex items-center justify-between">
                    <span className="text-[9px] text-slate-200 truncate">{bg.name}</span>
                    <span className="text-[8px] text-slate-500">{bg.group}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      </div>

      {/* Interactive Image Crop Modal */}
      <ImageCropModal
        isOpen={cropSlotIdx !== null && Boolean(slotImages[cropSlotIdx ?? -1])}
        imageSrc={cropSlotIdx !== null ? slotImages[cropSlotIdx] || '' : ''}
        title={`Crop Image — Slot ${(cropSlotIdx ?? 0) + 1}`}
        onClose={() => setCropSlotIdx(null)}
        onApplyCrop={(croppedUrl) => {
          if (cropSlotIdx !== null) {
            setSlotImages((prev) => ({ ...prev, [cropSlotIdx]: croppedUrl }));
          }
        }}
      />
    </div>
  );
};
