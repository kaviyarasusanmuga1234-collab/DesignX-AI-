import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bug,
  Code2,
  Download,
  FileCode2,
  FolderOpen,
  FolderTree,
  Globe,
  Layers,
  LayoutGrid,
  LayoutTemplate,
  PanelLeft,
  Play,
  Plug,
  Replace,
  ReplaceAll,
  Search,
  Shapes,
  ShieldCheck,
  Terminal,
  Wand2,
  Wrench,
  X,
} from 'lucide-react';
import { COMPONENT_CATALOG } from '../data/presets';
import { SHAPES_FAMILY_CATALOG, TEMPLATE_CATALOG } from '../data/expandedTemplates';
import {
  DesignElement,
  DesignPage,
  DeviceType,
  ElementType,
  LeftSidebarTab,
  TemplateKey,
} from '../types/design';
import { FindReplaceOptions, FindReplaceScope } from './FindReplaceModal';

export interface CompactToolSearchProps {
  open: boolean;
  onOpenChange: (next: boolean) => void;
  page?: DesignPage;
  onAddElement: (type: ElementType, overrides?: Partial<DesignElement>) => void;
  onSelectCanvasElement?: (frameId: string, elementId: string) => void;
  onSelectCanvasFrame?: (frameId: string) => void;
  onSelectSidebarTab?: (tab: LeftSidebarTab) => void;
  onOpenFileInEditor?: (filePath: string) => void;
  onOpenTerminal?: () => void;
  onApplyTemplate: (key: TemplateKey) => void;
  onAddFrame: (device: DeviceType) => void;
  onOpenCodeStudio: () => void;
  onOpenFolderImport: () => void;
  onOpenUrlReverseEngineer?: () => void;
  onOpenRedesignStudio?: () => void;
  onOpenMcpServer?: () => void;
  onOpenSecurityDashboard?: () => void;
  onOpenBugFinder?: () => void;
  onOpenFindReplaceModal?: () => void;
  onQuickFindReplace?: (opts: FindReplaceOptions) => number;
  onExportHighResPng?: () => void;
  onExportVectorSvg?: () => void;
  onOpenPreview: () => void;
  onToggleTimeline: () => void;
  onOpenGuide: () => void;
}

type SearchCategory =
  | 'Component'
  | 'UI Panel'
  | 'Canvas'
  | 'File'
  | 'Shape'
  | 'Template'
  | 'Tool';

interface SearchActionItem {
  id: string;
  label: string;
  subtitle?: string;
  category: SearchCategory;
  keywords: string;
  run: () => void;
}

const FILTER_TABS: Array<'All' | SearchCategory> = [
  'All',
  'Component',
  'UI Panel',
  'Canvas',
  'Shape',
  'Template',
  'File',
  'Tool',
];

