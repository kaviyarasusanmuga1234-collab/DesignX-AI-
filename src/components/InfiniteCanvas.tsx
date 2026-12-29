import React, { useCallback, useEffect, useRef, useState, useMemo } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignHorizontalJustifyEnd,
  AlignHorizontalJustifyStart,
  AlignVerticalDistributeCenter,
  AlignVerticalJustifyStart,
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  Box,
  Code2,
  Columns2,
  Compass,
  Copy,
  Crop,
  Download,
  Eye,
  EyeOff,
  FileCode2,
  Film,
  Grid2X2,
  Grid3X3,
  Image as ImageIcon,
  Laptop,
  LayoutList,
  Link2,
  Loader2,
  Lock,
  Magnet,
  Monitor,
  Music,
  PanelTop,
  Pause,
  PenTool,
  Play,
  Plus,
  Redo2,
  Repeat,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Spline,
  Square,
  Tablet,
  Trash2,
  Type as TypeIcon,
  Undo2,
  Unlock,
  Video,
  Wand2,
  X,
  Zap,
  Search,
} from 'lucide-react';
import {
  DesignElement,
  DesignFrame,
  DesignPage,
  DeviceType,
  ElementType,
  ImportedCodebaseMeta,
  InputValidationMode,
  MotionPathPoint,
  PageTransitionType,
  PrototypeConnection,
  ThemePreset,
  WorkspaceMode,
} from '../types/design';
import {
  createEdgeToEdgeMotionPoints,
  EdgePathPreset,
  evaluateMotionPathAtTime,
  pointsToSmoothSvgPath,
  simplifyMotionPoints,
} from '../utils/motionPathEngine';
import { SAMPLE_VIDEO_CLIPS, STUDIO_ASSETS, TEXT_GRADIENT_PRESETS } from '../data/presets';
import {
  COLOR_FAMILIES,
  ensureFontCategoryLoaded,
  ensureGoogleFontLoaded,
  EXTENDED_FONT_CATALOG,
  loadSavedCustomColors,
  saveCustomColor,
} from '../data/themesAndCatalogs';
import { downloadFrameSVG, exportFrameRaster } from '../utils/codeGenerator';
import { CanvasElementRenderer } from './CanvasElementRenderer';
import { CanvasMinimapNavigator } from './CanvasMinimapNavigator';
import { DraggableHudWidget } from './DraggableHudWidget';
import { IdxWebPreviewFrame } from './IdxWebPreviewFrame';
import { MovableContextPopup } from './MovableContextPopup';
import { ScrollAnchorDockOverlay } from './ScrollAnchorDockOverlay';
import {
  LIVE_GLOW_EFFECTS,
  VISUAL_EFFECTS_CATALOG,
  applyLiveGlowToStyle,
  applyVisualEffectToStyle,
  hexToRgb,
  rgbToHex,
} from '../data/glowEffectsCatalog';
import { createLayerFromPreset } from '../data/animationsCatalog1000';
import type { AnimationPreset, ElementSoundBinding } from '../types/design';
import { MediaAndEffectsContextSection } from './MediaAndEffectsContextSection';
import { TextContextMenuSection } from './TextContextMenuSection';
import { SocialComponentEditor } from './SocialComponentEditor';
import { ImageCropModal } from './ImageCropModal';
import { getAllFontEntries, loadFontSafely, recordRecentFont } from '../data/fontsCatalog500';
import { applyCodeOverrides } from '../utils/socialCodeEditor';
import { createDefaultStyle, uid } from '../data/presets';

interface InfiniteCanvasProps {
  pages: DesignPage[];
  page: DesignPage;
  workspaceMode: WorkspaceMode;
  zoom: number;
  onZoomChange: (next: number) => void;
  pageTransition: PageTransitionType;
  selectedFrameId: string | null;
  selectedElementId: string | null;
  selectedElementIds: string[];
  selectedConnectionId: string | null;
  animationTick: number;
  focusRequest: { frameId: string; nonce: number } | null;
  onSelectFrame: (frameId: string | null) => void;
  onSelectElement: (frameId: string, elementId: string | null, additive?: boolean) => void;
  onSelectConnection: (connectionId: string | null) => void;
  onJumpToPageFrame: (pageId: string, frameId?: string) => void;
  onUpdateFrame: (frameId: string, patch: Partial<DesignFrame>, commitHistory?: boolean) => void;
  onUpdateElement: (
    frameId: string,
    elementId: string,
    patch: Partial<DesignElement>,
    commitHistory?: boolean
  ) => void;
  onBatchAutoAlign: (
    frameId: string,
    mode:
      | 'stack-col'
      | 'smart-grid'
      | 'center-h'
      | 'align-left'
      | 'align-right'
      | 'align-top'
      | 'center-v'
      | 'distribute-v'
      | 'toggle-autolayout'
  ) => void;
  onAddFrame: (device: DeviceType) => void;
  onDuplicateFrame: (frameId: string) => void;
  onDeleteFrame: (frameId: string) => void;
  onDropNewElement: (frameId: string, type: ElementType, x: number, y: number) => void;
  onDropTextPreset?: (
    frameId: string,
    payload: {
      text: string;
      name: string;
      width: number;
      height: number;
      stylePatch: Partial<DesignElement['style']>;
      propsPatch?: Record<string, unknown>;
    },
    x: number,
    y: number
  ) => void;
  onOpenFontImporter?: () => void;
  onNotify?: (msg: string) => void;
  onCreateConnection: (fromFrameId: string, fromElementId: string, toFrameId: string) => void;
  onDuplicateElement: (frameId: string, elementId: string) => void;
  onDeleteElement: (frameId: string, elementId: string) => void;
  onReorderElementZ: (
    frameId: string,
    elementId: string,
    direction: 'front' | 'back' | 'forward' | 'backward' | 'background'
  ) => void;
  onCopyElement?: (frameId: string, elementId: string) => void;
  onPasteElement?: () => void;
  hasClipboard?: boolean;
  onScopedElementAIEdit?: (frameId: string, elementId: string, prompt: string) => Promise<void>;
  onGenerateElementBgImage?: (frameId: string, elementId: string, prompt: string) => Promise<void>;
  onGenerateElementAIAnimation?: (frameId: string, elementId: string, prompt: string) => Promise<void>;
  onReplayAnimations?: () => void;
  onBulkMatchStyleFromElement?: (frameId: string, elementId: string) => void;
  onReflowDevice: (
    device: DeviceType,
    scope: 'frame' | 'page' | 'project',
    mobileMode?: 'standard-scroll' | 'tall-canvas'
  ) => void;
  onClonePairedDevice: (frameId: string) => void;
  onAutoPolishFrame: (frameId: string) => void;
  onScopedFrameAIEdit?: (frameId: string, prompt: string) => Promise<void>;
  onGenerateFrameBgImage?: (frameId: string, prompt: string) => Promise<void>;
  getElementHistoryCounts?: (elementId: string) => { past: number; future: number };
  onElementUndo?: (frameId: string, elementId: string) => void;
  onElementRedo?: (frameId: string, elementId: string) => void;
  onElementResetHistory?: (frameId: string, elementId: string) => void;
  getFrameHistoryCounts?: (frameId: string) => { past: number; future: number };
  onFrameUndo?: (frameId: string) => void;
  onFrameRedo?: (frameId: string) => void;
  responsiveHudOpen: boolean;
  onResponsiveHudOpenChange: (open: boolean) => void;
  onToggleTimeline: () => void;
  timelineOpen: boolean;
  onExtendScrollSection?: (
    frameId: string,
    sectionKind?: 'blank' | 'products' | 'features' | 'reviews' | 'footer'
  ) => void;
  onEditRunningFile?: (filePath: string) => void;
  onClearViewingFile?: () => void;
  onUpdateImportedMeta?: (patch: Partial<ImportedCodebaseMeta>) => void;
  liveLinkEditActive?: boolean;
  onToggleLiveLinkEdit?: () => void;
  onOpenSideEditor?: (frameId: string, elementId: string, tab: 'edit' | 'position' | 'size' | 'script' | 'bg-remove') => void;
  onOpenFrameCodeWrite?: (frameId: string) => void;
  onSetMultiSelect?: (frameId: string, elementIds: string[]) => void;
  onCutSelected?: () => void;
  onDeleteSelected?: () => void;
  onCopyStyle?: (el: DesignElement) => void;
  onPasteStyle?: () => void;
  hasCopiedStyle?: boolean;
  onApplyThemePreset?: (theme: ThemePreset) => void;
}

type DragState =
  | {
      kind: 'pan';
      startX: number;
      startY: number;
      origPanX: number;
      origPanY: number;
    }
  | {
      kind: 'move-frame';
      frameId: string;
      startX: number;
      startY: number;
      origX: number;
      origY: number;
    }
  | {
      kind: 'move-el';
      frameId: string;
      elementId: string;
      startX: number;
      startY: number;
      origX: number;
      origY: number;
    }
  | {
      kind: 'resize-el';
      frameId: string;
      elementId: string;
      handle: string;
      startX: number;
      startY: number;
      origX: number;
      origY: number;
      origW: number;
      origH: number;
    }
  | {
      kind: 'rotate-el';
      frameId: string;
      elementId: string;
      centerX: number;
      centerY: number;
    }
  | {
      kind: 'connect';
      fromFrameId: string;
      fromElementId: string;
      startCanvasX: number;
      startCanvasY: number;
      currCanvasX: number;
      currCanvasY: number;
    }
  | {
      kind: 'marquee';
      frameId: string;
      startX: number;
      startY: number;
      currX: number;
      currY: number;
      originClientX: number;
      originClientY: number;
    }
  | {
      kind: 'draw-motion-path';
      frameId: string;
      points: MotionPathPoint[];
      targetElementId?: string | null;
    };

