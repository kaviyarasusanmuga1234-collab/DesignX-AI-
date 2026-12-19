import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Code2,
  Eye,
  FileCode2,
  FileJson,
  FileText,
  Folder,
  FolderOpen,
  FolderPlus,
  Globe,
  Image as ImageIcon,
  Palette,
  Play,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Terminal,
  Trash2,
  X,
} from 'lucide-react';
import { DesignPage, DesignProject, ImportedCodebaseMeta } from '../types/design';
import { generateStructuredDeveloperProject } from '../utils/codeGenerator';
import { MovableContextPopup } from './MovableContextPopup';

interface FileStructureExplorerProps {
  project: DesignProject;
  page: DesignPage;
  externalOpenFile?: { path: string; nonce: number } | null;
  onOpenFolderImport: () => void;
  onDeleteImportedFolder?: () => void;
  onDeleteAllFiles?: () => void;
  onRestoreStarterFiles?: () => void;
  onOpenTerminalAtPath?: (folderPath: string) => void;
  onRunFileInTerminal?: (filePath: string) => void;
  onViewFileOnCanvas?: (filePath: string) => void;
  onAnalyzeAndGenerateUi?: () => void;
  onUpdatePageImportedCode?: (meta: ImportedCodebaseMeta) => void;
  onNotify: (msg: string) => void;
}

interface TreeNode {
  name: string;
  path: string;
  kind: 'folder' | 'file';
  children?: TreeNode[];
  content?: string;
}

function buildFileTree(files: Array<{ path: string; content: string }>): TreeNode[] {
  const root: TreeNode[] = [];

  for (const file of files) {
    const cleanPath = file.path.replace(/\\/g, '/').replace(/^\/+/, '');
    const parts = cleanPath.split('/').filter(Boolean);
    let currentLevel = root;

    parts.forEach((part, idx) => {
      const isFile = idx === parts.length - 1;
      const fullPath = parts.slice(0, idx + 1).join('/');
      let existing = currentLevel.find(
        (n) => n.name === part && n.kind === (isFile ? 'file' : 'folder')
      );
      if (!existing) {
        existing = isFile
          ? { name: part, path: file.path, kind: 'file', content: file.content }
          : { name: part, path: fullPath, kind: 'folder', children: [] };
        currentLevel.push(existing);
      }
      if (!isFile && existing.children) {
        currentLevel = existing.children;
      }
    });
  }

  const sortNodes = (nodes: TreeNode[]): TreeNode[] =>
    nodes
      .sort((a, b) => {
        if (a.kind !== b.kind) return a.kind === 'folder' ? -1 : 1;
        return a.name.localeCompare(b.name);
      })
      .map((n) => (n.children ? { ...n, children: sortNodes(n.children) } : n));

  return sortNodes(root);
}

function collectFolderPaths(nodes: TreeNode[]): string[] {
  const out: string[] = [];
  for (const n of nodes) {
    if (n.kind === 'folder') {
      out.push(n.path);
      if (n.children) out.push(...collectFolderPaths(n.children));
    }
  }
  return out;
}

function getParentFolder(filePath: string): string {
  const norm = filePath.replace(/\\/g, '/').replace(/^\/+/, '');
  const idx = norm.lastIndexOf('/');
  return idx > 0 ? norm.slice(0, idx) : '';
}

function getFileIconMeta(filename: string): {
  Icon: React.ComponentType<{ className?: string }>;
  colorClass: string;
} {
  const lower = filename.toLowerCase();
  if (/\.(tsx|jsx)$/.test(lower)) return { Icon: Code2, colorClass: 'text-cyan-400' };
  if (/\.(ts|js|mjs|cjs)$/.test(lower)) return { Icon: FileCode2, colorClass: 'text-amber-300' };
  if (/\.(css|scss|sass)$/.test(lower)) return { Icon: Palette, colorClass: 'text-sky-400' };
  if (/\.json$/.test(lower)) return { Icon: FileJson, colorClass: 'text-yellow-300' };
  if (/\.html?$/.test(lower)) return { Icon: Globe, colorClass: 'text-orange-400' };
  if (/\.(png|jpg|jpeg|webp|gif|svg|ico)$/i.test(lower))
    return { Icon: ImageIcon, colorClass: 'text-pink-400' };
  if (/\.(md|mdx|markdown|txt)$/i.test(lower) || /^(readme|license|changelog)$/i.test(lower))
    return { Icon: FileText, colorClass: 'text-emerald-300' };
  return { Icon: FileText, colorClass: 'text-slate-400' };
}