export const CompactToolSearch: React.FC<CompactToolSearchProps> = ({
  open,
  onOpenChange,
  page,
  onAddElement,
  onSelectCanvasElement,
  onSelectCanvasFrame,
  onSelectSidebarTab,
  onOpenFileInEditor,
  onOpenTerminal,
  onApplyTemplate,
  onAddFrame,
  onOpenCodeStudio,
  onOpenFolderImport,
  onOpenUrlReverseEngineer,
  onOpenRedesignStudio,
  onOpenMcpServer,
  onOpenSecurityDashboard,
  onOpenBugFinder,
  onOpenFindReplaceModal,
  onQuickFindReplace,
  onExportHighResPng,
  onExportVectorSvg,
  onOpenPreview,
  onToggleTimeline,
  onOpenGuide,
}) => {
  const [activeTab, setActiveTab] = useState<'tools' | 'replace'>('tools');
  const [categoryFilter, setCategoryFilter] = useState<'All' | SearchCategory>('All');
  const [query, setQuery] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [findVal, setFindVal] = useState('');
  const [replaceVal, setReplaceVal] = useState('');
  const [replaceScope, setReplaceScope] = useState<FindReplaceScope>('project');
  const [replaceNotice, setReplaceNotice] = useState<string | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIdx(0);
      setReplaceNotice(null);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDocDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        onOpenChange(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onOpenChange(false);
    };
    document.addEventListener('mousedown', onDocDown);
    window.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onDocDown);
      window.removeEventListener('keydown', onEsc);
    };
  }, [open, onOpenChange]);

  const allItems = useMemo<SearchActionItem[]>(() => {
    // 1. All Studio UI Sidebar Panels & Key Interactive Sections
    const uiPanels: SearchActionItem[] = onSelectSidebarTab
      ? [
          {
            id: 'panel-components',
            label: 'Components Library Panel',
            subtitle: 'Canva UI, Figma UI & OpenBB widgets',
            category: 'UI Panel',
            keywords: 'components sidebar panel widgets ui kit canva figma openbb',
            run: () => onSelectSidebarTab('components'),
          },
          {
            id: 'panel-files',
            label: 'Files / File Structure Explorer',
            subtitle: 'VS Code folder tree & live code editor',
            category: 'UI Panel',
            keywords: 'files file structure explorer vscode folder tree code editor',
            run: () => onSelectSidebarTab('files'),
          },
          {
            id: 'panel-layers',
            label: 'Layers Hierarchy Panel',
            subtitle: 'Inspect & reorder all frames and layers',
            category: 'UI Panel',
            keywords: 'layers hierarchy tree lock hide reorder',
            run: () => onSelectSidebarTab('layers'),
          },
          {
            id: 'panel-templates',
            label: 'Templates Gallery Panel',
            subtitle: 'Ready-made layouts & themes',
            category: 'UI Panel',
            keywords: 'templates gallery themes glassmorphism bento landing ecommerce',
            run: () => onSelectSidebarTab('templates'),
          },
          {
            id: 'panel-elements',
            label: 'Elements & Shapes Panel',
            subtitle: 'Vector shapes, arrows & gradients',
            category: 'UI Panel',
            keywords: 'elements shapes arrows callouts gradients',
            run: () => onSelectSidebarTab('elements'),
          },
          {
            id: 'panel-uploads',
            label: 'Uploads & Screenshot Panel',
            subtitle: 'Upload image, video, audio or screenshot',
            category: 'UI Panel',
            keywords: 'uploads image video audio screenshot import',
            run: () => onSelectSidebarTab('uploads'),
          },
          {
            id: 'panel-media',
            label: 'AI Media Studio Panel',
            subtitle: 'AI vector graphics & auto-fit backgrounds',
            category: 'UI Panel',
            keywords: 'ai media vector background artwork studio',
            run: () => onSelectSidebarTab('media'),
          },
          {
            id: 'panel-projects',
            label: 'Projects Manager Panel',
            subtitle: 'Switch, import, export & manage projects',
            category: 'UI Panel',
            keywords: 'projects saved json duplicate new project',
            run: () => onSelectSidebarTab('projects'),
          },
        ]
      : [];

    // 2. All insertable UI Components from Catalog
    const comps: SearchActionItem[] = COMPONENT_CATALOG.map((c, idx) => ({
      id: `comp-${c.type}-${idx}`,
      label: c.label,
      subtitle: `${c.category} · ${c.uiKit}`,
      category: 'Component',
      keywords: `${c.label} ${c.category} ${c.type} ${c.uiKit} component widget ui`,
      run: () => onAddElement(c.type, c.overrides),
    }));

    // 3. Existing Frames & Elements on the Active Canvas
    const canvasItems: SearchActionItem[] = [];
    if (page) {
      for (const frame of page.frames) {
        if (onSelectCanvasFrame) {
          canvasItems.push({
            id: `canvas-frame-${frame.id}`,
            label: frame.name,
            subtitle: `Frame · ${frame.width}×${frame.height} (${frame.device})`,
            category: 'Canvas',
            keywords: `frame screen ${frame.name} ${frame.device}`,
            run: () => onSelectCanvasFrame(frame.id),
          });
        }
        if (onSelectCanvasElement) {
          for (const el of frame.elements) {
            const textPreview = el.props?.text ? ` · "${el.props.text.slice(0, 28)}"` : '';
            canvasItems.push({
              id: `canvas-el-${frame.id}-${el.id}`,
              label: el.name || el.type,
              subtitle: `${frame.name}${textPreview}`,
              category: 'Canvas',
              keywords: `layer element ${el.name} ${el.type} ${el.props?.text || ''} ${frame.name}`,
              run: () => onSelectCanvasElement(frame.id, el.id),
            });
          }
        }
      }
    }

    // 4. Imported Project Files (open directly in VS Code Live Editor)
    const seenFilePaths = new Set<string>();
    const fileItems: SearchActionItem[] =
      page?.importedCode && onOpenFileInEditor
        ? page.importedCode.files
            .filter((f) => {
              if (!f?.path || seenFilePaths.has(f.path)) return false;
              seenFilePaths.add(f.path);
              return true;
            })
            .map((f, idx) => ({
              id: `file-${f.path}-${idx}`,
              label: f.path.split('/').pop() || f.path,
              subtitle: f.path,
              category: 'File',
              keywords: `file code react ${f.path}`,
              run: () => onOpenFileInEditor(f.path),
            }))
        : [];

    // 5. Studio Tools
    const tools: SearchActionItem[] = [
      ...(onOpenTerminal
        ? [
            {
              id: 'tool-terminal',
              label: 'PowerShell & Bash Terminal',
              subtitle: 'Run specific React/HTML/JS files live',
              category: 'Tool' as const,
              keywords: 'terminal powershell ps bash cli command run file shell',
              run: onOpenTerminal,
            },
          ]
        : []),
      ...(onOpenSecurityDashboard
        ? [
            {
              id: 'tool-security',
              label: 'Security Checkup & Red Team Hacker Sim',
              category: 'Tool' as const,
              keywords: 'security dashboard checkup checkbox red team hacker attack fix shield',
              run: onOpenSecurityDashboard,
            },
          ]
        : []),
      ...(onOpenBugFinder
        ? [
            {
              id: 'tool-bug-finder',
              label: 'Step-by-Step Bug Finder & Auto-Fixer',
              category: 'Tool' as const,
              keywords: 'bug finder error check debug auto fix clean zero errors',
              run: onOpenBugFinder,
            },
          ]
        : []),
      ...(onOpenFindReplaceModal
        ? [
            {
              id: 'tool-find-replace',
              label: 'Find & Replace Text Across Design (Ctrl+H)',
              category: 'Tool' as const,
              keywords: 'find replace text search word rename ctrl h',
              run: onOpenFindReplaceModal,
            },
          ]
        : []),
      ...(onOpenUrlReverseEngineer
        ? [
            {
              id: 'tool-url-reverse',
              label: 'GitHub Repo & Website URL Reverse-Engineer',
              category: 'Tool' as const,
              keywords: 'github git repo url website clone reverse engineer ria extra link',
              run: onOpenUrlReverseEngineer,
            },
          ]
        : []),
      ...(onOpenRedesignStudio
        ? [
            {
              id: 'tool-redesign',
              label: 'Total Template Redesign & Bulk Style',
              category: 'Tool' as const,
              keywords: 'redesign rebuild template bulk font size login match style',
              run: onOpenRedesignStudio,
            },
          ]
        : []),
      ...(onOpenMcpServer
        ? [
            {
              id: 'tool-mcp',
              label: 'MCP Server (Claude / ChatGPT / Gemini)',
              category: 'Tool' as const,
              keywords: 'mcp server claude code chatgpt gemini antigravity connect',
              run: onOpenMcpServer,
            },
          ]
        : []),
      ...(onExportHighResPng
        ? [
            {
              id: 'tool-export-png',
              label: 'Export Selected Frame as High-Res PNG (3x)',
              category: 'Tool' as const,
              keywords: 'export png image high resolution download frame',
              run: onExportHighResPng,
            },
          ]
        : []),
      ...(onExportVectorSvg
        ? [
            {
              id: 'tool-export-svg',
              label: 'Export Selected Frame as Vector SVG',
              category: 'Tool' as const,
              keywords: 'export svg vector download frame',
              run: onExportVectorSvg,
            },
          ]
        : []),
      {
        id: 'tool-import-folder',
        label: 'Import React / HTML Project Folder',
        category: 'Tool',
        keywords: 'import folder react html code simulation upload project scan',
        run: onOpenFolderImport,
      },
      {
        id: 'tool-code',
        label: 'Export React & HTML Code Studio',
        category: 'Tool',
        keywords: 'code export download react tsx html css zip',
        run: onOpenCodeStudio,
      },
      {
        id: 'tool-preview',
        label: 'Live Run & Device Simulation Preview',
        category: 'Tool',
        keywords: 'preview play live run mobile tablet laptop desktop test prototype',
        run: onOpenPreview,
      },
      {
        id: 'tool-timeline',
        label: 'Animation & Transition Timeline',
        category: 'Tool',
        keywords: 'animation entrance transition timeline',
        run: onToggleTimeline,
      },
      {
        id: 'tool-mobile-frame',
        label: 'Add Mobile Frame',
        category: 'Tool',
        keywords: 'frame mobile phone screen',
        run: () => onAddFrame('mobile'),
      },
      {
        id: 'tool-desktop-frame',
        label: 'Add Desktop Frame',
        category: 'Tool',
        keywords: 'frame desktop web screen laptop',
        run: () => onAddFrame('desktop'),
      },
      {
        id: 'tool-guide',
        label: 'User Guide & Shortcuts',
        category: 'Tool',
        keywords: 'help guide shortcuts keyboard docs',
        run: onOpenGuide,
      },
    ];

    const shapes: SearchActionItem[] = SHAPES_FAMILY_CATALOG.map((s) => ({
      id: `shape-${s.type}`,
      label: s.label,
      subtitle: s.family,
      category: 'Shape',
      keywords: `${s.label} ${s.family} ${s.type} shape vector`,
      run: () => onAddElement(s.type),
    }));

    const templates: SearchActionItem[] = TEMPLATE_CATALOG.map((t) => ({
      id: `tpl-${t.key}`,
      label: t.title,
      subtitle: t.styleTag,
      category: 'Template',
      keywords: `${t.title} ${t.styleTag} ${t.desc}`,
      run: () => onApplyTemplate(t.key),
    }));

    return [...comps, ...uiPanels, ...canvasItems, ...fileItems, ...tools, ...shapes, ...templates];
  }, [
    page,
    onAddElement,
    onSelectCanvasElement,
    onSelectCanvasFrame,
    onSelectSidebarTab,
    onOpenFileInEditor,
    onOpenTerminal,
    onApplyTemplate,
    onAddFrame,
    onOpenCodeStudio,
    onOpenFolderImport,
    onOpenUrlReverseEngineer,
    onOpenRedesignStudio,
    onOpenMcpServer,
    onOpenSecurityDashboard,
    onOpenBugFinder,
    onOpenFindReplaceModal,
    onExportHighResPng,
    onExportVectorSvg,
    onOpenPreview,
    onToggleTimeline,
    onOpenGuide,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const byCat =
      categoryFilter === 'All'
        ? allItems
        : allItems.filter((item) => item.category === categoryFilter);
    if (!q) return byCat.slice(0, 24);
    return byCat
      .filter(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          (item.subtitle && item.subtitle.toLowerCase().includes(q)) ||
          item.category.toLowerCase().includes(q) ||
          item.keywords.toLowerCase().includes(q)
      )
      .slice(0, 30);
  }, [allItems, query, categoryFilter]);

  const executeItem = (item: SearchActionItem) => {
    item.run();
    onOpenChange(false);
  };

  const categoryIcon = (item: SearchActionItem) => {
    if (item.id === 'tool-terminal') return <Terminal className="w-3.5 h-3.5 text-sky-400 shrink-0" />;
    if (item.id === 'tool-security') return <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />;
    if (item.id === 'tool-bug-finder') return <Bug className="w-3.5 h-3.5 text-rose-400 shrink-0" />;
    if (item.id === 'tool-find-replace') return <Replace className="w-3.5 h-3.5 text-cyan-400 shrink-0" />;
    if (item.id === 'tool-url-reverse') return <Globe className="w-3.5 h-3.5 text-cyan-400 shrink-0" />;
    if (item.id === 'tool-redesign') return <Wand2 className="w-3.5 h-3.5 text-fuchsia-400 shrink-0" />;
    if (item.id === 'tool-mcp') return <Plug className="w-3.5 h-3.5 text-emerald-400 shrink-0" />;
    if (item.id === 'tool-export-png' || item.id === 'tool-export-svg')
      return <Download className="w-3.5 h-3.5 text-cyan-300 shrink-0" />;
    if (item.id === 'tool-import-folder') return <FolderOpen className="w-3.5 h-3.5 text-cyan-400 shrink-0" />;
    if (item.id === 'tool-code') return <Code2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />;
    if (item.id === 'tool-preview') return <Play className="w-3.5 h-3.5 text-cyan-400 shrink-0" />;
    if (item.id === 'panel-files') return <FolderTree className="w-3.5 h-3.5 text-amber-300 shrink-0" />;

    if (item.category === 'UI Panel') return <PanelLeft className="w-3.5 h-3.5 text-cyan-300 shrink-0" />;
    if (item.category === 'Canvas') return <Layers className="w-3.5 h-3.5 text-emerald-400 shrink-0" />;
    if (item.category === 'File') return <FileCode2 className="w-3.5 h-3.5 text-sky-400 shrink-0" />;
    if (item.category === 'Tool') return <Wrench className="w-3.5 h-3.5 text-cyan-400 shrink-0" />;
    if (item.category === 'Shape') return <Shapes className="w-3.5 h-3.5 text-fuchsia-400 shrink-0" />;
    if (item.category === 'Template') return <LayoutTemplate className="w-3.5 h-3.5 text-amber-400 shrink-0" />;
    return <LayoutGrid className="w-3.5 h-3.5 text-violet-400 shrink-0" />;
  };

  const runInlineReplace = () => {
    if (!onQuickFindReplace || !findVal.trim()) return;
    const count = onQuickFindReplace({
      findText: findVal,
      replaceText: replaceVal,
      scope: replaceScope,
      matchCase: false,
      wholeWord: false,
    });
    setReplaceNotice(
      count > 0 ? `Replaced ${count} match${count === 1 ? '' : 'es'}!` : 'No matching text found.'
    );
  };

  return (
    <div ref={wrapRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => onOpenChange(!open)}
        title="Search all UI Components, Layers, Files & Tools (Ctrl+K)"
        className={`h-7 xl:h-8 px-1.5 xl:px-2 rounded-lg flex items-center gap-1 text-xs transition-all border whitespace-nowrap shrink-0 cursor-pointer ${
          open
            ? 'bg-violet-600/25 border-violet-400/60 text-white shadow-[0_0_16px_rgba(124,58,237,0.35)]'
            : 'bg-[#10162A]/90 border-[#243054] text-slate-300 hover:text-white hover:border-cyan-400/50'
        }`}
      >
        <Search className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
        <span className="hidden xl:inline text-[11px] text-slate-300">Search</span>
        <span className="hidden 2xl:inline text-[9px] font-mono text-slate-500 px-1 py-0.5 rounded bg-white/5">
          Ctrl+K
        </span>
      </button>

      {open && (
        <div className="absolute right-0 top-10 z-50 w-[min(420px,calc(100vw-1.5rem))] rounded-xl bg-[#0D1326]/98 border border-[#283560] shadow-[0_20px_60px_rgba(0,0,0,0.88)] backdrop-blur-xl overflow-hidden">
          {/* 2-Tab Header: All UI Components & Find/Replace */}
          <div className="grid grid-cols-2 p-1 bg-[#080D1B] border-b border-white/10 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => setActiveTab('tools')}
              className={`py-1.5 rounded-lg flex items-center justify-center gap-1.5 transition-colors ${
                activeTab === 'tools'
                  ? 'bg-violet-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Search className="w-3 h-3" />
              <span>All UI Components ({allItems.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('replace')}
              className={`py-1.5 rounded-lg flex items-center justify-center gap-1.5 transition-colors ${
                activeTab === 'replace'
                  ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/40'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Replace className="w-3 h-3" />
              <span>Find &amp; Replace</span>
            </button>
          </div>

          {activeTab === 'tools' ? (
            <>
              <div className="flex items-center gap-2 px-3 py-2 border-b border-white/10 bg-[#0A0F1F]">
                <Search className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <input
                  ref={inputRef}
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setSelectedIdx(0);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowDown') {
                      e.preventDefault();
                      setSelectedIdx((i) => Math.min(filtered.length - 1, i + 1));
                    } else if (e.key === 'ArrowUp') {
                      e.preventDefault();
                      setSelectedIdx((i) => Math.max(0, i - 1));
                    } else if (e.key === 'Enter' && filtered[selectedIdx]) {
                      e.preventDefault();
                      executeItem(filtered[selectedIdx]);
                    }
                  }}
                  placeholder="Search button, navbar, card, files, layers, terminal..."
                  className="flex-1 bg-transparent text-xs text-white placeholder:text-slate-500 outline-none"
                />
                {query ? (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="text-slate-400 hover:text-white"
                  >
                    <X className="w-3 h-3" />
                  </button>
                ) : (
                  <span className="text-[9px] font-mono text-slate-500 px-1 py-0.5 rounded bg-white/5">
                    ↑↓ Enter
                  </span>
                )}
              </div>

              {/* Category Filter Strip */}
              <div className="px-2 py-1.5 bg-[#090E1C] border-b border-white/5 flex items-center gap-1 overflow-x-auto no-scrollbar">
                {FILTER_TABS.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setCategoryFilter(cat);
                      setSelectedIdx(0);
                    }}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-semibold whitespace-nowrap transition-colors ${
                      categoryFilter === cat
                        ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/40'
                        : 'text-slate-400 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="max-h-72 overflow-y-auto p-1.5 space-y-0.5">
                {filtered.length === 0 ? (
                  <div className="px-3 py-6 text-center text-[11px] text-slate-500">
                    No matching UI components found for &ldquo;{query}&rdquo;
                  </div>
                ) : (
                  filtered.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => executeItem(item)}
                      onMouseEnter={() => setSelectedIdx(idx)}
                      className={`w-full px-2.5 py-1.5 rounded-lg text-left flex items-center justify-between gap-2 transition-colors ${
                        idx === selectedIdx
                          ? 'bg-violet-600/30 text-white'
                          : 'text-slate-300 hover:bg-white/5'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        {categoryIcon(item)}
                        <span className="min-w-0">
                          <span className="block text-[11px] font-medium truncate">{item.label}</span>
                          {item.subtitle && (
                            <span className="block text-[9px] text-slate-400 truncate">
                              {item.subtitle}
                            </span>
                          )}
                        </span>
                      </span>
                      <span className="text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-white/5 text-slate-400 shrink-0">
                        {item.category}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </>
          ) : (
            <div className="p-3 space-y-2.5">
              <div className="space-y-1.5">
                <input
                  value={findVal}
                  onChange={(e) => {
                    setFindVal(e.target.value);
                    setReplaceNotice(null);
                  }}
                  placeholder="Find word or phrase..."
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#070B16] border border-white/12 text-xs text-white placeholder:text-slate-500 outline-none focus:border-cyan-400/60"
                />
                <input
                  value={replaceVal}
                  onChange={(e) => setReplaceVal(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') runInlineReplace();
                  }}
                  placeholder="Replace with..."
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#070B16] border border-white/12 text-xs text-white placeholder:text-slate-500 outline-none focus:border-violet-400/60"
                />
              </div>

              <div className="flex items-center justify-between gap-1.5">
                <select
                  value={replaceScope}
                  onChange={(e) => setReplaceScope(e.target.value as FindReplaceScope)}
                  className="px-2 py-1 rounded-lg bg-[#070B16] border border-white/12 text-[11px] text-slate-200 outline-none"
                >
                  <option value="frame">Active Frame</option>
                  <option value="page">Current Page</option>
                  <option value="project">All Pages</option>
                </select>
                <button
                  type="button"
                  disabled={!findVal.trim()}
                  onClick={runInlineReplace}
                  className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-violet-600 to-cyan-500 hover:brightness-110 text-white text-[11px] font-bold flex items-center gap-1 disabled:opacity-40"
                >
                  <ReplaceAll className="w-3.5 h-3.5" />
                  <span>Replace All</span>
                </button>
              </div>

              {replaceNotice && (
                <div className="px-2 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-[11px] text-emerald-300">
                  {replaceNotice}
                </div>
              )}

              {onOpenFindReplaceModal && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenChange(false);
                    onOpenFindReplaceModal();
                  }}
                  className="w-full py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] text-cyan-300 font-medium"
                >
                  Open Full Find &amp; Replace Panel (Ctrl+H)
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
