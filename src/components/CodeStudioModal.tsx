import React, { useEffect, useMemo, useState } from 'react';
import {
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
  Folder,
  FolderOpen,
  Loader2,
  ShieldCheck,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import { DesignPage, DesignProject } from '../types/design';
import { fixCodeWithAI } from '../utils/aiClient';
import {
  downloadReactProjectZip,
  generateStructuredDeveloperProject,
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
  const generatedFiles = useMemo<VirtualProjectFile[]>(
    () => generateStructuredDeveloperProject(project, page),
    [page, project]
  );

  const fileTree = useMemo(() => buildFileTree(generatedFiles), [generatedFiles]);

  const [selectedPath, setSelectedPath] = useState('src/App.tsx');
  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({
    src: true,
    'src/pages': true,
    'src/components': true,
    'src/components/ui': true,
    'src/components/layout': true,
    'src/types': true,
    'src/store': true,
    'src/hooks': true,
    'src/services': true,
    'src/security': true,
    'src/styles': true,
    'src/data': true,
    public: true,
  });
  const [editedMap, setEditedMap] = useState<Record<string, string>>({});
  const [showLivePreview, setShowLivePreview] = useState(true);
  const [copied, setCopied] = useState(false);
  const [fixing, setFixing] = useState(false);
  const [fixSummary, setFixSummary] = useState<string[]>([]);
  const [fixError, setFixError] = useState('');

  useEffect(() => {
    setEditedMap({});
    setFixSummary([]);
    setFixError('');
    setSelectedPath('src/App.tsx');
  }, [isOpen, page.id]);

  if (!isOpen) return null;

  const activeFile =
    generatedFiles.find((f) => f.path === selectedPath) || generatedFiles[0];
  const currentCode = editedMap[activeFile.path] ?? activeFile.content;
  const htmlCode =
    editedMap['index.html'] ??
    generatedFiles.find((f) => f.path === 'index.html')?.content ??
    '';

  const toggleFolder = (folderPath: string) => {
    setExpandedFolders((prev) => ({ ...prev, [folderPath]: !prev[folderPath] }));
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(currentCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadHtml = () => {
    const blob = new Blob([htmlCode], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadReactTsx = () => {
    const reactCode =
      editedMap['src/App.tsx'] ??
      generatedFiles.find((f) => f.path === 'src/App.tsx')?.content ??
      currentCode;
    const blob = new Blob([reactCode], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.name.replace(/[^a-zA-Z0-9]+/g, '') || 'JarvisStudioApp'}.tsx`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAIFix = async () => {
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
    if (file.category === 'security') {
      return <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-emerald-400" />;
    }
    if (file.language === 'json') {
      return <FileJson className="w-3.5 h-3.5 shrink-0 text-amber-400" />;
    }
    if (file.language === 'markdown' || file.language === 'env') {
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

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-[1420px] h-[91vh] rounded-2xl bg-[#0A0E1B] border border-[#232E52] shadow-2xl flex flex-col overflow-hidden">
        {/* Header Bar */}
        <div className="px-5 py-3.5 border-b border-[#1C243D] bg-[#080B15] flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-violet-600 to-cyan-500 flex items-center justify-center text-white shrink-0">
              <Code2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-white truncate">
                Developer Code Output — {project.name} ({page.name})
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                Structured Folder Architecture · Typed Data Models · Store · Services · Security Middleware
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
                <span>Bug Finder ({bugCount === 0 ? 'Clean' : bugCount})</span>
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
              disabled={fixing}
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
              onClick={handleDownloadHtml}
              className="px-2.5 py-1.5 rounded-lg bg-[#11172A] hover:bg-[#192340] border border-[#1E2744] text-xs font-medium text-amber-200 flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>HTML</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadReactTsx}
              className="px-2.5 py-1.5 rounded-lg bg-[#11172A] hover:bg-[#192340] border border-cyan-500/35 text-xs font-medium text-cyan-200 flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>.tsx</span>
            </button>

            <button
              type="button"
              onClick={() => downloadReactProjectZip(project, page, editedMap)}
              className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-violet-600 to-cyan-500 hover:brightness-110 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Full Project ZIP</span>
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

        {/* AI Fix Banner */}
        {(fixSummary.length > 0 || fixError) && (
          <div
            className={`px-5 py-2 text-xs border-b flex items-center gap-2 ${
              fixError
                ? 'bg-rose-500/15 border-rose-500/30 text-rose-200'
                : 'bg-emerald-500/12 border-emerald-500/30 text-emerald-200'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>{fixError || `AI Code Fixer applied: ${fixSummary.join(' · ')}`}</span>
          </div>
        )}

        {/* Workspace Split: Structured Folder Explorer | Code Editor | Live HTML Preview */}
        <div className="flex-1 flex min-h-0">
          {/* Structured Developer Folder Explorer */}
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

            <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
              {renderTree(fileTree)}
            </div>

            <div className="p-2.5 border-t border-[#161E34] bg-[#0B1020] text-[10px] text-slate-400 space-y-1">
              <div className="font-semibold text-slate-300">Architecture Layers</div>
              <div className="flex flex-wrap gap-1">
                {['pages/', 'components/', 'types/', 'store/', 'hooks/', 'services/', 'security/'].map(
                  (dir) => (
                    <span
                      key={dir}
                      className="px-1.5 py-0.5 rounded bg-white/5 border border-white/10 font-mono text-[9px] text-cyan-300"
                    >
                      {dir}
                    </span>
                  )
                )}
              </div>
            </div>
          </div>

          {/* Code Editor */}
          <div className="flex-1 flex flex-col min-w-0 bg-[#060911]">
            <div className="px-4 py-2 border-b border-[#182037] flex items-center justify-between text-[11px] font-mono text-slate-400">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-cyan-300 truncate">{activeFile.path}</span>
                <span className="px-1.5 py-0.5 rounded bg-white/5 text-[9px] uppercase text-slate-400">
                  {activeFile.category}
                </span>
              </div>
              <span className="shrink-0">
                {currentCode.split('\n').length} lines · {activeFile.language.toUpperCase()}
              </span>
            </div>
            <textarea
              value={currentCode}
              onChange={(e) =>
                setEditedMap((prev) => ({ ...prev, [activeFile.path]: e.target.value }))
              }
              spellCheck={false}
              className="flex-1 w-full p-4 bg-transparent text-xs font-mono leading-relaxed text-indigo-100 outline-none resize-none"
            />
          </div>

          {/* Live HTML Sandbox Preview */}
          {showLivePreview && (
            <div className="w-[420px] border-l border-[#1C243D] bg-[#0B101E] flex flex-col shrink-0">
              <div className="px-3.5 py-2 border-b border-[#182037] flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-200">Live Compiled HTML Preview</span>
                <span className="text-[11px] text-slate-400">Interactive buttons active</span>
              </div>
              <iframe
                title="Jarvis Code Studio Live Preview"
                srcDoc={htmlCode}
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
