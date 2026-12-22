import React, { useMemo, useState } from 'react';
import {
  Box,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  ExternalLink,
  History,
  Image as ImageIcon,
  Layers,
  Loader2,
  Play,
  Plug,
  Search,
  Sparkles,
  Star,
  Trash2,
  Video,
  Volume2,
  Wand2,
  X,
} from 'lucide-react';
import {
  loadModelHubConfig,
  loadModelHubHistory,
  MODEL_CATEGORY_META,
  OPEN_SOURCE_MODELS_CATALOG,
  saveModelHubConfig,
  saveModelHubHistory,
  type ModelExecutionMode,
  type ModelGenerationHistoryItem,
  type ModelHubConfig,
  type OpenSourceModelCategory,
  type OpenSourceModelEntry,
} from '../data/openSourceModelsCatalog';
import { DesignElement } from '../types/design';

interface OpenSourceModelHubModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNotify: (msg: string) => void;
  onInsertElement: (type: DesignElement['type'], partial?: Partial<DesignElement>) => void;
  onRunPromptInStudio?: (prompt: string) => void;
}

const RUNTIME_LABELS: { id: ModelExecutionMode; label: string; hint: string }[] = [
  { id: 'studio-cloud', label: 'Studio Cloud AI', hint: 'Instant server proxy' },
  { id: 'local-ollama', label: 'Local Ollama', hint: 'localhost:11434' },
  { id: 'comfyui', label: 'ComfyUI Workflow', hint: 'localhost:8188' },
  { id: 'huggingface', label: 'Hugging Face API', hint: 'Inference endpoint' },
];

const MODEL_3D_SHAPES: NonNullable<ModelGenerationHistoryItem['model3dShape']>[] = [
  'torus-knot',
  'cube',
  'sphere',
  'pyramid',
  'cylinder',
  'ring',
  'icosahedron',
  'laptop',
  'phone',
];

function infer3DShapeFromPrompt(prompt: string): NonNullable<ModelGenerationHistoryItem['model3dShape']> {
  const lower = prompt.toLowerCase();
  if (lower.includes('laptop') || lower.includes('macbook') || lower.includes('computer')) return 'laptop';
  if (lower.includes('phone') || lower.includes('iphone') || lower.includes('mobile')) return 'phone';
  if (lower.includes('cube') || lower.includes('box')) return 'cube';
  if (lower.includes('sphere') || lower.includes('ball') || lower.includes('orb')) return 'sphere';
  if (lower.includes('pyramid') || lower.includes('cone')) return 'pyramid';
  if (lower.includes('cylinder') || lower.includes('pillar') || lower.includes('bottle')) return 'cylinder';
  if (lower.includes('ring') || lower.includes('donut') || lower.includes('torus')) return 'ring';
  if (lower.includes('crystal') || lower.includes('gem') || lower.includes('ico')) return 'icosahedron';
  return 'torus-knot';
}

