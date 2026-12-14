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
import { DesignPage, DeviceType, PrototypeConnection } from '../types/design';
import { CanvasElementRenderer } from './CanvasElementRenderer';
import { ScrollAnchorDockOverlay } from './ScrollAnchorDockOverlay';
import { reflowFrameToDevice } from '../utils/responsiveReflow';
import { buildImportedPreviewDoc } from '../utils/reactProjectRunner';

interface LivePrototypePreviewProps {
  isOpen: boolean;
  onClose: () => void;
  page: DesignPage;
  initialFrameId?: string | null;
  initialDevice?: DeviceType;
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

  useEffect(() => {
    if (!isOpen) return;
    const startId = initialFrameId || page.frames[0]?.id || '';
    const startFrame = page.frames.find((f) => f.id === startId) || page.frames[0];
    setHistory([startId]);
    setResponsiveMode(mapDeviceToMode(initialDevice || startFrame?.device));
    setTransitionTick((t) => t + 1);
    setPreviewScrollTop(0);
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

  const importedPreviewDoc = useMemo(
    () => (isLiveImportedCode && page.importedCode ? buildImportedPreviewDoc(page.importedCode) : ''),
    [isLiveImportedCode, page.importedCode]
  );

  // Reflow visual canvas frames accurately when simulating a different device viewport
  const activeFrame = useMemo(() => {
    if (!rawActiveFrame) return null;
    if (isLiveImportedCode || responsiveMode === 'native') return rawActiveFrame;
    const rawMode = mapDeviceToMode(rawActiveFrame.device);
    if (rawMode === responsiveMode) return rawActiveFrame;
    return reflowFrameToDevice(rawActiveFrame, responsiveMode);
  }, [rawActiveFrame, isLiveImportedCode, responsiveMode]);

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
            {isLiveImportedCode && importedPreviewDoc ? (
              <div className="w-full h-full flex flex-col bg-white">
                {/* Browser / Device Simulation Top Bar */}
                {!isMobileLike && (
                  <div className="h-8 px-3 bg-[#0E1426] border-b border-white/10 flex items-center justify-between shrink-0">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
                    </div>
                    <div className="px-3 py-0.5 rounded-md bg-[#070B16] border border-white/10 text-[10px] font-mono text-slate-300 truncate max-w-[60%]">
                      localhost:3000/{page.importedCode?.projectName.toLowerCase().replace(/\s+/g, '-')} · {deviceSpec.label}
                    </div>
                    <span className="text-[10px] font-bold text-emerald-400 uppercase">Live</span>
                  </div>
                )}
                {isMobileLike && (
                  <div className="h-7 px-5 bg-[#090D18] text-white/90 flex items-center justify-between text-[10px] font-semibold shrink-0">
                    <span>9:41</span>
                    <div className="w-16 h-3.5 rounded-full bg-black border border-white/15" />
                    <span>5G</span>
                  </div>
                )}
                <iframe
                  key={`live_sim_${page.id}_${responsiveMode}_${page.importedCode?.liveRevision || 0}_${iframeReloadKey}`}
                  title={`Live Simulation - ${page.importedCode?.projectName}`}
                  sandbox="allow-scripts allow-forms allow-modals allow-same-origin"
                  srcDoc={importedPreviewDoc}
                  className="flex-1 w-full border-0 bg-white"
                />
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
                      return (
                        <div
                          key={el.id}
                          style={{
                            position: 'absolute',
                            left: el.x,
                            top: el.y,
                            width: el.width,
                            height: el.height,
                            opacity: el.opacity,
                            transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
                            zIndex: el.zIndex,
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
                            onTriggerInteraction={(trigger) => {
                              const match = matchingConns.find((c) => c.trigger === trigger);
                              if (match) executeConnection(match);
                            }}
                          />
                        </div>
                      );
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
    </div>
  );
};
