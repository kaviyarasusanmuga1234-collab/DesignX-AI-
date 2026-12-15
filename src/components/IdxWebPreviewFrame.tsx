import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Code2,
  Copy,
  Eye,
  FileCode2,
  Globe,
  Layers,
  Loader2,
  MousePointerClick,
  Pencil,
  RefreshCw,
  Server,
  SlidersHorizontal,
} from 'lucide-react';
import { ImportedCodebaseMeta } from '../types/design';
import { buildImportedPreviewDoc } from '../utils/reactProjectRunner';
import {
  buildLocalPreviewUrl,
  COMMON_LOCAL_PORTS,
  detectSuggestedLocalServerUrl,
  normalizeLocalServerUrl,
  syncIdxPreviewSession,
} from '../utils/idxPreviewClient';

export interface IdxWebPreviewFrameProps {
  importedCode: ImportedCodebaseMeta;
  title?: string;
  compact?: boolean;
  interactive?: boolean;
  liveEditActive?: boolean;
  overlayEditActive?: boolean;
  reloadNonce?: number;
  iframeCommand?: { payload: Record<string, unknown>; nonce: number } | null;
  onUpdateImportedMeta?: (patch: Partial<ImportedCodebaseMeta>) => void;
  onClearViewingFile?: () => void;
  onToggleLiveEdit?: () => void;
  onToggleOverlayEdit?: () => void;
  onOpenCodeFile?: (filePath: string) => void;
  iframeRefCallback?: (el: HTMLIFrameElement | null) => void;
  onSyncStatus?: (status: {
    sessionId?: string;
    buildTimeMs?: number;
    errorCount: number;
  }) => void;
}

