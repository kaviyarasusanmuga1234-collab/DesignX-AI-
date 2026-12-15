import React, { useEffect, useMemo, useState } from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import { DesignFrame, DesignPage } from '../types/design';
import { fetchLiveShare } from '../utils/aiClient';
import { polishFrameContrast, reflowFrameToDevice } from '../utils/responsiveReflow';
import { CanvasElementRenderer } from './CanvasElementRenderer';
import { ScrollAnchorDockOverlay } from './ScrollAnchorDockOverlay';

interface LiveSharedViewerProps {
  shareId: string;
}

export const LiveSharedViewer: React.FC<LiveSharedViewerProps> = ({ shareId }) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [projectName, setProjectName] = useState('Live Site');
  const [page, setPage] = useState<DesignPage | null>(null);
  const [singleFrameOnly, setSingleFrameOnly] = useState<boolean>(true);
  const [history, setHistory] = useState<string[]>([]);
  const [animationTick, setAnimationTick] = useState(0);
  const [windowScrollY, setWindowScrollY] = useState(0);
  const [viewport, setViewport] = useState({
    w: typeof window !== 'undefined' ? window.innerWidth : 390,
    h: typeof window !== 'undefined' ? window.innerHeight : 844,
  });

  useEffect(() => {
    const onResize = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };
    const onScroll = () => {
      setWindowScrollY(window.scrollY || document.documentElement.scrollTop || 0);
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    fetchLiveShare(shareId)
      .then((data) => {
        if (!active) return;
        setProjectName(data.projectName || 'Live Site');
        setPage(data.page);
        setSingleFrameOnly(data.singleFrameOnly !== false);
        const startFrame =
          data.activeFrameId && data.page.frames.some((f) => f.id === data.activeFrameId)
            ? data.activeFrameId
            : data.page.frames[0]?.id || '';
        setHistory(startFrame ? [startFrame] : []);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load live website');
        setLoading(false);
      });

    const applyShareUpdate = (msg: {
      projectName?: string;
      page?: DesignPage;
      singleFrameOnly?: boolean;
      activeFrameId?: string | null;
    }) => {
      if (!msg.page) return;
      setProjectName(msg.projectName || 'Live Site');
      setPage(msg.page);
      if (typeof msg.singleFrameOnly === 'boolean') {
        setSingleFrameOnly(msg.singleFrameOnly);
      }
      setAnimationTick((t) => t + 1);
      const frames = msg.page.frames || [];
      setHistory((prev) => {
        if (
          msg.singleFrameOnly !== false &&
          msg.activeFrameId &&
          frames.some((f) => f.id === msg.activeFrameId)
        ) {
          return [msg.activeFrameId];
        }
        if (prev.length && frames.some((f) => f.id === prev[prev.length - 1])) {
          return prev;
        }
        const nextId =
          msg.activeFrameId && frames.some((f) => f.id === msg.activeFrameId)
            ? msg.activeFrameId
            : frames[0]?.id;
        return nextId ? [nextId] : [];
      });
    };

    const isLocalNode =
      typeof window !== 'undefined' &&
      /^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname);

    if (!isLocalNode) {
      const pollId = window.setInterval(() => {
        fetchLiveShare(shareId)
          .then((data) => {
            if (active && data?.page) applyShareUpdate(data);
          })
          .catch(() => {
            // ignore transient poll failures
          });
      }, 6000);
      return () => {
        active = false;
        window.clearInterval(pollId);
      };
    }

    const es = new EventSource(`/api/shares/${encodeURIComponent(shareId)}/events`);
    es.onmessage = (evt) => {
      try {
        const msg = JSON.parse(evt.data);
        if (msg.type === 'update' && msg.page) {
          applyShareUpdate(msg);
        }
      } catch {
        // ignore malformed live event
      }
    };

    return () => {
      active = false;
      es.close();
    };
  }, [shareId]);

  const isPhoneViewport = viewport.w < 640;

  const activeFrame: DesignFrame | null = useMemo(() => {
    if (!page || !page.frames.length) return null;
    const currentId = history[history.length - 1];
    const rawFrame = page.frames.find((f) => f.id === currentId) || page.frames[0];
    if (!rawFrame) return null;

    // On QR mobile scan, automatically normalize wide desktop layouts to 390px Mobile + crisp contrast
    const prepared =
      isPhoneViewport && rawFrame.width > 560
        ? reflowFrameToDevice(rawFrame, 'mobile', { mobileMode: 'tall-canvas' })
        : polishFrameContrast(rawFrame);

    const contentH = Math.max(
      prepared.height,
      prepared.scrollContentHeight || 0,
      prepared.elements.reduce((acc, el) => Math.max(acc, el.y + el.height + 36), prepared.height)
    );
    return contentH > prepared.height ? { ...prepared, height: contentH } : prepared;
  }, [page, history, isPhoneViewport]);

  useEffect(() => {
    if (!activeFrame) return;
    document.title = projectName || activeFrame.name;
  }, [projectName, activeFrame]);

  // True deployed-site responsive scaling:
  const scale = useMemo(() => {
    if (!activeFrame) return 1;
    if (isPhoneViewport) {
      return viewport.w / activeFrame.width;
    }
    const maxDesktopWidth = Math.min(viewport.w, Math.max(activeFrame.width, 1440));
    if (activeFrame.width <= viewport.w) {
      if (activeFrame.width <= 460 && activeFrame.height <= 960) {
        return Math.min(1, (viewport.h - 24) / activeFrame.height);
      }
      return Math.min(maxDesktopWidth / activeFrame.width, 1.05);
    }
    return viewport.w / activeFrame.width;
  }, [activeFrame, viewport, isPhoneViewport]);

  const handleElementTrigger = (elementId: string, trigger: 'onClick' | 'onHover') => {
    if (!page || !activeFrame) return;
    const conn = page.connections.find(
      (c) =>
        c.fromFrameId === activeFrame.id &&
        c.fromElementId === elementId &&
        c.trigger === trigger
    );
    if (!conn) return;
    if (conn.action === 'back') {
      setHistory((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (conn.toFrameId && page.frames.some((f) => f.id === conn.toFrameId)) {
      if (singleFrameOnly && conn.toFrameId === activeFrame.id) return;
      setHistory((prev) => [...prev, conn.toFrameId]);
      setAnimationTick((t) => t + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen w-full bg-[#070A12] text-white flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-cyan-400" />
        <p className="text-sm font-medium text-slate-300">Loading live site...</p>
      </div>
    );
  }

  if (error || !page || !activeFrame) {
    return (
      <div className="min-h-screen w-full bg-[#070A12] text-white flex flex-col items-center justify-center p-6 text-center gap-3">
        <div className="w-12 h-12 rounded-2xl bg-violet-600/20 border border-violet-500/35 flex items-center justify-center text-violet-300">
          <Sparkles className="w-6 h-6" />
        </div>
        <h1 className="text-lg font-bold">Site Unavailable</h1>
        <p className="text-xs text-slate-400 max-w-sm">
          {error || 'This shared page is no longer active. Generate a fresh QR link to preview.'}
        </p>
      </div>
    );
  }

  const frameBg =
    activeFrame.backgroundType === 'gradient'
      ? activeFrame.gradient
      : activeFrame.backgroundColor;

  const scaledWidth = Math.round(activeFrame.width * scale);
  const scaledHeight = Math.round(activeFrame.height * scale);
  const maxPageScroll = Math.max(0, scaledHeight - viewport.h);
  const isScrollable = maxPageScroll > 20;
  const pageBackground = activeFrame.backgroundColor || '#050812';

  return (
    <div
      style={{ backgroundColor: pageBackground }}
      className={`min-h-screen w-full text-white overflow-x-hidden overflow-y-auto flex justify-center relative ${
        isScrollable ? 'items-start' : 'items-center'
      }`}
    >
      {/* Pure Deployed Website Stage */}
      <div
        style={{
          width: scaledWidth,
          height: scaledHeight,
        }}
        className="relative shrink-0"
      >
        <div
          style={{
            width: activeFrame.width,
            height: activeFrame.height,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
            background: frameBg,
            borderRadius: isPhoneViewport || activeFrame.width >= 900 ? 0 : activeFrame.borderRadius,
          }}
          className={`absolute top-0 left-0 overflow-hidden ${
            activeFrame.animatedBackground ? 'dx-bg-animated' : ''
          } ${
            !isPhoneViewport && activeFrame.width < 900
              ? 'shadow-[0_24px_80px_rgba(0,0,0,0.65)]'
              : ''
          }`}
        >
          {/* Frame Background Image */}
          {activeFrame.backgroundType === 'image' && activeFrame.backgroundImage && (
            <div
              style={{
                backgroundImage: `url("${activeFrame.backgroundImage}")`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                filter:
                  activeFrame.backgroundBlur > 0
                    ? `blur(${activeFrame.backgroundBlur}px)`
                    : undefined,
                opacity: activeFrame.backgroundOpacity,
              }}
              className="absolute inset-0 pointer-events-none"
            />
          )}

          {/* Frame Background Video */}
          {activeFrame.backgroundType === 'video' && activeFrame.backgroundVideo && (
            <video
              src={activeFrame.backgroundVideo}
              autoPlay
              muted
              loop
              playsInline
              className="absolute inset-0 w-full h-full object-cover pointer-events-none"
            />
          )}

          {/* Frame Overlay Scrim */}
          {activeFrame.overlayOpacity > 0 && (
            <div
              style={{
                backgroundColor: activeFrame.overlayColor,
                opacity: activeFrame.overlayOpacity,
              }}
              className="absolute inset-0 pointer-events-none"
            />
          )}

          {/* Interactive Website Elements */}
          {[...activeFrame.elements]
            .filter((el) => el.visible)
            .sort((a, b) => a.zIndex - b.zIndex)
            .map((el) => (
              <div
                key={el.id}
                style={{
                  position: 'absolute',
                  left: el.x,
                  top: el.y,
                  width: el.width,
                  height: el.height,
                  transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
                  opacity: el.opacity,
                  zIndex: el.zIndex,
                }}
              >
                <CanvasElementRenderer
                  element={el}
                  isPreview={true}
                  animationTick={animationTick}
                  onTriggerInteraction={(trigger) => handleElementTrigger(el.id, trigger)}
                />
              </div>
            ))}
        </div>
      </div>

      {/* Interactive 6-Dot Linked Scroll Dock & Sticky Top Anchor on tall mobile sites */}
      {isPhoneViewport && isScrollable && (
        <ScrollAnchorDockOverlay
          isFixedViewport
          width={viewport.w}
          height={viewport.h}
          scrollTop={windowScrollY}
          maxScroll={maxPageScroll}
          onScrollToFraction={(frac) =>
            window.scrollTo({ top: Math.round(frac * maxPageScroll), behavior: 'smooth' })
          }
          onStepScroll={(dir) =>
            window.scrollBy({ top: dir === 'down' ? 320 : -320, behavior: 'smooth' })
          }
        />
      )}
    </div>
  );
};
