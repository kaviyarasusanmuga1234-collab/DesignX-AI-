import React, { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  Check,
  Code2,
  Columns2,
  Eye,
  FileCode2,
  FolderOpen,
  FolderPlus,
  Laptop,
  Loader2,
  Monitor,
  MousePointerClick,
  RefreshCw,
  Save,
  Send,
  Smartphone,
  Sparkles,
  Tablet,
  Terminal,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import { DesignPage, DesignProject, ImportedCodebaseMeta } from '../types/design';
import { generateStructuredDeveloperProject } from '../utils/codeGenerator';
import { hardenImportedCodeWithAI } from '../utils/aiClient';
import { IdxWebPreviewFrame } from './IdxWebPreviewFrame';

export interface SelectedPreviewElement {
  tagName: string;
  selector: string;
  text: string;
  className: string;
  isTextEditable: boolean;
  computedStyle: {
    color: string;
    backgroundColor: string;
    fontSize: number;
    fontWeight: string;
    borderRadius: number;
    padding: number;
  };
}

interface BuildStudioPreviewWorkspaceProps {
  project: DesignProject;
  page: DesignPage;
  initialLayout?: 'preview' | 'split' | 'code';
  liveEditActive: boolean;
  onToggleLiveEdit: () => void;
  onUpdatePageImportedCode: (meta: ImportedCodebaseMeta) => void;
  onClearViewingFile: () => void;
  onOpenFolderImport: () => void;
  onDeleteImportedFolder?: () => void;
  onOpenCodeStudio?: () => void;
  onOpenTerminal: () => void;
  onOpenFileInSidebar: (filePath: string) => void;
  onSwitchToCanvas: () => void;
  onNotify: (msg: string) => void;
}

type PreviewViewport = 'desktop' | 'laptop' | 'tablet' | 'mobile';

const VIEWPORT_WIDTHS: Record<PreviewViewport, string> = {
  desktop: '100%',
  laptop: '1180px',
  tablet: '768px',
  mobile: '390px',
};

export const BuildStudioPreviewWorkspace: React.FC<BuildStudioPreviewWorkspaceProps> = ({
  project,
  page,
  initialLayout = 'preview',
  liveEditActive,
  onToggleLiveEdit,
  onUpdatePageImportedCode,
  onClearViewingFile,
  onOpenFolderImport,
  onDeleteImportedFolder,
  onOpenCodeStudio,
  onOpenTerminal,
  onOpenFileInSidebar,
  onSwitchToCanvas,
  onNotify,
}) => {
  const [layout, setLayout] = useState<'preview' | 'split' | 'code'>(initialLayout);
  const [viewport, setViewport] = useState<PreviewViewport>('desktop');
  const [reloadNonce, setReloadNonce] = useState(0);
  const [selectedEl, setSelectedEl] = useState<SelectedPreviewElement | null>(null);
  const [draftText, setDraftText] = useState('');
  const [origText, setOrigText] = useState('');
  const [draftColor, setDraftColor] = useState('#ffffff');
  const [draftBg, setDraftBg] = useState('');
  const [draftFontSize, setDraftFontSize] = useState(16);
  const [draftRadius, setDraftRadius] = useState(8);
  const [draftPadding, setDraftPadding] = useState(8);
  const [draftBold, setDraftBold] = useState(false);
  const [iframeCommand, setIframeCommand] = useState<{
    payload: Record<string, unknown>;
    nonce: number;
  } | null>(null);

  const [aiPrompt, setAiPrompt] = useState('');
  const [aiElementPrompt, setAiElementPrompt] = useState('');
  const [applyingAi, setApplyingAi] = useState(false);

  // Sync layout when parent toggles Preview vs Split
  useEffect(() => {
    setLayout(initialLayout);
  }, [initialLayout]);

  // Always guarantee an executable React codebase (imported folder OR live-generated React TSX from DesignX canvas)
  const effectiveCodebase = useMemo<ImportedCodebaseMeta>(() => {
    if (page.importedCode && page.importedCode.files.length > 0) {
      const seen = new Set<string>();
      const uniqueFiles = page.importedCode.files.filter((f) => {
        if (!f?.path || seen.has(f.path)) return false;
        seen.add(f.path);
        return true;
      });
      return uniqueFiles.length === page.importedCode.files.length
        ? page.importedCode
        : { ...page.importedCode, files: uniqueFiles };
    }
    const generated = generateStructuredDeveloperProject(project, page).map((f) => ({
      path: f.path,
      content: f.content,
    }));
    const entry =
      generated.find((f) => /src\/App\.tsx$/i.test(f.path))?.path ||
      generated.find((f) => /\.(tsx|jsx)$/i.test(f.path))?.path ||
      generated[0]?.path ||
      'src/App.tsx';
    return {
      kind: 'react',
      projectName: page.name || project.name || 'DesignX App',
      entryFile: entry,
      files: generated,
      liveRevision: 1,
    };
  }, [page.id, page.name, page.frames, page.connections, page.importedCode, project.id, project.name]);

  const [activeFilePath, setActiveFilePath] = useState<string>(effectiveCodebase.entryFile);
  const [codeDraft, setCodeDraft] = useState<string>('');

  const activeFile = useMemo(
    () =>
      effectiveCodebase.files.find((f) => f.path === activeFilePath) ||
      effectiveCodebase.files.find((f) => f.path === effectiveCodebase.entryFile) ||
      effectiveCodebase.files[0] ||
      null,
    [effectiveCodebase, activeFilePath]
  );

  useEffect(() => {
    if (activeFile) {
      setCodeDraft(activeFile.content);
    }
  }, [activeFile?.path, activeFile?.content]);

  useEffect(() => {
    if (!effectiveCodebase.files.some((f) => f.path === activeFilePath)) {
      setActiveFilePath(effectiveCodebase.entryFile);
    }
  }, [effectiveCodebase.entryFile, effectiveCodebase.files, activeFilePath]);

  // Listen to element selection from inside the live React preview iframe
  useEffect(() => {
    const onMsg = (ev: MessageEvent) => {
      if (!ev.data || ev.data.type !== '__JARVIS_PREVIEW_ELEMENT_SELECTED__') return;
      const el = ev.data.element as SelectedPreviewElement | null;
      setSelectedEl(el);
      if (el) {
        setDraftText(el.text || '');
        setOrigText(el.text || '');
        setDraftColor(el.computedStyle?.color || '#ffffff');
        setDraftBg(el.computedStyle?.backgroundColor || '');
        setDraftFontSize(el.computedStyle?.fontSize || 16);
        setDraftRadius(el.computedStyle?.borderRadius || 0);
        setDraftPadding(el.computedStyle?.padding || 0);
        setDraftBold(Number(el.computedStyle?.fontWeight || 400) >= 600);
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, []);

  const dispatchStylePatch = (
    stylePatch: Record<string, unknown>,
    textOverride?: string
  ) => {
    setIframeCommand({
      payload: {
        type: '__JARVIS_LIVE_STYLE_PATCH__',
        style: stylePatch,
        ...(textOverride !== undefined ? { text: textOverride } : {}),
      },
      nonce: Date.now() + Math.random(),
    });
  };

  const commitFilesUpdate = (
    nextFiles: Array<{ path: string; content: string }>,
    notice?: string
  ) => {
    onUpdatePageImportedCode({
      ...effectiveCodebase,
      files: nextFiles,
      liveRevision: Date.now(),
    });
    setReloadNonce((n) => n + 1);
    if (notice) onNotify(notice);
  };

  const handleSaveCodeEditor = () => {
    if (!activeFile) return;
    const nextFiles = effectiveCodebase.files.map((f) =>
      f.path === activeFile.path ? { ...f, content: codeDraft } : f
    );
    commitFilesUpdate(nextFiles, `Saved & hot-reloaded ${activeFile.path}`);
  };

  const handleSaveSelectedToReactCode = async () => {
    if (!selectedEl) return;
    const trimmedOld = origText.trim();
    const trimmedNew = draftText.trim();
    let patchedFile = '';

    // 1. Direct fast patch for text change
    if (trimmedOld && trimmedNew && trimmedOld !== trimmedNew) {
      const nextFiles = effectiveCodebase.files.map((f) => {
        if (!patchedFile && f.content.includes(trimmedOld)) {
          patchedFile = f.path;
          return { ...f, content: f.content.replace(trimmedOld, trimmedNew) };
        }
        return f;
      });
      if (patchedFile) {
        setOrigText(trimmedNew);
        commitFilesUpdate(nextFiles, `Synced text edit directly into ${patchedFile}`);
        return;
      }
    }

    // 2. Patch visual style + text changes into the matching React TSX/JSX file via AI code patcher
    setApplyingAi(true);
    try {
      const styleDesc = [
        trimmedNew && trimmedNew !== trimmedOld
          ? `Change text from "${trimmedOld}" to "${trimmedNew}"`
          : '',
        draftColor ? `text color ${draftColor}` : '',
        draftBg ? `background color ${draftBg}` : '',
        `font-size ${draftFontSize}px`,
        `border-radius ${draftRadius}px`,
        `padding ${draftPadding}px`,
        draftBold ? 'font-weight 700 (bold)' : '',
      ]
        .filter(Boolean)
        .join(', ');

      const res = await hardenImportedCodeWithAI({
        projectName: effectiveCodebase.projectName,
        files: effectiveCodebase.files,
        findings: [
          {
            id: `preview_style_${Date.now()}`,
            title: `Update <${selectedEl.tagName}> element in React source`,
            severity: 'warning',
            category: 'glitches',
            location: effectiveCodebase.entryFile,
            description: `Target element: <${selectedEl.tagName}> (selector: ${selectedEl.selector}, classes: "${selectedEl.className}", text: "${trimmedOld}"). Apply: ${styleDesc}.`,
            recommendation:
              'Update ONLY this target JSX element in the matching React file while preserving all other code and layout.',
          },
        ],
      });

      if (Array.isArray(res.files) && res.files.length > 0) {
        const patchedMap = new Map(res.files.map((f) => [f.path, f.content]));
        const merged = effectiveCodebase.files.map((f) =>
          patchedMap.has(f.path) ? { ...f, content: patchedMap.get(f.path)! } : f
        );
        const changedCount = merged.filter(
          (f, idx) => f.content !== effectiveCodebase.files[idx]?.content
        ).length;
        if (changedCount > 0) {
          setOrigText(trimmedNew || trimmedOld);
          commitFilesUpdate(
            merged,
            `Verified: saved edits for <${selectedEl.tagName}> across ${changedCount} file(s)!`
          );
        } else {
          onNotify('No source code differences were detected — file unchanged.');
        }
      } else {
        onNotify('No source code changes were generated.');
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to sync style into React code');
    } finally {
      setApplyingAi(false);
    }
  };

  const handleRunAiCodeEdit = async (instruction: string, targetElement?: SelectedPreviewElement | null) => {
    const clean = instruction.trim();
    if (!clean || applyingAi) return;
    setApplyingAi(true);
    try {
      const scopeHint = targetElement
        ? `STRICTLY edit the selected <${targetElement.tagName}> element (selector: ${targetElement.selector}, text: "${targetElement.text}", className: "${targetElement.className}"): ${clean}`
        : `Edit this React application cleanly as requested by the user: ${clean}`;

      const res = await hardenImportedCodeWithAI({
        projectName: effectiveCodebase.projectName,
        files: effectiveCodebase.files,
        findings: [
          {
            id: `build_ai_${Date.now()}`,
            title: targetElement
              ? `Edit <${targetElement.tagName}>: ${clean.slice(0, 64)}`
              : `Build Studio Edit: ${clean.slice(0, 64)}`,
            severity: 'warning',
            category: 'glitches',
            location: activeFile?.path || effectiveCodebase.entryFile,
            description: scopeHint,
            recommendation:
              'Return updated React TSX/JSX/CSS files that compile cleanly and reflect the exact requested UI change.',
          },
        ],
      });

      if (Array.isArray(res.files) && res.files.length > 0) {
        const patchedMap = new Map(res.files.map((f) => [f.path, f.content]));
        const merged = effectiveCodebase.files.map((f) =>
          patchedMap.has(f.path) ? { ...f, content: patchedMap.get(f.path)! } : f
        );
        const changedCount = merged.filter(
          (f, idx) => f.content !== effectiveCodebase.files[idx]?.content
        ).length;
        if (changedCount > 0) {
          commitFilesUpdate(
            merged,
            `Verified (${changedCount} file changed): ${res.summary || 'Updated React app & refreshed live preview!'}`
          );
          setAiPrompt('');
          setAiElementPrompt('');
        } else {
          onNotify('No code changes were applied — preview source is unchanged.');
        }
      } else {
        onNotify('No source code changes were needed.');
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'AI preview edit failed');
    } finally {
      setApplyingAi(false);
    }
  };

  const hasUnsavedCode = activeFile ? codeDraft !== activeFile.content : false;

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#070B14] overflow-hidden">
      {/* Google AI Studio Build-Style Preview Toolbar */}
      <div className="px-3 py-1.5 bg-[#0B1020] border-b border-[#1D2642] flex flex-wrap items-center justify-between gap-2 shrink-0">
        {/* Left: Preview / Split / Code Toggle (Google AI Studio Style) */}
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex items-center p-0.5 rounded-lg bg-[#070A14] border border-[#1E2944]">
            {(
              [
                { id: 'preview', label: 'Preview', Icon: Eye },
                { id: 'split', label: 'Split', Icon: Columns2 },
                { id: 'code', label: 'Code', Icon: Code2 },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setLayout(id)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                  layout === id
                    ? 'bg-gradient-to-r from-violet-600/90 to-cyan-600/90 text-white shadow-[0_0_12px_rgba(34,211,238,0.25)]'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          {/* Select & Edit Element in Preview Toggle (Google AI Studio Focus Mode) */}
          <button
            type="button"
            onClick={onToggleLiveEdit}
            title="Click any element directly inside the live React preview to edit text, styles, or ask AI"
            className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              liveEditActive
                ? 'bg-cyan-500/20 border-cyan-400/70 text-cyan-200 shadow-[0_0_14px_rgba(34,211,238,0.3)]'
                : 'bg-[#10172B] border-[#243154] text-slate-300 hover:text-white hover:border-cyan-400/50'
            }`}
          >
            <MousePointerClick className="w-3.5 h-3.5 text-cyan-300" />
            <span>{liveEditActive ? 'Editing Preview: ON' : 'Edit in Preview'}</span>
          </button>
        </div>

        {/* Center: Responsive Viewport Switcher */}
        <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[#070A14] border border-[#1E2944]">
          {(
            [
              { id: 'desktop', label: 'Desktop', Icon: Monitor },
              { id: 'laptop', label: 'Laptop', Icon: Laptop },
              { id: 'tablet', label: 'Tablet', Icon: Tablet },
              { id: 'mobile', label: 'Mobile', Icon: Smartphone },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setViewport(id)}
              title={`${label} viewport`}
              className={`px-2 py-1 rounded-md text-[10px] font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
                viewport === id
                  ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                  : 'text-slate-400 hover:text-white border border-transparent'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">{label}</span>
            </button>
          ))}
        </div>

        {/* Right: Refresh, Import/Delete Folder, Export ZIP, Terminal, Canvas */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setReloadNonce((n) => n + 1)}
            title="Reload React preview"
            className="p-1.5 rounded-lg bg-[#10172B] hover:bg-[#182240] border border-[#243154] text-slate-300 hover:text-cyan-300 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onOpenFolderImport}
            title={page.importedCode ? 'Import new project folder' : 'Import React project folder'}
            className="px-2 py-1 rounded-lg bg-[#10172B] hover:bg-[#182240] border border-[#243154] text-[11px] font-semibold text-emerald-300 flex items-center gap-1 cursor-pointer"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            <span className="hidden md:inline">{page.importedCode ? 'New Folder' : 'Import Folder'}</span>
          </button>
          {page.importedCode && onDeleteImportedFolder && (
            <button
              type="button"
              onClick={onDeleteImportedFolder}
              title="Delete imported project folder"
              className="px-2 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/35 text-[11px] font-semibold text-rose-200 flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Delete Folder</span>
            </button>
          )}
          {onOpenCodeStudio && (
            <button
              type="button"
              onClick={onOpenCodeStudio}
              title="Choose language and download structured ZIP"
              className="px-2 py-1 rounded-lg bg-gradient-to-r from-violet-600/80 to-cyan-600/80 hover:brightness-110 text-white text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Archive className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Export ZIP</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenTerminal}
            title="Open PowerShell Terminal"
            className="p-1.5 rounded-lg bg-[#10172B] hover:bg-[#182240] border border-[#243154] text-sky-300 hover:text-white cursor-pointer"
          >
            <Terminal className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onSwitchToCanvas}
            className="px-2 py-1 rounded-lg bg-white/6 hover:bg-white/12 border border-white/10 text-[11px] font-semibold text-slate-300 hover:text-white cursor-pointer"
          >
            Canvas
          </button>
        </div>
      </div>

      {/* Inline In-Preview Visual Element Inspector (Google AI Studio Focus Editor) */}
      {liveEditActive && (
        <div className="px-3 py-2 bg-gradient-to-r from-[#0B152C] via-[#101936] to-[#0B152C] border-b border-cyan-500/35 flex flex-wrap items-center gap-2 text-[11px] shrink-0">
          {!selectedEl ? (
            <div className="flex items-center gap-2 text-cyan-200">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span>
                <strong>In-Preview Edit Mode Active:</strong> Click any heading, button, card, or text directly inside the React preview below to edit it live and sync to your React code.
              </span>
            </div>
          ) : (
            <>
              <span className="px-2 py-0.5 rounded-md bg-cyan-500/20 border border-cyan-400/45 font-mono text-[10px] font-bold text-cyan-200 shrink-0">
                &lt;{selectedEl.tagName}&gt;
              </span>

              {selectedEl.isTextEditable && (
                <input
                  value={draftText}
                  onChange={(e) => {
                    setDraftText(e.target.value);
                    dispatchStylePatch({}, e.target.value);
                  }}
                  placeholder="Edit element text..."
                  className="px-2 py-1 rounded-md bg-[#070B16] border border-[#2A3963] text-xs text-white w-44 outline-none focus:border-cyan-400"
                />
              )}

              <label className="inline-flex items-center gap-1 text-slate-300">
                <span>Text</span>
                <input
                  type="color"
                  value={draftColor || '#ffffff'}
                  onChange={(e) => {
                    setDraftColor(e.target.value);
                    dispatchStylePatch({ color: e.target.value });
                  }}
                  className="w-5 h-5 rounded border-0 bg-transparent cursor-pointer"
                />
              </label>

              <label className="inline-flex items-center gap-1 text-slate-300">
                <span>BG</span>
                <input
                  type="color"
                  value={draftBg || '#111827'}
                  onChange={(e) => {
                    setDraftBg(e.target.value);
                    dispatchStylePatch({ backgroundColor: e.target.value });
                  }}
                  className="w-5 h-5 rounded border-0 bg-transparent cursor-pointer"
                />
              </label>

              <label className="inline-flex items-center gap-1 text-slate-300">
                <span>Size</span>
                <input
                  type="number"
                  min={10}
                  max={96}
                  value={draftFontSize}
                  onChange={(e) => {
                    const n = Number(e.target.value) || 14;
                    setDraftFontSize(n);
                    dispatchStylePatch({ fontSize: n });
                  }}
                  className="w-12 px-1.5 py-0.5 rounded bg-[#070B16] border border-[#2A3963] text-white text-[11px] font-mono outline-none"
                />
              </label>

              <label className="inline-flex items-center gap-1 text-slate-300">
                <span>Radius</span>
                <input
                  type="number"
                  min={0}
                  max={64}
                  value={draftRadius}
                  onChange={(e) => {
                    const n = Number(e.target.value) || 0;
                    setDraftRadius(n);
                    dispatchStylePatch({ borderRadius: n });
                  }}
                  className="w-11 px-1.5 py-0.5 rounded bg-[#070B16] border border-[#2A3963] text-white text-[11px] font-mono outline-none"
                />
              </label>

              <label className="inline-flex items-center gap-1 text-slate-300">
                <span>Pad</span>
                <input
                  type="number"
                  min={0}
                  max={64}
                  value={draftPadding}
                  onChange={(e) => {
                    const n = Number(e.target.value) || 0;
                    setDraftPadding(n);
                    dispatchStylePatch({ padding: n });
                  }}
                  className="w-11 px-1.5 py-0.5 rounded bg-[#070B16] border border-[#2A3963] text-white text-[11px] font-mono outline-none"
                />
              </label>

              <button
                type="button"
                onClick={() => {
                  const next = !draftBold;
                  setDraftBold(next);
                  dispatchStylePatch({ fontWeight: next ? '700' : '400' });
                }}
                className={`px-2 py-0.5 rounded font-bold border cursor-pointer ${
                  draftBold
                    ? 'bg-violet-600 text-white border-violet-400'
                    : 'bg-[#070B16] text-slate-300 border-[#2A3963]'
                }`}
              >
                B
              </button>

              {/* AI Scoped Edit on Selected Preview Element */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleRunAiCodeEdit(aiElementPrompt, selectedEl);
                }}
                className="flex items-center gap-1 flex-1 min-w-[180px]"
              >
                <input
                  value={aiElementPrompt}
                  onChange={(e) => setAiElementPrompt(e.target.value)}
                  placeholder={`AI edit <${selectedEl.tagName}> (e.g. neon gradient)...`}
                  className="flex-1 min-w-0 px-2 py-1 rounded-md bg-[#070B16] border border-violet-500/45 text-[11px] text-white placeholder:text-slate-500 outline-none focus:border-cyan-400"
                />
                <button
                  type="submit"
                  disabled={!aiElementPrompt.trim() || applyingAi}
                  className="px-2 py-1 rounded-md bg-violet-600 hover:bg-violet-500 text-white font-semibold flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                >
                  {applyingAi ? <Loader2 className="w-3 h-3 animate-spin" /> : <Wand2 className="w-3 h-3" />}
                  <span>AI</span>
                </button>
              </form>

              <button
                type="button"
                disabled={applyingAi}
                onClick={handleSaveSelectedToReactCode}
                className="px-2.5 py-1 rounded-md bg-gradient-to-r from-emerald-500 to-cyan-500 hover:brightness-110 text-slate-950 font-bold flex items-center gap-1 disabled:opacity-50 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Save to React</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIframeCommand({
                    payload: { type: '__JARVIS_LIVE_DELETE_SELECTED__' },
                    nonce: Date.now(),
                  });
                }}
                title="Remove selected element from preview"
                className="p-1 rounded-md bg-rose-500/20 hover:bg-rose-500/35 text-rose-300 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setSelectedEl(null)}
                title="Deselect element"
                className="p-1 rounded-md hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>
      )}

      {/* Main Google AI Studio Build Split Body (Code Editor + Live React Preview) */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Code Editor Pane (Split or Code-Only) */}
        {(layout === 'split' || layout === 'code') && (
          <div
            className={`${
              layout === 'split' ? 'w-[44%] min-w-[300px] border-r border-[#1E2744]' : 'flex-1'
            } flex flex-col min-h-0 bg-[#080C18]`}
          >
            {/* File Tab Strip */}
            <div className="px-2.5 py-1.5 bg-[#0C1224] border-b border-[#1C2542] flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-1.5 min-w-0 flex-1">
                <FileCode2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <select
                  value={activeFile?.path || ''}
                  onChange={(e) => setActiveFilePath(e.target.value)}
                  className="min-w-0 flex-1 max-w-[320px] bg-[#070B16] border border-[#243054] rounded-md px-2 py-1 text-[11px] font-mono text-slate-100 outline-none focus:border-cyan-400 truncate"
                >
                  {effectiveCodebase.files.map((f, idx) => (
                    <option key={`${f.path}_${idx}`} value={f.path} className="bg-[#080C18]">
                      {f.path}
                    </option>
                  ))}
                </select>
                {hasUnsavedCode && (
                  <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" title="Unsaved edits" />
                )}
              </div>

              <button
                type="button"
                onClick={handleSaveCodeEditor}
                className="px-2.5 py-1 rounded-md bg-gradient-to-r from-cyan-500 to-violet-600 hover:brightness-110 text-white text-[10px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <Save className="w-3 h-3" />
                <span>Save &amp; Reload</span>
              </button>
            </div>

            <textarea
              value={codeDraft}
              onChange={(e) => setCodeDraft(e.target.value)}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
                  e.preventDefault();
                  handleSaveCodeEditor();
                }
              }}
              spellCheck={false}
              className="flex-1 w-full p-3.5 bg-[#070B14] text-xs font-mono leading-relaxed text-slate-100 focus:outline-none resize-none overflow-auto whitespace-pre"
            />
          </div>
        )}

        {/* Live React Preview Viewport Pane */}
        {(layout === 'preview' || layout === 'split') && (
          <div className="flex-1 min-w-0 min-h-0 bg-[#050811] flex flex-col items-center justify-center overflow-hidden p-0 sm:p-2">
            <div
              style={{
                width: VIEWPORT_WIDTHS[viewport],
                maxWidth: '100%',
              }}
              className={`h-full flex flex-col overflow-hidden transition-all duration-200 ${
                viewport === 'desktop'
                  ? 'rounded-lg border border-[#1E2944]'
                  : 'rounded-2xl border-2 border-[#2A3966] shadow-[0_24px_70px_rgba(0,0,0,0.75)]'
              }`}
            >
              <IdxWebPreviewFrame
                importedCode={effectiveCodebase}
                title={`DesignX Preview · ${effectiveCodebase.projectName}`}
                interactive
                liveEditActive={liveEditActive}
                reloadNonce={reloadNonce}
                iframeCommand={iframeCommand}
                onUpdateImportedMeta={(patch) => {
                  const isOnlySessionMeta =
                    Object.keys(patch).every((k) => k === 'idxSessionId' || k === 'idxPreviewUrl');
                  if (!page.importedCode && isOnlySessionMeta) return;
                  onUpdatePageImportedCode({ ...effectiveCodebase, ...patch });
                }}
                onClearViewingFile={onClearViewingFile}
                onToggleLiveEdit={onToggleLiveEdit}
                onOpenCodeFile={(fp) => {
                  setActiveFilePath(fp);
                  setLayout('split');
                  onOpenFileInSidebar(fp);
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Bottom Google AI Studio Build Prompt Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleRunAiCodeEdit(aiPrompt, null);
        }}
        className="px-3 py-2 bg-[#0B1020] border-t border-[#1D2642] flex items-center gap-2 shrink-0"
      >
        <div className="flex items-center gap-1.5 text-cyan-300 shrink-0">
          <Sparkles className="w-4 h-4" />
          <span className="hidden sm:inline text-[11px] font-bold">DesignX AI Build</span>
        </div>
        <input
          value={aiPrompt}
          onChange={(e) => setAiPrompt(e.target.value)}
          placeholder="Ask DesignX to edit this React preview (e.g. 'Add a dark pricing section', 'Change navbar to glassmorphism')..."
          className="flex-1 min-w-0 px-3 py-1.5 rounded-xl bg-[#070B16] border border-[#243154] text-xs text-slate-100 placeholder:text-slate-500 outline-none focus:border-cyan-400"
        />
        <button
          type="submit"
          disabled={!aiPrompt.trim() || applyingAi}
          className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 hover:brightness-110 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-45 cursor-pointer shrink-0"
        >
          {applyingAi ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Send className="w-3.5 h-3.5" />
          )}
          <span>{applyingAi ? 'Updating...' : 'Apply'}</span>
        </button>
      </form>
    </div>
  );
};
