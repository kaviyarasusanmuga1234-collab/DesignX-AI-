import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowUpDown,
  BarChart3,
  Box,
  CheckSquare,
  Circle,
  Copy,
  CreditCard,
  Eye,
  EyeOff,
  FileJson,
  Film,
  FolderKanban,
  FolderOpen,
  FolderPlus,
  FolderTree,
  Image as ImageIcon,
  LayoutGrid,
  LayoutTemplate,
  Layers,
  Lock,
  MousePointerClick,
  Music,
  Navigation,
  PanelLeftClose,
  Plus,
  Search,
  Shapes,
  Sparkles,
  Star,
  Table2,
  Trash2,
  Triangle,
  Type,
  Unlock,
  Upload,
  Wand2,
} from 'lucide-react';
import {
  COMPONENT_CATALOG,
  GRADIENT_PRESETS,
  STUDIO_ASSETS,
  uid,
} from '../data/presets';
import {
  SHAPES_FAMILY_CATALOG,
  TEMPLATE_CATALOG,
  type TemplateMetadata,
} from '../data/expandedTemplates';
import {
  buildDeterministicThemeFromPrompt,
  buildSocialIconSvgMarkup,
  COLOR_FAMILIES,
  deleteCustomColor,
  deleteCustomTheme,
  EXTENDED_FONT_CATALOG,
  loadSavedCustomColors,
  loadSavedCustomThemes,
  saveCustomColor,
  saveCustomTheme,
  SOCIAL_MEDIA_ICONS,
  THEME_CATALOG,
} from '../data/themesAndCatalogs';
import {
  DesignElement,
  DesignPage,
  DesignProject,
  ElementCategory,
  ElementType,
  ImportedCodebaseMeta,
  LeftSidebarTab,
  SavedCustomColor,
  SocialMediaIconEntry,
  TemplateKey,
  ThemePreset,
  UploadedAsset,
} from '../types/design';
import { convertImageToDesign, generateAIAsset, generateBgImage } from '../utils/aiClient';
import { FileStructureExplorer } from './FileStructureExplorer';

interface LeftStudioSidebarProps {
  activeTab: LeftSidebarTab;
  onTabChange: (tab: LeftSidebarTab) => void;
  page: DesignPage;
  project: DesignProject;
  savedProjects: DesignProject[];
  selectedFrameId: string | null;
  selectedElementId: string | null;
  onAddElement: (type: ElementType, extraOverrides?: Partial<DesignElement>) => void;
  onSelectFrame: (frameId: string) => void;
  onSelectElement: (frameId: string, elementId: string) => void;
  onUpdateElement: (frameId: string, elementId: string, patch: Partial<DesignElement>) => void;
  onDeleteElement: (frameId: string, elementId: string) => void;
  onDuplicateElement: (frameId: string, elementId: string) => void;
  onMoveLayer: (frameId: string, elementId: string, direction: 'up' | 'down') => void;
  onApplyTemplate: (templateKey: TemplateKey) => void;
  onApplyThemePreset?: (theme: ThemePreset) => void;
  onGenerateAITheme?: (prompt: string) => Promise<void>;
  onInsertSocialIcon?: (icon: SocialMediaIconEntry) => void;
  onApplyCustomColor?: (color: string) => void;
  onAddUploadedAsset: (asset: UploadedAsset) => void;
  onApplyFrameBackground: (patch: {
    backgroundType: 'gradient' | 'image' | 'video';
    gradient?: string;
    backgroundImage?: string;
    backgroundVideo?: string;
  }) => void;
  onImportScreenshotFrame: (rawFrame: unknown) => void;
  onCreateProject: () => void;
  onLoadProject: (proj: DesignProject) => void;
  onDeleteProject: (id: string) => void;
  onDeleteSavedProjectPage: (projectId: string, pageId: string) => void;
  onOpenFolderImport: () => void;
  onDeleteImportedFolder?: () => void;
  onUpdatePageImportedCode?: (meta: ImportedCodebaseMeta) => void;
  externalOpenFile?: { path: string; nonce: number } | null;
  onOpenTerminalAtPath?: (folderPath: string) => void;
  onRunFileInTerminal?: (filePath: string) => void;
  onViewFileOnCanvas?: (filePath: string) => void;
  onAnalyzeAndGenerateUi?: () => void;
  onDuplicateProject: () => void;
  onImportProjectJson: (proj: DesignProject) => void;
  onExportProjectJson: () => void;
  onNotify: (msg: string) => void;
  isOpen: boolean;
  onClose: () => void;
}

const ELEMENT_ICON_MAP: Partial<Record<ElementType, React.ComponentType<{ className?: string }>>> = {
  rectangle: Box,
  text: Type,
  image: ImageIcon,
  icon: Star,
  circle: Circle,
  triangle: Triangle,
  star: Star,
  input: LayoutGrid,
  button: MousePointerClick,
  checkbox: CheckSquare,
  navbar: Navigation,
  card: CreditCard,
  table: Table2,
  video: Film,
  audio: Music,
  chart: BarChart3,
};

