import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Laptop,
  Maximize2,
  Minimize2,
  Monitor,
  RefreshCw,
  RotateCcw,
  Smartphone,
  Sparkles,
  Tablet,
  X,
} from 'lucide-react';
import { DesignElement, DesignPage, DeviceType, ImportedCodebaseMeta, PrototypeConnection } from '../types/design';
import { CanvasElementRenderer } from './CanvasElementRenderer';
import { IdxWebPreviewFrame } from './IdxWebPreviewFrame';
import { ScrollAnchorDockOverlay } from './ScrollAnchorDockOverlay';
import { reflowFrameToDevice } from '../utils/responsiveReflow';
import { ensureGoogleFontLoaded } from '../data/themesAndCatalogs';
import { executeElementCustomScript, validateInputValue } from '../utils/inputValidation';
import { evaluateMotionPathAtTime } from '../utils/motionPathEngine';

interface LivePrototypePreviewProps {
  isOpen: boolean;
  onClose: () => void;
  page: DesignPage;
  initialFrameId?: string | null;
  initialDevice?: DeviceType;
  onUpdateImportedMeta?: (patch: Partial<ImportedCodebaseMeta>) => void;
}

type ResponsiveMode = 'native' | 'mobile' | 'tablet' | 'laptop' | 'desktop';

const DEVICE_VIEWPORT_MAP: Record<
  Exclude<ResponsiveMode, 'native'>,
  { width: number; height: number; radius: number; label: string }
> = {
  mobile: { width: 390, height: 844, radius: 40, label: 'Mobile (390×844)' },
  tablet: { width: 768, height: 1024, radius: 28, label: 'Tablet (768×1024)' },
  laptop: { width: 1280, height: 760, radius: 14, label: 'Laptop (1280×760)' },
  desktop: { width: 1440, height: 900, radius: 12, label: 'Desktop (1440×900)' },
};

function mapDeviceToMode(device?: DeviceType): ResponsiveMode {
  if (!device) return 'native';
  if (device === 'mobile' || device === 'iphone' || device === 'android') return 'mobile';
  if (device === 'tablet') return 'tablet';
  if (device === 'laptop') return 'laptop';
  if (device === 'desktop') return 'desktop';
  return 'native';
}

