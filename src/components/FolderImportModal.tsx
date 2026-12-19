import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Code2,
  Download,
  FileCode2,
  FolderOpen,
  FolderPlus,
  Globe,
  HardDrive,
  Loader2,
  Play,
  RefreshCw,
  Server,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { DesignFrame, DesignPage, ImportedCodebaseMeta } from '../types/design';
import { hardenImportedCodeWithAI } from '../utils/aiClient';
import { auditImportedCodebase } from '../utils/securityAuditor';
import {
  buildUniversalHtmlPreviewDoc,
  buildUniversalReactPreviewDoc,
  detectProjectKindAndEntry,
  readImportedFileList,
} from '../utils/reactProjectRunner';
import {
  analyzeImportedUiProject,
} from '../utils/uiDesignAnalyzer';
import { extractEditableFramesFromCode } from '../utils/domLayoutExtractor';
import {
  detectSuggestedLocalServerUrl,
  normalizeLocalServerUrl,
  syncIdxPreviewSession,
} from '../utils/idxPreviewClient';
import { IdxWebPreviewFrame } from './IdxWebPreviewFrame';
import { uid } from '../data/presets';

interface FolderImportModalProps {
  open: boolean;
  initialImported?: ImportedCodebaseMeta | null;
  onClose: () => void;
  onImportToCanvas: (page: DesignPage) => void;
  onUpdatePageImportedCode?: (meta: ImportedCodebaseMeta) => void;
  onDeleteImportedFolder?: () => void;
  onNotify: (msg: string) => void;
}

function buildLiveImportedStudioPage(meta: ImportedCodebaseMeta): DesignPage {
  const desktopFrame: DesignFrame = {
    id: uid('frame'),
    name: `${meta.projectName} · Desktop`,
    device: 'desktop',
    x: 60,
    y: 60,
    width: 1440,
    height: 900,
    backgroundType: 'solid',
    backgroundColor: '#090D18',
    gradient: 'linear-gradient(135deg, #090D18 0%, #111827 100%)',
    backgroundBlur: 0,
    backgroundOpacity: 1,
    overlayColor: '#000000',
    overlayOpacity: 0,
    animatedBackground: false,
    clipContent: true,
    locked: false,
    borderRadius: 16,
    autoLayout: {
      enabled: false,
      mode: 'flex-col',
      gap: 16,
      paddingX: 24,
      paddingY: 24,
      align: 'stretch',
      justify: 'start',
    },
    elements: [],
    liveCodePreview: true,
  };

  const mobileFrame: DesignFrame = {
    id: uid('frame'),
    name: `${meta.projectName} · Mobile`,
    device: 'mobile',
    x: 1560,
    y: 60,
    width: 390,
    height: 844,
    backgroundType: 'solid',
    backgroundColor: '#090D18',
    gradient: 'linear-gradient(135deg, #090D18 0%, #111827 100%)',
    backgroundBlur: 0,
    backgroundOpacity: 1,
    overlayColor: '#000000',
    overlayOpacity: 0,
    animatedBackground: false,
    clipContent: true,
    locked: false,
    borderRadius: 36,
    autoLayout: {
      enabled: false,
      mode: 'flex-col',
      gap: 12,
      paddingX: 16,
      paddingY: 16,
      align: 'stretch',
      justify: 'start',
    },
    elements: [],
    liveCodePreview: true,
  };

  return {
    id: uid('page'),
    name: meta.projectName,
    frames: [desktopFrame, mobileFrame],
    connections: [],
    importedCode: {
      ...meta,
      liveRevision: (meta.liveRevision || 0) + 1,
    },
  };
}

