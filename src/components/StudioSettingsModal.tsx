import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Cpu,
  Download,
  ExternalLink,
  Loader2,
  LogIn,
  LogOut,
  Mic,
  Plug,
  RefreshCw,
  Save,
  Settings,
  ShieldCheck,
  Sparkles,
  User,
  Volume2,
  WifiOff,
  X,
} from 'lucide-react';
import {
  AISettingsPrefs,
  detectLocalOllama,
  formatModelSize,
  loadAISettingsPrefs,
  OllamaModelInfo,
  saveAISettingsPrefs,
  speakOfflineLocalVoice,
} from '../utils/ollamaLocalClient';

export type SettingsTab = 'profile' | 'ai' | 'mcp' | 'guide';

interface StudioSettingsModalProps {
  open: boolean;
  initialTab?: SettingsTab;
  onClose: () => void;
  // Profile / Login
  isSignedIn: boolean;
  email?: string | null;
  displayName: string;
  photoURL: string;
  onSaveProfile: (next: { displayName: string; photoURL: string }) => Promise<void> | void;
  onSignInGoogle: () => Promise<void>;
  onSignInGoogleRedirect: () => Promise<void>;
  onSignOut: () => Promise<void>;
  // MCP & User Guide launchers
  mcpConnected: boolean;
  onOpenMcpServer: () => void;
  onOpenUserGuide: () => void;
  // AI Engine callback
  onAIPrefsChange?: (next: AISettingsPrefs) => void;
  onNotify: (msg: string) => void;
}