export const IdxWebPreviewFrame: React.FC<IdxWebPreviewFrameProps> = ({
  importedCode,
  title,
  compact = false,
  interactive = true,
  liveEditActive = false,
  overlayEditActive = false,
  reloadNonce = 0,
  iframeCommand = null,
  onUpdateImportedMeta,
  onClearViewingFile,
  onToggleLiveEdit,
  onToggleOverlayEdit,
  onOpenCodeFile,
  iframeRefCallback,
  onSyncStatus,
}) => {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [localPreviewMode, setLocalPreviewMode] = useState<'idx-server' | 'local-server'>(
    importedCode.previewSource === 'local-server' ? 'local-server' : 'idx-server'
  );
  const [localServerBase, setLocalServerBase] = useState<string>(
    () =>
      importedCode.localServerUrl ||
      detectSuggestedLocalServerUrl(
        Object.fromEntries(importedCode.files.map((f) => [f.path, f.content]))
      )
  );
  const [routePath, setRoutePath] = useState<string>('/');
  const [urlDraft, setUrlDraft] = useState<string>('/');
  const [urlFocused, setUrlFocused] = useState(false);
  const [portMenuOpen, setPortMenuOpen] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [internalReload, setInternalReload] = useState(0);

  const [sessionId, setSessionId] = useState<string | undefined>(importedCode.idxSessionId);
  const [idxPreviewUrl, setIdxPreviewUrl] = useState<string | undefined>(
    importedCode.idxPreviewUrl
  );
  const [idxInlineHtml, setIdxInlineHtml] = useState<string>('');
  const [isBuilding, setIsBuilding] = useState(false);
  const [buildError, setBuildError] = useState<string | null>(null);
  const [lastBuildMs, setLastBuildMs] = useState<number | null>(null);
  const [fallbackToSrcDoc, setFallbackToSrcDoc] = useState(false);

  const previewMode: 'idx-server' | 'local-server' =
    importedCode.previewSource === 'local-server'
      ? 'local-server'
      : importedCode.previewSource === 'idx-server'
        ? 'idx-server'
        : localPreviewMode;

  useEffect(() => {
    if (importedCode.localServerUrl && importedCode.localServerUrl !== localServerBase) {
      setLocalServerBase(importedCode.localServerUrl);
    }
  }, [importedCode.localServerUrl, localServerBase]);

  // Keep editable URL bar synced when not focused
  useEffect(() => {
    if (urlFocused) return;
    if (previewMode === 'local-server') {
      const full = buildLocalPreviewUrl(localServerBase, routePath) || localServerBase;
      setUrlDraft(full);
    } else {
      setUrlDraft(routePath || '/');
    }
  }, [previewMode, localServerBase, routePath, urlFocused]);

  const onUpdateMetaRef = useRef(onUpdateImportedMeta);
  onUpdateMetaRef.current = onUpdateImportedMeta;
  const onSyncStatusRef = useRef(onSyncStatus);
  onSyncStatusRef.current = onSyncStatus;

  const filesMap = useMemo(() => {
    const out: Record<string, string> = {};
    for (const f of importedCode.files) {
      out[f.path] = f.content;
    }
    return out;
  }, [importedCode.files]);

  // Deterministic content signature (never changes when only idxSessionId/idxPreviewUrl update)
  const contentHash = useMemo(() => {
    return importedCode.files
      .map((f) => {
        const len = f.content.length;
        const head = f.content.slice(0, 64);
        const tail = f.content.slice(Math.max(0, len - 64));
        return `${f.path}:${len}:${head}:${tail}`;
      })
      .join('||');
  }, [importedCode.files]);

  const workspaceFingerprint = useMemo(() => {
    return `${importedCode.projectName}|${importedCode.entryFile}|${contentHash}`;
  }, [importedCode.projectName, importedCode.entryFile, contentHash]);

  const isHostedStatelessEnv =
    typeof window !== 'undefined' &&
    !/^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname);

  const isViewingSingleFile = Boolean(importedCode.viewingFile);
  const lastBuiltKeyRef = useRef<string>('');
  const buildInFlightRef = useRef<boolean>(false);
  const pendingRebuildRef = useRef<boolean>(false);

  const runIdxBuild = useCallback(
    async (forceNew = false) => {
      if (isViewingSingleFile || previewMode === 'local-server') return;
      if (importedCode.files.length === 0) return;
      if (buildInFlightRef.current) {
        pendingRebuildRef.current = true;
        return;
      }
      buildInFlightRef.current = true;
      pendingRebuildRef.current = false;
      setIsBuilding(true);
      setBuildError(null);
      try {
        const res = await syncIdxPreviewSession({
          sessionId: forceNew ? undefined : sessionId || importedCode.idxSessionId,
          projectName: importedCode.projectName,
          entryFile: importedCode.entryFile,
          files: filesMap,
          assets: importedCode.assets,
        });
        setSessionId((prev) => (prev === res.sessionId ? prev : res.sessionId));
        setIdxPreviewUrl((prev) => (prev === res.previewUrl ? prev : res.previewUrl));
        setIdxInlineHtml((prev) => (prev === (res.inlineHtml || '') ? prev : res.inlineHtml || ''));
        setLastBuildMs(res.buildTimeMs);
        const hostedMissingInline = isHostedStatelessEnv && !res.inlineHtml;
        setFallbackToSrcDoc(hostedMissingInline);
        onSyncStatusRef.current?.({
          sessionId: res.sessionId,
          buildTimeMs: res.buildTimeMs,
          errorCount: res.errors.length,
        });
        if (
          onUpdateMetaRef.current &&
          (importedCode.idxSessionId !== res.sessionId ||
            importedCode.idxPreviewUrl !== res.previewUrl)
        ) {
          onUpdateMetaRef.current({
            idxSessionId: res.sessionId,
            idxPreviewUrl: res.previewUrl,
          });
        }
      } catch (err: any) {
        setIdxInlineHtml('');
        setBuildError(err?.message || 'Using instant browser preview engine.');
        setFallbackToSrcDoc(true);
      } finally {
        buildInFlightRef.current = false;
        setIsBuilding(false);
        if (pendingRebuildRef.current) {
          pendingRebuildRef.current = false;
          void runIdxBuild(false);
        }
      }
    },
    [
      isViewingSingleFile,
      previewMode,
      importedCode.files.length,
      importedCode.assets,
      importedCode.idxSessionId,
      importedCode.idxPreviewUrl,
      importedCode.projectName,
      importedCode.entryFile,
      sessionId,
      filesMap,
      isHostedStatelessEnv,
    ]
  );

  useEffect(() => {
    if (isViewingSingleFile || previewMode === 'local-server') return;
    const targetBuildKey = `${workspaceFingerprint}|${reloadNonce}|${previewMode}`;
    if (lastBuiltKeyRef.current === targetBuildKey) return;
    const timer = window.setTimeout(() => {
      lastBuiltKeyRef.current = targetBuildKey;
      runIdxBuild(false);
    }, 110);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceFingerprint, isViewingSingleFile, previewMode, reloadNonce]);

  // Listen for route updates from inside the IDX preview iframe
  useEffect(() => {
    const onMsg = (ev: MessageEvent) => {
      if (!ev.data || typeof ev.data !== 'object') return;
      if (ev.data.type === '__JARVIS_IDX_URL__') {
        if (sessionId && ev.data.sessionId && ev.data.sessionId !== sessionId) return;
        const p = String(ev.data.path || '/');
        setRoutePath((prev) => (prev === p ? prev : p));
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [sessionId]);

  // Sync live-edit mode toggle into iframe
  useEffect(() => {
    try {
      iframeRef.current?.contentWindow?.postMessage(
        { type: '__JARVIS_LIVE_EDIT_MODE__', enabled: liveEditActive },
        '*'
      );
    } catch {
      // Cross-origin local dev server ignores postMessage safely
    }
  }, [liveEditActive, internalReload]);

  // Forward live visual style/text/delete commands into iframe
  useEffect(() => {
    if (!iframeCommand?.payload) return;
    try {
      iframeRef.current?.contentWindow?.postMessage(iframeCommand.payload, '*');
    } catch {
      // ignore cross-origin restriction
    }
  }, [iframeCommand?.nonce]);

  // Fallback srcDoc for single-file viewer (README/HTML/JSON/image), stateless Vercel inlineHtml, or browser fallback
  const fallbackSrcDoc = useMemo(() => {
    if (isViewingSingleFile) return buildImportedPreviewDoc(importedCode);
    if (previewMode === 'idx-server' && !fallbackToSrcDoc && idxInlineHtml && isHostedStatelessEnv) {
      return idxInlineHtml;
    }
    if (!fallbackToSrcDoc) return '';
    return buildImportedPreviewDoc(importedCode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    isViewingSingleFile,
    previewMode,
    fallbackToSrcDoc,
    idxInlineHtml,
    isHostedStatelessEnv,
    importedCode.viewingFile,
    workspaceFingerprint,
  ]);

  const useInlineSrcDoc =
    isViewingSingleFile ||
    fallbackToSrcDoc ||
    (previewMode === 'idx-server' && Boolean(idxInlineHtml) && isHostedStatelessEnv);

  const activeIframeSrc = useMemo(() => {
    if (useInlineSrcDoc) return '';
    if (previewMode === 'local-server') {
      return buildLocalPreviewUrl(localServerBase, routePath) || 'http://localhost:5173/';
    }
    if (!idxPreviewUrl) return '';
    const sep = idxPreviewUrl.includes('?') ? '&' : '?';
    return `${idxPreviewUrl}${sep}v=${reloadNonce}_${internalReload}`;
  }, [
    useInlineSrcDoc,
    previewMode,
    localServerBase,
    routePath,
    idxPreviewUrl,
    internalReload,
    reloadNonce,
  ]);

  const handleModeChange = (nextMode: 'idx-server' | 'local-server') => {
    setLocalPreviewMode(nextMode);
    onUpdateImportedMeta?.({
      previewSource: nextMode,
      localServerUrl: localServerBase,
    });
    if (nextMode === 'idx-server') {
      setRoutePath('/');
      setPortMenuOpen(false);
    }
  };

  const handleApplyLocalUrl = (rawUrl: string) => {
    const normalized = normalizeLocalServerUrl(rawUrl);
    if (!normalized) return;
    setLocalServerBase(normalized);
    setRoutePath('/');
    setLocalPreviewMode('local-server');
    onUpdateImportedMeta?.({
      previewSource: 'local-server',
      localServerUrl: normalized,
    });
    setInternalReload((k) => k + 1);
  };

  const handleUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setUrlFocused(false);
    const trimmed = urlDraft.trim();
    if (!trimmed) return;

    if (
      previewMode === 'local-server' ||
      /^https?:\/\//i.test(trimmed) ||
      /^localhost:\d+/i.test(trimmed) ||
      /^127\.0\.0\.1:\d+/i.test(trimmed) ||
      /^:?\d{2,5}(\/|$)/.test(trimmed)
    ) {
      const normalized = normalizeLocalServerUrl(trimmed);
      if (normalized) {
        handleApplyLocalUrl(normalized);
        return;
      }
    }

    const cleanRoute = trimmed.startsWith('/') || trimmed.startsWith('#') ? trimmed : `/${trimmed}`;
    setRoutePath(cleanRoute);
    try {
      iframeRef.current?.contentWindow?.postMessage(
        { type: '__JARVIS_IDX_NAVIGATE__', path: cleanRoute },
        '*'
      );
    } catch {
      setInternalReload((k) => k + 1);
    }
  };

  const handleHistoryNav = (delta: -1 | 1) => {
    try {
      iframeRef.current?.contentWindow?.postMessage(
        { type: '__JARVIS_IDX_HISTORY__', delta },
        '*'
      );
    } catch {
      // ignore cross-origin restriction
    }
  };

  const handleHardRefresh = () => {
    if (previewMode === 'idx-server' && !isViewingSingleFile) {
      runIdxBuild(false);
    } else {
      setInternalReload((k) => k + 1);
    }
  };

  const detectedPort = useMemo(() => {
    const m = localServerBase.match(/:(\d{2,5})/);
    return m ? Number(m[1]) : 5173;
  }, [localServerBase]);

  const devCommand = `npm run dev -- --port ${detectedPort} --host`;

  const copyDevCommand = () => {
    navigator.clipboard?.writeText(devCommand).catch(() => {});
    setCopiedCmd(true);
    setTimeout(() => setCopiedCmd(false), 1800);
  };

  return (
    <div
      className="w-full h-full flex flex-col bg-[#0A0F1C] overflow-hidden select-none"
      onMouseDown={(e) => {
        if (interactive) e.stopPropagation();
      }}
    >
      {/* Google IDX Web Preview Chrome Toolbar */}
      <div className="relative z-20 flex items-center gap-1.5 px-2 py-1.5 bg-[#0E1422] border-b border-[#1E2942] shrink-0">
        {/* Back / Forward / Rebuild */}
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={() => handleHistoryNav(-1)}
            title="Back"
            className="w-6 h-6 rounded-md flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/8 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => handleHistoryNav(1)}
            title="Forward"
            className="w-6 h-6 rounded-md flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/8 transition-colors cursor-pointer"
          >
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleHardRefresh}
            title={previewMode === 'idx-server' ? 'Rebuild & Refresh IDX Preview' : 'Reload Local Server'}
            className="w-6 h-6 rounded-md flex items-center justify-center text-slate-300 hover:text-cyan-300 hover:bg-white/8 transition-colors cursor-pointer"
          >
            {isBuilding ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-400" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        {/* IDX Server vs Local Server Segmented Switch */}
        {!isViewingSingleFile && (
          <div className="flex items-center p-0.5 rounded-md bg-[#080C16] border border-[#1E2942] shrink-0">
            <button
              type="button"
              onClick={() => handleModeChange('idx-server')}
              title="Built-in Google IDX esbuild preview server"
              className={`px-2 py-0.5 rounded text-[10px] font-semibold flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer ${
                previewMode === 'idx-server'
                  ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/35'
                  : 'text-slate-400 hover:text-white border border-transparent'
              }`}
            >
              <Globe className="w-3 h-3 shrink-0" />
              <span>IDX Server</span>
            </button>
            <button
              type="button"
              onClick={() => handleModeChange('local-server')}
              title="Preview directly from your own localhost dev server (e.g. localhost:5173)"
              className={`px-2 py-0.5 rounded text-[10px] font-semibold flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer ${
                previewMode === 'local-server'
                  ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/35'
                  : 'text-slate-400 hover:text-white border border-transparent'
              }`}
            >
              <Server className="w-3 h-3 shrink-0" />
              <span>Local Server</span>
            </button>
          </div>
        )}

        {/* Editable Monospace URL / Route Bar */}
        {isViewingSingleFile ? (
          <div className="flex-1 min-w-0 flex items-center gap-2 px-2.5 h-6 rounded-md bg-[#080C16] border border-amber-400/35 text-[11px] font-mono text-amber-200 truncate">
            <FileCode2 className="w-3 h-3 text-amber-300 shrink-0" />
            <span className="truncate">{importedCode.viewingFile}</span>
          </div>
        ) : (
          <form onSubmit={handleUrlSubmit} className="flex-1 min-w-0 flex items-center">
            <div className="w-full h-6 px-2 rounded-md bg-[#080C16] border border-[#1E2942] focus-within:border-cyan-400/55 flex items-center gap-1.5 min-w-0">
              <span className="text-[10px] font-mono text-slate-500 shrink-0 hidden sm:inline">
                {previewMode === 'local-server' ? 'LOCAL' : 'IDX'}
              </span>
              <input
                value={urlDraft}
                onFocus={() => setUrlFocused(true)}
                onBlur={() => setUrlFocused(false)}
                onChange={(e) => setUrlDraft(e.target.value)}
                aria-label="Preview URL or route"
                placeholder={
                  previewMode === 'local-server'
                    ? 'http://localhost:5173'
                    : '/route or http://localhost:5173'
                }
                className="flex-1 min-w-0 bg-transparent text-[11px] font-mono tabular-nums text-slate-200 placeholder:text-slate-500 outline-none truncate"
              />
              {previewMode === 'idx-server' && lastBuildMs !== null && !isBuilding && (
                <span className="text-[10px] font-mono tabular-nums text-slate-500 shrink-0 hidden md:inline">
                  {lastBuildMs}ms
                </span>
              )}
            </div>
          </form>
        )}

        {/* Right Controls: Port Settings, Back to App, Live Edit, Code, Overlay */}
        <div className="flex items-center gap-1 shrink-0">
          {isViewingSingleFile && onClearViewingFile && (
            <button
              type="button"
              onClick={onClearViewingFile}
              className="h-6 px-2 rounded-md bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-[10px] font-semibold text-emerald-200 whitespace-nowrap cursor-pointer"
            >
              Back to App
            </button>
          )}

          {!isViewingSingleFile && (
            <button
              type="button"
              onClick={() => setPortMenuOpen((v) => !v)}
              title="Configure Local Dev Server Port (5173, 3000, 8080...)"
              className={`h-6 px-1.5 rounded-md border text-[10px] font-mono tabular-nums flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer ${
                portMenuOpen || previewMode === 'local-server'
                  ? 'bg-[#162038] border-cyan-400/40 text-cyan-200'
                  : 'bg-[#0B101E] border-[#1E2942] text-slate-300 hover:text-white'
              }`}
            >
              <SlidersHorizontal className="w-3 h-3 shrink-0" />
              {!compact && <span>:{detectedPort}</span>}
            </button>
          )}

          {onToggleLiveEdit && !isViewingSingleFile && previewMode === 'idx-server' && (
            <button
              type="button"
              onClick={onToggleLiveEdit}
              title="Click text directly inside preview to edit React source"
              className={`h-6 px-2 rounded-md border text-[10px] font-semibold flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer ${
                liveEditActive
                  ? 'bg-violet-600/30 border-violet-400/60 text-violet-100'
                  : 'bg-[#0B101E] border-[#1E2942] text-slate-300 hover:text-white'
              }`}
            >
              <Pencil className="w-3 h-3 shrink-0" />
              {!compact && <span>Live Edit</span>}
            </button>
          )}

          {onOpenCodeFile && (
            <button
              type="button"
              onClick={() => onOpenCodeFile(importedCode.viewingFile || importedCode.entryFile)}
              title="Open source file in File Structure editor"
              className="h-6 px-2 rounded-md bg-[#0B101E] hover:bg-[#162038] border border-[#1E2942] text-[10px] font-semibold text-slate-300 hover:text-white flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              <Code2 className="w-3 h-3 text-cyan-300 shrink-0" />
              {!compact && <span>Code</span>}
            </button>
          )}

          {onToggleOverlayEdit && (
            <button
              type="button"
              onClick={onToggleOverlayEdit}
              title={
                overlayEditActive
                  ? 'Switch to interactive preview clicks'
                  : 'Toggle canvas overlay editing on top of preview'
              }
              className={`h-6 px-2 rounded-md border text-[10px] font-semibold flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer ${
                overlayEditActive
                  ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                  : 'bg-[#0B101E] border-[#1E2942] text-slate-300 hover:text-white'
              }`}
            >
              {overlayEditActive ? (
                <Layers className="w-3 h-3 shrink-0" />
              ) : (
                <MousePointerClick className="w-3 h-3 shrink-0" />
              )}
              {!compact && <span>{overlayEditActive ? 'Overlay' : 'Interact'}</span>}
            </button>
          )}
        </div>

        {/* Local Dev Server Port Configuration Popover */}
        {portMenuOpen && (
          <div className="absolute right-2 top-full mt-1.5 z-50 w-72 rounded-xl bg-[#0D1326] border border-[#283560] shadow-[0_18px_48px_rgba(0,0,0,0.85)] p-3 space-y-2.5 text-left">
            <div className="flex items-center justify-between">
              <div className="text-[11px] font-bold text-white flex items-center gap-1.5">
                <Server className="w-3.5 h-3.5 text-emerald-400" />
                <span>Local Dev Server</span>
              </div>
              <button
                type="button"
                onClick={() => setPortMenuOpen(false)}
                className="text-[10px] text-slate-400 hover:text-white cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="grid grid-cols-5 gap-1">
              {COMMON_LOCAL_PORTS.map((preset) => {
                const isSelected = detectedPort === preset.port && previewMode === 'local-server';
                return (
                  <button
                    key={preset.port}
                    type="button"
                    onClick={() => handleApplyLocalUrl(`http://localhost:${preset.port}`)}
                    title={preset.framework}
                    className={`py-1 rounded-md text-[10px] font-mono tabular-nums border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200 font-semibold'
                        : 'bg-[#080C16] border-[#1E2942] text-slate-300 hover:text-white hover:border-cyan-400/40'
                    }`}
                  >
                    :{preset.port}
                  </button>
                );
              })}
            </div>

            <div className="space-y-1">
              <div className="text-[10px] text-slate-400">
                Run in your local project folder:
              </div>
              <div className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-[#070A12] border border-[#1E2942]">
                <code className="flex-1 text-[10px] font-mono text-cyan-200 truncate">
                  {devCommand}
                </code>
                <button
                  type="button"
                  onClick={copyDevCommand}
                  className="p-1 rounded hover:bg-white/10 text-slate-300 hover:text-white cursor-pointer"
                  title="Copy command"
                >
                  {copiedCmd ? (
                    <Check className="w-3 h-3 text-emerald-400" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                </button>
              </div>
            </div>

            <div className="text-[10px] text-slate-400 leading-relaxed">
              Your browser streams directly from <span className="font-mono text-slate-200">{localServerBase}</span>. Switch back to <strong className="text-cyan-200">IDX Server</strong> anytime for instant zero-setup bundling.
            </div>
          </div>
        )}
      </div>

      {/* Subtle Build Notice (only when server fallback triggers) */}
      {buildError && previewMode === 'idx-server' && !isViewingSingleFile && (
        <div className="px-2.5 py-1 bg-amber-950/60 border-b border-amber-500/30 text-[10px] text-amber-200 flex items-center justify-between gap-2 shrink-0">
          <span className="truncate">{buildError}</span>
          <button
            type="button"
            onClick={() => runIdxBuild(true)}
            className="text-amber-100 underline shrink-0 cursor-pointer"
          >
            Retry IDX
          </button>
        </div>
      )}

      {/* Preview Viewport */}
      <div className="relative flex-1 min-h-0 w-full bg-[#090d18]">
        {useInlineSrcDoc || (!activeIframeSrc && previewMode === 'idx-server') ? (
          fallbackSrcDoc ? (
            <iframe
              ref={(el) => {
                iframeRef.current = el;
                iframeRefCallback?.(el);
              }}
              key={`srcdoc_${importedCode.viewingFile || 'app'}_${internalReload}_${reloadNonce}`}
              title={title || `Design X Preview · ${importedCode.projectName}`}
              srcDoc={fallbackSrcDoc}
              sandbox="allow-scripts allow-forms allow-modals allow-same-origin"
              className={`w-full h-full border-0 bg-[#090d18] ${
                !interactive || overlayEditActive ? 'pointer-events-none' : 'pointer-events-auto'
              }`}
            />
          ) : (
            <div className="w-full h-full bg-[#0A0F1C] flex flex-col items-center justify-center gap-2 text-slate-300 text-xs">
              <Loader2 className="w-5 h-5 animate-spin text-cyan-400" />
              <span>Building React preview...</span>
            </div>
          )
        ) : (
          <iframe
            ref={(el) => {
              iframeRef.current = el;
              iframeRefCallback?.(el);
            }}
            key={`url_${previewMode}_${internalReload}`}
            title={title || `Design X Preview · ${importedCode.projectName}`}
            src={activeIframeSrc}
            sandbox={
              previewMode === 'local-server'
                ? 'allow-scripts allow-forms allow-modals allow-same-origin allow-popups'
                : 'allow-scripts allow-forms allow-modals allow-same-origin'
            }
            className={`w-full h-full border-0 bg-[#090d18] ${
              !interactive || overlayEditActive ? 'pointer-events-none' : 'pointer-events-auto'
            }`}
          />
        )}

        {/* Local Server Helper Overlay Pill at Bottom-Right (dismissible / quick switch) */}
        {previewMode === 'local-server' && !isViewingSingleFile && (
          <div className="absolute bottom-2 right-2 z-10 flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[#0A0F1C]/90 border border-[#24325B] text-[10px] text-slate-300 backdrop-blur-md">
            <Eye className="w-3 h-3 text-emerald-400 shrink-0" />
            <span className="font-mono text-emerald-200">{localServerBase}</span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <button
              type="button"
              onClick={() => handleModeChange('idx-server')}
              className="text-cyan-300 hover:text-cyan-200 underline cursor-pointer"
            >
              Use IDX Server
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
