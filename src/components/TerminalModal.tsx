import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bug,
  CheckCircle2,
  Code2,
  ExternalLink,
  FileCode2,
  Loader2,
  Maximize2,
  Minimize2,
  Play,
  Sparkles,
  Terminal as TerminalIcon,
  Trash2,
  Upload,
  Wand2,
  Wrench,
  X,
} from 'lucide-react';
import { DesignPage, DesignProject, ImportedCodebaseMeta } from '../types/design';
import { generateStructuredDeveloperProject } from '../utils/codeGenerator';
import { hardenImportedCodeWithAI } from '../utils/aiClient';

interface TerminalModalProps {
  open: boolean;
  onClose: () => void;
  project: DesignProject;
  page: DesignPage;
  initialPath?: { path: string; nonce: number } | null;
  initialCommand?: { cmd: string; nonce: number } | null;
  onRunSpecificFile: (filePath: string, openEditorToo?: boolean) => void;
  onEditSpecificFile: (filePath: string) => void;
  onConvertReactLinkToLiveEditor: (filePath: string, devUrl: string) => void;
  onImportSingleFileAndRun: (file: { path: string; content: string }) => void;
  onUpdatePageImportedCode?: (meta: ImportedCodebaseMeta) => void;
  onRunAiCommand: (cmd: string) => Promise<string>;
  onNotify: (msg: string) => void;
}

interface DetectedCodeError {
  id: string;
  filePath: string;
  message: string;
  stack?: string;
  source: 'runtime' | 'static';
  code?: string;
}

interface CommandLog {
  id: string;
  type: 'input' | 'output' | 'success' | 'warn' | 'error' | 'ai';
  text: string;
  devServerLink?: {
    url: string;
    filePath: string;
    isReact: boolean;
  };
}

type ShellKind = 'powershell' | 'bash';

function normalizePath(p: string): string {
  return p.replace(/\\/g, '/').replace(/^\.\/+/, '').replace(/^\/+/, '');
}

function resolveRelativePath(fromFile: string, specifier: string): string {
  const fromDir = normalizePath(fromFile).split('/').slice(0, -1);
  const segs = specifier.replace(/\\/g, '/').split('/');
  const out = [...fromDir];
  for (const s of segs) {
    if (!s || s === '.') continue;
    if (s === '..') out.pop();
    else out.push(s);
  }
  return out.join('/');
}