export const StudioSettingsModal: React.FC<StudioSettingsModalProps> = ({
  open,
  initialTab = 'profile',
  onClose,
  isSignedIn,
  email,
  displayName,
  photoURL,
  onSaveProfile,
  onSignInGoogle,
  onSignInGoogleRedirect,
  onSignOut,
  mcpConnected,
  onOpenMcpServer,
  onOpenUserGuide,
  onAIPrefsChange,
  onNotify,
}) => {
  const [tab, setTab] = useState<SettingsTab>(initialTab);
  const [nameInput, setNameInput] = useState(displayName);
  const [photoInput, setPhotoInput] = useState(photoURL);
  const [savingProfile, setSavingProfile] = useState(false);

  const [aiPrefs, setAiPrefs] = useState<AISettingsPrefs>(loadAISettingsPrefs);
  const [ollamaChecking, setOllamaChecking] = useState(false);
  const [ollamaStatus, setOllamaStatus] = useState<'idle' | 'connected' | 'missing'>('idle');
  const [ollamaModels, setOllamaModels] = useState<OllamaModelInfo[]>([]);
  const [ollamaError, setOllamaError] = useState('');
  const [geminiHealthy, setGeminiHealthy] = useState<boolean | null>(null);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
      setNameInput(displayName);
      setPhotoInput(photoURL);
      setAiPrefs(loadAISettingsPrefs());
      void fetch('/api/health')
        .then((r) => setGeminiHealthy(r.ok))
        .catch(() => setGeminiHealthy(false));
    }
  }, [open, initialTab, displayName, photoURL]);

  if (!open) return null;

  const updatePrefs = (patch: Partial<AISettingsPrefs>) => {
    setAiPrefs((prev) => {
      const next = { ...prev, ...patch };
      saveAISettingsPrefs(next);
      onAIPrefsChange?.(next);
      return next;
    });
  };

  const handleDetectOllama = async () => {
    setOllamaChecking(true);
    setOllamaError('');
    const result = await detectLocalOllama(aiPrefs.ollamaUrl);
    setOllamaChecking(false);

    if (result.connected) {
      setOllamaStatus('connected');
      setOllamaModels(result.models);
      const selectedModel = aiPrefs.ollamaModel && result.models.some((m) => m.name === aiPrefs.ollamaModel)
        ? aiPrefs.ollamaModel
        : result.recommendedModel;
      updatePrefs({
        engine: 'ollama',
        ollamaModel: selectedModel,
      });
      onNotify(
        result.models.length > 0
          ? `Connected to Ollama (${result.models.length} local model${result.models.length > 1 ? 's' : ''} found)!`
          : 'Connected to Ollama! Pull a model (e.g. llama3.2) to start chatting.'
      );
    } else {
      setOllamaStatus('missing');
      setOllamaModels([]);
      setOllamaError(result.error || 'Ollama not detected locally.');
      onNotify('Ollama not detected. Download it and click Re-detect.');
    }
  };

  const handleSaveProfileClick = async () => {
    setSavingProfile(true);
    try {
      await onSaveProfile({
        displayName: nameInput.trim() || 'Studio Designer',
        photoURL: photoInput.trim() || photoURL,
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePhotoUpload = (file: File | null) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPhotoInput(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-3xl max-h-[88vh] rounded-2xl bg-[#0B1022] border border-[#24325B] shadow-[0_32px_90px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden text-slate-200">
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/10 bg-[#0E152B] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-600/35 to-cyan-500/30 border border-cyan-400/40 flex items-center justify-center text-cyan-200">
              <Settings className="w-4.5 h-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">DesignX Settings Hub</h2>
              <p className="text-[11px] text-slate-400">
                Profile &amp; Login · AI Engine (Gemini / Offline Ollama) · Offline Voice · MCP · User Manual
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex flex-1 min-h-0 flex-col md:flex-row">
          {/* Left Tab Rail */}
          <nav className="md:w-52 shrink-0 border-b md:border-b-0 md:border-r border-white/10 bg-[#080D1C] p-2.5 flex md:flex-col gap-1 overflow-x-auto">
            {[
              { id: 'profile' as const, label: 'Profile & Login', Icon: User, badge: isSignedIn ? 'Live' : undefined },
              { id: 'ai' as const, label: 'AI & Ollama Voice', Icon: Cpu, badge: aiPrefs.engine === 'ollama' ? 'Offline' : 'Cloud' },
              { id: 'mcp' as const, label: 'MCP Servers', Icon: Plug, badge: mcpConnected ? 'ON' : undefined },
              { id: 'guide' as const, label: 'User Manual', Icon: BookOpen },
            ].map(({ id, label, Icon, badge }) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`shrink-0 flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  tab === id
                    ? 'bg-gradient-to-r from-violet-600/30 to-cyan-500/20 text-white border border-cyan-400/40'
                    : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Icon className="w-4 h-4" />
                  {label}
                </span>
                {badge && (
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-cyan-500/20 text-cyan-200">
                    {badge}
                  </span>
                )}
              </button>
            ))}
          </nav>

          {/* Right Content */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {/* TAB 1: PROFILE & LOGIN */}
            {tab === 'profile' && (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-[#0F162D] border border-white/10 flex flex-col sm:flex-row items-center gap-4">
                  <img
                    src={photoInput || photoURL}
                    alt="Profile"
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 rounded-full object-cover border-2 border-cyan-400/60"
                  />
                  <div className="flex-1 text-center sm:text-left">
                    <div className="text-sm font-bold text-white">{nameInput || 'Studio Designer'}</div>
                    <div className="text-xs text-slate-400">
                      {isSignedIn ? email || 'Signed in with Google' : 'Local guest session — sign in to sync'}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 justify-center">
                    {isSignedIn ? (
                      <button
                        type="button"
                        onClick={() => void onSignOut()}
                        className="px-3 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/40 text-rose-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        Sign Out
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => void onSignInGoogle()}
                          className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg cursor-pointer"
                        >
                          <LogIn className="w-3.5 h-3.5" />
                          Sign in with Google
                        </button>
                        <button
                          type="button"
                          onClick={() => void onSignInGoogleRedirect()}
                          className="px-3 py-2 rounded-xl bg-white/8 hover:bg-white/14 border border-white/15 text-slate-200 text-xs font-semibold cursor-pointer"
                        >
                          Redirect Login
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-[#0F162D] border border-white/10 space-y-3">
                  <h3 className="text-xs font-bold text-white">Edit Creator Profile</h3>
                  <div className="space-y-2.5">
                    <label className="block space-y-1">
                      <span className="text-[11px] text-slate-400">Display Name</span>
                      <input
                        type="text"
                        value={nameInput}
                        onChange={(e) => setNameInput(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-[#080D1C] border border-white/12 text-xs text-white outline-none focus:border-cyan-400"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-[11px] text-slate-400">Avatar Image URL or Upload</span>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={photoInput}
                          onChange={(e) => setPhotoInput(e.target.value)}
                          placeholder="https://..."
                          className="flex-1 px-3 py-2 rounded-xl bg-[#080D1C] border border-white/12 text-xs text-white outline-none focus:border-cyan-400"
                        />
                        <label className="px-3 py-2 rounded-xl bg-white/8 hover:bg-white/15 border border-white/15 text-xs font-semibold cursor-pointer shrink-0">
                          Upload
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => handlePhotoUpload(e.target.files?.[0] || null)}
                          />
                        </label>
                      </div>
                    </label>
                    <button
                      type="button"
                      disabled={savingProfile}
                      onClick={() => void handleSaveProfileClick()}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      {savingProfile ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                      Save Profile
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: AI ENGINE (GEMINI SERVER + OLLAMA LOCAL OFFLINE + OFFLINE VOICE) */}
            {tab === 'ai' && (
              <div className="space-y-4">
                {/* Engine Selector */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      updatePrefs({ engine: 'gemini' });
                      onNotify('Switched AI Engine to Gemini (Server-Managed)');
                    }}
                    className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer space-y-1.5 ${
                      aiPrefs.engine === 'gemini'
                        ? 'bg-violet-600/20 border-violet-400 shadow-[0_0_24px_rgba(139,92,246,0.28)]'
                        : 'bg-[#0F162D] border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-xs font-bold text-white">
                        <Sparkles className="w-4 h-4 text-violet-300" />
                        Gemini AI (Cloud)
                      </span>
                      {aiPrefs.engine === 'gemini' && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                    </div>
                    <p className="text-[10.5px] text-slate-300 leading-relaxed">
                      Full Gemini intelligence &amp; multimodal code/voice via secure server proxy.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      updatePrefs({ engine: 'ollama' });
                      onNotify('Switched AI Engine to Ollama Local (Offline Mode)');
                    }}
                    className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer space-y-1.5 ${
                      aiPrefs.engine === 'ollama'
                        ? 'bg-emerald-600/20 border-emerald-400 shadow-[0_0_24px_rgba(16,185,129,0.28)]'
                        : 'bg-[#0F162D] border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-xs font-bold text-white">
                        <WifiOff className="w-4 h-4 text-emerald-300" />
                        Ollama Local (Offline)
                      </span>
                      {aiPrefs.engine === 'ollama' && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                    </div>
                    <p className="text-[10.5px] text-slate-300 leading-relaxed">
                      Runs completely offline on your computer with local models &amp; offline voice assistant.
                    </p>
                  </button>
                </div>

                {/* Gemini Server-Managed Status Card */}
                <div className="p-3.5 rounded-2xl bg-[#0F162D] border border-violet-500/30 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-bold text-violet-200">
                      <ShieldCheck className="w-4 h-4" />
                      Gemini API (Server-Side Protected)
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        geminiHealthy === true
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : geminiHealthy === false
                            ? 'bg-rose-500/20 text-rose-300'
                            : 'bg-white/10 text-slate-300'
                      }`}
                    >
                      {geminiHealthy === true ? 'Server Ready' : geminiHealthy === false ? 'Offline' : 'Checking...'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    For security, the Gemini API key is configured server-side via the <code className="text-cyan-300">GEMINI_API_KEY</code> environment secret in your AI Studio / host settings rather than stored in the browser.
                  </p>
                </div>

                {/* Ollama Auto-Detect & Connect Card */}
                <div className="p-4 rounded-2xl bg-[#0F162D] border border-emerald-500/35 space-y-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div>
                      <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
                        <Cpu className="w-4 h-4 text-emerald-300" />
                        Connect Local Ollama (Offline AI)
                      </h3>
                      <p className="text-[10.5px] text-slate-400">
                        Auto-detects Ollama running on this device and lists all installed local models.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={ollamaChecking}
                      onClick={() => void handleDetectOllama()}
                      className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-cyan-600 hover:brightness-110 text-white text-xs font-bold flex items-center gap-1.5 shadow cursor-pointer"
                    >
                      {ollamaChecking ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : ollamaStatus === 'missing' ? (
                        <RefreshCw className="w-3.5 h-3.5" />
                      ) : (
                        <Cpu className="w-3.5 h-3.5" />
                      )}
                      {ollamaChecking
                        ? 'Scanning...'
                        : ollamaStatus === 'connected'
                          ? 'Re-scan Ollama'
                          : ollamaStatus === 'missing'
                            ? 'Re-detect & Connect'
                            : 'Connect Ollama'}
                    </button>
                  </div>

                  {/* Server URL */}
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={aiPrefs.ollamaUrl}
                      onChange={(e) => updatePrefs({ ollamaUrl: e.target.value })}
                      placeholder="http://localhost:11434"
                      className="flex-1 px-3 py-1.5 rounded-xl bg-[#080D1C] border border-white/12 text-xs text-white font-mono outline-none focus:border-emerald-400"
                    />
                    {ollamaStatus === 'connected' && (
                      <span className="px-2.5 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] font-bold">
                        Connected
                      </span>
                    )}
                  </div>

                  {/* If Connected -> Model Picker */}
                  {ollamaStatus === 'connected' && (
                    <div className="space-y-1.5">
                      <span className="text-[11px] font-semibold text-emerald-200">
                        Installed Local Models ({ollamaModels.length})
                      </span>
                      {ollamaModels.length > 0 ? (
                        <select
                          value={aiPrefs.ollamaModel}
                          onChange={(e) => {
                            updatePrefs({ ollamaModel: e.target.value });
                            onNotify(`Selected Ollama model: ${e.target.value}`);
                          }}
                          className="w-full px-3 py-2 rounded-xl bg-[#080D1C] border border-emerald-400/40 text-xs text-white outline-none"
                        >
                          {ollamaModels.map((m) => (
                            <option key={m.name} value={m.name}>
                              {m.name} {formatModelSize(m.size) ? `(${formatModelSize(m.size)})` : ''}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <div className="p-2.5 rounded-xl bg-amber-950/30 border border-amber-500/30 text-[11px] text-amber-200">
                          Ollama is running, but no models are downloaded yet. Run:{' '}
                          <code className="px-1.5 py-0.5 rounded bg-black/40 text-cyan-200">ollama pull llama3.2</code>
                        </div>
                      )}
                    </div>
                  )}

                  {/* If NOT Installed / Unreachable -> Download Link & Re-detect */}
                  {ollamaStatus === 'missing' && (
                    <div className="p-3 rounded-xl bg-rose-950/30 border border-rose-500/35 space-y-2.5">
                      <div className="text-[11px] text-rose-200 font-semibold">{ollamaError}</div>
                      <p className="text-[10.5px] text-slate-300 leading-relaxed">
                        1. Download &amp; install Ollama below.<br />
                        2. Start it (if browser blocks localhost CORS, launch with <code className="text-cyan-200">OLLAMA_ORIGINS=&quot;*&quot; ollama serve</code>).<br />
                        3. Return here and click <strong>Re-detect &amp; Connect</strong>.
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <a
                          href="https://ollama.com/download"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3.5 py-2 rounded-xl bg-white text-slate-950 hover:bg-cyan-100 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Download Ollama
                          <ExternalLink className="w-3 h-3" />
                        </a>
                        <button
                          type="button"
                          onClick={() => void handleDetectOllama()}
                          className="px-3 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/40 text-emerald-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          Re-detect &amp; Connect
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Offline Local Voice Assistant Settings (Pairs with Ollama) */}
                <div className="p-4 rounded-2xl bg-[#0F162D] border border-cyan-500/30 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Mic className="w-4 h-4 text-cyan-300" />
                      Offline Local Voice Assistant (Works with Ollama)
                    </h3>
                    <button
                      type="button"
                      onClick={() => updatePrefs({ offlineVoiceEnabled: !aiPrefs.offlineVoiceEnabled })}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer ${
                        aiPrefs.offlineVoiceEnabled
                          ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/40'
                          : 'bg-white/8 text-slate-400 border border-white/10'
                      }`}
                    >
                      {aiPrefs.offlineVoiceEnabled ? 'Voice ON' : 'Muted'}
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[11px]">
                    <label className="space-y-1">
                      <span className="text-slate-400">Language</span>
                      <select
                        value={aiPrefs.offlineVoiceLang}
                        onChange={(e) => updatePrefs({ offlineVoiceLang: e.target.value as 'en-US' | 'ta-IN' })}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[#080D1C] border border-white/12 text-white"
                      >
                        <option value="ta-IN">தமிழ் (Tamil Offline)</option>
                        <option value="en-US">English (US Offline)</option>
                      </select>
                    </label>
                    <label className="space-y-1">
                      <span className="text-slate-400">Speed ({aiPrefs.offlineVoiceRate.toFixed(1)}×)</span>
                      <input
                        type="range"
                        min={0.7}
                        max={1.5}
                        step={0.1}
                        value={aiPrefs.offlineVoiceRate}
                        onChange={(e) => updatePrefs({ offlineVoiceRate: Number(e.target.value) })}
                        className="w-full accent-cyan-400 mt-2"
                      />
                    </label>
                    <div className="flex items-end">
                      <button
                        type="button"
                        onClick={() =>
                          speakOfflineLocalVoice(
                            aiPrefs.offlineVoiceLang === 'ta-IN'
                              ? 'வணக்கம்! ஆஃப்லைன் ஒலாமா வாய்ஸ் உதவியாளர் தயாராக உள்ளது.'
                              : 'Hello! Local offline Ollama voice assistant is ready.',
                            { lang: aiPrefs.offlineVoiceLang, rate: aiPrefs.offlineVoiceRate }
                          )
                        }
                        className="w-full py-1.5 px-3 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/40 text-cyan-200 font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        Test Voice
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: MCP SERVERS */}
            {tab === 'mcp' && (
              <div className="p-5 rounded-2xl bg-[#0F162D] border border-violet-500/35 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-violet-500/20 border border-violet-400/40 flex items-center justify-center text-violet-300">
                      <Plug className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white">MCP Servers Integration</h3>
                      <p className="text-[11px] text-slate-400">
                        Connect Claude Code, ChatGPT, Gemini CLI &amp; Antigravity directly to DesignX.
                      </p>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      mcpConnected ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/10 text-slate-400'
                    }`}
                  >
                    {mcpConnected ? 'Connected' : 'Ready'}
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Open the full MCP Server Configuration panel to copy ready-to-use JSON configs, inspect live tool endpoints, and monitor connected external AI agents.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenMcpServer();
                  }}
                  className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 text-white text-xs font-bold flex items-center gap-2 cursor-pointer"
                >
                  <Plug className="w-3.5 h-3.5" />
                  Open MCP Server Configuration
                </button>
              </div>
            )}

            {/* TAB 4: USER MANUAL */}
            {tab === 'guide' && (
              <div className="p-5 rounded-2xl bg-[#0F162D] border border-cyan-500/35 space-y-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center text-cyan-300">
                    <BookOpen className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">Complete DesignX User Manual</h3>
                    <p className="text-[11px] text-slate-400">
                      Updated with all latest features, shortcuts, animations, sound FX &amp; offline Ollama voice.
                    </p>
                  </div>
                </div>
                <ul className="text-xs text-slate-300 space-y-1.5 list-disc list-inside leading-relaxed">
                  <li><strong>Universal Drag &amp; Drop:</strong> Drag Colors, Gradients, Live Glow, 1050+ Animations, 1040+ Sounds, and OS Images straight onto canvas elements.</li>
                  <li><strong>Animations &amp; Hold-2s-Fade:</strong> Stack multiple animations per element, right-click any preset to tune Duration, Delay, Hold-Before-Fade, Speed, Easing, or import CSS/JSON/Lottie/SVG.</li>
                  <li><strong>Sound Effects Library:</strong> 520 General SFX + 520 Social Media SFX with Web Audio synthesis, trigger binding, and external MP3/WAV/OGG import.</li>
                  <li><strong>Right-Click Background Glow:</strong> Dedicated BG Glow &amp; Inner Glow controls (color, blur, spread, opacity, X/Y, pulse) + Image Filters &amp; white-BG removal.</li>
                  <li><strong>Mic Right-Click Quick Chat:</strong> Right-click the Mic orb → Keyboard / AI Chat Assistant with <code className="text-cyan-300">+</code> file uploads &amp; dynamic website generator.</li>
                  <li><strong>Ollama Offline AI &amp; Voice:</strong> Switch between Server-Managed Gemini and local Ollama with offline speech synthesis.</li>
                </ul>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenUserGuide();
                  }}
                  className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-violet-600 text-white text-xs font-bold flex items-center gap-2 cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Open Full Searchable Manual &amp; Shortcuts
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
