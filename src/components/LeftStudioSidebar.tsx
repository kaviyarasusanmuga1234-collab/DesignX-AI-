import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowUpDown,
  BarChart3,
  Box,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Circle,
  Code2,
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
  History,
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
import DOMPurify from 'dompurify';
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
  DesignActivityHistoryEntry,
  DesignElement,
  DesignPage,
  DesignProject,
  ElementCategory,
  ElementStyle,
  ElementType,
  ImportedCodebaseMeta,
  ImportedLibraryItem,
  LeftSidebarTab,
  SavedCustomColor,
  SocialMediaIconEntry,
  TemplateKey,
  ThemePreset,
  UploadedAsset,
} from '../types/design';
import { convertImageToDesign, generateAIAsset, generateBgImage } from '../utils/aiClient';
import { FileStructureExplorer } from './FileStructureExplorer';
import { TextStudioPanel } from './TextStudioPanel';
import { renderComponentIcon } from '../utils/elementIconResolver';
import {
  EXTENDED_ARROWS_COUNTS_CATALOG,
  EXTENDED_CREATIVITY_UI_CATALOG,
  EXTENDED_SHAPES_CATALOG,
  getExpandedKitCatalog,
} from '../data/massiveShapesAndKits';
import {
  ADVANCED_FRAME_CATEGORIES,
  ADVANCED_FRAMES_CATALOG,
  type FrameCatalogCategory,
} from '../data/advancedFramesCatalog';
import {
  LIVE_GLOW_EFFECTS,
  VISUAL_EFFECTS_CATALOG,
  applyLiveGlowToStyle,
  applyVisualEffectToStyle,
  hexToRgb,
  rgbToHex,
} from '../data/glowEffectsCatalog';
import {
  deleteCustomLibraryItem,
  importFilesToCustomLibrary,
  libraryItemToCanvasElement,
  loadCustomLibrary,
  renameCustomLibraryItem,
} from '../utils/customComponentLibrary';
import { createDefaultStyle } from '../data/presets';
import { AnimationsLibraryPanel } from './AnimationsLibraryPanel';
import { SoundsLibraryPanel } from './SoundsLibraryPanel';
import { CollageStudioPanel } from './CollageStudioPanel';
import { CodeImportModal, CodeImportMode } from './CodeImportModal';
import { ORIGINAL_COMPONENT_FAMILIES } from '../data/originalComponentFamilies';
import {
  OPEN_SOURCE_SOCIAL_COMPONENTS,
  SOCIAL_COMPONENT_CATEGORIES,
  type SocialComponentCategory,
} from '../data/openSourceSocialComponents100';
import { createLayerFromPreset } from '../data/animationsCatalog1000';
import { AnimationPreset, DesignFrame, ElementAnimationLayer, ElementSoundBinding } from '../types/design';
import { HistoryStudioPanel } from './HistoryStudioPanel';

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
  onDeleteAllProjects?: () => void;
  onDeleteSavedProjectPage: (projectId: string, pageId: string) => void;
  onOpenFolderImport: () => void;
  onDeleteImportedFolder?: () => void;
  onDeleteAllFiles?: () => void;
  onRestoreStarterFiles?: () => void;
  onApplyStylePatch?: (patch: Partial<ElementStyle>) => void;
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
  onInsertCustomElements?: (elements: DesignElement[], label?: string) => void;
  onInsertTemplateFrames?: (frames: DesignFrame[], rawHtml: string, name: string) => void;
  onAddTextPreset?: (payload: {
    text: string;
    name: string;
    width: number;
    height: number;
    stylePatch: Partial<ElementStyle>;
    propsPatch?: Record<string, unknown>;
  }) => void;
  onReorderElementZ?: (
    frameId: string,
    elementId: string,
    direction: 'front' | 'back' | 'forward' | 'backward' | 'background'
  ) => void;
  activityHistory?: DesignActivityHistoryEntry[];
  onRestoreActivityEntry?: (entry: DesignActivityHistoryEntry, mode: 'snapshot' | 'previous') => void;
  onClearActivityHistory?: () => void;
  onOpenSnapshotsModal?: () => void;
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
  onDeleteAllProjects,
  onDeleteSavedProjectPage,
  onOpenFolderImport,
  onDeleteImportedFolder,
  onDeleteAllFiles,
  onRestoreStarterFiles,
  onApplyStylePatch,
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
  onInsertCustomElements,
  onInsertTemplateFrames,
  onAddTextPreset,
  onReorderElementZ,
  activityHistory = [],
  onRestoreActivityEntry,
  onClearActivityHistory,
  onOpenSnapshotsModal,
  isOpen,
  onClose,
}) => {
  const [search, setSearch] = useState('');
  const [codeImportMode, setCodeImportMode] = useState<CodeImportMode | null>(null);
  const [showStudioKits, setShowStudioKits] = useState(false);
  const [studioFamilyFilter, setStudioFamilyFilter] = useState<'all' | 'creative-studio' | 'dev-pro' | 'animation-pro'>('all');
  const [uiKit, setUiKit] = useState<'canva' | 'figma' | 'openbb' | 'import'>('canva');
  const [kitCategory, setKitCategory] = useState<'all' | ElementCategory | 'shapes'>('all');
  const [kitShowLimit, setKitShowLimit] = useState(48);
  const [osSocialCategory, setOsSocialCategory] = useState<'All' | SocialComponentCategory>('All');
  const [osSocialLimit, setOsSocialLimit] = useState(36);
  const [customLibItems, setCustomLibItems] = useState<ImportedLibraryItem[]>(() => loadCustomLibrary());
  const [importSourceApp, setImportSourceApp] = useState<ImportedLibraryItem['sourceApp']>('VN');
  const [libCtxMenu, setLibCtxMenu] = useState<{ x: number; y: number; item: ImportedLibraryItem } | null>(null);
  const [renamingLibId, setRenamingLibId] = useState<string | null>(null);
  const [renamingLibVal, setRenamingLibVal] = useState('');
  const customLibInputRef = useRef<HTMLInputElement>(null);
  const [confirmDeleteAllProj, setConfirmDeleteAllProj] = useState(false);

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

  const [elementsSection, setElementsSection] = useState<'shapes' | 'arrows' | 'creativity' | 'social' | 'colors' | 'glow' | 'frames' | 'model3d'>('shapes');
  const [frameLibCat, setFrameLibCat] = useState<'all' | FrameCatalogCategory>('all');
  const [customFrameW, setCustomFrameW] = useState(1200);
  const [customFrameH, setCustomFrameH] = useState(630);
  const [elementsSearch, setElementsSearch] = useState('');
  const [glowTab, setGlowTab] = useState<'glow' | 'effects'>('glow');
  const [liveRgbColor, setLiveRgbColor] = useState('#22D3EE');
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

  const expandedKitItems = useMemo(() => {
    if (uiKit === 'import') return [];
    return getExpandedKitCatalog(uiKit);
  }, [uiKit]);

  const filteredCatalog = useMemo(() => {
    const q = search.trim().toLowerCase();
    return COMPONENT_CATALOG.filter((item) => {
      const matchesKit = q ? true : uiKit === 'import' ? false : item.uiKit === 'both' || item.uiKit === uiKit;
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

  const filteredExpandedItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return expandedKitItems.filter((item) => {
      const catOk = kitCategory === 'all' || item.category === kitCategory;
      const qOk =
        !q ||
        item.label.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.type.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [expandedKitItems, kitCategory, search]);

  const expandedCounts = useMemo(() => {
    const counts: Record<string, number> = { all: expandedKitItems.length };
    for (const item of expandedKitItems) {
      counts[item.category] = (counts[item.category] || 0) + 1;
    }
    return counts;
  }, [expandedKitItems]);

  const selectedElementStyle = useMemo(() => {
    if (!selectedFrameId || !selectedElementId) return null;
    const f = page.frames.find((fr) => fr.id === selectedFrameId);
    const el = f?.elements.find((e) => e.id === selectedElementId);
    return el?.style || null;
  }, [page.frames, selectedFrameId, selectedElementId]);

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
    { id: 'text', label: 'Text', Icon: Type },
    { id: 'elements', label: 'Elements', Icon: Shapes },
    { id: 'animations', label: 'Animate', Icon: Film },
    { id: 'sounds', label: 'Sounds', Icon: Music },
    { id: 'collage', label: 'Collage', Icon: LayoutGrid },
    { id: 'uploads', label: 'Uploads', Icon: Upload },
    { id: 'media', label: 'AI Media', Icon: Sparkles },
    { id: 'layers', label: 'Layers', Icon: Layers },
    { id: 'files', label: 'Files', Icon: FolderTree },
    { id: 'history', label: 'History', Icon: History },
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
      <div className="w-[64px] flex flex-col items-center py-3 gap-1.5 border-r border-[#182037] bg-[#080B15] overflow-y-auto overflow-x-hidden min-h-0">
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
      <div className="w-[268px] flex flex-col h-full min-h-0 overflow-hidden">
        {activeTab === 'components' && (
          <div className="flex-1 min-h-0 overflow-y-auto h-full">
            <div className="p-3 border-b border-[#182037] space-y-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search 600+ components..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#11172A] border border-[#1E2744] text-xs text-slate-100 placeholder:text-slate-500 outline-none focus:border-violet-500"
                />
              </div>
              <button
                type="button"
                onClick={() => setCodeImportMode('component')}
                className="w-full py-1.5 rounded-lg bg-gradient-to-r from-cyan-500/20 to-violet-600/25 hover:from-cyan-500/35 hover:to-violet-600/40 border border-cyan-400/40 text-cyan-100 text-[10.5px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition"
              >
                <Code2 className="w-3.5 h-3.5 text-cyan-300" />
                CODE COMPONENTS (Create / Import)
              </button>
              {/* Collapsible Original Studio Kits (CLOSED by default) */}
              <div className="rounded-lg bg-[#0D1325] border border-[#1E2945] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowStudioKits((prev) => !prev)}
                  className="w-full px-2.5 py-2 flex items-center justify-between text-[10.5px] font-bold text-slate-200 hover:bg-white/5 transition cursor-pointer"
                >
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-violet-300" />
                    <span>Original Studio Kits ({ORIGINAL_COMPONENT_FAMILIES.length})</span>
                  </span>
                  {showStudioKits ? (
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                  )}
                </button>
                {showStudioKits && (
                  <div className="px-2 pb-2 pt-1 border-t border-white/5 space-y-1.5">
                    <div className="flex flex-wrap gap-1">
                      {([
                        ['all', 'All'],
                        ['creative-studio', 'Design'],
                        ['dev-pro', 'Dev'],
                        ['animation-pro', 'Anim'],
                      ] as const).map(([fid, lbl]) => (
                        <button
                          key={fid}
                          type="button"
                          onClick={() => setStudioFamilyFilter(fid)}
                          className={`px-1.5 py-0.5 rounded text-[8.5px] cursor-pointer ${
                            studioFamilyFilter === fid ? 'bg-violet-600 text-white' : 'bg-white/5 text-slate-400 hover:text-white'
                          }`}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                    <div className="grid grid-cols-2 gap-1 pr-0.5">
                      {ORIGINAL_COMPONENT_FAMILIES.filter((c) => studioFamilyFilter === 'all' || c.family === studioFamilyFilter).map((entry) => (
                        <button
                          key={entry.id}
                          type="button"
                          draggable
                          onDragStart={(e) => {
                            try {
                              e.dataTransfer.setData('application/designx-custom-element', JSON.stringify(entry.buildElement()));
                              e.dataTransfer.effectAllowed = 'copy';
                            } catch {
                              // fallback
                            }
                          }}
                          onClick={() => {
                            const el = entry.buildElement();
                            if (onInsertCustomElements) {
                              onInsertCustomElements([el], entry.name);
                            } else {
                              onAddElement('code-element', el);
                            }
                            onNotify(`Added "${entry.name}" (${entry.familyLabel})`);
                          }}
                          className="text-left p-1.5 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-slate-800 hover:border-cyan-400/50 transition cursor-grab active:cursor-grabbing"
                          title={`${entry.description} (Click or drag onto canvas)`}
                        >
                          <div className="flex items-center justify-between gap-1 mb-0.5">
                            <span className="text-[8px] font-mono px-1 rounded" style={{ background: `${entry.accentColor}28`, color: entry.accentColor }}>
                              {entry.badge}
                            </span>
                          </div>
                          <div className="text-[9.5px] font-semibold text-slate-100 truncate">{entry.name}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <div className="grid grid-cols-4 gap-1 p-1 rounded-lg bg-[#11172A] border border-[#1B233D]">
                {(
                  [
                    { id: 'canva', label: 'Canva' },
                    { id: 'figma', label: 'Figma' },
                    { id: 'openbb', label: 'OpenBB' },
                    { id: 'import', label: 'Import' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setUiKit(tab.id);
                      setKitCategory('all');
                      setKitShowLimit(48);
                    }}
                    className={`py-1.5 rounded-md text-[10px] font-semibold transition-colors cursor-pointer ${
                      uiKit === tab.id
                        ? tab.id === 'openbb'
                          ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/45'
                          : tab.id === 'import'
                            ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/45'
                            : 'bg-violet-600/30 text-violet-200 border border-violet-500/40'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {uiKit !== 'import' && (
                <div className="flex flex-wrap gap-1">
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'basic', label: 'Basics' },
                      { id: 'shapes', label: 'Shapes' },
                      { id: 'media', label: 'Media' },
                      { id: 'cards', label: 'Cards' },
                      { id: 'form', label: 'Forms' },
                      { id: 'navigation', label: 'Nav' },
                      { id: 'charts', label: 'Charts' },
                      { id: 'layout', label: 'Layout' },
                    ] as const
                  )
                    .filter((c) => c.id === 'all' || (expandedCounts[c.id] || 0) > 0)
                    .map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          setKitCategory(c.id);
                          setKitShowLimit(48);
                        }}
                        className={`px-1.5 py-0.5 rounded text-[9px] font-semibold transition-colors cursor-pointer ${
                          kitCategory === c.id
                            ? 'bg-cyan-500/25 text-cyan-100 border border-cyan-400/45'
                            : 'bg-[#11172A] text-slate-400 hover:text-white border border-white/5'
                        }`}
                      >
                        {c.label} ({expandedCounts[c.id] || 0})
                      </button>
                    ))}
                </div>
              )}
            </div>

            {uiKit === 'import' ? (
              <div
                className="p-3 space-y-3 relative"
                onClick={() => setLibCtxMenu(null)}
              >
                <input
                  ref={customLibInputRef}
                  type="file"
                  multiple
                  accept=".json,.svg,.png,.jpg,.jpeg,.webp,.gif,.mp4,.webm,.mp3,.wav,.html,.htm,.jsx,.tsx"
                  onChange={async (e) => {
                    const files = e.target.files;
                    if (!files?.length) return;
                    const next = await importFilesToCustomLibrary(files, importSourceApp);
                    setCustomLibItems(next);
                    onNotify(`Imported ${files.length} item(s) into ${importSourceApp} library`);
                    e.target.value = '';
                  }}
                  className="hidden"
                />

                <div className="p-2.5 rounded-xl bg-[#10182E] border border-emerald-500/35 space-y-2">
                  <div className="text-[11px] font-bold text-white">VN / CapCut / Custom Library</div>
                  <div className="flex flex-wrap gap-1">
                    {(['VN', 'CapCut', 'Canva', 'Figma', 'Custom'] as const).map((src) => (
                      <button
                        key={src}
                        type="button"
                        onClick={() => setImportSourceApp(src)}
                        className={`px-2 py-0.5 rounded text-[9px] font-semibold cursor-pointer ${
                          importSourceApp === src
                            ? 'bg-emerald-500/30 text-emerald-100 border border-emerald-400/50'
                            : 'bg-[#090E1A] text-slate-400 hover:text-white border border-white/10'
                        }`}
                      >
                        {src}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => customLibInputRef.current?.click()}
                    className="w-full py-2 px-3 rounded-lg bg-emerald-600/85 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Import {importSourceApp} Components / Stickers</span>
                  </button>
                  <p className="text-[9px] text-slate-400">
                    Supports JSON packs, SVG, PNG/GIF/WebP, MP4, MP3, HTML &amp; JSX. Right-click any item to Rename or Delete.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {customLibItems
                    .filter((item) => !search.trim() || item.name.toLowerCase().includes(search.toLowerCase()) || item.sourceApp.toLowerCase().includes(search.toLowerCase()))
                    .map((item) => (
                      <div
                        key={item.id}
                        draggable
                        onDragStart={(e) => {
                          try {
                            const converted = libraryItemToCanvasElement(item);
                            e.dataTransfer.setData(
                              'application/designx-custom-element',
                              JSON.stringify({ type: converted.type, ...converted.overrides })
                            );
                            e.dataTransfer.effectAllowed = 'copy';
                          } catch {
                            // ignore
                          }
                        }}
                        onContextMenu={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setLibCtxMenu({ x: e.clientX, y: e.clientY, item });
                        }}
                        className="rounded-xl bg-[#11172A] hover:bg-[#182240] border border-[#1E2744] hover:border-emerald-400/50 p-2 flex flex-col gap-1.5 cursor-grab active:cursor-grabbing group transition-all"
                        onClick={() => {
                          if (renamingLibId === item.id) return;
                          const converted = libraryItemToCanvasElement(item);
                          onAddElement(converted.type, converted.overrides);
                          onNotify(`Added "${item.name}" to canvas`);
                        }}
                        title={`${item.name} (${item.sourceApp}) — Click or drag onto canvas · Right-click to rename/delete`}
                      >
                        <div className="h-14 rounded-lg bg-[#080C18] border border-white/5 flex items-center justify-center overflow-hidden p-1">
                          {item.dataUrl && item.kind === 'image' ? (
                            <img src={item.dataUrl} alt={item.name} className="w-full h-full object-contain" />
                          ) : item.svgMarkup ? (
                            <div
                              className="w-full h-full flex items-center justify-center [&>svg]:max-w-full [&>svg]:max-h-full"
                              dangerouslySetInnerHTML={{
                                __html: DOMPurify.sanitize(item.svgMarkup, { USE_PROFILES: { svg: true } }),
                              }}
                            />
                          ) : (
                            <span className="text-[10px] font-bold text-emerald-300">{item.kind.toUpperCase()}</span>
                          )}
                        </div>
                        {renamingLibId === item.id ? (
                          <input
                            autoFocus
                            value={renamingLibVal}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => setRenamingLibVal(e.target.value)}
                            onBlur={() => {
                              setCustomLibItems(renameCustomLibraryItem(item.id, renamingLibVal));
                              setRenamingLibId(null);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                setCustomLibItems(renameCustomLibraryItem(item.id, renamingLibVal));
                                setRenamingLibId(null);
                              }
                              if (e.key === 'Escape') setRenamingLibId(null);
                            }}
                            className="px-1.5 py-0.5 rounded bg-[#080C18] border border-emerald-400 text-[10px] text-white outline-none"
                          />
                        ) : (
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[10px] text-slate-200 truncate font-medium">{item.name}</span>
                            <span className="text-[8px] font-bold px-1 py-0.5 rounded bg-emerald-500/15 text-emerald-300 shrink-0">
                              {item.sourceApp}
                            </span>
                          </div>
                        )}
                      </div>
                    ))}
                </div>

                {libCtxMenu && (
                  <div
                    style={{ position: 'fixed', left: Math.min(window.innerWidth - 150, libCtxMenu.x), top: Math.min(window.innerHeight - 90, libCtxMenu.y), zIndex: 9999 }}
                    onClick={(e) => e.stopPropagation()}
                    className="w-36 rounded-lg bg-[#0D1428] border border-[#2A3864] shadow-2xl p-1 space-y-0.5"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setRenamingLibId(libCtxMenu.item.id);
                        setRenamingLibVal(libCtxMenu.item.name);
                        setLibCtxMenu(null);
                      }}
                      className="w-full px-2.5 py-1.5 rounded text-left text-[11px] text-slate-200 hover:bg-white/10"
                    >
                      Rename
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCustomLibItems(deleteCustomLibraryItem(libCtxMenu.item.id));
                        onNotify(`Deleted "${libCtxMenu.item.name}"`);
                        setLibCtxMenu(null);
                      }}
                      className="w-full px-2.5 py-1.5 rounded text-left text-[11px] text-rose-300 hover:bg-rose-500/20"
                    >
                      Delete
                    </button>
                  </div>
                )}

                {/* 120+ Open-Source Social Media & UI Components */}
                {(() => {
                  const q = search.trim().toLowerCase();
                  const filteredSocial = OPEN_SOURCE_SOCIAL_COMPONENTS.filter((c) => {
                    if (osSocialCategory !== 'All' && c.category !== osSocialCategory) return false;
                    if (!q) return true;
                    return (
                      c.name.toLowerCase().includes(q) ||
                      c.category.toLowerCase().includes(q) ||
                      c.source.toLowerCase().includes(q) ||
                      c.tags.some((t) => t.includes(q))
                    );
                  });
                  return (
                    <div className="pt-2 border-t border-white/10 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-cyan-200">
                          Open-Source Social &amp; UI ({OPEN_SOURCE_SOCIAL_COMPONENTS.length})
                        </span>
                        <span className="text-[9.5px] text-emerald-300 font-semibold">MIT / CC0</span>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {(['All', ...SOCIAL_COMPONENT_CATEGORIES] as const).map((cat) => (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => {
                              setOsSocialCategory(cat);
                              setOsSocialLimit(36);
                            }}
                            className={`px-1.5 py-0.5 rounded text-[8.5px] font-semibold cursor-pointer transition ${
                              osSocialCategory === cat
                                ? 'bg-violet-600 text-white'
                                : 'bg-[#11172A] text-slate-400 hover:text-white border border-white/5'
                            }`}
                          >
                            {cat}
                          </button>
                        ))}
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {filteredSocial.slice(0, osSocialLimit).map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            draggable
                            onDragStart={(e) => {
                              try {
                                e.dataTransfer.setData('application/designx-custom-element', JSON.stringify(item.buildElement()));
                                e.dataTransfer.effectAllowed = 'copy';
                              } catch {
                                // ignore
                              }
                            }}
                            onClick={() => {
                              const el = item.buildElement();
                              if (onInsertCustomElements) {
                                onInsertCustomElements([el], item.name);
                              } else {
                                onAddElement('code-element', el);
                              }
                              onNotify(`Added "${item.name}" (${item.source} · ${item.license})`);
                            }}
                            title={`${item.description} (Click or drag onto canvas)`}
                            className="text-left p-2 rounded-xl bg-[#11172A] hover:bg-[#192342] border border-[#1E2744] hover:border-cyan-400/55 transition cursor-grab active:cursor-grabbing group"
                          >
                            <div className="flex items-center justify-between gap-1 mb-1">
                              <span
                                className="text-[7.5px] font-mono font-bold px-1.5 py-0.5 rounded"
                                style={{ background: `${item.accentColor}28`, color: item.accentColor }}
                              >
                                {item.badge}
                              </span>
                              <span className="text-[7.5px] text-slate-500">{item.license}</span>
                            </div>
                            <div className="text-[10px] font-semibold text-slate-100 group-hover:text-white leading-tight line-clamp-2">
                              {item.name}
                            </div>
                            <div className="text-[8px] text-slate-400 mt-0.5 truncate">{item.source}</div>
                          </button>
                        ))}
                      </div>
                      {filteredSocial.length > osSocialLimit && (
                        <button
                          type="button"
                          onClick={() => setOsSocialLimit((n) => n + 36)}
                          className="w-full py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-semibold text-cyan-200 cursor-pointer"
                        >
                          Show more ({filteredSocial.length - osSocialLimit} remaining)
                        </button>
                      )}
                      {filteredSocial.length === 0 && (
                        <div className="text-center py-4 text-[10px] text-slate-500">
                          No matching social components.
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            ) : (
              <div className="p-3 space-y-4">
                {/* Core starter items with unique icons */}
                {kitCategory === 'all' &&
                  (Object.keys(groupedCatalog) as ElementCategory[]).map((cat) => {
                    const items = groupedCatalog[cat];
                    if (!items.length) return null;
                    return (
                      <div key={`core_${cat}`}>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-[11px] font-semibold text-slate-200">
                            {categoryTitles[cat]} · Featured
                          </span>
                          <span className="text-[10px] text-slate-500 tabular-nums">{items.length}</span>
                        </div>
                        <div className="grid grid-cols-3 gap-1.5">
                          {items.map((item) => (
                            <button
                              key={`${item.type}_${item.label}`}
                              type="button"
                              draggable
                              onDragStart={(e) => {
                                e.dataTransfer.setData('application/designx-element', item.type);
                                if (item.overrides) {
                                  e.dataTransfer.setData(
                                    'application/designx-custom-element',
                                    JSON.stringify({ type: item.type, name: item.label, ...item.overrides })
                                  );
                                }
                                e.dataTransfer.effectAllowed = 'copy';
                              }}
                              onClick={() => onAddElement(item.type, item.overrides)}
                              title={`Click or drag ${item.label} onto canvas`}
                              className="group p-2 rounded-xl bg-[#11172A] hover:bg-[#17203B] border border-[#1E2744] hover:border-violet-500/50 flex flex-col items-center justify-center gap-1 transition-all cursor-grab active:cursor-grabbing"
                            >
                              <div className="w-7 h-7 rounded-lg bg-[#0B1020] border border-white/5 flex items-center justify-center text-cyan-300 group-hover:text-violet-300 transition-colors">
                                {renderComponentIcon(item.type, item.label, undefined, 'w-4 h-4')}
                              </div>
                              <span className="text-[10px] text-slate-300 group-hover:text-white truncate max-w-full">
                                {item.label}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}

                {/* Expanded 50+ / 100+ UI Kit Catalog */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[11px] font-semibold text-cyan-200">
                      {uiKit.toUpperCase()} {kitCategory === 'all' ? 'Full Library' : kitCategory.toUpperCase()}
                    </span>
                    <span className="text-[10px] text-cyan-400 tabular-nums">{filteredExpandedItems.length}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {filteredExpandedItems.slice(0, kitShowLimit).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData('application/designx-element', item.type);
                          if (item.overrides) {
                            e.dataTransfer.setData(
                              'application/designx-custom-element',
                              JSON.stringify({ type: item.type, name: item.label, ...item.overrides })
                            );
                          }
                          e.dataTransfer.effectAllowed = 'copy';
                        }}
                        onClick={() => onAddElement(item.type, item.overrides)}
                        title={`Insert ${item.label}`}
                        className="group p-2 rounded-xl bg-[#11172A] hover:bg-[#17203B] border border-[#1E2744] hover:border-cyan-400/50 flex flex-col items-center justify-center gap-1 transition-all cursor-pointer"
                      >
                        <div
                          className="w-7 h-7 rounded-lg bg-[#0B1020] border border-white/5 flex items-center justify-center transition-colors"
                          style={{ color: item.accentColor }}
                        >
                          {renderComponentIcon(item.type, item.label, item.previewPath, 'w-4 h-4', item.strokeOnly)}
                        </div>
                        <span className="text-[9px] text-slate-300 group-hover:text-white truncate max-w-full">
                          {item.label}
                        </span>
                      </button>
                    ))}
                  </div>
                  {filteredExpandedItems.length > kitShowLimit && (
                    <button
                      type="button"
                      onClick={() => setKitShowLimit((n) => n + 60)}
                      className="mt-2.5 w-full py-1.5 rounded-lg bg-white/6 hover:bg-white/12 border border-white/10 text-[10px] font-semibold text-cyan-200 cursor-pointer"
                    >
                      Show more ({filteredExpandedItems.length - kitShowLimit} remaining)
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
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
            <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3">
              {/* CODE TEMPLATES Button */}
              <button
                type="button"
                onClick={() => setCodeImportMode('template')}
                className="w-full py-1.5 rounded-lg bg-gradient-to-r from-emerald-500/20 to-cyan-500/25 hover:from-emerald-500/35 hover:to-cyan-500/40 border border-emerald-400/40 text-emerald-100 text-[10.5px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition"
              >
                <Code2 className="w-3.5 h-3.5 text-emerald-300" />
                CODE TEMPLATES (Analyze & Convert)
              </button>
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

                  <div className="px-2 py-1.5 rounded-lg bg-cyan-500/10 border border-cyan-400/25 text-[10px] text-cyan-200 flex items-center justify-between gap-2">
                    <span>Drag any card onto an element or frame</span>
                    <span className="px-1.5 py-0.5 rounded bg-black/40 font-mono text-[9px] text-violet-200 shrink-0">
                      Ctrl+Alt+Click
                    </span>
                  </div>

                  {/* Themes Grid (including 18 Glassmorphism themes) */}
                  <div className="grid grid-cols-2 gap-2">
                    {filteredThemes.map((t) => (
                      <div
                        key={t.id}
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData('application/designx-template-theme', JSON.stringify(t));
                          e.dataTransfer.effectAllowed = 'copy';
                        }}
                        title="Click or Ctrl+Alt+Click to transform design · Drag onto element/frame"
                        className="rounded-xl overflow-hidden bg-[#11172A] border border-[#1F2947] hover:border-cyan-400/60 transition-all group relative cursor-grab active:cursor-grabbing"
                      >
                        <button
                          type="button"
                          onClick={(e) => {
                            triggerThemeApply(t);
                            if (e.ctrlKey && e.altKey) {
                              onNotify(`Ctrl+Alt transformed design to "${t.name}"!`);
                            }
                          }}
                          className="w-full text-left cursor-pointer"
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
                            className="absolute top-1 right-1 p-0.5 rounded bg-black/60 text-slate-300 hover:text-rose-400 opacity-0 group-hover:opacity-100 transition-all duration-200 active:scale-50"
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
                    ).map((tpl, tplIdx) => {
                      const glassPool = THEME_CATALOG.filter((th) => th.glassmorphism);
                      const fallbackTheme =
                        tpl.styleTag === 'Glassmorphism'
                          ? glassPool[tplIdx % Math.max(1, glassPool.length)] || THEME_CATALOG[0]
                          : THEME_CATALOG.find((th) =>
                              th.category.toLowerCase().includes(tpl.styleTag.split(' ')[0].toLowerCase())
                            ) || glassPool[0] || THEME_CATALOG[0];
                      return (
                      <button
                        key={tpl.key}
                        type="button"
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData(
                            'application/designx-template-theme',
                            JSON.stringify({ ...fallbackTheme, name: tpl.title })
                          );
                          e.dataTransfer.setData(
                            'application/designx-layout-template',
                            JSON.stringify({ key: tpl.key, title: tpl.title })
                          );
                          e.dataTransfer.effectAllowed = 'copy';
                        }}
                        onClick={(e) => {
                          if (e.ctrlKey && e.altKey && onApplyThemePreset) {
                            onApplyThemePreset({ ...fallbackTheme, name: tpl.title });
                            onNotify(`Ctrl+Alt transformed design using "${tpl.title}" style!`);
                          } else {
                            onApplyTemplate(tpl.key);
                          }
                        }}
                        title="Click to load layout · Drag onto element/frame or Ctrl+Alt+Click to transform current design"
                        className="w-full text-left rounded-xl overflow-hidden bg-[#11172A] border border-[#1F2947] hover:border-violet-500/60 transition-all group cursor-grab active:cursor-grabbing"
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
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          );
        })()}

        {activeTab === 'text' && (() => {
          const selFrame = page.frames.find((f) => f.id === selectedFrameId) || page.frames[0] || null;
          const selEl = selFrame?.elements.find((e) => e.id === selectedElementId) || null;
          return (
            <TextStudioPanel
              selectedFrame={selFrame}
              selectedElement={selEl}
              onAddTextPreset={(payload) => {
                if (onAddTextPreset) {
                  onAddTextPreset(payload);
                } else {
                  onAddElement('text');
                }
              }}
              onUpdateElement={onUpdateElement}
              onReorderElementZ={(fId, eId, dir) => {
                if (onReorderElementZ) {
                  onReorderElementZ(fId, eId, dir);
                } else {
                  onMoveLayer(fId, eId, dir === 'front' || dir === 'forward' ? 'up' : 'down');
                }
              }}
              onNotify={onNotify}
            />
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
            <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3">
              {/* CODE ELEMENTS Button */}
              <button
                type="button"
                onClick={() => setCodeImportMode('element')}
                className="w-full py-1.5 rounded-lg bg-gradient-to-r from-pink-500/20 to-violet-600/25 hover:from-pink-500/35 hover:to-violet-600/40 border border-pink-400/40 text-pink-100 text-[10.5px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition"
              >
                <Code2 className="w-3.5 h-3.5 text-pink-300" />
                CODE ELEMENTS (HTML / CSS / JS / JSX)
              </button>
              {/* Sub-tabs inside Elements (8 libraries: Shapes, Arrows, UI & FX, Social, Colors, Live Glow, Frames, 3D Studio) */}
              <div className="grid grid-cols-4 gap-1 p-1 rounded-lg bg-[#11172A] border border-[#1B233D]">
                {(
                  [
                    { id: 'shapes', label: 'Shapes', activeCls: 'bg-violet-600/35 text-white border border-violet-500/45' },
                    { id: 'arrows', label: 'Arrows', activeCls: 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/45' },
                    { id: 'creativity', label: 'UI & FX', activeCls: 'bg-pink-500/25 text-pink-200 border border-pink-400/45' },
                    { id: 'social', label: 'Social', activeCls: 'bg-sky-500/25 text-sky-200 border border-sky-400/45' },
                    { id: 'colors', label: 'Colors', activeCls: 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/45' },
                    { id: 'glow', label: 'Glow', activeCls: 'bg-amber-500/25 text-amber-100 border border-amber-400/45' },
                    { id: 'frames', label: 'Frames', activeCls: 'bg-indigo-500/30 text-indigo-100 border border-indigo-400/50' },
                    { id: 'model3d', label: '3D Studio', activeCls: 'bg-teal-500/30 text-teal-100 border border-teal-400/50' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setElementsSection(t.id)}
                    className={`py-1 px-1 rounded-md text-[9.5px] font-semibold truncate cursor-pointer ${
                      elementsSection === t.id ? t.activeCls : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {elementsSection === 'model3d' && (
                <div className="space-y-3">
                  <div className="text-[11px] font-bold text-cyan-200">
                    Interactive 3D Components (Three.js)
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {([
                      { shape: 'torus-knot', label: 'Torus Knot', color: '#8B5CF6', emissive: '#22D3EE' },
                      { shape: 'cube', label: 'Neon Cube', color: '#3B82F6', emissive: '#8B5CF6' },
                      { shape: 'sphere', label: 'Crystal Orb', color: '#06B6D4', emissive: '#EC4899' },
                      { shape: 'pyramid', label: 'Glass Pyramid', color: '#A855F7', emissive: '#38BDF8' },
                      { shape: 'cylinder', label: 'Metal Pillar', color: '#64748B', emissive: '#22D3EE' },
                      { shape: 'ring', label: 'Holo Ring', color: '#EC4899', emissive: '#8B5CF6' },
                      { shape: 'icosahedron', label: 'Crystal Gem', color: '#10B981', emissive: '#38BDF8' },
                      { shape: 'laptop', label: '3D Laptop', color: '#334155', emissive: '#22D3EE' },
                      { shape: 'phone', label: '3D Phone', color: '#1E293B', emissive: '#A855F7' },
                    ] as const).map((item) => (
                      <button
                        key={item.shape}
                        type="button"
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData(
                            'application/designx-custom-element',
                            JSON.stringify({
                              type: 'model3d',
                              name: item.label,
                              width: 260,
                              height: 260,
                              props: {
                                model3dShape: item.shape,
                                model3dColor: item.color,
                                model3dEmissive: item.emissive,
                                model3dAutoRotate: true,
                                model3dLightPreset: 'neon',
                                model3dMetalness: 0.65,
                                model3dRoughness: 0.22,
                              },
                            })
                          );
                          e.dataTransfer.effectAllowed = 'copy';
                        }}
                        onClick={() =>
                          onAddElement('model3d', {
                            name: item.label,
                            width: 260,
                            height: 260,
                            props: {
                              model3dShape: item.shape,
                              model3dColor: item.color,
                              model3dEmissive: item.emissive,
                              model3dAutoRotate: true,
                              model3dLightPreset: 'neon',
                              model3dMetalness: 0.65,
                              model3dRoughness: 0.22,
                            },
                          })
                        }
                        className="p-2.5 rounded-xl bg-[#11172A] hover:bg-[#192340] border border-[#1E2744] hover:border-cyan-400/50 text-left flex flex-col gap-1 cursor-grab active:cursor-grabbing"
                      >
                        <div className="flex items-center justify-between">
                          <Box className="w-4 h-4" style={{ color: item.emissive }} />
                          <span className="text-[9px] text-slate-500 uppercase">WebGL</span>
                        </div>
                        <div className="text-[11px] font-bold text-white truncate">{item.label}</div>
                        <div className="text-[9px] text-slate-400">Click or drag to canvas</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {elementsSection === 'frames' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-1">
                    {([{ id: 'all', label: 'All' }, ...ADVANCED_FRAME_CATEGORIES] as const).map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setFrameLibCat(cat.id)}
                        className={`px-2 py-1 rounded text-[10px] font-semibold border ${
                          frameLibCat === cat.id
                            ? 'bg-indigo-500/30 border-indigo-400 text-indigo-100'
                            : 'bg-[#11172A] border-[#1E2744] text-slate-400 hover:text-white'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>

                  {/* Clip Square Frame Box (Clips animated objects outside its boundaries) */}
                  <button
                    type="button"
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData(
                        'application/designx-custom-element',
                        JSON.stringify({
                          type: 'rectangle',
                          name: 'Clip Box Frame',
                          width: 240,
                          height: 240,
                          style: {
                            fillType: 'solid',
                            backgroundColor: 'rgba(15, 23, 42, 0.35)',
                            borderColor: '#22D3EE',
                            borderWidth: 2,
                            borderStyle: 'dashed',
                            borderRadius: 16,
                          },
                          props: { clipChildren: true },
                        })
                      );
                    }}
                    onClick={() => {
                      onAddElement('rectangle', {
                        name: 'Clip Box Frame',
                        width: 240,
                        height: 240,
                        style: {
                          ...createDefaultStyle(),
                          fillType: 'solid',
                          backgroundColor: 'rgba(15, 23, 42, 0.35)',
                          borderColor: '#22D3EE',
                          borderWidth: 2,
                          borderStyle: 'dashed',
                          borderRadius: 16,
                        },
                        props: { clipChildren: true },
                      });
                      onNotify('Added Clip Box Frame — objects animated outside this box hide & loop cleanly');
                    }}
                    className="w-full p-2.5 rounded-xl bg-gradient-to-r from-cyan-500/20 to-indigo-600/20 hover:from-cyan-500/30 hover:to-indigo-600/30 border border-cyan-400/40 text-left cursor-grab active:cursor-grabbing"
                  >
                    <div className="text-[11px] font-bold text-cyan-200">
                      + Clip Square Frame Box (Motion Boundary)
                    </div>
                    <div className="text-[9.5px] text-slate-400 mt-0.5">
                      Drag onto canvas: objects moving outside this box automatically hide &amp; loop
                    </div>
                  </button>

                  {/* Custom Frame Size Builder */}
                  <div className="p-2.5 rounded-xl bg-[#10172B] border border-[#223059] space-y-2">
                    <div className="text-[10.5px] font-bold text-indigo-200">Custom Aspect Frame</div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={120}
                        max={4000}
                        value={customFrameW}
                        onChange={(e) => setCustomFrameW(Number(e.target.value))}
                        className="w-full px-2 py-1 rounded bg-[#080C17] border border-[#223059] text-[11px] text-white outline-none"
                      />
                      <span className="text-slate-500 text-xs">×</span>
                      <input
                        type="number"
                        min={120}
                        max={4000}
                        value={customFrameH}
                        onChange={(e) => setCustomFrameH(Number(e.target.value))}
                        className="w-full px-2 py-1 rounded bg-[#080C17] border border-[#223059] text-[11px] text-white outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const newFrame: DesignFrame = {
                            id: uid('frm'),
                            name: `Custom ${customFrameW}×${customFrameH}`,
                            device: 'custom',
                            x: Math.round(page.frames.length * 80 + 120),
                            y: 120,
                            width: Math.max(120, customFrameW),
                            height: Math.max(120, customFrameH),
                            backgroundType: 'solid',
                            backgroundColor: '#0B1020',
                            gradient: 'linear-gradient(150deg, #0B1020 0%, #151C36 100%)',
                            backgroundBlur: 0,
                            backgroundOpacity: 1,
                            overlayColor: '#000000',
                            overlayOpacity: 0,
                            animatedBackground: false,
                            clipContent: true,
                            locked: false,
                            borderRadius: 16,
                            elements: [],
                            autoLayout: {
                              enabled: false,
                              mode: 'flex-col',
                              gap: 16,
                              paddingX: 24,
                              paddingY: 24,
                              align: 'stretch',
                              justify: 'start',
                            },
                          };
                          if (onInsertTemplateFrames) {
                            onInsertTemplateFrames([newFrame], '', newFrame.name);
                          }
                          onNotify(`Added Custom Frame (${newFrame.width}×${newFrame.height})`);
                        }}
                        className="px-2.5 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-bold shrink-0"
                      >
                        Add
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    {ADVANCED_FRAMES_CATALOG.filter(
                      (f) => frameLibCat === 'all' || f.category === frameLibCat
                    ).map((fp) => (
                      <button
                        key={fp.id}
                        type="button"
                        onClick={() => {
                          if (fp.templateKey && !fp.autoLayout) {
                            onApplyTemplate(fp.templateKey);
                            onNotify(`Loaded "${fp.name}" website frame`);
                            return;
                          }
                          const isGrad = Boolean(fp.background?.includes('gradient'));
                          const newFrame: DesignFrame = {
                            id: uid('frm'),
                            name: fp.name,
                            device: fp.device,
                            x: Math.round(page.frames.length * 100 + 80),
                            y: 100,
                            width: fp.width,
                            height: fp.height,
                            backgroundType: isGrad ? 'gradient' : 'solid',
                            backgroundColor: isGrad ? '#0B1020' : fp.background || '#0B1020',
                            gradient: isGrad ? fp.background || '' : 'linear-gradient(150deg, #0B1020 0%, #161F3D 100%)',
                            backgroundBlur: 0,
                            backgroundOpacity: 1,
                            overlayColor: '#000000',
                            overlayOpacity: 0,
                            animatedBackground: false,
                            clipContent: fp.clipContent ?? true,
                            locked: false,
                            borderRadius: 16,
                            elements: [],
                            autoLayout: {
                              enabled: fp.autoLayout?.enabled ?? false,
                              mode: fp.autoLayout?.mode ?? 'flex-col',
                              gap: fp.autoLayout?.gap ?? 16,
                              paddingX: fp.autoLayout?.paddingX ?? 24,
                              paddingY: fp.autoLayout?.paddingY ?? 24,
                              gridColumns: fp.autoLayout?.gridColumns,
                              align: 'stretch',
                              justify: 'start',
                            },
                          };
                          if (onInsertTemplateFrames) {
                            onInsertTemplateFrames([newFrame], '', fp.name);
                          }
                          onNotify(`Added frame "${fp.name}" (${fp.width}×${fp.height})`);
                        }}
                        className="w-full p-2.5 rounded-xl bg-[#11172A] hover:bg-[#192340] border border-[#1E2744] hover:border-indigo-400/50 text-left flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-[11px] font-bold text-white truncate">{fp.name}</div>
                          <div className="text-[9.5px] text-slate-400 truncate">{fp.description}</div>
                        </div>
                        <span className="px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-200 text-[9px] font-mono shrink-0">
                          {fp.width}×{fp.height}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {(elementsSection === 'shapes' || elementsSection === 'arrows' || elementsSection === 'creativity') && (() => {
                const sourceList =
                  elementsSection === 'shapes'
                    ? EXTENDED_SHAPES_CATALOG
                    : elementsSection === 'arrows'
                      ? EXTENDED_ARROWS_COUNTS_CATALOG
                      : EXTENDED_CREATIVITY_UI_CATALOG;
                const eq = elementsSearch.trim().toLowerCase();
                const filtered = sourceList.filter(
                  (it) => !eq || it.label.toLowerCase().includes(eq) || it.subGroup.toLowerCase().includes(eq)
                );
                const subGroups = Array.from(new Set(filtered.map((it) => it.subGroup)));
                const buildExtPayload = (item: (typeof sourceList)[number]): Partial<DesignElement> => {
                  const isCssOutlineBox =
                    item.id === 'shp_sq_outline' ||
                    item.id === 'shp_rsq_outline' ||
                    item.id === 'shp_sq_dashed' ||
                    item.id === 'shp_pill_outline';
                  if (isCssOutlineBox) {
                    const radius = item.id === 'shp_pill_outline' ? 999 : item.id === 'shp_rsq_outline' ? 16 : 0;
                    return {
                      type: item.type,
                      name: item.label,
                      width: item.width || 160,
                      height: item.height || 120,
                      style: createDefaultStyle({
                        fillType: 'none',
                        backgroundColor: 'transparent',
                        borderWidth: 2.5,
                        borderColor: item.defaultColor,
                        borderStyle: item.id === 'shp_sq_dashed' ? 'dashed' : 'solid',
                        borderRadius: radius,
                        useIndividualRadius: false,
                        corners: { tl: radius, tr: radius, bl: radius, br: radius },
                        color: '#FFFFFF',
                      }),
                      props: {},
                    };
                  }
                  return {
                    type: item.type,
                    name: item.label,
                    width: item.width || 104,
                    height: item.height || 104,
                    style: createDefaultStyle({
                      fillType: 'none',
                      backgroundColor: 'transparent',
                      shapeFillType: item.strokeOnly ? 'none' : 'solid',
                      shapeColor: item.defaultColor,
                      shapeStrokeColor: item.strokeOnly ? item.defaultColor : '#FFFFFF',
                      shapeStrokeWidth: item.strokeOnly ? 2.5 : 0,
                      shapeOpacity: 1,
                      borderWidth: 0,
                      color: '#FFFFFF',
                    }),
                    props: {
                      customShapePath: item.path,
                      customShapeViewBox: '0 0 24 24',
                      customShapeStrokeOnly: item.strokeOnly,
                      badgeCount: item.badgeCount,
                      text: item.badgeCount || '',
                    },
                  };
                };
                const insertExtItem = (item: (typeof sourceList)[number]) => {
                  onAddElement(item.type, buildExtPayload(item));
                };

                return (
                  <div className="space-y-3">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        value={elementsSearch}
                        onChange={(e) => setElementsSearch(e.target.value)}
                        placeholder={`Search ${sourceList.length} items...`}
                        className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-[#11172A] border border-[#1E2744] text-[11px] text-white placeholder:text-slate-500 outline-none focus:border-cyan-400"
                      />
                    </div>
                    {subGroups.map((sg) => {
                      const items = filtered.filter((x) => x.subGroup === sg);
                      return (
                        <div key={sg}>
                          <div className="flex items-center justify-between mb-1.5">
                            <h3 className="text-[11px] font-semibold text-white">{sg}</h3>
                            <span className="text-[10px] text-slate-500 tabular-nums">{items.length}</span>
                          </div>
                          <div className="grid grid-cols-4 gap-1.5">
                            {items.map((shape) => (
                              <button
                                key={shape.id}
                                type="button"
                                draggable
                                onDragStart={(e) => {
                                  e.dataTransfer.setData(
                                    'application/designx-custom-element',
                                    JSON.stringify(buildExtPayload(shape))
                                  );
                                  e.dataTransfer.effectAllowed = 'copy';
                                }}
                                onClick={() => insertExtItem(shape)}
                                title={`Click or drag ${shape.label} onto canvas`}
                                className="p-1.5 rounded-xl bg-[#11172A] border border-[#1F2947] hover:border-cyan-400/60 hover:bg-[#17203B] flex flex-col items-center gap-1 transition-all group cursor-grab active:cursor-grabbing"
                              >
                                <div className="relative w-6 h-6 flex items-center justify-center" style={{ color: shape.defaultColor }}>
                                  <svg
                                    viewBox="0 0 24 24"
                                    className="w-5 h-5"
                                    fill={shape.strokeOnly ? 'none' : 'currentColor'}
                                    fillOpacity={shape.strokeOnly ? 0 : 0.85}
                                    stroke={shape.strokeOnly ? 'currentColor' : 'none'}
                                    strokeWidth={shape.strokeOnly ? '2' : '0'}
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                  >
                                    <path d={shape.path} />
                                  </svg>
                                  {shape.badgeCount && (
                                    <span className="absolute inset-0 flex items-center justify-center text-[8px] font-black text-white">
                                      {shape.badgeCount}
                                    </span>
                                  )}
                                </div>
                                <span className="text-[8.5px] text-slate-300 group-hover:text-white truncate max-w-full">
                                  {shape.label}
                                </span>
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })}

                    {elementsSection === 'shapes' && (
                      <div>
                        <h3 className="text-xs font-semibold text-white">Frame Gradients</h3>
                        <div className="grid grid-cols-2 gap-2 mt-2">
                          {GRADIENT_PRESETS.map((g) => (
                            <button
                              key={g.name}
                              type="button"
                              draggable
                              onDragStart={(e) => {
                                e.dataTransfer.setData(
                                  'application/designx-color',
                                  JSON.stringify({ value: g.value, target: 'auto', name: g.name })
                                );
                                e.dataTransfer.effectAllowed = 'copy';
                              }}
                              onClick={() =>
                                onApplyFrameBackground({ backgroundType: 'gradient', gradient: g.value })
                              }
                              title={`${g.name} — Click for Frame BG or drag onto any element/frame`}
                              className="h-11 rounded-xl border border-white/10 hover:border-white/40 relative overflow-hidden text-left p-2 flex items-end cursor-grab active:cursor-grabbing"
                              style={{ background: g.value }}
                            >
                              <span className="text-[10px] font-semibold text-white drop-shadow">{g.name}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              {elementsSection === 'glow' && (() => {
                const rgb = hexToRgb(liveRgbColor);
                const applyGlowPatch = (patch: Partial<ElementStyle>, label: string) => {
                  if (onApplyStylePatch) {
                    onApplyStylePatch(patch);
                    onNotify(`Applied ${label}`);
                  } else if (selectedFrameId && selectedElementId && selectedElementStyle) {
                    onUpdateElement(selectedFrameId, selectedElementId, {
                      style: { ...selectedElementStyle, ...patch },
                    });
                    onNotify(`Applied ${label}`);
                  } else {
                    onNotify('Select an element on canvas to apply glow/effect');
                  }
                };
                return (
                  <div className="space-y-3">
                    {/* Live RGB Color Builder */}
                    <div className="p-2.5 rounded-xl bg-[#10172B] border border-cyan-500/35 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-white">Live Color RGB</span>
                        <span className="text-[10px] font-mono text-cyan-300">{liveRgbColor}</span>
                      </div>
                      {(['r', 'g', 'b'] as const).map((ch) => (
                        <div key={ch} className="flex items-center gap-2 text-[10px]">
                          <span className={`w-3 font-bold uppercase ${ch === 'r' ? 'text-rose-400' : ch === 'g' ? 'text-emerald-400' : 'text-sky-400'}`}>
                            {ch}
                          </span>
                          <input
                            type="range"
                            min={0}
                            max={255}
                            value={rgb[ch]}
                            onChange={(e) => {
                              const next = { ...rgb, [ch]: Number(e.target.value) };
                              const hex = rgbToHex(next.r, next.g, next.b);
                              setLiveRgbColor(hex);
                              if (onApplyCustomColor) onApplyCustomColor(hex);
                            }}
                            className="flex-1 h-1.5 accent-cyan-400 cursor-pointer"
                          />
                          <span className="w-6 text-right font-mono text-slate-400">{rgb[ch]}</span>
                        </div>
                      ))}
                      <div className="grid grid-cols-2 gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() => applyGlowPatch({ liveRgbGlow: true, glowIntensity: 20, liveRgbSpeed: 3.0 }, 'Live RGB Glow')}
                          className="py-1.5 rounded-lg bg-gradient-to-r from-pink-500 via-violet-500 to-cyan-400 text-white text-[10px] font-bold cursor-pointer"
                        >
                          Live RGB ON
                        </button>
                        <button
                          type="button"
                          onClick={() => applyGlowPatch({ liveRgbGlow: false, glowIntensity: 0, outlineGlowIntensity: 0, bgGlowIntensity: 0 }, 'Cleared Glow')}
                          className="py-1.5 rounded-lg bg-white/8 hover:bg-white/15 text-slate-200 text-[10px] font-semibold cursor-pointer"
                        >
                          Clear Glow
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#11172A] border border-[#1B233D]">
                      <button
                        type="button"
                        onClick={() => setGlowTab('glow')}
                        className={`py-1 rounded text-[10px] font-semibold cursor-pointer ${glowTab === 'glow' ? 'bg-amber-500/25 text-amber-100' : 'text-slate-400'}`}
                      >
                        Live Glow ({LIVE_GLOW_EFFECTS.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setGlowTab('effects')}
                        className={`py-1 rounded text-[10px] font-semibold cursor-pointer ${glowTab === 'effects' ? 'bg-violet-500/25 text-violet-100' : 'text-slate-400'}`}
                      >
                        Effects ({VISUAL_EFFECTS_CATALOG.length})
                      </button>
                    </div>

                    {glowTab === 'glow' ? (
                      <div className="grid grid-cols-3 gap-1.5">
                        {LIVE_GLOW_EFFECTS.map((preset) => (
                          <button
                            key={preset.id}
                            type="button"
                            draggable
                            onDragStart={(e) => {
                              const patch = applyLiveGlowToStyle(selectedElementStyle || createDefaultStyle(), preset);
                              e.dataTransfer.setData('application/designx-effect', JSON.stringify({ name: preset.name, patch }));
                              e.dataTransfer.effectAllowed = 'copy';
                            }}
                            onClick={() => applyGlowPatch(applyLiveGlowToStyle(selectedElementStyle || createDefaultStyle(), preset), preset.name)}
                            className="p-1.5 rounded-xl bg-[#11172A] border border-white/10 hover:border-cyan-400/60 flex flex-col items-center gap-1 cursor-grab active:cursor-grabbing"
                            title={`${preset.name} (${preset.category}) · Click or drag onto canvas element`}
                          >
                            <div
                              className={`w-full h-7 rounded-md ${preset.liveRgb ? 'dx-live-rgb-box' : ''}`}
                              style={{ background: preset.previewBg }}
                            />
                            <span className="text-[8.5px] text-slate-200 truncate max-w-full">{preset.name}</span>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="grid grid-cols-3 gap-1.5">
                        {VISUAL_EFFECTS_CATALOG.map((fx) => (
                          <button
                            key={fx.id}
                            type="button"
                            draggable
                            onDragStart={(e) => {
                              const patch = applyVisualEffectToStyle(selectedElementStyle || createDefaultStyle(), fx);
                              e.dataTransfer.setData('application/designx-effect', JSON.stringify({ name: fx.name, patch }));
                              e.dataTransfer.effectAllowed = 'copy';
                            }}
                            onClick={() => applyGlowPatch(applyVisualEffectToStyle(selectedElementStyle || createDefaultStyle(), fx), fx.name)}
                            className="p-1.5 rounded-xl bg-[#11172A] border border-white/10 hover:border-violet-400/60 flex flex-col items-center gap-1 cursor-grab active:cursor-grabbing"
                            title={`${fx.name} (${fx.category}) · Click or drag onto canvas element`}
                          >
                            <div
                              className="w-8 h-6 rounded-md bg-slate-800 border border-white/15"
                              style={{ boxShadow: fx.previewCss }}
                            />
                            <span className="text-[8.5px] text-slate-200 truncate max-w-full">{fx.name}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}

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
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData(
                            'application/designx-custom-element',
                            JSON.stringify({
                              type: 'svg',
                              name: `${icon.name} Icon`,
                              width: 56,
                              height: 56,
                              props: {
                                svgMarkup: buildSocialIconSvgMarkup(icon),
                                iconName: icon.name,
                              },
                            })
                          );
                          e.dataTransfer.effectAllowed = 'copy';
                        }}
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
                        title={`Click or drag ${icon.name} onto canvas`}
                        className="p-2 rounded-xl bg-[#11172A] border border-[#1F2947] hover:border-cyan-400/60 hover:bg-[#17203B] flex flex-col items-center gap-1 transition-all group cursor-grab active:cursor-grabbing"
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
                              draggable
                              onDragStart={(e) => {
                                e.dataTransfer.setData('application/designx-color', JSON.stringify({ value: sc.value, target: 'auto' }));
                                e.dataTransfer.effectAllowed = 'copy';
                              }}
                              onClick={() => handleColorPick(sc.value)}
                              className="flex items-center gap-1.5 min-w-0 flex-1 text-left cursor-grab active:cursor-grabbing"
                              title="Click to apply or drag onto any element"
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
                              draggable
                              onDragStart={(e) => {
                                e.dataTransfer.setData('application/designx-color', JSON.stringify({ value: hex, target: 'auto' }));
                                e.dataTransfer.effectAllowed = 'copy';
                              }}
                              onClick={() => handleColorPick(hex)}
                              title={`${fam.name}: ${hex} (click or drag onto any canvas element)`}
                              className="h-5 rounded border border-white/15 hover:scale-110 hover:border-white transition-transform cursor-grab active:cursor-grabbing"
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

        {activeTab === 'animations' && (() => {
          const selFrame = page.frames.find((f) => f.id === selectedFrameId);
          const selEl = selFrame?.elements.find((e) => e.id === selectedElementId) || null;
          return (
            <div className="flex-1 min-h-0 flex flex-col h-full overflow-hidden">
              <AnimationsLibraryPanel
                selectedElement={selEl}
                onNotify={onNotify}
                onAddAnimationLayer={(preset: AnimationPreset, customLayer?: ElementAnimationLayer) => {
                  if (!selFrame || !selEl) {
                    onNotify('Select or drag onto a canvas element to apply animation');
                    return;
                  }
                  const nextLayer = customLayer || createLayerFromPreset(preset);
                  const existing = selEl.animation.multiAnimations || [];
                  onUpdateElement(selFrame.id, selEl.id, {
                    animation: {
                      ...selEl.animation,
                      multiAnimations: [...existing, nextLayer],
                    },
                  });
                  onNotify(`Added animation "${preset.name}" to ${selEl.name}`);
                }}
                onUpdateAnimationLayers={(layers) => {
                  if (!selFrame || !selEl) return;
                  onUpdateElement(selFrame.id, selEl.id, {
                    animation: {
                      ...selEl.animation,
                      multiAnimations: layers,
                    },
                  });
                }}
              />
            </div>
          );
        })()}

        {activeTab === 'sounds' && (() => {
          const selFrame = page.frames.find((f) => f.id === selectedFrameId);
          const selEl = selFrame?.elements.find((e) => e.id === selectedElementId) || null;
          return (
            <div className="flex-1 min-h-0 flex flex-col h-full overflow-hidden">
              <SoundsLibraryPanel
                selectedElement={selEl}
                onNotify={onNotify}
                onBindSound={(binding: ElementSoundBinding) => {
                  if (!selFrame || !selEl) {
                    onNotify('Select or drag onto a canvas element to bind sound');
                    return;
                  }
                  const existing = selEl.animation.soundBindings || [];
                  onUpdateElement(selFrame.id, selEl.id, {
                    animation: {
                      ...selEl.animation,
                      soundBindings: [...existing, binding],
                    },
                  });
                }}
                onUpdateSoundBindings={(bindings) => {
                  if (!selFrame || !selEl) return;
                  onUpdateElement(selFrame.id, selEl.id, {
                    animation: {
                      ...selEl.animation,
                      soundBindings: bindings,
                    },
                  });
                }}
              />
            </div>
          );
        })()}

        {activeTab === 'collage' && (() => {
          const selFrame = page.frames.find((f) => f.id === selectedFrameId) || page.frames[0];
          return (
            <div className="flex-1 min-h-0 flex flex-col h-full overflow-hidden">
              <CollageStudioPanel
                frameWidth={selFrame?.width || 1280}
                frameHeight={selFrame?.height || 720}
                onInsertCollageToCanvas={(elements, _bgCss, name) => {
                  if (onInsertCustomElements) {
                    onInsertCustomElements(elements, name);
                  } else {
                    elements.forEach((el) => onAddElement(el.type, el));
                  }
                  onNotify(`Inserted "${name}" collage (${elements.length - 1} editable slots)!`);
                }}
              />
            </div>
          );
        })()}

        {activeTab === 'uploads' && (
          <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-4">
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
                    draggable
                    onDragStart={(e) => {
                      const payload =
                        asset.type === 'video'
                          ? { type: 'video', name: asset.name, width: 320, height: 180, props: { videoSrc: asset.url, text: asset.name } }
                          : asset.type === 'audio'
                            ? { type: 'audio', name: asset.name, width: 280, height: 76, props: { audioSrc: asset.url, text: asset.name } }
                            : { type: 'image', name: asset.name, width: 300, height: 220, props: { imageSrc: asset.url, text: asset.name } };
                      e.dataTransfer.setData('application/designx-custom-element', JSON.stringify(payload));
                      e.dataTransfer.effectAllowed = 'copy';
                    }}
                    className="rounded-xl overflow-hidden bg-[#11172A] border border-[#1E2744] flex flex-col cursor-grab active:cursor-grabbing"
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
          <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-4">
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
                  draggable
                  onDragStart={(e) => {
                    const payload = {
                      type: 'image',
                      name: s.name,
                      width: 300,
                      height: 220,
                      props: { imageSrc: s.url, text: s.name },
                    };
                    e.dataTransfer.setData('application/designx-custom-element', JSON.stringify(payload));
                    e.dataTransfer.effectAllowed = 'copy';
                  }}
                  className="flex items-center gap-2.5 p-2 rounded-xl bg-[#11172A] border border-[#1E2744] cursor-grab active:cursor-grabbing"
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
          <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3">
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
            onDeleteAllFiles={onDeleteAllFiles}
            onRestoreStarterFiles={onRestoreStarterFiles}
            onOpenTerminalAtPath={onOpenTerminalAtPath}
            onRunFileInTerminal={onRunFileInTerminal}
            onViewFileOnCanvas={onViewFileOnCanvas}
            onAnalyzeAndGenerateUi={onAnalyzeAndGenerateUi}
            onUpdatePageImportedCode={onUpdatePageImportedCode}
            onNotify={onNotify}
          />
        )}

        {activeTab === 'history' && (
          <HistoryStudioPanel
            entries={activityHistory}
            onRestoreEntry={(entry, mode) => onRestoreActivityEntry?.(entry, mode)}
            onClearHistory={onClearActivityHistory}
            onOpenSnapshotsModal={onOpenSnapshotsModal}
            compact
          />
        )}

        {activeTab === 'projects' && (
          <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3">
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
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-semibold text-slate-300">
                  Saved Projects ({savedProjects.length})
                </div>
                {onDeleteAllProjects && savedProjects.length > 0 && (
                  confirmDeleteAllProj ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteAllProjects();
                          setConfirmDeleteAllProj(false);
                        }}
                        className="px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-500 text-white text-[9.5px] font-bold cursor-pointer"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteAllProj(false)}
                        className="px-1.5 py-0.5 rounded bg-white/10 text-slate-300 text-[9.5px] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteAllProj(true)}
                      className="px-2 py-0.5 rounded bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/30 text-rose-200 text-[9.5px] font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-2.5 h-2.5" />
                      <span>Delete All</span>
                    </button>
                  )
                )}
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
                    <button
                      type="button"
                      onClick={() => onDeleteProject(p.id)}
                      className="p-1 text-slate-400 hover:text-rose-400 hover:bg-rose-500/15 rounded cursor-pointer"
                      title={`Delete project "${p.name}"`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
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

      {/* Unified Code Import Studio Modal (Elements / Templates / Components) */}
      {codeImportMode && (
        <CodeImportModal
          isOpen={Boolean(codeImportMode)}
          mode={codeImportMode}
          onClose={() => setCodeImportMode(null)}
          onNotify={onNotify}
          onInsertCodeElement={(el) => {
            if (onInsertCustomElements) {
              onInsertCustomElements([el], el.name);
            } else {
              onAddElement('code-element', el);
            }
          }}
          onInsertTemplateFrames={(frames, rawHtml, tplName) => {
            if (onInsertTemplateFrames) {
              onInsertTemplateFrames(frames, rawHtml, tplName);
            } else if (frames[0]) {
              onImportScreenshotFrame(frames[0]);
            }
          }}
        />
      )}
    </aside>
  );
};
