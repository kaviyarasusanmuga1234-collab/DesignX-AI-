import React, { useEffect, useMemo, useRef, useState } from 'react';
import JSZip from 'jszip';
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
  FilePlus2,
  FileText,
  Film,
  Folder,
  FolderOpen,
  Image as ImageIcon,
  Layers,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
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
  generateWindowsRunBatFile,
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

interface LiveSession {
  id: string;
  name: string;
  createdAt: number;
  files: VirtualProjectFile[];
}

const LIVE_SESSIONS_STORAGE_KEY = 'designx_code_studio_live_sessions_v1';

function detectFileLanguageAndCategory(filePath: string): {
  language: string;
  category: VirtualProjectFile['category'];
} {
  const lower = filePath.toLowerCase();
  if (lower.endsWith('.css') || lower.endsWith('.scss')) {
    return { language: 'css', category: 'styles' };
  }
  if (lower.endsWith('.js') || lower.endsWith('.mjs')) {
    return { language: 'javascript', category: 'app' };
  }
  if (lower.endsWith('.ts')) {
    return { language: 'typescript', category: 'app' };
  }
  if (lower.endsWith('.tsx')) {
    return { language: 'tsx', category: 'components' };
  }
  if (lower.endsWith('.jsx')) {
    return { language: 'jsx', category: 'components' };
  }
  if (lower.endsWith('.json')) {
    return { language: 'json', category: 'config' };
  }
  if (lower.endsWith('.md')) {
    return { language: 'markdown', category: 'data' };
  }
  return { language: 'html', category: 'app' };
}

function createBlankLiveSession(index: number): LiveSession {
  const id = `live_session_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  return {
    id,
    name: `Session ${index}`,
    createdAt: Date.now(),
    files: [
      {
        path: 'index.html',
        language: 'html',
        category: 'app',
        content: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>New Live Project</title>
  <link rel="stylesheet" href="styles.css" />
</head>
<body>
  <main class="app">
    <h1>New Live Session</h1>
    <p>Start coding your fresh project here.</p>
  </main>
  <script src="script.js"></script>
</body>
</html>
`,
      },
      {
        path: 'styles.css',
        language: 'css',
        category: 'styles',
        content: `body {
  margin: 0;
  min-height: 100vh;
  display: grid;
  place-items: center;
  background: #070a12;
  color: #e2e8f0;
  font-family: system-ui, -apple-system, sans-serif;
}

.app {
  text-align: center;
  padding: 2rem;
}

h1 {
  margin: 0 0 0.5rem;
  font-size: 1.75rem;
  background: linear-gradient(90deg, #a78bfa, #22d3ee);
  -webkit-background-clip: text;
  color: transparent;
}

p {
  margin: 0;
  color: #94a3b8;
  font-size: 0.95rem;
}
`,
      },
      {
        path: 'script.js',
        language: 'javascript',
        category: 'app',
        content: `// Live JavaScript runs automatically inside the preview
`,
      },
    ],
  };
}