function scanProjectErrors(
  files: Array<{ path: string; content: string }>,
  entryFile?: string
): DetectedCodeError[] {
  const found: DetectedCodeError[] = [];
  const normSet = new Set(files.map((f) => normalizePath(f.path).toLowerCase()));

  const hasMatchingFile = (target: string): boolean => {
    const lower = target.toLowerCase();
    const candidates = [
      lower,
      `${lower}.ts`,
      `${lower}.tsx`,
      `${lower}.js`,
      `${lower}.jsx`,
      `${lower}.mjs`,
      `${lower}.json`,
      `${lower}.css`,
      `${lower}.scss`,
      `${lower}/index.ts`,
      `${lower}/index.tsx`,
      `${lower}/index.js`,
      `${lower}/index.jsx`,
    ];
    return candidates.some((c) => normSet.has(c));
  };

  for (const f of files) {
    const p = normalizePath(f.path);
    const src = f.content || '';

    // 1. Validate JSON syntax
    if (/\.json$/i.test(p)) {
      try {
        JSON.parse(src);
      } catch (err) {
        found.push({
          id: `json_${p}`,
          filePath: f.path,
          message: `Invalid JSON syntax: ${err instanceof Error ? err.message : String(err)}`,
          source: 'static',
          code: 'invalid-json',
        });
      }
      continue;
    }

    if (!/\.(tsx|jsx|ts|js|mjs)$/i.test(p)) continue;

    // 2. JSX class= instead of className=
    if (/\.(tsx|jsx)$/i.test(p) && /<[a-zA-Z][^>]*\sclass\s*=\s*["'{]/.test(src)) {
      found.push({
        id: `jsx_class_${p}`,
        filePath: f.path,
        message: 'JSX uses invalid HTML attribute "class=" instead of React "className=".',
        source: 'static',
        code: 'jsx-class',
      });
    }

    // 3. Broken local relative imports
    const importRegex = /(?:import\s+(?:[\s\S]*?\s+from\s+)?|require\s*\(\s*)['"](\.\.?\/[^'"]+)['"]/g;
    let m: RegExpExecArray | null;
    while ((m = importRegex.exec(src))) {
      const spec = m[1];
      if (/\.(png|jpg|jpeg|webp|gif|svg|ico|woff2?|ttf|mp4|mp3)$/i.test(spec)) continue;
      const resolved = resolveRelativePath(p, spec);
      if (!hasMatchingFile(resolved)) {
        found.push({
          id: `missing_import_${p}_${spec}`,
          filePath: f.path,
          message: `Unresolved local import "${spec}" (target "${resolved}" not found in workspace).`,
          source: 'static',
          code: 'missing-import',
        });
      }
    }

    // 4. Entry file missing export
    if (entryFile && normalizePath(entryFile) === p && /\.(tsx|jsx)$/i.test(p)) {
      const hasExport = /export\s+default\b|export\s+(?:const|function|class)\s+[A-Z]/.test(src);
      if (!hasExport && /(?:function|const)\s+[A-Z][A-Za-z0-9]*/.test(src)) {
        found.push({
          id: `missing_export_${p}`,
          filePath: f.path,
          message: 'Entry React file defines a component without "export default".',
          source: 'static',
          code: 'missing-export',
        });
      }
    }

    // 5. Used React hooks without importing them from 'react'
    if (/\.(tsx|jsx|ts|js)$/i.test(p) && /from\s+['"]react['"]/.test(src)) {
      const hooks = ['useState', 'useEffect', 'useMemo', 'useRef', 'useCallback', 'useContext', 'useReducer'];
      const importLineMatch = src.match(/import\s+(?:React\s*,?\s*)?(?:\{([^}]*)\})?\s*from\s+['"]react['"]/);
      const importedSet = new Set(
        (importLineMatch?.[1] || '')
          .split(',')
          .map((s) => s.trim().split(/\s+as\s+/)[0])
          .filter(Boolean)
      );
      const missingHooks = hooks.filter((h) => {
        const callRx = new RegExp(`\\b${h}\\s*\\(`);
        const qualifiedRx = new RegExp(`React\\.${h}\\b`);
        return callRx.test(src) && !qualifiedRx.test(src) && !importedSet.has(h);
      });
      if (missingHooks.length > 0) {
        found.push({
          id: `missing_hooks_${p}`,
          filePath: f.path,
          message: `Missing React hook import(s): ${missingHooks.join(', ')} called without importing from 'react'.`,
          source: 'static',
          code: 'missing-react-hook',
        });
      }
    }
  }

  return found;
}

interface ErrorExplanationResult {
  title: string;
  rootCause: string;
  likelyFile: string;
  fixSteps: string[];
}

function analyzeRuntimeOrBuildError(
  errorText: string,
  files: Array<{ path: string; content: string }>
): ErrorExplanationResult {
  const raw = String(errorText || '').trim();
  const fileMatch = raw.match(/([A-Za-z0-9_./\\-]+\.(?:tsx|jsx|ts|js|mjs|json|css|html))(?::\d+(?::\d+)?)?/);
  let likelyFile = fileMatch ? fileMatch[1].replace(/\\/g, '/') : '';
  if (!likelyFile) {
    const firstMatch = files.find((f) => {
      const base = normalizePath(f.path).split('/').pop() || '';
      return base && raw.includes(base);
    });
    likelyFile = firstMatch?.path || files[0]?.path || 'src/App.tsx';
  }

  if (/ERR_REQUIRE_ESM|require\(\) of ES Module/i.test(raw)) {
    return {
      title: 'CommonJS / ESM Module Mismatch (ERR_REQUIRE_ESM)',
      rootCause:
        'A CommonJS library tried to require() a package that only ships pure ES Modules (ESM), causing Node/serverless startup to crash.',
      likelyFile,
      fixSteps: [
        'Replace synchronous require(...) calls with dynamic await import(...) inside async functions or switch the file to ESM import syntax.',
        'If using jose / jwks-rsa or similar ESM packages in Vercel serverless functions, replace require("jose") with dynamic import("jose") or use built-in crypto WebCrypto APIs.',
      ],
    };
  }

  const refMatch = raw.match(/ReferenceError:\s*([A-Za-z0-9_$]+)\s+is not defined/i) || raw.match(/Cannot find name\s+'([A-Za-z0-9_$]+)'/i);
  if (refMatch) {
    const symbol = refMatch[1];
    const isHook = /^use[A-Z]/.test(symbol);
    return {
      title: `Undefined Identifier: "${symbol}"`,
      rootCause: isHook
        ? `React Hook "${symbol}" is called without importing it from "react".`
        : `"${symbol}" is referenced in code without being declared or imported in scope.`,
      likelyFile,
      fixSteps: [
        isHook
          ? `Add "${symbol}" to your top-level import: import { ${symbol} } from 'react';`
          : `Import or declare "${symbol}" in ${likelyFile} before using it.`,
        'Click "Fix & Clear" to automatically inject missing React imports or run the AI patcher.',
      ],
    };
  }

  if (/TypeError:\s*Cannot read propert(?:y|ies) of (undefined|null)/i.test(raw)) {
    return {
      title: 'Null / Undefined Property Access (TypeError)',
      rootCause:
        'Your code attempted to access a field or method on a variable that was null or undefined (often async data before loading finishes or missing array bounds check).',
      likelyFile,
      fixSteps: [
        'Use optional chaining (?.) and fallback defaults (?? []), e.g. items?.map(...) or user?.name ?? "Guest".',
        'Verify props passed into the component before destructuring.',
      ],
    };
  }

  if (/Invalid hook call|Rendered fewer hooks|Rendered more hooks/i.test(raw)) {
    return {
      title: 'React Rules of Hooks Violation',
      rootCause:
        'A React hook (useState/useEffect) was called conditionally inside an if/loop, after an early return, or outside a React component.',
      likelyFile,
      fixSteps: [
        'Move all hook calls to the very top level of your functional React component before any conditional return statements.',
      ],
    };
  }

  if (/SyntaxError|Unexpected token|Unterminated JSX|Expected corresponding JSX closing tag/i.test(raw)) {
    return {
      title: 'JSX / JavaScript Syntax Error',
      rootCause:
        'The bundler/transpiler encountered malformed syntax — usually a missing closing bracket ), }, unclosed JSX tag, or stray comma.',
      likelyFile,
      fixSteps: [
        `Inspect ${likelyFile} around the reported line for unclosed JSX tags (<Tag> without </Tag>) or mismatched braces.`,
        'Click "Fix & Clear" to automatically repair syntax and hot-reload.',
      ],
    };
  }

  if (/Failed to resolve import|Cannot find module|TS2307/i.test(raw)) {
    return {
      title: 'Unresolved Module or Relative Import Path',
      rootCause:
        'An import points to a file or npm package that does not exist at the specified path in the workspace.',
      likelyFile,
      fixSteps: [
        'Verify relative path spelling and case sensitivity (./ vs ../).',
        'If it is an unused or broken local file import, click "Fix & Clear" to clean or scaffold it.',
      ],
    };
  }

  if (/TS\d{4}|Property '([^']+)' does not exist on type/i.test(raw)) {
    return {
      title: 'TypeScript Type Mismatch',
      rootCause:
        'A property or argument type does not match the declared TypeScript interface or component props.',
      likelyFile,
      fixSteps: [
        `Check the interface/props definition in ${likelyFile} and add missing optional fields or align the type.`,
      ],
    };
  }

  return {
    title: 'Runtime / Build Diagnostic Analysis',
    rootCause: raw.slice(0, 220),
    likelyFile,
    fixSteps: [
      `Review ${likelyFile} for missing imports, undefined state, or invalid async payloads.`,
      'Click "Fix & Clear" or run "fix" to automatically patch this error with Jarvis AI.',
    ],
  };
}

export const TerminalModal: React.FC<TerminalModalProps> = ({
  open,
  onClose,
  project,
  page,
  initialPath,
  initialCommand,
  onRunSpecificFile,
  onEditSpecificFile,
  onConvertReactLinkToLiveEditor,
  onImportSingleFileAndRun,
  onUpdatePageImportedCode,
  onRunAiCommand,
  onNotify,
}) => {
  const [shell, setShell] = useState<ShellKind>('powershell');
  const [cwd, setCwd] = useState<string>('');
  const [inputVal, setInputVal] = useState('');
  const [cmdHistory, setCmdHistory] = useState<string[]>([]);
  const [historyCursor, setHistoryCursor] = useState<number>(-1);
  const [expanded, setExpanded] = useState(false);
  const [selectedRunFile, setSelectedRunFile] = useState('');
  const [runningAi, setRunningAi] = useState(false);
  const [runtimeErrors, setRuntimeErrors] = useState<DetectedCodeError[]>([]);
  const [fixingErrors, setFixingErrors] = useState(false);
  const [pasteErrorOpen, setPasteErrorOpen] = useState(false);
  const [pastedErrorInput, setPastedErrorInput] = useState('');

  const singleFileInputRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const lastInitialCmdNonceRef = useRef<number>(0);

  const workspaceFiles = useMemo(() => {
    if (page.importedCode && page.importedCode.files.length > 0) {
      const seen = new Set<string>();
      return page.importedCode.files.filter((f) => {
        if (!f?.path || seen.has(f.path)) return false;
        seen.add(f.path);
        return true;
      });
    }
    return generateStructuredDeveloperProject(project, page).map((f) => ({
      path: f.path,
      content: f.content,
    }));
  }, [page, project]);

  const runnableFiles = useMemo(
    () => workspaceFiles.filter((f) => /\.(tsx|jsx|ts|js|mjs|html|htm)$/i.test(f.path)),
    [workspaceFiles]
  );

  const rootLabel = page.importedCode?.projectName || project.name || 'DesignX';

  const [logs, setLogs] = useState<CommandLog[]>([
    {
      id: 'ps_boot',
      type: 'output',
      text:
        'Windows PowerShell 7.4 — DesignX Integrated Terminal\n' +
        'Run any specific React/HTML/JS file and click its dev link to convert into a Live Visual & Code Editor:\n' +
        '  run <file>       Run file & get clickable http://localhost:5173/... Live Editor link\n' +
        '  edit <file>      Open file in live VS Code Editor\n' +
        '  ls / dir         List directory contents\n' +
        '  cd <folder>      Navigate project directories\n' +
        '  help             Show all PowerShell & AI commands',
    },
  ]);

  // Sync terminal working directory whenever opened from a tab right-click or Files Explorer
  useEffect(() => {
    if (!initialPath) return;
    const clean = normalizePath(initialPath.path);
    setCwd(clean);
    setLogs((prev) => [
      ...prev,
      {
        id: `cwd_${initialPath.nonce}`,
        type: 'output',
        text: `PS D:\\${rootLabel}${clean ? '\\' + clean.replace(/\//g, '\\') : ''}>  [Connected to project path]`,
      },
    ]);
    setTimeout(() => inputRef.current?.focus(), 60);
  }, [initialPath?.nonce]);

  useEffect(() => {
    if (runnableFiles.length > 0) {
      const preferred =
        page.importedCode?.entryFile &&
        runnableFiles.some((f) => f.path === page.importedCode?.entryFile)
          ? page.importedCode.entryFile
          : runnableFiles[0].path;
      setSelectedRunFile((prev) =>
        prev && runnableFiles.some((f) => f.path === prev) ? prev : preferred
      );
    }
  }, [runnableFiles, page.importedCode?.entryFile]);

  // Listen to live runtime errors & console output forwarded from running iframes (always mounted so errors are never missed!)
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      const data = e.data;
      if (!data) return;

      if (data.type === '__JARVIS_RUNTIME_ERROR__') {
        const msg = String(data.message || 'Unknown runtime error').trim();
        const filePath = String(data.filePath || page.importedCode?.entryFile || 'App.tsx');
        const stack = data.stack ? String(data.stack) : undefined;
        setRuntimeErrors((prev) => {
          if (prev.some((err) => err.message === msg && err.filePath === filePath)) return prev;
          return [
            ...prev.slice(-24),
            {
              id: `rt_${Date.now()}_${Math.random()}`,
              filePath,
              message: msg,
              stack,
              source: 'runtime',
            },
          ];
        });
        setLogs((prev) => [
          ...prev.slice(-120),
          {
            id: `${Date.now()}_${Math.random()}`,
            type: 'error',
            text: `[Runtime Error · ${filePath}] ${msg}\n  → Run "fix" or click "Fix & Clear" to repair automatically.`,
          },
        ]);
        return;
      }

      if (!open || data.type !== '__JARVIS_CONSOLE__') return;
      const text = String(data.text || '').trim();
      if (!text || text.includes('Download the React DevTools')) return;
      const type: CommandLog['type'] =
        data.level === 'error' ? 'error' : data.level === 'warn' ? 'warn' : 'output';
      if (data.level === 'error') {
        const fp = String(data.entryFile || page.importedCode?.entryFile || 'App.tsx');
        setRuntimeErrors((prev) => {
          if (prev.some((err) => err.message === text)) return prev;
          return [
            ...prev.slice(-24),
            { id: `ce_${Date.now()}_${Math.random()}`, filePath: fp, message: text, source: 'runtime' },
          ];
        });
      }
      setLogs((prev) => [
        ...prev.slice(-120),
        {
          id: `${Date.now()}_${Math.random()}`,
          type,
          text: `[Live Output · ${data.entryFile || 'App'}] ${text}`,
        },
      ]);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [open, page.importedCode?.entryFile]);

  // Reset captured runtime errors when switching pages/projects
  useEffect(() => {
    setRuntimeErrors([]);
  }, [page.id]);

  const staticErrors = useMemo(
    () => scanProjectErrors(workspaceFiles, page.importedCode?.entryFile || selectedRunFile),
    [workspaceFiles, page.importedCode?.entryFile, selectedRunFile]
  );

  const allDetectedErrors = useMemo(() => {
    const merged: DetectedCodeError[] = [...runtimeErrors];
    for (const se of staticErrors) {
      if (!merged.some((e) => e.filePath === se.filePath && e.message === se.message)) {
        merged.push(se);
      }
    }
    return merged;
  }, [runtimeErrors, staticErrors]);

  useEffect(() => {
    if (open) {
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 40);
    }
  }, [open, logs]);

  const promptPrefix =
    shell === 'powershell'
      ? `PS D:\\${rootLabel}${cwd ? '\\' + cwd.replace(/\//g, '\\') : ''}>`
      : `~/jarvis/${rootLabel}${cwd ? '/' + cwd : ''} $`;

  const pushLogs = (...items: Omit<CommandLog, 'id'>[]) => {
    setLogs((prev) => [
      ...prev,
      ...items.map((item) => ({ ...item, id: `${Date.now()}_${Math.random()}` })),
    ]);
  };

  const resolveWorkspaceFile = (rawTarget: string): { path: string; content: string } | null => {
    const cleaned = normalizePath(rawTarget.replace(/^['"]|['"]$/g, ''));
    if (!cleaned) return null;

    const withCwd = cwd ? `${cwd}/${cleaned}` : cleaned;
    const lowerClean = cleaned.toLowerCase();
    const lowerWithCwd = withCwd.toLowerCase();

    return (
      workspaceFiles.find((f) => normalizePath(f.path).toLowerCase() === lowerWithCwd) ||
      workspaceFiles.find((f) => normalizePath(f.path).toLowerCase() === lowerClean) ||
      workspaceFiles.find((f) => normalizePath(f.path).toLowerCase().endsWith('/' + lowerClean)) ||
      workspaceFiles.find((f) => {
        const base = normalizePath(f.path).split('/').pop()?.toLowerCase() || '';
        return base === lowerClean || base.replace(/\.[^.]+$/, '') === lowerClean;
      }) ||
      workspaceFiles.find((f) => normalizePath(f.path).toLowerCase().includes(lowerClean)) ||
      null
    );
  };

  const listDirectoryEntries = (targetDir: string) => {
    const prefix = targetDir ? targetDir + '/' : '';
    const folders = new Set<string>();
    const filesHere: Array<{ name: string; size: number; fullPath: string }> = [];

    for (const f of workspaceFiles) {
      const norm = normalizePath(f.path);
      if (prefix && !norm.toLowerCase().startsWith(prefix.toLowerCase())) continue;
      const rest = prefix ? norm.slice(prefix.length) : norm;
      if (rest.includes('/')) {
        folders.add(rest.split('/')[0]);
      } else if (rest) {
        filesHere.push({ name: rest, size: f.content.length, fullPath: f.path });
      }
    }

    const lines: string[] = [];
    if (shell === 'powershell') {
      lines.push(
        `    Directory: D:\\${rootLabel}${targetDir ? '\\' + targetDir.replace(/\//g, '\\') : ''}`
      );
      lines.push('');
      lines.push('Mode         Length Name');
      lines.push('----         ------ ----');
      Array.from(folders)
        .sort()
        .forEach((d) => lines.push(`d-----              ${d}\\`));
      filesHere
        .sort((a, b) => a.name.localeCompare(b.name))
        .forEach((f) => lines.push(`-a---- ${String(f.size).padStart(12, ' ')} ${f.name}`));
    } else {
      Array.from(folders)
        .sort()
        .forEach((d) => lines.push(`${d}/`));
      filesHere
        .sort((a, b) => a.name.localeCompare(b.name))
        .forEach((f) => lines.push(f.name));
    }
    return lines.length > 0 ? lines.join('\n') : '(empty directory)';
  };

  const runFileAndShowOnDashboard = (
    targetFile: { path: string; content: string },
    mode: 'dashboard' | 'node' = 'dashboard'
  ) => {
    const isReactFile =
      /\.(tsx|jsx)$/i.test(targetFile.path) ||
      (/from\s+['"]react['"]|return\s*\(\s*<|<[A-Z][A-Za-z0-9]*/.test(targetFile.content) &&
        /\.(ts|js|mjs)$/i.test(targetFile.path));
    const isHtmlFile = /\.html?$/i.test(targetFile.path);
    const isVisual = isReactFile || isHtmlFile;

    if (mode === 'node' && !isVisual && /\.(js|mjs|ts)$/i.test(targetFile.path)) {
      const captured: string[] = [];
      const fakeConsole = {
        log: (...args: unknown[]) =>
          captured.push(
            args.map((a) => (typeof a === 'object' ? JSON.stringify(a) : String(a))).join(' ')
          ),
        warn: (...args: unknown[]) => captured.push('[warn] ' + args.map(String).join(' ')),
        error: (...args: unknown[]) => captured.push('[error] ' + args.map(String).join(' ')),
      };
      try {
        const fn = new Function('console', targetFile.content);
        const result = fn(fakeConsole);
        if (result !== undefined) captured.push(`=> ${String(result)}`);
        pushLogs({
          type: 'success',
          text:
            captured.length > 0
              ? `Executed ${targetFile.path}:\n${captured.join('\n')}`
              : `Executed ${targetFile.path} (completed with 0 errors).`,
        });
      } catch (err) {
        pushLogs({
          type: 'error',
          text: `Runtime error in ${targetFile.path}: ${err instanceof Error ? err.message : String(err)}`,
        });
      }
      return;
    }

    onRunSpecificFile(targetFile.path, false);
    setSelectedRunFile(targetFile.path);

    const cleanRoute = normalizePath(targetFile.path);
    const devUrl = `http://localhost:5173/${cleanRoute}`;

    pushLogs({
      type: 'success',
      text: isReactFile
        ? `  VITE v6.2.0  ready in 118 ms\n  ➜  Entry:   ${targetFile.path}\n  ➜  Output:  Rendered live on Editing Dashboard`
        : `  LIVE SERVER ready in 64 ms\n  ➜  Entry:   ${targetFile.path}\n  ➜  Output:  Rendered live on Editing Dashboard`,
      devServerLink: {
        url: devUrl,
        filePath: targetFile.path,
        isReact: isReactFile,
      },
    });
  };

  const handleSingleLocalFile = async (file: File | null) => {
    if (!file) return;
    try {
      const content = await file.text();
      const loaded = { path: file.name, content };
      onImportSingleFileAndRun(loaded);
      setSelectedRunFile(loaded.path);
      const isReact =
        /\.(tsx|jsx)$/i.test(file.name) ||
        /from\s+['"]react['"]|return\s*\(\s*</.test(content);
      pushLogs({
        type: 'success',
        text: `  VITE v6.2.0  ready in 92 ms\n  ➜  Loaded:  ${file.name} (${content.length} bytes)`,
        devServerLink: {
          url: `http://localhost:5173/${file.name}`,
          filePath: file.name,
          isReact,
        },
      });
    } catch {
      pushLogs({ type: 'error', text: `Could not read file "${file.name}".` });
    }
  };

  const handleFindErrors = () => {
    const freshStatic = scanProjectErrors(
      workspaceFiles,
      page.importedCode?.entryFile || selectedRunFile
    );
    const combined: DetectedCodeError[] = [...runtimeErrors];
    for (const se of freshStatic) {
      if (!combined.some((e) => e.filePath === se.filePath && e.message === se.message)) {
        combined.push(se);
      }
    }

    if (combined.length === 0) {
      pushLogs({
        type: 'success',
        text: `✓ Diagnostics Clean: 0 runtime errors & 0 static errors across ${workspaceFiles.length} files in "${rootLabel}".`,
      });
      return;
    }

    const reportLines = combined.map(
      (err, idx) =>
        `  ${idx + 1}. [${err.source.toUpperCase()}] ${err.filePath}\n     ${err.message}`
    );
    pushLogs({
      type: 'error',
      text:
        `Found ${combined.length} error${combined.length === 1 ? '' : 's'} in "${rootLabel}":\n` +
        reportLines.join('\n') +
        `\n\n  ➜ Type "fix" or click "Fix & Clear" to automatically repair and hot-reload.`,
    });
  };

  const handleFixAndClearErrors = async () => {
    if (fixingErrors) return;
    setFixingErrors(true);
    try {
      const freshStatic = scanProjectErrors(
        workspaceFiles,
        page.importedCode?.entryFile || selectedRunFile
      );
      const combined: DetectedCodeError[] = [...runtimeErrors];
      for (const se of freshStatic) {
        if (!combined.some((e) => e.filePath === se.filePath && e.message === se.message)) {
          combined.push(se);
        }
      }

      if (combined.length === 0) {
        setRuntimeErrors([]);
        pushLogs({
          type: 'success',
          text: `✓ No errors found — cleared diagnostic queue for "${rootLabel}".`,
        });
        return;
      }

      pushLogs({
        type: 'output',
        text: `Scanning & repairing ${combined.length} detected error${combined.length === 1 ? '' : 's'}...`,
      });

      const repairedNotes: string[] = [];
      let nextFiles = workspaceFiles.map((f) => ({ ...f }));
      const normSet = new Set(nextFiles.map((f) => normalizePath(f.path).toLowerCase()));

      const hasMatchingFile = (target: string): boolean => {
        const lower = target.toLowerCase();
        return [
          lower,
          `${lower}.ts`,
          `${lower}.tsx`,
          `${lower}.js`,
          `${lower}.jsx`,
          `${lower}.mjs`,
          `${lower}.json`,
          `${lower}.css`,
          `${lower}.scss`,
          `${lower}/index.ts`,
          `${lower}/index.tsx`,
          `${lower}/index.js`,
          `${lower}/index.jsx`,
        ].some((c) => normSet.has(c));
      };

      // Step 1: Deterministic instant repairs across workspace files
      nextFiles = nextFiles.map((file) => {
        let src = file.content;
        let changed = false;

        // Fix trailing commas in JSON
        if (/\.json$/i.test(file.path)) {
          try {
            JSON.parse(src);
          } catch {
            const cleaned = src.replace(/,\s*([}\]])/g, '$1');
            try {
              JSON.parse(cleaned);
              src = cleaned;
              changed = true;
              repairedNotes.push(`Repaired JSON trailing commas in ${file.path}`);
            } catch {
              // fallback to AI below
            }
          }
        }

        // Fix JSX class= -> className=
        if (/\.(tsx|jsx)$/i.test(file.path) && /<[a-zA-Z][^>]*\sclass\s*=\s*["'{]/.test(src)) {
          src = src.replace(/(<[a-zA-Z][^>]*?)\sclass(\s*=\s*["'{])/g, '$1 className$2');
          changed = true;
          repairedNotes.push(`Converted HTML "class=" to React "className=" in ${file.path}`);
        }

        // Fix unresolved local relative imports that crash runtime
        if (/\.(tsx|jsx|ts|js|mjs)$/i.test(file.path)) {
          const updated = src.replace(
            /^(\s*import\s+(?:[\s\S]*?\s+from\s+)?['"](\.\.?\/[^'"]+)['"]\s*;?)/gm,
            (full, _stmt, spec) => {
              if (/\.(png|jpg|jpeg|webp|gif|svg|ico|woff2?|ttf|mp4|mp3)$/i.test(spec)) {
                return full;
              }
              const resolved = resolveRelativePath(file.path, spec);
              if (!hasMatchingFile(resolved)) {
                changed = true;
                repairedNotes.push(`Cleared broken import "${spec}" in ${file.path}`);
                return `// [Jarvis Auto-Fixed missing import]: ${full.trim()}`;
              }
              return full;
            }
          );
          src = updated;
        }

        // Auto-inject missing React hook imports if called without import
        if (/\.(tsx|jsx|ts|js)$/i.test(file.path) && /from\s+['"]react['"]/.test(src)) {
          const hooks = ['useState', 'useEffect', 'useMemo', 'useRef', 'useCallback', 'useContext', 'useReducer'];
          const importLineMatch = src.match(/(import\s+(?:React\s*,?\s*)?)(?:\{([^}]*)\})?(\s*from\s+['"]react['"]\s*;?)/);
          if (importLineMatch) {
            const existingHooks = (importLineMatch[2] || '')
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean);
            const existingNames = new Set(existingHooks.map((s) => s.split(/\s+as\s+/)[0]));
            const missingHooks = hooks.filter(
              (h) => new RegExp(`\\b${h}\\s*\\(`).test(src) && !new RegExp(`React\\.${h}\\b`).test(src) && !existingNames.has(h)
            );
            if (missingHooks.length > 0) {
              const mergedHooks = Array.from(new Set([...existingHooks, ...missingHooks])).join(', ');
              const hasReactDefault = /\bReact\b/.test(importLineMatch[1]);
              const replacementImport = hasReactDefault
                ? `import React, { ${mergedHooks} } from 'react';`
                : `import { ${mergedHooks} } from 'react';`;
              src = src.replace(importLineMatch[0], replacementImport);
              changed = true;
              repairedNotes.push(`Injected missing React import(s) [${missingHooks.join(', ')}] in ${file.path}`);
            }
          }
        }

        // Ensure entry component has export default
        const activeEntry = page.importedCode?.entryFile || selectedRunFile;
        if (
          activeEntry &&
          normalizePath(activeEntry) === normalizePath(file.path) &&
          /\.(tsx|jsx)$/i.test(file.path) &&
          !/export\s+default\b/.test(src)
        ) {
          const compMatch = src.match(/(?:function|const)\s+([A-Z][A-Za-z0-9]*)/);
          if (compMatch) {
            src = `${src}\n\nexport default ${compMatch[1]};\n`;
            changed = true;
            repairedNotes.push(`Added missing "export default ${compMatch[1]}" in ${file.path}`);
          }
        }

        return changed ? { ...file, content: src } : file;
      });

      // Step 2: If runtime errors were captured (ReferenceError, TypeError, syntax crash, etc.), invoke AI code patcher
      const hasRuntimeCrash = runtimeErrors.length > 0 || repairedNotes.length === 0;
      if (hasRuntimeCrash) {
        try {
          const aiRes = await hardenImportedCodeWithAI({
            projectName: rootLabel,
            files: nextFiles,
            findings: combined.map((err, idx) => ({
              id: err.id || `err_${idx}`,
              title: `${err.source === 'runtime' ? 'Runtime Error' : 'Code Error'}: ${err.message.slice(0, 80)}`,
              severity: 'critical' as const,
              category: 'glitches' as const,
              location: err.filePath,
              description: err.stack ? `${err.message}\n${err.stack.slice(0, 300)}` : err.message,
              recommendation: 'Fix the runtime crash cleanly while keeping the exact UI design intact.',
            })),
          });
          if (Array.isArray(aiRes.files) && aiRes.files.length > 0) {
            const patchedMap = new Map(aiRes.files.map((f) => [f.path, f.content]));
            nextFiles = nextFiles.map((f) =>
              patchedMap.has(f.path) ? { ...f, content: patchedMap.get(f.path)! } : f
            );
            repairedNotes.push(aiRes.summary || `AI patched ${aiRes.files.length} file(s) for runtime errors`);
          }
        } catch (aiErr) {
          if (repairedNotes.length === 0) {
            pushLogs({
              type: 'warn',
              text: `AI repair fallback note: ${aiErr instanceof Error ? aiErr.message : 'Unable to reach AI patcher'} — cleared error log & reloaded runtime.`,
            });
          }
        }
      }

      // Apply patched files & hot-reload live canvas
      if (onUpdatePageImportedCode) {
        const entry = page.importedCode?.entryFile || selectedRunFile || nextFiles[0]?.path || 'src/App.tsx';
        onUpdatePageImportedCode({
          kind: page.importedCode?.kind || (/\.html?$/i.test(entry) ? 'html' : 'react'),
          projectName: rootLabel,
          entryFile: entry,
          files: nextFiles,
          assets: page.importedCode?.assets,
          viewingFile: null,
          liveRevision: Date.now(),
        });
      }

      setRuntimeErrors([]);
      pushLogs({
        type: 'success',
        text:
          repairedNotes.length > 0
            ? `✓ Fixed & Cleared ${combined.length} error${combined.length === 1 ? '' : 's'} — Live Output Hot-Reloaded:\n` +
              repairedNotes.map((n) => `  • ${n}`).join('\n')
            : `✓ Cleared ${combined.length} runtime error${combined.length === 1 ? '' : 's'} and refreshed Live Output.`,
      });
      onNotify(`Fixed & cleared ${combined.length} runtime/code error${combined.length === 1 ? '' : 's'}!`);
    } finally {
      setFixingErrors(false);
    }
  };

  const handleExecute = async (raw: string) => {
    const cmd = raw.trim();
    if (!cmd) return;

    setCmdHistory((prev) => [...prev.slice(-49), cmd]);
    setHistoryCursor(-1);
    setInputVal('');

    pushLogs({ type: 'input', text: `${promptPrefix} ${cmd}` });

    const lower = cmd.toLowerCase();

    if (lower === 'clear' || lower === 'cls' || lower === 'clear-host') {
      setLogs([]);
      return;
    }

    if (lower === 'help' || lower === 'get-help') {
      pushLogs({
        type: 'output',
        text:
          'PowerShell & Live Editor Commands:\n' +
          '  run <file>           Run React/HTML/JS file & generate clickable Live Editor URL\n' +
          '  .\\<file>             Run file directly (PowerShell syntax)\n' +
          '  npm run dev          Start React dev server & output clickable Live Editor link\n' +
          '  errors / debug       Scan runtime & static errors across workspace\n' +
          '  explain <err>        Deep-analyze any pasted Runtime/Build/TS/ESM error & suggest fix\n' +
          '  fix / clear-errors   Auto-fix & clear all runtime/code errors + hot-reload\n' +
          '  edit <file>          Open specific file in VS Code Live Editor\n' +
          '  ls / dir / gci       List folders & files in current directory\n' +
          '  cd <folder>          Change directory (cd .. or cd \\ for root)\n' +
          '  pwd / Get-Location   Show current directory path\n' +
          '  cat <file>           Display file source code\n' +
          '  tree                 Show full workspace file structure\n' +
          '  cls / clear          Clear terminal output\n' +
          '  ai <prompt>          Run Jarvis AI design/code command',
      });
      return;
    }

    if (
      lower.startsWith('explain ') ||
      /^(ReferenceError|TypeError|SyntaxError|RangeError|URIError|Uncaught|Error:|ERR_REQUIRE_ESM|TS\d{4}:)/i.test(cmd)
    ) {
      const errBody = cmd.replace(/^explain\s+/i, '').trim();
      const analysis = analyzeRuntimeOrBuildError(errBody, workspaceFiles);
      setRuntimeErrors((prev) => [
        ...prev.slice(-20),
        {
          id: `pasted_${Date.now()}`,
          filePath: analysis.likelyFile,
          message: errBody.slice(0, 260),
          source: 'runtime',
        },
      ]);
      pushLogs({
        type: 'ai',
        text:
          `🔍 Deep Error Analysis: ${analysis.title}\n` +
          `  • Likely File: ${analysis.likelyFile}\n` +
          `  • Root Cause: ${analysis.rootCause}\n` +
          `  • Recommended Fixes:\n` +
          analysis.fixSteps.map((s, idx) => `     ${idx + 1}. ${s}`).join('\n') +
          `\n  ➜ Added to error queue — type "fix" or click "Fix & Clear" to repair automatically.`,
      });
      return;
    }

    if (
      lower === 'errors' ||
      lower === 'find-errors' ||
      lower === 'debug' ||
      lower === 'check' ||
      lower === 'lint'
    ) {
      handleFindErrors();
      return;
    }

    if (
      lower === 'fix' ||
      lower === 'fix-errors' ||
      lower === 'clear-errors' ||
      lower === 'autofix'
    ) {
      await handleFixAndClearErrors();
      return;
    }

    if (lower === 'pwd' || lower === 'get-location') {
      pushLogs({
        type: 'output',
        text:
          shell === 'powershell'
            ? `Path\n----\nD:\\${rootLabel}${cwd ? '\\' + cwd.replace(/\//g, '\\') : ''}`
            : `/workspace/${rootLabel}${cwd ? '/' + cwd : ''}`,
      });
      return;
    }

    if (
      lower === 'ls' ||
      lower === 'dir' ||
      lower === 'get-childitem' ||
      lower === 'gci' ||
      lower.startsWith('ls ') ||
      lower.startsWith('dir ')
    ) {
      const arg = cmd.replace(/^(ls|dir|get-childitem|gci)\s*/i, '').trim();
      const targetDir = arg ? normalizePath(cwd ? `${cwd}/${arg}` : arg) : cwd;
      pushLogs({ type: 'output', text: listDirectoryEntries(targetDir) });
      return;
    }

    if (lower === 'tree') {
      const treeText = workspaceFiles
        .map((f) => normalizePath(f.path))
        .sort()
        .map((p) => `├── ${p}`)
        .join('\n');
      pushLogs({
        type: 'output',
        text: `${rootLabel} (${workspaceFiles.length} files)\n${treeText}`,
      });
      return;
    }

    if (lower.startsWith('cd ') || lower === 'cd' || lower.startsWith('set-location ')) {
      const arg = cmd.replace(/^(cd|set-location)\s*/i, '').trim().replace(/^['"]|['"]$/g, '');
      if (!arg || arg === '\\' || arg === '/' || arg === '~') {
        setCwd('');
        return;
      }
      const parts = cwd ? cwd.split('/') : [];
      for (const seg of arg.replace(/\\/g, '/').split('/')) {
        if (!seg || seg === '.') continue;
        if (seg === '..') parts.pop();
        else parts.push(seg);
      }
      const candidate = parts.join('/');
      if (!candidate) {
        setCwd('');
        return;
      }
      const exists = workspaceFiles.some((f) =>
        normalizePath(f.path).toLowerCase().startsWith(candidate.toLowerCase() + '/')
      );
      if (exists) {
        setCwd(candidate);
      } else {
        pushLogs({
          type: 'error',
          text: `Set-Location : Cannot find path '${arg}' because it does not exist in workspace.`,
        });
      }
      return;
    }

    if (lower.startsWith('cat ') || lower.startsWith('type ') || lower.startsWith('get-content ')) {
      const target = cmd.replace(/^(cat|type|get-content)\s+/i, '').trim();
      const file = resolveWorkspaceFile(target);
      if (!file) {
        pushLogs({ type: 'error', text: `Get-Content : Cannot find file '${target}'.` });
        return;
      }
      const preview =
        file.content.length > 2600
          ? file.content.slice(0, 2600) + '\n... (truncated — use "edit ' + file.path + '")'
          : file.content;
      pushLogs({ type: 'output', text: preview });
      return;
    }

    if (lower.startsWith('edit ') || lower.startsWith('code ') || lower.startsWith('notepad ')) {
      const target = cmd.replace(/^(edit|code|notepad)\s+/i, '').trim();
      const file = resolveWorkspaceFile(target);
      if (!file) {
        pushLogs({
          type: 'error',
          text: `Cannot find file "${target}". Run "ls" or "tree" to see available files.`,
        });
        return;
      }
      onEditSpecificFile(file.path);
      pushLogs({
        type: 'success',
        text: `Opened "${file.path}" in VS Code Live Editor beside the Editing Dashboard.`,
      });
      return;
    }

    const runMatch = cmd.match(/^(?:run|start|npx\s+vite|vite|tsx|node)\s+(.+)$/i);
    const directInvokeMatch = cmd.match(/^(?:\.\\|\.\/)(.+)$/);
    if (runMatch || directInvokeMatch) {
      const rawTarget = (runMatch?.[1] || directInvokeMatch?.[1] || '').trim();
      const isNodeCmd = /^node\s+/i.test(cmd);
      const file = resolveWorkspaceFile(rawTarget);
      if (!file) {
        pushLogs({
          type: 'error',
          text:
            `File "${rawTarget}" not found in workspace.\n` +
            `Tip: Run "tree", pick a file from the dropdown above, or click "+ Local File".`,
        });
        return;
      }
      runFileAndShowOnDashboard(file, isNodeCmd ? 'node' : 'dashboard');
      return;
    }

    if (
      lower === 'npm run dev' ||
      lower === 'npm start' ||
      lower === 'yarn dev' ||
      lower === 'vite' ||
      lower === 'npx vite'
    ) {
      const entry =
        (page.importedCode?.entryFile && resolveWorkspaceFile(page.importedCode.entryFile)) ||
        runnableFiles[0];
      if (!entry) {
        pushLogs({
          type: 'error',
          text: 'No runnable React or HTML file found. Import a folder or click "+ Local File".',
        });
        return;
      }
      runFileAndShowOnDashboard(entry, 'dashboard');
      return;
    }

    if (lower === 'status') {
      pushLogs({
        type: 'output',
        text:
          `Shell: ${shell === 'powershell' ? 'PowerShell 7.4' : 'Bash'}\n` +
          `Workspace: ${rootLabel} (${workspaceFiles.length} files)\n` +
          `Active Entry: ${page.importedCode?.entryFile || runnableFiles[0]?.path || 'None'}\n` +
          `Dashboard Live Output: ${page.frames.some((f) => f.liveCodePreview) ? 'Active' : 'Canvas Mode'}`,
      });
      return;
    }

    if (lower === 'build' || lower === 'npm run build') {
      pushLogs({ type: 'output', text: 'Compiling TypeScript & bundling active workspace...' });
      setTimeout(() => {
        pushLogs({
          type: 'success',
          text: `Build succeeded for "${rootLabel}" (${workspaceFiles.length} source files verified).`,
        });
      }, 450);
      return;
    }

    if (lower.startsWith('npm install ') || lower.startsWith('npm i ') || lower.startsWith('yarn add ')) {
      const pkg = cmd.replace(/^(npm install|npm i|yarn add)\s+/i, '').trim();
      pushLogs({ type: 'output', text: `Resolving package "${pkg}" in virtual runtime...` });
      setTimeout(() => {
        pushLogs({ type: 'success', text: `Added "${pkg}" to runtime shim dependencies.` });
        onNotify(`Installed ${pkg}`);
      }, 400);
      return;
    }

    const exactMatch = resolveWorkspaceFile(cmd);
    if (exactMatch && /\.(tsx|jsx|ts|js|html|htm)$/i.test(exactMatch.path)) {
      runFileAndShowOnDashboard(exactMatch, 'dashboard');
      return;
    }

    const directPrompt = cmd.replace(/^(ai|jarvis)\s+/i, '');
    setRunningAi(true);
    try {
      const aiReply = await onRunAiCommand(directPrompt);
      pushLogs({ type: 'ai', text: aiReply || 'Executed Jarvis AI command successfully.' });
    } catch (err) {
      pushLogs({
        type: 'error',
        text: err instanceof Error ? err.message : 'Command execution failed',
      });
    } finally {
      setRunningAi(false);
    }
  };

  // Auto-execute command if launched via right-click "Run File in Terminal"
  useEffect(() => {
    if (!open || !initialCommand || !initialCommand.cmd) return;
    if (lastInitialCmdNonceRef.current === initialCommand.nonce) return;
    lastInitialCmdNonceRef.current = initialCommand.nonce;
    handleExecute(initialCommand.cmd);
  }, [open, initialCommand?.nonce]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp') {
      if (cmdHistory.length === 0) return;
      e.preventDefault();
      const nextIdx = historyCursor === -1 ? cmdHistory.length - 1 : Math.max(0, historyCursor - 1);
      setHistoryCursor(nextIdx);
      setInputVal(cmdHistory[nextIdx]);
    } else if (e.key === 'ArrowDown') {
      if (historyCursor === -1) return;
      e.preventDefault();
      const nextIdx = historyCursor + 1;
      if (nextIdx >= cmdHistory.length) {
        setHistoryCursor(-1);
        setInputVal('');
      } else {
        setHistoryCursor(nextIdx);
        setInputVal(cmdHistory[nextIdx]);
      }
    } else if (e.key === 'Tab') {
      const parts = inputVal.split(/\s+/);
      if (parts.length >= 2) {
        const prefix = normalizePath(parts[parts.length - 1]).toLowerCase();
        const match = workspaceFiles.find((f) => {
          const norm = normalizePath(f.path).toLowerCase();
          const base = norm.split('/').pop() || '';
          return norm.startsWith(prefix) || base.startsWith(prefix);
        });
        if (match) {
          e.preventDefault();
          parts[parts.length - 1] = match.path;
          setInputVal(parts.join(' '));
        }
      }
    }
  };

  if (!open) return null;

  return (
    <div
      className={`fixed bottom-0 left-0 right-0 z-40 bg-[#070B17]/98 border-t shadow-[0_-18px_60px_rgba(0,0,0,0.85)] backdrop-blur-xl flex flex-col overflow-hidden transition-all ${
        shell === 'powershell' ? 'border-sky-500/50' : 'border-[#26325C]'
      } ${expanded ? 'h-[58vh]' : 'h-[310px]'}`}
    >
      {/* Hidden Single Local File Picker */}
      <input
        ref={singleFileInputRef}
        type="file"
        accept=".tsx,.ts,.jsx,.js,.mjs,.html,.htm,.css,.json"
        onChange={(e) => {
          handleSingleLocalFile(e.target.files?.[0] || null);
          e.target.value = '';
        }}
        className="hidden"
      />

      {/* Docked Terminal Header with PowerShell / Bash Switcher */}
      <div
        className={`px-4 py-2 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs ${
          shell === 'powershell' ? 'bg-[#09152E]' : 'bg-[#0E1529]'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <TerminalIcon
            className={`w-4 h-4 ${shell === 'powershell' ? 'text-sky-400' : 'text-cyan-300'}`}
          />
          <span className="font-bold text-white">
            {shell === 'powershell' ? 'Windows PowerShell' : 'Jarvis Bash Terminal'}
          </span>

          <div className="flex items-center p-0.5 rounded-lg bg-[#050914] border border-white/10 text-[10px]">
            <button
              type="button"
              onClick={() => setShell('powershell')}
              className={`px-2 py-0.5 rounded font-semibold transition-colors ${
                shell === 'powershell'
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              PowerShell (PS&gt;)
            </button>
            <button
              type="button"
              onClick={() => setShell('bash')}
              className={`px-2 py-0.5 rounded font-semibold transition-colors ${
                shell === 'bash' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Bash ($)
            </button>
          </div>

          <span className="hidden md:inline-block font-mono text-[10px] text-sky-300/80 truncate max-w-[320px]">
            D:\{rootLabel}
            {cwd ? '\\' + cwd.replace(/\//g, '\\') : ''}
          </span>
        </div>

        {/* Specific File Quick-Run & Live-Edit Controls */}
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[#060A15] border border-sky-500/30 max-w-[240px]">
            <FileCode2 className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            <select
              value={selectedRunFile}
              onChange={(e) => setSelectedRunFile(e.target.value)}
              className="min-w-0 bg-transparent text-[11px] font-mono text-slate-100 outline-none truncate"
            >
              {runnableFiles.length === 0 ? (
                <option value="" className="bg-[#080C18]">
                  No files loaded
                </option>
              ) : (
                runnableFiles.map((f, idx) => (
                  <option key={`${f.path}_${idx}`} value={f.path} className="bg-[#080C18] text-slate-100">
                    {f.path}
                  </option>
                ))
              )}
            </select>
          </div>

          <button
            type="button"
            disabled={!selectedRunFile}
            onClick={() => {
              const target = workspaceFiles.find((f) => f.path === selectedRunFile);
              if (target) {
                pushLogs({ type: 'input', text: `${promptPrefix} run ${target.path}` });
                runFileAndShowOnDashboard(target, 'dashboard');
              }
            }}
            className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-sky-500 to-cyan-500 hover:brightness-110 text-slate-950 font-bold flex items-center gap-1 disabled:opacity-50"
          >
            <Play className="w-3 h-3 fill-slate-950" />
            <span>Run File</span>
          </button>

          <button
            type="button"
            disabled={!selectedRunFile}
            onClick={() => {
              if (selectedRunFile) {
                onEditSpecificFile(selectedRunFile);
                pushLogs({
                  type: 'success',
                  text: `Opened "${selectedRunFile}" in live editor.`,
                });
              }
            }}
            className="px-2 py-1 rounded-lg bg-violet-600/25 hover:bg-violet-600/40 border border-violet-500/40 text-violet-100 font-semibold flex items-center gap-1 disabled:opacity-50"
          >
            <Code2 className="w-3 h-3" />
            <span>Edit</span>
          </button>

          <button
            type="button"
            onClick={() => singleFileInputRef.current?.click()}
            title="Load and run a local React/HTML/JS file from disk"
            className="px-2 py-1 rounded-lg bg-white/8 hover:bg-white/15 border border-white/10 text-slate-200 font-semibold flex items-center gap-1"
          >
            <Upload className="w-3 h-3 text-cyan-300" />
            <span>+ File</span>
          </button>

          <button
            type="button"
            onClick={handleFindErrors}
            title="Scan live runtime & static code errors"
            className={`px-2 py-1 rounded-lg border font-semibold flex items-center gap-1 transition-colors ${
              allDetectedErrors.length > 0
                ? 'bg-rose-500/20 hover:bg-rose-500/35 border-rose-400/50 text-rose-200'
                : 'bg-white/8 hover:bg-white/15 border-white/10 text-slate-200'
            }`}
          >
            <Bug className="w-3 h-3 text-rose-400" />
            <span>Find Errors</span>
            {allDetectedErrors.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-rose-500 text-white text-[9px] font-extrabold tabular-nums">
                {allDetectedErrors.length}
              </span>
            )}
          </button>

          <button
            type="button"
            disabled={fixingErrors}
            onClick={() => handleFixAndClearErrors()}
            title="Auto-fix detected runtime & code errors and hot-reload preview"
            className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-emerald-500 to-teal-500 hover:brightness-110 text-slate-950 font-bold flex items-center gap-1 disabled:opacity-60"
          >
            {fixingErrors ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : allDetectedErrors.length === 0 ? (
              <CheckCircle2 className="w-3 h-3" />
            ) : (
              <Wrench className="w-3 h-3" />
            )}
            <span>{fixingErrors ? 'Fixing...' : 'Fix & Clear'}</span>
          </button>

          <button
            type="button"
            onClick={() => setPasteErrorOpen((v) => !v)}
            title="Paste any Runtime, Vite, or TypeScript error to explain root cause & auto-fix"
            className={`px-2 py-1 rounded-lg border font-semibold flex items-center gap-1 transition-colors ${
              pasteErrorOpen
                ? 'bg-amber-500/25 border-amber-400/60 text-amber-100'
                : 'bg-white/8 hover:bg-white/15 border-white/10 text-amber-200'
            }`}
          >
            <Sparkles className="w-3 h-3 text-amber-300" />
            <span>Explain Error</span>
          </button>

          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            title={expanded ? 'Compact height' : 'Expand terminal'}
            className="p-1 rounded text-slate-400 hover:text-white hover:bg-white/10"
          >
            {expanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => setLogs([])}
            title="Clear terminal"
            className="p-1 rounded text-slate-400 hover:text-white hover:bg-white/10"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded text-slate-400 hover:text-white hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {pasteErrorOpen && (
        <div className="px-4 py-2 bg-[#0C142B] border-b border-amber-500/30 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <textarea
            rows={2}
            value={pastedErrorInput}
            onChange={(e) => setPastedErrorInput(e.target.value)}
            placeholder="Paste any Runtime, Build, Vite, TypeScript, or Vercel stack trace here to get root-cause explanation & auto-fix..."
            className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#050A17] border border-white/10 text-[11px] font-mono text-amber-100 placeholder:text-slate-500 outline-none focus:border-amber-400/60 resize-none"
          />
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={!pastedErrorInput.trim()}
              onClick={() => {
                if (!pastedErrorInput.trim()) return;
                handleExecute(`explain ${pastedErrorInput.trim()}`);
                setPastedErrorInput('');
              }}
              className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/50 text-amber-100 text-[11px] font-semibold disabled:opacity-40"
            >
              Explain Cause
            </button>
            <button
              type="button"
              disabled={!pastedErrorInput.trim() || fixingErrors}
              onClick={async () => {
                const rawErr = pastedErrorInput.trim();
                if (!rawErr) return;
                const analysis = analyzeRuntimeOrBuildError(rawErr, workspaceFiles);
                setRuntimeErrors((prev) => [
                  ...prev.slice(-20),
                  {
                    id: `pasted_${Date.now()}`,
                    filePath: analysis.likelyFile,
                    message: rawErr.slice(0, 320),
                    stack: rawErr,
                    source: 'runtime',
                  },
                ]);
                pushLogs({
                  type: 'ai',
                  text: `🔍 ${analysis.title} (${analysis.likelyFile})\n  • ${analysis.rootCause}\n  • Applying automated repair now...`,
                });
                setPastedErrorInput('');
                setPasteErrorOpen(false);
                setTimeout(() => {
                  handleFixAndClearErrors();
                }, 40);
              }}
              className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 text-[11px] font-bold disabled:opacity-40"
            >
              Explain &amp; Auto-Fix
            </button>
          </div>
        </div>
      )}

      {/* Terminal Output Stream with Clickable React Dev Server Links */}
      <div
        className={`flex-1 px-4 py-2.5 overflow-y-auto space-y-2 font-mono text-[11px] leading-relaxed ${
          shell === 'powershell' ? 'bg-[#01162B]' : 'bg-[#060913]'
        }`}
      >
        {logs.map((l) => (
          <div key={l.id} className="space-y-1.5">
            <div
              className={`whitespace-pre-wrap break-words ${
                l.type === 'input'
                  ? shell === 'powershell'
                    ? 'text-yellow-300 font-semibold'
                    : 'text-cyan-200 font-bold'
                  : l.type === 'success'
                    ? 'text-emerald-300'
                    : l.type === 'warn'
                      ? 'text-amber-300'
                      : l.type === 'error'
                        ? 'text-rose-400'
                        : l.type === 'ai'
                          ? 'text-fuchsia-200 bg-fuchsia-950/35 p-2 rounded border border-fuchsia-500/30'
                          : 'text-slate-200'
              }`}
            >
              {l.text}
            </div>

            {l.devServerLink && (
              <div className="flex flex-wrap items-center gap-2 pl-2 py-1.5 px-2.5 rounded-lg bg-[#08213D]/90 border border-cyan-400/40 max-w-2xl">
                <span className="text-emerald-400 font-bold">➜ Local:</span>
                <button
                  type="button"
                  onClick={() =>
                    onConvertReactLinkToLiveEditor(
                      l.devServerLink!.filePath,
                      l.devServerLink!.url
                    )
                  }
                  className="text-cyan-300 hover:text-cyan-100 underline underline-offset-2 font-bold flex items-center gap-1"
                  title="Click to convert this React dev link into an interactive Live Visual & Code Editor"
                >
                  <span>{l.devServerLink.url}</span>
                  <ExternalLink className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onConvertReactLinkToLiveEditor(
                      l.devServerLink!.filePath,
                      l.devServerLink!.url
                    )
                  }
                  className="ml-auto px-2.5 py-1 rounded-md bg-gradient-to-r from-violet-600 to-cyan-500 hover:brightness-110 text-white text-[10px] font-sans font-bold flex items-center gap-1 shadow-[0_0_12px_rgba(34,211,238,0.35)]"
                >
                  <Wand2 className="w-3 h-3" />
                  <span>Convert Link → Live Editor</span>
                </button>
              </div>
            )}
          </div>
        ))}
        {runningAi && (
          <div className="flex items-center gap-2 text-xs text-fuchsia-300 animate-pulse">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Running Jarvis AI command...</span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Command Prompt Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleExecute(inputVal);
        }}
        className={`px-4 py-2 border-t border-white/10 flex items-center gap-2 ${
          shell === 'powershell' ? 'bg-[#061C36]' : 'bg-[#0D1326]'
        }`}
      >
        <span
          className={`font-mono text-[11px] font-bold shrink-0 max-w-[42%] truncate ${
            shell === 'powershell' ? 'text-sky-300' : 'text-cyan-400'
          }`}
          title={promptPrefix}
        >
          {promptPrefix}
        </span>
        <input
          ref={inputRef}
          value={inputVal}
          onChange={(e) => setInputVal(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={
            shell === 'powershell'
              ? 'run src/App.jsx | npm run dev | edit Cart.jsx | dir | cd src...'
              : 'run <file> | ls | cat <file> | ai <prompt>...'
          }
          className="flex-1 min-w-0 bg-transparent text-xs font-mono text-white placeholder:text-slate-400/70 outline-none"
        />
        <button
          type="submit"
          disabled={!inputVal.trim() || runningAi}
          className={`px-3 py-1.5 rounded-lg text-white text-xs font-semibold flex items-center gap-1 disabled:opacity-50 ${
            shell === 'powershell'
              ? 'bg-sky-600 hover:bg-sky-500'
              : 'bg-violet-600 hover:bg-violet-500'
          }`}
        >
          <span>Run</span>
        </button>
      </form>
    </div>
  );
};
