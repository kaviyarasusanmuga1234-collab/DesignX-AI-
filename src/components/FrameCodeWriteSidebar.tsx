import React, { useState } from 'react';
import { Code2, FolderOpen, Play, Sparkles, X } from 'lucide-react';
import { DesignFrame, ImportedCodebaseMeta } from '../types/design';

interface FrameCodeWriteSidebarProps {
  isOpen: boolean;
  frame: DesignFrame | null;
  importedCode: ImportedCodebaseMeta | null;
  onClose: () => void;
  onApplyLiveCode: (frameId: string, nextMeta: ImportedCodebaseMeta) => void;
  onOpenFolderImport: () => void;
  onNotify: (msg: string) => void;
}

const STARTER_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Live Login UI</title>
  <style>
    * { box-sizing: border-box; margin: 0; font-family: 'Plus Jakarta Sans', system-ui, sans-serif; }
    body { min-height: 100vh; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg,#0B1020,#1E1B4B); color: #F8FAFC; padding: 24px; }
    .card { width: 100%; max-width: 380px; padding: 32px; border-radius: 20px; background: rgba(15,23,42,0.85); border: 1px solid rgba(56,189,248,0.35); box-shadow: 0 24px 60px rgba(0,0,0,0.55); }
    h1 { font-size: 24px; margin-bottom: 6px; }
    p { font-size: 13px; color: #94A3B8; margin-bottom: 20px; }
    input { width: 100%; padding: 12px 14px; border-radius: 12px; border: 1px solid #334155; background: #0B1120; color: #fff; margin-bottom: 12px; outline: none; }
    button { width: 100%; padding: 12px; border: none; border-radius: 12px; background: linear-gradient(90deg,#7C3AED,#06B6D4); color: #fff; font-weight: 700; cursor: pointer; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Welcome Back</h1>
    <p>Sign in to continue building in DesignX</p>
    <input type="email" placeholder="you@example.com" />
    <input type="password" placeholder="Password" />
    <button onclick="alert('Signed in!')">Sign In</button>
  </div>
</body>
</html>`;

export const FrameCodeWriteSidebar: React.FC<FrameCodeWriteSidebarProps> = ({
  isOpen,
  frame,
  importedCode,
  onClose,
  onApplyLiveCode,
  onOpenFolderImport,
  onNotify,
}) => {
  const [langTab, setLangTab] = useState<'html' | 'react'>('html');
  const [htmlCode, setHtmlCode] = useState<string>(
    () => importedCode?.files.find((f) => f.path.endsWith('.html'))?.content || STARTER_HTML
  );
  const [reactCode, setReactCode] = useState<string>(
    `export default function App() {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg,#0B1020,#2E1065)', color: '#fff', fontFamily: 'sans-serif' }}>
      <div style={{ padding: 32, borderRadius: 20, background: 'rgba(15,23,42,0.85)', border: '1px solid #22D3EE', maxWidth: 380, width: '100%' }}>
        <h2 style={{ margin: '0 0 8px' }}>React Live Preview</h2>
        <p style={{ color: '#94A3B8', fontSize: 13 }}>Edit JSX here and click Run to preview inside this frame.</p>
        <button style={{ marginTop: 16, width: '100%', padding: 12, borderRadius: 12, border: 'none', background: 'linear-gradient(90deg,#7C3AED,#06B6D4)', color: '#fff', fontWeight: 700, cursor: 'pointer' }} onClick={() => alert('React Live Action!')}>
          Get Started
        </button>
      </div>
    </div>
  );
}`
  );

  if (!isOpen || !frame) return null;

  const handleRun = () => {
    const filePath = langTab === 'react' ? 'src/App.tsx' : 'index.html';
    const content = langTab === 'react' ? reactCode : htmlCode;
    const prevFiles = importedCode?.files || [];
    const nextFiles = [
      ...prevFiles.filter((f) => f.path !== filePath),
      { path: filePath, content },
    ];
    const meta: ImportedCodebaseMeta = {
      kind: langTab === 'react' ? 'react' : 'html',
      projectName: importedCode?.projectName || `${frame.name} Live Code`,
      entryFile: filePath,
      viewingFile: filePath,
      files: nextFiles,
      assets: importedCode?.assets || {},
      liveRevision: (importedCode?.liveRevision || 0) + 1,
      previewSource: 'browser-runtime',
    };
    onApplyLiveCode(frame.id, meta);
    onNotify(`Running live ${langTab.toUpperCase()} preview inside "${frame.name}"!`);
  };

  return (
    <aside className="fixed lg:relative inset-y-14 lg:inset-y-0 right-0 w-[390px] max-w-[96vw] h-[calc(100vh-3.5rem)] lg:h-full bg-[#090E1C] border-l border-cyan-500/40 flex flex-col shrink-0 z-40 shadow-2xl">
      <div className="px-3.5 py-2.5 border-b border-white/10 bg-[#101830] flex items-center justify-between">
        <div className="flex items-center gap-2 min-w-0">
          <Code2 className="w-4 h-4 text-cyan-400 shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-bold text-white truncate">Write Code · {frame.name}</div>
            <div className="text-[10px] text-slate-400">Live UI Preview inside Frame</div>
          </div>
        </div>
        <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="px-3 py-2 border-b border-white/10 flex items-center justify-between gap-2 bg-[#0C1326]">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setLangTab('html')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${langTab === 'html' ? 'bg-cyan-500/25 border border-cyan-400 text-cyan-100' : 'text-slate-400 hover:text-white bg-white/5'}`}
          >
            HTML / CSS / JS
          </button>
          <button
            type="button"
            onClick={() => setLangTab('react')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${langTab === 'react' ? 'bg-violet-600/35 border border-violet-400 text-white' : 'text-slate-400 hover:text-white bg-white/5'}`}
          >
            React JSX
          </button>
        </div>
        <button
          type="button"
          onClick={onOpenFolderImport}
          className="px-2.5 py-1 rounded-lg bg-[#162140] hover:bg-[#1F2D57] border border-white/10 text-[10.5px] font-semibold text-slate-200 flex items-center gap-1"
        >
          <FolderOpen className="w-3 h-3 text-amber-300" />
          Folder
        </button>
      </div>

      <div className="flex-1 min-h-0 p-3 flex flex-col gap-2">
        <textarea
          value={langTab === 'react' ? reactCode : htmlCode}
          onChange={(e) => (langTab === 'react' ? setReactCode(e.target.value) : setHtmlCode(e.target.value))}
          spellCheck={false}
          className="flex-1 min-h-[260px] w-full p-3 rounded-xl bg-[#050810] border border-[#24325B] font-mono text-[11px] text-cyan-200 leading-relaxed outline-none focus:border-cyan-400 resize-none"
        />
        <button
          type="button"
          onClick={handleRun}
          className="w-full py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 hover:brightness-110 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          <span>Run & Live Preview in Frame</span>
        </button>
        <div className="text-[10px] text-slate-400 flex items-center gap-1">
          <Sparkles className="w-3 h-3 text-cyan-400 shrink-0" />
          <span>Supports HTML, CSS, JS, React JSX/TSX, or full project folders.</span>
        </div>
      </div>
    </aside>
  );
};