export const InfiniteCanvas: React.FC<InfiniteCanvasProps> = ({
  pages,
  page,
  workspaceMode,
  zoom,
  onZoomChange,
  pageTransition,
  selectedFrameId,
  selectedElementId,
  selectedElementIds,
  selectedConnectionId,
  animationTick,
  focusRequest,
  onSelectFrame,
  onSelectElement,
  onSelectConnection,
  onJumpToPageFrame,
  onUpdateFrame,
  onUpdateElement,
  onBatchAutoAlign,
  onAddFrame,
  onDuplicateFrame,
  onDeleteFrame,
  onDropNewElement,
  onDropTextPreset,
  onOpenFontImporter,
  onNotify,
  onCreateConnection,
  onDuplicateElement,
  onDeleteElement,
  onReorderElementZ,
  onCopyElement,
  onPasteElement,
  hasClipboard = false,
  onScopedElementAIEdit,
  onGenerateElementBgImage,
  onGenerateElementAIAnimation,
  onReplayAnimations,
  onBulkMatchStyleFromElement,
  onReflowDevice,
  onClonePairedDevice,
  onAutoPolishFrame,
  onScopedFrameAIEdit,
  onGenerateFrameBgImage,
  getElementHistoryCounts,
  onElementUndo,
  onElementRedo,
  onElementResetHistory,
  getFrameHistoryCounts,
  onFrameUndo,
  onFrameRedo,
  responsiveHudOpen,
  onResponsiveHudOpenChange,
  onToggleTimeline,
  timelineOpen,
  onExtendScrollSection,
  onEditRunningFile,
  onClearViewingFile,
  onUpdateImportedMeta,
  liveLinkEditActive,
  onToggleLiveLinkEdit,
  onOpenSideEditor,
  onOpenFrameCodeWrite,
  onSetMultiSelect,
  onCutSelected,
  onDeleteSelected,
  onCopyStyle,
  onPasteStyle,
  hasCopiedStyle,
  onApplyThemePreset,
}) => {
  const viewportRef = useRef<HTMLDivElement>(null);
  const bgImgInputRef = useRef<HTMLInputElement>(null);
  const bgVidInputRef = useRef<HTMLInputElement>(null);
  const bgAudInputRef = useRef<HTMLInputElement>(null);
  const textImgInputRef = useRef<HTMLInputElement>(null);
  const textVidInputRef = useRef<HTMLInputElement>(null);
  const frameBgImgInputRef = useRef<HTMLInputElement>(null);
  const frameBgVidInputRef = useRef<HTMLInputElement>(null);
  const [viewportSize, setViewportSize] = useState({ width: 960, height: 680 });
  const [pan, setPan] = useState({ x: 60, y: 50 });
  const [showGrid, setShowGrid] = useState(true);
  const [snapToGrid, setSnapToGrid] = useState(true);
  const [snapStep, setSnapStep] = useState<4 | 8 | 16>(8);
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [guides, setGuides] = useState<{
    frameId: string;
    xLines: number[];
    yLines: number[];
    distX?: { from: number; to: number; y: number; value: number };
    distY?: { from: number; to: number; x: number; value: number };
  } | null>(null);
  const [contextMenu, setContextMenu] = useState<
    | { kind: 'element'; x: number; y: number; frameId: string; elementId: string }
    | { kind: 'frame'; x: number; y: number; frameId: string }
    | null
  >(null);
  const [ctxAiPrompt, setCtxAiPrompt] = useState('');
  const [ctxBgPrompt, setCtxBgPrompt] = useState('');
  const [ctxAnimPrompt, setCtxAnimPrompt] = useState('');
  const [ctxBusy, setCtxBusy] = useState(false);
  const [ctxFontCat, setCtxFontCat] = useState<string>('All');
  const [ctxQuickFontSearch, setCtxQuickFontSearch] = useState<string>('');
  const [croppingEl, setCroppingEl] = useState<{
    frameId: string;
    elementId: string;
    src: string;
    name: string;
  } | null>(null);
  const [ctxColorsOpen, setCtxColorsOpen] = useState(false);
  const [ctxGlowOpen, setCtxGlowOpen] = useState(false);
  const [ctxBgGlowOpen, setCtxBgGlowOpen] = useState(false);
  const [ctxGlowTab, setCtxGlowTab] = useState<'glow' | 'fx'>('glow');
  const [ctxBgPanOpen, setCtxBgPanOpen] = useState(false);
  const [dropTargetElId, setDropTargetElId] = useState<string | null>(null);
  const [copiedStyle, setCopiedStyle] = useState<DesignElement['style'] | null>(null);
  const [ctxStatusTip, setCtxStatusTip] = useState<string | null>(null);
  const [ctxValidationOpen, setCtxValidationOpen] = useState(false);
  const [ctxScriptOpen, setCtxScriptOpen] = useState(false);
  const [ctxSavedColors, setCtxSavedColors] = useState(() => loadSavedCustomColors());
  const [reflowScope, setReflowScope] = useState<'frame' | 'page' | 'project'>('project');
  const [mobileReflowMode, setMobileReflowMode] = useState<'standard-scroll' | 'tall-canvas'>('standard-scroll');
  const [frameScrollMap, setFrameScrollMap] = useState<Record<string, number>>({});
  const [frameSearchFilter, setFrameSearchFilter] = useState('');
  const frameTouchRef = useRef<{ frameId: string; lastY: number } | null>(null);
  const [spacePressed, setSpacePressed] = useState(false);
  const [scrollMenuFrameId, setScrollMenuFrameId] = useState<string | null>(null);
  const [liveCanvasOverlayEdit, setLiveCanvasOverlayEdit] = useState<Record<string, boolean>>({});
  const liveIframeRefs = useRef<Record<string, HTMLIFrameElement | null>>({});

  // Animation Line (Motion Path) Tool + Clip Box + Exit Delete state
  const [animLineToolActive, setAnimLineToolActive] = useState(false);
  const [pendingMotionPath, setPendingMotionPath] = useState<{
    frameId: string;
    points: MotionPathPoint[];
  } | null>(null);
  const [motionPlaying, setMotionPlaying] = useState(true);
  const [motionElapsedSec, setMotionElapsedSec] = useState(0);
  const [motionStartEpoch, setMotionStartEpoch] = useState(() => performance.now());
  const [showMotionGuides, setShowMotionGuides] = useState(false);
  const [exitingDeleteId, setExitingDeleteId] = useState<string | null>(null);

  const hasAnyMotionPaths = useMemo(
    () =>
      page.frames.some((f) =>
        f.elements.some(
          (el) =>
            el.visible &&
            Boolean(el.animation.motionPath?.enabled) &&
            (el.animation.motionPath?.points.length || 0) >= 2
        )
      ),
    [page.frames]
  );

  useEffect(() => {
    if (!motionPlaying || animLineToolActive || !hasAnyMotionPaths) return;
    let rafId = 0;
    const step = (now: number) => {
      setMotionElapsedSec((now - motionStartEpoch) / 1000);
      rafId = window.requestAnimationFrame(step);
    };
    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [motionPlaying, animLineToolActive, hasAnyMotionPaths, motionStartEpoch]);

  const findContainingClipBox = useCallback(
    (frame: DesignFrame, x: number, y: number, excludeElId?: string): string | undefined => {
      const box = frame.elements.find(
        (cand) =>
          cand.id !== excludeElId &&
          cand.visible &&
          (cand.props.clipChildren ||
            cand.name.toLowerCase().includes('clip box') ||
            cand.type === 'container') &&
          x >= cand.x &&
          x <= cand.x + cand.width &&
          y >= cand.y &&
          y <= cand.y + cand.height
      );
      return box?.id;
    },
    []
  );

  const createClipBoxInFrame = useCallback(
    (targetFrame: DesignFrame) => {
      const newBox: DesignElement = {
        id: uid('el'),
        type: 'rectangle',
        name: 'Clip Box Frame',
        x: Math.round((targetFrame.width - 240) / 2),
        y: Math.round((targetFrame.height - 240) / 2),
        width: 240,
        height: 240,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        zIndex: targetFrame.elements.length + 1,
        style: {
          ...createDefaultStyle(),
          fillType: 'solid',
          backgroundColor: 'rgba(15, 23, 42, 0.35)',
          borderColor: '#22D3EE',
          borderWidth: 2,
          borderStyle: 'dashed',
          borderRadius: 18,
        },
        props: { clipChildren: true },
        animation: {
          entrance: 'none',
          hover: 'none',
          duration: 0.45,
          delay: 0,
          easing: 'ease-out',
          iterationCount: '1',
        },
      };
      onUpdateFrame(targetFrame.id, { elements: [...targetFrame.elements, newBox] }, true);
      onSelectElement(targetFrame.id, newBox.id);
      onNotify?.('Added Clip Box Frame — animated objects leaving this box hide & loop cleanly!');
    },
    [onNotify, onSelectElement, onUpdateFrame]
  );

  const triggerCanvasDeleteWithAnim = useCallback(
    (key: string, action: () => void) => {
      if (exitingDeleteId === key) return;
      setExitingDeleteId(key);
      window.setTimeout(() => {
        action();
        setExitingDeleteId(null);
      }, 175);
    },
    [exitingDeleteId]
  );

  useEffect(() => {
    Object.values(liveIframeRefs.current).forEach((iframe) => {
      if (iframe && iframe.contentWindow) {
        iframe.contentWindow.postMessage(
          { type: '__JARVIS_LIVE_EDIT_MODE__', enabled: Boolean(liveLinkEditActive) },
          '*'
        );
      }
    });
  }, [liveLinkEditActive, page.importedCode?.liveRevision]);

  const scrollCanvasVertically = useCallback(
    (direction: 'up' | 'down', targetFrameId?: string) => {
      if (targetFrameId) {
        const f = page.frames.find((fr) => fr.id === targetFrameId);
        if (f) {
          const contentH = Math.max(
            f.height,
            f.scrollContentHeight || 0,
            f.elements.reduce((acc, el) => Math.max(acc, el.y + el.height + 36), f.height)
          );
          const maxScroll = Math.max(0, contentH - f.height);
          if (maxScroll > 0) {
            setFrameScrollMap((prev) => ({
              ...prev,
              [f.id]: Math.max(0, Math.min(maxScroll, (prev[f.id] || 0) + (direction === 'down' ? 220 : -220))),
            }));
            return;
          }
        }
      }
      const stepPx = Math.round(360 * zoom);
      setPan((prev) => ({
        x: prev.x,
        y: direction === 'down' ? prev.y - stepPx : prev.y + stepPx,
      }));
    },
    [zoom, page.frames]
  );

  const snap = (val: number) => (snapToGrid ? Math.round(val / snapStep) * snapStep : Math.round(val));

  // Track viewport size accurately for centered zooming & minimap box
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const updateSize = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        setViewportSize({ width: r.width, height: r.height });
      }
    };
    updateSize();
    const obs = new ResizeObserver(updateSize);
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // Viewport-anchored zoom so zooming in/out NEVER drifts content off-screen
  const zoomAroundPoint = useCallback(
    (nextZoomRaw: number, anchorX?: number, anchorY?: number) => {
      const nextZoom = Math.min(2.2, Math.max(0.22, Number(nextZoomRaw.toFixed(2))));
      const cx = anchorX ?? viewportSize.width / 2;
      const cy = anchorY ?? viewportSize.height / 2;
      setPan((prevPan) => {
        const worldX = (cx - prevPan.x) / zoom;
        const worldY = (cy - prevPan.y) / zoom;
        return {
          x: Math.round(cx - worldX * nextZoom),
          y: Math.round(cy - worldY * nextZoom),
        };
      });
      onZoomChange(nextZoom);
    },
    [zoom, viewportSize.width, viewportSize.height, onZoomChange]
  );

  // Fit all frames cleanly centered in the viewport
  const fitAllFrames = useCallback(() => {
    if (!page.frames.length) return;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const f of page.frames) {
      minX = Math.min(minX, f.x);
      minY = Math.min(minY, f.y - 36);
      maxX = Math.max(maxX, f.x + f.width);
      maxY = Math.max(maxY, f.y + f.height);
    }
    const contentW = Math.max(200, maxX - minX);
    const contentH = Math.max(200, maxY - minY);
    const padX = 96;
    const padY = 128;
    const availW = Math.max(280, viewportSize.width - padX);
    const availH = Math.max(240, viewportSize.height - padY);
    const fitZoom = Math.min(1.1, Math.max(0.25, Number(Math.min(availW / contentW, availH / contentH).toFixed(2))));
    const centerWorldX = (minX + maxX) / 2;
    const centerWorldY = (minY + maxY) / 2;
    setPan({
      x: Math.round(viewportSize.width / 2 - centerWorldX * fitZoom),
      y: Math.round(viewportSize.height / 2 - centerWorldY * fitZoom),
    });
    onZoomChange(fitZoom);
  }, [page.frames, viewportSize.width, viewportSize.height, onZoomChange]);

  // Center directly onto a specific frame when clicked from Minimap / Pages List
  const centerOnFrame = useCallback(
    (frameId: string) => {
      const f = page.frames.find((fr) => fr.id === frameId);
      if (!f) return;
      const availW = Math.max(300, viewportSize.width - 120);
      const availH = Math.max(260, viewportSize.height - 150);
      const idealZoom = Math.min(
        1.05,
        Math.max(0.35, Number(Math.min(availW / f.width, availH / f.height).toFixed(2)))
      );
      const cx = f.x + f.width / 2;
      const cy = f.y + f.height / 2;
      setPan({
        x: Math.round(viewportSize.width / 2 - cx * idealZoom),
        y: Math.round(viewportSize.height / 2 - cy * idealZoom),
      });
      onZoomChange(idealZoom);
    },
    [page.frames, viewportSize.width, viewportSize.height, onZoomChange]
  );

  // Trigger focus when App asks to jump to a frame
  useEffect(() => {
    if (!focusRequest) return;
    centerOnFrame(focusRequest.frameId);
  }, [focusRequest, centerOnFrame]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.code === 'Space' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        setSpacePressed(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpacePressed(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  const clientToCanvas = (clientX: number, clientY: number) => {
    const rect = viewportRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: (clientX - rect.left - pan.x) / zoom,
      y: (clientY - rect.top - pan.y) / zoom,
    };
  };

  useEffect(() => {
    if (!dragState) return;

    const handleMove = (e: MouseEvent) => {
      if (dragState.kind === 'pan') {
        setPan({
          x: dragState.origPanX + (e.clientX - dragState.startX),
          y: dragState.origPanY + (e.clientY - dragState.startY),
        });
      } else if (dragState.kind === 'marquee') {
        setDragState({
          ...dragState,
          currX: dragState.startX + (e.clientX - dragState.originClientX) / zoom,
          currY: dragState.startY + (e.clientY - dragState.originClientY) / zoom,
        });
      } else if (dragState.kind === 'move-frame') {
        const dx = (e.clientX - dragState.startX) / zoom;
        const dy = (e.clientY - dragState.startY) / zoom;
        onUpdateFrame(
          dragState.frameId,
          { x: snap(dragState.origX + dx), y: snap(dragState.origY + dy) },
          false
        );
      } else if (dragState.kind === 'move-el') {
        const dx = (e.clientX - dragState.startX) / zoom;
        const dy = (e.clientY - dragState.startY) / zoom;
        let nextX = snap(dragState.origX + dx);
        let nextY = snap(dragState.origY + dy);

        // Enhanced Smart Snapping Guides (all edges + centers + spacing badges)
        const frame = page.frames.find((f) => f.id === dragState.frameId);
        const movingEl = frame?.elements.find((el) => el.id === dragState.elementId);
        if (frame && movingEl && snapToGrid) {
          const xLines: number[] = [];
          const yLines: number[] = [];
          const threshold = 7;
          let snappedX = false;
          let snappedY = false;

          const trySnapX = (targetVal: number, guidePos: number, mode: 'left' | 'center' | 'right') => {
            if (snappedX) return;
            const current =
              mode === 'left'
                ? nextX
                : mode === 'center'
                  ? nextX + movingEl.width / 2
                  : nextX + movingEl.width;
            if (Math.abs(current - targetVal) <= threshold) {
              nextX =
                mode === 'left'
                  ? Math.round(targetVal)
                  : mode === 'center'
                    ? Math.round(targetVal - movingEl.width / 2)
                    : Math.round(targetVal - movingEl.width);
              xLines.push(guidePos);
              snappedX = true;
            }
          };

          const trySnapY = (targetVal: number, guidePos: number, mode: 'top' | 'center' | 'bottom') => {
            if (snappedY) return;
            const current =
              mode === 'top'
                ? nextY
                : mode === 'center'
                  ? nextY + movingEl.height / 2
                  : nextY + movingEl.height;
            if (Math.abs(current - targetVal) <= threshold) {
              nextY =
                mode === 'top'
                  ? Math.round(targetVal)
                  : mode === 'center'
                    ? Math.round(targetVal - movingEl.height / 2)
                    : Math.round(targetVal - movingEl.height);
              yLines.push(guidePos);
              snappedY = true;
            }
          };

          // Frame center & safe margins (16px / 24px)
          trySnapX(frame.width / 2, frame.width / 2, 'center');
          trySnapX(24, 24, 'left');
          trySnapX(frame.width - 24, frame.width - 24, 'right');
          trySnapY(frame.height / 2, frame.height / 2, 'center');
          trySnapY(24, 24, 'top');
          trySnapY(frame.height - 24, frame.height - 24, 'bottom');

          // Sibling left, center, right, top, middle, bottom edges
          let nearestGapX: { from: number; to: number; y: number; value: number } | undefined;
          let nearestGapY: { from: number; to: number; x: number; value: number } | undefined;

          for (const sib of frame.elements) {
            if (sib.id === movingEl.id || !sib.visible) continue;
            trySnapX(sib.x, sib.x, 'left');
            trySnapX(sib.x + sib.width / 2, sib.x + sib.width / 2, 'center');
            trySnapX(sib.x + sib.width, sib.x + sib.width, 'right');
            trySnapX(sib.x + sib.width, sib.x + sib.width, 'left');
            trySnapX(sib.x, sib.x, 'right');

            trySnapY(sib.y, sib.y, 'top');
            trySnapY(sib.y + sib.height / 2, sib.y + sib.height / 2, 'center');
            trySnapY(sib.y + sib.height, sib.y + sib.height, 'bottom');
            trySnapY(sib.y + sib.height, sib.y + sib.height, 'top');
            trySnapY(sib.y, sib.y, 'bottom');

            // Compute live spacing badge to closest overlapping sibling
            const yOverlap = nextY < sib.y + sib.height && nextY + movingEl.height > sib.y;
            if (yOverlap) {
              if (nextX >= sib.x + sib.width) {
                const gap = Math.round(nextX - (sib.x + sib.width));
                if (gap > 0 && gap < 140 && (!nearestGapX || gap < nearestGapX.value)) {
                  nearestGapX = {
                    from: sib.x + sib.width,
                    to: nextX,
                    y: Math.round(nextY + movingEl.height / 2),
                    value: gap,
                  };
                }
              } else if (sib.x >= nextX + movingEl.width) {
                const gap = Math.round(sib.x - (nextX + movingEl.width));
                if (gap > 0 && gap < 140 && (!nearestGapX || gap < nearestGapX.value)) {
                  nearestGapX = {
                    from: nextX + movingEl.width,
                    to: sib.x,
                    y: Math.round(nextY + movingEl.height / 2),
                    value: gap,
                  };
                }
              }
            }

            const xOverlap = nextX < sib.x + sib.width && nextX + movingEl.width > sib.x;
            if (xOverlap) {
              if (nextY >= sib.y + sib.height) {
                const gap = Math.round(nextY - (sib.y + sib.height));
                if (gap > 0 && gap < 140 && (!nearestGapY || gap < nearestGapY.value)) {
                  nearestGapY = {
                    from: sib.y + sib.height,
                    to: nextY,
                    x: Math.round(nextX + movingEl.width / 2),
                    value: gap,
                  };
                }
              } else if (sib.y >= nextY + movingEl.height) {
                const gap = Math.round(sib.y - (nextY + movingEl.height));
                if (gap > 0 && gap < 140 && (!nearestGapY || gap < nearestGapY.value)) {
                  nearestGapY = {
                    from: nextY + movingEl.height,
                    to: sib.y,
                    x: Math.round(nextX + movingEl.width / 2),
                    value: gap,
                  };
                }
              }
            }
          }

          setGuides(
            xLines.length || yLines.length || nearestGapX || nearestGapY
              ? { frameId: frame.id, xLines, yLines, distX: nearestGapX, distY: nearestGapY }
              : null
          );
        }

        onUpdateElement(dragState.frameId, dragState.elementId, { x: nextX, y: nextY }, false);
      } else if (dragState.kind === 'resize-el') {
        const dx = (e.clientX - dragState.startX) / zoom;
        const dy = (e.clientY - dragState.startY) / zoom;
        let { origX: x, origY: y, origW: w, origH: h } = dragState;
        const hnd = dragState.handle;
        if (hnd.includes('e')) w = Math.max(24, snap(w + dx));
        if (hnd.includes('s')) h = Math.max(20, snap(h + dy));
        if (hnd.includes('w')) {
          const nextW = Math.max(24, snap(w - dx));
          x = snap(x + (w - nextW));
          w = nextW;
        }
        if (hnd.includes('n')) {
          const nextH = Math.max(20, snap(h - dy));
          y = snap(y + (h - nextH));
          h = nextH;
        }
        onUpdateElement(dragState.frameId, dragState.elementId, { x, y, width: w, height: h }, false);
      } else if (dragState.kind === 'rotate-el') {
        const angle =
          Math.atan2(e.clientY - dragState.centerY, e.clientX - dragState.centerX) * (180 / Math.PI) +
          90;
        onUpdateElement(dragState.frameId, dragState.elementId, { rotation: Math.round(angle) }, false);
      } else if (dragState.kind === 'connect') {
        const pt = clientToCanvas(e.clientX, e.clientY);
        setDragState((prev) =>
          prev && prev.kind === 'connect' ? { ...prev, currCanvasX: pt.x, currCanvasY: pt.y } : prev
        );
      } else if (dragState.kind === 'draw-motion-path') {
        const frame = page.frames.find((f) => f.id === dragState.frameId);
        if (frame) {
          const pt = clientToCanvas(e.clientX, e.clientY);
          const scrollOffset = frameScrollMap[frame.id] || 0;
          const localX = Math.round(pt.x - frame.x);
          const localY = Math.round(pt.y - frame.y + scrollOffset);
          setDragState((prev) => {
            if (!prev || prev.kind !== 'draw-motion-path') return prev;
            const last = prev.points[prev.points.length - 1];
            if (last && Math.hypot(localX - last.x, localY - last.y) < 7) return prev;
            return { ...prev, points: [...prev.points, { x: localX, y: localY }] };
          });
        }
      }
    };

    const handleUp = (e: MouseEvent) => {
      setGuides(null);
      if (dragState.kind === 'connect') {
        const pt = clientToCanvas(e.clientX, e.clientY);
        const targetFrame = page.frames.find(
          (f) =>
            f.id !== dragState.fromFrameId &&
            pt.x >= f.x &&
            pt.x <= f.x + f.width &&
            pt.y >= f.y &&
            pt.y <= f.y + f.height
        );
        if (targetFrame) {
          onCreateConnection(dragState.fromFrameId, dragState.fromElementId, targetFrame.id);
        }
      } else if (dragState.kind === 'draw-motion-path') {
        const f = page.frames.find((fr) => fr.id === dragState.frameId);
        if (f && dragState.points.length >= 2) {
          const simplified = simplifyMotionPoints(dragState.points, 6);
          const startPt = simplified[0];
          const explicitTarget = dragState.targetElementId
            ? f.elements.find((item) => item.id === dragState.targetElementId && !item.props.clipChildren)
            : undefined;
          const nearbyTarget =
            explicitTarget ||
            f.elements.find(
              (item) =>
                item.visible &&
                !item.props.clipChildren &&
                Math.hypot(item.x + item.width / 2 - startPt.x, item.y + item.height / 2 - startPt.y) <=
                  Math.max(52, Math.max(item.width, item.height) * 0.65)
            );
          if (nearbyTarget) {
            const clipBoxId = findContainingClipBox(f, startPt.x, startPt.y, nearbyTarget.id);
            onUpdateElement(
              f.id,
              nearbyTarget.id,
              {
                animation: {
                  ...nearbyTarget.animation,
                  motionPath: {
                    enabled: true,
                    points: simplified,
                    duration: 2.8,
                    delay: 0,
                    easing: 'ease-in-out',
                    loop: true,
                    loopCount: 'infinite',
                    direction: 'normal',
                    hideAtEnd: Boolean(clipBoxId),
                    clipToBoxId: clipBoxId,
                  },
                },
              },
              true
            );
            setPendingMotionPath(null);
            setAnimLineToolActive(false);
            setMotionStartEpoch(performance.now());
            setMotionElapsedSec(0);
            setMotionPlaying(true);
            onSelectElement(f.id, nearbyTarget.id);
            onNotify?.(
              clipBoxId
                ? `Animation Line active on "${nearbyTarget.name}" (clipped & looping inside box)!`
                : `Animation Line active on "${nearbyTarget.name}"!`
            );
          } else {
            setPendingMotionPath({ frameId: f.id, points: simplified });
            setAnimLineToolActive(false);
            onNotify?.(
              'Line drawn! Drag any Circle, Image, or Text onto this line (or select one & click Attach).'
            );
          }
        }
      } else if (
        dragState.kind === 'move-frame' ||
        dragState.kind === 'move-el' ||
        dragState.kind === 'resize-el' ||
        dragState.kind === 'rotate-el'
      ) {
        if (dragState.kind === 'move-frame') {
          const f = page.frames.find((fr) => fr.id === dragState.frameId);
          if (f) onUpdateFrame(f.id, { x: f.x, y: f.y }, true);
        } else {
          const f = page.frames.find((fr) => fr.id === dragState.frameId);
          const el = f?.elements.find((item) => item.id === dragState.elementId);
          if (f && el) {
            if (
              dragState.kind === 'move-el' &&
              pendingMotionPath &&
              pendingMotionPath.frameId === f.id &&
              !el.props.clipChildren
            ) {
              const cx = el.x + el.width / 2;
              const cy = el.y + el.height / 2;
              const hitsPath = pendingMotionPath.points.some(
                (pt) => Math.hypot(pt.x - cx, pt.y - cy) <= 58
              );
              if (hitsPath) {
                const startPt = pendingMotionPath.points[0];
                const clipBoxId = findContainingClipBox(f, startPt.x, startPt.y, el.id);
                onUpdateElement(
                  f.id,
                  el.id,
                  {
                    x: el.x,
                    y: el.y,
                    animation: {
                      ...el.animation,
                      motionPath: {
                        enabled: true,
                        points: pendingMotionPath.points,
                        duration: 2.8,
                        delay: 0,
                        easing: 'ease-in-out',
                        loop: true,
                        loopCount: 'infinite',
                        direction: 'normal',
                        hideAtEnd: Boolean(clipBoxId),
                        clipToBoxId: clipBoxId,
                      },
                    },
                  },
                  true
                );
                setPendingMotionPath(null);
                setMotionStartEpoch(performance.now());
                setMotionElapsedSec(0);
                setMotionPlaying(true);
                onNotify?.(`Attached "${el.name}" to your Animation Line!`);
                setDragState(null);
                return;
              }
            }
            onUpdateElement(
              f.id,
              el.id,
              { x: el.x, y: el.y, width: el.width, height: el.height, rotation: el.rotation },
              true
            );
          }
        }
      } else if (dragState.kind === 'marquee') {
        const minX = Math.min(dragState.startX, dragState.currX);
        const maxX = Math.max(dragState.startX, dragState.currX);
        const minY = Math.min(dragState.startY, dragState.currY);
        const maxY = Math.max(dragState.startY, dragState.currY);
        const fr = page.frames.find((f) => f.id === dragState.frameId);
        if (fr && maxX - minX > 6 && maxY - minY > 6) {
          const hitIds = fr.elements
            .filter(
              (el) =>
                el.visible &&
                el.x < maxX &&
                el.x + el.width > minX &&
                el.y < maxY &&
                el.y + el.height > minY
            )
            .map((el) => el.id);
          if (hitIds.length && onSetMultiSelect) {
            onSetMultiSelect(fr.id, hitIds);
            onNotify?.(`Selected ${hitIds.length} objects`);
          }
        }
      }
      setDragState(null);
    };

    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
    };
  }, [dragState, zoom, pan, page.frames, snapToGrid, snapStep, frameScrollMap, pendingMotionPath, findContainingClipBox]);

  const handleWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const rect = viewportRef.current?.getBoundingClientRect();
      const factor = e.deltaY < 0 ? 1.09 : 0.92;
      zoomAroundPoint(
        zoom * factor,
        rect ? e.clientX - rect.left : undefined,
        rect ? e.clientY - rect.top : undefined
      );
    } else {
      setPan((prev) => ({
        x: prev.x - e.deltaX * 0.65,
        y: prev.y - e.deltaY * 0.65,
      }));
    }
  };

  const handleCanvasMouseDown = (e: React.MouseEvent) => {
    setContextMenu(null);
    setEditingTextId(null);
    if (e.button === 1 || spacePressed || e.target === viewportRef.current) {
      if (e.button === 0 && !spacePressed) {
        onSelectFrame(null);
        onSelectConnection(null);
      }
      setDragState({
        kind: 'pan',
        startX: e.clientX,
        startY: e.clientY,
        origPanX: pan.x,
        origPanY: pan.y,
      });
    }
  };

  // Structured Orthogonal Single-Track Prototype Connector Routing (Clean 90° Bus Lines)
  const getConnectionPath = (conn: PrototypeConnection, index: number) => {
    const fromFrame = page.frames.find((f) => f.id === conn.fromFrameId);
    const toFrame = page.frames.find((f) => f.id === conn.toFrameId);
    if (!fromFrame || !toFrame) return null;
    const fromEl = fromFrame.elements.find((el) => el.id === conn.fromElementId);
    if (!fromEl) return null;

    const isForward = toFrame.x >= fromFrame.x + fromFrame.width * 0.45;
    const startX = isForward ? fromFrame.x + fromEl.x + fromEl.width : fromFrame.x + fromEl.x;
    const startY = Math.round(fromFrame.y + fromEl.y + fromEl.height / 2);
    const endX = isForward ? toFrame.x : toFrame.x + toFrame.width;
    // Distribute arrival pins cleanly along target frame edge so multiple lines never overlap
    const laneStep = (index % 5) * 34;
    const endY = Math.round(
      toFrame.y + Math.min(toFrame.height - 80, Math.max(96, 130 + laneStep))
    );

    const laneOffset = ((index % 5) - 2) * 16;

    if (isForward) {
      const gutterStart = fromFrame.x + fromFrame.width;
      const gutterEnd = toFrame.x;
      const midX =
        gutterEnd - gutterStart >= 48
          ? Math.round((gutterStart + gutterEnd) / 2 + laneOffset)
          : Math.round(Math.max(startX + 36, endX - 36) + laneOffset);
      const dy = endY - startY;
      const r = Math.min(12, Math.abs(dy) / 2, Math.max(4, Math.abs(midX - startX) / 2));

      let d: string;
      if (Math.abs(dy) < 4) {
        d = `M ${startX} ${startY} L ${endX} ${endY}`;
      } else {
        const signY = dy > 0 ? 1 : -1;
        d = [
          `M ${startX} ${startY}`,
          `H ${midX - r}`,
          `Q ${midX} ${startY} ${midX} ${startY + signY * r}`,
          `V ${endY - signY * r}`,
          `Q ${midX} ${endY} ${midX + r} ${endY}`,
          `H ${endX}`,
        ].join(' ');
      }
      const labelX = midX;
      const labelY = Math.round((startY + endY) / 2);
      return { d, startX, startY, endX, endY, midX: labelX, midY: labelY };
    }

    // Backward or vertically stacked orthogonal route cleanly via top corridor
    const topRailY = Math.round(Math.min(fromFrame.y, toFrame.y) - 48 - (index % 4) * 24);
    const outX = Math.round(startX - 28 - (index % 3) * 10);
    const inX = Math.round(endX + 28 + (index % 3) * 10);
    const r = 10;
    const d = [
      `M ${startX} ${startY}`,
      `H ${outX + r}`,
      `Q ${outX} ${startY} ${outX} ${startY - r}`,
      `V ${topRailY + r}`,
      `Q ${outX} ${topRailY} ${outX + r} ${topRailY}`,
      `H ${inX - r}`,
      `Q ${inX} ${topRailY} ${inX} ${topRailY + r}`,
      `V ${endY - r}`,
      `Q ${inX} ${endY} ${inX - r} ${endY}`,
      `H ${endX}`,
    ].join(' ');

    return {
      d,
      startX,
      startY,
      endX,
      endY,
      midX: Math.round((outX + inX) / 2),
      midY: topRailY,
    };
  };

  const activeFrame = page.frames.find((f) => f.id === selectedFrameId) || page.frames[0] || null;
  const activeDevice = activeFrame?.device || 'mobile';
  const selectedConn =
    page.connections.find((c) => c.id === selectedConnectionId) || null;

  const filteredFrames = useMemo(() => {
    const q = frameSearchFilter.trim().toLowerCase();
    if (!q) return page.frames;
    return page.frames.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        f.device.toLowerCase().includes(q) ||
        f.elements.some(
          (el) =>
            el.name.toLowerCase().includes(q) ||
            String(el.props.text || '').toLowerCase().includes(q) ||
            String(el.props.subtitle || '').toLowerCase().includes(q)
        )
    );
  }, [page.frames, frameSearchFilter]);

  const transitionVariants = {
    fade: { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } },
    slide: { initial: { opacity: 0, x: 42 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -42 } },
    scale: { initial: { opacity: 0, scale: 0.94 }, animate: { opacity: 1, scale: 1 }, exit: { opacity: 0, scale: 1.03 } },
    blur: {
      initial: { opacity: 0, filter: 'blur(10px)' },
      animate: { opacity: 1, filter: 'blur(0px)' },
      exit: { opacity: 0, filter: 'blur(10px)' },
    },
  }[pageTransition];

  return (
    <div className="relative flex-1 h-full overflow-hidden bg-[#070A12] select-none">
      {/* Top Floating Movable Toolbars (Drag handle on each panel to place anywhere!) */}
      <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 pointer-events-none">
        <DraggableHudWidget
          widgetId="hud-devices"
          handleTitle="Drag Device Switcher bar anywhere"
          className="pointer-events-auto"
        >
        <div className="flex items-center gap-1 p-1 rounded-r-xl bg-[#0E1324]/95 border border-[#1E2642] shadow-xl backdrop-blur-md shrink-0">
          {(
            [
              { id: 'mobile', label: 'Mobile', Icon: Smartphone },
              { id: 'tablet', label: 'Tablet', Icon: Tablet },
              { id: 'laptop', label: 'Laptop', Icon: Laptop },
              { id: 'desktop', label: 'Desktop', Icon: Monitor },
              { id: 'custom', label: 'Custom', Icon: SlidersHorizontal },
            ] as { id: DeviceType; label: string; Icon: React.ComponentType<{ className?: string }> }[]
          ).map(({ id, label, Icon }) => {
            const isActive = activeDevice === id;
            return (
              <button
                key={id}
                type="button"
                onClick={(e) => {
                  if ((e.ctrlKey && e.altKey) || responsiveHudOpen) {
                    onReflowDevice(id, reflowScope);
                    onResponsiveHudOpenChange(false);
                  } else {
                    onAddFrame(id);
                  }
                }}
                title={`Click: Add ${label} Frame · Ctrl+Alt+Click: Convert Design to ${label}`}
                aria-label={`Add or Convert to ${label}`}
                className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${
                  isActive
                    ? 'bg-violet-600 text-white shadow-[0_0_16px_rgba(109,74,255,0.45)]'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon className="w-4 h-4" />
              </button>
            );
          })}
          <div className="w-px h-5 bg-white/10 mx-0.5" />
          <button
            type="button"
            onClick={() => onResponsiveHudOpenChange(!responsiveHudOpen)}
            title="Convert Total Design to Mobile / Tablet / Laptop / Desktop (Ctrl+Alt)"
            className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-all whitespace-nowrap ${
              responsiveHudOpen
                ? 'bg-gradient-to-r from-cyan-500 to-violet-600 text-white shadow-[0_0_16px_rgba(34,211,238,0.45)]'
                : 'text-cyan-300 hover:text-white hover:bg-cyan-500/15'
            }`}
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Reflow</span>
            <span className="hidden 2xl:inline text-[9px] px-1 py-0.5 rounded bg-black/30 text-cyan-200 font-mono">
              Ctrl+Alt
            </span>
          </button>
        </div>
        </DraggableHudWidget>

        {/* Auto-Layout & Smart Grid Alignment Cluster */}
        {activeFrame && (
          <DraggableHudWidget
            widgetId="hud-autolayout"
            handleTitle="Drag Auto-Layout bar anywhere"
            className="pointer-events-auto"
          >
          <div className="flex items-center gap-1 p-1 rounded-r-xl bg-[#0E1324]/95 border border-[#1E2642] shadow-xl shrink-0">
            <button
              type="button"
              onClick={() => onBatchAutoAlign(activeFrame.id, 'toggle-autolayout')}
              title="Toggle Responsive Auto-Layout on active frame"
              className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors whitespace-nowrap ${
                activeFrame.autoLayout.enabled
                  ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/40'
                  : 'text-slate-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">Auto-Layout</span>
            </button>
            <button
              type="button"
              onClick={() => onBatchAutoAlign(activeFrame.id, 'stack-col')}
              title="Auto-Stack selected/frame elements cleanly"
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/5"
            >
              <LayoutList className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onBatchAutoAlign(activeFrame.id, 'smart-grid')}
              title="Smart 2-Column Grid Align"
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/5"
            >
              <Grid2X2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onBatchAutoAlign(activeFrame.id, 'center-h')}
              title="Center Horizontally in frame"
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/5"
            >
              <AlignCenterHorizontal className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onBatchAutoAlign(activeFrame.id, 'align-left')}
              title="Align Left Edge"
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/5"
            >
              <AlignHorizontalJustifyStart className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onBatchAutoAlign(activeFrame.id, 'align-right')}
              title="Align Right Edge"
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/5"
            >
              <AlignHorizontalJustifyEnd className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onBatchAutoAlign(activeFrame.id, 'align-top')}
              title="Align Top Edge"
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/5"
            >
              <AlignVerticalJustifyStart className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onBatchAutoAlign(activeFrame.id, 'center-v')}
              title="Center Vertically in frame"
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/5"
            >
              <AlignCenterVertical className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onBatchAutoAlign(activeFrame.id, 'distribute-v')}
              title="Distribute Vertical Spacing Evenly"
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/5"
            >
              <AlignVerticalDistributeCenter className="w-3.5 h-3.5" />
            </button>
          </div>
          </DraggableHudWidget>
        )}

        {/* Grid, Smart Snap & Step Controls */}
        <DraggableHudWidget
          widgetId="hud-grid"
          handleTitle="Drag Grid & Snap bar anywhere"
          className="pointer-events-auto"
        >
        <div className="flex items-center gap-1 p-1 rounded-r-xl bg-[#0E1324]/95 border border-[#1E2642] shadow-xl shrink-0">
          <div className="relative flex items-center px-2">
            <Search className="w-3.5 h-3.5 text-cyan-400 mr-1.5 shrink-0" />
            <input
              value={frameSearchFilter}
              onChange={(e) => setFrameSearchFilter(e.target.value)}
              placeholder="Filter screens by keyword..."
              className="w-36 sm:w-48 bg-transparent text-[11px] text-white placeholder:text-slate-400 outline-none"
            />
            {frameSearchFilter && (
              <button
                type="button"
                onClick={() => setFrameSearchFilter('')}
                className="text-slate-400 hover:text-white ml-1"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
          <div className="w-px h-5 bg-white/15 mx-0.5" />
          <button
            type="button"
            onClick={() => setShowGrid((v) => !v)}
            title="Toggle dot grid"
            className={`p-1.5 rounded-lg transition-colors ${
              showGrid ? 'bg-violet-600/25 text-violet-300' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Grid3X3 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setSnapToGrid((v) => !v)}
            title="Toggle smart snapping guides"
            className={`p-1.5 rounded-lg transition-colors ${
              snapToGrid ? 'bg-cyan-500/20 text-cyan-300' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Magnet className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setSnapStep((prev) => (prev === 4 ? 8 : prev === 8 ? 16 : 4))}
            title="Cycle grid snap increment (4px / 8px / 16px)"
            className="px-1.5 py-1 rounded-lg text-[10px] font-mono font-semibold text-cyan-200 bg-white/5 hover:bg-white/10"
          >
            {snapStep}px
          </button>
          <div className="w-px h-5 bg-white/15 mx-0.5" />
          <button
            type="button"
            onClick={() => {
              const next = !animLineToolActive;
              setAnimLineToolActive(next);
              if (next) {
                onNotify?.(
                  'Animation Line Tool active — draw an S-curve or straight path on your screen!'
                );
              }
            }}
            title="Animation Line Tool — draw any path or S-curve for selected/dropped objects to follow"
            className={`px-2 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all whitespace-nowrap cursor-pointer ${
              animLineToolActive
                ? 'bg-gradient-to-r from-cyan-500 to-violet-600 text-white shadow-[0_0_16px_rgba(34,211,238,0.5)]'
                : 'text-cyan-200 hover:text-white hover:bg-cyan-500/15'
            }`}
          >
            <Spline className="w-3.5 h-3.5" />
            <span>Anim Line</span>
          </button>
          {activeFrame && (
            <button
              type="button"
              onClick={() => createClipBoxInFrame(activeFrame)}
              title="Add Clip Box Frame (objects leaving this box clip/hide and loop)"
              className="px-2 py-1 rounded-lg text-[11px] font-semibold text-slate-200 hover:text-white hover:bg-white/10 flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              <Box className="w-3.5 h-3.5 text-cyan-300" />
              <span className="hidden xl:inline">+ Clip Box</span>
            </button>
          )}
          {hasAnyMotionPaths && (
            <button
              type="button"
              onClick={() => {
                if (!motionPlaying) setMotionStartEpoch(performance.now() - motionElapsedSec * 1000);
                setMotionPlaying((p) => !p);
              }}
              title={motionPlaying ? 'Pause Animation Lines' : 'Play Animation Lines'}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                motionPlaying
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'bg-amber-500/20 text-amber-300'
              }`}
            >
              {motionPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>
          )}
        </div>
        </DraggableHudWidget>
      </div>

      {/* Prototype Mode Guidance Hint */}
      {workspaceMode === 'prototype' && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-20 px-3.5 py-1.5 rounded-lg bg-[#0F172E]/90 border border-cyan-400/35 text-xs text-cyan-200 shadow-lg whitespace-nowrap">
          Drag any cyan handle on an element to another frame to wire an interactive flow
        </div>
      )}

      {/* Floating Animation Line & Clip Box Control HUD */}
      {(animLineToolActive ||
        pendingMotionPath ||
        (() => {
          const f = page.frames.find((fr) => fr.id === selectedFrameId);
          const el = f?.elements.find((item) => item.id === selectedElementId);
          return Boolean(el?.animation.motionPath?.points?.length);
        })()) && (() => {
        const hudFrame =
          page.frames.find((fr) => fr.id === (pendingMotionPath?.frameId || selectedFrameId)) ||
          activeFrame;
        const hudEl = hudFrame?.elements.find((item) => item.id === selectedElementId) || null;
        const hudMp = hudEl?.animation.motionPath;

        const applyEdgePreset = (preset: EdgePathPreset) => {
          if (!hudFrame || !hudEl) return;
          const pts = createEdgeToEdgeMotionPoints(
            hudFrame.width,
            hudFrame.height,
            hudEl.width,
            hudEl.height,
            hudEl.y + hudEl.height / 2,
            hudEl.x + hudEl.width / 2,
            preset
          );
          const isOneTime = preset !== 's-curve';
          onUpdateElement(
            hudFrame.id,
            hudEl.id,
            {
              animation: {
                ...hudEl.animation,
                motionPath: {
                  enabled: true,
                  points: pts,
                  duration: hudMp?.duration || 3,
                  delay: hudMp?.delay || 0,
                  easing: hudMp?.easing || 'ease-in-out',
                  loop: !isOneTime,
                  loopCount: isOneTime ? 1 : 'infinite',
                  direction: 'normal',
                  orientAlongPath: hudMp?.orientAlongPath ?? (preset === 's-curve'),
                  speedScale: hudMp?.speedScale ?? 1,
                  hideAtEnd: hudMp?.hideAtEnd ?? false,
                  clipToBoxId: hudMp?.clipToBoxId,
                },
              },
            },
            true
          );
          setPendingMotionPath(null);
          setAnimLineToolActive(false);
          setMotionStartEpoch(performance.now());
          setMotionElapsedSec(0);
          setMotionPlaying(true);
          onNotify?.(
            `Applied ${preset.replace(/-/g, ' ')} path (${isOneTime ? '1× Once' : '∞ Loop'}) — guide hidden`
          );
        };

        return (
          <div
            onMouseDown={(e) => e.stopPropagation()}
            className="absolute top-16 left-1/2 -translate-x-1/2 z-30 px-3 py-2 rounded-2xl bg-[#0A1022]/96 border border-cyan-400/50 shadow-[0_14px_40px_rgba(0,0,0,0.75),0_0_24px_rgba(34,211,238,0.28)] backdrop-blur-xl flex flex-wrap items-center gap-1.5 text-[11px] text-white max-w-[96%]"
          >
            <span className="flex items-center gap-1 font-bold text-cyan-200 mr-1">
              <Spline className="w-3.5 h-3.5 text-cyan-400" />
              <span>
                {animLineToolActive
                  ? 'Draw Path (auto-hides after drawing)'
                  : pendingMotionPath
                    ? 'Drag element onto line or Attach'
                    : `Path: ${hudEl?.name}`}
              </span>
            </span>

            {hudEl && hudFrame && !hudEl.props.clipChildren && (
              <div className="flex items-center gap-1 bg-white/5 px-1.5 py-0.5 rounded-lg border border-white/10">
                <span className="text-[9.5px] text-slate-400 font-semibold">Quick:</span>
                {(
                  [
                    ['left-to-right', 'L→R Edge'],
                    ['right-to-left', 'R→L Edge'],
                    ['top-to-bottom', 'T→B Edge'],
                    ['s-curve', 'S-Curve'],
                  ] as const
                ).map(([presetKey, lbl]) => (
                  <button
                    key={presetKey}
                    type="button"
                    onClick={() => applyEdgePreset(presetKey)}
                    className="px-1.5 py-0.5 rounded bg-cyan-500/15 hover:bg-cyan-500/35 text-cyan-100 text-[9.5px] font-semibold cursor-pointer"
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            )}

            {pendingMotionPath && hudEl && hudFrame && !hudEl.props.clipChildren && (
              <button
                type="button"
                onClick={() => {
                  const startPt = pendingMotionPath.points[0];
                  const clipBoxId = findContainingClipBox(hudFrame, startPt.x, startPt.y, hudEl.id);
                  onUpdateElement(
                    hudFrame.id,
                    hudEl.id,
                    {
                      animation: {
                        ...hudEl.animation,
                        motionPath: {
                          enabled: true,
                          points: pendingMotionPath.points,
                          duration: 2.8,
                          delay: 0,
                          easing: 'ease-in-out',
                          loop: true,
                          loopCount: 'infinite',
                          direction: 'normal',
                          orientAlongPath: false,
                          speedScale: 1,
                          hideAtEnd: Boolean(clipBoxId),
                          clipToBoxId: clipBoxId,
                        },
                      },
                    },
                    true
                  );
                  setPendingMotionPath(null);
                  setMotionStartEpoch(performance.now());
                  setMotionElapsedSec(0);
                  setMotionPlaying(true);
                  onNotify?.(`Attached Animation Line to "${hudEl.name}" (line hidden)!`);
                }}
                className="px-2 py-0.5 rounded-lg bg-gradient-to-r from-cyan-500 to-violet-600 font-bold text-white cursor-pointer"
              >
                Attach "{hudEl.name}"
              </button>
            )}

            {hudMp && hudEl && hudFrame && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    if (!motionPlaying) setMotionStartEpoch(performance.now() - motionElapsedSec * 1000);
                    setMotionPlaying((v) => !v);
                  }}
                  className="px-2 py-0.5 rounded-lg bg-white/10 hover:bg-white/20 flex items-center gap-1 cursor-pointer"
                >
                  {motionPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                  <span>{motionPlaying ? 'Pause' : 'Play'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMotionStartEpoch(performance.now());
                    setMotionElapsedSec(0);
                    setMotionPlaying(true);
                  }}
                  className="px-2 py-0.5 rounded-lg bg-white/10 hover:bg-white/20 flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Replay</span>
                </button>

                {/* Duration in seconds */}
                <label className="flex items-center gap-1 px-1.5 py-0.5 rounded-lg bg-[#070B18] border border-cyan-500/30">
                  <span className="text-[9.5px] text-slate-400">Time</span>
                  <input
                    type="number"
                    min={0.2}
                    max={60}
                    step={0.5}
                    value={hudMp.duration}
                    onChange={(e) => {
                      const val = Math.max(0.2, Math.min(60, Number(e.target.value) || 0.2));
                      onUpdateElement(
                        hudFrame.id,
                        hudEl.id,
                        { animation: { ...hudEl.animation, motionPath: { ...hudMp, duration: val } } },
                        true
                      );
                    }}
                    className="w-11 bg-transparent text-cyan-100 text-[10.5px] font-bold text-center outline-none"
                  />
                  <span className="text-[9.5px] text-cyan-400">s</span>
                </label>

                {/* Quick Second Presets */}
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 5].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => {
                        onUpdateElement(
                          hudFrame.id,
                          hudEl.id,
                          { animation: { ...hudEl.animation, motionPath: { ...hudMp, duration: sec } } },
                          true
                        );
                        setMotionStartEpoch(performance.now());
                        setMotionElapsedSec(0);
                        setMotionPlaying(true);
                      }}
                      className={`px-1.5 py-0.5 rounded text-[9.5px] font-bold cursor-pointer ${
                        Math.abs(hudMp.duration - sec) < 0.05
                          ? 'bg-cyan-500 text-slate-950'
                          : 'bg-white/10 text-slate-300 hover:bg-white/20'
                      }`}
                    >
                      {sec}s
                    </button>
                  ))}
                </div>

                {/* One-Time Edge-to-Edge vs Loopings */}
                <button
                  type="button"
                  onClick={() => {
                    onUpdateElement(
                      hudFrame.id,
                      hudEl.id,
                      {
                        animation: {
                          ...hudEl.animation,
                          motionPath: {
                            ...hudMp,
                            loop: false,
                            loopCount: 1,
                          },
                        },
                      },
                      true
                    );
                    setMotionStartEpoch(performance.now());
                    setMotionElapsedSec(0);
                    setMotionPlaying(true);
                  }}
                  title="Move across edge-to-edge only 1 time and stop"
                  className={`px-2 py-0.5 rounded-lg border text-[10px] font-semibold cursor-pointer ${
                    !hudMp.loop
                      ? 'bg-violet-500/30 border-violet-400/60 text-violet-100'
                      : 'bg-white/5 border-white/15 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  1× Once
                </button>

                <select
                  value={
                    !hudMp.loop
                      ? '1'
                      : hudMp.loopCount === 'infinite'
                        ? 'infinite'
                        : String(hudMp.loopCount)
                  }
                  onChange={(e) => {
                    const v = e.target.value;
                    onUpdateElement(
                      hudFrame.id,
                      hudEl.id,
                      {
                        animation: {
                          ...hudEl.animation,
                          motionPath: {
                            ...hudMp,
                            loop: v !== '1',
                            loopCount: v === 'infinite' ? 'infinite' : Number(v),
                          },
                        },
                      },
                      true
                    );
                    setMotionStartEpoch(performance.now());
                    setMotionElapsedSec(0);
                    setMotionPlaying(true);
                  }}
                  title="Loop count"
                  className="px-1.5 py-0.5 rounded-lg bg-[#070B18] border border-emerald-500/35 text-[10px] text-emerald-100 outline-none"
                >
                  <option value="infinite">Loop ∞</option>
                  <option value="1">Once (1×)</option>
                  <option value="2">2× Loops</option>
                  <option value="3">3× Loops</option>
                  <option value="5">5× Loops</option>
                </select>

                {/* Direction (Normal / Bounce / Reverse) */}
                <button
                  type="button"
                  onClick={() => {
                    const nextDir =
                      hudMp.direction === 'normal'
                        ? 'alternate'
                        : hudMp.direction === 'alternate'
                          ? 'reverse'
                          : 'normal';
                    onUpdateElement(
                      hudFrame.id,
                      hudEl.id,
                      { animation: { ...hudEl.animation, motionPath: { ...hudMp, direction: nextDir } } },
                      true
                    );
                  }}
                  className="px-2 py-0.5 rounded-lg bg-white/10 hover:bg-white/20 flex items-center gap-1 text-[10px] cursor-pointer"
                  title="Toggle Normal / Bounce Back & Forth / Reverse"
                >
                  <Repeat className="w-3 h-3 text-cyan-300" />
                  <span>
                    {hudMp.direction === 'alternate'
                      ? 'Bounce'
                      : hudMp.direction === 'reverse'
                        ? 'Reverse'
                        : 'Forward'}
                  </span>
                </button>

                {/* Extra Feature 1: Auto-Orient Along Curve */}
                <button
                  type="button"
                  onClick={() =>
                    onUpdateElement(
                      hudFrame.id,
                      hudEl.id,
                      {
                        animation: {
                          ...hudEl.animation,
                          motionPath: {
                            ...hudMp,
                            orientAlongPath: !hudMp.orientAlongPath,
                          },
                        },
                      },
                      true
                    )
                  }
                  title="Rotate element dynamically along the path direction"
                  className={`px-2 py-0.5 rounded-lg flex items-center gap-1 border text-[10px] cursor-pointer ${
                    hudMp.orientAlongPath
                      ? 'bg-amber-500/25 border-amber-400/60 text-amber-100'
                      : 'bg-white/5 border-white/15 text-slate-300'
                  }`}
                >
                  <Compass className="w-3 h-3" />
                  <span>Auto-Orient</span>
                </button>

                {/* Extra Feature 2: Easing + Speed */}
                <select
                  value={hudMp.easing || 'ease-in-out'}
                  onChange={(e) =>
                    onUpdateElement(
                      hudFrame.id,
                      hudEl.id,
                      {
                        animation: {
                          ...hudEl.animation,
                          motionPath: {
                            ...hudMp,
                            easing: e.target.value as 'linear' | 'ease' | 'ease-in' | 'ease-out' | 'ease-in-out',
                          },
                        },
                      },
                      true
                    )
                  }
                  title="Path easing curve"
                  className="px-1.5 py-0.5 rounded-lg bg-[#070B18] border border-cyan-500/35 text-[10px] text-cyan-100 outline-none"
                >
                  <option value="linear">Linear</option>
                  <option value="ease-in">Ease In</option>
                  <option value="ease-out">Ease Out</option>
                  <option value="ease-in-out">Smooth</option>
                </select>

                <select
                  value={hudMp.clipToBoxId || ''}
                  onChange={(e) =>
                    onUpdateElement(
                      hudFrame.id,
                      hudEl.id,
                      {
                        animation: {
                          ...hudEl.animation,
                          motionPath: {
                            ...hudMp,
                            clipToBoxId: e.target.value || undefined,
                            hideAtEnd: Boolean(e.target.value),
                          },
                        },
                      },
                      true
                    )
                  }
                  title="Clip object inside a square box"
                  className="px-1.5 py-0.5 rounded-lg bg-[#070B18] border border-cyan-500/35 text-[10px] text-cyan-100 outline-none"
                >
                  <option value="">Clip Box: None</option>
                  {hudFrame.elements
                    .filter((cand) => cand.id !== hudEl.id)
                    .map((cand) => (
                      <option key={cand.id} value={cand.id}>
                        Clip in: {cand.name}
                      </option>
                    ))}
                </select>

                {/* Guide Visibility Toggle (Hidden by default!) */}
                <button
                  type="button"
                  onClick={() => setShowMotionGuides((v) => !v)}
                  title="Toggle drawn line guide visibility (hidden by default)"
                  className={`px-2 py-0.5 rounded-lg flex items-center gap-1 border text-[10px] cursor-pointer ${
                    showMotionGuides
                      ? 'bg-cyan-500/25 border-cyan-400/50 text-cyan-100'
                      : 'bg-white/5 border-white/15 text-slate-400'
                  }`}
                >
                  {showMotionGuides ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                  <span>{showMotionGuides ? 'Guide On' : 'Line Hidden'}</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onUpdateElement(
                      hudFrame.id,
                      hudEl.id,
                      { animation: { ...hudEl.animation, motionPath: undefined } },
                      true
                    )
                  }
                  className="px-2 py-0.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 text-rose-200 cursor-pointer"
                >
                  Clear Path
                </button>
              </>
            )}

            {pendingMotionPath && (
              <button
                type="button"
                onClick={() => setPendingMotionPath(null)}
                className="px-2 py-0.5 rounded-lg bg-rose-500/20 text-rose-200 cursor-pointer"
              >
                Discard Line
              </button>
            )}

            {animLineToolActive && (
              <button
                type="button"
                onClick={() => setAnimLineToolActive(false)}
                className="px-2 py-0.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 cursor-pointer"
              >
                Done
              </button>
            )}
          </div>
        );
      })()}

      {/* Multi-Select Badge */}
      {selectedElementIds.length > 1 && (
        <div className="absolute top-16 left-4 z-20 px-3 py-1 rounded-lg bg-violet-600/25 border border-violet-500/40 text-[11px] font-semibold text-violet-200 flex items-center gap-1.5">
          <AlignCenterVertical className="w-3.5 h-3.5" />
          <span>{selectedElementIds.length} layers selected · Use Smart Align above</span>
        </div>
      )}

      {/* Selected Component Quick-Action Preset Toolbar */}
      {selectedFrameId && selectedElementId && selectedElementIds.length <= 1 && (() => {
        const qFrame = page.frames.find((fr) => fr.id === selectedFrameId);
        const qEl = qFrame?.elements.find((e) => e.id === selectedElementId);
        if (!qFrame || !qEl) return null;
        const patchEl = (patch: Partial<DesignElement>) =>
          onUpdateElement(qFrame.id, qEl.id, patch, true);
        const isLiftScale = qEl.animation.hover === 'lift' && Boolean(qEl.style.hoverScaleEnabled);
        const isGlowBorder = Boolean(qEl.style.glowBorderEnabled);
        const isDropShadow = Boolean(qEl.style.dropShadowEnabled);
        const isGlass = Boolean(qEl.style.glassmorphism);
        const isNeonPulse = qEl.animation.entrance === 'neonPulse';
        const isBounce = qEl.animation.entrance === 'bounce';
        const isFloat = qEl.animation.entrance === 'float';
        return (
          <div
            onMouseDown={(e) => e.stopPropagation()}
            className="absolute bottom-14 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1 px-2 py-1.5 rounded-2xl bg-[#0A1022]/94 border border-violet-500/40 shadow-[0_14px_40px_rgba(0,0,0,0.72),0_0_24px_rgba(109,74,255,0.22)] backdrop-blur-xl max-w-[calc(100%-2rem)] overflow-x-auto"
          >
            <span className="px-2 py-0.5 text-[10px] font-bold text-cyan-200 truncate max-w-[110px] border-r border-white/10 mr-0.5">
              {qEl.name}
            </span>
            <button
              type="button"
              onClick={() =>
                patchEl({
                  style: {
                    ...qEl.style,
                    hoverScaleEnabled: !isLiftScale,
                    hoverScaleAmount: 1.05,
                    hoverScaleDuration: 260,
                  },
                  animation: {
                    ...qEl.animation,
                    hover: isLiftScale ? 'none' : 'lift',
                  },
                })
              }
              title="Toggle smooth hover lift & scale animation"
              className={`px-2 py-1 rounded-lg text-[10px] font-semibold whitespace-nowrap cursor-pointer transition ${
                isLiftScale
                  ? 'bg-violet-600 text-white shadow-[0_0_12px_rgba(139,92,246,0.5)]'
                  : 'bg-white/5 text-slate-200 hover:bg-violet-500/25'
              }`}
            >
              Lift+Scale
            </button>
            <button
              type="button"
              onClick={() =>
                patchEl({
                  style: {
                    ...qEl.style,
                    glowBorderEnabled: !isGlowBorder,
                    glowBorderAnimated: !isGlowBorder,
                    glowBorderColor: qEl.style.glowBorderColor || '#22D3EE',
                    glowBorderColor2: qEl.style.glowBorderColor2 || '#A855F7',
                    glowBorderIntensity: 18,
                    glowBorderWidth: 2,
                    glowBorderSpeed: 2.2,
                  },
                })
              }
              title="Toggle animated glowing border"
              className={`px-2 py-1 rounded-lg text-[10px] font-semibold whitespace-nowrap cursor-pointer transition ${
                isGlowBorder
                  ? 'bg-cyan-500/35 text-cyan-100 border border-cyan-400/50'
                  : 'bg-white/5 text-slate-200 hover:bg-cyan-500/20'
              }`}
            >
              Glow Border
            </button>
            <button
              type="button"
              onClick={() =>
                patchEl({
                  style: {
                    ...qEl.style,
                    dropShadowEnabled: !isDropShadow,
                    dropShadowColor: '#000000',
                    dropShadowOpacity: 0.55,
                    dropShadowX: 0,
                    dropShadowY: 16,
                    dropShadowBlur: 32,
                    dropShadowSpread: -4,
                  },
                })
              }
              title="Toggle realistic drop shadow"
              className={`px-2 py-1 rounded-lg text-[10px] font-semibold whitespace-nowrap cursor-pointer transition ${
                isDropShadow
                  ? 'bg-indigo-500/35 text-indigo-100 border border-indigo-400/50'
                  : 'bg-white/5 text-slate-200 hover:bg-indigo-500/20'
              }`}
            >
              Shadow
            </button>
            <button
              type="button"
              onClick={() =>
                patchEl({
                  style: {
                    ...qEl.style,
                    glassmorphism: !isGlass,
                    backdropBlur: !isGlass ? 16 : 0,
                  },
                })
              }
              title="Toggle glass blur surface"
              className={`px-2 py-1 rounded-lg text-[10px] font-semibold whitespace-nowrap cursor-pointer transition ${
                isGlass
                  ? 'bg-sky-500/35 text-sky-100 border border-sky-400/50'
                  : 'bg-white/5 text-slate-200 hover:bg-sky-500/20'
              }`}
            >
              Glass
            </button>
            <button
              type="button"
              onClick={() =>
                patchEl({
                  animation: {
                    ...qEl.animation,
                    entrance: isNeonPulse ? 'none' : 'neonPulse',
                    iterationCount: isNeonPulse ? '1' : 'infinite',
                    duration: 2.0,
                  },
                })
              }
              title="Toggle neon pulse animation"
              className={`px-2 py-1 rounded-lg text-[10px] font-semibold whitespace-nowrap cursor-pointer transition ${
                isNeonPulse
                  ? 'bg-fuchsia-500/35 text-fuchsia-100 border border-fuchsia-400/50'
                  : 'bg-white/5 text-slate-200 hover:bg-fuchsia-500/20'
              }`}
            >
              Neon
            </button>
            <button
              type="button"
              onClick={() =>
                patchEl({
                  animation: {
                    ...qEl.animation,
                    entrance: isBounce ? 'none' : 'bounce',
                    iterationCount: '1',
                    duration: 0.9,
                  },
                })
              }
              title="Apply bounce animation"
              className={`px-2 py-1 rounded-lg text-[10px] font-semibold whitespace-nowrap cursor-pointer transition ${
                isBounce
                  ? 'bg-amber-500/35 text-amber-100 border border-amber-400/50'
                  : 'bg-white/5 text-slate-200 hover:bg-amber-500/20'
              }`}
            >
              Bounce
            </button>
            <button
              type="button"
              onClick={() =>
                patchEl({
                  animation: {
                    ...qEl.animation,
                    entrance: isFloat ? 'none' : 'float',
                    iterationCount: isFloat ? '1' : 'infinite',
                    duration: 2.6,
                  },
                })
              }
              title="Toggle smooth floating animation"
              className={`px-2 py-1 rounded-lg text-[10px] font-semibold whitespace-nowrap cursor-pointer transition ${
                isFloat
                  ? 'bg-emerald-500/35 text-emerald-100 border border-emerald-400/50'
                  : 'bg-white/5 text-slate-200 hover:bg-emerald-500/20'
              }`}
            >
              Float
            </button>
            <button
              type="button"
              onClick={() =>
                patchEl({
                  style: {
                    ...qEl.style,
                    hoverScaleEnabled: false,
                    glowBorderEnabled: false,
                    glowBorderAnimated: false,
                    dropShadowEnabled: false,
                    glassmorphism: false,
                    backdropBlur: 0,
                  },
                  animation: {
                    ...qEl.animation,
                    entrance: 'none',
                    hover: 'none',
                    fxEffect: 'none',
                    iterationCount: '1',
                  },
                })
              }
              title="Reset quick effects"
              className="px-2 py-1 rounded-lg text-[10px] font-semibold text-slate-300 bg-white/5 hover:bg-white/15 whitespace-nowrap cursor-pointer"
            >
              Reset FX
            </button>
            <div className="w-px h-4 bg-white/10 mx-0.5" />
            <button
              type="button"
              onClick={() => onDuplicateElement(qFrame.id, qEl.id)}
              title="Duplicate layer"
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => patchEl({ locked: !qEl.locked })}
              title={qEl.locked ? 'Unlock layer' : 'Lock layer'}
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              {qEl.locked ? <Lock className="w-3.5 h-3.5 text-amber-300" /> : <Unlock className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => onDeleteElement(qFrame.id, qEl.id)}
              title="Delete layer"
              className="p-1.5 rounded-lg text-rose-300 hover:text-rose-200 hover:bg-rose-500/20 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })()}

      {/* Ctrl+Alt Floating Responsive Device Switcher HUD */}
      {responsiveHudOpen && (
        <div
          onMouseDown={(e) => e.stopPropagation()}
          className="absolute top-16 left-1/2 -translate-x-1/2 z-40 w-[min(560px,calc(100%-2rem))] rounded-2xl bg-[#0B1124]/96 border border-cyan-400/40 shadow-[0_24px_70px_rgba(0,0,0,0.85)] backdrop-blur-xl p-3.5 text-xs text-slate-200"
        >
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/10">
            <div className="flex items-center gap-2">
              <ArrowLeftRight className="w-4 h-4 text-cyan-300" />
              <span className="font-bold text-white text-[13px]">
                Responsive Viewport Converter
              </span>
              <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/30 text-[10px] font-mono text-cyan-200">
                Ctrl+Alt + M / T / L / D
              </span>
            </div>
            <button
              type="button"
              onClick={() => onResponsiveHudOpenChange(false)}
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Scope & Mobile Scroll Mode Selectors */}
          <div className="flex flex-wrap items-center justify-between gap-2 mt-2.5">
            <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[#070B17] border border-white/10">
              {(
                [
                  { id: 'frame', label: 'Frame' },
                  { id: 'page', label: 'Page' },
                  { id: 'project', label: 'Total Project' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setReflowScope(opt.id)}
                  className={`px-2 py-1 rounded-md text-[10px] font-semibold transition-colors ${
                    reflowScope === opt.id
                      ? 'bg-violet-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[#070B17] border border-cyan-400/25">
              <button
                type="button"
                onClick={() => setMobileReflowMode('standard-scroll')}
                className={`px-2 py-1 rounded-md text-[10px] font-semibold transition-colors ${
                  mobileReflowMode === 'standard-scroll'
                    ? 'bg-cyan-500/30 text-cyan-100'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                390×844 Scroll
              </button>
              <button
                type="button"
                onClick={() => setMobileReflowMode('tall-canvas')}
                className={`px-2 py-1 rounded-md text-[10px] font-semibold transition-colors ${
                  mobileReflowMode === 'tall-canvas'
                    ? 'bg-cyan-500/30 text-cyan-100'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Tall Canvas
              </button>
            </div>
          </div>

          {/* 4 Responsive Target Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3">
            {(
              [
                { id: 'mobile', label: 'Mobile', dims: mobileReflowMode === 'standard-scroll' ? '390 × 844 (Scroll)' : '390 × Tall', keyHint: 'M', Icon: Smartphone },
                { id: 'tablet', label: 'Tablet', dims: '768 × 1024', keyHint: 'T', Icon: Tablet },
                { id: 'laptop', label: 'Laptop', dims: '1280 × 760', keyHint: 'L', Icon: Laptop },
                { id: 'desktop', label: 'Desktop', dims: '1440 × 900', keyHint: 'D', Icon: Monitor },
              ] as {
                id: DeviceType;
                label: string;
                dims: string;
                keyHint: string;
                Icon: React.ComponentType<{ className?: string }>;
              }[]
            ).map(({ id, label, dims, keyHint, Icon }) => {
              const isCurrent = activeDevice === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    onReflowDevice(id, reflowScope, mobileReflowMode);
                    onResponsiveHudOpenChange(false);
                  }}
                  className={`p-2.5 rounded-xl border text-left transition-all flex flex-col gap-1.5 ${
                    isCurrent
                      ? 'bg-violet-600/25 border-violet-400 text-white shadow-[0_0_20px_rgba(124,58,237,0.35)]'
                      : 'bg-[#111932] border-white/10 hover:border-cyan-400/60 hover:bg-[#162142] text-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <Icon className="w-4 h-4 text-cyan-300" />
                    <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-black/35 text-slate-300">
                      Ctrl+Alt+{keyHint}
                    </span>
                  </div>
                  <div className="font-bold text-xs text-white">{label}</div>
                  <div className="text-[10px] font-mono text-slate-400">{dims}</div>
                </button>
              );
            })}
          </div>

          {/* Studio Power Actions */}
          {activeFrame && (
            <div className="mt-3 pt-2.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  onClonePairedDevice(activeFrame.id);
                  onResponsiveHudOpenChange(false);
                }}
                className="flex-1 py-1.5 px-2.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/35 text-cyan-200 font-semibold text-[11px] flex items-center justify-center gap-1.5"
              >
                <Columns2 className="w-3.5 h-3.5" />
                <span>
                  Add Paired {activeDevice === 'mobile' ? 'Desktop' : 'Mobile'} Side-by-Side
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onAutoPolishFrame(activeFrame.id);
                  onResponsiveHudOpenChange(false);
                }}
                className="py-1.5 px-3 rounded-lg bg-violet-600/20 hover:bg-violet-600/35 border border-violet-400/35 text-violet-200 font-semibold text-[11px] flex items-center justify-center gap-1.5"
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>Auto-Polish Layout</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Infinite Viewport with Smooth Page Transitions */}
      <div
        ref={viewportRef}
        onMouseDown={handleCanvasMouseDown}
        onWheel={handleWheel}
        onContextMenu={(e) => {
          e.preventDefault();
          const targetFrameId = selectedFrameId || page.frames[0]?.id;
          if (!targetFrameId) return;
          setContextMenu({
            kind: 'frame',
            x: e.clientX,
            y: e.clientY,
            frameId: targetFrameId,
          });
        }}
        className={`w-full h-full relative overflow-hidden ${showGrid ? 'canvas-dot-grid' : ''} ${
          spacePressed || dragState?.kind === 'pan' ? 'cursor-grabbing' : 'cursor-default'
        }`}
        style={{
          backgroundPosition: `${pan.x}px ${pan.y}px`,
        }}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={page.id}
            initial={transitionVariants.initial}
            animate={transitionVariants.animate}
            exit={transitionVariants.exit}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="w-full h-full relative pointer-events-none"
          >
            <div
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                transformOrigin: '0 0',
              }}
              className="absolute inset-0 pointer-events-none"
            >
              {/* Frames */}
              {filteredFrames.map((frame: DesignFrame) => {
                const isFrameSelected = selectedFrameId === frame.id && !selectedElementId;
                const isPhone =
                  frame.device === 'mobile' || frame.device === 'iphone' || frame.device === 'android';
                const frameContentH = Math.max(
                  frame.height,
                  frame.scrollContentHeight || 0,
                  frame.elements.reduce((acc: number, el: DesignElement) => Math.max(acc, el.y + el.height + 36), frame.height)
                );
                const maxFrameScroll = Math.max(0, frameContentH - frame.height);
                const currentFrameScroll = Math.min(maxFrameScroll, frameScrollMap[frame.id] || 0);

                const frameBgStyle: React.CSSProperties =
                  frame.backgroundType === 'gradient'
                    ? { background: frame.gradient }
                    : frame.backgroundType === 'image' && frame.backgroundImage
                      ? {
                          backgroundImage: `url(${frame.backgroundImage})`,
                          backgroundSize: 'cover',
                          backgroundPosition: 'center',
                        }
                      : { backgroundColor: frame.backgroundColor };

                return (
                  <div
                    key={frame.id}
                    style={{
                      left: frame.x,
                      top: frame.y,
                      width: frame.width,
                      height: frame.height,
                    }}
                    className="absolute pointer-events-auto"
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.dataTransfer.dropEffect = 'copy';
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDropTargetElId(null);
                      const pt = clientToCanvas(e.clientX, e.clientY);
                      const dropX = snap(Math.max(12, pt.x - frame.x - 80));
                      const dropY = snap(Math.max(12, pt.y - frame.y - 24));

                      // 1. External OS Images dragged straight onto canvas
                      const droppedFiles = Array.from(e.dataTransfer.files || []).filter(
                        (f) => f.type.startsWith('image/') || /\.(png|jpe?g|webp|svg|gif)$/i.test(f.name)
                      );
                      if (droppedFiles.length > 0) {
                        droppedFiles.forEach((file, idx) => {
                          const reader = new FileReader();
                          reader.onload = () => {
                            const dataUrl = String(reader.result || '');
                            if (!dataUrl) return;
                            onUpdateFrame(frame.id, {
                              elements: [
                                ...frame.elements,
                                {
                                  id: `el_img_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 5)}`,
                                  type: 'image',
                                  name: file.name.replace(/\.[^.]+$/, '') || 'Dropped Image',
                                  x: dropX + idx * 18,
                                  y: dropY + idx * 18,
                                  width: 240,
                                  height: 180,
                                  rotation: 0,
                                  opacity: 1,
                                  visible: true,
                                  locked: false,
                                  zIndex: frame.elements.length + 1 + idx,
                                  style: {
                                    fillType: 'none',
                                    backgroundColor: 'transparent',
                                    gradient: 'linear-gradient(135deg,#6D4AFF,#22D3EE)',
                                    borderColor: 'transparent',
                                    borderWidth: 0,
                                    borderStyle: 'solid',
                                    borderRadius: 12,
                                    useIndividualRadius: false,
                                    corners: { tl: 12, tr: 12, bl: 12, br: 12 },
                                    shadow: 'none',
                                    innerShadow: 'none',
                                    blur: 0,
                                    backdropBlur: 0,
                                    glassmorphism: false,
                                    neumorphism: false,
                                    blendMode: 'normal',
                                    padding: 0,
                                    fontFamily: 'Plus Jakarta Sans',
                                    fontSize: 14,
                                    fontWeight: 500,
                                    textAlign: 'left',
                                    lineHeight: 1.4,
                                    letterSpacing: 0,
                                    color: '#ffffff',
                                    textDecoration: 'none',
                                    imageObjectFit: 'cover',
                                  },
                                  props: { imageSrc: dataUrl, text: '' },
                                  animation: {
                                    entrance: 'none',
                                    hover: 'none',
                                    duration: 0.6,
                                    delay: 0,
                                    easing: 'ease-out',
                                    iterationCount: '1',
                                  },
                                },
                              ],
                            });
                          };
                          reader.readAsDataURL(file);
                        });
                        return;
                      }

                      // 2. Dragged Text Preset (500+ fonts / 3D / Glow / Tamil)
                      const textPresetRaw = e.dataTransfer.getData('application/designx-text-preset');
                      if (textPresetRaw && onDropTextPreset) {
                        try {
                          const parsed = JSON.parse(textPresetRaw) as {
                            text: string;
                            name: string;
                            width: number;
                            height: number;
                            stylePatch: Partial<DesignElement['style']>;
                            propsPatch?: Record<string, unknown>;
                          };
                          onDropTextPreset(frame.id, parsed, dropX, dropY);
                          return;
                        } catch {
                          // fall through to element drag
                        }
                      }

                      // 3. Dragged Custom Element (Social Card, Studio Kit, Outline Shape, Icon, Imported Lib)
                      const customElRaw = e.dataTransfer.getData('application/designx-custom-element');
                      if (customElRaw) {
                        try {
                          const parsed = JSON.parse(customElRaw) as Partial<DesignElement>;
                          if (parsed && parsed.type) {
                            const newEl: DesignElement = {
                              id: uid('el'),
                              type: parsed.type,
                              name: parsed.name || 'Dropped Component',
                              x: dropX,
                              y: dropY,
                              width: parsed.width || 160,
                              height: parsed.height || 100,
                              rotation: parsed.rotation || 0,
                              opacity: parsed.opacity ?? 1,
                              visible: true,
                              locked: false,
                              zIndex: frame.elements.length + 1,
                              style: parsed.style ? { ...createDefaultStyle(), ...parsed.style } : createDefaultStyle(),
                              props: parsed.props ? { ...parsed.props } : {},
                              animation: parsed.animation || {
                                entrance: 'fadeIn',
                                hover: 'none',
                                duration: 0.45,
                                delay: 0,
                                easing: 'ease-out',
                                iterationCount: '1',
                              },
                            };
                            onUpdateFrame(frame.id, { elements: [...frame.elements, newEl] }, true);
                            onSelectElement(frame.id, newEl.id);
                            onNotify?.(`Dropped "${newEl.name}" onto frame`);
                            return;
                          }
                        } catch {
                          // fall through to element drag
                        }
                      }

                      // 4. Dragged Frame Color / Gradient dropped onto empty frame background
                      const frameColorRaw = e.dataTransfer.getData('application/designx-color');
                      if (frameColorRaw) {
                        try {
                          const parsed = JSON.parse(frameColorRaw) as { value?: string; name?: string };
                          const val = parsed.value || frameColorRaw;
                          const isGrad = /gradient\(/i.test(val);
                          onUpdateFrame(
                            frame.id,
                            {
                              backgroundType: isGrad ? 'gradient' : 'solid',
                              ...(isGrad ? { gradient: val } : { backgroundColor: val }),
                            },
                            true
                          );
                          onNotify?.(`Applied ${parsed.name || 'color'} to frame background`);
                          return;
                        } catch {
                          // fall through
                        }
                      }

                      // 4b. Dragged Glassmorphism / Template Theme dropped onto frame
                      const themeRaw = e.dataTransfer.getData('application/designx-template-theme');
                      if (themeRaw) {
                        try {
                          const theme = JSON.parse(themeRaw) as ThemePreset;
                          if (theme.fontFamily) ensureGoogleFontLoaded(theme.fontFamily);
                          if (onApplyThemePreset) {
                            onSelectFrame(frame.id);
                            onApplyThemePreset(theme);
                          } else {
                            onUpdateFrame(
                              frame.id,
                              {
                                backgroundType: 'gradient',
                                gradient: theme.frameGradient,
                                backgroundColor: theme.bg1,
                                borderRadius: theme.borderRadius,
                              },
                              true
                            );
                          }
                          onNotify?.(`Applied "${theme.name}" template to frame!`);
                          return;
                        } catch {
                          // fall through
                        }
                      }

                      // 5. Internal Component / Element drag
                      const elType = e.dataTransfer.getData('application/designx-element') as ElementType;
                      if (!elType) return;
                      onDropNewElement(frame.id, elType, dropX, dropY);
                    }}
                  >
                    {/* Frame Title Header */}
                    <div
                      onMouseDown={(e) => {
                        e.stopPropagation();
                        onSelectFrame(frame.id);
                        onSelectConnection(null);
                        if (frame.locked) return;
                        setDragState({
                          kind: 'move-frame',
                          frameId: frame.id,
                          startX: e.clientX,
                          startY: e.clientY,
                          origX: frame.x,
                          origY: frame.y,
                        });
                      }}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        onSelectFrame(frame.id);
                        onSelectConnection(null);
                        setContextMenu({
                          kind: 'frame',
                          x: e.clientX,
                          y: e.clientY,
                          frameId: frame.id,
                        });
                      }}
                      className="absolute -top-9 left-0 right-0 flex items-center justify-between gap-2 px-1 cursor-move"
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className={`px-2.5 py-1 rounded-lg text-xs font-semibold truncate transition-colors ${
                            selectedFrameId === frame.id
                              ? 'bg-violet-600 text-white shadow-[0_0_16px_rgba(109,74,255,0.45)]'
                              : 'bg-[#151C32] text-slate-300 border border-white/10'
                          }`}
                        >
                          {frame.name}
                        </span>
                        <button
                          type="button"
                          onMouseDown={(e) => e.stopPropagation()}
                          onClick={(e) => {
                            e.stopPropagation();
                            const nextMode =
                              frame.siteMode === 'single-page' ? 'multi-page' : 'single-page';
                            onUpdateFrame(
                              frame.id,
                              {
                                siteMode: nextMode,
                                clipContent: true,
                                scrollContentHeight:
                                  nextMode === 'single-page'
                                    ? Math.max(frame.scrollContentHeight || frame.height, frame.height + 640)
                                    : frame.scrollContentHeight,
                              },
                              true
                            );
                          }}
                          title="Switch between Single-Page Full Scroll Website and Multi-Page Screen"
                          className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border whitespace-nowrap transition-colors ${
                            frame.siteMode === 'single-page'
                              ? 'bg-emerald-500/20 border-emerald-400/45 text-emerald-200'
                              : 'bg-[#13192D] border-white/10 text-slate-300 hover:border-cyan-400/40'
                          }`}
                        >
                          {frame.siteMode === 'single-page' ? 'Single Page' : 'Multi Page'}
                        </button>
                        <span className="text-[11px] font-mono tabular-nums text-slate-500 whitespace-nowrap">
                          {frame.width} × {frame.height}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            exportFrameRaster(frame, 'png', 3);
                          }}
                          title="Export High-Res PNG (3x)"
                          className="px-1.5 py-0.5 rounded bg-[#13192D] text-[10px] font-semibold text-cyan-300 hover:bg-cyan-500/20 border border-cyan-400/25 flex items-center gap-0.5"
                        >
                          <Download className="w-2.5 h-2.5" />
                          <span>PNG</span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            downloadFrameSVG(frame);
                          }}
                          title="Export Vector SVG"
                          className="px-1.5 py-0.5 rounded bg-[#13192D] text-[10px] font-semibold text-violet-300 hover:bg-violet-500/20 border border-violet-400/25 flex items-center gap-0.5"
                        >
                          <FileCode2 className="w-2.5 h-2.5" />
                          <span>SVG</span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onUpdateFrame(frame.id, { locked: !frame.locked }, true);
                          }}
                          title={frame.locked ? 'Unlock frame' : 'Lock frame'}
                          className="p-1 rounded bg-[#13192D] text-slate-400 hover:text-white border border-white/10"
                        >
                          {frame.locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDuplicateFrame(frame.id);
                          }}
                          title="Duplicate frame"
                          className="p-1 rounded bg-[#13192D] text-slate-400 hover:text-white border border-white/10"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                        {page.frames.length > 1 && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              triggerCanvasDeleteWithAnim(`frame:${frame.id}`, () =>
                                onDeleteFrame(frame.id)
                              );
                            }}
                            title="Delete frame"
                            className={`p-1 rounded bg-[#13192D] text-slate-400 hover:text-rose-400 border border-white/10 transition-all duration-200 ${
                              exitingDeleteId === `frame:${frame.id}`
                                ? 'scale-50 opacity-0 -rotate-12'
                                : 'scale-100'
                            }`}
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Frame Artboard Body */}
                    <div
                      data-frame-artboard="true"
                      onMouseDown={(e) => {
                        e.stopPropagation();
                        onSelectFrame(frame.id);
                        onSelectConnection(null);
                        setContextMenu(null);
                        setEditingTextId(null);
                        if (animLineToolActive && e.button === 0 && !spacePressed) {
                          const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                          const scrollOffset = frameScrollMap[frame.id] || 0;
                          const localX = Math.round((e.clientX - rect.left) / zoom);
                          const localY = Math.round((e.clientY - rect.top) / zoom + scrollOffset);
                          setDragState({
                            kind: 'draw-motion-path',
                            frameId: frame.id,
                            points: [{ x: localX, y: localY }],
                            targetElementId: selectedFrameId === frame.id ? selectedElementId : null,
                          });
                          return;
                        }
                        if (e.button === 0 && !spacePressed && !(page.importedCode && frame.liveCodePreview)) {
                          const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                          const localX = (e.clientX - rect.left) / zoom;
                          const localY = (e.clientY - rect.top) / zoom;
                          setDragState({
                            kind: 'marquee',
                            frameId: frame.id,
                            startX: localX,
                            startY: localY,
                            currX: localX,
                            currY: localY,
                            originClientX: e.clientX,
                            originClientY: e.clientY,
                          });
                        }
                      }}
                      onWheel={(e) => {
                        if (e.ctrlKey || e.metaKey) return;
                        if (
                          selectedFrameId === frame.id &&
                          (maxFrameScroll > 0 || frame.siteMode === 'single-page')
                        ) {
                          e.stopPropagation();
                          if (maxFrameScroll > 0) {
                            setFrameScrollMap((prev) => ({
                              ...prev,
                              [frame.id]: Math.max(
                                0,
                                Math.min(maxFrameScroll, (prev[frame.id] || 0) + e.deltaY)
                              ),
                            }));
                          }
                        }
                      }}
                      onTouchStart={(e) => {
                        if (
                          e.touches.length === 2 &&
                          selectedFrameId === frame.id &&
                          maxFrameScroll > 0
                        ) {
                          const avgY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
                          frameTouchRef.current = { frameId: frame.id, lastY: avgY };
                        }
                      }}
                      onTouchMove={(e) => {
                        const touchRef = frameTouchRef.current;
                        if (
                          e.touches.length === 2 &&
                          touchRef?.frameId === frame.id &&
                          selectedFrameId === frame.id &&
                          maxFrameScroll > 0
                        ) {
                          e.stopPropagation();
                          const avgY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
                          const deltaY = touchRef.lastY - avgY;
                          touchRef.lastY = avgY;
                          setFrameScrollMap((prev) => ({
                            ...prev,
                            [frame.id]: Math.max(
                              0,
                              Math.min(maxFrameScroll, (prev[frame.id] || 0) + deltaY)
                            ),
                          }));
                        }
                      }}
                      onTouchEnd={(e) => {
                        if (e.touches.length < 2 && frameTouchRef.current?.frameId === frame.id) {
                          frameTouchRef.current = null;
                        }
                      }}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        onSelectFrame(frame.id);
                        onSelectConnection(null);
                        setContextMenu({
                          kind: 'frame',
                          x: e.clientX,
                          y: e.clientY,
                          frameId: frame.id,
                        });
                      }}
                      style={{
                        borderRadius: `${frame.borderRadius}px`,
                        overflow: frame.clipContent || maxFrameScroll > 0 ? 'hidden' : 'visible',
                        cursor: animLineToolActive ? 'crosshair' : undefined,
                      }}
                      className={`relative w-full h-full transition-all duration-300 ease-out hover:scale-[1.012] hover:shadow-[0_32px_90px_rgba(34,211,238,0.25)] ${
                        selectedConn?.toFrameId === frame.id
                          ? 'ring-2 ring-fuchsia-400 shadow-[0_0_46px_rgba(232,121,249,0.75)]'
                          : animLineToolActive
                            ? 'ring-2 ring-cyan-400 shadow-[0_0_46px_rgba(34,211,238,0.4)]'
                            : isFrameSelected
                              ? 'ring-2 ring-violet-500 shadow-[0_0_50px_rgba(109,74,255,0.28)]'
                              : 'ring-1 ring-white/15 shadow-[0_24px_70px_rgba(0,0,0,0.65)]'
                      }`}
                    >
                      {/* Link Target Beacon when a Connection Link Line points here */}
                      {selectedConn?.toFrameId === frame.id && (
                        <div className="absolute top-3 right-3 z-40 px-2.5 py-1 rounded-lg bg-fuchsia-600/95 border border-fuchsia-300 text-[10px] font-extrabold text-white shadow-[0_0_20px_rgba(232,121,249,0.9)] pointer-events-none">
                          LINK TARGET → {frame.name}
                        </div>
                      )}
                      {/* Background Layer */}
                      <div
                        style={{
                          ...frameBgStyle,
                          opacity: frame.backgroundOpacity,
                          filter: frame.backgroundBlur > 0 ? `blur(${frame.backgroundBlur}px)` : undefined,
                        }}
                        className={`absolute inset-0 pointer-events-none ${
                          frame.animatedBackground ? 'dx-bg-animated' : ''
                        }`}
                      />

                      {/* Video Background Layer */}
                      {frame.backgroundType === 'video' && frame.backgroundVideo && (
                        <video
                          src={frame.backgroundVideo}
                          autoPlay
                          muted
                          loop
                          playsInline
                          style={{
                            opacity: frame.backgroundOpacity,
                            filter: frame.backgroundBlur > 0 ? `blur(${frame.backgroundBlur}px)` : undefined,
                          }}
                          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                        />
                      )}

                      {/* Color Overlay Layer */}
                      {frame.overlayOpacity > 0 && (
                        <div
                          style={{
                            backgroundColor: frame.overlayColor,
                            opacity: frame.overlayOpacity,
                          }}
                          className="absolute inset-0 pointer-events-none"
                        />
                      )}

                      {/* Smart Snapping Guide Lines & Live Distance Badges */}
                      {guides && guides.frameId === frame.id && (
                        <div className="absolute inset-0 pointer-events-none z-50">
                          {guides.xLines.map((gx, i) => (
                            <div
                              key={`gx-${i}`}
                              style={{ left: gx }}
                              className="absolute top-0 bottom-0 w-px border-l border-dashed border-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.85)]"
                            />
                          ))}
                          {guides.yLines.map((gy, i) => (
                            <div
                              key={`gy-${i}`}
                              style={{ top: gy }}
                              className="absolute left-0 right-0 h-px border-t border-dashed border-fuchsia-400 shadow-[0_0_8px_rgba(232,121,249,0.85)]"
                            />
                          ))}
                          {guides.distX && (
                            <div
                              style={{
                                left: guides.distX.from,
                                top: guides.distX.y,
                                width: Math.max(1, guides.distX.to - guides.distX.from),
                              }}
                              className="absolute h-px bg-amber-400 flex items-center justify-center"
                            >
                              <span className="px-1 py-0.5 rounded bg-amber-500 text-[9px] font-mono font-bold text-slate-950 -translate-y-2.5 shadow">
                                {guides.distX.value}px
                              </span>
                            </div>
                          )}
                          {guides.distY && (
                            <div
                              style={{
                                left: guides.distY.x,
                                top: guides.distY.from,
                                height: Math.max(1, guides.distY.to - guides.distY.from),
                              }}
                              className="absolute w-px bg-amber-400 flex items-center justify-center"
                            >
                              <span className="px-1 py-0.5 rounded bg-amber-500 text-[9px] font-mono font-bold text-slate-950 translate-x-2 shadow">
                                {guides.distY.value}px
                              </span>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Subtle Mobile Status Bar Chrome (hide on live web/React apps so navbar isn't covered) */}
                      {isPhone && !(page.importedCode && frame.liveCodePreview) && (
                        <div className="absolute top-0 inset-x-0 h-9 px-6 flex items-center justify-between text-[11px] font-semibold text-white/80 pointer-events-none z-10">
                          <span className="tabular-nums">9:41</span>
                          <div className="w-20 h-4 rounded-full bg-black/70 border border-white/10" />
                          <div className="flex items-center gap-1.5 text-[10px]">
                            <span>5G</span>
                            <div className="w-5 h-2.5 rounded-sm border border-white/60 p-0.5">
                              <div className="w-full h-full bg-white rounded-[1px]" />
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Live Imported React / HTML Application — Google IDX Preview & Local Server */}
                      {page.importedCode && frame.liveCodePreview && (
                        <div
                          className="absolute inset-0 z-10"
                          style={{ backgroundColor: frame.backgroundColor || '#FFFFFF' }}
                        >
                          <IdxWebPreviewFrame
                            importedCode={page.importedCode}
                            title={`IDX Preview · ${page.importedCode.projectName} (${frame.device})`}
                            compact={frame.width <= 520}
                            interactive={!Boolean(liveCanvasOverlayEdit[frame.id] || spacePressed)}
                            liveEditActive={Boolean(liveLinkEditActive)}
                            overlayEditActive={Boolean(liveCanvasOverlayEdit[frame.id])}
                            onToggleLiveEdit={onToggleLiveLinkEdit}
                            onToggleOverlayEdit={() =>
                              setLiveCanvasOverlayEdit((prev) => ({
                                ...prev,
                                [frame.id]: !prev[frame.id],
                              }))
                            }
                            onOpenCodeFile={onEditRunningFile}
                            onClearViewingFile={onClearViewingFile}
                            onUpdateImportedMeta={onUpdateImportedMeta}
                            iframeRefCallback={(el: HTMLIFrameElement | null) => {
                              liveIframeRefs.current[frame.id] = el;
                            }}
                          />
                        </div>
                      )}

                      {/* Desktop Drag Marquee Selection Box */}
                      {dragState?.kind === 'marquee' && dragState.frameId === frame.id && (
                        <div
                          className="pointer-events-none absolute z-50 border border-cyan-400 bg-cyan-400/15 rounded-sm"
                          style={{
                            left: Math.min(dragState.startX, dragState.currX),
                            top: Math.min(dragState.startY, dragState.currY),
                            width: Math.abs(dragState.currX - dragState.startX),
                            height: Math.abs(dragState.currY - dragState.startY),
                          }}
                        />
                      )}

                      {/* Elements Layer */}
                      <div
                        className={`relative w-full h-full transition-transform duration-75 ease-out ${
                          page.importedCode && frame.liveCodePreview && !liveCanvasOverlayEdit[frame.id]
                            ? 'pointer-events-none z-20'
                            : 'z-20'
                        }`}
                        style={
                          frame.autoLayout.enabled
                            ? {
                                display: frame.autoLayout.mode === 'grid' ? 'grid' : 'flex',
                                flexDirection: frame.autoLayout.mode === 'flex-row' ? 'row' : 'column',
                                gridTemplateColumns:
                                  frame.autoLayout.mode === 'grid'
                                    ? `repeat(${frame.autoLayout.gridColumns || 2}, minmax(0, 1fr))`
                                    : undefined,
                                gap: `${frame.autoLayout.gap}px`,
                                padding: `${frame.autoLayout.paddingY}px ${frame.autoLayout.paddingX}px`,
                                alignItems: frame.autoLayout.align,
                                justifyContent:
                                  frame.autoLayout.justify === 'between'
                                    ? 'space-between'
                                    : frame.autoLayout.justify,
                                overflowY: 'auto',
                              }
                            : maxFrameScroll > 0
                              ? { transform: `translateY(-${currentFrameScroll}px)` }
                              : undefined
                        }
                      >
                        {[...frame.elements]
                          .filter((el) => el.visible)
                          .sort((a, b) => a.zIndex - b.zIndex)
                          .map((el) => {
                            const isPrimarySelected =
                              selectedFrameId === frame.id && selectedElementId === el.id;
                            const isMultiSelected =
                              selectedFrameId === frame.id && selectedElementIds.includes(el.id);
                            const isSelected = isPrimarySelected || isMultiSelected;
                            const showConnectHandle =
                              workspaceMode === 'prototype' || isPrimarySelected;

                            const mp = el.animation.motionPath;
                            const isMovingThisEl =
                              dragState?.kind === 'move-el' && dragState.elementId === el.id;
                            const mpSample =
                              !animLineToolActive &&
                              !isMovingThisEl &&
                              mp?.enabled &&
                              mp.points.length >= 2
                                ? evaluateMotionPathAtTime(mp, motionElapsedSec)
                                : null;
                            const renderX = mpSample ? Math.round(mpSample.x - el.width / 2) : el.x;
                            const renderY = mpSample ? Math.round(mpSample.y - el.height / 2) : el.y;
                            const renderHidden = mpSample ? !mpSample.visible : false;
                            const renderRotation =
                              (el.rotation || 0) +
                              (mpSample && (mp?.orientAlongPath || mp?.rotateAlongPath) ? mpSample.angleDeg : 0);
                            const clipBox = mp?.clipToBoxId
                              ? frame.elements.find((b) => b.id === mp.clipToBoxId)
                              : undefined;

                            const elNode = (
                              <div
                                key={clipBox ? undefined : el.id}
                                onMouseDown={(e) => {
                                  if (animLineToolActive && e.button === 0 && !spacePressed) {
                                    // Let frame artboard start drawing a motion line starting from this element!
                                    const frameBody = e.currentTarget.closest('[data-frame-artboard="true"]');
                                    if (frameBody) {
                                      e.stopPropagation();
                                      const rect = frameBody.getBoundingClientRect();
                                      const scrollOffset = frameScrollMap[frame.id] || 0;
                                      const localX = Math.round((e.clientX - rect.left) / zoom);
                                      const localY = Math.round((e.clientY - rect.top) / zoom + scrollOffset);
                                      onSelectElement(frame.id, el.id);
                                      setDragState({
                                        kind: 'draw-motion-path',
                                        frameId: frame.id,
                                        points: [{ x: localX, y: localY }],
                                        targetElementId: el.props.clipChildren ? null : el.id,
                                      });
                                    }
                                    return;
                                  }
                                  e.stopPropagation();
                                  setContextMenu(null);
                                  onSelectElement(frame.id, el.id, e.shiftKey);
                                  onSelectConnection(null);
                                  if (
                                    el.locked ||
                                    frame.locked ||
                                    frame.autoLayout.enabled ||
                                    editingTextId === el.id ||
                                    e.shiftKey
                                  ) {
                                    return;
                                  }
                                  setDragState({
                                    kind: 'move-el',
                                    frameId: frame.id,
                                    elementId: el.id,
                                    startX: e.clientX,
                                    startY: e.clientY,
                                    origX: el.x,
                                    origY: el.y,
                                  });
                                }}
                                onDoubleClick={(e) => {
                                  e.stopPropagation();
                                  if (el.type === 'text' || el.type === 'button') {
                                    setEditingTextId(el.id);
                                  }
                                }}
                                onContextMenu={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  onSelectElement(frame.id, el.id);
                                  setContextMenu({
                                    kind: 'element',
                                    x: e.clientX,
                                    y: e.clientY,
                                    frameId: frame.id,
                                    elementId: el.id,
                                  });
                                }}
                                style={
                                  frame.autoLayout.enabled
                                    ? {
                                        position: 'relative',
                                        width: '100%',
                                        minHeight: el.height,
                                        opacity: renderHidden ? 0 : el.opacity,
                                        transform: renderRotation ? `rotate(${renderRotation.toFixed(1)}deg)` : undefined,
                                        zIndex: el.zIndex,
                                      }
                                    : {
                                        position: 'absolute',
                                        left: clipBox ? renderX - clipBox.x : renderX,
                                        top: clipBox ? renderY - clipBox.y : renderY,
                                        width: el.width,
                                        height: el.height,
                                        opacity: renderHidden ? 0 : el.opacity,
                                        transform: renderRotation ? `rotate(${renderRotation.toFixed(1)}deg)` : undefined,
                                        zIndex: el.zIndex,
                                        pointerEvents: clipBox ? 'auto' : undefined,
                                      }
                                }
                                onDragOver={(e) => {
                                  const types = Array.from(e.dataTransfer.types || []);
                                  if (
                                    types.includes('application/designx-color') ||
                                    types.includes('application/designx-effect') ||
                                    types.includes('application/designx-animation') ||
                                    types.includes('application/designx-sound') ||
                                    types.includes('application/designx-template-theme') ||
                                    types.includes('application/designx-layout-template') ||
                                    types.includes('Files')
                                  ) {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    e.dataTransfer.dropEffect = 'copy';
                                    if (dropTargetElId !== el.id) setDropTargetElId(el.id);
                                  }
                                }}
                                onDragLeave={() => {
                                  if (dropTargetElId === el.id) setDropTargetElId(null);
                                }}
                                onDrop={(e) => {
                                  const colorRaw = e.dataTransfer.getData('application/designx-color');
                                  const effectRaw = e.dataTransfer.getData('application/designx-effect');
                                  const animRaw = e.dataTransfer.getData('application/designx-animation');
                                  const soundRaw = e.dataTransfer.getData('application/designx-sound');
                                  const textPresetRaw = e.dataTransfer.getData('application/designx-text-preset');
                                  const themeRaw = e.dataTransfer.getData('application/designx-template-theme');
                                  const imgFile = Array.from(e.dataTransfer.files || []).find(
                                    (f) => f.type.startsWith('image/') || /\.(png|jpe?g|webp|svg|gif)$/i.test(f.name)
                                  );
                                  if (!colorRaw && !effectRaw && !animRaw && !soundRaw && !textPresetRaw && !themeRaw && !imgFile) return;

                                  e.preventDefault();
                                  e.stopPropagation();
                                  setDropTargetElId(null);
                                  onSelectElement(frame.id, el.id);

                                  if (themeRaw) {
                                    try {
                                      const theme = JSON.parse(themeRaw) as ThemePreset;
                                      if (theme.fontFamily) ensureGoogleFontLoaded(theme.fontFamily);
                                      const targetIds =
                                        selectedFrameId === frame.id &&
                                        selectedElementIds.length > 1 &&
                                        selectedElementIds.includes(el.id)
                                          ? selectedElementIds
                                          : [el.id];
                                      targetIds.forEach((tid) => {
                                        const target = frame.elements.find((item) => item.id === tid);
                                        if (!target) return;
                                        const isBtn = target.type === 'button';
                                        onUpdateElement(
                                          frame.id,
                                          tid,
                                          {
                                            style: {
                                              ...target.style,
                                              fillType: isBtn ? 'linear-gradient' : 'solid',
                                              backgroundColor: theme.surface || target.style.backgroundColor,
                                              gradient: (isBtn ? theme.buttonGradient : theme.frameGradient) || target.style.gradient,
                                              borderColor: theme.border || target.style.borderColor,
                                              borderWidth: theme.glassmorphism ? 1.5 : Math.max(1, target.style.borderWidth || 1),
                                              borderRadius: theme.borderRadius ?? target.style.borderRadius,
                                              glassmorphism: Boolean(theme.glassmorphism),
                                              backdropBlur: theme.glassmorphism ? 18 : 0,
                                              color: isBtn ? '#FFFFFF' : theme.text || target.style.color,
                                              fontFamily: theme.fontFamily || target.style.fontFamily,
                                            },
                                          },
                                          true
                                        );
                                      });
                                      onNotify?.(
                                        `Applied "${theme.name}" template to ${targetIds.length} element${targetIds.length === 1 ? '' : 's'}!`
                                      );
                                    } catch {
                                      // ignore invalid template drop
                                    }
                                    return;
                                  }

                                  if (textPresetRaw) {
                                    try {
                                      const preset = JSON.parse(textPresetRaw) as {
                                        stylePatch?: Partial<DesignElement['style']>;
                                      };
                                      if (preset.stylePatch) {
                                        onUpdateElement(
                                          frame.id,
                                          el.id,
                                          { style: { ...el.style, ...preset.stylePatch } },
                                          true
                                        );
                                        onNotify?.('Applied text preset style');
                                      }
                                    } catch {
                                      // ignore malformed drop data
                                    }
                                    return;
                                  }

                                  if (colorRaw) {
                                    try {
                                      const parsed = JSON.parse(colorRaw) as { value?: string };
                                      const val = parsed.value || colorRaw;
                                      if (el.type === 'code-element') {
                                        const nextCss = applyCodeOverrides(el.props.codeCss || '', { bgColor: val });
                                        onUpdateElement(
                                          frame.id,
                                          el.id,
                                          { props: { ...el.props, codeCss: nextCss } },
                                          true
                                        );
                                        onNotify?.(`Applied color to "${el.name}"`);
                                        return;
                                      }
                                      const isShapeTarget = Boolean(el.props.customShapePath) || ['triangle', 'diamond', 'pentagon', 'polygon', 'octagon', 'star', 'starburst', 'heart', 'shield', 'lightning', 'arch', 'blob', 'cross', 'half-circle', 'wave', 'arrow', 'arrow-left', 'arrow-double', 'speech-bubble', 'ribbon'].includes(el.type);
                                      const isGrad = /gradient\(/i.test(val);
                                      onUpdateElement(
                                        frame.id,
                                        el.id,
                                        {
                                          style: isShapeTarget
                                            ? { ...el.style, shapeFillType: isGrad ? 'linear-gradient' : 'solid', ...(isGrad ? { shapeGradient: val } : { shapeColor: val }) }
                                            : { ...el.style, fillType: isGrad ? 'linear-gradient' : 'solid', ...(isGrad ? { gradient: val } : { backgroundColor: val }) },
                                        },
                                        true
                                      );
                                      onNotify?.(`Applied color to "${el.name}"`);
                                    } catch {
                                      // ignore invalid drag payload
                                    }
                                    return;
                                  }

                                  if (effectRaw) {
                                    try {
                                      const parsed = JSON.parse(effectRaw) as { patch?: Partial<DesignElement['style']> };
                                      if (parsed.patch) {
                                        onUpdateElement(frame.id, el.id, { style: { ...el.style, ...parsed.patch } }, true);
                                      }
                                    } catch {
                                      // ignore
                                    }
                                    return;
                                  }

                                  if (animRaw) {
                                    try {
                                      const preset = JSON.parse(animRaw) as AnimationPreset;
                                      const layer = createLayerFromPreset(preset);
                                      const existing = el.animation.multiAnimations || [];
                                      onUpdateElement(
                                        frame.id,
                                        el.id,
                                        { animation: { ...el.animation, multiAnimations: [...existing, layer] } },
                                        true
                                      );
                                    } catch {
                                      // ignore
                                    }
                                    return;
                                  }

                                  if (soundRaw) {
                                    try {
                                      const binding = JSON.parse(soundRaw) as ElementSoundBinding;
                                      const existing = el.animation.soundBindings || [];
                                      onUpdateElement(
                                        frame.id,
                                        el.id,
                                        { animation: { ...el.animation, soundBindings: [...existing, binding] } },
                                        true
                                      );
                                    } catch {
                                      // ignore
                                    }
                                    return;
                                  }

                                  if (imgFile) {
                                    const reader = new FileReader();
                                    reader.onload = () => {
                                      const dataUrl = String(reader.result || '');
                                      if (!dataUrl) return;
                                      if (el.type === 'image') {
                                        onUpdateElement(frame.id, el.id, { props: { ...el.props, imageSrc: dataUrl } }, true);
                                      } else {
                                        onUpdateElement(frame.id, el.id, { props: { ...el.props, backgroundImage: dataUrl } }, true);
                                      }
                                    };
                                    reader.readAsDataURL(imgFile);
                                  }
                                }}
                                className={`group ${
                                  dropTargetElId === el.id
                                    ? 'ring-2 ring-emerald-300 shadow-[0_0_32px_rgba(52,211,153,0.9)] scale-[1.01] transition-transform'
                                    : selectedConn?.fromElementId === el.id
                                      ? 'ring-2 ring-cyan-300 shadow-[0_0_28px_rgba(34,211,238,0.95)]'
                                      : isSelected
                                        ? 'ring-2 ring-cyan-400 shadow-[0_0_0_1px_rgba(34,211,238,0.5)]'
                                        : 'hover:ring-1 hover:ring-violet-400/60'
                                } ${el.locked ? 'cursor-not-allowed' : 'cursor-move'}`}
                              >
                                {selectedConn?.fromElementId === el.id && (
                                  <div className="absolute -top-6 left-0 z-40 px-2 py-0.5 rounded bg-cyan-500 text-slate-950 text-[9px] font-extrabold shadow-[0_0_16px_rgba(34,211,238,0.95)] whitespace-nowrap pointer-events-none">
                                    LINK SOURCE
                                  </div>
                                )}
                                <CanvasElementRenderer
                                  element={el}
                                  isEditingText={editingTextId === el.id}
                                  animationTick={animationTick}
                                  onTextChange={(nextText) =>
                                    onUpdateElement(frame.id, el.id, {
                                      props: { ...el.props, text: nextText },
                                    })
                                  }
                                  onFinishEdit={() => setEditingTextId(null)}
                                />

                                {/* Resize & Rotate Handles */}
                                {isPrimarySelected && !el.locked && !frame.autoLayout.enabled && (
                                  <>
                                    {(['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'] as const).map((hnd) => {
                                      const pos: Record<string, string> = {
                                        nw: '-top-1.5 -left-1.5 cursor-nwse-resize',
                                        n: '-top-1.5 left-1/2 -translate-x-1/2 cursor-ns-resize',
                                        ne: '-top-1.5 -right-1.5 cursor-nesw-resize',
                                        e: 'top-1/2 -right-1.5 -translate-y-1/2 cursor-ew-resize',
                                        se: '-bottom-1.5 -right-1.5 cursor-nwse-resize',
                                        s: '-bottom-1.5 left-1/2 -translate-x-1/2 cursor-ns-resize',
                                        sw: '-bottom-1.5 -left-1.5 cursor-nesw-resize',
                                        w: 'top-1/2 -left-1.5 -translate-y-1/2 cursor-ew-resize',
                                      };
                                      return (
                                        <div
                                          key={hnd}
                                          onMouseDown={(e) => {
                                            e.stopPropagation();
                                            setDragState({
                                              kind: 'resize-el',
                                              frameId: frame.id,
                                              elementId: el.id,
                                              handle: hnd,
                                              startX: e.clientX,
                                              startY: e.clientY,
                                              origX: el.x,
                                              origY: el.y,
                                              origW: el.width,
                                              origH: el.height,
                                            });
                                          }}
                                          className={`absolute w-3 h-3 rounded-[3px] bg-white border-2 border-violet-600 shadow z-30 ${pos[hnd]}`}
                                        />
                                      );
                                    })}

                                    <div
                                      onMouseDown={(e) => {
                                        e.stopPropagation();
                                        const rect = (
                                          e.currentTarget.parentElement as HTMLElement
                                        ).getBoundingClientRect();
                                        setDragState({
                                          kind: 'rotate-el',
                                          frameId: frame.id,
                                          elementId: el.id,
                                          centerX: rect.left + rect.width / 2,
                                          centerY: rect.top + rect.height / 2,
                                        });
                                      }}
                                      title="Drag to rotate"
                                      className="absolute -top-8 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-[#0E1428] border border-cyan-400 text-cyan-300 flex items-center justify-center cursor-grab shadow z-30"
                                    >
                                      <RotateCw className="w-2.5 h-2.5" />
                                    </div>
                                  </>
                                )}

                                {/* Interactive Prototype Drag-to-Connect Handle */}
                                {showConnectHandle && (
                                  <div
                                    onMouseDown={(e) => {
                                      e.stopPropagation();
                                      const startCanvasX = frame.x + el.x + el.width;
                                      const startCanvasY = frame.y + el.y + el.height / 2;
                                      setDragState({
                                        kind: 'connect',
                                        fromFrameId: frame.id,
                                        fromElementId: el.id,
                                        startCanvasX,
                                        startCanvasY,
                                        currCanvasX: startCanvasX + 20,
                                        currCanvasY: startCanvasY,
                                      });
                                    }}
                                    title="Drag to another frame to create a prototype connection"
                                    className={`absolute top-1/2 -right-3 -translate-y-1/2 w-4.5 h-4.5 rounded-full bg-cyan-400 border-2 border-white shadow-[0_0_14px_rgba(34,211,238,0.9)] flex items-center justify-center cursor-crosshair z-40 transition-transform hover:scale-125 ${
                                      workspaceMode === 'prototype'
                                        ? 'opacity-100'
                                        : 'opacity-0 group-hover:opacity-100'
                                    }`}
                                  >
                                    <Plus className="w-2.5 h-2.5 text-slate-950 stroke-[3]" />
                                  </div>
                                )}
                              </div>
                            );

                            if (clipBox && !frame.autoLayout.enabled) {
                              return (
                                <div
                                  key={el.id}
                                  style={{
                                    position: 'absolute',
                                    left: clipBox.x,
                                    top: clipBox.y,
                                    width: clipBox.width,
                                    height: clipBox.height,
                                    borderRadius: clipBox.style.borderRadius,
                                    overflow: 'hidden',
                                    pointerEvents: 'none',
                                    zIndex: Math.max(el.zIndex, clipBox.zIndex + 1),
                                  }}
                                >
                                  {elNode}
                                </div>
                              );
                            }

                            return elNode;
                          })}
                      </div>

                      {/* Animation Line (Motion Path) SVG Overlay — Auto-hidden after drawing unless Guide toggle is turned ON */}
                      {((dragState?.kind === 'draw-motion-path' && dragState.frameId === frame.id) ||
                        pendingMotionPath?.frameId === frame.id ||
                        (showMotionGuides &&
                          frame.elements.some((el) => (el.animation.motionPath?.points.length || 0) >= 2))) && (
                        <svg
                          width={frame.width}
                          height={frame.height}
                          viewBox={`0 0 ${frame.width} ${frame.height}`}
                          className="absolute inset-0 pointer-events-none z-40"
                          style={{
                            transform: maxFrameScroll > 0 ? `translateY(-${currentFrameScroll}px)` : undefined,
                          }}
                        >
                          {showMotionGuides &&
                            frame.elements.map((el) => {
                              const pts = el.animation.motionPath?.points;
                              if (!pts || pts.length < 2) return null;
                              const active = selectedElementId === el.id || animLineToolActive;
                              return (
                                <g key={`mp_${el.id}`} opacity={active ? 0.95 : 0.45}>
                                  <path
                                    d={pointsToSmoothSvgPath(pts)}
                                    fill="none"
                                    stroke="#22D3EE"
                                    strokeWidth={2.5}
                                    strokeDasharray="6 5"
                                    strokeLinecap="round"
                                  />
                                  <circle cx={pts[0].x} cy={pts[0].y} r={5} fill="#10B981" stroke="#fff" strokeWidth={1.5} />
                                  <circle cx={pts[pts.length - 1].x} cy={pts[pts.length - 1].y} r={5} fill="#F43F5E" stroke="#fff" strokeWidth={1.5} />
                                </g>
                              );
                            })}

                          {pendingMotionPath && pendingMotionPath.frameId === frame.id && (
                            <g>
                              <path
                                d={pointsToSmoothSvgPath(pendingMotionPath.points)}
                                fill="none"
                                stroke="#E879F9"
                                strokeWidth={3}
                                strokeDasharray="7 5"
                                strokeLinecap="round"
                              />
                              <circle
                                cx={pendingMotionPath.points[0].x}
                                cy={pendingMotionPath.points[0].y}
                                r={6}
                                fill="#22D3EE"
                                stroke="#fff"
                                strokeWidth={2}
                              />
                            </g>
                          )}

                          {dragState?.kind === 'draw-motion-path' &&
                            dragState.frameId === frame.id &&
                            dragState.points.length >= 2 && (
                              <path
                                d={pointsToSmoothSvgPath(dragState.points)}
                                fill="none"
                                stroke="#22D3EE"
                                strokeWidth={3.5}
                                strokeDasharray="6 4"
                                strokeLinecap="round"
                              />
                            )}
                        </svg>
                      )}

                      {/* Linked Scroll Dock & Sticky Anchor Bar for Selected Overflowing Frames */}
                      {((selectedFrameId === frame.id && (maxFrameScroll > 0 || frame.siteMode === 'single-page')) ||
                        (isPhone && maxFrameScroll > 0)) && (
                        <ScrollAnchorDockOverlay
                          width={frame.width}
                          height={frame.height}
                          scrollTop={currentFrameScroll}
                          maxScroll={maxFrameScroll}
                          onScrollToFraction={(frac) =>
                            setFrameScrollMap((prev) => ({
                              ...prev,
                              [frame.id]: Math.round(frac * maxFrameScroll),
                            }))
                          }
                          onStepScroll={(dir) => scrollCanvasVertically(dir, frame.id)}
                        />
                      )}
                    </div>

                    {/* Vertical Scroll & Extend Section Rail (Single-Page & Multi-Page Websites!) */}
                    {selectedFrameId === frame.id && (
                      <div
                        onMouseDown={(e) => e.stopPropagation()}
                        className="absolute top-12 -right-12 z-30 flex flex-col items-center gap-1.5 p-1 rounded-xl bg-[#0D1326]/95 border border-cyan-400/35 shadow-[0_12px_36px_rgba(0,0,0,0.75)] backdrop-blur-md"
                      >
                        <button
                          type="button"
                          onClick={() => scrollCanvasVertically('up', frame.id)}
                          title="Scroll Up inside selected frame"
                          className="w-7 h-7 rounded-lg bg-white/6 hover:bg-cyan-500/25 text-cyan-200 flex items-center justify-center transition-colors"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        {maxFrameScroll > 0 && (
                          <span
                            title="Frame internal scroll position"
                            className="text-[9px] font-mono font-bold text-cyan-300 tabular-nums"
                          >
                            {Math.round((currentFrameScroll / maxFrameScroll) * 100)}%
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => scrollCanvasVertically('down', frame.id)}
                          title="Scroll Down inside selected frame"
                          className="w-7 h-7 rounded-lg bg-white/6 hover:bg-cyan-500/25 text-cyan-200 flex items-center justify-center transition-colors"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <div className="w-5 h-px bg-white/15" />
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() =>
                              setScrollMenuFrameId((prev) => (prev === frame.id ? null : frame.id))
                            }
                            title="Add Scrollable Page Section (+520px)"
                            className="w-7 h-7 rounded-lg bg-gradient-to-tr from-violet-600 to-cyan-500 hover:brightness-110 text-white flex items-center justify-center shadow"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>

                          {scrollMenuFrameId === frame.id && (
                            <div className="absolute left-9 top-0 w-44 rounded-xl bg-[#0B1124]/98 border border-cyan-400/40 shadow-2xl p-1.5 space-y-1 text-[11px] z-50">
                              <div className="px-2 py-1 text-[9px] font-bold uppercase tracking-wider text-cyan-300">
                                Add Scroll Section (+520px)
                              </div>
                              {(
                                [
                                  { kind: 'products', label: 'E-Commerce Products Grid' },
                                  { kind: 'features', label: 'Features / Highlights' },
                                  { kind: 'reviews', label: 'Customer Reviews' },
                                  { kind: 'footer', label: 'Website Footer' },
                                  { kind: 'blank', label: 'Blank Scroll Space' },
                                ] as const
                              ).map((sec) => (
                                <button
                                  key={sec.kind}
                                  type="button"
                                  onClick={() => {
                                    if (onExtendScrollSection) {
                                      onExtendScrollSection(frame.id, sec.kind);
                                    } else {
                                      onUpdateFrame(
                                        frame.id,
                                        {
                                          clipContent: true,
                                          scrollContentHeight:
                                            Math.max(frame.height, frame.scrollContentHeight || frame.height) + 520,
                                        },
                                        true
                                      );
                                    }
                                    setScrollMenuFrameId(null);
                                    scrollCanvasVertically('down', frame.id);
                                  }}
                                  className="w-full px-2 py-1.5 rounded-lg text-left text-slate-200 hover:bg-violet-600/30 hover:text-white transition-colors"
                                >
                                  {sec.label}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              {/* SVG Prototype Connections Overlay */}
              <svg
                className="absolute inset-0 overflow-visible pointer-events-none z-50"
                width="1"
                height="1"
              >
                <defs>
                  <linearGradient id="dxProtoGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#22D3EE" />
                    <stop offset="100%" stopColor="#818CF8" />
                  </linearGradient>
                  <filter id="dxGlow" x="-30%" y="-30%" width="160%" height="160%">
                    <feGaussianBlur stdDeviation="4" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                  <filter id="dxSuperGlow" x="-60%" y="-60%" width="220%" height="220%">
                    <feGaussianBlur stdDeviation="8" result="blur1" />
                    <feGaussianBlur stdDeviation="3" result="blur2" />
                    <feMerge>
                      <feMergeNode in="blur1" />
                      <feMergeNode in="blur2" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                  <marker
                    id="dxArrowHead"
                    viewBox="0 0 12 12"
                    refX="9"
                    refY="6"
                    markerWidth="8"
                    markerHeight="8"
                    orient="auto-start-reverse"
                  >
                    <path d="M 1 1 L 11 6 L 1 11 z" fill="#60A5FA" />
                  </marker>
                  <marker
                    id="dxArrowHeadBright"
                    viewBox="0 0 12 12"
                    refX="9"
                    refY="6"
                    markerWidth="10"
                    markerHeight="10"
                    orient="auto-start-reverse"
                  >
                    <path d="M 1 1 L 11 6 L 1 11 z" fill="#67E8F9" />
                  </marker>
                </defs>

                {page.connections.map((conn, idx) => {
                  const geom = getConnectionPath(conn, idx);
                  if (!geom) return null;
                  const isSelected = selectedConnectionId === conn.id;
                  const fromFrame = page.frames.find((f) => f.id === conn.fromFrameId);
                  const toFrame = page.frames.find((f) => f.id === conn.toFrameId);
                  const fromEl = fromFrame?.elements.find((e) => e.id === conn.fromElementId);
                  const triggerLabel =
                    conn.trigger === 'onClick'
                      ? 'On Click'
                      : conn.trigger === 'onHover'
                        ? 'On Hover'
                        : conn.trigger === 'onDrag'
                          ? 'On Drag'
                          : 'While Press';
                  const pillText = isSelected
                    ? `${(fromEl?.name || 'Source').slice(0, 14)} → ${(toFrame?.name || 'Target').slice(0, 14)}`
                    : triggerLabel;
                  const pillW = isSelected ? Math.max(146, pillText.length * 6.8 + 20) : 84;

                  return (
                    <g key={conn.id} className="pointer-events-auto cursor-pointer">
                      {/* Wide invisible click hit target so selecting any link is effortless */}
                      <path
                        d={geom.d}
                        fill="none"
                        stroke="transparent"
                        strokeWidth={18}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectConnection(conn.id);
                        }}
                      />

                      {/* Intense Neon Outer Halo when Link Line is Selected */}
                      {isSelected && (
                        <path
                          d={geom.d}
                          fill="none"
                          stroke="#22D3EE"
                          strokeWidth={12}
                          strokeOpacity={0.42}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          filter="url(#dxSuperGlow)"
                          className="pointer-events-none"
                        />
                      )}

                      {/* Core Connection Path */}
                      <path
                        d={geom.d}
                        fill="none"
                        stroke={isSelected ? '#67E8F9' : 'url(#dxProtoGrad)'}
                        strokeWidth={isSelected ? 4.2 : 2.4}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        filter={isSelected ? 'url(#dxSuperGlow)' : 'url(#dxGlow)'}
                        markerEnd={isSelected ? 'url(#dxArrowHeadBright)' : 'url(#dxArrowHead)'}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectConnection(conn.id);
                        }}
                      />

                      {/* Animated Bright Flowing Pulse Beam along Selected Link */}
                      {isSelected && (
                        <path
                          d={geom.d}
                          fill="none"
                          stroke="#FFFFFF"
                          strokeWidth={2.4}
                          strokeDasharray="10 10"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="dx-conn-flow-line pointer-events-none"
                        />
                      )}

                      {/* Start Endpoint Beacon */}
                      <circle
                        cx={geom.startX}
                        cy={geom.startY}
                        r={isSelected ? 7.5 : 5}
                        fill={isSelected ? '#67E8F9' : '#22D3EE'}
                        stroke="#FFFFFF"
                        strokeWidth={isSelected ? 2.5 : 1.8}
                        filter={isSelected ? 'url(#dxSuperGlow)' : undefined}
                      />

                      {/* Destination Endpoint Beacon when Selected */}
                      {isSelected && (
                        <circle
                          cx={geom.endX}
                          cy={geom.endY}
                          r={7}
                          fill="#E879F9"
                          stroke="#FFFFFF"
                          strokeWidth={2.2}
                          filter="url(#dxSuperGlow)"
                        />
                      )}

                      <g
                        transform={`translate(${Math.round(geom.midX - pillW / 2)}, ${geom.midY - 14})`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectConnection(conn.id);
                        }}
                      >
                        <rect
                          width={pillW}
                          height="27"
                          rx="9"
                          fill={isSelected ? '#0B2340' : '#0E152B'}
                          stroke={isSelected ? '#67E8F9' : '#38BDF8'}
                          strokeOpacity={isSelected ? 1 : 0.45}
                          strokeWidth={isSelected ? '2' : '1.2'}
                          filter={isSelected ? 'url(#dxGlow)' : undefined}
                        />
                        <text
                          x={pillW / 2}
                          y="17"
                          textAnchor="middle"
                          fill={isSelected ? '#FFFFFF' : '#E0E7FF'}
                          fontSize="10.5"
                          fontWeight="700"
                          fontFamily="Plus Jakarta Sans, sans-serif"
                        >
                          {pillText}
                        </text>
                      </g>
                    </g>
                  );
                })}

                {dragState?.kind === 'connect' && (
                  <path
                    d={`M ${dragState.startCanvasX} ${dragState.startCanvasY} H ${(dragState.startCanvasX + dragState.currCanvasX) / 2} V ${dragState.currCanvasY} H ${dragState.currCanvasX}`}
                    fill="none"
                    stroke="#22D3EE"
                    strokeWidth="2.6"
                    strokeDasharray="6 4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    markerEnd="url(#dxArrowHead)"
                  />
                )}
              </svg>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Bottom-Left Freely Movable Minimap + Zoom Controls */}
      <DraggableHudWidget
        widgetId="hud-minimap"
        handleTitle="Drag Canvas Map & Zoom Bar anywhere"
        className="absolute bottom-4 left-4 z-30 items-end"
      >
        <CanvasMinimapNavigator
          pages={pages}
          activePage={page}
          selectedFrameId={selectedFrameId}
          zoom={zoom}
          pan={pan}
          viewportSize={viewportSize}
          onZoomStep={(dir) => zoomAroundPoint(dir === 'in' ? zoom * 1.15 : zoom * 0.87)}
          onFitAll={fitAllFrames}
          onPanToCanvasPoint={(worldX, worldY) => {
            setPan({
              x: Math.round(viewportSize.width / 2 - worldX * zoom),
              y: Math.round(viewportSize.height / 2 - worldY * zoom),
            });
          }}
          onJumpToPageFrame={onJumpToPageFrame}
        />
      </DraggableHudWidget>

      {/* Bottom-Right Freely Movable Timeline Drawer Trigger */}
      <DraggableHudWidget
        widgetId="hud-timeline-btn"
        handleTitle="Drag Timeline trigger anywhere"
        className="absolute bottom-4 right-4 z-30"
      >
        <button
          type="button"
          onClick={onToggleTimeline}
          title="Open Entrance Effect Timeline & Page Transitions"
          className={`px-3 py-2 rounded-r-xl border text-xs font-semibold flex items-center gap-1.5 shadow-xl backdrop-blur-md transition-all ${
            timelineOpen
              ? 'bg-violet-600 text-white border-violet-400 shadow-[0_0_20px_rgba(124,58,237,0.5)]'
              : 'bg-[#0C1121]/95 border-[#232D4F] text-slate-200 hover:text-white hover:border-cyan-400/50'
          }`}
        >
          <Film className="w-3.5 h-3.5 text-cyan-300" />
          <span className="hidden sm:inline">Timeline</span>
        </button>
      </DraggableHudWidget>

      {/* Hidden File Inputs for Selected-Only Element & Frame/Index Quick BG Media Upload */}
      <input
        ref={bgImgInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (!file || !contextMenu || contextMenu.kind !== 'element') return;
          const fr = page.frames.find((f) => f.id === contextMenu.frameId);
          const el = fr?.elements.find((item) => item.id === contextMenu.elementId);
          if (!fr || !el) return;
          const reader = new FileReader();
          reader.onload = () => {
            onUpdateElement(
              fr.id,
              el.id,
              {
                props: {
                  ...el.props,
                  backgroundImage: String(reader.result || ''),
                  backgroundOverlayOpacity: el.props.backgroundOverlayOpacity ?? 0.32,
                },
              },
              true
            );
          };
          reader.readAsDataURL(file);
          e.target.value = '';
        }}
      />
      <input
        ref={bgVidInputRef}
        type="file"
        accept="video/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (!file || !contextMenu || contextMenu.kind !== 'element') return;
          const fr = page.frames.find((f) => f.id === contextMenu.frameId);
          const el = fr?.elements.find((item) => item.id === contextMenu.elementId);
          if (!fr || !el) return;
          const reader = new FileReader();
          reader.onload = () => {
            onUpdateElement(
              fr.id,
              el.id,
              {
                props: {
                  ...el.props,
                  backgroundVideo: String(reader.result || ''),
                  backgroundOverlayOpacity: el.props.backgroundOverlayOpacity ?? 0.35,
                },
              },
              true
            );
          };
          reader.readAsDataURL(file);
          e.target.value = '';
        }}
      />
      <input
        ref={bgAudInputRef}
        type="file"
        accept="audio/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (!file || !contextMenu || contextMenu.kind !== 'element') return;
          const fr = page.frames.find((f) => f.id === contextMenu.frameId);
          const el = fr?.elements.find((item) => item.id === contextMenu.elementId);
          if (!fr || !el) return;
          const reader = new FileReader();
          reader.onload = () => {
            onUpdateElement(
              fr.id,
              el.id,
              { props: { ...el.props, backgroundAudio: String(reader.result || '') } },
              true
            );
          };
          reader.readAsDataURL(file);
          e.target.value = '';
        }}
      />
      <input
        ref={textImgInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (!file || !contextMenu || contextMenu.kind !== 'element') return;
          const fr = page.frames.find((f) => f.id === contextMenu.frameId);
          const el = fr?.elements.find((item) => item.id === contextMenu.elementId);
          if (!fr || !el) return;
          const reader = new FileReader();
          reader.onload = () => {
            onUpdateElement(
              fr.id,
              el.id,
              {
                style: { ...el.style, textFillMode: 'image' },
                props: { ...el.props, textImageSrc: String(reader.result || '') },
              },
              true
            );
          };
          reader.readAsDataURL(file);
          e.target.value = '';
        }}
      />
      <input
        ref={textVidInputRef}
        type="file"
        accept="video/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (!file || !contextMenu || contextMenu.kind !== 'element') return;
          const fr = page.frames.find((f) => f.id === contextMenu.frameId);
          const el = fr?.elements.find((item) => item.id === contextMenu.elementId);
          if (!fr || !el) return;
          const reader = new FileReader();
          reader.onload = () => {
            onUpdateElement(
              fr.id,
              el.id,
              {
                style: { ...el.style, textFillMode: 'video' },
                props: { ...el.props, textVideoSrc: String(reader.result || '') },
              },
              true
            );
          };
          reader.readAsDataURL(file);
          e.target.value = '';
        }}
      />
      <input
        ref={frameBgImgInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (!file || !contextMenu) return;
          const fr = page.frames.find((f) => f.id === contextMenu.frameId);
          if (!fr) return;
          const reader = new FileReader();
          reader.onload = () => {
            onUpdateFrame(
              fr.id,
              {
                backgroundType: 'image',
                backgroundImage: String(reader.result || ''),
              },
              true
            );
          };
          reader.readAsDataURL(file);
          e.target.value = '';
        }}
      />
      <input
        ref={frameBgVidInputRef}
        type="file"
        accept="video/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (!file || !contextMenu) return;
          const fr = page.frames.find((f) => f.id === contextMenu.frameId);
          if (!fr) return;
          const reader = new FileReader();
          reader.onload = () => {
            onUpdateFrame(
              fr.id,
              {
                backgroundType: 'video',
                backgroundVideo: String(reader.result || ''),
              },
              true
            );
          };
          reader.readAsDataURL(file);
          e.target.value = '';
        }}
      />

      {/* UNIVERSAL RIGHT-CLICK QUICK DESIGN EDITOR (ELEMENT OR INDEX / FRAME) */}
      {contextMenu &&
        contextMenu.kind === 'element' &&
        (() => {
          const ctxFrame = page.frames.find((f) => f.id === contextMenu.frameId);
          const ctxEl = ctxFrame?.elements.find((item) => item.id === contextMenu.elementId);
          if (!ctxFrame || !ctxEl) return null;

          const quickSwatches = ['#6D4AFF', '#22D3EE', '#10B981', '#F43F5E', '#F59E0B', '#161D33'];
          const histCounts = getElementHistoryCounts
            ? getElementHistoryCounts(ctxEl.id)
            : { past: 0, future: 0 };

          return (
            <MovableContextPopup
              initialX={contextMenu.x}
              initialY={contextMenu.y}
              storageKey="designx_element_ctx_popup_pos_v1"
              headerIcon={<Sparkles className="w-3.5 h-3.5 text-cyan-300 shrink-0" />}
              headerTitle={`Jarvis · Selected Only: ${ctxEl.name}`}
              onClose={() => setContextMenu(null)}
              headerClassName="bg-[#121A34]"
              className="w-[308px] rounded-2xl bg-[#0D1326]/98 border border-[#2B3966] shadow-[0_24px_70px_rgba(0,0,0,0.85)] backdrop-blur-xl text-xs text-slate-200 overflow-hidden"
            >

              <div className="p-3 space-y-2.5 max-h-[78vh] overflow-y-auto">
                {/* Canva-Style Side Editor Bar Launchers */}
                {onOpenSideEditor && (
                  <div className="space-y-1.5 pb-2 border-b border-white/10">
                    <div className="grid grid-cols-5 gap-1">
                      {([
                        { id: 'edit', label: 'Edit', cls: 'from-violet-600/40 to-cyan-600/35 text-white border-cyan-400/40' },
                        { id: 'position', label: 'Position', cls: 'bg-white/8 text-cyan-200 border-white/15' },
                        { id: 'size', label: 'Size', cls: 'bg-white/8 text-violet-200 border-white/15' },
                        { id: 'script', label: 'Script', cls: 'bg-white/8 text-amber-200 border-white/15' },
                        { id: 'bg-remove', label: 'BG Cut', cls: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/35' },
                      ] as const).map((act) => (
                        <button
                          key={act.id}
                          type="button"
                          onClick={() => {
                            onOpenSideEditor(ctxFrame.id, ctxEl.id, act.id);
                            setContextMenu(null);
                          }}
                          className={`py-1.5 rounded-lg bg-gradient-to-b border text-[9.5px] font-bold hover:brightness-125 cursor-pointer ${act.cls}`}
                        >
                          {act.label}
                        </button>
                      ))}
                    </div>
                    <div className="grid grid-cols-2 gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          onOpenSideEditor(ctxFrame.id, ctxEl.id, 'script');
                          setContextMenu(null);
                        }}
                        className="py-1.5 px-2 rounded-lg bg-gradient-to-r from-amber-500/20 to-cyan-500/20 hover:from-amber-500/35 hover:to-cyan-500/35 border border-amber-400/40 text-amber-100 text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Code2 className="w-3 h-3 text-amber-300" />
                        <span>Write Your Script</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectElement(ctxFrame.id, ctxEl.id);
                          setAnimLineToolActive(true);
                          setContextMenu(null);
                          onNotify?.(
                            `Draw an Animation Line for "${ctxEl.name}" anywhere on the screen!`
                          );
                        }}
                        className="py-1.5 px-2 rounded-lg bg-gradient-to-r from-cyan-500/20 to-violet-600/25 hover:from-cyan-500/35 hover:to-violet-600/40 border border-cyan-400/40 text-cyan-100 text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Spline className="w-3 h-3 text-cyan-300" />
                        <span>Anim Line</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Isolated Per-Component Undo / Redo Bar (NEVER affects any other component!) */}
                {onElementUndo && onElementRedo && (
                  <div className="p-2 rounded-xl bg-[#090F22] border border-cyan-500/25 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
                        This Component Undo / Redo
                      </span>
                      <span className="text-[9px] text-slate-400">Isolated Only</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={histCounts.past === 0}
                        onClick={() => onElementUndo(ctxFrame.id, ctxEl.id)}
                        className="flex-1 py-1.5 px-2 rounded-lg bg-white/6 hover:bg-cyan-500/20 disabled:opacity-35 border border-white/10 text-[11px] font-semibold text-white flex items-center justify-center gap-1 transition-colors"
                      >
                        <Undo2 className="w-3 h-3 text-cyan-300" />
                        <span>Undo</span>
                        {histCounts.past > 0 && (
                          <span className="text-[9px] font-mono text-cyan-200">
                            ({histCounts.past})
                          </span>
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={histCounts.future === 0}
                        onClick={() => onElementRedo(ctxFrame.id, ctxEl.id)}
                        className="flex-1 py-1.5 px-2 rounded-lg bg-white/6 hover:bg-violet-500/25 disabled:opacity-35 border border-white/10 text-[11px] font-semibold text-white flex items-center justify-center gap-1 transition-colors"
                      >
                        <Redo2 className="w-3 h-3 text-violet-300" />
                        <span>Redo</span>
                        {histCounts.future > 0 && (
                          <span className="text-[9px] font-mono text-violet-200">
                            ({histCounts.future})
                          </span>
                        )}
                      </button>
                      {onElementResetHistory && (
                        <button
                          type="button"
                          disabled={histCounts.past === 0}
                          onClick={() => onElementResetHistory(ctxFrame.id, ctxEl.id)}
                          title="Reset only this component back to its first state"
                          className="p-1.5 rounded-lg bg-white/6 hover:bg-amber-500/20 disabled:opacity-35 border border-white/10 text-amber-300"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Inline Scoped Jarvis AI Text Box */}
                {onScopedElementAIEdit && (
                  <div className="space-y-1.5">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
                      Ask Jarvis (Modifies ONLY this component)
                    </div>
                    <div className="flex gap-1">
                      <input
                        autoFocus
                        value={ctxAiPrompt}
                        onChange={(e) => setCtxAiPrompt(e.target.value)}
                        onKeyDown={async (e) => {
                          if (e.key === 'Enter' && ctxAiPrompt.trim() && !ctxBusy) {
                            setCtxBusy(true);
                            try {
                              await onScopedElementAIEdit(ctxFrame.id, ctxEl.id, ctxAiPrompt.trim());
                              setCtxAiPrompt('');
                            } finally {
                              setCtxBusy(false);
                            }
                          }
                        }}
                        placeholder="e.g. Make neon pill, change font or BG..."
                        className="flex-1 min-w-0 px-2 py-1.5 rounded-lg bg-[#080C18] border border-cyan-400/35 text-[11px] text-white placeholder:text-slate-500 outline-none focus:border-cyan-400"
                      />
                      <button
                        type="button"
                        disabled={ctxBusy || !ctxAiPrompt.trim()}
                        onClick={async () => {
                          if (!ctxAiPrompt.trim() || ctxBusy) return;
                          setCtxBusy(true);
                          try {
                            await onScopedElementAIEdit(ctxFrame.id, ctxEl.id, ctxAiPrompt.trim());
                            setCtxAiPrompt('');
                          } finally {
                            setCtxBusy(false);
                          }
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-violet-600 to-cyan-500 hover:brightness-110 text-white text-[11px] font-semibold disabled:opacity-50"
                      >
                        {ctxBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Ask'}
                      </button>
                    </div>
                    {onBulkMatchStyleFromElement && (
                      <button
                        type="button"
                        onClick={() => {
                          onBulkMatchStyleFromElement(ctxFrame.id, ctxEl.id);
                          setContextMenu(null);
                        }}
                        className="w-full py-1 px-2 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-400/25 text-[10px] font-semibold text-cyan-200 text-center transition-colors"
                      >
                        Apply This Font/Size to All Matching in Project
                      </button>
                    )}
                  </div>
                )}

                {/* Change ANY non-button shape/component into a clickable Button */}
                {ctxEl.type !== 'button' && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateElement(
                        ctxFrame.id,
                        ctxEl.id,
                        {
                          type: 'button',
                          name: ctxEl.name.toLowerCase().includes('button')
                            ? ctxEl.name
                            : `${ctxEl.name} Button`,
                          style: {
                            ...ctxEl.style,
                            textAlign: 'center',
                            fontWeight: Math.max(600, ctxEl.style.fontWeight || 600),
                          },
                          props: {
                            ...ctxEl.props,
                            text: ctxEl.props.text || ctxEl.name || 'Action Button',
                          },
                          animation: {
                            ...ctxEl.animation,
                            hover: ctxEl.animation.hover === 'none' ? 'lift' : ctxEl.animation.hover,
                          },
                        },
                        true
                      )
                    }
                    className="w-full py-1.5 px-2.5 rounded-xl bg-gradient-to-r from-emerald-500/20 to-cyan-500/20 hover:from-emerald-500/35 hover:to-cyan-500/35 border border-emerald-400/45 text-emerald-100 text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                  >
                    <Zap className="w-3.5 h-3.5 text-emerald-300" />
                    <span>Change into Button</span>
                  </button>
                )}

                {/* Quick Text Edit Box WITH Built-In 876+ Font Switcher */}
                {ctxEl.props.text !== undefined && ctxEl.type !== 'code-element' && (() => {
                  const quickAllFonts = getAllFontEntries();
                  const fq = ctxQuickFontSearch.trim().toLowerCase();
                  const quickFilteredFonts = fq
                    ? quickAllFonts.filter((f) => f.family.toLowerCase().includes(fq) || f.category.toLowerCase().includes(fq))
                    : quickAllFonts;
                  return (
                    <div className="p-2 rounded-xl bg-[#090F22] border border-violet-500/35 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[9.5px] font-bold uppercase tracking-wider text-violet-200">
                          Edit Text &amp; Font ({quickAllFonts.length}+)
                        </span>
                        <input
                          type="color"
                          title="Text Color"
                          value={ctxEl.style.color && ctxEl.style.color.startsWith('#') ? ctxEl.style.color.slice(0, 7) : '#FFFFFF'}
                          onChange={(e) =>
                            onUpdateElement(
                              ctxFrame.id,
                              ctxEl.id,
                              { style: { ...ctxEl.style, color: e.target.value } },
                              true
                            )
                          }
                          className="w-5 h-4 rounded bg-transparent cursor-pointer"
                        />
                      </div>
                      <textarea
                        rows={2}
                        value={ctxEl.props.text}
                        onChange={(e) =>
                          onUpdateElement(
                            ctxFrame.id,
                            ctxEl.id,
                            { props: { ...ctxEl.props, text: e.target.value } },
                            true
                          )
                        }
                        placeholder="Type your text here..."
                        style={{ fontFamily: `'${ctxEl.style.fontFamily}', sans-serif` }}
                        className="w-full px-2 py-1.5 rounded-lg bg-[#060A15] border border-[#232F54] text-[12px] text-white outline-none focus:border-cyan-400 resize-none"
                      />
                      <div className="relative">
                        <Search className="w-2.5 h-2.5 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2" />
                        <input
                          value={ctxQuickFontSearch}
                          onChange={(e) => setCtxQuickFontSearch(e.target.value)}
                          placeholder={`Search ${quickAllFonts.length}+ fonts (Tamil, 3D, Neon...)`}
                          className="w-full pl-6 pr-2 py-1 rounded-md bg-[#060A15] border border-[#232F54] text-[10px] text-white placeholder:text-slate-500 outline-none focus:border-cyan-400"
                        />
                      </div>
                      <select
                        value={ctxEl.style.fontFamily}
                        onChange={(e) => {
                          const fam = e.target.value;
                          loadFontSafely(fam);
                          recordRecentFont(fam);
                          onUpdateElement(
                            ctxFrame.id,
                            ctxEl.id,
                            { style: { ...ctxEl.style, fontFamily: fam } },
                            true
                          );
                        }}
                        style={{ fontFamily: `'${ctxEl.style.fontFamily}', sans-serif` }}
                        className="w-full px-2 py-1 rounded-md bg-[#060A15] border border-cyan-500/35 text-[10.5px] text-white outline-none focus:border-cyan-400"
                      >
                        {!quickFilteredFonts.some((f) => f.family === ctxEl.style.fontFamily) && (
                          <option value={ctxEl.style.fontFamily}>{ctxEl.style.fontFamily}</option>
                        )}
                        {quickFilteredFonts.slice(0, 900).map((f) => (
                          <option key={`${f.category}_${f.family}`} value={f.family}>
                            {f.family} {f.previewTag ? `(${f.previewTag})` : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                })()}

                {/* Live Social Media / Imported Code Component Editor */}
                {ctxEl.type === 'code-element' && (
                  <SocialComponentEditor
                    frameId={ctxFrame.id}
                    element={ctxEl}
                    onUpdateElement={onUpdateElement}
                    onNotify={onNotify}
                    compact
                  />
                )}

                {/* Quick Crop Image button */}
                {ctxEl.type === 'image' && ctxEl.props.imageSrc && (
                  <button
                    type="button"
                    onClick={() => {
                      setCroppingEl({
                        frameId: ctxFrame.id,
                        elementId: ctxEl.id,
                        src: ctxEl.props.imageSrc || '',
                        name: ctxEl.name,
                      });
                      setContextMenu(null);
                    }}
                    className="w-full py-1.5 px-2.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/45 text-cyan-100 text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Crop className="w-3.5 h-3.5" />
                    <span>Crop Image</span>
                  </button>
                )}

                {(() => {
                  const isShapeCtx =
                    Boolean(ctxEl.props.customShapePath) ||
                    [
                      'triangle',
                      'diamond',
                      'pentagon',
                      'polygon',
                      'octagon',
                      'star',
                      'starburst',
                      'heart',
                      'shield',
                      'lightning',
                      'arch',
                      'blob',
                      'cross',
                      'half-circle',
                      'wave',
                      'arrow',
                      'arrow-left',
                      'arrow-double',
                      'speech-bubble',
                      'ribbon',
                    ].includes(ctxEl.type);

                  const applyPrimaryFill = (hex: string) => {
                    onUpdateElement(
                      ctxFrame.id,
                      ctxEl.id,
                      {
                        style: isShapeCtx
                          ? { ...ctxEl.style, shapeFillType: 'solid', shapeColor: hex }
                          : { ...ctxEl.style, fillType: 'solid', backgroundColor: hex },
                      },
                      true
                    );
                  };

                  const applyBoxBg = (hex: string) => {
                    onUpdateElement(
                      ctxFrame.id,
                      ctxEl.id,
                      { style: { ...ctxEl.style, fillType: 'solid', backgroundColor: hex } },
                      true
                    );
                  };

                  const activePrimaryHex = isShapeCtx
                    ? ctxEl.style.shapeColor || '#7C3AED'
                    : ctxEl.style.backgroundColor || '#6D4AFF';
                  const rgb = hexToRgb(activePrimaryHex);

                  return (
                    <div className="space-y-2">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[9.5px]">
                          <span className={`font-semibold ${isShapeCtx ? 'text-violet-300' : 'text-cyan-300'}`}>
                            {isShapeCtx ? 'Shape Color (only shape)' : 'Box Color'}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setCtxBgGlowOpen((v) => !v)}
                              className={`px-1.5 py-0.5 rounded text-[9px] font-bold border cursor-pointer ${
                                ctxBgGlowOpen
                                  ? 'bg-cyan-500/35 border-cyan-300 text-white'
                                  : 'bg-cyan-500/12 border-cyan-400/40 text-cyan-200 hover:bg-cyan-500/25'
                              }`}
                            >
                              BG Glow
                            </button>
                            <button
                              type="button"
                              onClick={() => setCtxGlowOpen((v) => !v)}
                              className={`px-1.5 py-0.5 rounded text-[9px] font-bold border cursor-pointer ${
                                ctxGlowOpen
                                  ? 'bg-amber-500/30 border-amber-400 text-amber-100'
                                  : 'bg-amber-500/10 border-amber-400/35 text-amber-200 hover:bg-amber-500/20'
                              }`}
                            >
                              Glow &amp; FX
                            </button>
                            <button
                              type="button"
                              onClick={() => setCtxColorsOpen((v) => !v)}
                              className={`px-1.5 py-0.5 rounded text-[9px] font-semibold border cursor-pointer ${
                                ctxColorsOpen
                                  ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100'
                                  : 'bg-white/5 border-white/10 text-slate-300 hover:text-white'
                              }`}
                            >
                              Families
                            </button>
                          </div>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1">
                            {quickSwatches.map((hex) => (
                              <button
                                key={hex}
                                type="button"
                                onClick={() => applyPrimaryFill(hex)}
                                style={{ backgroundColor: hex }}
                                className="w-5 h-5 rounded-md border border-white/25 hover:scale-110 transition-transform cursor-pointer"
                                title={`${isShapeCtx ? 'Shape Color' : 'Fill'} ${hex}`}
                              />
                            ))}
                            <input
                              type="color"
                              value={activePrimaryHex.startsWith('#') ? activePrimaryHex.slice(0, 7) : '#7C3AED'}
                              onChange={(e) => applyPrimaryFill(e.target.value)}
                              className="w-5 h-5 rounded bg-transparent cursor-pointer"
                              title={isShapeCtx ? 'Custom Shape Color' : 'Custom Fill Color'}
                            />
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] text-slate-400">R</span>
                            <input
                              type="range"
                              min={0}
                              max={64}
                              value={ctxEl.style.borderRadius}
                              onChange={(e) => {
                                const r = Number(e.target.value);
                                onUpdateElement(
                                  ctxFrame.id,
                                  ctxEl.id,
                                  {
                                    style: {
                                      ...ctxEl.style,
                                      useIndividualRadius: false,
                                      borderRadius: r,
                                      corners: { tl: r, tr: r, bl: r, br: r },
                                    },
                                  },
                                  true
                                );
                              }}
                              className="w-14 accent-violet-500"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Remove / Restore Inner Color (Turns Any Square/Shape into Outline Only!) */}
                      {ctxEl.type !== 'code-element' && ctxEl.type !== 'image' && ctxEl.type !== 'text' && (() => {
                        const isCurrentlyOutline = isShapeCtx
                          ? Boolean(ctxEl.props.customShapeStrokeOnly) || ctxEl.style.shapeFillType === 'none'
                          : ctxEl.style.fillType === 'none' || ctxEl.style.backgroundColor === 'transparent';
                        const toggleInnerColor = () => {
                          if (isShapeCtx) {
                            if (isCurrentlyOutline) {
                              onUpdateElement(
                                ctxFrame.id,
                                ctxEl.id,
                                {
                                  style: {
                                    ...ctxEl.style,
                                    shapeFillType: 'solid',
                                    shapeColor: ctxEl.style.shapeColor || ctxEl.style.shapeStrokeColor || '#6D4AFF',
                                    shapeStrokeWidth: 0,
                                  },
                                  props: { ...ctxEl.props, customShapeStrokeOnly: false },
                                },
                                true
                              );
                              onNotify?.('Restored inner fill color');
                            } else {
                              const strokeCol = ctxEl.style.shapeColor || ctxEl.style.shapeStrokeColor || '#22D3EE';
                              onUpdateElement(
                                ctxFrame.id,
                                ctxEl.id,
                                {
                                  style: {
                                    ...ctxEl.style,
                                    shapeFillType: 'none',
                                    shapeStrokeColor: strokeCol,
                                    shapeStrokeWidth: Math.max(2.5, ctxEl.style.shapeStrokeWidth || 0),
                                  },
                                  props: { ...ctxEl.props, customShapeStrokeOnly: true },
                                },
                                true
                              );
                              onNotify?.('Removed inner color — outline only');
                            }
                          } else {
                            if (isCurrentlyOutline) {
                              const restoreHex =
                                ctxEl.style.borderColor && ctxEl.style.borderColor !== 'transparent'
                                  ? ctxEl.style.borderColor
                                  : '#6D4AFF';
                              onUpdateElement(
                                ctxFrame.id,
                                ctxEl.id,
                                {
                                  style: {
                                    ...ctxEl.style,
                                    fillType: 'solid',
                                    backgroundColor: restoreHex,
                                  },
                                },
                                true
                              );
                              onNotify?.('Restored inner fill color');
                            } else {
                              const outlineCol =
                                ctxEl.style.borderWidth > 0 && ctxEl.style.borderColor && ctxEl.style.borderColor !== 'transparent'
                                  ? ctxEl.style.borderColor
                                  : ctxEl.style.backgroundColor && ctxEl.style.backgroundColor.startsWith('#')
                                    ? ctxEl.style.backgroundColor
                                    : '#22D3EE';
                              onUpdateElement(
                                ctxFrame.id,
                                ctxEl.id,
                                {
                                  style: {
                                    ...ctxEl.style,
                                    fillType: 'none',
                                    backgroundColor: 'transparent',
                                    borderWidth: Math.max(2.5, ctxEl.style.borderWidth || 0),
                                    borderColor: outlineCol,
                                    borderStyle: ctxEl.style.borderStyle || 'solid',
                                  },
                                },
                                true
                              );
                              onNotify?.('Removed inner color — outline only');
                            }
                          }
                        };
                        return (
                          <button
                            type="button"
                            onClick={toggleInnerColor}
                            className={`w-full py-1.5 px-2.5 rounded-lg border text-[10.5px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition ${
                              isCurrentlyOutline
                                ? 'bg-violet-600/25 hover:bg-violet-600/40 border-violet-400/50 text-violet-100'
                                : 'bg-cyan-500/15 hover:bg-cyan-500/30 border-cyan-400/45 text-cyan-100'
                            }`}
                          >
                            <Square className="w-3 h-3" />
                            <span>{isCurrentlyOutline ? 'Restore Inner Color (Fill Shape)' : 'Remove Inner Color (Outline Only)'}</span>
                          </button>
                        );
                      })()}

                      {isShapeCtx && (
                        <div className="p-1.5 rounded-lg bg-[#090F22] border border-cyan-500/25 space-y-1.5">
                          <div className="flex items-center justify-between text-[9px]">
                            <span className="text-cyan-200 font-semibold">Box Background (behind shape)</span>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateElement(
                                  ctxFrame.id,
                                  ctxEl.id,
                                  { style: { ...ctxEl.style, fillType: 'none', backgroundColor: 'transparent' } },
                                  true
                                )
                              }
                              className="px-1.5 py-0.5 rounded bg-white/8 hover:bg-white/15 text-slate-200 cursor-pointer"
                            >
                              Clear BG
                            </button>
                          </div>
                          <div className="flex items-center gap-1">
                            {['#0F172A', '#1E1B4B', '#FFFFFF', '#EC4899', '#22D3EE', '#FACC15'].map((bgHex) => (
                              <button
                                key={`bg_${bgHex}`}
                                type="button"
                                onClick={() => applyBoxBg(bgHex)}
                                style={{ backgroundColor: bgHex }}
                                className="w-5 h-5 rounded border border-white/25 hover:scale-110 transition-transform cursor-pointer"
                                title={`Box Background ${bgHex}`}
                              />
                            ))}
                            <input
                              type="color"
                              value={
                                ctxEl.style.backgroundColor && ctxEl.style.backgroundColor.startsWith('#')
                                  ? ctxEl.style.backgroundColor.slice(0, 7)
                                  : '#0F172A'
                              }
                              onChange={(e) => applyBoxBg(e.target.value)}
                              className="w-5 h-5 rounded bg-transparent cursor-pointer"
                              title="Custom Box Background Color"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-1.5 text-[9px] pt-0.5">
                            <label className="space-y-0.5">
                              <div className="flex justify-between text-slate-300">
                                <span>Thickness</span>
                                <span className="font-mono text-cyan-300">{ctxEl.style.shapeStrokeWidth ?? 0}px</span>
                              </div>
                              <input
                                type="range"
                                min={0}
                                max={20}
                                step={0.5}
                                value={ctxEl.style.shapeStrokeWidth ?? 0}
                                onChange={(e) =>
                                  onUpdateElement(
                                    ctxFrame.id,
                                    ctxEl.id,
                                    { style: { ...ctxEl.style, shapeStrokeWidth: Number(e.target.value) } },
                                    true
                                  )
                                }
                                className="w-full h-1 accent-cyan-400 cursor-pointer"
                              />
                            </label>
                            <label className="space-y-0.5">
                              <div className="flex justify-between text-slate-300">
                                <span>Opacity</span>
                                <span className="font-mono text-violet-300">{Math.round((ctxEl.style.shapeOpacity ?? 1) * 100)}%</span>
                              </div>
                              <input
                                type="range"
                                min={0}
                                max={100}
                                value={Math.round((ctxEl.style.shapeOpacity ?? 1) * 100)}
                                onChange={(e) =>
                                  onUpdateElement(
                                    ctxFrame.id,
                                    ctxEl.id,
                                    { style: { ...ctxEl.style, shapeOpacity: Number(e.target.value) / 100 } },
                                    true
                                  )
                                }
                                className="w-full h-1 accent-violet-400 cursor-pointer"
                              />
                            </label>
                          </div>
                        </div>
                      )}

                      {ctxBgGlowOpen && (
                        <div className="p-2.5 rounded-xl bg-[#071226] border border-cyan-400/45 space-y-2 text-[9.5px]">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-cyan-200">Background Glow &amp; Inner Glow</span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateElement(
                                    ctxFrame.id,
                                    ctxEl.id,
                                    {
                                      style: {
                                        ...ctxEl.style,
                                        bgGlowAnimated: !ctxEl.style.bgGlowAnimated,
                                        bgGlowIntensity: Math.max(18, ctxEl.style.bgGlowIntensity ?? 28),
                                        bgGlowColor: ctxEl.style.bgGlowColor || '#22D3EE',
                                      },
                                    },
                                    true
                                  )
                                }
                                className={`px-1.5 py-0.5 rounded text-[8.5px] font-bold cursor-pointer ${
                                  ctxEl.style.bgGlowAnimated
                                    ? 'bg-cyan-500 text-slate-950'
                                    : 'bg-white/10 text-slate-300'
                                }`}
                              >
                                {ctxEl.style.bgGlowAnimated ? 'Pulse ON' : 'Pulse'}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateElement(
                                    ctxFrame.id,
                                    ctxEl.id,
                                    {
                                      style: {
                                        ...ctxEl.style,
                                        bgGlowIntensity: 0,
                                        bgGlowAnimated: false,
                                        innerGlowIntensity: 0,
                                        outlineGlowIntensity: 0,
                                      },
                                    },
                                    true
                                  )
                                }
                                className="px-1.5 py-0.5 rounded bg-white/8 text-[8.5px] text-slate-300 cursor-pointer"
                              >
                                Clear
                              </button>
                            </div>
                          </div>

                          {/* Color + Presets */}
                          <div className="flex items-center gap-1.5">
                            <input
                              type="color"
                              value={(ctxEl.style.bgGlowColor || '#22D3EE').slice(0, 7)}
                              onChange={(e) =>
                                onUpdateElement(
                                  ctxFrame.id,
                                  ctxEl.id,
                                  {
                                    style: {
                                      ...ctxEl.style,
                                      bgGlowColor: e.target.value,
                                      bgGlowIntensity: Math.max(16, ctxEl.style.bgGlowIntensity ?? 26),
                                    },
                                  },
                                  true
                                )
                              }
                              className="w-6 h-5 rounded border-0 bg-transparent cursor-pointer"
                            />
                            {['#22D3EE', '#A855F7', '#F43F5E', '#10B981', '#F59E0B', '#3B82F6'].map((col) => (
                              <button
                                key={col}
                                type="button"
                                onClick={() =>
                                  onUpdateElement(
                                    ctxFrame.id,
                                    ctxEl.id,
                                    {
                                      style: {
                                        ...ctxEl.style,
                                        bgGlowColor: col,
                                        bgGlowIntensity: Math.max(20, ctxEl.style.bgGlowIntensity ?? 28),
                                      },
                                    },
                                    true
                                  )
                                }
                                style={{ backgroundColor: col, boxShadow: `0 0 8px ${col}` }}
                                className="w-4 h-4 rounded-full border border-white/30 cursor-pointer"
                                title={`BG Glow ${col}`}
                              />
                            ))}
                          </div>

                          {/* Sliders: Intensity/Blur, Spread, Opacity, Pos X/Y, Speed */}
                          <div className="grid grid-cols-2 gap-x-2 gap-y-1.5">
                            <label className="space-y-0.5">
                              <div className="flex justify-between text-slate-300">
                                <span>Blur / Power</span>
                                <span className="font-mono text-cyan-300">{ctxEl.style.bgGlowBlur ?? ctxEl.style.bgGlowIntensity ?? 0}px</span>
                              </div>
                              <input
                                type="range"
                                min={0}
                                max={90}
                                value={ctxEl.style.bgGlowBlur ?? ctxEl.style.bgGlowIntensity ?? 0}
                                onChange={(e) => {
                                  const v = Number(e.target.value);
                                  onUpdateElement(
                                    ctxFrame.id,
                                    ctxEl.id,
                                    {
                                      style: {
                                        ...ctxEl.style,
                                        bgGlowColor: ctxEl.style.bgGlowColor || '#22D3EE',
                                        bgGlowIntensity: v,
                                        bgGlowBlur: v,
                                      },
                                    },
                                    true
                                  );
                                }}
                                className="w-full h-1 accent-cyan-400 cursor-pointer"
                              />
                            </label>
                            <label className="space-y-0.5">
                              <div className="flex justify-between text-slate-300">
                                <span>Spread</span>
                                <span className="font-mono text-cyan-300">{ctxEl.style.bgGlowSpread ?? 18}px</span>
                              </div>
                              <input
                                type="range"
                                min={4}
                                max={72}
                                value={ctxEl.style.bgGlowSpread ?? 18}
                                onChange={(e) =>
                                  onUpdateElement(
                                    ctxFrame.id,
                                    ctxEl.id,
                                    {
                                      style: {
                                        ...ctxEl.style,
                                        bgGlowColor: ctxEl.style.bgGlowColor || '#22D3EE',
                                        bgGlowIntensity: Math.max(12, ctxEl.style.bgGlowIntensity ?? 24),
                                        bgGlowSpread: Number(e.target.value),
                                      },
                                    },
                                    true
                                  )
                                }
                                className="w-full h-1 accent-violet-400 cursor-pointer"
                              />
                            </label>
                            <label className="space-y-0.5">
                              <div className="flex justify-between text-slate-300">
                                <span>Opacity</span>
                                <span className="font-mono text-cyan-300">{Math.round((ctxEl.style.bgGlowOpacity ?? 0.78) * 100)}%</span>
                              </div>
                              <input
                                type="range"
                                min={5}
                                max={100}
                                value={Math.round((ctxEl.style.bgGlowOpacity ?? 0.78) * 100)}
                                onChange={(e) =>
                                  onUpdateElement(
                                    ctxFrame.id,
                                    ctxEl.id,
                                    { style: { ...ctxEl.style, bgGlowOpacity: Number(e.target.value) / 100 } },
                                    true
                                  )
                                }
                                className="w-full h-1 accent-emerald-400 cursor-pointer"
                              />
                            </label>
                            <label className="space-y-0.5">
                              <div className="flex justify-between text-slate-300">
                                <span>Inner Glow</span>
                                <span className="font-mono text-amber-300">{ctxEl.style.innerGlowIntensity ?? 0}px</span>
                              </div>
                              <input
                                type="range"
                                min={0}
                                max={48}
                                value={ctxEl.style.innerGlowIntensity ?? 0}
                                onChange={(e) =>
                                  onUpdateElement(
                                    ctxFrame.id,
                                    ctxEl.id,
                                    {
                                      style: {
                                        ...ctxEl.style,
                                        innerGlowColor: ctxEl.style.innerGlowColor || ctxEl.style.bgGlowColor || '#22D3EE',
                                        innerGlowIntensity: Number(e.target.value),
                                      },
                                    },
                                    true
                                  )
                                }
                                className="w-full h-1 accent-amber-400 cursor-pointer"
                              />
                            </label>
                            <label className="space-y-0.5">
                              <div className="flex justify-between text-slate-300">
                                <span>Glow X</span>
                                <span className="font-mono">{ctxEl.style.bgGlowPosX ?? 50}%</span>
                              </div>
                              <input
                                type="range"
                                min={0}
                                max={100}
                                value={ctxEl.style.bgGlowPosX ?? 50}
                                onChange={(e) =>
                                  onUpdateElement(
                                    ctxFrame.id,
                                    ctxEl.id,
                                    { style: { ...ctxEl.style, bgGlowPosX: Number(e.target.value) } },
                                    true
                                  )
                                }
                                className="w-full h-1 accent-sky-400 cursor-pointer"
                              />
                            </label>
                            <label className="space-y-0.5">
                              <div className="flex justify-between text-slate-300">
                                <span>Glow Y</span>
                                <span className="font-mono">{ctxEl.style.bgGlowPosY ?? 50}%</span>
                              </div>
                              <input
                                type="range"
                                min={0}
                                max={100}
                                value={ctxEl.style.bgGlowPosY ?? 50}
                                onChange={(e) =>
                                  onUpdateElement(
                                    ctxFrame.id,
                                    ctxEl.id,
                                    { style: { ...ctxEl.style, bgGlowPosY: Number(e.target.value) } },
                                    true
                                  )
                                }
                                className="w-full h-1 accent-sky-400 cursor-pointer"
                              />
                            </label>
                          </div>

                          {/* Image Filters & White BG Removal when target is an Image */}
                          {ctxEl.type === 'image' && (
                            <div className="pt-1.5 border-t border-white/10 space-y-1.5">
                              <div className="flex items-center justify-between">
                                <span className="text-emerald-300 font-bold">Image Filters &amp; Cutout</span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdateElement(
                                      ctxFrame.id,
                                      ctxEl.id,
                                      { style: { ...ctxEl.style, imageBgRemove: !ctxEl.style.imageBgRemove } },
                                      true
                                    )
                                  }
                                  className={`px-1.5 py-0.5 rounded text-[8.5px] font-bold cursor-pointer ${
                                    ctxEl.style.imageBgRemove ? 'bg-emerald-500 text-slate-950' : 'bg-white/10 text-slate-200'
                                  }`}
                                >
                                  {ctxEl.style.imageBgRemove ? 'BG Remove ON' : 'Remove White BG'}
                                </button>
                              </div>
                              <div className="grid grid-cols-2 gap-1.5">
                                <label className="text-[8.5px] text-slate-300">
                                  Bright {ctxEl.style.imageBrightness ?? 100}%
                                  <input
                                    type="range"
                                    min={40}
                                    max={180}
                                    value={ctxEl.style.imageBrightness ?? 100}
                                    onChange={(e) =>
                                      onUpdateElement(ctxFrame.id, ctxEl.id, { style: { ...ctxEl.style, imageBrightness: Number(e.target.value) } }, true)
                                    }
                                    className="w-full h-1 accent-cyan-400"
                                  />
                                </label>
                                <label className="text-[8.5px] text-slate-300">
                                  Contrast {ctxEl.style.imageContrast ?? 100}%
                                  <input
                                    type="range"
                                    min={40}
                                    max={200}
                                    value={ctxEl.style.imageContrast ?? 100}
                                    onChange={(e) =>
                                      onUpdateElement(ctxFrame.id, ctxEl.id, { style: { ...ctxEl.style, imageContrast: Number(e.target.value) } }, true)
                                    }
                                    className="w-full h-1 accent-violet-400"
                                  />
                                </label>
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Advanced Image (18 tools), Video (11 tools), Hover Scale, Glowing Border & Realistic Drop Shadow */}
                      <MediaAndEffectsContextSection
                        element={ctxEl}
                        onUpdate={(patch) => onUpdateElement(ctxFrame.id, ctxEl.id, patch, true)}
                      />

                      {ctxGlowOpen && (
                        <div className="p-2 rounded-xl bg-[#090F22] border border-amber-500/35 space-y-2 max-h-52 overflow-y-auto">
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[9.5px] font-bold text-amber-200">Live RGB Glow &amp; Effects</span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateElement(
                                    ctxFrame.id,
                                    ctxEl.id,
                                    {
                                      style: {
                                        ...ctxEl.style,
                                        liveRgbGlow: !ctxEl.style.liveRgbGlow,
                                        glowIntensity: !ctxEl.style.liveRgbGlow ? 20 : ctxEl.style.glowIntensity,
                                      },
                                    },
                                    true
                                  )
                                }
                                className={`px-1.5 py-0.5 rounded text-[8.5px] font-bold cursor-pointer ${
                                  ctxEl.style.liveRgbGlow
                                    ? 'bg-gradient-to-r from-pink-500 via-violet-500 to-cyan-400 text-white'
                                    : 'bg-white/10 text-slate-300'
                                }`}
                              >
                                {ctxEl.style.liveRgbGlow ? 'RGB ON' : 'RGB Live'}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateElement(
                                    ctxFrame.id,
                                    ctxEl.id,
                                    {
                                      style: {
                                        ...ctxEl.style,
                                        liveRgbGlow: false,
                                        glowIntensity: 0,
                                        outlineGlowIntensity: 0,
                                        bgGlowIntensity: 0,
                                      },
                                    },
                                    true
                                  )
                                }
                                className="px-1.5 py-0.5 rounded bg-white/8 text-[8.5px] text-slate-300 cursor-pointer"
                              >
                                Off
                              </button>
                            </div>
                          </div>

                          <div className="space-y-1">
                            {(['r', 'g', 'b'] as const).map((ch) => (
                              <div key={ch} className="flex items-center gap-1.5 text-[9px]">
                                <span className={`w-3 font-bold uppercase ${ch === 'r' ? 'text-rose-400' : ch === 'g' ? 'text-emerald-400' : 'text-sky-400'}`}>
                                  {ch}
                                </span>
                                <input
                                  type="range"
                                  min={0}
                                  max={255}
                                  value={rgb[ch]}
                                  onChange={(e) => {
                                    const next = { ...rgb, [ch]: Number(e.target.value) };
                                    applyPrimaryFill(rgbToHex(next.r, next.g, next.b));
                                  }}
                                  className="flex-1 h-1 accent-cyan-400 cursor-pointer"
                                />
                                <span className="w-6 text-right font-mono text-slate-400">{rgb[ch]}</span>
                              </div>
                            ))}
                          </div>

                          <div className="grid grid-cols-2 gap-1">
                            <button
                              type="button"
                              onClick={() => setCtxGlowTab('glow')}
                              className={`py-1 rounded text-[9px] font-semibold cursor-pointer ${ctxGlowTab === 'glow' ? 'bg-amber-500/30 text-amber-100' : 'bg-white/5 text-slate-400'}`}
                            >
                              Glow ({LIVE_GLOW_EFFECTS.length})
                            </button>
                            <button
                              type="button"
                              onClick={() => setCtxGlowTab('fx')}
                              className={`py-1 rounded text-[9px] font-semibold cursor-pointer ${ctxGlowTab === 'fx' ? 'bg-violet-500/30 text-violet-100' : 'bg-white/5 text-slate-400'}`}
                            >
                              Effects ({VISUAL_EFFECTS_CATALOG.length})
                            </button>
                          </div>

                          <div className="grid grid-cols-5 gap-1">
                            {ctxGlowTab === 'glow'
                              ? LIVE_GLOW_EFFECTS.map((p) => (
                                  <button
                                    key={p.id}
                                    type="button"
                                    title={p.name}
                                    onClick={() =>
                                      onUpdateElement(
                                        ctxFrame.id,
                                        ctxEl.id,
                                        { style: { ...ctxEl.style, ...applyLiveGlowToStyle(ctxEl.style, p) } },
                                        true
                                      )
                                    }
                                    className={`h-6 rounded border border-white/15 hover:scale-105 cursor-pointer ${p.liveRgb ? 'dx-live-rgb-box' : ''}`}
                                    style={{ background: p.previewBg }}
                                  />
                                ))
                              : VISUAL_EFFECTS_CATALOG.map((fx) => (
                                  <button
                                    key={fx.id}
                                    type="button"
                                    title={fx.name}
                                    onClick={() =>
                                      onUpdateElement(
                                        ctxFrame.id,
                                        ctxEl.id,
                                        { style: { ...ctxEl.style, ...applyVisualEffectToStyle(ctxEl.style, fx) } },
                                        true
                                      )
                                    }
                                    className="p-0.5 rounded bg-slate-900 border border-white/10 hover:border-violet-400 text-[7.5px] text-slate-300 truncate cursor-pointer"
                                    style={{ boxShadow: fx.previewCss }}
                                  >
                                    {fx.name.split(' ')[0]}
                                  </button>
                                ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}

                {ctxColorsOpen && (
                  <div className="p-2 rounded-xl bg-[#090F22] border border-cyan-500/25 space-y-2 max-h-40 overflow-y-auto">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[9px] font-semibold text-cyan-200 uppercase">
                        Color Families &amp; Saved
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const hex = ctxEl.style.backgroundColor.startsWith('#')
                            ? ctxEl.style.backgroundColor.toUpperCase()
                            : '#6D4AFF';
                          const next = saveCustomColor({
                            id: `col_${Date.now()}`,
                            name: `${ctxEl.name.slice(0, 14)} ${hex}`,
                            value: hex,
                            createdAt: new Date().toISOString(),
                          });
                          setCtxSavedColors(next);
                        }}
                        className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-[9px] font-semibold text-emerald-200"
                      >
                        + Save Fill
                      </button>
                    </div>
                    {ctxSavedColors.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {ctxSavedColors.map((sc) => (
                          <button
                            key={sc.id}
                            type="button"
                            title={sc.name}
                            onClick={() =>
                              onUpdateElement(
                                ctxFrame.id,
                                ctxEl.id,
                                { style: { ...ctxEl.style, fillType: 'solid', backgroundColor: sc.value } },
                                true
                              )
                            }
                            style={{ backgroundColor: sc.value }}
                            className="w-5 h-5 rounded border border-white/30 hover:scale-110 transition-transform"
                          />
                        ))}
                      </div>
                    )}
                    {COLOR_FAMILIES.slice(0, 8).map((fam) => (
                      <div key={fam.id} className="space-y-0.5">
                        <div className="text-[9px] text-slate-400">{fam.name}</div>
                        <div className="grid grid-cols-8 gap-1">
                          {fam.colors.map((hex) => (
                            <button
                              key={`${fam.id}_${hex}`}
                              type="button"
                              onClick={() =>
                                onUpdateElement(
                                  ctxFrame.id,
                                  ctxEl.id,
                                  { style: { ...ctxEl.style, fillType: 'solid', backgroundColor: hex } },
                                  true
                                )
                              }
                              style={{ backgroundColor: hex }}
                              className="h-4 rounded border border-white/15 hover:scale-110 transition-transform"
                            />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Individual 4-Corner Curve Controls (Top-Left, Top-Right, Bottom-Left, Bottom-Right) */}
                <div className="space-y-1.5 p-2 rounded-xl bg-[#090F22] border border-violet-500/25">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-violet-300">
                      4 Corners Curve
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateElement(
                          ctxFrame.id,
                          ctxEl.id,
                          {
                            style: {
                              ...ctxEl.style,
                              useIndividualRadius: !ctxEl.style.useIndividualRadius,
                            },
                          },
                          true
                        )
                      }
                      className={`px-1.5 py-0.5 rounded text-[9px] font-semibold border transition-colors ${
                        ctxEl.style.useIndividualRadius
                          ? 'bg-violet-600/35 border-violet-400 text-white'
                          : 'bg-white/5 border-white/10 text-slate-300 hover:text-white'
                      }`}
                    >
                      {ctxEl.style.useIndividualRadius ? 'Individual: ON' : 'Customize 4 Corners'}
                    </button>
                  </div>

                  {/* Quick 4-Corner Shape Presets */}
                  <div className="grid grid-cols-5 gap-1">
                    {(
                      [
                        { label: 'Leaf', tl: 26, tr: 4, br: 26, bl: 4 },
                        { label: 'Ticket', tl: 22, tr: 22, br: 0, bl: 0 },
                        { label: 'Drop', tl: 26, tr: 26, br: 26, bl: 4 },
                        { label: 'Pill', tl: 40, tr: 40, br: 40, bl: 40 },
                        { label: 'Sharp', tl: 0, tr: 0, br: 0, bl: 0 },
                      ] as const
                    ).map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() =>
                          onUpdateElement(
                            ctxFrame.id,
                            ctxEl.id,
                            {
                              style: {
                                ...ctxEl.style,
                                useIndividualRadius: true,
                                corners: {
                                  tl: preset.tl,
                                  tr: preset.tr,
                                  br: preset.br,
                                  bl: preset.bl,
                                },
                              },
                            },
                            true
                          )
                        }
                        className="py-1 rounded-md bg-white/6 hover:bg-violet-600/30 border border-white/10 text-[9px] font-semibold text-slate-200"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  {/* Individual TL / TR / BL / BR Sliders + Numbers */}
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        ['TL ⌜', 'tl'],
                        ['TR ⌝', 'tr'],
                        ['BL ⌞', 'bl'],
                        ['BR ⌟', 'br'],
                      ] as const
                    ).map(([label, cornerKey]) => (
                      <div
                        key={cornerKey}
                        className="px-1.5 py-1 rounded-lg bg-[#0D1429] border border-[#232F54] space-y-0.5"
                      >
                        <div className="flex items-center justify-between text-[9px]">
                          <span className="font-mono text-slate-400">{label}</span>
                          <input
                            type="number"
                            min={0}
                            max={120}
                            value={ctxEl.style.corners[cornerKey]}
                            onChange={(e) => {
                              const nextVal = Math.max(0, Math.min(120, Number(e.target.value) || 0));
                              onUpdateElement(
                                ctxFrame.id,
                                ctxEl.id,
                                {
                                  style: {
                                    ...ctxEl.style,
                                    useIndividualRadius: true,
                                    corners: { ...ctxEl.style.corners, [cornerKey]: nextVal },
                                  },
                                },
                                true
                              );
                            }}
                            className="w-10 bg-transparent text-right font-mono text-cyan-200 outline-none"
                          />
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={80}
                          value={ctxEl.style.corners[cornerKey]}
                          onChange={(e) => {
                            const nextVal = Number(e.target.value);
                            onUpdateElement(
                              ctxFrame.id,
                              ctxEl.id,
                              {
                                style: {
                                  ...ctxEl.style,
                                  useIndividualRadius: true,
                                  corners: { ...ctxEl.style.corners, [cornerKey]: nextVal },
                                },
                              },
                              true
                            );
                          }}
                          className="w-full accent-violet-500 h-1"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Typography: 120+ Google Fonts (incl. Tamil, 3D, Neon, Video-Text) & Text Shadow */}
                {(ctxEl.type === 'text' || ctxEl.type === 'button' || ctxEl.props.text !== undefined) && (() => {
                  const fontCategories = [
                    'All',
                    'Tamil',
                    '3D & Extruded',
                    'Neon & Glowing',
                    'Video & Image Text',
                    'Geometric Sans',
                    'Editorial Serif',
                    'Rounded',
                    'Script',
                    'Monospace',
                  ] as const;
                  const allFonts876 = getAllFontEntries();
                  const visibleFonts = allFonts876.filter(
                    (f) => ctxFontCat === 'All' || f.category === ctxFontCat
                  );
                  return (
                  <div className="space-y-1.5 pt-1.5 border-t border-white/10">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
                        Fonts &amp; Styles
                      </span>
                      <span className="text-[9px] text-slate-400">
                        {allFonts876.length}+ Fonts
                      </span>
                    </div>

                    {/* Font Category Chips */}
                    <div className="flex flex-wrap gap-1">
                      {fontCategories.map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => {
                            setCtxFontCat(cat);
                            if (cat !== 'All') ensureFontCategoryLoaded(cat);
                          }}
                          className={`px-1.5 py-0.5 rounded text-[8px] font-semibold border ${
                            ctxFontCat === cat
                              ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100'
                              : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                          }`}
                        >
                          {cat.split(' ')[0]}
                        </button>
                      ))}
                    </div>

                    {/* Multi-Font Family Dropdown + Color */}
                    <div className="flex items-center gap-1.5">
                      <select
                        value={ctxEl.style.fontFamily}
                        onChange={(e) => {
                          const fam = e.target.value;
                          ensureGoogleFontLoaded(fam);
                          onUpdateElement(
                            ctxFrame.id,
                            ctxEl.id,
                            { style: { ...ctxEl.style, fontFamily: fam } },
                            true
                          );
                        }}
                        style={{ fontFamily: `'${ctxEl.style.fontFamily}', sans-serif` }}
                        className="flex-1 min-w-0 px-2 py-1 rounded-lg bg-[#080C18] border border-[#232F54] text-[11px] text-white outline-none focus:border-cyan-400"
                      >
                        {!visibleFonts.some((f) => f.family === ctxEl.style.fontFamily) && (
                          <option value={ctxEl.style.fontFamily}>{ctxEl.style.fontFamily}</option>
                        )}
                        {visibleFonts.map((font) => (
                          <option key={font.family} value={font.family}>
                            {font.family} {font.previewTag ? `(${font.previewTag})` : ''}
                          </option>
                        ))}
                      </select>
                      <input
                        type="color"
                        value={ctxEl.style.color.startsWith('#') ? ctxEl.style.color.slice(0, 7) : '#FFFFFF'}
                        onChange={(e) =>
                          onUpdateElement(
                            ctxFrame.id,
                            ctxEl.id,
                            { style: { ...ctxEl.style, color: e.target.value } },
                            true
                          )
                        }
                        title="Text Color"
                        className="w-6 h-6 rounded bg-transparent cursor-pointer shrink-0"
                      />
                    </div>

                    {/* Quick Special Font Presets: 3D, Glowing, Video-Text, Tamil */}
                    <div className="grid grid-cols-4 gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          ensureGoogleFontLoaded('Bungee Shade');
                          onUpdateElement(
                            ctxFrame.id,
                            ctxEl.id,
                            {
                              style: {
                                ...ctxEl.style,
                                fontFamily: 'Bungee Shade',
                                fontWeight: 700,
                                textShadow: '4px 4px 0px #6D4AFF, 7px 7px 0px #090D1A',
                                textShadowX: 4,
                                textShadowY: 4,
                                textShadowBlur: 0,
                                textShadowColor: '#6D4AFF',
                              },
                            },
                            true
                          );
                        }}
                        className="py-1 px-1 rounded-md text-[9px] font-bold bg-violet-600/25 border border-violet-400/40 text-violet-100"
                      >
                        3D Font
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          ensureGoogleFontLoaded('Orbitron');
                          onUpdateElement(
                            ctxFrame.id,
                            ctxEl.id,
                            {
                              style: {
                                ...ctxEl.style,
                                fontFamily: 'Orbitron',
                                textGlowColor: '#22D3EE',
                                textGlowIntensity: 18,
                              },
                            },
                            true
                          );
                        }}
                        className="py-1 px-1 rounded-md text-[9px] font-bold bg-cyan-500/20 border border-cyan-400/40 text-cyan-100"
                      >
                        Glow Font
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          ensureGoogleFontLoaded('Anton');
                          onUpdateElement(
                            ctxFrame.id,
                            ctxEl.id,
                            {
                              style: {
                                ...ctxEl.style,
                                fontFamily: 'Anton',
                                fontWeight: 800,
                                textFillMode: 'video',
                              },
                              props: {
                                ...ctxEl.props,
                                textVideoSrc: ctxEl.props.textVideoSrc || SAMPLE_VIDEO_CLIPS[0].url,
                              },
                            },
                            true
                          );
                        }}
                        className="py-1 px-1 rounded-md text-[9px] font-bold bg-fuchsia-500/20 border border-fuchsia-400/40 text-fuchsia-100"
                      >
                        Vid Text
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          ensureGoogleFontLoaded('Noto Sans Tamil');
                          onUpdateElement(
                            ctxFrame.id,
                            ctxEl.id,
                            {
                              style: {
                                ...ctxEl.style,
                                fontFamily: 'Noto Sans Tamil',
                              },
                            },
                            true
                          );
                        }}
                        className="py-1 px-1 rounded-md text-[9px] font-bold bg-emerald-500/20 border border-emerald-400/40 text-emerald-100"
                      >
                        தமிழ்
                      </button>
                    </div>

                    {/* Text Shadow Presets */}
                    <div className="grid grid-cols-5 gap-1">
                      {(
                        [
                          { id: 'none', label: 'Off', x: 0, y: 0, blur: 0, color: '#000000', val: 'none' },
                          { id: 'soft', label: 'Soft', x: 0, y: 3, blur: 10, color: '#000000', val: '0px 3px 10px #000000' },
                          { id: 'neon', label: 'Neon', x: 0, y: 0, blur: 16, color: '#22D3EE', val: '0px 0px 16px #22D3EE' },
                          { id: 'hard', label: '3D', x: 3, y: 3, blur: 0, color: '#6D4AFF', val: '3px 3px 0px #6D4AFF' },
                          { id: 'deep', label: 'Lift', x: 0, y: 8, blur: 20, color: '#020617', val: '0px 8px 20px #020617' },
                        ] as const
                      ).map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() =>
                            onUpdateElement(
                              ctxFrame.id,
                              ctxEl.id,
                              {
                                style: {
                                  ...ctxEl.style,
                                  textShadow: preset.val,
                                  textShadowX: preset.x,
                                  textShadowY: preset.y,
                                  textShadowBlur: preset.blur,
                                  textShadowColor: preset.id === 'none' ? undefined : preset.color,
                                },
                              },
                              true
                            )
                          }
                          className="py-1 rounded-md bg-white/6 hover:bg-violet-600/25 border border-white/10 text-[9px] font-semibold text-slate-200"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>

                    {/* Text Shadow Color Swatches + Color Picker + Blur */}
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1">
                        {['#22D3EE', '#8B5CF6', '#EC4899', '#F59E0B', '#10B981', '#000000'].map((shHex) => (
                          <button
                            key={shHex}
                            type="button"
                            onClick={() => {
                              const sx = ctxEl.style.textShadowX ?? 0;
                              const sy = ctxEl.style.textShadowY ?? 2;
                              const sb = ctxEl.style.textShadowBlur ?? 12;
                              onUpdateElement(
                                ctxFrame.id,
                                ctxEl.id,
                                {
                                  style: {
                                    ...ctxEl.style,
                                    textShadowColor: shHex,
                                    textShadowX: sx,
                                    textShadowY: sy,
                                    textShadowBlur: sb,
                                    textShadow: `${sx}px ${sy}px ${sb}px ${shHex}`,
                                  },
                                },
                                true
                              );
                            }}
                            style={{ backgroundColor: shHex }}
                            title={`Text Shadow ${shHex}`}
                            className="w-4 h-4 rounded-full border border-white/30 hover:scale-110 transition-transform"
                          />
                        ))}
                        <input
                          type="color"
                          value={ctxEl.style.textShadowColor || '#22D3EE'}
                          onChange={(e) => {
                            const col = e.target.value;
                            const sx = ctxEl.style.textShadowX ?? 0;
                            const sy = ctxEl.style.textShadowY ?? 2;
                            const sb = ctxEl.style.textShadowBlur ?? 12;
                            onUpdateElement(
                              ctxFrame.id,
                              ctxEl.id,
                              {
                                style: {
                                  ...ctxEl.style,
                                  textShadowColor: col,
                                  textShadowX: sx,
                                  textShadowY: sy,
                                  textShadowBlur: sb,
                                  textShadow: `${sx}px ${sy}px ${sb}px ${col}`,
                                },
                              },
                              true
                            );
                          }}
                          title="Custom Text Shadow Color"
                          className="w-4.5 h-4.5 rounded bg-transparent cursor-pointer"
                        />
                      </div>
                      <label className="flex items-center gap-1 text-[9px] text-slate-400">
                        <span>Blur</span>
                        <input
                          type="range"
                          min={0}
                          max={32}
                          value={ctxEl.style.textShadowBlur ?? 10}
                          onChange={(e) => {
                            const sb = Number(e.target.value);
                            const sx = ctxEl.style.textShadowX ?? 0;
                            const sy = ctxEl.style.textShadowY ?? 2;
                            const col = ctxEl.style.textShadowColor || '#22D3EE';
                            onUpdateElement(
                              ctxFrame.id,
                              ctxEl.id,
                              {
                                style: {
                                  ...ctxEl.style,
                                  textShadowColor: col,
                                  textShadowBlur: sb,
                                  textShadow: `${sx}px ${sy}px ${sb}px ${col}`,
                                },
                              },
                              true
                            );
                          }}
                          className="w-14 accent-cyan-400"
                        />
                      </label>
                    </div>

                    {/* Text Glow, Text Design & Media ON Text (Image/Video Inside Text) */}
                    <div className="p-2 rounded-xl bg-[#090F22] border border-cyan-500/25 space-y-2 mt-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
                          Text Glow &amp; Design Studio
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateElement(
                              ctxFrame.id,
                              ctxEl.id,
                              {
                                style: {
                                  ...ctxEl.style,
                                  textTransform:
                                    ctxEl.style.textTransform === 'uppercase' ? 'none' : 'uppercase',
                                },
                              },
                              true
                            )
                          }
                          className={`px-1.5 py-0.5 rounded text-[9px] font-bold border ${
                            ctxEl.style.textTransform === 'uppercase'
                              ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200'
                              : 'bg-white/5 border-white/10 text-slate-400'
                          }`}
                        >
                          AA
                        </button>
                      </div>

                      {/* Text Glow Controls */}
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-[9px] text-slate-300">Glow</span>
                          <div className="flex items-center gap-1">
                            {[
                              { label: 'Off', color: '#22D3EE', val: 0 },
                              { label: 'Cyan', color: '#22D3EE', val: 14 },
                              { label: 'Violet', color: '#8B5CF6', val: 16 },
                              { label: 'Gold', color: '#FACC15', val: 14 },
                              { label: 'Rose', color: '#F43F5E', val: 16 },
                            ].map((g) => (
                              <button
                                key={g.label}
                                type="button"
                                onClick={() =>
                                  onUpdateElement(
                                    ctxFrame.id,
                                    ctxEl.id,
                                    {
                                      style: {
                                        ...ctxEl.style,
                                        textGlowColor: g.color,
                                        textGlowIntensity: g.val,
                                      },
                                    },
                                    true
                                  )
                                }
                                className={`px-1.5 py-0.5 rounded text-[9px] font-semibold border ${
                                  (ctxEl.style.textGlowIntensity ?? 0) === g.val &&
                                  (g.val === 0 || ctxEl.style.textGlowColor === g.color)
                                    ? 'bg-cyan-500/25 border-cyan-400 text-white'
                                    : 'bg-white/5 border-white/10 text-slate-300'
                                }`}
                              >
                                {g.label}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="color"
                            value={ctxEl.style.textGlowColor || '#22D3EE'}
                            onChange={(e) =>
                              onUpdateElement(
                                ctxFrame.id,
                                ctxEl.id,
                                {
                                  style: {
                                    ...ctxEl.style,
                                    textGlowColor: e.target.value,
                                    textGlowIntensity: ctxEl.style.textGlowIntensity || 14,
                                  },
                                },
                                true
                              )
                            }
                            title="Text Glow Color"
                            className="w-5 h-5 rounded bg-transparent cursor-pointer shrink-0"
                          />
                          <input
                            type="range"
                            min={0}
                            max={36}
                            value={ctxEl.style.textGlowIntensity ?? 0}
                            onChange={(e) =>
                              onUpdateElement(
                                ctxFrame.id,
                                ctxEl.id,
                                {
                                  style: {
                                    ...ctxEl.style,
                                    textGlowColor: ctxEl.style.textGlowColor || '#22D3EE',
                                    textGlowIntensity: Number(e.target.value),
                                  },
                                },
                                true
                              )
                            }
                            className="flex-1 accent-cyan-400 h-1"
                          />
                          <span className="text-[9px] font-mono text-cyan-200 w-7 text-right">
                            {ctxEl.style.textGlowIntensity ?? 0}px
                          </span>
                        </div>
                      </div>

                      {/* Text Fill Mode: Solid / Gradient / Image ON Text / Video ON Text */}
                      <div className="grid grid-cols-4 gap-1">
                        {(
                          [
                            ['solid', 'Solid'],
                            ['gradient', 'Gradient'],
                            ['image', 'Img Text'],
                            ['video', 'Vid Text'],
                          ] as const
                        ).map(([mode, lbl]) => (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => {
                              if (mode === 'image' && !ctxEl.props.textImageSrc) {
                                onUpdateElement(
                                  ctxFrame.id,
                                  ctxEl.id,
                                  {
                                    style: { ...ctxEl.style, textFillMode: 'image' },
                                    props: { ...ctxEl.props, textImageSrc: STUDIO_ASSETS.heroGlass },
                                  },
                                  true
                                );
                              } else if (mode === 'video' && !ctxEl.props.textVideoSrc) {
                                onUpdateElement(
                                  ctxFrame.id,
                                  ctxEl.id,
                                  {
                                    style: { ...ctxEl.style, textFillMode: 'video' },
                                    props: { ...ctxEl.props, textVideoSrc: SAMPLE_VIDEO_CLIPS[0].url },
                                  },
                                  true
                                );
                              } else {
                                onUpdateElement(
                                  ctxFrame.id,
                                  ctxEl.id,
                                  {
                                    style: {
                                      ...ctxEl.style,
                                      textFillMode: mode,
                                      ...(mode === 'gradient' && !ctxEl.style.textGradient
                                        ? { textGradient: TEXT_GRADIENT_PRESETS[0].value }
                                        : {}),
                                    },
                                  },
                                  true
                                );
                              }
                            }}
                            className={`py-1 rounded text-[9px] font-semibold border ${
                              (ctxEl.style.textFillMode || 'solid') === mode
                                ? 'bg-violet-600/35 border-violet-400 text-white'
                                : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                            }`}
                          >
                            {lbl}
                          </button>
                        ))}
                      </div>

                      {/* Text Gradient Presets */}
                      {ctxEl.style.textFillMode === 'gradient' && (
                        <div className="flex items-center gap-1">
                          {TEXT_GRADIENT_PRESETS.map((g) => (
                            <button
                              key={g.name}
                              type="button"
                              title={g.name}
                              onClick={() =>
                                onUpdateElement(
                                  ctxFrame.id,
                                  ctxEl.id,
                                  {
                                    style: {
                                      ...ctxEl.style,
                                      textFillMode: 'gradient',
                                      textGradient: g.value,
                                    },
                                  },
                                  true
                                )
                              }
                              style={{ background: g.value }}
                              className="flex-1 h-4 rounded border border-white/25 hover:scale-105 transition-transform"
                            />
                          ))}
                        </div>
                      )}

                      {/* Media ON Text (Inside Letters): Upload Image or Video */}
                      <div className="grid grid-cols-2 gap-1">
                        <button
                          type="button"
                          onClick={() => textImgInputRef.current?.click()}
                          className={`py-1 px-1.5 rounded-md border text-[9px] font-semibold flex items-center justify-center gap-1 ${
                            ctxEl.style.textFillMode === 'image' && ctxEl.props.textImageSrc
                              ? 'bg-cyan-500/30 border-cyan-400 text-white'
                              : 'bg-cyan-500/15 hover:bg-cyan-500/25 border-cyan-400/35 text-cyan-200'
                          }`}
                        >
                          <ImageIcon className="w-2.5 h-2.5" />
                          <span>Upload Img on Text</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => textVidInputRef.current?.click()}
                          className={`py-1 px-1.5 rounded-md border text-[9px] font-semibold flex items-center justify-center gap-1 ${
                            ctxEl.style.textFillMode === 'video' && ctxEl.props.textVideoSrc
                              ? 'bg-fuchsia-500/30 border-fuchsia-400 text-white'
                              : 'bg-fuchsia-500/15 hover:bg-fuchsia-500/25 border-fuchsia-400/35 text-fuchsia-200'
                          }`}
                        >
                          <Video className="w-2.5 h-2.5" />
                          <span>Upload Vid on Text</span>
                        </button>
                      </div>
                      {(ctxEl.props.textImageSrc || ctxEl.props.textVideoSrc || (ctxEl.style.textFillMode && ctxEl.style.textFillMode !== 'solid')) && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateElement(
                              ctxFrame.id,
                              ctxEl.id,
                              {
                                style: { ...ctxEl.style, textFillMode: 'solid' },
                                props: { ...ctxEl.props, textImageSrc: undefined, textVideoSrc: undefined },
                              },
                              true
                            )
                          }
                          className="w-full py-0.5 rounded text-[9px] font-medium text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-400/25"
                        >
                          Clear ON-Text Media / Reset Text Fill
                        </button>
                      )}

                      {/* Text Outline Stroke */}
                      <div className="flex items-center gap-1.5">
                        <span className="text-[9px] text-slate-400">Stroke</span>
                        <input
                          type="color"
                          value={ctxEl.style.textStrokeColor || '#0F172A'}
                          onChange={(e) =>
                            onUpdateElement(
                              ctxFrame.id,
                              ctxEl.id,
                              {
                                style: {
                                  ...ctxEl.style,
                                  textStrokeColor: e.target.value,
                                  textStrokeWidth: ctxEl.style.textStrokeWidth || 1,
                                },
                              },
                              true
                            )
                          }
                          className="w-4 h-4 rounded bg-transparent cursor-pointer shrink-0"
                        />
                        <input
                          type="range"
                          min={0}
                          max={4}
                          step={0.5}
                          value={ctxEl.style.textStrokeWidth ?? 0}
                          onChange={(e) =>
                            onUpdateElement(
                              ctxFrame.id,
                              ctxEl.id,
                              {
                                style: {
                                  ...ctxEl.style,
                                  textStrokeWidth: Number(e.target.value),
                                },
                              },
                              true
                            )
                          }
                          className="flex-1 accent-violet-400 h-1"
                        />
                        <span className="text-[9px] font-mono text-slate-300 w-6 text-right">
                          {ctxEl.style.textStrokeWidth ?? 0}px
                        </span>
                      </div>
                    </div>

                    {/* Pro Right-Click Text Studio (520+ Fonts, Outline Dark/Opacity, Translate, Live Glow, Anim/SFX, Layer BG) */}
                    <TextContextMenuSection
                      frameId={ctxFrame.id}
                      element={ctxEl}
                      onUpdateElement={onUpdateElement}
                      onReorderElementZ={onReorderElementZ}
                      onOpenFontImporter={() => {
                        setContextMenu(null);
                        onOpenFontImporter?.();
                      }}
                      onNotify={onNotify}
                    />
                  </div>
                  );
                })()}

                {/* AI Custom Animation & FX Studio (Works on Buttons, Images, Text, Cards — Everything!) */}
                <div className="space-y-1.5 pt-1.5 border-t border-white/10">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-fuchsia-300 flex items-center gap-1">
                      <Zap className="w-3 h-3" />
                      AI Animation & FX
                    </span>
                    {onReplayAnimations && (
                      <button
                        type="button"
                        onClick={onReplayAnimations}
                        className="px-1.5 py-0.5 rounded bg-fuchsia-500/20 hover:bg-fuchsia-500/35 text-[9px] font-semibold text-fuchsia-200 flex items-center gap-0.5"
                      >
                        <Play className="w-2.5 h-2.5 fill-current" />
                        <span>Replay</span>
                      </button>
                    )}
                  </div>

                  {/* Quick 1-Click Animation & FX Pills */}
                  <div className="grid grid-cols-3 gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateElement(
                          ctxFrame.id,
                          ctxEl.id,
                          {
                            animation: {
                              ...ctxEl.animation,
                              entrance: 'dotMorph',
                              duration: 3,
                              delay: 0,
                              iterationCount: '1',
                              customAnimationName: undefined,
                              customKeyframesCss: undefined,
                              fxEffect: 'neon-glow',
                              fxColor: '#38BDF8',
                            },
                          },
                          true
                        );
                        onReplayAnimations?.();
                      }}
                      className="py-1 px-1 rounded-md bg-violet-600/25 hover:bg-violet-600/40 border border-violet-400/35 text-[9px] font-semibold text-violet-100"
                    >
                      Dot→Morph 3s
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateElement(
                          ctxFrame.id,
                          ctxEl.id,
                          {
                            animation: {
                              ...ctxEl.animation,
                              entrance: 'rotate',
                              duration: 2.5,
                              delay: 0,
                              iterationCount: 'infinite',
                              customAnimationName: undefined,
                              customKeyframesCss: undefined,
                            },
                          },
                          true
                        );
                        onReplayAnimations?.();
                      }}
                      className="py-1 px-1 rounded-md bg-white/6 hover:bg-cyan-500/25 border border-white/10 text-[9px] font-semibold text-slate-200"
                    >
                      360° Spin
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateElement(
                          ctxFrame.id,
                          ctxEl.id,
                          {
                            animation: {
                              ...ctxEl.animation,
                              entrance: 'neonPulse',
                              duration: 2,
                              delay: 0,
                              iterationCount: 'infinite',
                              fxEffect: 'neon-glow',
                              fxColor: '#22D3EE',
                              customAnimationName: undefined,
                              customKeyframesCss: undefined,
                            },
                          },
                          true
                        );
                        onReplayAnimations?.();
                      }}
                      className="py-1 px-1 rounded-md bg-white/6 hover:bg-cyan-500/25 border border-white/10 text-[9px] font-semibold text-slate-200"
                    >
                      Neon Pulse
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateElement(
                          ctxFrame.id,
                          ctxEl.id,
                          {
                            animation: {
                              ...ctxEl.animation,
                              entrance: 'float',
                              duration: 2.6,
                              iterationCount: 'infinite',
                              customAnimationName: undefined,
                              customKeyframesCss: undefined,
                            },
                          },
                          true
                        );
                        onReplayAnimations?.();
                      }}
                      className="py-1 px-1 rounded-md bg-white/6 hover:bg-cyan-500/25 border border-white/10 text-[9px] font-semibold text-slate-200"
                    >
                      Float
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateElement(
                          ctxFrame.id,
                          ctxEl.id,
                          {
                            animation: {
                              ...ctxEl.animation,
                              fxEffect: 'shimmer',
                              fxColor: '#8B5CF6',
                            },
                          },
                          true
                        );
                        onReplayAnimations?.();
                      }}
                      className="py-1 px-1 rounded-md bg-white/6 hover:bg-fuchsia-500/25 border border-white/10 text-[9px] font-semibold text-fuchsia-200"
                    >
                      Shimmer FX
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateElement(
                          ctxFrame.id,
                          ctxEl.id,
                          {
                            animation: {
                              ...ctxEl.animation,
                              entrance: 'none',
                              fxEffect: 'none',
                              customName: undefined,
                              customAnimationName: undefined,
                              customKeyframesCss: undefined,
                            },
                          },
                          true
                        );
                      }}
                      className="py-1 px-1 rounded-md bg-white/5 hover:bg-rose-500/20 border border-white/10 text-[9px] font-semibold text-slate-400"
                    >
                      Reset FX
                    </button>
                  </div>

                  {/* Describe ANY Custom Animation for AI to Build */}
                  {onGenerateElementAIAnimation && (
                    <div className="flex gap-1">
                      <input
                        value={ctxAnimPrompt}
                        onChange={(e) => setCtxAnimPrompt(e.target.value)}
                        onKeyDown={async (e) => {
                          if (e.key === 'Enter' && ctxAnimPrompt.trim() && !ctxBusy) {
                            setCtxBusy(true);
                            try {
                              await onGenerateElementAIAnimation(ctxFrame.id, ctxEl.id, ctxAnimPrompt.trim());
                              setCtxAnimPrompt('');
                            } finally {
                              setCtxBusy(false);
                            }
                          }
                        }}
                        placeholder="e.g. 3s tiny dot morphing into button, 3D flip..."
                        className="flex-1 min-w-0 px-2 py-1.5 rounded-lg bg-[#080C18] border border-fuchsia-400/35 text-[11px] text-white placeholder:text-slate-500 outline-none focus:border-fuchsia-400"
                      />
                      <button
                        type="button"
                        disabled={ctxBusy || !ctxAnimPrompt.trim()}
                        onClick={async () => {
                          if (!ctxAnimPrompt.trim() || ctxBusy) return;
                          setCtxBusy(true);
                          try {
                            await onGenerateElementAIAnimation(ctxFrame.id, ctxEl.id, ctxAnimPrompt.trim());
                            setCtxAnimPrompt('');
                          } finally {
                            setCtxBusy(false);
                          }
                        }}
                        className="px-2 py-1.5 rounded-lg bg-gradient-to-r from-fuchsia-600 to-violet-600 text-white text-[10px] font-semibold disabled:opacity-50"
                      >
                        {ctxBusy ? <Loader2 className="w-3 h-3 animate-spin" /> : 'FX'}
                      </button>
                    </div>
                  )}
                </div>

                {/* AI Generate Element Background Image */}
                {onGenerateElementBgImage && (
                  <div className="space-y-1 pt-1.5 border-t border-white/10">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-violet-300">
                      AI Background Image inside Element
                    </div>
                    <div className="flex gap-1">
                      <input
                        value={ctxBgPrompt}
                        onChange={(e) => setCtxBgPrompt(e.target.value)}
                        placeholder="e.g. Cyberpunk aurora mountains..."
                        className="flex-1 min-w-0 px-2 py-1.5 rounded-lg bg-[#080C18] border border-[#232F54] text-[11px] text-white placeholder:text-slate-500 outline-none focus:border-violet-400"
                      />
                      <button
                        type="button"
                        disabled={ctxBusy || !ctxBgPrompt.trim()}
                        onClick={async () => {
                          if (!ctxBgPrompt.trim() || ctxBusy) return;
                          setCtxBusy(true);
                          try {
                            await onGenerateElementBgImage(ctxFrame.id, ctxEl.id, ctxBgPrompt.trim());
                            setCtxBgPrompt('');
                          } finally {
                            setCtxBusy(false);
                          }
                        }}
                        className="px-2 py-1.5 rounded-lg bg-gradient-to-r from-violet-600 to-cyan-500 text-white text-[10px] font-semibold disabled:opacity-50"
                      >
                        {ctxBusy ? <Loader2 className="w-3 h-3 animate-spin" /> : 'Gen BG'}
                      </button>
                    </div>
                  </div>
                )}

                {/* Media BEHIND Text (Element Background Image / Video / Audio) */}
                <div className="space-y-1.5 pt-1.5 border-t border-white/10">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                      Media BEHIND Text (BG)
                    </span>
                    {(ctxEl.props.backgroundImage || ctxEl.props.backgroundVideo || ctxEl.props.backgroundAudio) && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateElement(
                            ctxFrame.id,
                            ctxEl.id,
                            {
                              props: {
                                ...ctxEl.props,
                                backgroundImage: undefined,
                                backgroundVideo: undefined,
                                backgroundAudio: undefined,
                              },
                            },
                            true
                          )
                        }
                        className="text-[9px] text-rose-300 hover:text-rose-200"
                      >
                        Clear BG
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    <button
                      type="button"
                      onClick={() => bgImgInputRef.current?.click()}
                      className={`py-1.5 px-1.5 rounded-lg border text-[10px] font-medium flex items-center justify-center gap-1 ${
                        ctxEl.props.backgroundImage
                          ? 'bg-cyan-500/25 border-cyan-400/60 text-cyan-100'
                          : 'bg-white/5 hover:bg-violet-600/25 border-white/10 text-slate-200'
                      }`}
                    >
                      <ImageIcon className="w-3 h-3 text-cyan-300" />
                      <span>BG Img</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => bgVidInputRef.current?.click()}
                      className={`py-1.5 px-1.5 rounded-lg border text-[10px] font-medium flex items-center justify-center gap-1 ${
                        ctxEl.props.backgroundVideo
                          ? 'bg-fuchsia-500/25 border-fuchsia-400/60 text-fuchsia-100'
                          : 'bg-white/5 hover:bg-violet-600/25 border-white/10 text-slate-200'
                      }`}
                    >
                      <Video className="w-3 h-3 text-fuchsia-300" />
                      <span>BG Vid</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => bgAudInputRef.current?.click()}
                      className={`py-1.5 px-1.5 rounded-lg border text-[10px] font-medium flex items-center justify-center gap-1 ${
                        ctxEl.props.backgroundAudio
                          ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-100'
                          : 'bg-white/5 hover:bg-violet-600/25 border-white/10 text-slate-200'
                      }`}
                    >
                      <Music className="w-3 h-3 text-emerald-300" />
                      <span>BG Aud</span>
                    </button>
                  </div>
                  {(ctxEl.props.backgroundImage || ctxEl.props.backgroundVideo) && (
                    <div className="flex items-center gap-1.5">
                      <span className="text-[9px] text-slate-400">BG Dim</span>
                      <input
                        type="range"
                        min={0}
                        max={85}
                        value={Math.round((ctxEl.props.backgroundOverlayOpacity ?? 0.35) * 100)}
                        onChange={(e) =>
                          onUpdateElement(
                            ctxFrame.id,
                            ctxEl.id,
                            {
                              props: {
                                ...ctxEl.props,
                                backgroundOverlayOpacity: Number(e.target.value) / 100,
                              },
                            },
                            true
                          )
                        }
                        className="flex-1 accent-cyan-400 h-1"
                      />
                      <span className="text-[9px] font-mono text-slate-300 w-7 text-right">
                        {Math.round((ctxEl.props.backgroundOverlayOpacity ?? 0.35) * 100)}%
                      </span>
                    </div>
                  )}
                </div>

                <input
                  value={ctxEl.props.linkUrl || ''}
                  onChange={(e) =>
                    onUpdateElement(
                      ctxFrame.id,
                      ctxEl.id,
                      { props: { ...ctxEl.props, linkUrl: e.target.value } },
                      true
                    )
                  }
                  placeholder="Clickable Link URL (https://...)"
                  className="w-full px-2 py-1.5 rounded-lg bg-[#080C18] border border-[#232F54] text-[11px] text-cyan-200 placeholder:text-slate-500 outline-none focus:border-cyan-400"
                />

                {/* Input Validation Rules & Custom JS Script Editors */}
                <div className="space-y-1.5 pt-1 border-t border-white/10">
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setCtxValidationOpen((v) => !v)}
                      className={`py-1 px-2 rounded-lg text-[10px] font-semibold border ${
                        ctxValidationOpen || (ctxEl.props.inputValidation && ctxEl.props.inputValidation.mode !== 'any')
                          ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                          : 'bg-white/5 border-white/10 text-slate-300 hover:text-white'
                      }`}
                    >
                      Input Rules
                    </button>
                    <button
                      type="button"
                      onClick={() => setCtxScriptOpen((v) => !v)}
                      className={`py-1 px-2 rounded-lg text-[10px] font-semibold border ${
                        ctxScriptOpen || ctxEl.props.customScript
                          ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                          : 'bg-white/5 border-white/10 text-slate-300 hover:text-white'
                      }`}
                    >
                      JS Script
                    </button>
                  </div>

                  {ctxValidationOpen && (
                    <div className="p-2 rounded-xl bg-[#090F22] border border-amber-500/30 space-y-1.5">
                      <div className="text-[9px] font-bold uppercase tracking-wider text-amber-300">
                        Input Validation Rule
                      </div>
                      <div className="grid grid-cols-3 gap-1">
                        {(
                          [
                            ['any', 'Any'],
                            ['numbers', 'Numbers Only'],
                            ['text', 'Text Only'],
                            ['alphanumeric', 'Num + Text'],
                            ['email-at', 'Must have @'],
                            ['custom', 'Custom Symbol'],
                          ] as Array<[InputValidationMode, string]>
                        ).map(([mode, lbl]) => {
                          const active = (ctxEl.props.inputValidation?.mode || 'any') === mode;
                          return (
                            <button
                              key={mode}
                              type="button"
                              onClick={() =>
                                onUpdateElement(
                                  ctxFrame.id,
                                  ctxEl.id,
                                  {
                                    props: {
                                      ...ctxEl.props,
                                      inputValidation: {
                                        ...ctxEl.props.inputValidation,
                                        mode,
                                      },
                                    },
                                  },
                                  true
                                )
                              }
                              className={`py-1 px-1 rounded text-[9px] font-semibold border ${
                                active
                                  ? 'bg-amber-500/25 border-amber-400 text-amber-100'
                                  : 'bg-white/5 border-white/10 text-slate-300'
                              }`}
                            >
                              {lbl}
                            </button>
                          );
                        })}
                      </div>
                      {ctxEl.props.inputValidation?.mode === 'custom' && (
                        <input
                          value={ctxEl.props.inputValidation.requiredChars || ''}
                          onChange={(e) =>
                            onUpdateElement(
                              ctxFrame.id,
                              ctxEl.id,
                              {
                                props: {
                                  ...ctxEl.props,
                                  inputValidation: {
                                    ...ctxEl.props.inputValidation,
                                    mode: 'custom',
                                    requiredChars: e.target.value,
                                  },
                                },
                              },
                              true
                            )
                          }
                          placeholder="Required symbols e.g. @#$ or ^[0-9]+$"
                          className="w-full px-2 py-1 rounded bg-[#080C18] border border-amber-400/35 text-[10px] text-white outline-none"
                        />
                      )}
                    </div>
                  )}

                  {ctxScriptOpen && (
                    <div className="p-2 rounded-xl bg-[#090F22] border border-emerald-500/30 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-300">
                          Click JS Script
                        </span>
                        <span className="text-[8px] text-slate-400">Runs in Preview</span>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {[
                          { label: 'Toast Alert', code: `ctx.toast('Submitted ' + (ctx.inputs[0]?.value || 'OK'));` },
                          { label: 'Validate All', code: `if (!ctx.validateInputs()) return;\nctx.toast('All inputs valid!');` },
                          { label: 'Redirect', code: `window.open('https://example.com', '_blank');` },
                        ].map((snip) => (
                          <button
                            key={snip.label}
                            type="button"
                            onClick={() =>
                              onUpdateElement(
                                ctxFrame.id,
                                ctxEl.id,
                                { props: { ...ctxEl.props, customScript: snip.code } },
                                true
                              )
                            }
                            className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/30 text-[8px] font-semibold text-emerald-200"
                          >
                            {snip.label}
                          </button>
                        ))}
                      </div>
                      <textarea
                        rows={3}
                        value={ctxEl.props.customScript || ''}
                        onChange={(e) =>
                          onUpdateElement(
                            ctxFrame.id,
                            ctxEl.id,
                            { props: { ...ctxEl.props, customScript: e.target.value } },
                            true
                          )
                        }
                        placeholder="ctx.toast('Hello from ' + ctx.element.name);"
                        className="w-full px-2 py-1.5 rounded bg-[#070B14] border border-emerald-400/35 text-[10px] font-mono text-emerald-100 outline-none resize-y"
                      />
                    </div>
                  )}
                </div>

                {/* Canva + Figma Actions: Align, Flip, Background, Style Copy/Paste, CSS */}
                <div className="pt-1.5 border-t border-white/10 space-y-1.5 text-[10.5px]">
                  {ctxStatusTip && (
                    <div className="px-2 py-1 rounded bg-emerald-500/20 border border-emerald-400/35 text-[9.5px] text-emerald-200 text-center font-semibold">
                      {ctxStatusTip}
                    </div>
                  )}

                  <div className="grid grid-cols-6 gap-1">
                    {(
                      [
                        ['L', () => onUpdateElement(ctxFrame.id, ctxEl.id, { x: 0 }, true), 'Align Left'],
                        ['C', () => onUpdateElement(ctxFrame.id, ctxEl.id, { x: Math.round((ctxFrame.width - ctxEl.width) / 2) }, true), 'Align Center H'],
                        ['R', () => onUpdateElement(ctxFrame.id, ctxEl.id, { x: Math.max(0, ctxFrame.width - ctxEl.width) }, true), 'Align Right'],
                        ['T', () => onUpdateElement(ctxFrame.id, ctxEl.id, { y: 0 }, true), 'Align Top'],
                        ['M', () => onUpdateElement(ctxFrame.id, ctxEl.id, { y: Math.round((ctxFrame.height - ctxEl.height) / 2) }, true), 'Align Middle V'],
                        ['B', () => onUpdateElement(ctxFrame.id, ctxEl.id, { y: Math.max(0, ctxFrame.height - ctxEl.height) }, true), 'Align Bottom'],
                      ] as const
                    ).map(([lbl, fn, tip]) => (
                      <button
                        key={lbl}
                        type="button"
                        onClick={fn}
                        title={tip}
                        className="py-1 rounded bg-white/5 hover:bg-cyan-500/25 text-slate-200 font-semibold text-center cursor-pointer"
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-4 gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateElement(
                          ctxFrame.id,
                          ctxEl.id,
                          { style: { ...ctxEl.style, flipX: !ctxEl.style.flipX } },
                          true
                        )
                      }
                      className={`py-1 rounded text-center cursor-pointer ${ctxEl.style.flipX ? 'bg-violet-600/40 text-white' : 'bg-white/5 hover:bg-white/12 text-slate-200'}`}
                    >
                      Flip H
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateElement(
                          ctxFrame.id,
                          ctxEl.id,
                          { style: { ...ctxEl.style, flipY: !ctxEl.style.flipY } },
                          true
                        )
                      }
                      className={`py-1 rounded text-center cursor-pointer ${ctxEl.style.flipY ? 'bg-violet-600/40 text-white' : 'bg-white/5 hover:bg-white/12 text-slate-200'}`}
                    >
                      Flip V
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateElement(ctxFrame.id, ctxEl.id, { locked: !ctxEl.locked }, true)
                      }
                      className={`py-1 rounded text-center cursor-pointer ${ctxEl.locked ? 'bg-amber-500/30 text-amber-100' : 'bg-white/5 hover:bg-white/12 text-slate-200'}`}
                    >
                      {ctxEl.locked ? 'Unlock' : 'Lock'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateElement(ctxFrame.id, ctxEl.id, { visible: !ctxEl.visible }, true)
                      }
                      className="py-1 rounded bg-white/5 hover:bg-white/12 text-slate-200 text-center cursor-pointer"
                    >
                      {ctxEl.visible ? 'Hide' : 'Show'}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        const isBg = Boolean(ctxEl.props.isLayerBackground);
                        if (isBg) {
                          onUpdateElement(
                            ctxFrame.id,
                            ctxEl.id,
                            {
                              locked: false,
                              width: Math.min(ctxFrame.width - 40, 260),
                              height: Math.min(ctxFrame.height - 40, 180),
                              x: 20,
                              y: 20,
                              props: { ...ctxEl.props, isLayerBackground: false },
                            },
                            true
                          );
                          setCtxStatusTip('Detached from layer background');
                        } else {
                          onUpdateElement(
                            ctxFrame.id,
                            ctxEl.id,
                            {
                              x: 0,
                              y: 0,
                              width: ctxFrame.width,
                              height: ctxFrame.height,
                              zIndex: 0,
                              locked: false,
                              props: { ...ctxEl.props, isLayerBackground: true },
                            },
                            true
                          );
                          onReorderElementZ(ctxFrame.id, ctxEl.id, 'back');
                          setCtxStatusTip('Set as Layer Background');
                        }
                      }}
                      className={`py-1 px-1.5 rounded text-center font-semibold cursor-pointer ${
                        ctxEl.props.isLayerBackground
                          ? 'bg-emerald-500/25 text-emerald-100 border border-emerald-400/40'
                          : 'bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-200'
                      }`}
                    >
                      {ctxEl.props.isLayerBackground ? 'Detach BG' : 'Set as BG Layer'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setCtxBgPanOpen((v) => !v)}
                      className={`py-1 px-1.5 rounded text-center font-semibold cursor-pointer ${
                        ctxBgPanOpen ? 'bg-violet-600/35 text-white' : 'bg-white/5 hover:bg-white/12 text-slate-200'
                      }`}
                    >
                      Move Background
                    </button>
                  </div>

                  {ctxBgPanOpen && (
                    <div className="p-2 rounded-lg bg-[#090F22] border border-cyan-500/25 space-y-1 text-[9px]">
                      <div className="flex items-center gap-2">
                        <span className="w-8 text-slate-400">Pan X</span>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={ctxEl.style.bgPositionX ?? 50}
                          onChange={(e) =>
                            onUpdateElement(
                              ctxFrame.id,
                              ctxEl.id,
                              { style: { ...ctxEl.style, bgPositionX: Number(e.target.value) } },
                              true
                            )
                          }
                          className="flex-1 h-1 accent-cyan-400 cursor-pointer"
                        />
                        <span className="w-7 text-right font-mono text-cyan-300">{ctxEl.style.bgPositionX ?? 50}%</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="w-8 text-slate-400">Pan Y</span>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={ctxEl.style.bgPositionY ?? 50}
                          onChange={(e) =>
                            onUpdateElement(
                              ctxFrame.id,
                              ctxEl.id,
                              { style: { ...ctxEl.style, bgPositionY: Number(e.target.value) } },
                              true
                            )
                          }
                          className="flex-1 h-1 accent-cyan-400 cursor-pointer"
                        />
                        <span className="w-7 text-right font-mono text-cyan-300">{ctxEl.style.bgPositionY ?? 50}%</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="w-8 text-slate-400">Zoom</span>
                        <input
                          type="range"
                          min={50}
                          max={250}
                          value={ctxEl.style.bgScale ?? 100}
                          onChange={(e) =>
                            onUpdateElement(
                              ctxFrame.id,
                              ctxEl.id,
                              { style: { ...ctxEl.style, bgScale: Number(e.target.value) } },
                              true
                            )
                          }
                          className="flex-1 h-1 accent-violet-400 cursor-pointer"
                        />
                        <span className="w-7 text-right font-mono text-violet-300">{ctxEl.style.bgScale ?? 100}%</span>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-3 gap-1">
                    {onCopyElement && (
                      <button
                        type="button"
                        onClick={() => {
                          onCopyElement(ctxFrame.id, ctxEl.id);
                          setContextMenu(null);
                        }}
                        className="py-1.5 rounded-lg bg-white/5 hover:bg-violet-600/25 text-center cursor-pointer"
                      >
                        Copy
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setCopiedStyle({ ...ctxEl.style });
                        setCtxStatusTip('Style copied!');
                      }}
                      className="py-1.5 rounded-lg bg-white/5 hover:bg-violet-600/25 text-center cursor-pointer"
                    >
                      Copy Style
                    </button>
                    {copiedStyle ? (
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateElement(ctxFrame.id, ctxEl.id, { style: { ...copiedStyle } }, true);
                          setCtxStatusTip('Style pasted!');
                        }}
                        className="py-1.5 rounded-lg bg-violet-600/30 hover:bg-violet-600/45 text-violet-100 font-semibold text-center cursor-pointer"
                      >
                        Paste Style
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          const prevFill = ctxEl.style.shapeColor || ctxEl.style.backgroundColor;
                          const prevStroke = ctxEl.style.shapeStrokeColor || ctxEl.style.borderColor;
                          onUpdateElement(
                            ctxFrame.id,
                            ctxEl.id,
                            {
                              style: {
                                ...ctxEl.style,
                                shapeColor: prevStroke,
                                shapeStrokeColor: prevFill,
                                shapeStrokeWidth: Math.max(2, ctxEl.style.shapeStrokeWidth || 2),
                              },
                            },
                            true
                          );
                          setCtxStatusTip('Swapped fill & stroke');
                        }}
                        className="py-1.5 rounded-lg bg-white/5 hover:bg-violet-600/25 text-center cursor-pointer"
                      >
                        Swap F/S
                      </button>
                    )}
                    {onPasteElement && hasClipboard && (
                      <button
                        type="button"
                        onClick={() => {
                          onPasteElement();
                          setContextMenu(null);
                        }}
                        className="py-1.5 rounded-lg bg-white/5 hover:bg-violet-600/25 text-center cursor-pointer"
                      >
                        Paste
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        onDuplicateElement(ctxFrame.id, ctxEl.id);
                        setContextMenu(null);
                      }}
                      className="py-1.5 rounded-lg bg-white/5 hover:bg-violet-600/25 text-center cursor-pointer"
                    >
                      Duplicate
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const cssText = `width: ${ctxEl.width}px; height: ${ctxEl.height}px; border-radius: ${ctxEl.style.borderRadius}px; background: ${ctxEl.style.fillType === 'none' ? 'transparent' : ctxEl.style.backgroundColor}; opacity: ${ctxEl.opacity};`;
                        navigator.clipboard?.writeText(cssText).catch(() => {});
                        setCtxStatusTip('CSS copied!');
                      }}
                      className="py-1.5 rounded-lg bg-white/5 hover:bg-cyan-500/25 text-cyan-200 text-center cursor-pointer"
                    >
                      Copy CSS
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onReorderElementZ(ctxFrame.id, ctxEl.id, 'front');
                        setContextMenu(null);
                      }}
                      className="py-1.5 rounded-lg bg-white/5 hover:bg-violet-600/25 text-center cursor-pointer"
                    >
                      Front
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onReorderElementZ(ctxFrame.id, ctxEl.id, 'back');
                        setContextMenu(null);
                      }}
                      className="py-1.5 rounded-lg bg-white/5 hover:bg-violet-600/25 text-center cursor-pointer"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const target = page.frames.find((f) => f.id !== ctxFrame.id);
                        if (target) {
                          onCreateConnection(ctxFrame.id, ctxEl.id, target.id);
                        }
                        setContextMenu(null);
                      }}
                      className="py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/30 text-cyan-300 flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Link2 className="w-3 h-3" />
                      <span>Link</span>
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    triggerCanvasDeleteWithAnim(`el:${ctxEl.id}`, () => {
                      onDeleteElement(ctxFrame.id, ctxEl.id);
                      setContextMenu(null);
                    })
                  }
                  className={`w-full py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 font-semibold text-center cursor-pointer transition-all duration-200 ${
                    exitingDeleteId === `el:${ctxEl.id}`
                      ? 'scale-75 opacity-0'
                      : 'scale-100'
                  }`}
                >
                  Delete Selected Layer
                </button>
              </div>
            </MovableContextPopup>
          );
        })()}

      {/* UNIVERSAL FRAME / INDEX / CANVAS RIGHT-CLICK QUICK EDITOR */}
      {contextMenu &&
        contextMenu.kind === 'frame' &&
        (() => {
          const ctxFrame = page.frames.find((f) => f.id === contextMenu.frameId) || page.frames[0];
          if (!ctxFrame) return null;

          const frameBgSwatches = [
            { label: 'Obsidian', type: 'solid' as const, value: '#0A0E1C' },
            {
              label: 'Aurora',
              type: 'gradient' as const,
              value: 'linear-gradient(155deg, #0D1226 0%, #1F164A 52%, #07222E 100%)',
            },
            {
              label: 'Emerald',
              type: 'gradient' as const,
              value: 'linear-gradient(155deg, #071712 0%, #123629 52%, #081C18 100%)',
            },
            {
              label: 'Crimson',
              type: 'gradient' as const,
              value: 'linear-gradient(155deg, #1B0910 0%, #3E1224 55%, #120918 100%)',
            },
            {
              label: 'Snow',
              type: 'solid' as const,
              value: '#F8FAFC',
            },
          ];

          const frameHistCounts = getFrameHistoryCounts
            ? getFrameHistoryCounts(ctxFrame.id)
            : { past: 0, future: 0 };

          return (
            <MovableContextPopup
              initialX={contextMenu.x}
              initialY={contextMenu.y}
              storageKey="designx_frame_ctx_popup_pos_v1"
              headerIcon={<Sparkles className="w-3.5 h-3.5 text-cyan-300 shrink-0" />}
              headerTitle={`Index / Frame Editor · ${ctxFrame.name}`}
              onClose={() => setContextMenu(null)}
              headerClassName="bg-[#121B36]"
              className="w-[312px] rounded-2xl bg-[#0D1326]/98 border border-cyan-500/35 shadow-[0_24px_70px_rgba(0,0,0,0.88)] backdrop-blur-xl text-xs text-slate-200 overflow-hidden"
            >

              <div className="p-3 space-y-2.5 max-h-[80vh] overflow-y-auto">
                {/* Blank Frame Write Code (Live HTML / CSS / JS / React Preview) */}
                {onOpenFrameCodeWrite && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenFrameCodeWrite(ctxFrame.id);
                      setContextMenu(null);
                    }}
                    className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 hover:brightness-110 text-white text-[11px] font-bold flex items-center justify-center gap-1.5 shadow-lg cursor-pointer"
                  >
                    <FileCode2 className="w-3.5 h-3.5" />
                    <span>Write Code (Live HTML / React Preview)</span>
                  </button>
                )}

                {/* Frame-Only Undo / Redo */}
                {onFrameUndo && onFrameRedo && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={frameHistCounts.past === 0}
                      onClick={() => onFrameUndo(ctxFrame.id)}
                      className="flex-1 py-1.5 px-2 rounded-lg bg-white/6 hover:bg-cyan-500/20 disabled:opacity-35 border border-white/10 text-[11px] font-semibold text-white flex items-center justify-center gap-1"
                    >
                      <Undo2 className="w-3 h-3 text-cyan-300" />
                      <span>Frame Undo ({frameHistCounts.past})</span>
                    </button>
                    <button
                      type="button"
                      disabled={frameHistCounts.future === 0}
                      onClick={() => onFrameRedo(ctxFrame.id)}
                      className="flex-1 py-1.5 px-2 rounded-lg bg-white/6 hover:bg-violet-500/25 disabled:opacity-35 border border-white/10 text-[11px] font-semibold text-white flex items-center justify-center gap-1"
                    >
                      <Redo2 className="w-3 h-3 text-violet-300" />
                      <span>Redo ({frameHistCounts.future})</span>
                    </button>
                  </div>
                )}

                {/* Ask Jarvis Anything for This Index / Frame */}
                {onScopedFrameAIEdit && (
                  <div className="space-y-1.5">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
                      Ask Jarvis (Edit Index / Frame Anything)
                    </div>
                    <div className="flex gap-1">
                      <input
                        autoFocus
                        value={ctxAiPrompt}
                        onChange={(e) => setCtxAiPrompt(e.target.value)}
                        onKeyDown={async (e) => {
                          if (e.key === 'Enter' && ctxAiPrompt.trim() && !ctxBusy) {
                            setCtxBusy(true);
                            try {
                              await onScopedFrameAIEdit(ctxFrame.id, ctxAiPrompt.trim());
                              setCtxAiPrompt('');
                            } finally {
                              setCtxBusy(false);
                            }
                          }
                        }}
                        placeholder="e.g. Add hero section, set space BG, convert to desktop..."
                        className="flex-1 min-w-0 px-2 py-1.5 rounded-lg bg-[#080C18] border border-cyan-400/35 text-[11px] text-white placeholder:text-slate-500 outline-none focus:border-cyan-400"
                      />
                      <button
                        type="button"
                        disabled={ctxBusy || !ctxAiPrompt.trim()}
                        onClick={async () => {
                          if (!ctxAiPrompt.trim() || ctxBusy) return;
                          setCtxBusy(true);
                          try {
                            await onScopedFrameAIEdit(ctxFrame.id, ctxAiPrompt.trim());
                            setCtxAiPrompt('');
                          } finally {
                            setCtxBusy(false);
                          }
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-violet-600 to-cyan-500 hover:brightness-110 text-white text-[11px] font-semibold disabled:opacity-50"
                      >
                        {ctxBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Ask'}
                      </button>
                    </div>
                  </div>
                )}

                {/* AI Generate Index / Frame Background Image */}
                {onGenerateFrameBgImage && (
                  <div className="space-y-1 pt-1.5 border-t border-white/10">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-violet-300">
                      Index / Frame AI Background Image
                    </div>
                    <div className="flex gap-1">
                      <input
                        value={ctxBgPrompt}
                        onChange={(e) => setCtxBgPrompt(e.target.value)}
                        onKeyDown={async (e) => {
                          if (e.key === 'Enter' && ctxBgPrompt.trim() && !ctxBusy) {
                            setCtxBusy(true);
                            try {
                              await onGenerateFrameBgImage(ctxFrame.id, ctxBgPrompt.trim());
                              setCtxBgPrompt('');
                            } finally {
                              setCtxBusy(false);
                            }
                          }
                        }}
                        placeholder="e.g. Neon Tokyo skyline, luxury marble..."
                        className="flex-1 min-w-0 px-2 py-1.5 rounded-lg bg-[#080C18] border border-[#232F54] text-[11px] text-white placeholder:text-slate-500 outline-none focus:border-violet-400"
                      />
                      <button
                        type="button"
                        disabled={ctxBusy || !ctxBgPrompt.trim()}
                        onClick={async () => {
                          if (!ctxBgPrompt.trim() || ctxBusy) return;
                          setCtxBusy(true);
                          try {
                            await onGenerateFrameBgImage(ctxFrame.id, ctxBgPrompt.trim());
                            setCtxBgPrompt('');
                          } finally {
                            setCtxBusy(false);
                          }
                        }}
                        className="px-2 py-1.5 rounded-lg bg-gradient-to-r from-violet-600 to-cyan-500 text-white text-[10px] font-semibold disabled:opacity-50"
                      >
                        {ctxBusy ? <Loader2 className="w-3 h-3 animate-spin" /> : 'Gen BG'}
                      </button>
                    </div>
                  </div>
                )}

                {/* Upload Index Background Image / Video + Swatches + Blur/Dim */}
                <div className="space-y-2">
                  <div className="grid grid-cols-3 gap-1">
                    <button
                      type="button"
                      onClick={() => frameBgImgInputRef.current?.click()}
                      className="py-1.5 px-1.5 rounded-lg bg-white/5 hover:bg-violet-600/25 border border-white/10 text-[10px] font-semibold flex items-center justify-center gap-1"
                    >
                      <ImageIcon className="w-3 h-3 text-cyan-300" />
                      <span>BG Image</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => frameBgVidInputRef.current?.click()}
                      className="py-1.5 px-1.5 rounded-lg bg-white/5 hover:bg-violet-600/25 border border-white/10 text-[10px] font-semibold flex items-center justify-center gap-1"
                    >
                      <Video className="w-3 h-3 text-fuchsia-300" />
                      <span>BG Video</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateFrame(
                          ctxFrame.id,
                          {
                            backgroundType: 'solid',
                            backgroundColor: '#0A0E1C',
                            backgroundImage: undefined,
                            backgroundVideo: undefined,
                            backgroundBlur: 0,
                            overlayOpacity: 0,
                          },
                          true
                        )
                      }
                      className="py-1.5 px-1.5 rounded-lg bg-white/5 hover:bg-rose-500/20 border border-white/10 text-[10px] font-semibold text-slate-300"
                    >
                      Clear BG
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {frameBgSwatches.map((sw) => (
                        <button
                          key={sw.label}
                          type="button"
                          title={sw.label}
                          onClick={() =>
                            onUpdateFrame(
                              ctxFrame.id,
                              sw.type === 'gradient'
                                ? { backgroundType: 'gradient', gradient: sw.value }
                                : { backgroundType: 'solid', backgroundColor: sw.value },
                              true
                            )
                          }
                          style={{ background: sw.value }}
                          className="w-6 h-6 rounded-md border border-white/25 hover:scale-110 transition-transform"
                        />
                      ))}
                      <input
                        type="color"
                        value={
                          ctxFrame.backgroundColor.startsWith('#')
                            ? ctxFrame.backgroundColor.slice(0, 7)
                            : '#0A0E1C'
                        }
                        onChange={(e) =>
                          onUpdateFrame(
                            ctxFrame.id,
                            { backgroundType: 'solid', backgroundColor: e.target.value },
                            true
                          )
                        }
                        title="Custom Index Background Color"
                        className="w-6 h-6 rounded bg-transparent cursor-pointer"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-400">
                    <label className="flex items-center justify-between gap-1.5">
                      <span>Blur</span>
                      <input
                        type="range"
                        min={0}
                        max={20}
                        value={ctxFrame.backgroundBlur}
                        onChange={(e) =>
                          onUpdateFrame(
                            ctxFrame.id,
                            { backgroundBlur: Number(e.target.value) },
                            true
                          )
                        }
                        className="w-20 accent-cyan-400"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-1.5">
                      <span>Dim</span>
                      <input
                        type="range"
                        min={0}
                        max={85}
                        value={Math.round(ctxFrame.overlayOpacity * 100)}
                        onChange={(e) =>
                          onUpdateFrame(
                            ctxFrame.id,
                            { overlayOpacity: Number(e.target.value) / 100 },
                            true
                          )
                        }
                        className="w-20 accent-violet-500"
                      />
                    </label>
                  </div>
                </div>

                {/* Instant Responsive Device Converter (Desktop / Mobile / Tablet / Laptop) */}
                <div className="space-y-1.5 pt-2 border-t border-white/10">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
                      Convert Total Design To
                    </span>
                    <span className="text-[9px] font-mono text-slate-400">Ctrl+Alt</span>
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {(
                      [
                        { id: 'mobile', label: 'Mobile', Icon: Smartphone },
                        { id: 'tablet', label: 'Tablet', Icon: Tablet },
                        { id: 'laptop', label: 'Laptop', Icon: Laptop },
                        { id: 'desktop', label: 'Desktop', Icon: Monitor },
                      ] as { id: DeviceType; label: string; Icon: React.ComponentType<{ className?: string }> }[]
                    ).map(({ id, label, Icon }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          onReflowDevice(id, 'project');
                          setContextMenu(null);
                        }}
                        className={`py-1.5 px-1 rounded-lg border text-[10px] font-semibold flex flex-col items-center gap-0.5 transition-colors ${
                          ctxFrame.device === id
                            ? 'bg-violet-600/30 border-violet-400 text-white'
                            : 'bg-white/5 hover:bg-cyan-500/20 border-white/10 text-slate-200'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 text-cyan-300" />
                        <span>{label}</span>
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        onClonePairedDevice(ctxFrame.id);
                        setContextMenu(null);
                      }}
                      className="py-1.5 px-2 rounded-lg bg-cyan-500/12 hover:bg-cyan-500/25 border border-cyan-400/25 text-[10px] font-semibold text-cyan-200 flex items-center justify-center gap-1"
                    >
                      <Columns2 className="w-3 h-3" />
                      <span>Paired {ctxFrame.device === 'mobile' ? 'Desktop' : 'Mobile'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onAutoPolishFrame(ctxFrame.id);
                        setContextMenu(null);
                      }}
                      className="py-1.5 px-2 rounded-lg bg-violet-500/15 hover:bg-violet-500/30 border border-violet-400/25 text-[10px] font-semibold text-violet-200 flex items-center justify-center gap-1"
                    >
                      <Wand2 className="w-3 h-3" />
                      <span>Auto-Polish</span>
                    </button>
                  </div>
                </div>

                {/* Quick Insert Element directly onto this Frame / Index */}
                <div className="space-y-1.5 pt-2 border-t border-white/10">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Quick Add Layer
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    {(
                      [
                        { type: 'text', label: 'Text', Icon: TypeIcon },
                        { type: 'button', label: 'Btn', Icon: Square },
                        { type: 'card', label: 'Card', Icon: LayoutList },
                        { type: 'image', label: 'Img', Icon: ImageIcon },
                        { type: 'navbar', label: 'Nav', Icon: PanelTop },
                      ] as { type: ElementType; label: string; Icon: React.ComponentType<{ className?: string }> }[]
                    ).map(({ type, label, Icon }) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => {
                          onDropNewElement(
                            ctxFrame.id,
                            type,
                            Math.max(20, Math.round(ctxFrame.width / 2 - 90)),
                            Math.min(ctxFrame.height - 90, 96 + (ctxFrame.elements.length % 5) * 32)
                          );
                          setContextMenu(null);
                        }}
                        className="py-1.5 rounded-lg bg-white/5 hover:bg-violet-600/25 border border-white/10 text-[9px] font-semibold flex flex-col items-center gap-0.5 text-slate-200"
                      >
                        <Icon className="w-3 h-3 text-violet-300" />
                        <span>{label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Paste & Export Footer */}
                <div className="pt-1.5 border-t border-white/10 grid grid-cols-3 gap-1 text-[10px]">
                  {onPasteElement && hasClipboard && (
                    <button
                      type="button"
                      onClick={() => {
                        onPasteElement();
                        setContextMenu(null);
                      }}
                      className="py-1.5 rounded-lg bg-white/5 hover:bg-violet-600/25 font-semibold text-center"
                    >
                      Paste Layer
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      exportFrameRaster(ctxFrame, 'png', 3);
                      setContextMenu(null);
                    }}
                    className="py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/30 text-cyan-200 font-semibold flex items-center justify-center gap-1"
                  >
                    <Download className="w-3 h-3" />
                    <span>PNG 3x</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      downloadFrameSVG(ctxFrame);
                      setContextMenu(null);
                    }}
                    className="py-1.5 rounded-lg bg-violet-500/15 hover:bg-violet-500/30 text-violet-200 font-semibold flex items-center justify-center gap-1"
                  >
                    <FileCode2 className="w-3 h-3" />
                    <span>SVG</span>
                  </button>
                </div>
              </div>
            </MovableContextPopup>
          );
        })()}

      {/* Floating Multi-Select Action Bar (Cut / Copy / Paste / Delete / Copy Style) */}
      {selectedFrameId && selectedElementIds.length > 1 && (
        <div className="absolute bottom-20 left-1/2 -translate-x-1/2 z-40 px-3 py-2 rounded-2xl bg-[#0C1326]/95 border border-cyan-400/50 shadow-2xl backdrop-blur-xl flex items-center gap-1.5 text-xs">
          <span className="px-2 py-0.5 rounded-lg bg-cyan-500/20 text-cyan-200 font-bold text-[11px]">
            {selectedElementIds.length} Selected
          </span>
          {onCutSelected && (
            <button type="button" onClick={onCutSelected} className="px-2.5 py-1 rounded-lg bg-white/8 hover:bg-amber-500/25 text-slate-100 font-semibold">
              Cut
            </button>
          )}
          {onCopyElement && selectedElementId && (
            <button type="button" onClick={() => onCopyElement(selectedFrameId, selectedElementId)} className="px-2.5 py-1 rounded-lg bg-white/8 hover:bg-violet-500/30 text-slate-100 font-semibold">
              Copy
            </button>
          )}
          {onPasteElement && hasClipboard && (
            <button type="button" onClick={onPasteElement} className="px-2.5 py-1 rounded-lg bg-white/8 hover:bg-cyan-500/25 text-cyan-200 font-semibold">
              Paste
            </button>
          )}
          {onCopyStyle && selectedElementId && (() => {
            const fr = page.frames.find((f) => f.id === selectedFrameId);
            const el = fr?.elements.find((x) => x.id === selectedElementId);
            return el ? (
              <button type="button" onClick={() => onCopyStyle(el)} className="px-2.5 py-1 rounded-lg bg-white/8 hover:bg-violet-500/30 text-violet-200 font-semibold">
                Copy Style
              </button>
            ) : null;
          })()}
          {hasCopiedStyle && onPasteStyle && (
            <button type="button" onClick={onPasteStyle} className="px-2.5 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/35 text-cyan-100 font-semibold">
              Paste Style
            </button>
          )}
          {onDeleteSelected && (
            <button type="button" onClick={onDeleteSelected} className="px-2.5 py-1 rounded-lg bg-rose-500/25 hover:bg-rose-500/45 text-rose-100 font-semibold">
              Delete
            </button>
          )}
          <button
            type="button"
            onClick={() => onSelectElement(selectedFrameId, null)}
            className="px-2 py-1 rounded-lg text-slate-400 hover:text-white"
          >
            Clear
          </button>
        </div>
      )}

      {/* Interactive Image Crop Modal for canvas image elements */}
      <ImageCropModal
        isOpen={Boolean(croppingEl)}
        imageSrc={croppingEl?.src || ''}
        title={`Crop Image — ${croppingEl?.name || ''}`}
        onClose={() => setCroppingEl(null)}
        onApplyCrop={(croppedUrl) => {
          if (!croppingEl) return;
          const fr = page.frames.find((f) => f.id === croppingEl.frameId);
          const el = fr?.elements.find((x) => x.id === croppingEl.elementId);
          if (fr && el) {
            onUpdateElement(
              fr.id,
              el.id,
              { props: { ...el.props, imageSrc: croppedUrl } },
              true
            );
            onNotify?.(`Cropped "${el.name}"`);
          }
          setCroppingEl(null);
        }}
      />
    </div>
  );
};