export const FolderImportModal: React.FC<FolderImportModalProps> = ({
  open,
  initialImported,
  onClose,
  onImportToCanvas,
  onUpdatePageImportedCode,
  onDeleteImportedFolder,
  onNotify,
}) => {
  const folderInputRef = useRef<HTMLInputElement>(null);
  const filesInputRef = useRef<HTMLInputElement>(null);

  const [projectName, setProjectName] = useState(initialImported?.projectName || 'Imported Project');
  const [kind, setKind] = useState<'react' | 'html'>(initialImported?.kind || 'react');
  const [entryFile, setEntryFile] = useState(initialImported?.entryFile || '');
  const [files, setFiles] = useState<Array<{ path: string; content: string }>>(
    initialImported?.files || []
  );
  const [assets, setAssets] = useState<Record<string, string>>(initialImported?.assets || {});
  const [activeFilePath, setActiveFilePath] = useState(
    initialImported?.entryFile || initialImported?.files[0]?.path || ''
  );
  const [viewMode, setViewMode] = useState<'sim' | 'split' | 'code'>('split');
  const [simKey, setSimKey] = useState(0);
  const [converting, setConverting] = useState(false);
  const [loadingFolder, setLoadingFolder] = useState(false);
  const [autoOpenInStudio, setAutoOpenInStudio] = useState(true);
  const [hardeningCode, setHardeningCode] = useState(false);
  const [showAuditDetails, setShowAuditDetails] = useState(false);
  const [auditFixSummary, setAuditFixSummary] = useState<string | null>(null);
  const [previewSource, setPreviewSource] = useState<'idx-server' | 'local-server'>(
    initialImported?.previewSource === 'local-server' ? 'local-server' : 'idx-server'
  );
  const [localServerUrl, setLocalServerUrl] = useState(
    initialImported?.localServerUrl || 'http://localhost:5173'
  );
  const [idxSessionId, setIdxSessionId] = useState<string | undefined>(
    initialImported?.idxSessionId
  );
  const [idxPreviewUrl, setIdxPreviewUrl] = useState<string | undefined>(
    initialImported?.idxPreviewUrl
  );

  const codeAudit = useMemo(
    () => (files.length > 0 ? auditImportedCodebase(files) : null),
    [files]
  );

  const uiAnalysis = useMemo(
    () => (files.length > 0 ? analyzeImportedUiProject(projectName, files, assets) : null),
    [projectName, files, assets]
  );

  // Sync whenever initialImported changes on open (and reset cleanly if deleted)
  React.useEffect(() => {
    if (!open) return;
    if (initialImported && initialImported.files.length > 0) {
      setProjectName(initialImported.projectName);
      setKind(initialImported.kind);
      setEntryFile(initialImported.entryFile);
      setFiles(initialImported.files);
      setAssets(initialImported.assets || {});
      setActiveFilePath(initialImported.entryFile || initialImported.files[0]?.path || '');
      setPreviewSource(
        initialImported.previewSource === 'local-server' ? 'local-server' : 'idx-server'
      );
      setLocalServerUrl(
        initialImported.localServerUrl || detectSuggestedLocalServerUrl(initialImported.files)
      );
      setIdxSessionId(initialImported.idxSessionId);
      setIdxPreviewUrl(initialImported.idxPreviewUrl);
    } else {
      setProjectName('Imported Project');
      setKind('react');
      setEntryFile('');
      setFiles([]);
      setAssets({});
      setActiveFilePath('');
      setAuditFixSummary(null);
      setIdxSessionId(undefined);
      setIdxPreviewUrl(undefined);
    }
  }, [open, initialImported]);

  const handleAIFixAndSecure = async () => {
    if (!files.length || hardeningCode || !codeAudit) return;
    setHardeningCode(true);
    setAuditFixSummary(null);
    try {
      const res = await hardenImportedCodeWithAI({
        projectName,
        files,
        findings: codeAudit.findings.filter((f) => f.severity !== 'pass'),
      });
      if (Array.isArray(res.files) && res.files.length > 0) {
        const patchedMap = new Map(res.files.map((f) => [f.path, f.content]));
        const mergedFiles = files.map((f) =>
          patchedMap.has(f.path) ? { ...f, content: patchedMap.get(f.path)! } : f
        );
        setFiles(mergedFiles);
        setSimKey((k) => k + 1);
        if (onUpdatePageImportedCode) {
          onUpdatePageImportedCode({
            kind,
            projectName,
            entryFile,
            files: mergedFiles,
            assets,
            liveRevision: Date.now(),
          });
        }
      }
      const msg = res.summary || 'Security vulnerabilities and code glitches patched!';
      setAuditFixSummary(msg);
      onNotify(msg);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to patch imported code');
    } finally {
      setHardeningCode(false);
    }
  };

  const handleFileList = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setLoadingFolder(true);
    try {
      const { files: loaded, assets: loadedAssets, projectName: nextName } =
        await readImportedFileList(fileList);

      if (loaded.length === 0) {
        onNotify('No React (.tsx/.jsx), HTML, CSS, or JS files found in selection.');
        return;
      }

      const detected = detectProjectKindAndEntry(loaded);
      const detectedLocalUrl =
        normalizeLocalServerUrl(localServerUrl) || detectSuggestedLocalServerUrl(loaded);

      let createdSessionId: string | undefined;
      let createdPreviewUrl: string | undefined;
      if (previewSource === 'idx-server') {
        try {
          const built = await syncIdxPreviewSession({
            projectName: nextName,
            kind: detected.kind,
            entryFile: detected.entryFile,
            files: loaded,
            assets: loadedAssets,
          });
          createdSessionId = built.sessionId;
          createdPreviewUrl = built.previewUrl;
        } catch {
          // IdxWebPreviewFrame will gracefully retry or fall back
        }
      }

      const nextMeta: ImportedCodebaseMeta = {
        kind: detected.kind,
        projectName: nextName,
        entryFile: detected.entryFile,
        files: loaded,
        assets: loadedAssets,
        liveRevision: Date.now(),
        previewSource,
        localServerUrl: detectedLocalUrl,
        idxSessionId: createdSessionId,
        idxPreviewUrl: createdPreviewUrl,
      };

      setProjectName(nextName);
      setKind(detected.kind);
      setEntryFile(detected.entryFile);
      setFiles(loaded);
      setAssets(loadedAssets);
      setLocalServerUrl(detectedLocalUrl);
      setIdxSessionId(createdSessionId);
      setIdxPreviewUrl(createdPreviewUrl);
      setActiveFilePath(detected.entryFile);
      setSimKey((k) => k + 1);

      if (autoOpenInStudio) {
        const { frames, method } = await extractEditableFramesFromCode(
          nextName,
          detected.kind,
          loaded,
          detected.entryFile,
          loadedAssets,
          'desktop'
        );
        const editablePage: DesignPage = {
          id: uid('page'),
          name: `${nextName} · Editable UI`,
          frames,
          connections: [],
          importedCode: nextMeta,
        };
        onImportToCanvas(editablePage);
        onNotify(
          `Auto-converted "${nextName}" (${method === 'dom-measured' ? 'exact DOM layout' : 'UI analysis'}, ${frames[0]?.elements.length || 0} layers) — click or right-click any button or element to edit!`
        );
        onClose();
      } else {
        onNotify(
          `Loaded ${loaded.length} files from "${nextName}" — click "Convert & Edit on Canvas" when ready!`
        );
      }
    } finally {
      setLoadingFolder(false);
    }
  };

  const activeFile = files.find((f) => f.path === activeFilePath) || files[0] || null;

  const updateActiveFileContent = (nextContent: string) => {
    if (!activeFile) return;
    const nextFiles = files.map((f) =>
      f.path === activeFile.path ? { ...f, content: nextContent } : f
    );
    setFiles(nextFiles);
    if (onUpdatePageImportedCode) {
      onUpdatePageImportedCode({
        kind,
        projectName,
        entryFile,
        files: nextFiles,
        assets,
        liveRevision: Date.now(),
      });
    }
  };

  const previewSrcDoc = useMemo(() => {
    if (files.length === 0) return '';
    return kind === 'react'
      ? buildUniversalReactPreviewDoc(files, entryFile, assets)
      : buildUniversalHtmlPreviewDoc(files, entryFile, assets);
  }, [files, kind, entryFile, assets]);

  const handleOpenLiveInStudio = () => {
    if (files.length === 0 || converting) return;
    setConverting(true);
    try {
      const liveMeta: ImportedCodebaseMeta = {
        kind,
        projectName,
        entryFile: entryFile || files[0]?.path || 'App.tsx',
        files,
        assets,
        liveRevision: Date.now(),
        previewSource,
        localServerUrl: normalizeLocalServerUrl(localServerUrl) || 'http://localhost:5173',
        idxSessionId,
        idxPreviewUrl,
      };
      const livePage = buildLiveImportedStudioPage(liveMeta);
      onImportToCanvas(livePage);
      onNotify(`Opened live "${projectName}" (${kind.toUpperCase()}) output directly in DesignX!`);
      onClose();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to open React project');
    } finally {
      setConverting(false);
    }
  };

  const handleGenerateEditableDesign = async () => {
    if (files.length === 0 || converting) return;
    setConverting(true);
    try {
      const resolvedEntry = entryFile || files[0]?.path || 'index.html';
      const { frames, method } = await extractEditableFramesFromCode(
        projectName,
        kind,
        files,
        resolvedEntry,
        assets,
        'desktop'
      );
      const editablePage: DesignPage = {
        id: uid('page'),
        name: `${projectName} · Editable UI`,
        frames,
        connections: [],
        importedCode: {
          kind,
          projectName,
          entryFile: resolvedEntry,
          files,
          assets,
          liveRevision: Date.now(),
        },
      };
      onImportToCanvas(editablePage);
      onNotify(
        `Converted "${projectName}" (${method === 'dom-measured' ? 'exact DOM layout' : 'UI analysis'}, ${frames[0]?.elements.length || 0} editable layers) — right-click or resize any element on Canvas!`
      );
      onClose();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to generate editable UI');
    } finally {
      setConverting(false);
    }
  };

  const handleDownloadBundle = (format: 'react' | 'html') => {
    const content =
      format === 'html'
        ? previewSrcDoc || buildUniversalHtmlPreviewDoc(files, entryFile, assets)
        : activeFile?.content || files.find((f) => /\.(tsx|jsx)$/i.test(f.path))?.content || '';
    const filename =
      format === 'html'
        ? `${projectName.toLowerCase().replace(/\s+/g, '-')}.html`
        : `${projectName.replace(/[^A-Za-z0-9]/g, '') || 'App'}.tsx`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    onNotify(`Downloaded ${filename}`);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5">
      <div className="w-full max-w-6xl h-[88vh] rounded-2xl bg-[#0B1020] border border-[#232D52] shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 border-b border-[#1D2542] bg-[#0F162B] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-violet-600 to-cyan-500 flex items-center justify-center text-white">
              <FolderOpen className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <span>React / HTML Project Importer &amp; Live Runner</span>
                {files.length > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      kind === 'react'
                        ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/40'
                        : 'bg-amber-500/20 text-amber-300 border border-amber-400/40'
                    }`}
                  >
                    {kind === 'react' ? 'React Live Bundler' : 'HTML Live'}
                  </span>
                )}
              </h3>
              <p className="text-[11px] text-slate-400">
                Select any React or full-stack project folder — compiles real multi-file React output directly into Jarvis Code Studio + VS Code File Structure.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {files.length > 0 && (
              <>
                <div className="flex items-center p-0.5 rounded-lg bg-[#090D1A] border border-white/10 text-[11px]">
                  {(['sim', 'split', 'code'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setViewMode(m)}
                      className={`px-2.5 py-1 rounded-md font-semibold capitalize ${
                        viewMode === m ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {m === 'sim' ? 'Live Output' : m === 'split' ? 'Split' : 'Code'}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setSimKey((k) => k + 1)}
                  title="Reload Live Simulation"
                  className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadBundle(kind)}
                  title={`Download ${kind.toUpperCase()}`}
                  className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-200 flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5 text-cyan-300" />
                  <span>{kind === 'react' ? '.tsx' : '.html'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => folderInputRef.current?.click()}
                  title="Import a new project folder"
                  className="px-2.5 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/35 text-xs font-semibold text-cyan-200 flex items-center gap-1 cursor-pointer"
                >
                  <FolderPlus className="w-3.5 h-3.5" />
                  <span>New Folder</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFiles([]);
                    setAssets({});
                    setEntryFile('');
                    setActiveFilePath('');
                    setProjectName('Imported Project');
                    setAuditFixSummary(null);
                    setIdxSessionId(undefined);
                    setIdxPreviewUrl(undefined);
                    onDeleteImportedFolder?.();
                  }}
                  title="Delete imported project folder"
                  className="px-2.5 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/35 text-xs font-semibold text-rose-200 flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Folder</span>
                </button>
                <button
                  type="button"
                  onClick={handleGenerateEditableDesign}
                  disabled={converting}
                  className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-violet-600 to-cyan-500 text-white text-xs font-semibold flex items-center gap-1.5 hover:brightness-110 disabled:opacity-60 shadow-[0_0_15px_rgba(34,211,238,0.35)]"
                >
                  {converting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  <span>{converting ? 'Converting...' : 'Convert & Edit on Canvas'}</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Hidden Folder & File Inputs */}
        <input
          ref={folderInputRef}
          type="file"
          multiple
          {...({ webkitdirectory: '', directory: '' } as React.InputHTMLAttributes<HTMLInputElement>)}
          onChange={(e) => {
            handleFileList(e.target.files);
            e.target.value = '';
          }}
          className="hidden"
        />
        <input
          ref={filesInputRef}
          type="file"
          multiple
          accept=".tsx,.ts,.jsx,.js,.mjs,.html,.htm,.css,.scss,.json,.svg,.png,.jpg,.jpeg,.webp"
          onChange={(e) => {
            handleFileList(e.target.files);
            e.target.value = '';
          }}
          className="hidden"
        />

        {/* Body */}
        {files.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-violet-600/25 to-cyan-500/25 border border-violet-500/35 flex items-center justify-center mb-4">
              {loadingFolder ? (
                <Loader2 className="w-9 h-9 text-cyan-300 animate-spin" />
              ) : (
                <FolderOpen className="w-9 h-9 text-cyan-300" />
              )}
            </div>
            <h4 className="text-lg font-bold text-white mb-1">
              Import Your React or Full-Stack Project Folder
            </h4>
            <p className="text-xs text-slate-400 max-w-lg mb-5 leading-relaxed">
              Select your local project folder (for example <span className="font-mono text-cyan-300">D:\full stack e-commerce</span>). Jarvis Code Studio automatically bundles your real React components, routes, CSS, and images and runs the live app directly on the studio canvas — with a VS Code File Structure explorer on the left.
            </p>

            <div className="w-full max-w-lg mb-4 p-3 rounded-xl bg-[#0F1526] border border-[#1E2942] space-y-2.5 text-left">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-200">
                  Google IDX Preview Server Mode
                </span>
                <div className="flex items-center p-0.5 rounded-lg bg-[#080C16] border border-[#1E2942]">
                  <button
                    type="button"
                    onClick={() => setPreviewSource('idx-server')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium flex items-center gap-1.5 transition-colors ${
                      previewSource === 'idx-server'
                        ? 'bg-[#1D2842] text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Server className="w-3 h-3 text-sky-400" />
                    <span>IDX Built-in Server</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewSource('local-server')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium flex items-center gap-1.5 transition-colors ${
                      previewSource === 'local-server'
                        ? 'bg-[#1D2842] text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <HardDrive className="w-3 h-3 text-emerald-400" />
                    <span>My Local Server</span>
                  </button>
                </div>
              </div>
              {previewSource === 'local-server' ? (
                <div className="flex items-center gap-2">
                  <input
                    value={localServerUrl}
                    onChange={(e) => setLocalServerUrl(e.target.value)}
                    placeholder="http://localhost:5173"
                    className="flex-1 px-3 py-1.5 rounded-lg bg-[#080C16] border border-[#243252] text-xs font-mono text-emerald-200 outline-none focus:border-sky-500"
                  />
                  <span className="text-[11px] text-slate-400 whitespace-nowrap">
                    Vite / CRA / Next
                  </span>
                </div>
              ) : (
                <p className="text-[11px] text-slate-400">
                  Bundles your imported React folder on our live IDX server automatically — you can switch to your own localhost server anytime from the preview bar.
                </p>
              )}
            </div>

            <label className="mb-5 inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none px-3 py-1.5 rounded-lg bg-[#11172A] border border-white/10">
              <input
                type="checkbox"
                checked={autoOpenInStudio}
                onChange={(e) => setAutoOpenInStudio(e.target.checked)}
                className="accent-cyan-400 rounded"
              />
              <span>Auto-convert imported HTML/React into exact editable Canva layers on import</span>
            </label>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                disabled={loadingFolder}
                onClick={() => folderInputRef.current?.click()}
                className="px-5 py-3 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 text-white text-sm font-semibold flex items-center gap-2 shadow-[0_0_25px_rgba(109,74,255,0.4)] hover:brightness-110 disabled:opacity-60"
              >
                <FolderOpen className="w-4 h-4" />
                <span>{loadingFolder ? 'Loading Project...' : 'Select Project Folder'}</span>
              </button>
              <button
                type="button"
                disabled={loadingFolder}
                onClick={() => filesInputRef.current?.click()}
                className="px-5 py-3 rounded-xl bg-[#151D38] border border-[#2B3761] text-slate-100 text-sm font-semibold flex items-center gap-2 hover:border-cyan-400/60 disabled:opacity-60"
              >
                <Upload className="w-4 h-4 text-cyan-300" />
                <span>Select Individual Files</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
            <div className="px-4 py-2 bg-gradient-to-r from-violet-950/90 via-[#101730] to-cyan-950/90 border-b border-cyan-500/40 flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-100 min-w-0">
                <Code2 className="w-4 h-4 text-cyan-400 shrink-0" />
                <span className="truncate">
                  <b>{projectName}</b> · Entry: <code className="text-cyan-300">{entryFile}</code> · {files.length} files &amp; {Object.keys(assets).length} assets
                </span>
                {uiAnalysis && (
                  <span className="hidden xl:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-white/8 border border-white/10 text-[10px] text-slate-200">
                    <span>{uiAnalysis.uiFileCount} UI files · {uiAnalysis.screens.length} screens · {uiAnalysis.fontFamily}</span>
                    <span className="flex items-center gap-0.5 ml-1">
                      {uiAnalysis.palette.swatches.slice(0, 4).map((hex) => (
                        <span
                          key={hex}
                          title={hex}
                          style={{ backgroundColor: hex }}
                          className="w-2.5 h-2.5 rounded-full border border-white/30 inline-block"
                        />
                      ))}
                    </span>
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleGenerateEditableDesign}
                  disabled={converting}
                  title="Extract exact DOM layout & styles into editable Canva layers synced back to source"
                  className="px-3 py-1 rounded-lg bg-gradient-to-r from-violet-600 to-cyan-500 hover:brightness-110 text-white text-xs font-bold flex items-center gap-1.5 shadow-[0_0_15px_rgba(34,211,238,0.4)] shrink-0 disabled:opacity-60"
                >
                  {converting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  <span>{converting ? 'Converting...' : 'Convert → Editable Canvas'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleOpenLiveInStudio}
                  disabled={converting}
                  className="px-2.5 py-1 rounded-lg bg-white/8 hover:bg-white/15 border border-white/15 text-slate-200 text-xs font-semibold flex items-center gap-1.5 shrink-0 disabled:opacity-60"
                >
                  <Play className="w-3 h-3 fill-slate-200" />
                  <span>Raw Live Iframe</span>
                </button>
              </div>
            </div>

            {/* Automatic Security & Glitch Scan Banner */}
            {codeAudit && (() => {
              const issues = codeAudit.findings.filter((f) => f.severity !== 'pass');
              const isClean = issues.length === 0;
              return (
                <div
                  className={`px-4 py-2 border-b flex flex-col gap-2 shrink-0 ${
                    isClean
                      ? 'bg-emerald-950/35 border-emerald-500/25'
                      : 'bg-amber-950/35 border-amber-500/30'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {isClean ? (
                        <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                      ) : (
                        <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                      )}
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold tabular-nums ${
                          isClean
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/35'
                            : 'bg-amber-500/20 text-amber-200 border border-amber-400/40'
                        }`}
                      >
                        Security {codeAudit.score}% ({codeAudit.grade})
                      </span>
                      <span className="text-xs text-slate-200 truncate">
                        {auditFixSummary || codeAudit.summary}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {issues.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setShowAuditDetails((v) => !v)}
                          className="px-2.5 py-1 rounded-lg bg-white/8 hover:bg-white/14 text-[11px] font-semibold text-slate-200 flex items-center gap-1"
                        >
                          <span>
                            {issues.length} Issue{issues.length === 1 ? '' : 's'}
                          </span>
                          {showAuditDetails ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={hardeningCode}
                        onClick={handleAIFixAndSecure}
                        className="px-3 py-1 rounded-lg bg-gradient-to-r from-emerald-500 to-cyan-500 hover:brightness-110 text-slate-950 text-[11px] font-bold flex items-center gap-1.5 shadow disabled:opacity-60"
                      >
                        {hardeningCode ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {hardeningCode
                            ? 'AI Fixing & Securing...'
                            : isClean
                              ? 'AI Redesign & Harden'
                              : 'AI Fix Glitches & Secure'}
                        </span>
                      </button>
                    </div>
                  </div>

                  {showAuditDetails && issues.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5 max-h-32 overflow-y-auto pt-1">
                      {issues.map((item) => (
                        <div
                          key={item.id}
                          className="px-2.5 py-1.5 rounded-lg bg-[#080D1B]/90 border border-white/10 flex items-start gap-2 text-[11px]"
                        >
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <div className="font-semibold text-white truncate">
                              {item.title}{' '}
                              <span className="font-mono text-[10px] text-cyan-300">
                                ({item.location})
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-400 truncate">
                              {item.description}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {isClean && auditFixSummary && (
                    <div className="text-[11px] text-emerald-300 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>All imported files verified clean and reloaded in live output.</span>
                    </div>
                  )}
                </div>
              );
            })()}

            <div className="flex-1 flex min-h-0 overflow-hidden">
              {/* Left File List */}
              <div className="w-60 shrink-0 border-r border-[#1C2442] bg-[#0D1326] flex flex-col">
                <div className="p-2.5 border-b border-white/10 flex items-center justify-between gap-1">
                  <span className="text-[11px] font-bold text-slate-200 truncate">
                    {projectName} ({files.length})
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => folderInputRef.current?.click()}
                      title="Import another folder"
                      className="p-1 rounded bg-white/5 hover:bg-white/10 text-slate-300"
                    >
                      <FolderOpen className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => filesInputRef.current?.click()}
                      title="Upload files"
                      className="p-1 rounded bg-white/5 hover:bg-white/10 text-slate-300"
                    >
                      <Upload className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                {/* Manual Mode Toggle in case user wants to switch React vs HTML sim */}
                <div className="px-2.5 py-2 border-b border-white/5 flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setKind('react')}
                    className={`flex-1 py-1 rounded text-[10px] font-semibold flex items-center justify-center gap-1 ${
                      kind === 'react'
                        ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                        : 'bg-[#121A33] text-slate-400'
                    }`}
                  >
                    <Code2 className="w-3 h-3" />
                    React Sim
                  </button>
                  <button
                    type="button"
                    onClick={() => setKind('html')}
                    className={`flex-1 py-1 rounded text-[10px] font-semibold flex items-center justify-center gap-1 ${
                      kind === 'html'
                        ? 'bg-amber-500/20 text-amber-200 border border-amber-400/40'
                        : 'bg-[#121A33] text-slate-400'
                    }`}
                  >
                    <Globe className="w-3 h-3" />
                    HTML Sim
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-1.5 space-y-0.5">
                  {files.map((f, idx) => {
                    const isActive = activeFile?.path === f.path;
                    const isEntry = entryFile === f.path;
                    return (
                      <button
                        key={`${f.path}_${idx}`}
                        type="button"
                        onClick={() => setActiveFilePath(f.path)}
                        className={`w-full px-2 py-1.5 rounded-lg text-left text-[11px] flex items-center justify-between gap-1.5 transition-colors ${
                          isActive
                            ? 'bg-violet-600/25 text-white border border-violet-500/40'
                            : 'text-slate-400 hover:text-white hover:bg-white/5'
                        }`}
                      >
                        <span className="flex items-center gap-1.5 truncate">
                          <FileCode2 className="w-3 h-3 shrink-0 text-cyan-400" />
                          <span className="truncate">{f.path}</span>
                        </span>
                        {isEntry && (
                          <span className="px-1 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[9px] font-bold shrink-0">
                            Entry
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Code Editor Pane */}
              {(viewMode === 'code' || viewMode === 'split') && (
                <div
                  className={`${
                    viewMode === 'split' ? 'w-1/2 border-r border-[#1C2442]' : 'flex-1'
                  } flex flex-col min-w-0 bg-[#080C18]`}
                >
                  <div className="px-3 py-1.5 border-b border-white/10 bg-[#0E1428] flex items-center justify-between text-[11px] text-slate-300">
                    <span className="font-mono truncate">{activeFile?.path}</span>
                    {activeFile && activeFile.path !== entryFile && (
                      <button
                        type="button"
                        onClick={() => {
                          setEntryFile(activeFile.path);
                          setSimKey((k) => k + 1);
                        }}
                        className="px-2 py-0.5 rounded bg-violet-600/25 text-violet-200 hover:bg-violet-600/40 text-[10px] font-semibold"
                      >
                        Set as Entry
                      </button>
                    )}
                  </div>
                  <textarea
                    value={activeFile?.content || ''}
                    onChange={(e) => updateActiveFileContent(e.target.value)}
                    spellCheck={false}
                    className="flex-1 w-full p-3 bg-transparent text-xs font-mono text-slate-200 leading-relaxed focus:outline-none resize-none"
                  />
                </div>
              )}

              {/* Live Google IDX / Local Server Preview Pane */}
              {(viewMode === 'sim' || viewMode === 'split') && (
                <div className="flex-1 flex flex-col min-w-0 bg-[#0B101C]">
                  <IdxWebPreviewFrame
                    importedCode={{
                      kind,
                      projectName,
                      entryFile: entryFile || files[0]?.path || 'src/App.tsx',
                      files,
                      assets,
                      liveRevision: simKey,
                      previewSource,
                      localServerUrl,
                      idxSessionId,
                      idxPreviewUrl,
                    }}
                    title={`IDX Preview - ${projectName}`}
                    onUpdateImportedMeta={(patch) => {
                      if (patch.previewSource && patch.previewSource !== 'browser-runtime') {
                        setPreviewSource(patch.previewSource);
                      }
                      if (patch.localServerUrl) setLocalServerUrl(patch.localServerUrl);
                      if (patch.idxSessionId) setIdxSessionId(patch.idxSessionId);
                      if (patch.idxPreviewUrl) setIdxPreviewUrl(patch.idxPreviewUrl);
                    }}
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