function loadSavedLiveSessions(): LiveSession[] {
  try {
    const raw = window.localStorage.getItem(LIVE_SESSIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (s): s is LiveSession =>
        Boolean(s) &&
        typeof s.id === 'string' &&
        typeof s.name === 'string' &&
        Array.isArray(s.files)
    );
  } catch {
    return [];
  }
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildLiveSessionPreviewHtml(
  files: VirtualProjectFile[],
  preferredPath?: string
): string {
  if (files.length === 0) {
    return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /></head>
<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#070A12;color:#64748b;font-family:system-ui,sans-serif;">
  <div style="text-align:center;padding:24px;">
    <div style="font-size:15px;font-weight:600;color:#cbd5e1;margin-bottom:6px;">Empty Section</div>
    <div style="font-size:12px;">0 files · 0 folders. Click + File to add index.html, styles.css, or script.js</div>
  </div>
</body>
</html>`;
  }

  const htmlFile =
    (preferredPath &&
      files.find((f) => f.path === preferredPath && f.path.toLowerCase().endsWith('.html'))) ||
    files.find((f) => f.path.toLowerCase() === 'index.html') ||
    files.find((f) => f.path.toLowerCase().endsWith('.html'));

  let html = htmlFile
    ? htmlFile.content
    : `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /><title>Live Preview</title></head>
<body></body>
</html>`;

  const cssFiles = files.filter((f) => f.path.toLowerCase().endsWith('.css'));
  const unlinkedCss: string[] = [];
  for (const cssFile of cssFiles) {
    const cleanName = cssFile.path.replace(/^\.\//, '');
    const linkRegex = new RegExp(
      `<link[^>]*href=["'](?:\\.\\/)?${escapeRegExp(cleanName)}["'][^>]*>`,
      'gi'
    );
    if (linkRegex.test(html)) {
      html = html.replace(linkRegex, `<style>\n${cssFile.content}\n</style>`);
    } else if (cssFile.content.trim()) {
      unlinkedCss.push(cssFile.content);
    }
  }
  if (unlinkedCss.length > 0) {
    const injectedStyle = `<style>\n${unlinkedCss.join('\n\n')}\n</style>`;
    html = /<\/head>/i.test(html)
      ? html.replace(/<\/head>/i, `${injectedStyle}\n</head>`)
      : `${injectedStyle}\n${html}`;
  }

  const jsFiles = files.filter((f) => f.path.toLowerCase().endsWith('.js'));
  const unlinkedJs: string[] = [];
  for (const jsFile of jsFiles) {
    const cleanName = jsFile.path.replace(/^\.\//, '');
    const scriptRegex = new RegExp(
      `<script[^>]*src=["'](?:\\.\\/)?${escapeRegExp(cleanName)}["'][^>]*>\\s*<\\/script>`,
      'gi'
    );
    if (scriptRegex.test(html)) {
      html = html.replace(scriptRegex, `<script>\n${jsFile.content}\n</script>`);
    } else if (jsFile.content.trim()) {
      unlinkedJs.push(jsFile.content);
    }
  }
  if (unlinkedJs.length > 0) {
    const injectedScript = `<script>\n${unlinkedJs.join('\n\n')}\n</script>`;
    html = /<\/body>/i.test(html)
      ? html.replace(/<\/body>/i, `${injectedScript}\n</body>`)
      : `${html}\n${injectedScript}`;
  }

  return html;
}

function buildFileTree(files: VirtualProjectFile[]): TreeNode[] {
  const root: TreeNode[] = [];

  for (const file of files) {
    const parts = file.path.split('/').filter(Boolean);
    if (parts.length === 0) continue;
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

  // Isolated custom live sessions (never include old/imported canvas project files)
  const [liveSessions, setLiveSessions] = useState<LiveSession[]>(() => loadSavedLiveSessions());
  // 'project' = synced canvas project export (PROJECT-ROOT); any other string = LiveSession.id
  const [activeSessionId, setActiveSessionId] = useState<string>('project');
  const [renamingSessionId, setRenamingSessionId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [confirmDeleteSessionId, setConfirmDeleteSessionId] = useState<string | null>(null);
  const [addingFile, setAddingFile] = useState(false);
  const [newFileName, setNewFileName] = useState('');
  const newFileInputRef = useRef<HTMLInputElement | null>(null);
  const renameInputRef = useRef<HTMLInputElement | null>(null);

  // Per-project/page PROJECT-ROOT overrides so users can delete ALL files & folders (or individual ones)
  // while keeping the empty PROJECT-ROOT section intact.
  const projectKey = `${project.id}:${page.id}`;
  const [projectOverrides, setProjectOverrides] = useState<
    Record<
      string,
      {
        cleared: boolean;
        deletedPaths: string[];
        customFiles: VirtualProjectFile[];
      }
    >
  >(() => {
    try {
      const raw = window.localStorage.getItem('designx_code_studio_project_root_v1');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(
        'designx_code_studio_project_root_v1',
        JSON.stringify(projectOverrides)
      );
    } catch {
      // Ignore storage quota issues
    }
  }, [projectOverrides]);

  const currentProjectOverride = useMemo(
    () =>
      projectOverrides[projectKey] || {
        cleared: false,
        deletedPaths: [],
        customFiles: [],
      },
    [projectOverrides, projectKey]
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(LIVE_SESSIONS_STORAGE_KEY, JSON.stringify(liveSessions));
    } catch {
      // Ignore storage quota issues
    }
  }, [liveSessions]);

  useEffect(() => {
    if (addingFile) {
      setTimeout(() => newFileInputRef.current?.focus(), 30);
    }
  }, [addingFile]);

  useEffect(() => {
    if (renamingSessionId) {
      setTimeout(() => renameInputRef.current?.focus(), 30);
    }
  }, [renamingSessionId]);

  const activeLiveSession = useMemo(
    () =>
      activeSessionId === 'project'
        ? null
        : liveSessions.find((s) => s.id === activeSessionId) || null,
    [activeSessionId, liveSessions]
  );

  const isLiveSession = Boolean(activeLiveSession);

  const generatedFiles = useMemo<VirtualProjectFile[]>(
    () =>
      generateStructuredDeveloperProject(project, page, {
        language: selectedLanguage,
        bundleMediaAssets: true,
      }),
    [page, project, selectedLanguage]
  );

  const effectiveProjectFiles = useMemo<VirtualProjectFile[]>(() => {
    const base = currentProjectOverride.cleared
      ? []
      : generatedFiles.filter((f) => {
          return !currentProjectOverride.deletedPaths.some(
            (dp) => f.path === dp || f.path.startsWith(`${dp}/`)
          );
        });
    const customPaths = new Set(currentProjectOverride.customFiles.map((f) => f.path));
    return [...base.filter((f) => !customPaths.has(f.path)), ...currentProjectOverride.customFiles];
  }, [currentProjectOverride, generatedFiles]);

  const isProjectModifiedStructure =
    currentProjectOverride.cleared ||
    currentProjectOverride.deletedPaths.length > 0 ||
    currentProjectOverride.customFiles.length > 0;

  const displayedFiles = useMemo<VirtualProjectFile[]>(
    () => (activeLiveSession ? activeLiveSession.files : effectiveProjectFiles),
    [activeLiveSession, effectiveProjectFiles]
  );

  const usedComponents = useMemo(() => detectUsedComponents(page), [page]);
  const mediaManifest = useMemo(
    () => collectProjectMediaManifest(project, page, selectedLanguage),
    [project, page, selectedLanguage]
  );

  const fileTree = useMemo(() => buildFileTree(displayedFiles), [displayedFiles]);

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
  const [exitingDeleteKeys, setExitingDeleteKeys] = useState<Record<string, boolean>>({});

  const triggerAnimatedDelete = (key: string, action: () => void) => {
    if (exitingDeleteKeys[key]) return;
    setExitingDeleteKeys((prev) => ({ ...prev, [key]: true }));
    window.setTimeout(() => {
      action();
      setExitingDeleteKeys((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }, 180);
  };

  useEffect(() => {
    setEditedMap({});
    setFixSummary([]);
    setFixError('');
    setZipStatus('');
    if (activeSessionId === 'project') {
      setSelectedPath(langOption.defaultEntryPath);
    }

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
  }, [isOpen, page.id, selectedLanguage, langOption.defaultEntryPath, generatedFiles, activeSessionId]);

  // Keep selectedPath valid when switching sessions or deleting files
  useEffect(() => {
    if (displayedFiles.length === 0) {
      setSelectedPath('');
      return;
    }
    if (!displayedFiles.some((f) => f.path === selectedPath)) {
      const preferred =
        displayedFiles.find((f) => f.path.toLowerCase() === 'index.html') || displayedFiles[0];
      setSelectedPath(preferred.path);
    }
  }, [displayedFiles, selectedPath, activeSessionId]);

  // Live preview HTML
  const previewHtmlCode = useMemo(() => {
    if (activeLiveSession || isProjectModifiedStructure) {
      return buildLiveSessionPreviewHtml(displayedFiles, selectedPath);
    }
    if (selectedLanguage === 'html' && editedMap['index.html']) {
      let raw = editedMap['index.html'];
      for (const entry of mediaManifest.entries) {
        raw = raw.split(entry.publicRef).join(entry.sourceUrl);
      }
      return raw;
    }
    return generateStandaloneHTML(page, project.name);
  }, [
    activeLiveSession,
    isProjectModifiedStructure,
    displayedFiles,
    selectedPath,
    selectedLanguage,
    editedMap,
    mediaManifest.entries,
    page,
    project.name,
  ]);

  if (!isOpen) return null;

  const activeFile =
    displayedFiles.find((f) => f.path === selectedPath) || displayedFiles[0] || null;
  const activeCustomProjectFile =
    !activeLiveSession && activeFile
      ? currentProjectOverride.customFiles.find((f) => f.path === activeFile.path)
      : undefined;
  const currentCode = activeFile
    ? activeLiveSession || activeCustomProjectFile
      ? activeFile.content
      : editedMap[activeFile.path] ?? activeFile.content
    : '';

  const toggleFolder = (folderPath: string) => {
    setExpandedFolders((prev) => ({ ...prev, [folderPath]: !prev[folderPath] }));
  };

  // --- Live Session Actions ---
  const handleCreateNewSession = () => {
    const nextNumber = liveSessions.length + 1;
    const newSession = createBlankLiveSession(nextNumber);
    setLiveSessions((prev) => [...prev, newSession]);
    setActiveSessionId(newSession.id);
    setSelectedPath('index.html');
    setAddingFile(false);
    setNewFileName('');
    setConfirmDeleteSessionId(null);
    setFixSummary([]);
    setFixError('');
    setZipStatus(`Created fresh blank "${newSession.name}" — zero previous project files included.`);
  };

  const handleDeleteSession = (sessionId: string) => {
    const remaining = liveSessions.filter((s) => s.id !== sessionId);
    setLiveSessions(remaining);
    if (activeSessionId === sessionId) {
      const fallback = remaining[remaining.length - 1];
      setActiveSessionId(fallback ? fallback.id : 'project');
    }
    setConfirmDeleteSessionId(null);
    setAddingFile(false);
    setFixError('');
    setZipStatus('Deleted live session.');
  };

  const handleClearSessionFiles = (sessionId: string) => {
    setLiveSessions((prev) =>
      prev.map((s) => (s.id === sessionId ? { ...s, files: [] } : s))
    );
    setSelectedPath('');
    setConfirmDeleteSessionId(null);
    setZipStatus('Cleared all files from this live session.');
  };

  const handleClearProjectRoot = () => {
    setProjectOverrides((prev) => ({
      ...prev,
      [projectKey]: {
        cleared: true,
        deletedPaths: [],
        customFiles: [],
      },
    }));
    setEditedMap({});
    setSelectedPath('');
    setConfirmDeleteSessionId(null);
    setAddingFile(false);
    setFixError('');
    setZipStatus('Deleted all files & folders from PROJECT-ROOT. Only this empty section remains.');
  };

  const handleRestoreProjectRoot = () => {
    setProjectOverrides((prev) => {
      const next = { ...prev };
      delete next[projectKey];
      return next;
    });
    setEditedMap({});
    setSelectedPath(langOption.defaultEntryPath);
    setFixError('');
    setZipStatus('Restored project files in PROJECT-ROOT.');
  };

  const handleClearActiveSection = () => {
    if (activeLiveSession) {
      handleClearSessionFiles(activeLiveSession.id);
    } else {
      handleClearProjectRoot();
    }
  };

  const handleStartRename = (session: LiveSession) => {
    setRenamingSessionId(session.id);
    setRenameDraft(session.name);
  };

  const handleCommitRename = () => {
    if (!renamingSessionId) return;
    const trimmed = renameDraft.trim();
    if (trimmed) {
      setLiveSessions((prev) =>
        prev.map((s) => (s.id === renamingSessionId ? { ...s, name: trimmed } : s))
      );
    }
    setRenamingSessionId(null);
    setRenameDraft('');
  };

  const handleAddFileToSession = (rawName: string, starterContent = '') => {
    const cleanPath = rawName
      .trim()
      .replace(/\\/g, '/')
      .replace(/^\/+/, '')
      .replace(/\.\.+/g, '.');
    if (!cleanPath) return;

    const existing = displayedFiles.find(
      (f) => f.path.toLowerCase() === cleanPath.toLowerCase()
    );
    if (existing) {
      setSelectedPath(existing.path);
      setAddingFile(false);
      setNewFileName('');
      return;
    }

    const { language, category } = detectFileLanguageAndCategory(cleanPath);
    const defaultContent =
      starterContent ||
      (language === 'html'
        ? `<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8" />\n  <title>${cleanPath}</title>\n</head>\n<body>\n  \n</body>\n</html>\n`
        : '');

    const newFile: VirtualProjectFile = {
      path: cleanPath,
      language,
      category,
      content: defaultContent,
    };

    if (activeLiveSession) {
      setLiveSessions((prev) =>
        prev.map((s) =>
          s.id === activeLiveSession.id ? { ...s, files: [...s.files, newFile] } : s
        )
      );
    } else {
      setProjectOverrides((prev) => {
        const cur = prev[projectKey] || { cleared: false, deletedPaths: [], customFiles: [] };
        return {
          ...prev,
          [projectKey]: {
            ...cur,
            deletedPaths: cur.deletedPaths.filter((dp) => dp !== cleanPath),
            customFiles: [...cur.customFiles.filter((f) => f.path !== cleanPath), newFile],
          },
        };
      });
    }

    // Ensure parent folders are expanded
    const parts = cleanPath.split('/');
    let acc = '';
    const expandUpdates: Record<string, boolean> = {};
    for (let i = 0; i < parts.length - 1; i += 1) {
      acc = acc ? `${acc}/${parts[i]}` : parts[i];
      expandUpdates[acc] = true;
    }
    if (Object.keys(expandUpdates).length > 0) {
      setExpandedFolders((prev) => ({ ...prev, ...expandUpdates }));
    }
    setSelectedPath(cleanPath);
    setAddingFile(false);
    setNewFileName('');
    setZipStatus(`Added ${cleanPath}`);
  };

  const handleDeletePath = (targetPath: string, isFolder = false) => {
    const matches = (p: string) =>
      isFolder ? p === targetPath || p.startsWith(`${targetPath}/`) : p === targetPath;

    if (activeLiveSession) {
      setLiveSessions((prev) =>
        prev.map((s) =>
          s.id === activeLiveSession.id
            ? { ...s, files: s.files.filter((f) => !matches(f.path)) }
            : s
        )
      );
    } else {
      setProjectOverrides((prev) => {
        const cur = prev[projectKey] || { cleared: false, deletedPaths: [], customFiles: [] };
        const nextDeleted = Array.from(new Set([...cur.deletedPaths, targetPath]));
        const nextCustom = cur.customFiles.filter((f) => !matches(f.path));
        return {
          ...prev,
          [projectKey]: {
            ...cur,
            deletedPaths: nextDeleted,
            customFiles: nextCustom,
          },
        };
      });
      setEditedMap((prev) => {
        const next = { ...prev };
        Object.keys(next).forEach((k) => {
          if (matches(k)) delete next[k];
        });
        return next;
      });
    }

    if (selectedPath && matches(selectedPath)) {
      setSelectedPath('');
    }
    setZipStatus(`Deleted ${isFolder ? 'folder' : 'file'} "${targetPath}".`);
  };

  const handleCodeChange = (nextCode: string) => {
    if (!activeFile) return;
    if (activeLiveSession) {
      setLiveSessions((prev) =>
        prev.map((s) =>
          s.id === activeLiveSession.id
            ? {
                ...s,
                files: s.files.map((f) =>
                  f.path === activeFile.path ? { ...f, content: nextCode } : f
                ),
              }
            : s
        )
      );
    } else if (activeCustomProjectFile) {
      setProjectOverrides((prev) => {
        const cur = prev[projectKey] || { cleared: false, deletedPaths: [], customFiles: [] };
        return {
          ...prev,
          [projectKey]: {
            ...cur,
            customFiles: cur.customFiles.map((f) =>
              f.path === activeFile.path ? { ...f, content: nextCode } : f
            ),
          },
        };
      });
    } else {
      setEditedMap((prev) => ({ ...prev, [activeFile.path]: nextCode }));
    }
  };

  const handleCopy = async () => {
    if (!activeFile) return;
    await navigator.clipboard.writeText(currentCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadZip = async () => {
    if (downloadingZip) return;
    setDownloadingZip(true);
    setZipStatus('');
    setFixError('');
    try {
      if (activeLiveSession || isProjectModifiedStructure) {
        if (displayedFiles.length === 0) {
          setFixError('Add at least one file before downloading ZIP.');
          return;
        }
        const zip = new JSZip();
        for (const file of displayedFiles) {
          const content =
            !activeLiveSession && editedMap[file.path] !== undefined
              ? editedMap[file.path]
              : file.content;
          zip.file(file.path, content);
        }
        const rawLabel = activeLiveSession ? activeLiveSession.name : project.name || 'project-root';
        if (!displayedFiles.some((f) => f.path.toLowerCase() === 'run-project.bat')) {
          const hasPkgJson = displayedFiles.some((f) => f.path.toLowerCase() === 'package.json');
          const htmlEntry =
            displayedFiles.find((f) => f.path.toLowerCase() === 'index.html')?.path ||
            displayedFiles.find((f) => f.path.toLowerCase().endsWith('.html'))?.path ||
            'index.html';
          zip.file(
            'run-project.bat',
            generateWindowsRunBatFile(rawLabel, hasPkgJson ? 'node' : 'static', htmlEntry)
          );
        }
        const blob = await zip.generateAsync({ type: 'blob' });
        const slug =
          rawLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') ||
          'live-session';
        const filename = `${slug}.zip`;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
        setZipStatus(`Downloaded ${filename} (${displayedFiles.length} files + run-project.bat)`);
      } else {
        const result = await downloadProjectZip(project, page, selectedLanguage, editedMap);
        setZipStatus(
          `Downloaded ${result.filename} (${result.fileCount} files · ${result.mediaCount} media bundled · No .env)`
        );
      }
    } catch (err) {
      setFixError(err instanceof Error ? err.message : 'Failed to build ZIP archive');
    } finally {
      setDownloadingZip(false);
    }
  };

  const handleAIFix = async () => {
    if (!activeFile || activeFile.category === 'assets') return;
    setFixing(true);
    setFixError('');
    setFixSummary([]);
    try {
      const res = await fixCodeWithAI(currentCode, activeFile.language);
      if (res.fixedCode) {
        handleCodeChange(res.fixedCode);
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
            <div className="group flex items-center rounded-lg hover:bg-white/5 transition-colors">
              <button
                type="button"
                onClick={() => toggleFolder(node.fullPath)}
                style={{ paddingLeft: `${8 + depth * 12}px` }}
                className="flex-1 min-w-0 py-1.5 pr-1 text-left text-[11px] font-semibold text-slate-300 hover:text-white flex items-center gap-1.5"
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
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  triggerAnimatedDelete(`folder:${node.fullPath}`, () =>
                    handleDeletePath(node.fullPath, true)
                  );
                }}
                title={`Delete folder ${node.fullPath}`}
                className={`p-1 mr-1 rounded text-slate-500 hover:text-rose-300 hover:bg-rose-500/20 opacity-50 group-hover:opacity-100 focus:opacity-100 transition-all duration-200 shrink-0 cursor-pointer ${
                  exitingDeleteKeys[`folder:${node.fullPath}`]
                    ? 'scale-50 opacity-0 -rotate-12 pointer-events-none'
                    : 'scale-100'
                }`}
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
            {isExpanded && <div className="space-y-0.5">{renderTree(node.children, depth + 1)}</div>}
          </div>
        );
      }

      const file = node.file!;
      const active = activeFile?.path === file.path;
      const isModified = !isLiveSession && Boolean(editedMap[file.path]);
      return (
        <div
          key={`${file.path}_${depth}_${node.name}`}
          className={`group flex items-center rounded-lg border transition-colors ${
            active
              ? 'bg-violet-600/25 text-white border-violet-500/40'
              : 'text-slate-400 hover:text-slate-200 hover:bg-white/5 border-transparent'
          }`}
        >
          <button
            type="button"
            onClick={() => setSelectedPath(file.path)}
            style={{ paddingLeft: `${20 + depth * 12}px` }}
            className="flex-1 min-w-0 py-1.5 pr-1 text-left text-[11px] font-mono flex items-center gap-1.5"
          >
            {renderFileIcon(file)}
            <span className="truncate">{node.name}</span>
            {isModified && <span className="ml-auto w-1.5 h-1.5 rounded-full bg-cyan-400 shrink-0" />}
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              triggerAnimatedDelete(`file:${file.path}`, () =>
                handleDeletePath(file.path, false)
              );
            }}
            title={`Delete ${file.path}`}
            className={`p-1 mr-1 rounded text-slate-500 hover:text-rose-300 hover:bg-rose-500/20 opacity-50 group-hover:opacity-100 focus:opacity-100 transition-all duration-200 shrink-0 cursor-pointer ${
              exitingDeleteKeys[`file:${file.path}`]
                ? 'scale-50 opacity-0 -rotate-12 pointer-events-none'
                : 'scale-100'
            }`}
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      );
    });

  const activeMediaCount =
    isLiveSession || currentProjectOverride.cleared ? 0 : mediaManifest.entries.length;
  const activeVideoCount =
    isLiveSession || currentProjectOverride.cleared
      ? 0
      : mediaManifest.entries.filter((m) => m.kind === 'video').length;
  const activeImageCount =
    isLiveSession || currentProjectOverride.cleared
      ? 0
      : mediaManifest.entries.filter((m) => m.kind === 'image' || m.kind === 'svg').length;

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
                {activeLiveSession
                  ? `Live Project Studio — ${activeLiveSession.name}`
                  : `Structured Code & ZIP Export — ${project.name} (${page.name})`}
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                {activeLiveSession
                  ? 'Fresh isolated workspace · Zero previous project files or media · Live preview active'
                  : 'Choose output language first · Used-only components · No .env files · All imported images & videos bundled'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap shrink-0">
            <button
              type="button"
              onClick={handleCreateNewSession}
              title="Start a brand-new empty live project session"
              className="px-2.5 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/50 text-cyan-100 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Session</span>
            </button>

            <button
              type="button"
              onClick={() => {
                triggerAnimatedDelete('header-delete-all', () => {
                  if (activeLiveSession) {
                    setConfirmDeleteSessionId(activeLiveSession.id);
                  } else {
                    handleClearProjectRoot();
                  }
                });
              }}
              disabled={!activeLiveSession && displayedFiles.length === 0}
              title={
                activeLiveSession
                  ? 'Clear all files & folders or delete this session'
                  : 'Delete all files & folders inside PROJECT-ROOT (keeps empty section)'
              }
              className={`px-2.5 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 border border-rose-500/40 text-rose-200 text-xs font-semibold flex items-center gap-1.5 transition-all duration-200 cursor-pointer disabled:opacity-40 ${
                exitingDeleteKeys['header-delete-all'] ? 'scale-75 opacity-0' : 'scale-100'
              }`}
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{activeLiveSession ? 'Delete' : 'Delete All'}</span>
            </button>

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
              disabled={fixing || !activeFile || activeFile.category === 'assets'}
              onClick={handleAIFix}
              className="px-2.5 py-1.5 rounded-lg bg-violet-600/25 hover:bg-violet-600/40 border border-violet-500/40 text-violet-200 text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50"
            >
              {fixing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wrench className="w-3.5 h-3.5" />}
              <span>AI Fix File</span>
            </button>

            <button
              type="button"
              disabled={!activeFile}
              onClick={handleCopy}
              className="px-2.5 py-1.5 rounded-lg bg-[#11172A] hover:bg-[#192340] border border-[#1E2744] text-xs font-medium text-slate-200 flex items-center gap-1.5 disabled:opacity-50"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>

            <button
              type="button"
              disabled={downloadingZip || displayedFiles.length === 0}
              onClick={handleDownloadZip}
              className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-violet-600 to-cyan-500 hover:brightness-110 text-white text-xs font-bold flex items-center gap-1.5 shadow-[0_0_20px_rgba(34,211,238,0.3)] disabled:opacity-60 cursor-pointer"
            >
              {downloadingZip ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>
                {downloadingZip
                  ? 'Packing ZIP...'
                  : activeLiveSession
                  ? 'Download Session ZIP'
                  : `Download ${langOption.shortLabel} ZIP`}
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

        {/* Sessions Strip + Output Language Row */}
        <div className="px-5 py-2.5 bg-[#0D1326] border-b border-[#1C243D] flex flex-wrap items-center justify-between gap-3 shrink-0">
          {!isLiveSession ? (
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
          ) : (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-1 rounded-lg bg-cyan-500/20 border border-cyan-400/50 text-cyan-200 text-xs font-bold flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Clean Live Session</span>
              </span>
              <span className="text-xs text-slate-300">
                Isolated from your canvas project — edit HTML, CSS &amp; JS live with instant preview.
              </span>
            </div>
          )}

          <div className="flex items-center gap-2 text-[11px] flex-wrap">
            <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 font-semibold">
              No .env files
            </span>
            {isLiveSession ? (
              <span className="px-2 py-0.5 rounded-md bg-cyan-500/15 border border-cyan-400/30 text-cyan-200 font-semibold flex items-center gap-1">
                <FileCode2 className="w-3 h-3" />
                <span>{displayedFiles.length} Session Files · 0 Old Assets</span>
              </span>
            ) : (
              <>
                <span className="px-2 py-0.5 rounded-md bg-violet-500/15 border border-violet-400/30 text-violet-200 font-semibold flex items-center gap-1">
                  <Layers className="w-3 h-3" />
                  <span>
                    {currentProjectOverride.cleared && displayedFiles.length === 0
                      ? '0 Files · 0 Folders'
                      : `${usedComponents.usedComponentLabels.length} Used Components`}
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
              </>
            )}
          </div>
        </div>

        {/* Inline Delete / Clear Confirmation Banner */}
        {confirmDeleteSessionId && activeLiveSession && confirmDeleteSessionId === activeLiveSession.id && (
          <div className="px-5 py-2.5 bg-rose-500/15 border-b border-rose-500/40 flex flex-wrap items-center justify-between gap-2 text-xs text-rose-100">
            <span className="font-semibold">
              Manage &ldquo;{activeLiveSession.name}&rdquo;: Clear all files or delete this entire session?
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleClearSessionFiles(activeLiveSession.id)}
                className="px-2.5 py-1 rounded-lg bg-amber-500/25 hover:bg-amber-500/40 border border-amber-400/50 text-amber-100 font-semibold"
              >
                Clear All Files
              </button>
              <button
                type="button"
                onClick={() => handleDeleteSession(activeLiveSession.id)}
                className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold"
              >
                Delete Session
              </button>
              <button
                type="button"
                onClick={() => setConfirmDeleteSessionId(null)}
                className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Status / AI Fix Banner */}
        {(fixSummary.length > 0 || fixError || zipStatus) && (
          <div
            className={`px-5 py-2 text-xs border-b flex items-center justify-between gap-2 ${
              fixError
                ? 'bg-rose-500/15 border-rose-500/30 text-rose-200'
                : 'bg-emerald-500/12 border-emerald-500/30 text-emerald-200'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                {fixError || zipStatus || `AI Code Fixer applied: ${fixSummary.join(' · ')}`}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setFixError('');
                setZipStatus('');
                setFixSummary([]);
              }}
              className="p-0.5 rounded hover:bg-white/10 shrink-0"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        )}

        {/* Workspace Split: Sessions & Folder Explorer | Code / Media Viewer | Live Preview */}
        <div className="flex-1 flex min-h-0">
          {/* Left Sidebar: Sessions Switcher + Folder Explorer */}
          <div className="w-64 border-r border-[#1C243D] bg-[#080B14] flex flex-col shrink-0">
            {/* Sessions Header with + Icon */}
            <div className="px-3 py-2 border-b border-[#161E34] bg-[#0B1020] space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Live Sessions
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={handleCreateNewSession}
                    title="Create New Blank Live Session (+)"
                    className="w-6 h-6 rounded-md bg-gradient-to-tr from-violet-600 to-cyan-500 hover:brightness-110 text-white flex items-center justify-center shadow-md cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      triggerAnimatedDelete('rail-delete-session', () => {
                        if (activeLiveSession) {
                          setConfirmDeleteSessionId(activeLiveSession.id);
                        } else {
                          handleClearProjectRoot();
                        }
                      });
                    }}
                    disabled={!activeLiveSession && displayedFiles.length === 0}
                    title={
                      activeLiveSession
                        ? 'Delete Active Live Session / Clear Files'
                        : 'Delete all files & folders in PROJECT-ROOT'
                    }
                    className={`w-6 h-6 rounded-md bg-rose-500/15 hover:bg-rose-500/35 border border-rose-500/35 text-rose-300 flex items-center justify-center cursor-pointer disabled:opacity-40 transition-all duration-200 ${
                      exitingDeleteKeys['rail-delete-session'] ? 'scale-50 opacity-0 -rotate-12' : 'scale-100'
                    }`}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-1 max-h-28 overflow-y-auto pr-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setActiveSessionId('project');
                    setConfirmDeleteSessionId(null);
                    setAddingFile(false);
                  }}
                  className={`w-full px-2 py-1 rounded-md text-left text-[11px] font-medium flex items-center gap-1.5 transition-colors ${
                    !isLiveSession
                      ? 'bg-violet-600/25 border border-violet-500/50 text-white'
                      : 'bg-white/[0.03] border border-transparent text-slate-400 hover:text-slate-200 hover:bg-white/5'
                  }`}
                >
                  <Folder className="w-3 h-3 text-violet-400 shrink-0" />
                  <span className="truncate">Canvas Project</span>
                  <span className="ml-auto text-[9px] font-mono text-slate-500">
                    {effectiveProjectFiles.length}
                  </span>
                </button>

                {liveSessions.map((session) => {
                  const isActive = activeSessionId === session.id;
                  const isRenaming = renamingSessionId === session.id;
                  return (
                    <div
                      key={session.id}
                      className={`group flex items-center rounded-md border transition-colors ${
                        isActive
                          ? 'bg-cyan-500/20 border-cyan-400/50 text-white'
                          : 'bg-white/[0.03] border-transparent text-slate-400 hover:text-slate-200 hover:bg-white/5'
                      }`}
                    >
                      {isRenaming ? (
                        <input
                          ref={renameInputRef}
                          type="text"
                          value={renameDraft}
                          onChange={(e) => setRenameDraft(e.target.value)}
                          onBlur={handleCommitRename}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleCommitRename();
                            if (e.key === 'Escape') {
                              setRenamingSessionId(null);
                              setRenameDraft('');
                            }
                          }}
                          className="flex-1 min-w-0 px-2 py-1 bg-[#070A12] text-[11px] text-white outline-none rounded-md"
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveSessionId(session.id);
                            setConfirmDeleteSessionId(null);
                          }}
                          onDoubleClick={() => handleStartRename(session)}
                          className="flex-1 min-w-0 px-2 py-1 text-left text-[11px] font-medium flex items-center gap-1.5"
                        >
                          <Sparkles className="w-3 h-3 text-cyan-400 shrink-0" />
                          <span className="truncate">{session.name}</span>
                          <span className="ml-auto text-[9px] font-mono text-slate-500">
                            {session.files.length}
                          </span>
                        </button>
                      )}
                      {!isRenaming && (
                        <div className="flex items-center pr-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleStartRename(session);
                            }}
                            title="Rename session"
                            className="p-0.5 rounded text-slate-400 hover:text-cyan-200"
                          >
                            <Pencil className="w-2.5 h-2.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              triggerAnimatedDelete(`session:${session.id}`, () =>
                                handleDeleteSession(session.id)
                              );
                            }}
                            title="Delete session"
                            className={`p-0.5 rounded text-slate-400 hover:text-rose-300 transition-all duration-200 ${
                              exitingDeleteKeys[`session:${session.id}`] ? 'scale-50 opacity-0 -rotate-12' : 'scale-100'
                            }`}
                          >
                            <Trash2 className="w-2.5 h-2.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Active Folder Explorer Header */}
            <div className="px-3 py-2 border-b border-[#161E34] flex items-center justify-between gap-1">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-200 truncate">
                <FolderOpen className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span className="truncate">
                  {activeLiveSession
                    ? activeLiveSession.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') ||
                      'live-session'
                    : project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'project-root'}
                </span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setAddingFile((v) => !v)}
                  title="Add new file"
                  className="p-1 rounded bg-cyan-500/20 hover:bg-cyan-500/35 text-cyan-200 cursor-pointer"
                >
                  <FilePlus2 className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => triggerAnimatedDelete('explorer-clear-all', handleClearActiveSection)}
                  disabled={displayedFiles.length === 0}
                  title="Delete all files & folders in this section"
                  className={`p-1 rounded bg-rose-500/15 hover:bg-rose-500/35 text-rose-300 disabled:opacity-35 cursor-pointer transition-all duration-200 ${
                    exitingDeleteKeys['explorer-clear-all'] ? 'scale-50 opacity-0 -rotate-12' : 'scale-100'
                  }`}
                >
                  <Trash2 className="w-3 h-3" />
                </button>
                <span className="text-[10px] font-mono text-slate-500">
                  {displayedFiles.length}
                </span>
              </div>
            </div>

            {/* Inline New File Input (works in both PROJECT-ROOT and Live Sessions) */}
            {addingFile && (
              <div className="p-2 border-b border-[#161E34] bg-[#0B1020] flex items-center gap-1">
                <input
                  ref={newFileInputRef}
                  type="text"
                  value={newFileName}
                  onChange={(e) => setNewFileName(e.target.value)}
                  placeholder="app.js or css/main.css"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleAddFileToSession(newFileName);
                    if (e.key === 'Escape') {
                      setAddingFile(false);
                      setNewFileName('');
                    }
                  }}
                  className="flex-1 min-w-0 px-2 py-1 rounded bg-[#060911] border border-cyan-500/40 text-[11px] font-mono text-white outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleAddFileToSession(newFileName)}
                  className="px-2 py-1 rounded bg-cyan-500 text-slate-950 text-[10px] font-bold"
                >
                  Add
                </button>
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
              {displayedFiles.length > 0 ? (
                renderTree(fileTree)
              ) : (
                <div className="p-3 rounded-xl bg-white/[0.02] border border-dashed border-white/10 text-center space-y-2 mt-2">
                  <div className="text-[11px] font-semibold text-slate-300">
                    Empty Section
                  </div>
                  <div className="text-[10px] text-slate-500">
                    0 files · 0 folders
                  </div>
                  <div className="flex flex-wrap justify-center gap-1 pt-1">
                    <button
                      type="button"
                      onClick={() => handleAddFileToSession('index.html')}
                      className="px-2 py-1 rounded bg-violet-600/30 hover:bg-violet-600/50 text-[10px] text-violet-100 font-mono"
                    >
                      + index.html
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddFileToSession('styles.css')}
                      className="px-2 py-1 rounded bg-cyan-600/30 hover:bg-cyan-600/50 text-[10px] text-cyan-100 font-mono"
                    >
                      + styles.css
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddFileToSession('script.js')}
                      className="px-2 py-1 rounded bg-amber-600/30 hover:bg-amber-600/50 text-[10px] text-amber-100 font-mono"
                    >
                      + script.js
                    </button>
                  </div>
                  {!isLiveSession && isProjectModifiedStructure && (
                    <button
                      type="button"
                      onClick={handleRestoreProjectRoot}
                      className="mt-1 inline-flex items-center gap-1 px-2 py-1 rounded bg-white/5 hover:bg-white/10 text-[10px] text-slate-300 border border-white/10"
                    >
                      <RotateCcw className="w-2.5 h-2.5" />
                      <span>Restore Project Files</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="p-2.5 border-t border-[#161E34] bg-[#0B1020] text-[10px] text-slate-400 space-y-1.5">
              <div className="flex items-center justify-between gap-1">
                <span className="font-semibold text-cyan-200">
                  {activeLiveSession ? 'Clean Session' : 'PROJECT-ROOT'}
                </span>
                <div className="flex items-center gap-1">
                  {!activeLiveSession && isProjectModifiedStructure && (
                    <button
                      type="button"
                      onClick={handleRestoreProjectRoot}
                      title="Restore generated canvas files"
                      className="px-1.5 py-0.5 rounded bg-white/5 hover:bg-white/15 text-slate-300 border border-white/10 text-[9px] font-semibold"
                    >
                      Restore
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => triggerAnimatedDelete('footer-clear-all', handleClearActiveSection)}
                    disabled={displayedFiles.length === 0}
                    className={`px-1.5 py-0.5 rounded bg-rose-500/15 hover:bg-rose-500/30 text-rose-200 border border-rose-500/30 text-[9px] font-semibold disabled:opacity-40 cursor-pointer transition-all duration-200 ${
                      exitingDeleteKeys['footer-clear-all'] ? 'scale-75 opacity-0' : 'scale-100'
                    }`}
                  >
                    Clear All
                  </button>
                </div>
              </div>
              {!activeLiveSession && !currentProjectOverride.cleared && (
                <div className="flex flex-wrap gap-1 pt-0.5">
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
              )}
            </div>
          </div>

          {/* Code Editor or Bundled Media Asset Preview */}
          <div className="flex-1 flex flex-col min-w-0 bg-[#060911]">
            <div className="px-4 py-2 border-b border-[#182037] flex items-center justify-between text-[11px] font-mono text-slate-400">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-cyan-300 truncate">
                  {activeFile ? activeFile.path : 'No file selected'}
                </span>
                {activeFile && (
                  <span className="px-1.5 py-0.5 rounded bg-white/5 text-[9px] uppercase text-slate-400">
                    {activeFile.category}
                  </span>
                )}
              </div>
              {activeFile && (
                <span className="shrink-0">
                  {activeFile.category === 'assets'
                    ? activeFile.language.toUpperCase()
                    : `${currentCode.split('\n').length} lines · ${activeFile.language.toUpperCase()}`}
                </span>
              )}
            </div>

            {!activeFile ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-cyan-500/15 border border-cyan-400/30 flex items-center justify-center text-cyan-300">
                  <FilePlus2 className="w-6 h-6" />
                </div>
                <div className="text-sm font-bold text-white">Empty Section — Ready for New Code</div>
                <p className="text-xs text-slate-400 max-w-sm">
                  All files and folders have been removed. Only this empty section remains — add new files anytime to build live.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleAddFileToSession('index.html')}
                    className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-violet-600 to-cyan-500 text-white text-xs font-bold cursor-pointer"
                  >
                    + Create index.html
                  </button>
                  <button
                    type="button"
                    onClick={() => setAddingFile(true)}
                    className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-slate-200 text-xs font-semibold cursor-pointer"
                  >
                    + Custom File
                  </button>
                  {!isLiveSession && isProjectModifiedStructure && (
                    <button
                      type="button"
                      onClick={handleRestoreProjectRoot}
                      className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/15 text-slate-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Restore Project Files</span>
                    </button>
                  )}
                </div>
              </div>
            ) : activeFile.category === 'assets' && activeFile.sourceUrl ? (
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
                onChange={(e) => handleCodeChange(e.target.value)}
                spellCheck={false}
                placeholder="Write HTML, CSS, or JavaScript here..."
                className="flex-1 w-full p-4 bg-transparent text-xs font-mono leading-relaxed text-indigo-100 outline-none resize-none"
              />
            )}
          </div>

          {/* Live HTML Sandbox Preview (with resolved media URLs so images & videos play) */}
          {showLivePreview && (
            <div className="w-[420px] border-l border-[#1C243D] bg-[#0B101E] flex flex-col shrink-0">
              <div className="px-3.5 py-2 border-b border-[#182037] flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-200">
                  {activeLiveSession ? 'Live Session Output' : 'Live Output Preview'}
                </span>
                <span className="text-[11px] text-slate-400">
                  {activeLiveSession ? 'Auto-updates as you type' : 'Media & buttons active'}
                </span>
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