export const LivePrototypePreview: React.FC<LivePrototypePreviewProps> = ({
  isOpen,
  onClose,
  page,
  initialFrameId,
  initialDevice,
  onUpdateImportedMeta,
}) => {
  const firstId = initialFrameId || page.frames[0]?.id || '';
  const [history, setHistory] = useState<string[]>([firstId]);
  const [transitionKind, setTransitionKind] = useState<string>('dissolve');
  const [responsiveMode, setResponsiveMode] = useState<ResponsiveMode>(() =>
    mapDeviceToMode(initialDevice)
  );
  const [showHotspots, setShowHotspots] = useState(true);
  const [fitToStage, setFitToStage] = useState(true);
  const [transitionTick, setTransitionTick] = useState(0);
  const [previewScrollTop, setPreviewScrollTop] = useState(0);
  const [iframeReloadKey, setIframeReloadKey] = useState(0);

  const stageRef = useRef<HTMLDivElement>(null);
  const [stageSize, setStageSize] = useState({ width: 1200, height: 780 });

  const [previewInputs, setPreviewInputs] = useState<Record<string, string>>({});
  const [inputErrors, setInputErrors] = useState<Record<string, string>>({});
  const [previewToasts, setPreviewToasts] = useState<
    { id: string; text: string; tone: 'info' | 'success' | 'error' }[]
  >([]);

  const pushPreviewToast = (text: string, tone: 'info' | 'success' | 'error' = 'info') => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setPreviewToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    setTimeout(() => {
      setPreviewToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  };

  useEffect(() => {
    if (!isOpen) return;
    const startId = initialFrameId || page.frames[0]?.id || '';
    const startFrame = page.frames.find((f) => f.id === startId) || page.frames[0];
    setHistory([startId]);
    setResponsiveMode(mapDeviceToMode(initialDevice || startFrame?.device));
    setTransitionTick((t) => t + 1);
    setPreviewScrollTop(0);
    setInputErrors({});
  }, [isOpen, initialFrameId, initialDevice, page.id]);

  useEffect(() => {
    if (!isOpen || !stageRef.current) return;
    const el = stageRef.current;
    const update = () => {
      setStageSize({ width: el.clientWidth || 1200, height: el.clientHeight || 780 });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [isOpen]);

  const activeFrameId = history[history.length - 1];
  const rawActiveFrame = page.frames.find((f) => f.id === activeFrameId) || page.frames[0] || null;

  const isLiveImportedCode = Boolean(
    page.importedCode &&
      page.importedCode.files.length > 0 &&
      (rawActiveFrame?.liveCodePreview || (rawActiveFrame && rawActiveFrame.elements.length === 0))
  );

  // Reflow visual canvas frames accurately when simulating a different device viewport
  const activeFrame = useMemo(() => {
    if (!rawActiveFrame) return null;
    if (isLiveImportedCode || responsiveMode === 'native') return rawActiveFrame;
    const rawMode = mapDeviceToMode(rawActiveFrame.device);
    if (rawMode === responsiveMode) return rawActiveFrame;
    return reflowFrameToDevice(rawActiveFrame, responsiveMode);
  }, [rawActiveFrame, isLiveImportedCode, responsiveMode]);

  const [motionElapsedSec, setMotionElapsedSec] = useState(0);
  const hasMotionPaths = useMemo(
    () =>
      Boolean(
        activeFrame?.elements.some(
          (el) =>
            el.visible &&
            Boolean(el.animation.motionPath?.enabled) &&
            (el.animation.motionPath?.points.length || 0) >= 2
        )
      ),
    [activeFrame]
  );

  useEffect(() => {
    if (!isOpen || !hasMotionPaths) {
      setMotionElapsedSec(0);
      return;
    }
    const start = performance.now();
    let rafId = 0;
    const tick = (now: number) => {
      setMotionElapsedSec((now - start) / 1000);
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isOpen, hasMotionPaths, activeFrame?.id, transitionTick]);

  useEffect(() => {
    if (!isOpen || !activeFrame) return;
    activeFrame.elements.forEach((el) => {
      if (el.style.fontFamily) ensureGoogleFontLoaded(el.style.fontFamily);
    });
  }, [isOpen, activeFrame]);

  if (!isOpen || !activeFrame) return null;

  const frameConns = page.connections.filter((c) => c.fromFrameId === activeFrame.id);

  const executeConnection = (conn: PrototypeConnection) => {
    setTransitionKind(conn.transition);
    setTransitionTick((t) => t + 1);
    setPreviewScrollTop(0);
    if (conn.action === 'back') {
      setHistory((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
    } else if (conn.toFrameId) {
      setHistory((prev) => [...prev, conn.toFrameId]);
    }
  };

  const navigateByTarget = (targetFrameNameOrId: string) => {
    const found =
      page.frames.find((f) => f.id === targetFrameNameOrId) ||
      page.frames.find((f) => f.name.toLowerCase() === targetFrameNameOrId.toLowerCase());
    if (found) {
      setTransitionKind('dissolve');
      setTransitionTick((t) => t + 1);
      setPreviewScrollTop(0);
      setHistory((prev) => [...prev, found.id]);
    } else {
      pushPreviewToast(`Target screen "${targetFrameNameOrId}" not found`, 'error');
    }
  };

  const handleElementInputChange = (el: DesignElement, nextVal: string) => {
    const key = `${activeFrame.id}:${el.id}`;
    setPreviewInputs((prev) => ({ ...prev, [key]: nextVal }));
    const res = validateInputValue(nextVal, el.props.inputValidation, {
      requireNonEmptyOnSubmit: false,
    });
    setInputErrors((prev) => {
      const next = { ...prev };
      if (!res.valid && res.reason) {
        next[key] = res.reason;
      } else {
        delete next[key];
      }
      return next;
    });
  };

  const handlePreviewElementClick = (el: DesignElement) => {
    const matchingConns = frameConns.filter((c) => c.fromElementId === el.id);
    const isActionTrigger =
      el.type === 'button' ||
      Boolean(el.props.customScript) ||
      Boolean(el.props.linkUrl) ||
      matchingConns.length > 0;

    if (isActionTrigger && (el.type === 'button' || el.props.customScript || matchingConns.length > 0)) {
      const frameInputs = activeFrame.elements.filter(
        (item) =>
          item.visible &&
          (item.type === 'input' || item.type === 'password' || item.type === 'searchbar')
      );
      const nextErrors: Record<string, string> = {};
      let firstErrorMsg: string | null = null;

      for (const inp of frameInputs) {
        const key = `${activeFrame.id}:${inp.id}`;
        const val = previewInputs[key] || '';
        const rule =
          inp.props.inputValidation && inp.props.inputValidation.mode !== 'any'
            ? inp.props.inputValidation
            : el.props.inputValidation && el.props.inputValidation.mode !== 'any'
              ? el.props.inputValidation
              : undefined;
        if (rule) {
          const check = validateInputValue(val, rule, { requireNonEmptyOnSubmit: true });
          if (!check.valid && check.reason) {
            nextErrors[key] = check.reason;
            if (!firstErrorMsg) {
              firstErrorMsg = `${inp.props.placeholder || inp.name}: ${check.reason}`;
            }
          }
        }
      }

      if (firstErrorMsg) {
        setInputErrors((prev) => ({ ...prev, ...nextErrors }));
        pushPreviewToast(firstErrorMsg, 'error');
        return;
      }
    }

    if (el.props.customScript) {
      const inputsSnapshot: Record<string, string> = {};
      activeFrame.elements.forEach((item) => {
        if (item.type === 'input' || item.type === 'password' || item.type === 'searchbar') {
          const val = previewInputs[`${activeFrame.id}:${item.id}`] || '';
          inputsSnapshot[item.id] = val;
          inputsSnapshot[item.name] = val;
          if (item.props.placeholder) inputsSnapshot[item.props.placeholder] = val;
        }
      });
      const scriptRes = executeElementCustomScript(el.props.customScript, {
        element: el,
        frame: activeFrame,
        inputs: inputsSnapshot,
        toast: pushPreviewToast,
        navigate: navigateByTarget,
        goBack: () => setHistory((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev)),
      });
      if (!scriptRes.ok) return;
    }

    if (el.props.linkUrl && /^https?:\/\//i.test(el.props.linkUrl)) {
      const a = document.createElement('a');
      a.href = el.props.linkUrl;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.click();
      return;
    }

    const clickConn = matchingConns.find((c) => c.trigger === 'onClick');
    if (clickConn) {
      executeConnection(clickConn);
    }
  };

  // Exact device viewport dimensions (real responsive simulation, not just shrinking)
  const deviceSpec =
    responsiveMode === 'native'
      ? {
          width: activeFrame.width,
          height: activeFrame.height,
          radius: activeFrame.borderRadius,
          label: `Native (${activeFrame.width}×${activeFrame.height})`,
        }
      : DEVICE_VIEWPORT_MAP[responsiveMode];

  const viewportWidth = deviceSpec.width;
  const viewportHeight = deviceSpec.height;

  const availW = Math.max(320, stageSize.width - 56);
  const availH = Math.max(320, stageSize.height - 72);
  const scaleFactor = fitToStage
    ? Math.min(1, availW / Math.max(viewportWidth, 1), availH / Math.max(viewportHeight, 1))
    : 1;

  const scaledW = Math.round(viewportWidth * scaleFactor);
  const scaledH = Math.round(viewportHeight * scaleFactor);

  const contentHeight = Math.max(
    viewportHeight,
    activeFrame.scrollContentHeight || 0,
    activeFrame.elements.reduce((acc, el) => Math.max(acc, el.y + el.height + 40), viewportHeight)
  );
  const maxScroll = isLiveImportedCode ? 0 : Math.max(0, contentHeight - viewportHeight);
  const clampedScroll = Math.min(maxScroll, Math.max(0, previewScrollTop));

  const isMobileLike =
    responsiveMode === 'mobile' ||
    (responsiveMode === 'native' &&
      (activeFrame.device === 'mobile' ||
        activeFrame.device === 'iphone' ||
        activeFrame.device === 'android'));

  const isTabletLike =
    responsiveMode === 'tablet' || (responsiveMode === 'native' && activeFrame.device === 'tablet');

  const transitionAnimClass =
    transitionKind === 'slide' || transitionKind === 'push' || transitionKind === 'moveIn'
      ? 'dx-anim-slideLeft'
      : transitionKind === 'instant'
        ? ''
        : 'dx-anim-fadeIn';

  const frameBgStyle: React.CSSProperties =
    activeFrame.backgroundType === 'gradient'
      ? { background: activeFrame.gradient }
      : activeFrame.backgroundType === 'image' && activeFrame.backgroundImage
        ? {
            backgroundImage: `url(${activeFrame.backgroundImage})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }
        : { backgroundColor: activeFrame.backgroundColor };

  return (
    <div className="fixed inset-0 z-50 bg-[#05070E]/95 backdrop-blur-xl flex flex-col">
      {/* Top Preview Controls */}
      <div className="px-4 sm:px-6 py-3 border-b border-[#1C243D] bg-[#080B15] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          {!isLiveImportedCode && (
            <>
              <button
                type="button"
                disabled={history.length <= 1}
                onClick={() => {
                  setHistory((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
                  setPreviewScrollTop(0);
                }}
                className="px-2.5 py-1.5 rounded-lg bg-[#11172A] border border-[#1E2744] text-xs text-slate-200 flex items-center gap-1.5 disabled:opacity-40 hover:bg-[#192340]"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setHistory([page.frames[0]?.id || '']);
                  setTransitionTick((t) => t + 1);
                  setPreviewScrollTop(0);
                }}
                className="px-2.5 py-1.5 rounded-lg bg-[#11172A] border border-[#1E2744] text-xs text-slate-200 flex items-center gap-1.5 hover:bg-[#192340]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restart</span>
              </button>
            </>
          )}
          {isLiveImportedCode && (
            <button
              type="button"
              onClick={() => setIframeReloadKey((k) => k + 1)}
              className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-400/35 text-xs font-semibold text-emerald-200 flex items-center gap-1.5 hover:bg-emerald-500/25"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reload App</span>
            </button>
          )}
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-white">
              {isLiveImportedCode ? page.importedCode?.projectName : activeFrame.name}
            </span>
            <span className="px-2 py-0.5 rounded-md bg-cyan-500/15 border border-cyan-400/30 text-[10px] font-mono text-cyan-200 tabular-nums">
              {viewportWidth}×{viewportHeight} · {Math.round(scaleFactor * 100)}%
            </span>
          </div>
        </div>

        {/* Responsive Device Breakpoint Switcher */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#11172A] border border-[#1E2744]">
          {(
            [
              { id: 'mobile', label: 'Mobile', Icon: Smartphone },
              { id: 'tablet', label: 'Tablet', Icon: Tablet },
              { id: 'laptop', label: 'Laptop', Icon: Laptop },
              { id: 'desktop', label: 'Desktop', Icon: Monitor },
              { id: 'native', label: 'Native', Icon: Sparkles },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setResponsiveMode(id);
                setPreviewScrollTop(0);
              }}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors ${
                responsiveMode === id
                  ? 'bg-gradient-to-r from-violet-600 to-cyan-500 text-white shadow-[0_0_12px_rgba(34,211,238,0.3)]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFitToStage((v) => !v)}
            title={fitToStage ? 'Switch to 100% actual pixels' : 'Fit device to screen'}
            className="px-2.5 py-1.5 rounded-lg bg-[#11172A] border border-[#1E2744] text-xs font-medium text-slate-200 hover:text-white flex items-center gap-1.5"
          >
            {fitToStage ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
            <span>{fitToStage ? 'Fit' : '100%'}</span>
          </button>
          {!isLiveImportedCode && (
            <button
              type="button"
              onClick={() => setShowHotspots((v) => !v)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                showHotspots
                  ? 'bg-cyan-500/20 border-cyan-400/40 text-cyan-200'
                  : 'bg-[#11172A] border-[#1E2744] text-slate-400'
              }`}
            >
              Hotspots {showHotspots ? 'On' : 'Off'}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white flex items-center gap-1.5"
          >
            <X className="w-3.5 h-3.5" />
            <span>Exit Preview</span>
          </button>
        </div>
      </div>

      {/* Screen Navigation Bar (when multiple frames exist) */}
      {page.frames.length > 1 && (
        <div className="px-6 py-2 bg-[#070A12] border-b border-white/5 flex items-center justify-center gap-2 overflow-x-auto">
          {page.frames.map((frame) => (
            <button
              key={frame.id}
              type="button"
              onClick={() => {
                setHistory((prev) => [...prev, frame.id]);
                setResponsiveMode(mapDeviceToMode(frame.device));
                setTransitionTick((t) => t + 1);
                setPreviewScrollTop(0);
              }}
              className={`px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                frame.id === activeFrame.id
                  ? 'bg-violet-600/30 border border-violet-500/60 text-white'
                  : 'text-slate-400 hover:text-white bg-white/5'
              }`}
            >
              {frame.name}
            </button>
          ))}
        </div>
      )}

      {/* Interactive Device Simulation Stage */}
      <div
        ref={stageRef}
        className="flex-1 overflow-auto flex items-center justify-center p-6 canvas-dot-grid"
      >
        {/* Outer Scaled Wrapper so flexbox centering & scrollbars match exact scaled dimensions */}
        <div
          style={{
            width: scaledW,
            height: scaledH,
            position: 'relative',
            flexShrink: 0,
          }}
        >
          <div
            key={`${activeFrame.id}_${responsiveMode}_${transitionTick}`}
            onWheel={(e) => {
              if (maxScroll <= 0 || isLiveImportedCode) return;
              e.preventDefault();
              setPreviewScrollTop((prev) =>
                Math.max(0, Math.min(maxScroll, prev + e.deltaY * 0.75))
              );
            }}
            style={{
              width: viewportWidth,
              height: viewportHeight,
              borderRadius: deviceSpec.radius,
              transform: `scale(${scaleFactor})`,
              transformOrigin: 'top left',
              overflow: 'hidden',
            }}
            className={`relative shadow-[0_32px_90px_rgba(0,0,0,0.8)] ${transitionAnimClass} ${
              isMobileLike
                ? 'border-[6px] border-[#1E263D] ring-1 ring-white/20'
                : isTabletLike
                  ? 'border-[5px] border-[#1A2238] ring-1 ring-white/15'
                  : 'border border-white/20'
            }`}
          >
            {isLiveImportedCode && page.importedCode ? (
              <div className="w-full h-full flex flex-col bg-[#0B101C]">
                {isMobileLike && (
                  <div className="h-7 px-5 bg-[#090D18] text-white/90 flex items-center justify-between text-[10px] font-semibold shrink-0">
                    <span>9:41</span>
                    <div className="w-16 h-3.5 rounded-full bg-black border border-white/15" />
                    <span>5G</span>
                  </div>
                )}
                <div className="flex-1 min-h-0">
                  <IdxWebPreviewFrame
                    key={`live_idx_${page.id}_${iframeReloadKey}`}
                    importedCode={page.importedCode}
                    title={`Live IDX Preview - ${page.importedCode.projectName}`}
                    compact={isMobileLike}
                    onUpdateImportedMeta={onUpdateImportedMeta}
                  />
                </div>
              </div>
            ) : (
              <>
                <div
                  style={{
                    ...frameBgStyle,
                    opacity: activeFrame.backgroundOpacity,
                    filter:
                      activeFrame.backgroundBlur > 0
                        ? `blur(${activeFrame.backgroundBlur}px)`
                        : undefined,
                  }}
                  className={`absolute inset-0 ${activeFrame.animatedBackground ? 'dx-bg-animated' : ''}`}
                />

                {activeFrame.backgroundType === 'video' && activeFrame.backgroundVideo && (
                  <video
                    src={activeFrame.backgroundVideo}
                    autoPlay
                    muted
                    loop
                    playsInline
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                )}

                {activeFrame.overlayOpacity > 0 && (
                  <div
                    style={{
                      backgroundColor: activeFrame.overlayColor,
                      opacity: activeFrame.overlayOpacity,
                    }}
                    className="absolute inset-0 pointer-events-none"
                  />
                )}

                <div
                  style={{
                    transform: maxScroll > 0 ? `translateY(-${clampedScroll}px)` : undefined,
                  }}
                  className="relative w-full h-full transition-transform duration-200 ease-out"
                >
                  {[...activeFrame.elements]
                    .filter((el) => el.visible)
                    .sort((a, b) => a.zIndex - b.zIndex)
                    .map((el) => {
                      const matchingConns = frameConns.filter((c) => c.fromElementId === el.id);
                      const isInteractive = matchingConns.length > 0;
                      const mp = el.animation.motionPath;
                      const mpSample =
                        mp?.enabled && mp.points.length >= 2
                          ? evaluateMotionPathAtTime(mp, motionElapsedSec)
                          : null;
                      const renderX = mpSample ? Math.round(mpSample.x - el.width / 2) : el.x;
                      const renderY = mpSample ? Math.round(mpSample.y - el.height / 2) : el.y;
                      const renderHidden = mpSample ? !mpSample.visible : false;
                      const renderRotation =
                        (el.rotation || 0) +
                        (mpSample && (mp?.orientAlongPath || mp?.rotateAlongPath) ? mpSample.angleDeg : 0);
                      const clipBox = mp?.clipToBoxId
                        ? activeFrame.elements.find((b) => b.id === mp.clipToBoxId)
                        : undefined;

                      const node = (
                        <div
                          key={clipBox ? undefined : el.id}
                          style={{
                            position: 'absolute',
                            left: clipBox ? renderX - clipBox.x : renderX,
                            top: clipBox ? renderY - clipBox.y : renderY,
                            width: el.width,
                            height: el.height,
                            opacity: renderHidden ? 0 : el.opacity,
                            transform: renderRotation ? `rotate(${renderRotation.toFixed(1)}deg)` : undefined,
                            zIndex: el.zIndex,
                            pointerEvents: clipBox ? 'auto' : undefined,
                          }}
                          className={
                            isInteractive && showHotspots
                              ? 'ring-2 ring-cyan-400/70 rounded-xl shadow-[0_0_20px_rgba(34,211,238,0.3)]'
                              : ''
                          }
                        >
                          <CanvasElementRenderer
                            element={el}
                            isPreview
                            animationTick={transitionTick}
                            inputValue={previewInputs[`${activeFrame.id}:${el.id}`] ?? ''}
                            onInputValueChange={(_, val) => handleElementInputChange(el, val)}
                            validationError={inputErrors[`${activeFrame.id}:${el.id}`] || null}
                            onPreviewClick={(clickedEl) => handlePreviewElementClick(clickedEl)}
                            onTriggerInteraction={(trigger) => {
                              const match = matchingConns.find((c) => c.trigger === trigger);
                              if (match) executeConnection(match);
                            }}
                          />
                        </div>
                      );

                      if (clipBox) {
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
                            {node}
                          </div>
                        );
                      }

                      return node;
                    })}
                </div>

                {isMobileLike && maxScroll > 0 && (
                  <ScrollAnchorDockOverlay
                    width={viewportWidth}
                    height={viewportHeight}
                    scrollTop={clampedScroll}
                    maxScroll={maxScroll}
                    onScrollToFraction={(frac) => setPreviewScrollTop(Math.round(frac * maxScroll))}
                    onStepScroll={(dir) =>
                      setPreviewScrollTop((prev) =>
                        Math.max(0, Math.min(maxScroll, prev + (dir === 'down' ? 220 : -220)))
                      )
                    }
                  />
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Live Preview Toasts for Input Validation & Custom Scripts */}
      {previewToasts.length > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] flex flex-col items-center gap-2 pointer-events-none">
          {previewToasts.map((t) => (
            <div
              key={t.id}
              className={`px-4 py-2 rounded-xl border text-xs font-medium shadow-2xl backdrop-blur-md ${
                t.tone === 'error'
                  ? 'bg-rose-950/95 border-rose-500/60 text-rose-200'
                  : t.tone === 'success'
                    ? 'bg-emerald-950/95 border-emerald-500/60 text-emerald-200'
                    : 'bg-[#0D1326]/95 border-cyan-400/50 text-cyan-100'
              }`}
            >
              {t.text}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