export const OpenSourceModelHubModal: React.FC<OpenSourceModelHubModalProps> = ({
  isOpen,
  onClose,
  onNotify,
  onInsertElement,
  onRunPromptInStudio,
}) => {
  const [config, setConfig] = useState<ModelHubConfig>(() => loadModelHubConfig());
  const [history, setHistory] = useState<ModelGenerationHistoryItem[]>(() => loadModelHubHistory());
  const [view, setView] = useState<'hub' | 'runner' | 'history' | 'settings'>('hub');
  const [category, setCategory] = useState<'all' | 'favorites' | OpenSourceModelCategory>('all');
  const [query, setQuery] = useState('');
  const [selectedModelId, setSelectedModelId] = useState<string>(
    () => config.activeByCategory['image-gen'] || 'flux-schnell'
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Runner state
  const [prompt, setPrompt] = useState('');
  const [steps, setSteps] = useState(20);
  const [guidance, setGuidance] = useState(4.5);
  const [seed, setSeed] = useState(42);
  const [aspect, setAspect] = useState<'1:1' | '16:9' | '9:16' | '4:3'>('1:1');
  const [running, setRunning] = useState(false);
  const [lastResult, setLastResult] = useState<ModelGenerationHistoryItem | null>(null);

  // Ping status
  const [pingStatus, setPingStatus] = useState<Record<string, 'idle' | 'checking' | 'ok' | 'offline'>>({
    'studio-cloud': 'idle',
    'local-ollama': 'idle',
    comfyui: 'idle',
    huggingface: 'idle',
  });
  const [pingMessage, setPingMessage] = useState('');

  const selectedModel = useMemo(
    () => OPEN_SOURCE_MODELS_CATALOG.find((m) => m.id === selectedModelId) || OPEN_SOURCE_MODELS_CATALOG[0],
    [selectedModelId]
  );

  const filteredModels = useMemo(() => {
    const q = query.trim().toLowerCase();
    return OPEN_SOURCE_MODELS_CATALOG.filter((m) => {
      if (category === 'favorites' && !config.favoriteModelIds.includes(m.id)) return false;
      if (category !== 'all' && category !== 'favorites' && m.category !== category) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.provider.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q) ||
        m.license.toLowerCase().includes(q) ||
        m.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [category, query, config.favoriteModelIds]);

  if (!isOpen) return null;

  const updateConfig = (patch: Partial<ModelHubConfig>) => {
    setConfig((prev) => {
      const next = { ...prev, ...patch };
      saveModelHubConfig(next);
      return next;
    });
  };

  const toggleFavorite = (id: string) => {
    const exists = config.favoriteModelIds.includes(id);
    const nextFavs = exists
      ? config.favoriteModelIds.filter((x) => x !== id)
      : [...config.favoriteModelIds, id];
    updateConfig({ favoriteModelIds: nextFavs });
  };

  const setActiveModel = (model: OpenSourceModelEntry) => {
    updateConfig({
      activeByCategory: {
        ...config.activeByCategory,
        [model.category]: model.id,
      },
    });
    setSelectedModelId(model.id);
    if (model.defaultSteps) setSteps(model.defaultSteps);
    if (model.defaultGuidance) setGuidance(model.defaultGuidance);
    onNotify(`Active ${model.category} model set to ${model.name}`);
  };

  const handleCopy = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
      onNotify('Copied command to clipboard');
    } catch {
      onNotify('Clipboard copy unavailable');
    }
  };

  const handlePingRuntime = async (runtime: ModelExecutionMode) => {
    setPingStatus((prev) => ({ ...prev, [runtime]: 'checking' }));
    setPingMessage('');
    try {
      const url =
        runtime === 'local-ollama'
          ? config.ollamaUrl
          : runtime === 'comfyui'
            ? config.comfyuiUrl
            : runtime === 'huggingface'
              ? config.hfEndpoint
              : '/api/health';

      if (runtime === 'studio-cloud') {
        const res = await fetch('/api/health');
        const data = await res.json();
        setPingStatus((prev) => ({ ...prev, [runtime]: res.ok ? 'ok' : 'offline' }));
        setPingMessage(
          data?.geminiConfigured
            ? 'Studio Cloud AI proxy is online & configured.'
            : 'Studio server is online (set GEMINI_API_KEY in server env for cloud generation).'
        );
        return;
      }

      const res = await fetch('/api/models/ping', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ runtime, url }),
      });
      const data = await res.json();
      setPingStatus((prev) => ({ ...prev, [runtime]: data?.ok ? 'ok' : 'offline' }));
      setPingMessage(data?.message || (data?.ok ? `${runtime} reachable` : `${runtime} offline`));
    } catch {
      setPingStatus((prev) => ({ ...prev, [runtime]: 'offline' }));
      setPingMessage(`Could not reach ${runtime}. Ensure the local service is running.`);
    }
  };

  const handleRunModel = async () => {
    const cleanPrompt = prompt.trim();
    if (!cleanPrompt) {
      onNotify('Enter a prompt to run the model');
      return;
    }
    setRunning(true);
    try {
      // 3D generation creates a real interactive Three.js 3D component on canvas immediately
      if (selectedModel.category === '3d-gen') {
        const shape = infer3DShapeFromPrompt(cleanPrompt);
        const item: ModelGenerationHistoryItem = {
          id: `gen_${Date.now()}`,
          modelId: selectedModel.id,
          modelName: selectedModel.name,
          category: selectedModel.category,
          mode: '3d',
          prompt: cleanPrompt,
          runtime: config.defaultRuntime,
          device: config.device,
          createdAt: new Date().toLocaleTimeString(),
          status: 'success',
          outputType: 'model3d',
          model3dShape: shape,
          outputText: `Generated interactive Three.js 3D ${shape} mesh inspired by "${cleanPrompt}".`,
        };
        setLastResult(item);
        const nextHist = [item, ...history].slice(0, 60);
        setHistory(nextHist);
        saveModelHubHistory(nextHist);
        onNotify(`${selectedModel.name} generated interactive 3D ${shape}`);
        setRunning(false);
        return;
      }

      const res = await fetch('/api/models/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          modelId: selectedModel.id,
          modelName: selectedModel.name,
          hfRepo: selectedModel.hfRepo,
          category: selectedModel.category,
          runtime: config.defaultRuntime,
          ollamaUrl: config.ollamaUrl,
          comfyuiUrl: config.comfyuiUrl,
          prompt: cleanPrompt,
          steps,
          guidance,
          seed,
          aspect,
        }),
      });
      const data = await res.json();
      if (!res.ok || data?.error) {
        throw new Error(data?.error || 'Model execution failed');
      }

      const item: ModelGenerationHistoryItem = {
        id: `gen_${Date.now()}`,
        modelId: selectedModel.id,
        modelName: selectedModel.name,
        category: selectedModel.category,
        mode: selectedModel.modes[0] || 'run',
        prompt: cleanPrompt,
        runtime: config.defaultRuntime,
        device: config.device,
        createdAt: new Date().toLocaleTimeString(),
        status: 'success',
        outputType: data.outputType || (selectedModel.category === 'assistant' ? 'text' : 'image'),
        outputUrl: data.outputUrl,
        outputText: data.outputText,
      };
      setLastResult(item);
      const nextHist = [item, ...history].slice(0, 60);
      setHistory(nextHist);
      saveModelHubHistory(nextHist);
      onNotify(`Generated with ${selectedModel.name}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Execution failed';
      const item: ModelGenerationHistoryItem = {
        id: `gen_${Date.now()}`,
        modelId: selectedModel.id,
        modelName: selectedModel.name,
        category: selectedModel.category,
        mode: selectedModel.modes[0] || 'run',
        prompt: cleanPrompt,
        runtime: config.defaultRuntime,
        device: config.device,
        createdAt: new Date().toLocaleTimeString(),
        status: 'error',
        outputType: 'text',
        errorMessage: msg,
      };
      setLastResult(item);
      onNotify(msg);
    } finally {
      setRunning(false);
    }
  };

  const insertHistoryOutput = (item: ModelGenerationHistoryItem) => {
    if (item.outputType === 'model3d') {
      onInsertElement('model3d', {
        name: `3D · ${item.model3dShape || 'torus-knot'}`,
        width: 280,
        height: 280,
        props: {
          model3dShape: item.model3dShape || 'torus-knot',
          model3dColor: '#8B5CF6',
          model3dEmissive: '#22D3EE',
          model3dAutoRotate: true,
          model3dLightPreset: 'neon',
          model3dFileName: `${item.modelName}`,
        },
      });
      onNotify(`Inserted 3D ${item.model3dShape || 'model'} onto canvas`);
      onClose();
      return;
    }
    if (item.outputType === 'image' && item.outputUrl) {
      onInsertElement('image', {
        name: item.modelName,
        width: 380,
        height: aspect === '16:9' ? 214 : aspect === '9:16' ? 520 : 380,
        props: { imageSrc: item.outputUrl, text: item.prompt },
      });
      onNotify(`Inserted generated image onto canvas`);
      onClose();
      return;
    }
    if (item.outputText) {
      onInsertElement('card', {
        name: `${item.modelName} Output`,
        width: 360,
        height: 190,
        props: {
          text: item.modelName,
          subtitle: item.outputText.slice(0, 260),
        },
      });
      onNotify('Inserted AI output card onto canvas');
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/75 backdrop-blur-md p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-6xl h-[88vh] max-h-[840px] rounded-2xl bg-[#0B1020] border border-[#24325B] shadow-[0_32px_90px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="px-5 py-3.5 border-b border-[#1D2849] bg-[#0F162B] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-600 to-cyan-500 flex items-center justify-center shrink-0">
              <Cpu className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-white truncate">
                Open-Source AI Model Hub
              </div>
              <div className="text-[11px] text-slate-400 truncate">
                {OPEN_SOURCE_MODELS_CATALOG.length} modular models · Ollama · ComfyUI · Hugging Face · Studio Cloud
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {([
              { id: 'hub', label: 'Model Catalog', icon: Layers },
              { id: 'runner', label: 'Run Model', icon: Play },
              { id: 'history', label: `History (${history.length})`, icon: History },
              { id: 'settings', label: 'Runtimes', icon: Plug },
            ] as const).map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setView(t.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                    view === t.id
                      ? 'bg-violet-600 text-white'
                      : 'bg-[#131C36] text-slate-300 hover:text-white border border-[#24325B]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{t.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 ml-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 flex overflow-hidden">
          {view === 'hub' && (
            <div className="flex-1 min-h-0 flex flex-col sm:flex-row overflow-hidden">
              {/* Left Category Rail */}
              <div className="sm:w-52 shrink-0 border-b sm:border-b-0 sm:border-r border-[#1D2849] bg-[#0D1326] p-2.5 flex sm:flex-col gap-1 overflow-x-auto sm:overflow-y-auto">
                <button
                  type="button"
                  onClick={() => setCategory('all')}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold text-left whitespace-nowrap flex items-center justify-between ${
                    category === 'all' ? 'bg-violet-600/25 text-white border border-violet-500/40' : 'text-slate-400 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <span>All Models</span>
                  <span className="text-[10px] opacity-70">{OPEN_SOURCE_MODELS_CATALOG.length}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCategory('favorites')}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold text-left whitespace-nowrap flex items-center justify-between ${
                    category === 'favorites' ? 'bg-amber-500/20 text-amber-200 border border-amber-400/40' : 'text-slate-400 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-1.5">
                    <Star className="w-3.5 h-3.5" />
                    Favorites
                  </span>
                  <span className="text-[10px] opacity-70">{config.favoriteModelIds.length}</span>
                </button>
                {MODEL_CATEGORY_META.map((cat) => {
                  const count = OPEN_SOURCE_MODELS_CATALOG.filter((m) => m.category === cat.id).length;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategory(cat.id)}
                      className={`px-3 py-2 rounded-xl text-xs font-semibold text-left whitespace-nowrap flex items-center justify-between ${
                        category === cat.id
                          ? 'bg-cyan-500/20 text-cyan-100 border border-cyan-400/40'
                          : 'text-slate-400 hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: cat.accent }} />
                        {cat.shortLabel}
                      </span>
                      <span className="text-[10px] opacity-70">{count}</span>
                    </button>
                  );
                })}
              </div>

              {/* Main Model Cards Grid */}
              <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
                <div className="p-3 border-b border-[#1D2849] flex flex-wrap items-center gap-2 bg-[#0B1020] shrink-0">
                  <div className="relative flex-1 min-w-[200px]">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Search FLUX, SDXL, Wan 2.2, TRELLIS, Whisper, Qwen..."
                      className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#121932] border border-[#24325B] text-xs text-white placeholder:text-slate-500 outline-none focus:border-cyan-400"
                    />
                  </div>
                  <div className="flex items-center gap-1 p-1 rounded-lg bg-[#121932] border border-[#24325B]">
                    {(['GPU', 'CPU'] as const).map((dev) => (
                      <button
                        key={dev}
                        type="button"
                        onClick={() => updateConfig({ device: dev })}
                        className={`px-2.5 py-1 rounded text-[10px] font-bold ${
                          config.device === dev ? 'bg-cyan-500/30 text-cyan-100' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {dev}
                      </button>
                    ))}
                  </div>
                  <select
                    value={config.defaultRuntime}
                    onChange={(e) => updateConfig({ defaultRuntime: e.target.value as ModelExecutionMode })}
                    className="px-2.5 py-1.5 rounded-lg bg-[#121932] border border-[#24325B] text-xs text-cyan-200 outline-none"
                  >
                    {RUNTIME_LABELS.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto p-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 content-start">
                  {filteredModels.map((model) => {
                    const isFav = config.favoriteModelIds.includes(model.id);
                    const isActive = config.activeByCategory[model.category] === model.id;
                    return (
                      <div
                        key={model.id}
                        className={`rounded-2xl p-3.5 bg-[#10172C] border flex flex-col gap-2.5 transition-all ${
                          isActive ? 'border-cyan-400/60 shadow-[0_0_20px_rgba(34,211,238,0.12)]' : 'border-[#202C50] hover:border-violet-500/50'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-bold text-white truncate">{model.name}</span>
                              {isActive && (
                                <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                              )}
                            </div>
                            <div className="text-[10px] text-slate-400">
                              {model.provider} · {model.license} · ~{model.vramGb}GB VRAM
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleFavorite(model.id)}
                            className={`p-1 rounded-lg hover:bg-white/5 ${isFav ? 'text-amber-400' : 'text-slate-500'}`}
                            title="Toggle favorite"
                          >
                            <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} />
                          </button>
                        </div>

                        <p className="text-[11px] text-slate-300 leading-relaxed line-clamp-2">
                          {model.description}
                        </p>

                        <div className="flex flex-wrap gap-1">
                          {model.tags.map((tag) => (
                            <span
                              key={tag}
                              className="px-1.5 py-0.5 rounded bg-[#182240] text-[9px] text-cyan-200/90 border border-white/5"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>

                        <div className="mt-auto pt-2 border-t border-white/5 flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveModel(model);
                              setView('runner');
                            }}
                            className="flex-1 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Play className="w-3 h-3 fill-current" />
                            <span>Use Model</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCopy(model.pullCommand, model.id)}
                            title={model.pullCommand}
                            className="px-2 py-1.5 rounded-lg bg-[#16203D] hover:bg-[#1E2B52] border border-white/10 text-[10px] text-slate-200 flex items-center gap-1"
                          >
                            {copiedId === model.id ? (
                              <Check className="w-3 h-3 text-emerald-400" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                            <span>CLI</span>
                          </button>
                          <a
                            href={`https://huggingface.co/${model.hfRepo}`}
                            target="_blank"
                            rel="noreferrer"
                            className="p-1.5 rounded-lg bg-[#16203D] hover:bg-[#1E2B52] border border-white/10 text-slate-300 hover:text-white"
                            title="Open Hugging Face repository"
                          >
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {view === 'runner' && (
            <div className="flex-1 min-h-0 overflow-y-auto p-5 grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Controls */}
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-[#10172C] border border-[#24325B] space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-white flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-cyan-400" />
                        {selectedModel.name}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {selectedModel.hfRepo} · {selectedModel.license}
                      </div>
                    </div>
                    <select
                      value={selectedModel.id}
                      onChange={(e) => {
                        const found = OPEN_SOURCE_MODELS_CATALOG.find((m) => m.id === e.target.value);
                        if (found) setActiveModel(found);
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-[#0A0F1D] border border-[#24325B] text-[11px] text-white outline-none max-w-[200px]"
                    >
                      {OPEN_SOURCE_MODELS_CATALOG.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} ({m.category})
                        </option>
                      ))}
                    </select>
                  </div>

                  <textarea
                    rows={4}
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder={
                      selectedModel.category === '3d-gen'
                        ? 'Describe a 3D object (e.g., neon floating laptop mockup, glowing crystal sphere, metallic ring)...'
                        : selectedModel.category === 'assistant'
                          ? 'Ask Qwen/DeepSeek/Llama to write React/Tailwind UI, UX copy, or Tamil headlines...'
                          : 'Describe your image, edit, poster, or background scene...'
                    }
                    className="w-full p-3 rounded-xl bg-[#090D1A] border border-[#24325B] text-xs text-white placeholder:text-slate-500 outline-none focus:border-violet-500 resize-none"
                  />

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <label className="space-y-1">
                      <span className="text-[10px] text-slate-400">Steps</span>
                      <input
                        type="number"
                        min={1}
                        max={80}
                        value={steps}
                        onChange={(e) => setSteps(Number(e.target.value))}
                        className="w-full px-2 py-1.5 rounded-lg bg-[#090D1A] border border-[#24325B] text-xs text-white outline-none"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[10px] text-slate-400">Guidance</span>
                      <input
                        type="number"
                        min={1}
                        max={20}
                        step={0.5}
                        value={guidance}
                        onChange={(e) => setGuidance(Number(e.target.value))}
                        className="w-full px-2 py-1.5 rounded-lg bg-[#090D1A] border border-[#24325B] text-xs text-white outline-none"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[10px] text-slate-400">Seed</span>
                      <input
                        type="number"
                        value={seed}
                        onChange={(e) => setSeed(Number(e.target.value))}
                        className="w-full px-2 py-1.5 rounded-lg bg-[#090D1A] border border-[#24325B] text-xs text-white outline-none"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[10px] text-slate-400">Aspect</span>
                      <select
                        value={aspect}
                        onChange={(e) => setAspect(e.target.value as '1:1' | '16:9' | '9:16' | '4:3')}
                        className="w-full px-2 py-1.5 rounded-lg bg-[#090D1A] border border-[#24325B] text-xs text-white outline-none"
                      >
                        <option value="1:1">1:1</option>
                        <option value="16:9">16:9</option>
                        <option value="9:16">9:16</option>
                        <option value="4:3">4:3</option>
                      </select>
                    </label>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      disabled={running}
                      onClick={handleRunModel}
                      className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 hover:brightness-110 text-white text-xs font-bold flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                    >
                      {running ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Running {selectedModel.name}...</span>
                        </>
                      ) : (
                        <>
                          <Wand2 className="w-4 h-4" />
                          <span>Run via {RUNTIME_LABELS.find((r) => r.id === config.defaultRuntime)?.label}</span>
                        </>
                      )}
                    </button>
                    {onRunPromptInStudio && (
                      <button
                        type="button"
                        onClick={() => {
                          if (!prompt.trim()) return;
                          onRunPromptInStudio(prompt.trim());
                          onClose();
                        }}
                        className="px-3 py-2.5 rounded-xl bg-[#16203D] hover:bg-[#1E2B52] border border-cyan-400/35 text-xs font-semibold text-cyan-200"
                      >
                        Send to Canvas AI
                      </button>
                    )}
                  </div>
                </div>

                {/* Quick Download / CLI */}
                <div className="p-3.5 rounded-2xl bg-[#10172C] border border-[#202C50] space-y-2">
                  <div className="text-[11px] font-semibold text-slate-200">
                    Local Install / Pull Command
                  </div>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 px-3 py-2 rounded-lg bg-[#070A12] border border-white/10 text-[11px] font-mono text-cyan-300 overflow-x-auto">
                      {selectedModel.pullCommand}
                    </code>
                    <button
                      type="button"
                      onClick={() => handleCopy(selectedModel.pullCommand, 'runner_cli')}
                      className="px-3 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-xs text-white"
                    >
                      {copiedId === 'runner_cli' ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Output Preview */}
              <div className="p-4 rounded-2xl bg-[#0D1326] border border-[#24325B] flex flex-col gap-3 min-h-[340px]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">Output Preview</span>
                  {lastResult && lastResult.status === 'success' && (
                    <button
                      type="button"
                      onClick={() => insertHistoryOutput(lastResult)}
                      className="px-3 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-xs font-semibold text-cyan-100"
                    >
                      Insert to Canvas
                    </button>
                  )}
                </div>
                {lastResult ? (
                  lastResult.status === 'error' ? (
                    <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-200">
                      {lastResult.errorMessage}
                    </div>
                  ) : lastResult.outputType === 'image' && lastResult.outputUrl ? (
                    <img
                      src={lastResult.outputUrl}
                      alt={lastResult.prompt}
                      className="w-full max-h-[360px] object-contain rounded-xl bg-black/40 border border-white/10"
                    />
                  ) : lastResult.outputType === 'model3d' ? (
                    <div className="flex-1 rounded-xl bg-gradient-to-br from-violet-900/30 to-cyan-900/30 border border-cyan-400/30 p-5 flex flex-col items-center justify-center text-center gap-3">
                      <Box className="w-12 h-12 text-cyan-300" />
                      <div className="text-sm font-bold text-white">
                        Interactive 3D {lastResult.model3dShape} Ready
                      </div>
                      <p className="text-xs text-slate-300 max-w-sm">
                        {lastResult.outputText} Click “Insert to Canvas” to place a live WebGL Three.js model you can orbit, light, and animate.
                      </p>
                      <div className="flex flex-wrap justify-center gap-1.5">
                        {MODEL_3D_SHAPES.map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => setLastResult({ ...lastResult, model3dShape: s })}
                            className={`px-2 py-1 rounded text-[10px] font-semibold border capitalize ${
                              lastResult.model3dShape === s
                                ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100'
                                : 'bg-white/5 border-white/10 text-slate-300 hover:text-white'
                            }`}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <pre className="flex-1 p-3.5 rounded-xl bg-[#070A12] border border-white/10 text-xs font-mono text-slate-200 whitespace-pre-wrap overflow-y-auto">
                      {lastResult.outputText}
                    </pre>
                  )
                ) : (
                  <div className="flex-1 rounded-xl border border-dashed border-[#24325B] flex flex-col items-center justify-center text-center p-6 text-slate-400 gap-2">
                    {selectedModel.category === 'video-gen' ? (
                      <Video className="w-8 h-8 text-amber-400/70" />
                    ) : selectedModel.category === 'audio' ? (
                      <Volume2 className="w-8 h-8 text-purple-400/70" />
                    ) : selectedModel.category === '3d-gen' ? (
                      <Box className="w-8 h-8 text-cyan-400/70" />
                    ) : (
                      <ImageIcon className="w-8 h-8 text-violet-400/70" />
                    )}
                    <div className="text-xs font-semibold text-slate-200">
                      Run {selectedModel.name} to preview output
                    </div>
                    <div className="text-[11px] max-w-xs">
                      Switch between Studio Cloud, local Ollama, ComfyUI, or Hugging Face inside the Runtimes tab.
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {view === 'history' && (
            <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white">Generation History ({history.length})</span>
                {history.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setHistory([]);
                      saveModelHubHistory([]);
                      onNotify('Cleared model generation history');
                    }}
                    className="px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-[11px] text-rose-200 flex items-center gap-1"
                  >
                    <Trash2 className="w-3 h-3" />
                    Clear
                  </button>
                )}
              </div>
              {history.length === 0 ? (
                <div className="py-16 text-center text-xs text-slate-400">
                  No generations yet. Run any open-source model from the Run Model tab.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {history.map((h) => (
                    <div
                      key={h.id}
                      className="p-3.5 rounded-xl bg-[#10172C] border border-[#202C50] space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-white truncate">{h.modelName}</span>
                        <span className="text-[10px] text-slate-400">{h.createdAt}</span>
                      </div>
                      <div className="text-[11px] text-slate-300 line-clamp-2">{h.prompt}</div>
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="text-[10px] text-cyan-300 uppercase">
                          {h.runtime} · {h.device}
                        </span>
                        <button
                          type="button"
                          onClick={() => insertHistoryOutput(h)}
                          className="px-2.5 py-1 rounded-lg bg-violet-600/30 hover:bg-violet-600/50 text-[11px] font-semibold text-white"
                        >
                          Insert to Canvas
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {view === 'settings' && (
            <div className="flex-1 min-h-0 overflow-y-auto p-5 max-w-3xl space-y-4">
              <div className="p-4 rounded-2xl bg-[#10172C] border border-[#24325B] space-y-3">
                <div className="text-xs font-bold text-white">Runtime Endpoints & Auto-Health Check</div>
                {([
                  { id: 'studio-cloud' as const, label: 'Studio Cloud AI Proxy', field: null },
                  { id: 'local-ollama' as const, label: 'Local Ollama API URL', field: 'ollamaUrl' as const },
                  { id: 'comfyui' as const, label: 'ComfyUI Workflow URL', field: 'comfyuiUrl' as const },
                  { id: 'huggingface' as const, label: 'Hugging Face Inference URL', field: 'hfEndpoint' as const },
                ]).map((row) => (
                  <div key={row.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-slate-200">{row.label}</span>
                      <span
                        className={`text-[10px] font-bold ${
                          pingStatus[row.id] === 'ok'
                            ? 'text-emerald-400'
                            : pingStatus[row.id] === 'offline'
                              ? 'text-rose-400'
                              : 'text-slate-500'
                        }`}
                      >
                        {pingStatus[row.id] === 'ok'
                          ? 'Connected'
                          : pingStatus[row.id] === 'offline'
                            ? 'Offline'
                            : pingStatus[row.id] === 'checking'
                              ? 'Checking...'
                              : 'Not tested'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {row.field ? (
                        <input
                          value={config[row.field]}
                          onChange={(e) => updateConfig({ [row.field!]: e.target.value })}
                          className="flex-1 px-3 py-2 rounded-lg bg-[#090D1A] border border-[#24325B] text-xs font-mono text-white outline-none focus:border-cyan-400"
                        />
                      ) : (
                        <div className="flex-1 px-3 py-2 rounded-lg bg-[#090D1A] border border-[#24325B] text-xs font-mono text-slate-300">
                          /api/health (Server-side proxy)
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => handlePingRuntime(row.id)}
                        className="px-3 py-2 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-xs font-semibold text-cyan-100"
                      >
                        Test
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          updateConfig({ defaultRuntime: row.id });
                          onNotify(`Switched default runtime to ${row.label}`);
                        }}
                        className={`px-3 py-2 rounded-lg text-xs font-semibold border ${
                          config.defaultRuntime === row.id
                            ? 'bg-violet-600 border-violet-400 text-white'
                            : 'bg-white/5 border-white/10 text-slate-300 hover:text-white'
                        }`}
                      >
                        {config.defaultRuntime === row.id ? 'Default' : 'Use'}
                      </button>
                    </div>
                  </div>
                ))}
                {pingMessage && (
                  <div className="p-2.5 rounded-lg bg-[#070A12] border border-white/10 text-[11px] text-cyan-200">
                    {pingMessage}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