export const LeftStudioSidebar: React.FC<LeftStudioSidebarProps> = ({
  activeTab,
  onTabChange,
  page,
  project,
  savedProjects,
  selectedFrameId,
  selectedElementId,
  onAddElement,
  onSelectFrame,
  onSelectElement,
  onUpdateElement,
  onDeleteElement,
  onDuplicateElement,
  onMoveLayer,
  onApplyTemplate,
  onApplyThemePreset,
  onGenerateAITheme,
  onInsertSocialIcon,
  onApplyCustomColor,
  onAddUploadedAsset,
  onApplyFrameBackground,
  onImportScreenshotFrame,
  onCreateProject,
  onLoadProject,
  onDeleteProject,
  onDeleteSavedProjectPage,
  onOpenFolderImport,
  onDeleteImportedFolder,
  onUpdatePageImportedCode,
  externalOpenFile,
  onOpenTerminalAtPath,
  onRunFileInTerminal,
  onViewFileOnCanvas,
  onAnalyzeAndGenerateUi,
  onDuplicateProject,
  onImportProjectJson,
  onExportProjectJson,
  onNotify,
  isOpen,
  onClose,
}) => {
  const [search, setSearch] = useState('');
  const [uiKit, setUiKit] = useState<'canva' | 'figma' | 'openbb'>('canva');
  const [templateFilter, setTemplateFilter] = useState<'All' | TemplateMetadata['styleTag']>('All');
  const [templateMode, setTemplateMode] = useState<'themes' | 'layouts'>('themes');
  const [themeCategory, setThemeCategory] = useState<string>('All');
  const [themeSearch, setThemeSearch] = useState('');
  const [aiThemePrompt, setAiThemePrompt] = useState('');
  const [generatingTheme, setGeneratingTheme] = useState(false);
  const [showCustomThemeCreator, setShowCustomThemeCreator] = useState(false);
  const [savedThemes, setSavedThemes] = useState<ThemePreset[]>(() => loadSavedCustomThemes());
  const [customThemeName, setCustomThemeName] = useState('My Signature Theme');
  const [customThemeBg1, setCustomThemeBg1] = useState('#0D0A1C');
  const [customThemeBg2, setCustomThemeBg2] = useState('#261447');
  const [customThemePrimary, setCustomThemePrimary] = useState('#EC4899');
  const [customThemeAccent, setCustomThemeAccent] = useState('#22D3EE');
  const [customThemeText, setCustomThemeText] = useState('#F8FAFC');
  const [customThemeFont, setCustomThemeFont] = useState('Outfit');
  const [customThemeGlass, setCustomThemeGlass] = useState(true);

  const [elementsSection, setElementsSection] = useState<'shapes' | 'social' | 'colors'>('shapes');
  const [socialSearch, setSocialSearch] = useState('');
  const [socialCat, setSocialCat] = useState<string>('All');
  const [savedColors, setSavedColors] = useState<SavedCustomColor[]>(() => loadSavedCustomColors());
  const [newColorName, setNewColorName] = useState('Brand Electric');
  const [newColorHex, setNewColorHex] = useState('#6D4AFF');

  const [assetPrompt, setAssetPrompt] = useState('');
  const [assetKind, setAssetKind] = useState<'logo' | 'icon' | 'illustration' | 'background'>('background');
  const [applyTarget, setApplyTarget] = useState<'auto' | 'frame' | 'layer'>('auto');
  const [generatingAsset, setGeneratingAsset] = useState(false);
  const [convertingShot, setConvertingShot] = useState(false);
  const [renamingLayerId, setRenamingLayerId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const screenshotInputRef = useRef<HTMLInputElement>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);

  const filteredCatalog = useMemo(() => {
    const q = search.trim().toLowerCase();
    return COMPONENT_CATALOG.filter((item) => {
      // When searching, search across ALL UI kits so every component in the UI can be found & chosen
      const matchesKit = q ? true : item.uiKit === 'both' || item.uiKit === uiKit;
      const matchesQuery =
        !q ||
        item.label.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.type.toLowerCase().includes(q);
      return matchesKit && matchesQuery;
    });
  }, [search, uiKit]);

  const groupedCatalog = useMemo(() => {
    const groups: Record<ElementCategory, typeof COMPONENT_CATALOG> = {
      basic: [],
      form: [],
      navigation: [],
      cards: [],
      media: [],
      charts: [],
      layout: [],
    };
    for (const item of filteredCatalog) {
      groups[item.category].push(item);
    }
    return groups;
  }, [filteredCatalog]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files?.length) return;
    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        const url = String(reader.result || '');
        const type: UploadedAsset['type'] = file.type.startsWith('video')
          ? 'video'
          : file.type.startsWith('audio')
            ? 'audio'
            : file.name.endsWith('.svg')
              ? 'svg'
              : 'image';
        onAddUploadedAsset({
          id: uid('asset'),
          name: file.name,
          type,
          url,
          createdAt: new Date().toISOString(),
        });
        onNotify(`Uploaded ${file.name}`);
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const handleScreenshotToDesign = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        setConvertingShot(true);
        const dataUrl = String(reader.result || '');
        const base64 = dataUrl.split(',')[1] || '';
        const result = await convertImageToDesign(base64, file.type || 'image/png', 'mobile');
        onImportScreenshotFrame(result);
        onNotify('Converted screenshot into editable components');
      } catch (err) {
        onNotify(err instanceof Error ? err.message : 'Screenshot conversion failed');
      } finally {
        setConvertingShot(false);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleGenerateVector = async () => {
    if (!assetPrompt.trim()) return;
    const activeFrame = page.frames.find((f) => f.id === selectedFrameId) || page.frames[0];
    const activeEl = activeFrame?.elements.find((e) => e.id === selectedElementId) || null;
    const fitW =
      applyTarget === 'auto' && activeEl
        ? activeEl.width
        : applyTarget === 'frame' || (applyTarget === 'auto' && activeFrame)
          ? activeFrame?.width || 480
          : 260;
    const fitH =
      applyTarget === 'auto' && activeEl
        ? activeEl.height
        : applyTarget === 'frame' || (applyTarget === 'auto' && activeFrame)
          ? activeFrame?.height || 280
          : 190;

    try {
      setGeneratingAsset(true);
      if (applyTarget === 'auto' && activeFrame && activeEl) {
        const res = await generateBgImage(assetPrompt, fitW, fitH, activeEl.name);
        onUpdateElement(activeFrame.id, activeEl.id, {
          props: {
            ...activeEl.props,
            backgroundImage: res.dataUrl,
            imageSrc: activeEl.type === 'image' ? res.dataUrl : activeEl.props.imageSrc,
            backgroundOverlayOpacity: activeEl.props.backgroundOverlayOpacity ?? 0.25,
          },
        });
        onNotify(`Auto-fitted AI artwork onto "${activeEl.name}"`);
        setAssetPrompt('');
        return;
      }

      if (applyTarget === 'frame' || (applyTarget === 'auto' && activeFrame && !activeEl)) {
        const res = await generateBgImage(assetPrompt, fitW, fitH, activeFrame?.name || 'Frame');
        onApplyFrameBackground({ backgroundType: 'image', backgroundImage: res.dataUrl });
        onNotify(`Auto-fitted AI background onto "${activeFrame?.name || 'Frame'}"`);
        setAssetPrompt('');
        return;
      }

      if (assetKind === 'background') {
        const layerW = activeFrame ? Math.min(activeFrame.width - 40, 320) : 280;
        const layerH = Math.round(layerW * 0.62);
        const res = await generateBgImage(assetPrompt, layerW, layerH, 'Fitted Layer');
        onAddElement('image', {
          name: res.title || 'AI Fitted Artwork',
          width: layerW,
          height: layerH,
          props: { imageSrc: res.dataUrl, text: res.title },
        });
        onNotify(`Inserted fitted AI image: ${res.title}`);
        setAssetPrompt('');
        return;
      }

      const res = await generateAIAsset(assetPrompt, assetKind, fitW, fitH);
      onAddElement('svg', {
        name: res.name || 'AI Vector Graphic',
        width: res.width || 180,
        height: res.height || 140,
        props: { svgMarkup: res.svg },
      });
      onNotify(`Added AI ${assetKind}: ${res.name}`);
      setAssetPrompt('');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Asset generation failed');
    } finally {
      setGeneratingAsset(false);
    }
  };

  const railItems: { id: LeftSidebarTab; label: string; Icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'components', label: 'Components', Icon: LayoutGrid },
    { id: 'templates', label: 'Templates', Icon: LayoutTemplate },
    { id: 'elements', label: 'Elements', Icon: Shapes },
    { id: 'uploads', label: 'Uploads', Icon: Upload },
    { id: 'media', label: 'AI Media', Icon: Sparkles },
    { id: 'layers', label: 'Layers', Icon: Layers },
    { id: 'files', label: 'Files', Icon: FolderTree },
    { id: 'projects', label: 'Projects', Icon: FolderKanban },
  ];

  const categoryTitles: Record<ElementCategory, string> = {
    basic: 'Basic',
    form: 'Form',
    navigation: 'Navigation',
    cards: 'Cards & UI',
    media: 'Media',
    charts: 'Charts',
    layout: 'Layout',
  };

  if (!isOpen) return null;

  return (
    <aside className="fixed lg:relative inset-y-14 lg:inset-y-0 left-0 flex h-[calc(100vh-3.5rem)] lg:h-full bg-[#0B0F1C] border-r border-[#1C243D] shrink-0 z-30 shadow-2xl lg:shadow-none">
      {/* Narrow Icon Rail */}
      <div className="w-[64px] flex flex-col items-center py-3 gap-1.5 border-r border-[#182037] bg-[#080B15]">
        {railItems.map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onTabChange(id)}
              title={label}
              className={`w-13 py-2 rounded-xl flex flex-col items-center justify-center gap-1 transition-all ${
                active
                  ? 'bg-violet-600/90 text-white shadow-[0_0_20px_rgba(109,74,255,0.45)]'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-white/5'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="text-[9px] font-medium leading-none">{label}</span>
            </button>
          );
        })}

        <div className="mt-auto pt-2 border-t border-white/10 w-10 flex justify-center">
          <button
            type="button"
            onClick={onClose}
            title="Hide Left Panel"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Expandable Tool Drawer */}
      <div className="w-[268px] flex flex-col h-full overflow-hidden">
        {activeTab === 'components' && (
          <>
            <div className="p-3 border-b border-[#182037] space-y-2.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search components..."
                  className="w-full pl-8 pr-3 py-2 rounded-lg bg-[#11172A] border border-[#1E2744] text-xs text-slate-100 placeholder:text-slate-500 outline-none focus:border-violet-500"
                />
              </div>
              <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#11172A] border border-[#1B233D]">
                <button
                  type="button"
                  onClick={() => setUiKit('canva')}
                  className={`py-1.5 rounded-md text-[11px] font-semibold transition-colors ${
                    uiKit === 'canva'
                      ? 'bg-violet-600/30 text-violet-200 border border-violet-500/40'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Canva UI
                </button>
                <button
                  type="button"
                  onClick={() => setUiKit('figma')}
                  className={`py-1.5 rounded-md text-[11px] font-semibold transition-colors ${
                    uiKit === 'figma'
                      ? 'bg-violet-600/30 text-violet-200 border border-violet-500/40'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Figma UI
                </button>
                <button
                  type="button"
                  onClick={() => setUiKit('openbb')}
                  className={`py-1.5 rounded-md text-[11px] font-semibold transition-colors ${
                    uiKit === 'openbb'
                      ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/45'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  OpenBB
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-4">
              {(Object.keys(groupedCatalog) as ElementCategory[]).map((cat) => {
                const items = groupedCatalog[cat];
                if (!items.length) return null;
                return (
                  <div key={cat}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold text-slate-200">{categoryTitles[cat]}</span>
                      <span className="text-[11px] text-slate-500 tabular-nums">{items.length}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {items.map((item) => {
                        const IconComp = ELEMENT_ICON_MAP[item.type] || Box;
                        return (
                          <button
                            key={`${item.type}_${item.label}`}
                            type="button"
                            draggable
                            onDragStart={(e) => {
                              e.dataTransfer.setData('application/designx-element', item.type);
                              e.dataTransfer.effectAllowed = 'copy';
                            }}
                            onClick={() => onAddElement(item.type, item.overrides)}
                            title={`Click or drag ${item.label} onto canvas`}
                            className="group p-2 rounded-xl bg-[#11172A] hover:bg-[#17203B] border border-[#1E2744] hover:border-violet-500/50 flex flex-col items-center justify-center gap-1.5 transition-all cursor-grab active:cursor-grabbing"
                          >
                            <div className="w-8 h-8 rounded-lg bg-[#0B1020] border border-white/5 flex items-center justify-center text-cyan-300 group-hover:text-violet-300 transition-colors">
                              <IconComp className="w-4 h-4" />
                            </div>
                            <span className="text-[11px] text-slate-300 group-hover:text-white truncate max-w-full">
                              {item.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {activeTab === 'templates' && (() => {
          const allThemes = [...savedThemes, ...THEME_CATALOG];
          const themeCategories = [
            'All',
            'Custom',
            'Superhero & Action',
            'Nature & Organic',
            'Glassmorphism',
            'Cyber & Neon',
            'Luxury & Gold',
            'Tamil & Cultural',
            'Minimal & Editorial',
            'Gaming & Sci-Fi',
            'Pastel & Soft',
          ];
          const q = themeSearch.trim().toLowerCase();
          const filteredThemes = allThemes.filter((t) => {
            const catMatch = themeCategory === 'All' || t.category === themeCategory;
            const queryMatch =
              !q ||
              t.name.toLowerCase().includes(q) ||
              t.category.toLowerCase().includes(q) ||
              (t.keywords || []).some((tag) => tag.toLowerCase().includes(q));
            return catMatch && queryMatch;
          });

          const triggerThemeApply = (theme: ThemePreset) => {
            if (onApplyThemePreset) {
              onApplyThemePreset(theme);
            } else {
              onApplyFrameBackground({
                backgroundType: 'gradient',
                gradient: theme.frameGradient,
              });
              onNotify(`Applied ${theme.name} theme`);
            }
          };

          const handleCreateCustomTheme = () => {
            const name = customThemeName.trim() || 'Custom Studio Theme';
            const nextTheme: ThemePreset = {
              id: `custom_${Date.now()}`,
              name,
              category: 'Custom',
              description: `Custom theme "${name}"`,
              keywords: ['custom', name.toLowerCase()],
              bg1: customThemeBg1,
              bg2: customThemeBg2,
              surface: customThemeGlass ? 'rgba(18, 24, 44, 0.56)' : customThemeBg2,
              primary: customThemePrimary,
              accent: customThemeAccent,
              text: customThemeText,
              muted: '#94A3B8',
              border: customThemeGlass ? 'rgba(255,255,255,0.22)' : `${customThemePrimary}55`,
              frameGradient: `linear-gradient(150deg, ${customThemeBg1} 0%, ${customThemeBg2} 100%)`,
              buttonGradient: `linear-gradient(90deg, ${customThemePrimary} 0%, ${customThemeAccent} 100%)`,
              fontFamily: customThemeFont,
              glassmorphism: customThemeGlass,
              borderRadius: 16,
            };
            const nextSaved = saveCustomTheme(nextTheme);
            setSavedThemes(nextSaved);
            triggerThemeApply(nextTheme);
            setShowCustomThemeCreator(false);
          };

          const handleAiThemeGenerate = async () => {
            const prompt = aiThemePrompt.trim();
            if (!prompt || generatingTheme) return;
            setGeneratingTheme(true);
            try {
              if (onGenerateAITheme) {
                await onGenerateAITheme(prompt);
              } else {
                const generated = buildDeterministicThemeFromPrompt(prompt);
                const nextSaved = saveCustomTheme({ ...generated, category: 'Custom' });
                setSavedThemes(nextSaved);
                triggerThemeApply(generated);
              }
              setAiThemePrompt('');
            } finally {
              setGeneratingTheme(false);
            }
          };

          return (
            <div className="flex-1 overflow-y-auto p-3 space-y-3">
              {/* Mode Switch: Themes (100+) vs Screen Layouts */}
              <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#11172A] border border-[#1B233D]">
                <button
                  type="button"
                  onClick={() => setTemplateMode('themes')}
                  className={`py-1.5 rounded-md text-[11px] font-semibold transition-colors ${
                    templateMode === 'themes'
                      ? 'bg-violet-600/35 text-white border border-violet-500/45'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Themes ({allThemes.length})
                </button>
                <button
                  type="button"
                  onClick={() => setTemplateMode('layouts')}
                  className={`py-1.5 rounded-md text-[11px] font-semibold transition-colors ${
                    templateMode === 'layouts'
                      ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/45'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Layouts ({TEMPLATE_CATALOG.length})
                </button>
              </div>

              {templateMode === 'themes' ? (
                <>
                  {/* AI Theme Generator Box */}
                  <div className="p-2.5 rounded-xl bg-gradient-to-br from-[#131833] to-[#0D1426] border border-violet-500/35 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-white flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
                        AI Theme Generator
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowCustomThemeCreator((v) => !v)}
                        className="text-[10px] font-semibold text-violet-300 hover:text-white underline"
                      >
                        {showCustomThemeCreator ? 'Close Builder' : '+ Create Theme'}
                      </button>
                    </div>
                    <div className="flex gap-1.5">
                      <input
                        value={aiThemePrompt}
                        onChange={(e) => setAiThemePrompt(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleAiThemeGenerate();
                        }}
                        placeholder="Spiderman, Ironman, Tree, Glass..."
                        className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-[#080C17] border border-[#222D4F] text-[11px] text-white placeholder:text-slate-500 outline-none focus:border-cyan-400"
                      />
                      <button
                        type="button"
                        disabled={!aiThemePrompt.trim() || generatingTheme}
                        onClick={handleAiThemeGenerate}
                        className="px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-violet-600 to-cyan-500 text-white text-[10px] font-bold disabled:opacity-45 shrink-0"
                      >
                        {generatingTheme ? '...' : 'Generate'}
                      </button>
                    </div>
                  </div>

                  {/* Custom Theme Creator */}
                  {showCustomThemeCreator && (
                    <div className="p-2.5 rounded-xl bg-[#10172B] border border-cyan-500/35 space-y-2">
                      <div className="text-[11px] font-bold text-cyan-200">Create Custom Theme</div>
                      <input
                        value={customThemeName}
                        onChange={(e) => setCustomThemeName(e.target.value)}
                        placeholder="Theme Name"
                        className="w-full px-2 py-1.5 rounded-lg bg-[#080C17] border border-[#222D4F] text-[11px] text-white outline-none"
                      />
                      <div className="grid grid-cols-5 gap-1.5">
                        {[
                          { label: 'BG1', val: customThemeBg1, set: setCustomThemeBg1 },
                          { label: 'BG2', val: customThemeBg2, set: setCustomThemeBg2 },
                          { label: 'Pri', val: customThemePrimary, set: setCustomThemePrimary },
                          { label: 'Acc', val: customThemeAccent, set: setCustomThemeAccent },
                          { label: 'Txt', val: customThemeText, set: setCustomThemeText },
                        ].map((c) => (
                          <label key={c.label} className="flex flex-col items-center gap-0.5 text-[9px] text-slate-400">
                            <input
                              type="color"
                              value={c.val}
                              onChange={(e) => c.set(e.target.value)}
                              className="w-7 h-6 rounded border-0 bg-transparent cursor-pointer"
                            />
                            <span>{c.label}</span>
                          </label>
                        ))}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <select
                          value={customThemeFont}
                          onChange={(e) => setCustomThemeFont(e.target.value)}
                          className="flex-1 min-w-0 px-2 py-1 rounded-lg bg-[#080C17] border border-[#222D4F] text-[10px] text-slate-100 outline-none"
                        >
                          {EXTENDED_FONT_CATALOG.slice(0, 60).map((f) => (
                            <option key={f.family} value={f.family} className="bg-[#080C17]">
                              {f.family}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => setCustomThemeGlass((v) => !v)}
                          className={`px-2 py-1 rounded-lg text-[10px] font-semibold border ${
                            customThemeGlass
                              ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                              : 'bg-[#080C17] border-white/10 text-slate-400'
                          }`}
                        >
                          Glass
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={handleCreateCustomTheme}
                        className="w-full py-1.5 rounded-lg bg-emerald-500/25 hover:bg-emerald-500/35 border border-emerald-400/45 text-emerald-100 text-[11px] font-bold"
                      >
                        Save & Apply Theme
                      </button>
                    </div>
                  )}

                  {/* Search + Category Filter */}
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      value={themeSearch}
                      onChange={(e) => setThemeSearch(e.target.value)}
                      placeholder="Search 100+ themes (Spiderman, Tree...)"
                      className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-[#11172A] border border-[#1E2744] text-[11px] text-white placeholder:text-slate-500 outline-none focus:border-violet-500"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {themeCategories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setThemeCategory(cat)}
                        className={`px-1.5 py-0.5 rounded text-[9px] font-semibold transition-colors ${
                          themeCategory === cat
                            ? 'bg-violet-600 text-white'
                            : 'bg-[#11172A] text-slate-400 hover:text-white border border-white/5'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  {/* Themes Grid */}
                  <div className="grid grid-cols-2 gap-2">
                    {filteredThemes.map((t) => (
                      <div
                        key={t.id}
                        className="rounded-xl overflow-hidden bg-[#11172A] border border-[#1F2947] hover:border-cyan-400/60 transition-all group relative"
                      >
                        <button
                          type="button"
                          onClick={() => triggerThemeApply(t)}
                          className="w-full text-left"
                        >
                          <div
                            className="h-12 w-full p-1.5 flex items-end justify-between relative"
                            style={{ background: t.frameGradient }}
                          >
                            <div className="flex gap-1">
                              <span
                                className="w-2.5 h-2.5 rounded-full border border-white/30"
                                style={{ background: t.primary }}
                              />
                              <span
                                className="w-2.5 h-2.5 rounded-full border border-white/30"
                                style={{ background: t.accent }}
                              />
                            </div>
                            <span className="px-1 py-0.5 rounded bg-black/55 text-[8px] font-semibold text-white">
                              {t.glassmorphism ? 'Glass' : t.category.split(' ')[0]}
                            </span>
                          </div>
                          <div className="p-2">
                            <div className="text-[11px] font-semibold text-white truncate">{t.name}</div>
                            <div className="text-[9px] text-slate-400 truncate">{t.fontFamily}</div>
                          </div>
                        </button>
                        {t.category === 'Custom' && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSavedThemes(deleteCustomTheme(t.id));
                            }}
                            title="Delete custom theme"
                            className="absolute top-1 right-1 p-0.5 rounded bg-black/60 text-slate-300 hover:text-rose-400 opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <>
                  <div className="flex flex-wrap gap-1">
                    {(
                      ['All', 'Glassmorphism', 'Neumorphism', 'SaaS & Bento', 'Mobile Apps', 'Editorial'] as const
                    ).map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setTemplateFilter(tag)}
                        className={`px-2 py-1 rounded-md text-[10px] font-semibold transition-colors ${
                          templateFilter === tag
                            ? 'bg-violet-600 text-white'
                            : 'bg-[#11172A] text-slate-400 hover:text-white border border-white/5'
                        }`}
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                  <div className="space-y-2.5">
                    {TEMPLATE_CATALOG.filter(
                      (t) => templateFilter === 'All' || t.styleTag === templateFilter
                    ).map((tpl) => (
                      <button
                        key={tpl.key}
                        type="button"
                        onClick={() => onApplyTemplate(tpl.key)}
                        className="w-full text-left rounded-xl overflow-hidden bg-[#11172A] border border-[#1F2947] hover:border-violet-500/60 transition-all group"
                      >
                        {tpl.img ? (
                          <div
                            className="h-20 w-full overflow-hidden relative"
                            style={{ background: tpl.accentGradient }}
                          >
                            <img
                              src={tpl.img}
                              alt={tpl.title}
                              referrerPolicy="no-referrer"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                              }}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                            <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/70 text-[9px] font-semibold text-cyan-200 backdrop-blur-sm">
                              {tpl.styleTag}
                            </span>
                          </div>
                        ) : (
                          <div
                            className="h-14 w-full relative flex items-end p-2"
                            style={{ background: tpl.accentGradient }}
                          >
                            <span className="px-1.5 py-0.5 rounded bg-black/55 text-[9px] font-semibold text-white backdrop-blur-sm">
                              {tpl.styleTag}
                            </span>
                          </div>
                        )}
                        <div className="p-2.5">
                          <div className="text-xs font-semibold text-white">{tpl.title}</div>
                          <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">{tpl.desc}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          );
        })()}

        {activeTab === 'elements' && (() => {
          const socialCategories = [
            'All',
            'Social',
            'Messaging',
            'Video & Streaming',
            'Developer & Tech',
            'Creator & Design',
            'Commerce & Payment',
            'Community & Utility',
          ];
          const sq = socialSearch.trim().toLowerCase();
          const filteredSocial = SOCIAL_MEDIA_ICONS.filter((ic) => {
            const catOk = socialCat === 'All' || ic.category === socialCat;
            const qOk = !sq || ic.name.toLowerCase().includes(sq) || ic.category.toLowerCase().includes(sq);
            return catOk && qOk;
          });

          const handleColorPick = (hex: string) => {
            if (onApplyCustomColor) {
              onApplyCustomColor(hex);
            } else {
              onApplyFrameBackground({
                backgroundType: 'gradient',
                gradient: `linear-gradient(155deg, ${hex} 0%, #090D1A 100%)`,
              });
            }
          };

          return (
            <div className="flex-1 overflow-y-auto p-3 space-y-3">
              {/* Sub-tabs inside Elements */}
              <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#11172A] border border-[#1B233D]">
                <button
                  type="button"
                  onClick={() => setElementsSection('shapes')}
                  className={`py-1 rounded-md text-[10px] font-semibold ${
                    elementsSection === 'shapes'
                      ? 'bg-violet-600/35 text-white border border-violet-500/45'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Shapes
                </button>
                <button
                  type="button"
                  onClick={() => setElementsSection('social')}
                  className={`py-1 rounded-md text-[10px] font-semibold ${
                    elementsSection === 'social'
                      ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/45'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Social ({SOCIAL_MEDIA_ICONS.length})
                </button>
                <button
                  type="button"
                  onClick={() => setElementsSection('colors')}
                  className={`py-1 rounded-md text-[10px] font-semibold ${
                    elementsSection === 'colors'
                      ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/45'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Colors ({COLOR_FAMILIES.length})
                </button>
              </div>

              {elementsSection === 'shapes' && (
                <div className="space-y-4">
                  {(['Basic Geometric', 'Arrows & Callouts', 'Decorative & UI'] as const).map((family) => {
                    const shapes = SHAPES_FAMILY_CATALOG.filter((s) => s.family === family);
                    return (
                      <div key={family}>
                        <div className="flex items-center justify-between mb-2">
                          <h3 className="text-xs font-semibold text-white">{family}</h3>
                          <span className="text-[10px] text-slate-500 tabular-nums">{shapes.length}</span>
                        </div>
                        <div className="grid grid-cols-3 gap-1.5">
                          {shapes.map((shape) => (
                            <button
                              key={shape.type}
                              type="button"
                              draggable
                              onDragStart={(e) => {
                                e.dataTransfer.setData('application/designx-element', shape.type);
                                e.dataTransfer.effectAllowed = 'copy';
                              }}
                              onClick={() => onAddElement(shape.type)}
                              title={`Insert ${shape.label}`}
                              className="p-2 rounded-xl bg-[#11172A] border border-[#1F2947] hover:border-cyan-400/50 hover:bg-[#17203B] flex flex-col items-center gap-1.5 transition-all group"
                            >
                              <svg
                                viewBox="0 0 24 24"
                                className="w-5 h-5 text-cyan-300 group-hover:text-violet-300 transition-colors"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              >
                                <path d={shape.previewPath} />
                              </svg>
                              <span className="text-[10px] text-slate-300 group-hover:text-white truncate max-w-full">
                                {shape.label}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}

                  <div>
                    <h3 className="text-xs font-semibold text-white">Frame Gradients</h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">Click to apply to active frame</p>
                    <div className="grid grid-cols-2 gap-2 mt-2">
                      {GRADIENT_PRESETS.map((g) => (
                        <button
                          key={g.name}
                          type="button"
                          onClick={() =>
                            onApplyFrameBackground({ backgroundType: 'gradient', gradient: g.value })
                          }
                          className="h-12 rounded-xl border border-white/10 hover:border-white/40 relative overflow-hidden text-left p-2 flex items-end"
                          style={{ background: g.value }}
                        >
                          <span className="text-[10px] font-semibold text-white drop-shadow">{g.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {elementsSection === 'social' && (
                <div className="space-y-2.5">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      value={socialSearch}
                      onChange={(e) => setSocialSearch(e.target.value)}
                      placeholder="Search 120+ social icons..."
                      className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-[#11172A] border border-[#1E2744] text-[11px] text-white placeholder:text-slate-500 outline-none focus:border-cyan-400"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {socialCategories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSocialCat(cat)}
                        className={`px-1.5 py-0.5 rounded text-[9px] font-semibold ${
                          socialCat === cat
                            ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/45'
                            : 'bg-[#11172A] text-slate-400 hover:text-white border border-white/5'
                        }`}
                      >
                        {cat.split(' ')[0]}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {filteredSocial.map((icon) => (
                      <button
                        key={icon.id}
                        type="button"
                        onClick={() => {
                          if (onInsertSocialIcon) {
                            onInsertSocialIcon(icon);
                          } else {
                            onAddElement('svg', {
                              name: `${icon.name} Icon`,
                              width: 56,
                              height: 56,
                              props: {
                                svgMarkup: buildSocialIconSvgMarkup(icon),
                                iconName: icon.name,
                              },
                            });
                          }
                        }}
                        title={`Insert ${icon.name}`}
                        className="p-2 rounded-xl bg-[#11172A] border border-[#1F2947] hover:border-cyan-400/60 hover:bg-[#17203B] flex flex-col items-center gap-1 transition-all group"
                      >
                        <div
                          className="w-6 h-6 rounded-md flex items-center justify-center"
                          style={{ background: `${icon.brandColor}22`, color: icon.brandColor }}
                        >
                          <svg viewBox={icon.viewBox || '0 0 24 24'} className="w-4 h-4 fill-current">
                            <path d={icon.svgPath} />
                          </svg>
                        </div>
                        <span className="text-[9px] text-slate-300 group-hover:text-white truncate max-w-full">
                          {icon.name}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {elementsSection === 'colors' && (
                <div className="space-y-3">
                  {/* Create & Save Custom Color */}
                  <div className="p-2.5 rounded-xl bg-[#10172B] border border-violet-500/35 space-y-2">
                    <div className="text-[11px] font-bold text-white">Create & Save Custom Color</div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        value={newColorHex}
                        onChange={(e) => setNewColorHex(e.target.value)}
                        className="w-8 h-8 rounded cursor-pointer border-0 bg-transparent shrink-0"
                      />
                      <input
                        value={newColorName}
                        onChange={(e) => setNewColorName(e.target.value)}
                        placeholder="Color Name..."
                        className="flex-1 min-w-0 px-2 py-1.5 rounded-lg bg-[#080C17] border border-[#222D4F] text-[11px] text-white outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const entry: SavedCustomColor = {
                            id: `col_${Date.now()}`,
                            name: newColorName.trim() || newColorHex.toUpperCase(),
                            value: newColorHex.toUpperCase(),
                            createdAt: new Date().toISOString(),
                          };
                          setSavedColors(saveCustomColor(entry));
                          onNotify(`Saved custom color "${entry.name}"`);
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-500/25 hover:bg-emerald-500/35 border border-emerald-400/45 text-emerald-100 text-[10px] font-bold shrink-0"
                      >
                        Save
                      </button>
                    </div>
                  </div>

                  {/* Saved Custom Colors */}
                  {savedColors.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-semibold text-cyan-200">
                        Saved Custom Colors ({savedColors.length})
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {savedColors.map((sc) => (
                          <div
                            key={sc.id}
                            className="flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-lg bg-[#11172A] border border-white/10 group"
                          >
                            <button
                              type="button"
                              onClick={() => handleColorPick(sc.value)}
                              className="flex items-center gap-1.5 min-w-0 flex-1 text-left"
                            >
                              <span
                                className="w-4 h-4 rounded-md border border-white/25 shrink-0"
                                style={{ background: sc.value }}
                              />
                              <span className="text-[10px] text-slate-200 truncate">{sc.name}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setSavedColors(deleteCustomColor(sc.id))}
                              className="text-slate-500 hover:text-rose-400 opacity-0 group-hover:opacity-100"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 18 Curated Color Families */}
                  <div className="space-y-2.5">
                    <div className="text-[11px] font-semibold text-slate-300">
                      Color Families ({COLOR_FAMILIES.length})
                    </div>
                    {COLOR_FAMILIES.map((fam) => (
                      <div key={fam.id} className="space-y-1">
                        <div className="text-[10px] font-medium text-slate-400">{fam.name}</div>
                        <div className="grid grid-cols-8 gap-1">
                          {fam.colors.map((hex) => (
                            <button
                              key={`${fam.id}_${hex}`}
                              type="button"
                              onClick={() => handleColorPick(hex)}
                              title={`${fam.name}: ${hex} (click to apply)`}
                              className="h-5 rounded border border-white/15 hover:scale-110 hover:border-white transition-transform"
                              style={{ background: hex }}
                            />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {activeTab === 'uploads' && (
          <div className="flex-1 overflow-y-auto p-3 space-y-4">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/mp4,video/webm,audio/*,.svg"
              multiple
              onChange={handleFileUpload}
              className="hidden"
            />
            <input
              ref={screenshotInputRef}
              type="file"
              accept="image/*"
              onChange={handleScreenshotToDesign}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-3 px-4 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <Upload className="w-4 h-4" />
              <span>Upload Image, Video or Audio</span>
            </button>

            <button
              type="button"
              disabled={convertingShot}
              onClick={() => screenshotInputRef.current?.click()}
              className="w-full py-2.5 px-4 rounded-xl bg-[#131A30] hover:bg-[#19223E] border border-cyan-400/35 text-cyan-200 text-xs font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
            >
              <Wand2 className="w-4 h-4" />
              <span>{convertingShot ? 'Analyzing Screenshot...' : 'Screenshot → Editable Design'}</span>
            </button>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-300">Workspace Assets ({project.assets.length})</div>
              <div className="grid grid-cols-2 gap-2">
                {project.assets.map((asset) => (
                  <div
                    key={asset.id}
                    className="rounded-xl overflow-hidden bg-[#11172A] border border-[#1E2744] flex flex-col"
                  >
                    {asset.type === 'image' ? (
                      <img
                        src={asset.url}
                        alt={asset.name}
                        referrerPolicy="no-referrer"
                        className="h-20 w-full object-cover cursor-pointer"
                        onClick={() =>
                          onAddElement('image', {
                            name: asset.name,
                            props: { imageSrc: asset.url, text: asset.name },
                          })
                        }
                      />
                    ) : asset.type === 'video' ? (
                      <video src={asset.url} className="h-20 w-full object-cover" muted />
                    ) : (
                      <div className="h-20 flex items-center justify-center text-violet-300">
                        <Music className="w-6 h-6" />
                      </div>
                    )}
                    <div className="p-1.5 space-y-1">
                      <div className="text-[10px] text-slate-300 truncate">{asset.name}</div>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            if (asset.type === 'video') {
                              onAddElement('video', {
                                name: asset.name,
                                props: { videoSrc: asset.url, text: asset.name },
                              });
                            } else if (asset.type === 'audio') {
                              onAddElement('audio', {
                                name: asset.name,
                                props: { audioSrc: asset.url, text: asset.name },
                              });
                            } else {
                              onAddElement('image', {
                                name: asset.name,
                                props: { imageSrc: asset.url, text: asset.name },
                              });
                            }
                          }}
                          className="flex-1 py-1 rounded bg-white/5 hover:bg-violet-600/40 text-[10px] text-slate-200"
                        >
                          Insert
                        </button>
                        {(asset.type === 'image' || asset.type === 'video') && (
                          <button
                            type="button"
                            onClick={() =>
                              onApplyFrameBackground(
                                asset.type === 'video'
                                  ? { backgroundType: 'video', backgroundVideo: asset.url }
                                  : { backgroundType: 'image', backgroundImage: asset.url }
                              )
                            }
                            className="flex-1 py-1 rounded bg-white/5 hover:bg-cyan-500/30 text-[10px] text-cyan-200"
                          >
                            Set BG
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'media' && (
          <div className="flex-1 overflow-y-auto p-3 space-y-4">
            <div className="p-3 rounded-xl bg-[#11172A] border border-violet-500/30 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-white">
                <Sparkles className="w-4 h-4 text-violet-400" />
                <span>AI Vector & Auto-Fit Studio</span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'auto', label: selectedElementId ? 'Selected El' : 'Active Frame' },
                    { id: 'frame', label: 'Frame BG' },
                    { id: 'layer', label: 'New Layer' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setApplyTarget(t.id)}
                    className={`py-1 rounded-md text-[10px] font-semibold transition-colors ${
                      applyTarget === t.id
                        ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/50'
                        : 'bg-[#0B0F1D] text-slate-400 hover:text-white'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-1">
                {(['logo', 'icon', 'illustration', 'background'] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setAssetKind(k)}
                    className={`py-1 rounded-md text-[11px] capitalize ${
                      assetKind === k
                        ? 'bg-violet-600 text-white font-semibold'
                        : 'bg-[#0B0F1D] text-slate-400 hover:text-white'
                    }`}
                  >
                    {k}
                  </button>
                ))}
              </div>
              <textarea
                rows={3}
                value={assetPrompt}
                onChange={(e) => setAssetPrompt(e.target.value)}
                placeholder={`Describe a ${assetKind} (auto-fits selected element or frame size)...`}
                className="w-full p-2.5 rounded-lg bg-[#090D18] border border-[#1E2744] text-xs text-slate-100 placeholder:text-slate-500 outline-none focus:border-violet-500 resize-none"
              />
              <button
                type="button"
                disabled={generatingAsset || !assetPrompt.trim()}
                onClick={handleGenerateVector}
                className="w-full py-2 rounded-lg bg-gradient-to-r from-violet-600 to-cyan-500 text-white text-xs font-semibold disabled:opacity-50"
              >
                {generatingAsset
                  ? 'Generating & Fitting...'
                  : applyTarget === 'auto' && selectedElementId
                    ? 'Auto-Fit to Selected Element'
                    : applyTarget === 'frame' || applyTarget === 'auto'
                      ? 'Auto-Fit Frame Background'
                      : `Generate ${assetKind} Layer`}
              </button>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-300">Studio Stock Visuals</div>
              {[
                { name: 'Abstract Glass Aurora', url: STUDIO_ASSETS.heroGlass },
                { name: 'Aether Headphones', url: STUDIO_ASSETS.headphones },
                { name: 'Designer Portrait', url: STUDIO_ASSETS.avatar },
              ].map((s) => (
                <div
                  key={s.name}
                  className="flex items-center gap-2.5 p-2 rounded-xl bg-[#11172A] border border-[#1E2744]"
                >
                  <img
                    src={s.url}
                    alt={s.name}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-lg object-cover shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium text-white truncate">{s.name}</div>
                    <div className="flex gap-1.5 mt-1">
                      <button
                        type="button"
                        onClick={() =>
                          onAddElement('image', { name: s.name, props: { imageSrc: s.url, text: s.name } })
                        }
                        className="text-[10px] px-2 py-0.5 rounded bg-violet-600/30 text-violet-200 hover:bg-violet-600/50"
                      >
                        Add Layer
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onApplyFrameBackground({ backgroundType: 'image', backgroundImage: s.url })
                        }
                        className="text-[10px] px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-200 hover:bg-cyan-500/40"
                      >
                        Frame BG
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'layers' && (
          <div className="flex-1 overflow-y-auto p-3 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white">Layer Hierarchy</span>
              <span className="text-[11px] text-slate-500 tabular-nums">
                {page.frames.length} frames
              </span>
            </div>

            {page.frames.map((frame) => (
              <div
                key={frame.id}
                className="rounded-xl bg-[#0F1526] border border-[#1E2744] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => onSelectFrame(frame.id)}
                  className={`w-full px-3 py-2 flex items-center justify-between text-xs font-semibold border-b border-white/5 ${
                    selectedFrameId === frame.id && !selectedElementId
                      ? 'bg-violet-600/30 text-white'
                      : 'text-slate-200 hover:bg-white/5'
                  }`}
                >
                  <span className="truncate">{frame.name}</span>
                  <span className="text-[10px] font-mono text-slate-400 tabular-nums">
                    {frame.elements.length}
                  </span>
                </button>

                <div className="divide-y divide-white/5">
                  {[...frame.elements]
                    .sort((a, b) => b.zIndex - a.zIndex)
                    .map((el) => {
                      const isSel = selectedFrameId === frame.id && selectedElementId === el.id;
                      return (
                        <div
                          key={el.id}
                          onClick={() => onSelectElement(frame.id, el.id)}
                          className={`px-2.5 py-1.5 flex items-center gap-1.5 text-xs cursor-pointer ${
                            isSel
                              ? 'bg-violet-600/25 text-white'
                              : 'text-slate-300 hover:bg-white/5'
                          }`}
                        >
                          {renamingLayerId === el.id ? (
                            <input
                              autoFocus
                              value={el.name}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) =>
                                onUpdateElement(frame.id, el.id, { name: e.target.value })
                              }
                              onBlur={() => setRenamingLayerId(null)}
                              onKeyDown={(e) => e.key === 'Enter' && setRenamingLayerId(null)}
                              className="flex-1 min-w-0 bg-[#080B14] border border-violet-500 rounded px-1.5 py-0.5 text-xs text-white outline-none"
                            />
                          ) : (
                            <span
                              onDoubleClick={(e) => {
                                e.stopPropagation();
                                setRenamingLayerId(el.id);
                              }}
                              className="flex-1 min-w-0 truncate"
                            >
                              {el.name}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onMoveLayer(frame.id, el.id, 'up');
                            }}
                            title="Bring forward"
                            className="p-0.5 text-slate-400 hover:text-white"
                          >
                            <ArrowUpDown className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onUpdateElement(frame.id, el.id, { visible: !el.visible });
                            }}
                            title={el.visible ? 'Hide layer' : 'Show layer'}
                            className="p-0.5 text-slate-400 hover:text-white"
                          >
                            {el.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3 text-slate-600" />}
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onUpdateElement(frame.id, el.id, { locked: !el.locked });
                            }}
                            title={el.locked ? 'Unlock' : 'Lock'}
                            className="p-0.5 text-slate-400 hover:text-white"
                          >
                            {el.locked ? <Lock className="w-3 h-3 text-amber-400" /> : <Unlock className="w-3 h-3" />}
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDuplicateElement(frame.id, el.id);
                            }}
                            title="Duplicate"
                            className="p-0.5 text-slate-400 hover:text-white"
                          >
                            <Copy className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteElement(frame.id, el.id);
                            }}
                            title="Delete"
                            className="p-0.5 text-slate-400 hover:text-rose-400"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      );
                    })}
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'files' && (
          <FileStructureExplorer
            project={project}
            page={page}
            externalOpenFile={externalOpenFile}
            onOpenFolderImport={onOpenFolderImport}
            onDeleteImportedFolder={onDeleteImportedFolder}
            onOpenTerminalAtPath={onOpenTerminalAtPath}
            onRunFileInTerminal={onRunFileInTerminal}
            onViewFileOnCanvas={onViewFileOnCanvas}
            onAnalyzeAndGenerateUi={onAnalyzeAndGenerateUi}
            onUpdatePageImportedCode={onUpdatePageImportedCode}
            onNotify={onNotify}
          />
        )}

        {activeTab === 'projects' && (
          <div className="flex-1 overflow-y-auto p-3 space-y-3">
            <input
              ref={jsonInputRef}
              type="file"
              accept=".json,application/json"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => {
                  try {
                    const parsed = JSON.parse(String(reader.result || '{}'));
                    if (parsed.pages && Array.isArray(parsed.pages)) {
                      onImportProjectJson(parsed);
                      onNotify(`Imported project "${parsed.name}"`);
                    }
                  } catch {
                    onNotify('Invalid DesignX JSON file');
                  }
                };
                reader.readAsText(file);
                e.target.value = '';
              }}
              className="hidden"
            />

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onCreateProject}
                className="py-2 px-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                <span>New Project</span>
              </button>
              <button
                type="button"
                onClick={onDuplicateProject}
                className="py-2 px-2.5 rounded-lg bg-[#141C33] hover:bg-[#1B2542] border border-[#242F52] text-slate-200 text-xs font-medium flex items-center justify-center gap-1.5"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Duplicate</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onExportProjectJson}
                className="py-1.5 px-2.5 rounded-lg bg-[#11172A] border border-[#1F2947] hover:border-cyan-400/50 text-cyan-200 text-[11px] font-medium flex items-center justify-center gap-1.5"
              >
                <FileJson className="w-3.5 h-3.5" />
                <span>Export JSON</span>
              </button>
              <button
                type="button"
                onClick={() => jsonInputRef.current?.click()}
                className="py-1.5 px-2.5 rounded-lg bg-[#11172A] border border-[#1F2947] hover:border-violet-400/50 text-slate-200 text-[11px] font-medium flex items-center justify-center gap-1.5"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Import JSON</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onOpenFolderImport}
              className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-cyan-500/20 to-violet-600/25 hover:from-cyan-500/30 hover:to-violet-600/35 border border-cyan-400/35 text-cyan-100 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <FolderOpen className="w-3.5 h-3.5 text-cyan-300" />
              <span>{page.importedCode ? 'Import New Project Folder' : 'Import Folder (React / HTML)'}</span>
            </button>

            {page.importedCode && (
              <div className="p-2.5 rounded-xl bg-[#10172B] border border-cyan-500/30 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-white truncate">
                      {page.importedCode.projectName}
                    </div>
                    <div className="text-[10px] text-cyan-300/80">
                      Imported {page.importedCode.kind.toUpperCase()} · {page.importedCode.files.length} files
                    </div>
                  </div>
                  {onDeleteImportedFolder && (
                    <button
                      type="button"
                      onClick={onDeleteImportedFolder}
                      title="Delete imported project folder"
                      className="px-2 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/35 text-rose-200 text-[10px] font-semibold flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="pt-2 border-t border-white/10 space-y-2">
              <div className="text-xs font-semibold text-slate-300">
                Saved Projects ({savedProjects.length})
              </div>
              {savedProjects.map((p) => (
                <div
                  key={p.id}
                  className={`p-2.5 rounded-xl border transition-colors space-y-2 ${
                    p.id === project.id
                      ? 'bg-violet-600/20 border-violet-500/50'
                      : 'bg-[#11172A] border-[#1E2744] hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onLoadProject(p)}
                      className="text-left min-w-0 flex-1"
                    >
                      <div className="text-xs font-semibold text-white truncate">{p.name}</div>
                      <div className="text-[10px] text-slate-400 mt-0.5 tabular-nums">
                        {p.pages.length} {p.pages.length === 1 ? 'page' : 'pages'} ·{' '}
                        {new Date(p.updatedAt).toLocaleDateString()}
                      </div>
                    </button>
                    {p.id !== project.id && (
                      <button
                        type="button"
                        onClick={() => onDeleteProject(p.id)}
                        className="p-1 text-slate-500 hover:text-rose-400"
                        title="Delete entire project"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Individual Pages inside Saved Project (each independently deletable) */}
                  {p.pages.length > 0 && (
                    <div className="pt-1.5 border-t border-white/8 space-y-1">
                      {p.pages.map((pg) => (
                        <div
                          key={pg.id}
                          className="flex items-center justify-between gap-1.5 px-2 py-1 rounded-lg bg-[#0A0F1E]/80 border border-white/5 text-[11px]"
                        >
                          <button
                            type="button"
                            onClick={() => onLoadProject(p)}
                            className="text-left truncate flex-1 text-slate-300 hover:text-white"
                            title={`Open ${pg.name} (${pg.frames.length} frames)`}
                          >
                            {pg.name}{' '}
                            <span className="text-[9px] text-slate-500">
                              ({pg.frames.length}f)
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteSavedProjectPage(p.id, pg.id);
                            }}
                            title={`Delete page "${pg.name}" from "${p.name}"`}
                            className="p-0.5 rounded text-slate-500 hover:text-rose-400 hover:bg-rose-500/15 transition-colors"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
