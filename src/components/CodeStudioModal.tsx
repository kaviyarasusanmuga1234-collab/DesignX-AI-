import React, { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  Bug,
  Check,
  ChevronDown,
  ChevronRight,
  Code2,
  Copy,
  Download,
  Eye,
  FileCode2,
  FileJson,
  FileText,
  Film,
  Folder,
  FolderOpen,
  Image as ImageIcon,
  Layers,
  Loader2,
  ShieldCheck,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import { DesignPage, DesignProject } from '../types/design';
import { fixCodeWithAI } from '../utils/aiClient';
import {
  collectProjectMediaManifest,
  detectUsedComponents,
  downloadProjectZip,
  EXPORT_LANGUAGE_OPTIONS,
  ExportLanguage,
  generateStandaloneHTML,
  generateStructuredDeveloperProject,
  getExportLanguageOption,
  VirtualProjectFile,
} from '../utils/codeGenerator';

interface CodeStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: DesignProject;
  page: DesignPage;
  onOpenBugFinder?: () => void;
  onOpenSecurityCheckup?: () => void;
  bugCount?: number;
  securityScore?: number;
}

interface TreeNode {
  name: string;
  fullPath: string;
  isFolder: boolean;
  file?: VirtualProjectFile;
  children: TreeNode[];
}

function buildFileTree(files: VirtualProjectFile[]): TreeNode[] {
  const root: TreeNode[] = [];

  for (const file of files) {
    const parts = file.path.split('/');
    let currentList = root;
    let accum = '';

    parts.forEach((part, idx) => {
      accum = accum ? `${accum}/${part}` : part;
      const isLast = idx === parts.length - 1;
      let existing = currentList.find((n) => n.name === part && n.isFolder === !isLast);
      if (!existing) {
        existing = {
          name: part,
          fullPath: accum,
          isFolder: !isLast,
          file: isLast ? file : undefined,
          children: [],
        };
        currentList.push(existing);
      }
      currentList = existing.children;
    });
  }

  const sortNodes = (nodes: TreeNode[]): TreeNode[] =>
    nodes
      .sort((a, b) => {
        if (a.isFolder !== b.isFolder) return a.isFolder ? -1 : 1;
        return a.name.localeCompare(b.name);
      })
      .map((n) => ({ ...n, children: sortNodes(n.children) }));

  return sortNodes(root);
}

