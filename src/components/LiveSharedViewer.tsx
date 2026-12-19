import React, { useEffect, useMemo, useState } from 'react';
import { Download, FileCode2, Loader2, Sparkles, X } from 'lucide-react';
import { DesignFrame, DesignPage } from '../types/design';
import { fetchLiveShare } from '../utils/aiClient';
import { polishFrameContrast, reflowFrameToDevice } from '../utils/responsiveReflow';
import { CanvasElementRenderer } from './CanvasElementRenderer';
import { ScrollAnchorDockOverlay } from './ScrollAnchorDockOverlay';
import { downloadProjectZip, EXPORT_LANGUAGE_OPTIONS, ExportLanguage } from '../utils/codeGenerator';
import { buildUniversalHtmlPreviewDoc, buildUniversalReactPreviewDoc } from '../utils/reactProjectRunner';
import { syncCanvasPageToImportedCode } from '../utils/importedSourceSync';

interface LiveSharedViewerProps {
  shareId: string;
}

export const LiveSharedViewer: React.FC<LiveSharedViewerProps> = ({ shareId }) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [projectName, setProjectName] = useState('Live App Output');
  const [page, setPage] = useState<DesignPage | null>(null);
  const [singleFrameOnly, setSingleFrameOnly] = useState<boolean>(true);
  const [history, setHistory] = useState<string[]>([]);
  const [animationTick, setAnimationTick] = useState(0);
  const [windowScrollY, setWindowScrollY] = useState(0);
  const [showDownloadModal, setShowDownloadModal] = useState(false);
  const [selectedLang, setSelectedLang] = useState<ExportLanguage>('react-ts');
  const [downloading, setDownloading] = useState(false);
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
        setProjectName(data.projectName || 'Live App Output');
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
        setError(err instanceof Error ? err.message : 'Unable to load live app output');
        setLoading(false);
      });

    const applyShareUpdate = (msg: {
      projectName?: string;
      page?: DesignPage;
      singleFrameOnly?: boolean;
      activeFrameId?: string | null;
    }) => {
      if (!msg.page) return;
      setProjectName(msg.projectName || 'Live App Output');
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

  const rawActiveFrame: DesignFrame | null = useMemo(() => {
    if (!page || !page.frames.length) return null;
    const currentId = history[history.length - 1];
    const selected = page.frames.find((f) => f.id === currentId) || page.frames[0];
    if (isPhoneViewport && selected && selected.width > 560) {
      const mobileSibling = page.frames.find(
        (f) =>
          (f.device === 'mobile' || f.device === 'iphone' || f.device === 'android' || f.width <= 520) &&
          (f.elements.length > 0 || f.liveCodePreview)
      );
      if (mobileSibling) return mobileSibling;
    }
    return selected || null;
  }, [page, history, isPhoneViewport]);

  const isRawImportedPreview = Boolean(
    rawActiveFrame?.liveCodePreview &&
      rawActiveFrame.elements.length === 0 &&
      page?.importedCode?.files?.length
  );

  const importedHtmlSrcDoc = useMemo(() => {
    if (!isRawImportedPreview || !page?.importedCode) return '';
    const meta = page.importedCode;
    return meta.kind === 'react'
      ? buildUniversalReactPreviewDoc(meta.files, meta.entryFile, meta.assets || {})
      : buildUniversalHtmlPreviewDoc(meta.files, meta.entryFile, meta.assets || {});
  }, [isRawImportedPreview, page]);

  const activeFrame: DesignFrame | null = useMemo(() => {
    if (!rawActiveFrame) return null;
    const prepared =
      isPhoneViewport && rawActiveFrame.width > 560 && !rawActiveFrame.liveCodePreview
        ? reflowFrameToDevice(rawActiveFrame, 'mobile', { mobileMode: 'tall-canvas' })
        : polishFrameContrast(rawActiveFrame);

    const contentH = Math.max(
      prepared.height,
      prepared.scrollContentHeight || 0,
      prepared.elements.reduce((acc, el) => Math.max(acc, el.y + el.height + 36), prepared.height)
    );
    return contentH > prepared.height ? { ...prepared, height: contentH } : prepared;
  }, [rawActiveFrame, isPhoneViewport]);

  useEffect(() => {
    if (!activeFrame) return;
    document.title = projectName || activeFrame.name;
  }, [projectName, activeFrame]);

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

  const handleDownloadCodeAction = async () => {
    if (!page) return;
    setDownloading(true);
    try {
      const syncedPage = syncCanvasPageToImportedCode(page);
      const dummyProject = {
        id: 'shared_proj',
        name: projectName || 'DesignX Project',
        updatedAt: new Date().toISOString(),
        activePageId: syncedPage.id,
        pages: [syncedPage],
        assets: [],
      };
      await downloadProjectZip(dummyProject, syncedPage, selectedLang);
    } catch (err) {
      console.error(err);
    } finally {
      setDownloading(false);
      setShowDownloadModal(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen w-full bg-[#070A12] text-white flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-cyan-400" />
        <p className="text-sm font-medium text-slate-300">Loading live app output...</p>
      </div>
    );
  }

  if (error || !page || !activeFrame) {
    return (
      <div className="min-h-screen w-full bg-[#070A12] text-white flex flex-col items-center justify-center p-6 text-center gap-3">
        <div className="w-12 h-12 rounded-2xl bg-violet-600/20 border border-violet-500/35 flex items-center justify-center text-violet-300">
          <Sparkles className="w-6 h-6" />
        </div>
        <h1 className="text-lg font-bold">App Output Unavailable</h1>
        <p className="text-xs text-slate-400 max-w-sm">
          {error || 'This shared app output is no longer active. Generate a fresh QR link to view.'}
        </p>
      </div>
    );
  }

  const frameBg =
    activeFrame.backgroundType === 'gradient'
      ? activeFrame.gradient
      : activeFrame.backgroundColor;

  const scaledWidth = Math.round(activeFrame.width * scale);
  const scaledHeight = isPhoneViewport ? Math.max(viewport.h, Math.round(activeFrame.height * scale)) : Math.round(activeFrame.height * scale);
  const maxPageScroll = Math.max(0, scaledHeight - viewport.h);
  const isScrollable = maxPageScroll > 20;
  const pageBackground = activeFrame.backgroundColor || '#050812';

  return (
    <div
      style={{ backgroundColor: pageBackground }}
      className="min-h-screen w-full text-white m-0 p-0 overflow-x-hidden overflow-y-auto relative flex flex-col items-center justify-start"
    >
      {/* Floating Header: Live App Output Badge & Download Code Button */}
      <div className="fixed top-3 right-3 z-40 flex items-center gap-2 bg-[#0C1224]/95 backdrop-blur-md px-3.5 py-2 rounded-xl border border-cyan-500/40 shadow-2xl">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-[11px] font-bold text-white truncate max-w-[150px]">Live App Output</span>
        </div>
        <button
          type="button"
          onClick={() => setShowDownloadModal(true)}
          className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-violet-600 to-cyan-500 hover:brightness-110 text-white text-[11px] font-bold flex items-center gap-1.5 shadow cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Download Output Code</span>
        </button>
      </div>

      {/* True 100% Full Screen Edge-to-Edge App Container (No framing boxes or empty dark margins) */}
      {isRawImportedPreview && importedHtmlSrcDoc ? (
        <div className="w-screen min-h-screen m-0 p-0 relative overflow-hidden">
          <iframe
            srcDoc={importedHtmlSrcDoc}
            title={projectName}
            sandbox="allow-scripts allow-forms allow-modals"
            className="w-screen h-screen border-0 block m-0 p-0 bg-white"
          />
        </div>
      ) : (
        <div
          style={{
            width: isPhoneViewport ? '100vw' : `${scaledWidth}px`,
            minHeight: isPhoneViewport ? '100vh' : `${scaledHeight}px`,
            backgroundColor: pageBackground,
          }}
          className="relative m-0 p-0 overflow-hidden flex justify-center items-start shrink-0"
        >
          <div
            style={{
              width: `${activeFrame.width}px`,
              height: `${activeFrame.height}px`,
              transform: `scale(${scale})`,
              transformOrigin: 'top center',
              background: frameBg,
              borderRadius: 0,
              boxShadow: 'none',
            }}
            className={`absolute top-0 left-1/2 -translate-x-1/2 overflow-hidden m-0 p-0 ${
              activeFrame.animatedBackground ? 'dx-bg-animated' : ''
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

            {/* Interactive Live App Elements */}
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
      )}

      {/* Interactive 6-Dot Linked Scroll Dock & Sticky Top Anchor on tall mobile sites */}
      {!isRawImportedPreview && isPhoneViewport && isScrollable && (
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

      {/* Language Selection & Download Modal */}
      {showDownloadModal && (
        <div
          onMouseDown={() => setShowDownloadModal(false)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div
            onMouseDown={(e) => e.stopPropagation()}
            className="w-full max-w-[420px] rounded-2xl bg-[#0D1428] border border-cyan-500/40 shadow-[0_24px_80px_rgba(0,0,0,0.85)] p-5 space-y-4 text-slate-200"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <FileCode2 className="w-5 h-5 text-cyan-400" />
                <h3 className="text-sm font-bold text-white">Download Live App Output Code</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowDownloadModal(false)}
                className="p-1 rounded text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-400">
              Select your preferred programming language or bundle format to download the complete working output code (no .env files included).
            </p>

            <div className="space-y-2">
              {EXPORT_LANGUAGE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSelectedLang(opt.id)}
                  className={`w-full p-3 rounded-xl text-left border transition-all flex items-center justify-between ${
                    selectedLang === opt.id
                      ? 'bg-violet-600/30 border-violet-500 text-white shadow'
                      : 'bg-[#11182D] border-white/10 text-slate-300 hover:bg-[#182240]'
                  }`}
                >
                  <div>
                    <div className="text-xs font-bold">{opt.label}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">{opt.subtitle}</div>
                  </div>
                  <span className={`w-4 h-4 rounded-full border flex items-center justify-center ${selectedLang === opt.id ? 'border-cyan-400 bg-cyan-400 text-slate-950 font-bold text-[9px]' : 'border-slate-500'}`}>
                    {selectedLang === opt.id ? '✓' : ''}
                  </span>
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={downloading}
              onClick={handleDownloadCodeAction}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-500 hover:brightness-110 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-lg disabled:opacity-50"
            >
              {downloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              <span>{downloading ? 'Preparing Output ZIP...' : 'Download Output ZIP Bundle'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