export const FileStructureExplorer: React.FC<FileStructureExplorerProps> = ({
  project,
  page,
  externalOpenFile,
  onOpenFolderImport,
  onDeleteImportedFolder,
  onDeleteAllFiles,
  onRestoreStarterFiles,
  onOpenTerminalAtPath,
  onRunFileInTerminal,
  onViewFileOnCanvas,
  onAnalyzeAndGenerateUi,
  onUpdatePageImportedCode,
  onNotify,
}) => {
  const [query, setQuery] = useState('');
  const [selectedPath, setSelectedPath] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [draftContent, setDraftContent] = useState('');
  const [creatingFile, setCreatingFile] = useState(false);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [newFilePath, setNewFilePath] = useState('');
  const [treeContextMenu, setTreeContextMenu] = useState<{
    x: number;
    y: number;
    node: TreeNode;
  } | null>(null);

  const isImported = Boolean(page.importedCode && page.importedCode.files.length > 0);

  const sourceFiles = useMemo(() => {
    if (page.importedCode && page.importedCode.files.length > 0) {
      const existingPaths = new Set(page.importedCode.files.map((f) => f.path));
      const assetNodes = Object.keys(page.importedCode.assets || {})
        .filter((ap) => !existingPaths.has(ap))
        .map((ap) => ({ path: ap, content: `[Binary Image Asset: ${ap}]` }));
      return [...page.importedCode.files, ...assetNodes];
    }
    if (page.filesCleared) {
      return [];
    }
    return generateStructuredDeveloperProject(project, page, {
      bundleMediaAssets: true,
    }).map((f) => ({
      path: f.path,
      content: f.content,
    }));
  }, [page, project]);

  const filteredFiles = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sourceFiles;
    return sourceFiles.filter((f) => f.path.toLowerCase().includes(q));
  }, [sourceFiles, query]);

  const tree = useMemo(() => buildFileTree(filteredFiles), [filteredFiles]);

  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const allFolders = collectFolderPaths(tree);
    const next: Record<string, boolean> = {};
    allFolders.forEach((fp) => {
      const depth = fp.split('/').length;
      next[fp] = depth <= 3 || Boolean(query.trim());
    });
    setExpandedFolders(next);
  }, [page.id, page.importedCode?.projectName, page.filesCleared, query, tree.length]);

  useEffect(() => {
    setConfirmClearAll(false);
  }, [page.id, sourceFiles.length === 0]);

  useEffect(() => {
    if (!treeContextMenu) return;
    const close = () => setTreeContextMenu(null);
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, [treeContextMenu]);

  const activeFile = useMemo(
    () => sourceFiles.find((f) => f.path === selectedPath) || null,
    [sourceFiles, selectedPath]
  );

  useEffect(() => {
    if (activeFile) {
      setDraftContent(activeFile.content);
    }
  }, [activeFile?.path, activeFile?.content]);

  // Open specific file immediately when requested from PowerShell terminal or canvas HUD
  useEffect(() => {
    if (!externalOpenFile?.path) return;
    const match = sourceFiles.find((f) => f.path === externalOpenFile.path);
    if (match) {
      setSelectedPath(match.path);
      setDraftContent(match.content);
      setEditorOpen(true);
    }
  }, [externalOpenFile?.nonce, externalOpenFile?.path, sourceFiles]);

  const toggleFolder = (folderPath: string) => {
    setExpandedFolders((prev) => ({ ...prev, [folderPath]: !prev[folderPath] }));
  };

  const handleSelectFile = (filePath: string) => {
    setSelectedPath(filePath);
    const found = sourceFiles.find((f) => f.path === filePath);
    setDraftContent(found?.content || '');
    setEditorOpen(true);
  };

  const handleApplyCodeChanges = () => {
    if (!activeFile) return;
    if (!onUpdatePageImportedCode) {
      onNotify('Live code sync is ready for imported React/HTML projects.');
      return;
    }

    if (page.importedCode) {
      const nextFiles = page.importedCode.files.map((f) =>
        f.path === activeFile.path ? { ...f, content: draftContent } : f
      );
      onUpdatePageImportedCode({
        ...page.importedCode,
        files: nextFiles,
        liveRevision: Date.now(),
      });
      onNotify(`Saved & hot-reloaded ${activeFile.path}`);
    } else {
      const nextFiles = sourceFiles.map((f) =>
        f.path === activeFile.path ? { ...f, content: draftContent } : f
      );
      onUpdatePageImportedCode({
        kind: 'react',
        projectName: project.name || 'Studio React App',
        entryFile:
          nextFiles.find((f) => /src\/App\.tsx$/i.test(f.path))?.path ||
          nextFiles[0]?.path ||
          'src/App.tsx',
        files: nextFiles,
        liveRevision: Date.now(),
      });
      onNotify(`Saved ${activeFile.path} to project codebase`);
    }
  };

  const handleSetEntryFile = (filePath: string) => {
    if (!page.importedCode || !onUpdatePageImportedCode) return;
    onUpdatePageImportedCode({
      ...page.importedCode,
      entryFile: filePath,
      liveRevision: Date.now(),
    });
    onNotify(`Entry file switched to ${filePath} — live output reloaded!`);
  };

  const handleCreateNewFile = () => {
    const clean = newFilePath.trim().replace(/^\/+/, '');
    if (!clean || !onUpdatePageImportedCode) return;
    const baseFiles = page.importedCode ? page.importedCode.files : sourceFiles;
    if (baseFiles.some((f) => f.path === clean)) {
      onNotify(`File "${clean}" already exists.`);
      return;
    }
    const starterContent = /\.(tsx|jsx)$/i.test(clean)
      ? `import React from 'react';\n\nexport default function Component() {\n  return (\n    <div className="p-4 text-slate-900">\n      <h2>${clean.split('/').pop()}</h2>\n    </div>\n  );\n}\n`
      : '';

    const nextFiles = [...baseFiles, { path: clean, content: starterContent }];
    onUpdatePageImportedCode({
      kind: page.importedCode?.kind || 'react',
      projectName: page.importedCode?.projectName || project.name,
      entryFile: page.importedCode?.entryFile || 'src/App.tsx',
      files: nextFiles,
      assets: page.importedCode?.assets,
      liveRevision: Date.now(),
    });
    setNewFilePath('');
    setCreatingFile(false);
    setSelectedPath(clean);
    setDraftContent(starterContent);
    setEditorOpen(true);
    onNotify(`Created ${clean}`);
  };

  const defaultTerminalFolder = selectedPath
    ? getParentFolder(selectedPath)
    : page.importedCode?.entryFile
      ? getParentFolder(page.importedCode.entryFile)
      : '';

  const renderNodes = (nodes: TreeNode[], depth = 0): React.ReactNode =>
    nodes.map((node) => {
      if (node.kind === 'folder') {
        const isExpanded = Boolean(expandedFolders[node.path]);
        return (
          <div key={`dir_${node.path}`}>
            <button
              type="button"
              onClick={() => toggleFolder(node.path)}
              onContextMenu={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setTreeContextMenu({ x: e.clientX, y: e.clientY, node });
              }}
              style={{ paddingLeft: `${8 + depth * 12}px` }}
              className="w-full pr-2 py-1 flex items-center gap-1.5 text-[11px] text-slate-300 hover:text-white hover:bg-white/6 rounded-md transition-colors text-left"
            >
              {isExpanded ? (
                <ChevronDown className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              )}
              {isExpanded ? (
                <FolderOpen className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              ) : (
                <Folder className="w-3.5 h-3.5 text-amber-400/80 shrink-0" />
              )}
              <span className="truncate font-medium">{node.name}</span>
            </button>
            {isExpanded && node.children && <div>{renderNodes(node.children, depth + 1)}</div>}
          </div>
        );
      }

      const { Icon, colorClass } = getFileIconMeta(node.name);
      const isSelected = selectedPath === node.path;
      const isEntry = page.importedCode?.entryFile === node.path;
      const isViewing = page.importedCode?.viewingFile === node.path;

      return (
        <button
          key={`file_${node.path}`}
          type="button"
          onClick={() => handleSelectFile(node.path)}
          onContextMenu={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setTreeContextMenu({ x: e.clientX, y: e.clientY, node });
          }}
          style={{ paddingLeft: `${22 + depth * 12}px` }}
          title={`${node.path} (Right-click to View on Editing Page / Run / Terminal)`}
          className={`w-full pr-2 py-1 flex items-center justify-between gap-1.5 text-[11px] rounded-md transition-colors text-left ${
            isSelected
              ? 'bg-violet-600/30 text-white border border-violet-500/40'
              : 'text-slate-300 hover:text-white hover:bg-white/6'
          }`}
        >
          <span className="flex items-center gap-1.5 min-w-0">
            <Icon className={`w-3.5 h-3.5 shrink-0 ${colorClass}`} />
            <span className="truncate font-mono text-[11px]">{node.name}</span>
          </span>
          <span className="flex items-center gap-1 shrink-0">
            {isViewing && (
              <span className="px-1 py-0.5 rounded bg-cyan-500/25 text-cyan-200 text-[8px] font-bold uppercase">
                View
              </span>
            )}
            {isEntry && (
              <span className="px-1 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[8px] font-bold uppercase">
                Entry
              </span>
            )}
          </span>
        </button>
      );
    });

  const lineCount = useMemo(() => Math.max(1, draftContent.split('\n').length), [draftContent]);
  const hasUnsaved = activeFile ? draftContent !== activeFile.content : false;

  return (
    <div className="flex-1 flex flex-col min-h-0 relative">
      {/* VS Code Explorer Header with Terminal Button right next to Plus (+) Icon */}
      <div className="px-3 py-2.5 border-b border-[#182037] bg-[#090D18] space-y-2">
        <div className="flex items-center justify-between gap-1">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Explorer
            </span>
            <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 text-[9px] font-bold tabular-nums">
              {sourceFiles.length}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setCreatingFile((v) => !v)}
              title="New File"
              className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onOpenFolderImport}
              title="Add Sections / Import React Project"
              className="px-2 py-1 rounded bg-gradient-to-r from-violet-600/30 to-cyan-500/30 hover:from-violet-600/45 hover:to-cyan-500/45 border border-violet-400/40 text-violet-100 text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
            >
              <Plus className="w-3 h-3 text-cyan-300" />
              <span>Add Sections</span>
            </button>
            {onOpenTerminalAtPath && (
              <button
                type="button"
                onClick={() => onOpenTerminalAtPath(defaultTerminalFolder)}
                title="Open PowerShell Terminal at Project Path"
                className="px-1.5 py-1 rounded bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/40 text-sky-200 hover:text-white flex items-center gap-1 text-[10px] font-semibold transition-colors"
              >
                <Terminal className="w-3 h-3 text-sky-300" />
                <span>Terminal</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenFolderImport}
              title="Import React Project Folder"
              className="p-1 rounded hover:bg-white/10 text-cyan-300 hover:text-white"
            >
              <FolderPlus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Workspace Root Label */}
        <div className="flex items-center justify-between gap-1.5 px-2 py-1 rounded-lg bg-[#11172A] border border-[#1E2744]">
          <div className="flex items-center gap-1.5 min-w-0">
            <FolderOpen className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span className="text-[11px] font-bold text-white uppercase tracking-wide truncate">
              {page.importedCode?.projectName || project.name}
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <span
              className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                isImported
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'bg-violet-500/20 text-violet-300'
              }`}
            >
              {isImported ? page.importedCode?.kind : 'Studio'}
            </span>
            {isImported && onDeleteImportedFolder && (
              <button
                type="button"
                onClick={onDeleteImportedFolder}
                title="Delete imported project folder"
                className="p-1 rounded hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="w-3 h-3 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter files (e.g. App.jsx, Cart)..."
            className="w-full pl-7 pr-2.5 py-1.5 rounded-lg bg-[#11172A] border border-[#1E2744] text-[11px] text-slate-100 placeholder:text-slate-500 outline-none focus:border-cyan-500"
          />
        </div>

        {/* New File Inline Input */}
        {creatingFile && (
          <div className="flex items-center gap-1">
            <input
              autoFocus
              value={newFilePath}
              onChange={(e) => setNewFilePath(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCreateNewFile();
                if (e.key === 'Escape') setCreatingFile(false);
              }}
              placeholder="src/components/NewCard.jsx"
              className="flex-1 min-w-0 px-2 py-1 rounded bg-[#080C18] border border-cyan-500/60 text-[11px] font-mono text-white outline-none"
            />
            <button
              type="button"
              onClick={handleCreateNewFile}
              className="px-2 py-1 rounded bg-cyan-500 text-slate-950 text-[10px] font-bold"
            >
              Add
            </button>
          </div>
        )}
      </div>

      {/* Collapsible VS Code File Tree */}
      <div className="flex-1 overflow-y-auto p-1.5 space-y-0.5">
        {tree.length > 0 ? (
          renderNodes(tree, 0)
        ) : sourceFiles.length === 0 ? (
          <div className="px-4 py-8 text-center space-y-3">
            <div className="w-10 h-10 mx-auto rounded-xl bg-rose-500/10 border border-rose-400/20 flex items-center justify-center">
              <Trash2 className="w-4 h-4 text-rose-300" />
            </div>
            <div className="space-y-1">
              <p className="text-[12px] font-semibold text-slate-200">
                All project files deleted
              </p>
              <p className="text-[10px] text-slate-500 leading-relaxed">
                This project has 0 files. Import a folder or create a new file to start fresh.
              </p>
            </div>
            <div className="flex flex-col gap-1.5 pt-1">
              <button
                type="button"
                onClick={() => setCreatingFile(true)}
                className="w-full py-1.5 px-2.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/35 text-cyan-200 text-[10px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>Create New File</span>
              </button>
              {onRestoreStarterFiles && (
                <button
                  type="button"
                  onClick={onRestoreStarterFiles}
                  className="w-full py-1.5 px-2.5 rounded-lg bg-white/6 hover:bg-white/12 border border-white/10 text-slate-300 text-[10px] font-medium flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Restore Starter Files</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="p-4 text-center text-[11px] text-slate-500">
            No matching files found.
          </div>
        )}
      </div>

      {/* Bottom Import & Deep UI Analyze Actions */}
      <div className="p-2.5 border-t border-[#182037] bg-[#090D18] space-y-1.5">
        {isImported && onAnalyzeAndGenerateUi && (
          <button
            type="button"
            onClick={onAnalyzeAndGenerateUi}
            className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-violet-600/40 via-fuchsia-600/40 to-cyan-500/40 hover:brightness-110 border border-violet-400/50 text-white text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all shadow cursor-pointer"
            title="Convert imported HTML/React login page into fully editable Canva canvas elements to resize buttons, change colors, and edit via right-click"
          >
            <Sparkles className="w-4 h-4 text-cyan-300 shrink-0" />
            <span>Canva Redesign Mode (Resize Buttons)</span>
          </button>
        )}
        <div className={isImported && onDeleteImportedFolder ? 'grid grid-cols-2 gap-1.5' : ''}>
          <button
            type="button"
            onClick={onOpenFolderImport}
            className="w-full py-2 px-2.5 rounded-xl bg-gradient-to-r from-cyan-500/20 to-violet-600/25 hover:from-cyan-500/30 hover:to-violet-600/35 border border-cyan-400/35 text-cyan-100 text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <FolderPlus className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
            <span className="truncate">{isImported ? 'New Folder' : 'Import Project Folder'}</span>
          </button>
          {isImported && onDeleteImportedFolder && (
            <button
              type="button"
              onClick={onDeleteImportedFolder}
              title="Delete current imported project folder"
              className="w-full py-2 px-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/35 text-rose-200 text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-300 shrink-0" />
              <span className="truncate">Delete Folder</span>
            </button>
          )}
        </div>
        {onDeleteAllFiles && (
          <div className="flex items-center gap-1.5">
            {confirmClearAll ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onDeleteAllFiles();
                    setSelectedPath(null);
                    setDraftContent('');
                    setEditorOpen(false);
                    setQuery('');
                    setExpandedFolders({});
                    setConfirmClearAll(false);
                  }}
                  className="flex-1 py-1.5 px-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 border border-rose-300/60 text-white text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Confirm Delete All</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(false)}
                  className="py-1.5 px-2.5 rounded-xl bg-white/8 hover:bg-white/15 border border-white/10 text-slate-300 text-[11px] font-semibold cursor-pointer"
                >
                  Cancel
                </button>
              </>
            ) : (
              <button
                type="button"
                disabled={sourceFiles.length === 0}
                onClick={() => setConfirmClearAll(true)}
                title={
                  sourceFiles.length === 0
                    ? 'All project files are already deleted'
                    : 'Delete all files across the project and clear imported code'
                }
                className={`w-full py-1.5 px-2.5 rounded-xl border text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                  sourceFiles.length === 0
                    ? 'bg-white/5 border-white/10 text-slate-500 cursor-not-allowed'
                    : 'bg-rose-500/10 hover:bg-rose-500/20 border-rose-400/25 text-rose-200 cursor-pointer'
                }`}
              >
                <Trash2 className="w-3.5 h-3.5 shrink-0 text-current opacity-80" />
                <span>{sourceFiles.length === 0 ? 'All Files Deleted' : 'Delete All Files'}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Right-Click Context Menu on Files & Folders */}
      {treeContextMenu && (
        <MovableContextPopup
          initialX={treeContextMenu.x}
          initialY={treeContextMenu.y}
          storageKey="designx_tree_ctx_popup_pos_v1"
          compactHeader
          headerIcon={<Code2 className="w-3 h-3 text-cyan-400 shrink-0" />}
          headerTitle={treeContextMenu.node.name}
          onClose={() => setTreeContextMenu(null)}
          headerClassName="bg-[#121B36]"
          className="w-60 rounded-xl bg-[#0D1428]/98 border border-[#2A3864] shadow-[0_18px_50px_rgba(0,0,0,0.85)] backdrop-blur-xl text-xs overflow-hidden"
        >
          <div className="p-1 space-y-0.5">
          {treeContextMenu.node.kind === 'file' && onViewFileOnCanvas && (
            <button
              type="button"
              onClick={() => {
                onViewFileOnCanvas(treeContextMenu.node.path);
                setTreeContextMenu(null);
              }}
              className="w-full px-2.5 py-1.5 rounded-lg text-left text-cyan-200 hover:bg-cyan-500/25 flex items-center gap-2 font-bold"
            >
              <Eye className="w-3.5 h-3.5 text-cyan-400" />
              <span>View on Editing Page</span>
            </button>
          )}
          {onOpenTerminalAtPath && (
            <button
              type="button"
              onClick={() => {
                const targetDir =
                  treeContextMenu.node.kind === 'folder'
                    ? treeContextMenu.node.path
                    : getParentFolder(treeContextMenu.node.path);
                onOpenTerminalAtPath(targetDir);
                setTreeContextMenu(null);
              }}
              className="w-full px-2.5 py-1.5 rounded-lg text-left text-sky-200 hover:bg-sky-500/20 flex items-center gap-2 font-semibold"
            >
              <Terminal className="w-3.5 h-3.5 text-sky-400" />
              <span>Open Terminal Here</span>
            </button>
          )}
          {treeContextMenu.node.kind === 'file' && onRunFileInTerminal && (
            <button
              type="button"
              onClick={() => {
                onRunFileInTerminal(treeContextMenu.node.path);
                setTreeContextMenu(null);
              }}
              className="w-full px-2.5 py-1.5 rounded-lg text-left text-emerald-200 hover:bg-emerald-500/20 flex items-center gap-2 font-semibold"
            >
              <Play className="w-3.5 h-3.5 text-emerald-400 fill-emerald-400" />
              <span>Run File in Terminal</span>
            </button>
          )}
          {treeContextMenu.node.kind === 'file' && (
            <button
              type="button"
              onClick={() => {
                handleSelectFile(treeContextMenu.node.path);
                setTreeContextMenu(null);
              }}
              className="w-full px-2.5 py-1.5 rounded-lg text-left text-slate-200 hover:bg-white/10 flex items-center gap-2"
            >
              <Code2 className="w-3.5 h-3.5 text-cyan-400" />
              <span>Edit in Live Code Editor</span>
            </button>
          )}
          {isImported && (
            <>
              <div className="my-1 border-t border-white/10" />
              <button
                type="button"
                onClick={() => {
                  setTreeContextMenu(null);
                  onOpenFolderImport();
                }}
                className="w-full px-2.5 py-1.5 rounded-lg text-left text-cyan-200 hover:bg-cyan-500/15 flex items-center gap-2"
              >
                <FolderPlus className="w-3.5 h-3.5 text-cyan-400" />
                <span>Import New Project Folder</span>
              </button>
              {onDeleteImportedFolder && (
                <button
                  type="button"
                  onClick={() => {
                    setTreeContextMenu(null);
                    onDeleteImportedFolder();
                  }}
                  className="w-full px-2.5 py-1.5 rounded-lg text-left text-rose-300 hover:bg-rose-500/20 flex items-center gap-2 font-semibold"
                >
                  <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                  <span>Delete Imported Folder</span>
                </button>
              )}
            </>
          )}
          </div>
        </MovableContextPopup>
      )}

      {/* Slide-out VS Code Live Code Editor Drawer */}
      {editorOpen && activeFile && (
        <div className="fixed lg:absolute top-14 lg:top-0 bottom-0 left-[332px] w-[min(560px,calc(100vw-350px))] bg-[#080C18] border-r border-[#232D52] shadow-[16px_0_50px_rgba(0,0,0,0.75)] z-40 flex flex-col">
          {/* Editor Tab Bar */}
          <div className="px-3 py-2 bg-[#0D1326] border-b border-[#1D2542] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Code2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span className="font-mono text-xs text-slate-100 truncate">{activeFile.path}</span>
              {hasUnsaved && (
                <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" title="Unsaved changes" />
              )}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {onViewFileOnCanvas && (
                <button
                  type="button"
                  onClick={() => onViewFileOnCanvas(activeFile.path)}
                  title="Display this file directly on the Editing Page canvas"
                  className="px-2 py-1 rounded bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/40 text-[10px] font-semibold text-cyan-200 flex items-center gap-1"
                >
                  <Eye className="w-2.5 h-2.5 text-cyan-300" />
                  <span>View</span>
                </button>
              )}
              {onRunFileInTerminal && /\.(tsx|jsx|js|ts|html)$/i.test(activeFile.path) && (
                <button
                  type="button"
                  onClick={() => onRunFileInTerminal(activeFile.path)}
                  className="px-2 py-1 rounded bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/40 text-[10px] font-semibold text-sky-200 flex items-center gap-1"
                >
                  <Play className="w-2.5 h-2.5 text-sky-300 fill-sky-300" />
                  <span>Run</span>
                </button>
              )}
              {isImported &&
                page.importedCode?.entryFile !== activeFile.path &&
                /\.(tsx|jsx|js|ts|html)$/i.test(activeFile.path) && (
                  <button
                    type="button"
                    onClick={() => handleSetEntryFile(activeFile.path)}
                    className="px-2 py-1 rounded bg-white/8 hover:bg-white/15 text-[10px] font-semibold text-slate-200 flex items-center gap-1"
                  >
                    <span>Set Entry</span>
                  </button>
                )}
              <button
                type="button"
                onClick={handleApplyCodeChanges}
                className="px-2.5 py-1 rounded bg-gradient-to-r from-cyan-500 to-violet-600 hover:brightness-110 text-white text-[10px] font-bold flex items-center gap-1"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Save &amp; Hot Reload</span>
              </button>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="p-1 rounded text-slate-400 hover:text-white hover:bg-white/10"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Monospace Editor with Line Numbers */}
          <div className="flex-1 flex min-h-0 overflow-hidden bg-[#070B14]">
            <div className="w-10 py-3 pr-2 text-right font-mono text-[11px] leading-[1.6] text-slate-600 select-none bg-[#090E1B] border-r border-white/5 overflow-hidden shrink-0">
              {Array.from({ length: Math.min(lineCount, 400) }, (_, i) => (
                <div key={i}>{i + 1}</div>
              ))}
            </div>
            <textarea
              value={draftContent}
              onChange={(e) => setDraftContent(e.target.value)}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
                  e.preventDefault();
                  handleApplyCodeChanges();
                }
              }}
              spellCheck={false}
              className="flex-1 w-full p-3 bg-transparent text-[12px] font-mono leading-[1.6] text-slate-100 focus:outline-none resize-none overflow-auto whitespace-pre"
            />
          </div>

          {/* VS Code Status Bar */}
          <div className="px-3 py-1 bg-[#0E152B] border-t border-white/10 flex items-center justify-between text-[10px] text-slate-400 font-mono">
            <span>{lineCount} lines · UTF-8</span>
            <span>Ctrl+S to Hot Reload Canvas</span>
          </div>
        </div>
      )}
    </div>
  );
};