export const CodeStudioModal: React.FC<CodeStudioModalProps> = ({
  isOpen,
  onClose,
  project,
  page,
  onOpenBugFinder,
  onOpenSecurityCheckup,
  bugCount = 0,
  securityScore = 100,
}) => {
  const [selectedLanguage, setSelectedLanguage] = useState<ExportLanguage>('react-ts');
  const langOption = useMemo(
    () => getExportLanguageOption(selectedLanguage),
    [selectedLanguage]
  );

  const generatedFiles = useMemo<VirtualProjectFile[]>(
    () =>
      generateStructuredDeveloperProject(project, page, {
        language: selectedLanguage,
        bundleMediaAssets: true,
      }),
    [page, project, selectedLanguage]
  );

  const usedComponents = useMemo(() => detectUsedComponents(page), [page]);
  const mediaManifest = useMemo(
    () => collectProjectMediaManifest(project, page, selectedLanguage),
    [project, page, selectedLanguage]
  );

  const fileTree = useMemo(() => buildFileTree(generatedFiles), [generatedFiles]);

  const [selectedPath, setSelectedPath] = useState(langOption.defaultEntryPath);
  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({});
  const [editedMap, setEditedMap] = useState<Record<string, string>>({});
  const [showLivePreview, setShowLivePreview] = useState(true);
  const [copied, setCopied] = useState(false);
  const [fixing, setFixing] = useState(false);
  const [fixSummary, setFixSummary] = useState<string[]>([]);
  const [fixError, setFixError] = useState('');
  const [downloadingZip, setDownloadingZip] = useState(false);
  const [zipStatus, setZipStatus] = useState('');

  useEffect(() => {
    setEditedMap({});
    setFixSummary([]);
    setFixError('');
    setZipStatus('');
    setSelectedPath(langOption.defaultEntryPath);

    // Auto-expand top folders when switching language
    const nextExpanded: Record<string, boolean> = {};
    generatedFiles.forEach((f) => {
      const parts = f.path.split('/');
      let acc = '';
      for (let i = 0; i < parts.length - 1; i += 1) {
        acc = acc ? `${acc}/${parts[i]}` : parts[i];
        nextExpanded[acc] = true;
      }
    });
    setExpandedFolders(nextExpanded);
  }, [isOpen, page.id, selectedLanguage, langOption.defaultEntryPath, generatedFiles]);

  // Live preview HTML keeps original data/blob/http URLs so imported images & videos render live
  const previewHtmlCode = useMemo(() => {
    if (selectedLanguage === 'html' && editedMap['index.html']) {
      let raw = editedMap['index.html'];
      for (const entry of mediaManifest.entries) {
        raw = raw.split(entry.publicRef).join(entry.sourceUrl);
      }
      return raw;
    }
    return generateStandaloneHTML(page, project.name);
  }, [selectedLanguage, editedMap, mediaManifest.entries, page, project.name]);

  if (!isOpen) return null;

  const activeFile =
    generatedFiles.find((f) => f.path === selectedPath) || generatedFiles[0];
  const currentCode = editedMap[activeFile.path] ?? activeFile.content;

  const toggleFolder = (folderPath: string) => {
    setExpandedFolders((prev) => ({ ...prev, [folderPath]: !prev[folderPath] }));
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(currentCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadZip = async () => {
    if (downloadingZip) return;
    setDownloadingZip(true);
    setZipStatus('');
    try {
      const result = await downloadProjectZip(project, page, selectedLanguage, editedMap);
      setZipStatus(
        `Downloaded ${result.filename} (${result.fileCount} files · ${result.mediaCount} media bundled · No .env)`
      );
    } catch (err) {
      setFixError(err instanceof Error ? err.message : 'Failed to build ZIP archive');
    } finally {
      setDownloadingZip(false);
    }
  };

  const handleAIFix = async () => {
    if (activeFile.category === 'assets') return;
    setFixing(true);
    setFixError('');
    setFixSummary([]);
    try {
      const res = await fixCodeWithAI(currentCode, activeFile.language);
      if (res.fixedCode) {
        setEditedMap((prev) => ({ ...prev, [activeFile.path]: res.fixedCode }));
      }
      setFixSummary(res.fixes || ['Optimized formatting, types, and structure']);
    } catch (err) {
      setFixError(err instanceof Error ? err.message : 'AI Code Fixer failed');
    } finally {
      setFixing(false);
    }
  };

  const renderFileIcon = (file: VirtualProjectFile) => {
    if (file.category === 'assets') {
      return file.language === 'video' ? (
        <Film className="w-3.5 h-3.5 shrink-0 text-fuchsia-400" />
      ) : (
        <ImageIcon className="w-3.5 h-3.5 shrink-0 text-pink-400" />
      );
    }
    if (file.category === 'security') {
      return <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-emerald-400" />;
    }
    if (file.language === 'json') {
      return <FileJson className="w-3.5 h-3.5 shrink-0 text-amber-400" />;
    }
    if (file.language === 'markdown') {
      return <FileText className="w-3.5 h-3.5 shrink-0 text-slate-400" />;
    }
    return <FileCode2 className="w-3.5 h-3.5 shrink-0 text-cyan-400" />;
  };

  const renderTree = (nodes: TreeNode[], depth = 0): React.ReactNode =>
    nodes.map((node) => {
      if (node.isFolder) {
        const isExpanded = expandedFolders[node.fullPath] !== false;
        return (
          <div key={node.fullPath}>
            <button
              type="button"
              onClick={() => toggleFolder(node.fullPath)}
              style={{ paddingLeft: `${8 + depth * 12}px` }}
              className="w-full py-1.5 pr-2 rounded-lg text-left text-[11px] font-semibold text-slate-300 hover:text-white hover:bg-white/5 flex items-center gap-1.5 transition-colors"
            >
              {isExpanded ? (
                <ChevronDown className="w-3 h-3 text-slate-500 shrink-0" />
              ) : (
                <ChevronRight className="w-3 h-3 text-slate-500 shrink-0" />
              )}
              {isExpanded ? (
                <FolderOpen className="w-3.5 h-3.5 text-violet-400 shrink-0" />
              ) : (
                <Folder className="w-3.5 h-3.5 text-violet-400/80 shrink-0" />
              )}
              <span className="truncate">{node.name}</span>
              <span className="ml-auto text-[9px] font-mono text-slate-500">
                {node.children.length}
              </span>
            </button>
            {isExpanded && <div className="space-y-0.5">{renderTree(node.children, depth + 1)}</div>}
          </div>
        );
      }

      const file = node.file!;
      const active = file.path === activeFile.path;
      const isModified = Boolean(editedMap[file.path]);
      return (
        <button
          key={`${file.path}_${depth}_${node.name}`}
          type="button"
          onClick={() => setSelectedPath(file.path)}
          style={{ paddingLeft: `${20 + depth * 12}px` }}
          className={`w-full py-1.5 pr-2 rounded-lg text-left text-[11px] font-mono flex items-center gap-1.5 transition-colors ${
            active
              ? 'bg-violet-600/25 text-white border border-violet-500/40'
              : 'text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent'
          }`}
        >
          {renderFileIcon(file)}
          <span className="truncate">{node.name}</span>
          {isModified && <span className="ml-auto w-1.5 h-1.5 rounded-full bg-cyan-400 shrink-0" />}
        </button>
      );
    });

  const activeMediaCount = mediaManifest.entries.length;
  const activeVideoCount = mediaManifest.entries.filter((m) => m.kind === 'video').length;
  const activeImageCount = mediaManifest.entries.filter(
    (m) => m.kind === 'image' || m.kind === 'svg'
  ).length;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-[1440px] h-[92vh] rounded-2xl bg-[#0A0E1B] border border-[#232E52] shadow-2xl flex flex-col overflow-hidden">
        {/* Header Bar */}
        <div className="px-5 py-3 border-b border-[#1C243D] bg-[#080B15] flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-violet-600 to-cyan-500 flex items-center justify-center text-white shrink-0">
              <Code2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-white truncate">
                Structured Code &amp; ZIP Export — {project.name} ({page.name})
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                Choose output language first · Used-only components · No .env files · All imported images &amp; videos bundled
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap shrink-0">
            {onOpenBugFinder && (
              <button
                type="button"
                onClick={onOpenBugFinder}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition-colors ${
                  bugCount === 0
                    ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300 hover:bg-emerald-500/25'
                    : 'bg-amber-500/15 border-amber-400/40 text-amber-200 hover:bg-amber-500/25'
                }`}
              >
                <Bug className="w-3.5 h-3.5" />
                <span>Bugs ({bugCount === 0 ? '0' : bugCount})</span>
              </button>
            )}

            {onOpenSecurityCheckup && (
              <button
                type="button"
                onClick={onOpenSecurityCheckup}
                className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/35 text-emerald-200 text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Security ({securityScore}%)</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowLivePreview((v) => !v)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 border transition-colors ${
                showLivePreview
                  ? 'bg-cyan-500/20 border-cyan-400/40 text-cyan-200'
                  : 'bg-[#11172A] border-[#1E2744] text-slate-300'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Preview</span>
            </button>

            <button
              type="button"
              disabled={fixing || activeFile.category === 'assets'}
              onClick={handleAIFix}
              className="px-2.5 py-1.5 rounded-lg bg-violet-600/25 hover:bg-violet-600/40 border border-violet-500/40 text-violet-200 text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50"
            >
              {fixing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wrench className="w-3.5 h-3.5" />}
              <span>AI Fix File</span>
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className="px-2.5 py-1.5 rounded-lg bg-[#11172A] hover:bg-[#192340] border border-[#1E2744] text-xs font-medium text-slate-200 flex items-center gap-1.5"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>

            <button
              type="button"
              disabled={downloadingZip}
              onClick={handleDownloadZip}
              className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-violet-600 to-cyan-500 hover:brightness-110 text-white text-xs font-bold flex items-center gap-1.5 shadow-[0_0_20px_rgba(34,211,238,0.3)] disabled:opacity-60 cursor-pointer"
            >
              {downloadingZip ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>
                {downloadingZip ? 'Packing ZIP...' : `Download ${langOption.shortLabel} ZIP`}
              </span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Step 1: Choose Output Language Before Downloading ZIP */}
        <div className="px-5 py-2.5 bg-[#0D1326] border-b border-[#1C243D] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 mr-1">
              <Archive className="w-3.5 h-3.5 text-cyan-400" />
              <span>Output Language:</span>
            </span>
            {EXPORT_LANGUAGE_OPTIONS.map((opt) => {
              const active = opt.id === selectedLanguage;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSelectedLanguage(opt.id)}
                  title={opt.subtitle}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer flex items-center gap-1.5 ${
                    active
                      ? 'bg-gradient-to-r from-violet-600/35 to-cyan-500/30 border-cyan-400/70 text-white shadow-[0_0_16px_rgba(34,211,238,0.2)]'
                      : 'bg-[#11172A] border-[#1E2744] text-slate-300 hover:text-white hover:border-slate-500'
                  }`}
                >
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 text-[11px] flex-wrap">
            <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 font-semibold">
              No .env files
            </span>
            <span className="px-2 py-0.5 rounded-md bg-violet-500/15 border border-violet-400/30 text-violet-200 font-semibold flex items-center gap-1">
              <Layers className="w-3 h-3" />
              <span>
                {usedComponents.usedComponentLabels.length} Used Components
              </span>
            </span>
            <span className="px-2 py-0.5 rounded-md bg-cyan-500/15 border border-cyan-400/30 text-cyan-200 font-semibold flex items-center gap-1">
              <ImageIcon className="w-3 h-3" />
              <span>
                {activeMediaCount > 0
                  ? `${activeImageCount} Image${activeImageCount === 1 ? '' : 's'} · ${activeVideoCount} Video${activeVideoCount === 1 ? '' : 's'} in ${langOption.assetPrefix}/`
                  : '0 External Media'}
              </span>
            </span>
          </div>
        </div>

        {/* Status / AI Fix Banner */}
        {(fixSummary.length > 0 || fixError || zipStatus) && (
          <div
            className={`px-5 py-2 text-xs border-b flex items-center gap-2 ${
              fixError
                ? 'bg-rose-500/15 border-rose-500/30 text-rose-200'
                : 'bg-emerald-500/12 border-emerald-500/30 text-emerald-200'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>
              {fixError || zipStatus || `AI Code Fixer applied: ${fixSummary.join(' · ')}`}
            </span>
          </div>
        )}

        {/* Workspace Split: Structured Folder Explorer | Code / Media Viewer | Live Preview */}
        <div className="flex-1 flex min-h-0">
          {/* Structured Folder Explorer */}
          <div className="w-64 border-r border-[#1C243D] bg-[#080B14] flex flex-col shrink-0">
            <div className="px-3 py-2.5 border-b border-[#161E34] flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-200 truncate">
                <FolderOpen className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span className="truncate">
                  {project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'project-root'}
                </span>
              </div>
              <span className="text-[10px] font-mono text-slate-500 shrink-0">
                {generatedFiles.length} files
              </span>
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-0.5">{renderTree(fileTree)}</div>

            <div className="p-2.5 border-t border-[#161E34] bg-[#0B1020] text-[10px] text-slate-400 space-y-1">
              <div className="font-semibold text-slate-300">Included Used Modules</div>
              <div className="flex flex-wrap gap-1">
                {usedComponents.usedComponentLabels.length > 0 ? (
                  usedComponents.usedComponentLabels.map((lbl) => (
                    <span
                      key={lbl}
                      className="px-1.5 py-0.5 rounded bg-white/5 border border-white/10 font-mono text-[9px] text-cyan-300"
                    >
                      {lbl}
                    </span>
                  ))
                ) : (
                  <span className="text-[10px] text-slate-500">Clean frame layout</span>
                )}
              </div>
            </div>
          </div>

          {/* Code Editor or Bundled Media Asset Preview */}
          <div className="flex-1 flex flex-col min-w-0 bg-[#060911]">
            <div className="px-4 py-2 border-b border-[#182037] flex items-center justify-between text-[11px] font-mono text-slate-400">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-cyan-300 truncate">{activeFile.path}</span>
                <span className="px-1.5 py-0.5 rounded bg-white/5 text-[9px] uppercase text-slate-400">
                  {activeFile.category}
                </span>
              </div>
              <span className="shrink-0">
                {activeFile.category === 'assets'
                  ? activeFile.language.toUpperCase()
                  : `${currentCode.split('\n').length} lines · ${activeFile.language.toUpperCase()}`}
              </span>
            </div>

            {activeFile.category === 'assets' && activeFile.sourceUrl ? (
              <div className="flex-1 flex flex-col items-center justify-center p-6 gap-4 overflow-auto">
                {activeFile.language === 'video' ? (
                  <video
                    src={activeFile.sourceUrl}
                    controls
                    autoPlay
                    muted
                    loop
                    playsInline
                    className="max-w-full max-h-[60vh] rounded-xl border border-white/15 shadow-2xl"
                  />
                ) : activeFile.language === 'audio' ? (
                  <audio src={activeFile.sourceUrl} controls className="w-full max-w-md" />
                ) : (
                  <img
                    src={activeFile.sourceUrl}
                    alt={activeFile.path}
                    className="max-w-full max-h-[60vh] object-contain rounded-xl border border-white/15 shadow-2xl"
                  />
                )}
                <div className="text-xs font-mono text-slate-300 text-center">
                  Bundled at <span className="text-cyan-300">{activeFile.path}</span> inside your downloaded ZIP
                </div>
              </div>
            ) : (
              <textarea
                value={currentCode}
                onChange={(e) =>
                  setEditedMap((prev) => ({ ...prev, [activeFile.path]: e.target.value }))
                }
                spellCheck={false}
                className="flex-1 w-full p-4 bg-transparent text-xs font-mono leading-relaxed text-indigo-100 outline-none resize-none"
              />
            )}
          </div>

          {/* Live HTML Sandbox Preview (with resolved media URLs so images & videos play) */}
          {showLivePreview && (
            <div className="w-[420px] border-l border-[#1C243D] bg-[#0B101E] flex flex-col shrink-0">
              <div className="px-3.5 py-2 border-b border-[#182037] flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-200">Live Output Preview</span>
                <span className="text-[11px] text-slate-400">Media &amp; buttons active</span>
              </div>
              <iframe
                title="DesignX Live Export Preview"
                srcDoc={previewHtmlCode}
                sandbox="allow-scripts"
                className="flex-1 w-full bg-[#070A12] border-0"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
