import React, { useEffect, useMemo, useRef, useState } from 'react';
import DOMPurify from 'dompurify';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  AudioLines,
  CheckCircle2,
  Compass,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Globe,
  Layers,
  Loader2,
  MessageSquare,
  Mic,
  MicOff,
  Plus,
  ScanSearch,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Terminal,
  Upload,
  Volume2,
  Wand2,
  X,
} from 'lucide-react';
import {
  analyzeDocumentFile,
  generateAISite,
  generateLayeredSVG,
  runWebResearch,
  sendChatMessage,
  transcribeAudioFile,
} from '../utils/aiClient';
import {
  loadOfflineStackConfig,
  pingLlamafileServer,
  queryLocalLlamafile,
  saveOfflineStackConfig,
  speakWithVibeVoice,
  type OfflineStackConfig,
} from '../utils/offlineAiEngine';
import {
  analyzeAIText,
  humanizeTextLocally,
  type AITextDetectionReport,
} from '../utils/aiTextDetector';
import {
  CLAUDE_BEST_PRACTICE_COMMANDS,
  evaluateClaudeBestPractices,
  generateClaudeMdForProject,
  generateClaudeSettingsJson,
  runDeterministicAgenticCommand,
  type SlashCommandId,
} from '../utils/agenticCoder';
import {
  UI_UX_PRO_MAX_STYLES,
  auditFrameWithProMax,
  type ProMaxStylePack,
} from '../utils/uiUxProMax';
import { DesignFrame, DesignPage, DesignProject, DeviceType } from '../types/design';

export type AIStudioTab =
  | 'layers'
  | 'chat'
  | 'research'
  | 'docs'
  | 'transcribe'
  | 'site'
  | 'offline'
  | 'detector'
  | 'coder'
  | 'promax';

interface AIStudioHubModalProps {
  isOpen: boolean;
  initialTab?: AIStudioTab;
  onClose: () => void;
  onInsertSvgToCanvas: (title: string, svg: string, width: number, height: number) => void;
  onInsertCardToCanvas: (title: string, body: string) => void;
  onSiteGenerated: (rawData: unknown) => void;
  onNotify: (msg: string) => void;
  activeProject?: DesignProject;
  activePage?: DesignPage;
  activeFrame?: DesignFrame | null;
  onApplyProMaxStyle?: (
    pack: ProMaxStylePack,
    scope: 'frame' | 'page' | 'project',
    fixUxIssues?: boolean
  ) => void;
}

interface ParsedSvgLayer {
  id: string;
  name: string;
  visible: boolean;
}

function downsampleToInt16(buffer: Float32Array, inputRate: number, outputRate: number): Int16Array {
  const ratio = inputRate / outputRate;
  const newLen = Math.round(buffer.length / ratio);
  const out = new Int16Array(newLen);
  let offsetResult = 0;
  let offsetBuffer = 0;
  while (offsetResult < out.length) {
    const nextOffsetBuffer = Math.round((offsetResult + 1) * ratio);
    let accum = 0;
    let count = 0;
    for (let i = offsetBuffer; i < nextOffsetBuffer && i < buffer.length; i++) {
      accum += buffer[i];
      count++;
    }
    const sample = Math.max(-1, Math.min(1, count ? accum / count : 0));
    out[offsetResult] = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
    offsetResult++;
    offsetBuffer = nextOffsetBuffer;
  }
  return out;
}

function int16ToB64(pcm: Int16Array): string {
  const bytes = new Uint8Array(pcm.buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

export const AIStudioHubModal: React.FC<AIStudioHubModalProps> = ({
  isOpen,
  initialTab = 'layers',
  onClose,
  onInsertSvgToCanvas,
  onInsertCardToCanvas,
  onSiteGenerated,
  onNotify,
  activeProject,
  activePage,
  activeFrame,
  onApplyProMaxStyle,
}) => {
  const [tab, setTab] = useState<AIStudioTab>(initialTab);

  // 1. Editable Layered SVG Studio State
  const [svgPrompt, setSvgPrompt] = useState(
    'Futuristic neon synthwave sunset badge with mountain silhouette, glowing sun rings, and bold title JARVIS'
  );
  const [svgStyle, setSvgStyle] = useState('glassmorphic vector poster');
  const [svgAspect, setSvgAspect] = useState<'4:3' | '1:1' | '16:9'>('4:3');
  const [svgLoading, setSvgLoading] = useState(false);
  const [svgTitle, setSvgTitle] = useState('');
  const [rawSvg, setRawSvg] = useState('');
  const [svgDims, setSvgDims] = useState({ w: 520, h: 390 });
  const [svgLayers, setSvgLayers] = useState<ParsedSvgLayer[]>([]);
  const [svgTexts, setSvgTexts] = useState<string[]>([]);
  const [accentRestyle, setAccentRestyle] = useState('');

  // 2. Gemini Chatbot + Google Search Grounding
  const [chatModel, setChatModel] = useState<'gemini-4-hydrogen' | 'gemini-3.5-flash-lite'>(
    'gemini-4-hydrogen'
  );
  const [chatUseSearch, setChatUseSearch] = useState(true);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatMessages, setChatMessages] = useState<
    { role: 'user' | 'model'; text: string; sources?: { title: string; uri: string }[] }[]
  >([
    {
      role: 'model',
      text: 'Welcome to Jarvis inside Jarvis Code Studio. Ask for UI critiques, Tailwind architecture, UX copy, or toggle Google Search to research live design trends.',
    },
  ]);

  // 3. Web Research Synthesis
  const [researchTopic, setResearchTopic] = useState(
    '2026 Glassmorphism and Spatial Bento SaaS dashboard UI design patterns'
  );
  const [researchLoading, setResearchLoading] = useState(false);
  const [researchResult, setResearchResult] = useState<{
    topic: string;
    report: string;
    sources: { title: string; uri: string }[];
    searchQueries: string[];
  } | null>(null);

  // 4. Document & File Analyzer
  const [docFile, setDocFile] = useState<{ name: string; mimeType: string; base64: string } | null>(
    null
  );
  const [docMode, setDocMode] = useState<'summarize' | 'extract' | 'wireframe'>('summarize');
  const [docQuestion, setDocQuestion] = useState(
    'Summarize key sections, extract key metrics, and suggest UI components to build.'
  );
  const [docLoading, setDocLoading] = useState(false);
  const [docResult, setDocResult] = useState('');

  // 5. Audio Transcription (Live + Upload)
  const [isLiveTranscribing, setIsLiveTranscribing] = useState(false);
  const [transcriptText, setTranscriptText] = useState('');
  const [audioFileLoading, setAudioFileLoading] = useState(false);
  const transcribeWsRef = useRef<WebSocket | null>(null);
  const transcribeStreamRef = useRef<MediaStream | null>(null);
  const transcribeCtxRef = useRef<AudioContext | null>(null);
  const transcribeProcRef = useRef<ScriptProcessorNode | null>(null);
  const isTranscribingRef = useRef(false);

  // 6. AI Site Generator
  const [sitePrompt, setSitePrompt] = useState(
    'A modern glassmorphic AI design agency landing page with hero, interactive features grid, and pricing tiers'
  );
  const [siteDevice, setSiteDevice] = useState<DeviceType>('mobile');
  const [siteLoading, setSiteLoading] = useState(false);

  // 7. Offline AI Stack (Mozilla Llamafile + VibeVoice)
  const [offlineCfg, setOfflineCfg] = useState<OfflineStackConfig>(() => loadOfflineStackConfig());
  const [llamaPingResult, setLlamaPingResult] = useState<{
    ok: boolean;
    latencyMs: number;
    model?: string;
  } | null>(null);
  const [llamaPingLoading, setLlamaPingLoading] = useState(false);
  const [offlinePrompt, setOfflinePrompt] = useState('Suggest 3 high-contrast color tokens for a fintech app');
  const [offlineReply, setOfflineReply] = useState('');
  const [offlineRunning, setOfflineRunning] = useState(false);
  const [vibeSampleText, setVibeSampleText] = useState(
    'Jarvis offline voice and design engine ready for local creation.'
  );

  // 8. Open-Source AI Text Detector (Lynote-style)
  const [detectorText, setDetectorText] = useState(
    "In today's fast-paced digital landscape, it is important to note that cutting-edge teams seamlessly leverage robust frameworks. Moreover, this comprehensive overview serves as a testament to how modern interfaces foster innovation. Honestly, we just built a clean login button that feels snappy on mobile!"
  );
  const [detectorReport, setDetectorReport] = useState<AITextDetectionReport | null>(() =>
    analyzeAIText(
      "In today's fast-paced digital landscape, it is important to note that cutting-edge teams seamlessly leverage robust frameworks. Moreover, this comprehensive overview serves as a testament to how modern interfaces foster innovation. Honestly, we just built a clean login button that feels snappy on mobile!"
    )
  );

  // 9. Open-Source Claude AI Coder (Command -> Agent -> Skill)
  const [selectedSlashCmd, setSelectedSlashCmd] = useState<SlashCommandId>('/implement');
  const [coderInstruction, setCoderInstruction] = useState(
    'Build modular React + Tailwind TSX for the active screen with accessible contrast and keyboard support.'
  );
  const [coderLoading, setCoderLoading] = useState(false);
  const [coderOutput, setCoderOutput] = useState<{
    planSteps: string[];
    codeFilename: string;
    code: string;
    verificationSummary: string;
  } | null>(null);
  const [coderConfigView, setCoderConfigView] = useState<'none' | 'claude-md' | 'settings'>('none');

  // 10. UI/UX Pro Max Open-Source Design System
  const [proMaxQuery, setProMaxQuery] = useState('');
  const [proMaxFixUx, setProMaxFixUx] = useState(true);
  const [selectedProMaxId, setSelectedProMaxId] = useState<string>(UI_UX_PRO_MAX_STYLES[0].id);

  useEffect(() => {
    if (isOpen) setTab(initialTab);
  }, [isOpen, initialTab]);

  // Stop live transcription on close
  const stopLiveTranscribe = () => {
    isTranscribingRef.current = false;
    setIsLiveTranscribing(false);
    try {
      transcribeProcRef.current?.disconnect();
      transcribeCtxRef.current?.close();
      transcribeStreamRef.current?.getTracks().forEach((t) => t.stop());
      transcribeWsRef.current?.close();
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (!isOpen) stopLiveTranscribe();
    return () => stopLiveTranscribe();
  }, [isOpen]);

  // Parse SVG layers & editable <text> nodes whenever rawSvg changes
  const parseSvgStructure = (svgMarkup: string) => {
    const clean = DOMPurify.sanitize(svgMarkup, { USE_PROFILES: { svg: true } });
    const parser = new DOMParser();
    const doc = parser.parseFromString(clean, 'image/svg+xml');
    const svgEl = doc.querySelector('svg');
    if (!svgEl) return;
    const groups = Array.from(svgEl.children).filter((el) => el.tagName.toLowerCase() === 'g');
    const parsedLayers: ParsedSvgLayer[] = groups.map((g, i) => ({
      id: g.getAttribute('id') || `layer-${i + 1}`,
      name: g.getAttribute('data-layer-name') || g.getAttribute('id') || `Layer ${i + 1}`,
      visible: g.getAttribute('display') !== 'none',
    }));
    const texts = Array.from(svgEl.querySelectorAll('text')).map((t) => t.textContent || '');
    setSvgLayers(parsedLayers);
    setSvgTexts(texts);
  };

  // Reconstruct edited SVG live from layer visibility/order, edited texts, and accent tint
  const composedSvg = useMemo(() => {
    if (!rawSvg) return '';
    const clean = DOMPurify.sanitize(rawSvg, { USE_PROFILES: { svg: true } });
    const parser = new DOMParser();
    const doc = parser.parseFromString(clean, 'image/svg+xml');
    const svgEl = doc.querySelector('svg');
    if (!svgEl) return clean;

    const groups = Array.from(svgEl.children).filter((el) => el.tagName.toLowerCase() === 'g');
    const byId = new Map<string, Element>();
    groups.forEach((g, idx) => {
      const id = g.getAttribute('id') || `layer-${idx + 1}`;
      g.setAttribute('id', id);
      byId.set(id, g);
    });

    // Reorder & set visibility
    svgLayers.forEach((layer) => {
      const g = byId.get(layer.id);
      if (g) {
        g.setAttribute('display', layer.visible ? 'inline' : 'none');
        svgEl.appendChild(g);
      }
    });

    // Apply live text edits
    const textEls = Array.from(svgEl.querySelectorAll('text'));
    textEls.forEach((t, idx) => {
      if (svgTexts[idx] !== undefined) {
        t.textContent = svgTexts[idx];
      }
    });

    // Optional color accent restyle on accent layer
    if (accentRestyle) {
      const accentGroup = svgEl.querySelector('#layer-accents, g:nth-of-type(4)');
      if (accentGroup) {
        accentGroup.querySelectorAll('path, circle, rect, polygon').forEach((node) => {
          if (node.getAttribute('fill') && node.getAttribute('fill') !== 'none') {
            node.setAttribute('fill', accentRestyle);
          }
        });
      }
    }

    return DOMPurify.sanitize(new XMLSerializer().serializeToString(svgEl), {
      USE_PROFILES: { svg: true },
    });
  }, [rawSvg, svgLayers, svgTexts, accentRestyle]);

  const bestPracticeChecks = useMemo(() => {
    if (!isOpen || !activeProject || !activePage) return [];
    return evaluateClaudeBestPractices(activeProject, activePage);
  }, [isOpen, activeProject, activePage]);

  const filteredProMaxPacks = useMemo(() => {
    const q = proMaxQuery.trim().toLowerCase();
    if (!q) return UI_UX_PRO_MAX_STYLES;
    return UI_UX_PRO_MAX_STYLES.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.industry.toLowerCase().includes(q) ||
        p.styleTag.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
    );
  }, [proMaxQuery]);

  const selectedProMaxPack = useMemo(
    () =>
      UI_UX_PRO_MAX_STYLES.find((p) => p.id === selectedProMaxId) || UI_UX_PRO_MAX_STYLES[0],
    [selectedProMaxId]
  );

  const proMaxFindings = useMemo(
    () => (isOpen && activeFrame ? auditFrameWithProMax(activeFrame) : []),
    [isOpen, activeFrame]
  );

  if (!isOpen) return null;

  const handleGenerateLayers = async () => {
    if (!svgPrompt.trim()) return;
    setSvgLoading(true);
    setAccentRestyle('');
    try {
      const res = await generateLayeredSVG(svgPrompt, svgStyle, svgAspect);
      setSvgTitle(res.title || 'Editable Vector Artwork');
      setSvgDims({ w: res.width || 520, h: res.height || 390 });
      setRawSvg(res.svg || '');
      parseSvgStructure(res.svg || '');
      onNotify('Generated editable layered SVG');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'SVG generation failed');
    } finally {
      setSvgLoading(false);
    }
  };

  const moveSvgLayer = (index: number, delta: -1 | 1) => {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= svgLayers.length) return;
    setSvgLayers((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(nextIdx, 0, item);
      return copy;
    });
  };

  const handleSendChat = async () => {
    const prompt = chatInput.trim();
    if (!prompt || chatLoading) return;
    const nextHistory = [...chatMessages, { role: 'user' as const, text: prompt }];
    setChatMessages(nextHistory);
    setChatInput('');
    setChatLoading(true);
    try {
      const res = await sendChatMessage({
        messages: nextHistory.map((m) => ({ role: m.role, text: m.text })),
        model: chatModel,
        useSearch: chatUseSearch,
      });
      setChatMessages((prev) => [
        ...prev,
        { role: 'model', text: res.text, sources: res.sources },
      ]);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Chat failed');
    } finally {
      setChatLoading(false);
    }
  };

  const handleRunResearch = async () => {
    if (!researchTopic.trim()) return;
    setResearchLoading(true);
    try {
      const res = await runWebResearch(researchTopic);
      setResearchResult(res);
      onNotify('Research synthesis ready');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Research failed');
    } finally {
      setResearchLoading(false);
    }
  };

  const handleDocUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const base64 = dataUrl.split(',')[1] || '';
      const ext = file.name.split('.').pop()?.toLowerCase() || '';
      const mimeMap: Record<string, string> = {
        pdf: 'application/pdf',
        docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        txt: 'text/plain',
        md: 'text/markdown',
        csv: 'text/csv',
      };
      setDocFile({
        name: file.name,
        mimeType: file.type || mimeMap[ext] || 'application/octet-stream',
        base64,
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleAnalyzeDoc = async () => {
    if (!docFile) return;
    setDocLoading(true);
    try {
      const res = await analyzeDocumentFile({
        fileBase64: docFile.base64,
        mimeType: docFile.mimeType,
        fileName: docFile.name,
        question: docQuestion,
        mode: docMode,
      });
      setDocResult(res.analysis);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Document analysis failed');
    } finally {
      setDocLoading(false);
    }
  };

  const toggleLiveTranscribe = async () => {
    if (isLiveTranscribing) {
      stopLiveTranscribe();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      transcribeStreamRef.current = stream;
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/ws/transcribe`);
      transcribeWsRef.current = ws;

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === 'ready') {
            isTranscribingRef.current = true;
            setIsLiveTranscribing(true);
            const AudioCtx =
              window.AudioContext ||
              (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
            const ctx = new AudioCtx();
            transcribeCtxRef.current = ctx;
            const src = ctx.createMediaStreamSource(stream);
            const proc = ctx.createScriptProcessor(4096, 1, 1);
            transcribeProcRef.current = proc;
            proc.onaudioprocess = (e) => {
              if (
                !isTranscribingRef.current ||
                !transcribeWsRef.current ||
                transcribeWsRef.current.readyState !== WebSocket.OPEN
              ) {
                return;
              }
              const pcm16 = downsampleToInt16(e.inputBuffer.getChannelData(0), ctx.sampleRate, 16000);
              transcribeWsRef.current.send(
                JSON.stringify({ type: 'audio', data: int16ToB64(pcm16) })
              );
            };
            src.connect(proc);
            proc.connect(ctx.destination);
          } else if (msg.type === 'transcript' && msg.text) {
            setTranscriptText((prev) => (prev ? `${prev} ${msg.text}` : msg.text));
          } else if (msg.type === 'error') {
            onNotify(msg.message || 'Live transcription error');
            stopLiveTranscribe();
          }
        } catch {
          // ignore
        }
      };

      ws.onerror = () => {
        onNotify('Unable to start live transcription');
        stopLiveTranscribe();
      };
    } catch {
      onNotify('Microphone permission required for live transcription');
      stopLiveTranscribe();
    }
  };

  const handleAudioFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      setAudioFileLoading(true);
      try {
        const dataUrl = String(reader.result || '');
        const base64 = dataUrl.split(',')[1] || '';
        const res = await transcribeAudioFile(base64, file.type || 'audio/mp3');
        setTranscriptText((prev) => (prev ? `${prev}\n\n${res.transcript}` : res.transcript));
        onNotify(`Transcribed ${file.name}`);
      } catch (err) {
        onNotify(err instanceof Error ? err.message : 'Audio transcription failed');
      } finally {
        setAudioFileLoading(false);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleGenerateSite = async () => {
    if (!sitePrompt.trim()) return;
    setSiteLoading(true);
    try {
      const res = await generateAISite(sitePrompt, siteDevice);
      onSiteGenerated(res);
      onClose();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Website generation failed');
    } finally {
      setSiteLoading(false);
    }
  };

  const handleRunOpenSourceCoder = async () => {
    if (!activeProject || !activePage) return;
    setCoderLoading(true);
    setCoderConfigView('none');
    try {
      const base = runDeterministicAgenticCommand(
        selectedSlashCmd,
        coderInstruction,
        activeProject,
        activePage
      );
      if (offlineCfg.preferOfflineAI) {
        const local = await queryLocalLlamafile(
          `You are an open-source Claude-style coding agent running ${selectedSlashCmd}. Return clean TypeScript/React code.`,
          `${coderInstruction}\nContext screen: ${activeFrame?.name || activePage.name}`
        );
        if (local && local.trim().length > 40) {
          setCoderOutput({
            ...base,
            code: local.trim(),
            verificationSummary: `Generated locally via Llamafile (${selectedSlashCmd} · zero paid keys).`,
          });
          setCoderLoading(false);
          return;
        }
      }
      setCoderOutput(base);
      onNotify(`Completed ${selectedSlashCmd} open-source workflow`);
    } finally {
      setCoderLoading(false);
    }
  };

  const tabs: { id: AIStudioTab; label: string; Icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'detector', label: 'AI Text Detector', Icon: ScanSearch },
    { id: 'coder', label: 'Claude AI Coder', Icon: Terminal },
    { id: 'promax', label: 'UI/UX Pro Max', Icon: Compass },
    { id: 'layers', label: 'Editable Layers', Icon: Layers },
    { id: 'chat', label: 'AI Chat & Search', Icon: MessageSquare },
    { id: 'research', label: 'Web Research', Icon: Globe },
    { id: 'docs', label: 'Analyze Docs', Icon: FileText },
    { id: 'transcribe', label: 'Transcribe Audio', Icon: AudioLines },
    { id: 'site', label: 'Screen Generator', Icon: Wand2 },
    { id: 'offline', label: 'Llamafile + VibeVoice', Icon: Volume2 },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-5xl h-[86vh] rounded-2xl bg-[#0B1020] border border-[#243056] shadow-[0_32px_90px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between gap-4 bg-[#0E1529]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-violet-600 to-cyan-400 flex items-center justify-center text-white">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">Jarvis AI Studio Hub</h2>
              <p className="text-[11px] text-slate-400">
                Editable Layered Vectors · Search-Grounded Chat · Research · Doc Analysis · Live Audio Transcription
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-4 py-2 border-b border-white/10 bg-[#090D1A] flex items-center gap-1.5 overflow-x-auto">
          {tabs.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                tab === id
                  ? 'bg-violet-600 text-white shadow-[0_0_16px_rgba(124,58,237,0.45)]'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* Tab Body */}
        <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
          {/* TAB 1: EDITABLE LAYERED SVG STUDIO */}
          {tab === 'layers' && (
            <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
              <div className="lg:col-span-5 p-4 border-r border-white/10 overflow-y-auto space-y-4">
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-200">
                    Describe Your Layered Graphic
                  </label>
                  <textarea
                    rows={3}
                    value={svgPrompt}
                    onChange={(e) => setSvgPrompt(e.target.value)}
                    className="w-full p-3 rounded-xl bg-[#11172A] border border-[#232E52] text-xs text-white outline-none focus:border-violet-500 resize-none"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={svgStyle}
                      onChange={(e) => setSvgStyle(e.target.value)}
                      className="px-2.5 py-2 rounded-lg bg-[#11172A] border border-[#232E52] text-xs text-slate-200 outline-none"
                    >
                      <option value="glassmorphic vector poster">Glassmorphic Poster</option>
                      <option value="minimal geometric emblem">Geometric Emblem</option>
                      <option value="editorial isometric illustration">Isometric Illustration</option>
                      <option value="cyberpunk neon badge">Neon Badge</option>
                    </select>
                    <select
                      value={svgAspect}
                      onChange={(e) => setSvgAspect(e.target.value as '4:3' | '1:1' | '16:9')}
                      className="px-2.5 py-2 rounded-lg bg-[#11172A] border border-[#232E52] text-xs text-slate-200 outline-none"
                    >
                      <option value="4:3">4:3 Card</option>
                      <option value="1:1">1:1 Square</option>
                      <option value="16:9">16:9 Banner</option>
                    </select>
                  </div>
                  <button
                    type="button"
                    disabled={svgLoading}
                    onClick={handleGenerateLayers}
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 text-white text-xs font-bold flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {svgLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Layers className="w-4 h-4" />
                    )}
                    <span>{svgLoading ? 'Generating Editable Layers...' : 'Generate Layered SVG'}</span>
                  </button>
                </div>

                {/* Live Layer Controls */}
                {svgLayers.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-white/10">
                    <div className="text-xs font-semibold text-white">
                      SVG Layers ({svgLayers.length}) — Toggle & Reorder
                    </div>
                    <div className="space-y-1.5">
                      {svgLayers.map((layer, idx) => (
                        <div
                          key={layer.id}
                          className="px-2.5 py-2 rounded-lg bg-[#11172A] border border-white/10 flex items-center justify-between gap-2 text-xs"
                        >
                          <span className="truncate text-slate-200 font-medium">{layer.name}</span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => moveSvgLayer(idx, -1)}
                              className="p-1 text-slate-400 hover:text-white"
                              title="Move layer up"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveSvgLayer(idx, 1)}
                              className="p-1 text-slate-400 hover:text-white"
                              title="Move layer down"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setSvgLayers((prev) =>
                                  prev.map((l) =>
                                    l.id === layer.id ? { ...l, visible: !l.visible } : l
                                  )
                                )
                              }
                              className="p-1 text-slate-400 hover:text-cyan-300"
                              title="Toggle visibility"
                            >
                              {layer.visible ? (
                                <Eye className="w-3.5 h-3.5" />
                              ) : (
                                <EyeOff className="w-3.5 h-3.5 text-slate-600" />
                              )}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Live Editable Text Elements */}
                {svgTexts.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-white/10">
                    <div className="text-xs font-semibold text-white">Live Text Layers</div>
                    {svgTexts.map((txt, idx) => (
                      <input
                        key={idx}
                        value={txt}
                        onChange={(e) =>
                          setSvgTexts((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[#11172A] border border-white/10 text-xs text-white outline-none focus:border-cyan-400"
                      />
                    ))}
                  </div>
                )}

                {/* Quick Accent Color Restyle */}
                {composedSvg && (
                  <div className="space-y-1.5 pt-2 border-t border-white/10">
                    <div className="text-xs font-semibold text-white">Accent Color Restyle</div>
                    <div className="flex items-center gap-2">
                      {['', '#22D3EE', '#EC4899', '#10B981', '#FACC15', '#8B5CF6'].map((col) => (
                        <button
                          key={col || 'orig'}
                          type="button"
                          onClick={() => setAccentRestyle(col)}
                          style={{ backgroundColor: col || '#1E293B' }}
                          className={`w-7 h-7 rounded-lg border text-[9px] text-white ${
                            accentRestyle === col ? 'border-white scale-110' : 'border-white/20'
                          }`}
                        >
                          {!col ? 'Orig' : ''}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="lg:col-span-7 p-5 flex flex-col gap-4 bg-[#070A13]">
                <div className="flex-1 rounded-2xl border border-white/10 bg-[#0B0F1E] canvas-dot-grid flex items-center justify-center p-4 overflow-hidden">
                  {composedSvg ? (
                    <div
                      className="max-w-full max-h-full [&>svg]:max-w-full [&>svg]:max-h-[400px] [&>svg]:w-auto [&>svg]:h-auto"
                      dangerouslySetInnerHTML={{ __html: composedSvg }}
                    />
                  ) : (
                    <div className="text-center space-y-2 max-w-xs">
                      <Layers className="w-9 h-9 text-violet-400 mx-auto" />
                      <div className="text-sm font-semibold text-white">Editable Layered SVG</div>
                      <p className="text-xs text-slate-400">
                        Generate structured multi-group vector graphics where every layer, text label, and accent can be toggled, reordered, and edited live.
                      </p>
                    </div>
                  )}
                </div>

                {composedSvg && (
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const blob = new Blob([composedSvg], { type: 'image/svg+xml' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `${(svgTitle || 'layered-graphic').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.svg`;
                        a.click();
                        URL.revokeObjectURL(url);
                      }}
                      className="px-3.5 py-2 rounded-xl bg-[#131B33] hover:bg-[#1B2545] border border-white/10 text-xs font-semibold text-slate-200 flex items-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download .SVG</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onInsertSvgToCanvas(
                          svgTitle || 'Editable Layered SVG',
                          composedSvg,
                          Math.min(340, svgDims.w),
                          Math.min(260, svgDims.h)
                        );
                        onClose();
                      }}
                      className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Insert onto Canvas</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: GEMINI CHAT + GOOGLE SEARCH GROUNDING */}
          {tab === 'chat' && (
            <div className="flex-1 min-h-0 flex flex-col">
              <div className="px-5 py-2.5 border-b border-white/10 bg-[#0D1326] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-slate-400">Model:</span>
                  <select
                    value={chatModel}
                    onChange={(e) =>
                      setChatModel(e.target.value as 'gemini-4-hydrogen' | 'gemini-3.5-flash-lite')
                    }
                    className="px-2.5 py-1 rounded-lg bg-[#141D36] border border-white/10 text-xs text-white outline-none"
                  >
                    <option value="gemini-4-hydrogen">Gemini 4 Hydrogen (Smart)</option>
                    <option value="gemini-3.5-flash-lite">Gemini 3.5 Flash Lite (Fast)</option>
                  </select>
                </div>
                <label className="flex items-center gap-2 text-xs text-cyan-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={chatUseSearch}
                    onChange={(e) => setChatUseSearch(e.target.checked)}
                    className="accent-cyan-400"
                  />
                  <Search className="w-3.5 h-3.5" />
                  <span>Google Search Grounding</span>
                </label>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-3">
                {chatMessages.map((msg, idx) => (
                  <div
                    key={idx}
                    className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[82%] px-4 py-3 rounded-2xl text-xs leading-relaxed whitespace-pre-wrap ${
                        msg.role === 'user'
                          ? 'bg-violet-600 text-white'
                          : 'bg-[#12192F] border border-white/10 text-slate-200'
                      }`}
                    >
                      {msg.text}
                    </div>
                    {msg.sources && msg.sources.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1.5 max-w-[82%]">
                        {msg.sources.slice(0, 5).map((src, sIdx) => (
                          <a
                            key={sIdx}
                            href={src.uri}
                            target="_blank"
                            rel="noreferrer"
                            className="px-2 py-1 rounded-lg bg-cyan-500/12 border border-cyan-400/30 text-[10px] text-cyan-200 hover:bg-cyan-500/25 flex items-center gap-1"
                          >
                            <ExternalLink className="w-2.5 h-2.5" />
                            <span className="truncate max-w-[180px]">{src.title}</span>
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
                {chatLoading && (
                  <div className="flex items-center gap-2 text-xs text-cyan-300">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Thinking{chatUseSearch ? ' & searching Google...' : '...'}</span>
                  </div>
                )}
              </div>

              <div className="p-4 border-t border-white/10 bg-[#0D1326] flex items-center gap-2">
                <input
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendChat()}
                  placeholder="Ask Gemini anything about UX, copy, Tailwind, or live trends..."
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#131B33] border border-[#243056] text-xs text-white placeholder:text-slate-500 outline-none focus:border-violet-500"
                />
                <button
                  type="button"
                  disabled={chatLoading || !chatInput.trim()}
                  onClick={handleSendChat}
                  className="px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send</span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: WEB RESEARCH SYNTHESIS */}
          {tab === 'research' && (
            <div className="flex-1 min-h-0 flex flex-col p-5 gap-4 overflow-y-auto">
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  value={researchTopic}
                  onChange={(e) => setResearchTopic(e.target.value)}
                  placeholder="Enter a market, competitor, or UI/UX topic to research..."
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#11172A] border border-[#243056] text-xs text-white outline-none focus:border-cyan-400"
                />
                <button
                  type="button"
                  disabled={researchLoading}
                  onClick={handleRunResearch}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 text-white text-xs font-bold flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {researchLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Globe className="w-4 h-4" />
                  )}
                  <span>{researchLoading ? 'Researching Web...' : 'Run Grounded Research'}</span>
                </button>
              </div>

              {researchResult ? (
                <div className="space-y-4">
                  {researchResult.searchQueries?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {researchResult.searchQueries.map((q, i) => (
                        <span
                          key={i}
                          className="px-2.5 py-1 rounded-lg bg-[#141C36] border border-white/10 text-[10px] text-slate-300"
                        >
                          Query: {q}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="p-4 rounded-2xl bg-[#10162B] border border-white/10 text-xs text-slate-200 leading-relaxed whitespace-pre-wrap">
                    {researchResult.report}
                  </div>

                  {researchResult.sources.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-xs font-semibold text-white">Cited Web Sources</div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {researchResult.sources.map((s, idx) => (
                          <a
                            key={idx}
                            href={s.uri}
                            target="_blank"
                            rel="noreferrer"
                            className="p-2.5 rounded-xl bg-[#111830] border border-cyan-400/25 hover:border-cyan-400/60 flex items-center justify-between gap-2 text-xs text-cyan-200"
                          >
                            <span className="truncate">{s.title}</span>
                            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        onInsertCardToCanvas(
                          `Research: ${researchResult.topic.slice(0, 40)}`,
                          researchResult.report.slice(0, 220)
                        );
                        onClose();
                      }}
                      className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Insert Research Card to Canvas</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-center py-12 space-y-2">
                  <Globe className="w-10 h-10 text-cyan-400" />
                  <div className="text-sm font-semibold text-white">Google Search-Grounded Research</div>
                  <p className="text-xs text-slate-400 max-w-md">
                    Synthesize live market trends, design benchmarks, and UX recommendations with verified source links — saved automatically when you sign in.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: DOCUMENT & FILE ANALYZER */}
          {tab === 'docs' && (
            <div className="flex-1 min-h-0 p-5 overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-5 space-y-3">
                  <label className="block p-5 rounded-2xl border-2 border-dashed border-[#2A3764] hover:border-violet-500 bg-[#10162A] text-center cursor-pointer transition-colors">
                    <input
                      type="file"
                      accept=".pdf,.docx,.xlsx,.pptx,.txt,.md,.csv"
                      onChange={handleDocUpload}
                      className="hidden"
                    />
                    <Upload className="w-7 h-7 text-violet-400 mx-auto mb-2" />
                    <div className="text-xs font-semibold text-white">
                      {docFile ? docFile.name : 'Upload PDF, DOCX, XLSX, or PPTX'}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1">
                      Click to choose a document for Gemini analysis
                    </div>
                  </label>

                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        ['summarize', 'Summarize'],
                        ['extract', 'Extract Data'],
                        ['wireframe', 'UI Wireframe'],
                      ] as const
                    ).map(([m, lbl]) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setDocMode(m)}
                        className={`py-1.5 rounded-lg text-[11px] font-semibold ${
                          docMode === m
                            ? 'bg-violet-600 text-white'
                            : 'bg-[#11172A] text-slate-400 hover:text-white'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>

                  <textarea
                    rows={3}
                    value={docQuestion}
                    onChange={(e) => setDocQuestion(e.target.value)}
                    placeholder="Ask a specific question about your document..."
                    className="w-full p-3 rounded-xl bg-[#11172A] border border-[#243056] text-xs text-white outline-none focus:border-violet-500 resize-none"
                  />

                  <button
                    type="button"
                    disabled={!docFile || docLoading}
                    onClick={handleAnalyzeDoc}
                    className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {docLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <FileText className="w-4 h-4" />
                    )}
                    <span>{docLoading ? 'Analyzing Document...' : 'Analyze Document'}</span>
                  </button>
                </div>

                <div className="md:col-span-7 flex flex-col gap-3">
                  <div className="flex-1 min-h-[280px] p-4 rounded-2xl bg-[#10162B] border border-white/10 text-xs text-slate-200 leading-relaxed whitespace-pre-wrap overflow-y-auto">
                    {docResult ||
                      'Upload a product spec PDF, spreadsheet, slide deck, or Word document to extract structured data, summarize findings, or convert insights into canvas UI cards.'}
                  </div>
                  {docResult && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          onInsertCardToCanvas(
                            docFile?.name || 'Document Summary',
                            docResult.slice(0, 220)
                          );
                          onClose();
                        }}
                        className="px-4 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/40 text-cyan-200 text-xs font-semibold flex items-center gap-1.5"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Insert Summary Card to Canvas</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: AUDIO TRANSCRIPTION (Live Mic + File Upload) */}
          {tab === 'transcribe' && (
            <div className="flex-1 min-h-0 p-5 flex flex-col gap-4 overflow-y-auto">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={toggleLiveTranscribe}
                  className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${
                    isLiveTranscribing
                      ? 'bg-rose-600 text-white shadow-[0_0_24px_rgba(225,29,72,0.5)]'
                      : 'bg-violet-600 hover:bg-violet-500 text-white'
                  }`}
                >
                  {isLiveTranscribing ? (
                    <>
                      <MicOff className="w-4 h-4" />
                      <span>Stop Live Transcription</span>
                    </>
                  ) : (
                    <>
                      <Mic className="w-4 h-4" />
                      <span>Start Live Mic Transcription</span>
                    </>
                  )}
                </button>

                <label className="px-4 py-2.5 rounded-xl bg-[#131B33] hover:bg-[#1B2647] border border-cyan-400/35 text-cyan-200 text-xs font-semibold flex items-center gap-2 cursor-pointer">
                  <input
                    type="file"
                    accept="audio/*"
                    onChange={handleAudioFileUpload}
                    className="hidden"
                  />
                  {audioFileLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Upload className="w-4 h-4" />
                  )}
                  <span>{audioFileLoading ? 'Transcribing File...' : 'Upload Audio File'}</span>
                </label>

                {transcriptText && (
                  <button
                    type="button"
                    onClick={() => setTranscriptText('')}
                    className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs text-slate-400 hover:text-white"
                  >
                    Clear
                  </button>
                )}
              </div>

              <textarea
                value={transcriptText}
                onChange={(e) => setTranscriptText(e.target.value)}
                placeholder="Live streaming speech transcript or uploaded audio transcription will appear here..."
                className="flex-1 min-h-[260px] p-4 rounded-2xl bg-[#10162B] border border-white/10 text-sm text-slate-100 leading-relaxed outline-none focus:border-cyan-400 resize-none"
              />

              {transcriptText && (
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(transcriptText);
                      onNotify('Copied transcript');
                    }}
                    className="px-3.5 py-2 rounded-xl bg-[#141C35] text-xs font-semibold text-slate-200 hover:bg-[#1B2647]"
                  >
                    Copy Text
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onInsertCardToCanvas('Voice Transcript Note', transcriptText.slice(0, 260));
                      onClose();
                    }}
                    className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Insert Transcript onto Canvas</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* TAB 6: AI MULTI-SCREEN SITE GENERATOR */}
          {tab === 'site' && (
            <div className="flex-1 min-h-0 p-6 flex flex-col justify-center max-w-2xl mx-auto w-full space-y-4">
              <div>
                <h3 className="text-base font-bold text-white">Generate Connected Editable Screens</h3>
                <p className="text-xs text-slate-400 mt-1">
                  Describe any mobile app or desktop website and DesignX AI will assemble 2–3 wired prototype frames directly onto your canvas.
                </p>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {(['mobile', 'tablet', 'laptop', 'desktop'] as DeviceType[]).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setSiteDevice(d)}
                    className={`py-2 rounded-xl text-xs font-semibold capitalize border ${
                      siteDevice === d
                        ? 'bg-violet-600 text-white border-violet-400'
                        : 'bg-[#11172A] text-slate-400 border-white/10 hover:text-white'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
              <textarea
                rows={4}
                value={sitePrompt}
                onChange={(e) => setSitePrompt(e.target.value)}
                className="w-full p-3.5 rounded-xl bg-[#11172A] border border-[#243056] text-xs text-white outline-none focus:border-violet-500 resize-none"
              />
              <button
                type="button"
                disabled={siteLoading || !sitePrompt.trim()}
                onClick={handleGenerateSite}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-violet-600 via-fuchsia-600 to-cyan-500 text-white text-xs font-bold flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {siteLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Wand2 className="w-4 h-4" />
                )}
                <span>{siteLoading ? 'Building Editable Screens...' : 'Generate Multi-Frame Design'}</span>
              </button>
            </div>
          )}

          {/* TAB 7: LOCAL OFFLINE AI STACK (Mozilla Llamafile + VibeVoice) */}
          {tab === 'offline' && (
            <div className="flex-1 min-h-0 p-5 overflow-y-auto grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-[#10162B] border border-[#24325B] space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-white">Mozilla Llamafile Local LLM</h3>
                    <p className="text-[11px] text-slate-400">
                      Run private offline AI generation via localhost OpenAI-compatible Llamafile.
                    </p>
                  </div>
                  <label className="flex items-center gap-1.5 text-[11px] font-semibold text-cyan-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={offlineCfg.preferOfflineAI}
                      onChange={(e) => {
                        const next = { ...offlineCfg, preferOfflineAI: e.target.checked };
                        setOfflineCfg(next);
                        saveOfflineStackConfig(next);
                        onNotify(
                          e.target.checked
                            ? 'Offline-First AI Mode enabled'
                            : 'Cloud + Auto Offline Fallback active'
                        );
                      }}
                      className="accent-cyan-400"
                    />
                    <span>Offline First</span>
                  </label>
                </div>

                <div className="space-y-2">
                  <label className="block text-[11px] text-slate-300 font-semibold">
                    Llamafile Chat Completions URL
                  </label>
                  <input
                    value={offlineCfg.llamafileUrl}
                    onChange={(e) => {
                      const next = { ...offlineCfg, llamafileUrl: e.target.value };
                      setOfflineCfg(next);
                      saveOfflineStackConfig(next);
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-[#080C18] border border-white/10 text-xs text-white font-mono outline-none focus:border-cyan-400"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={llamaPingLoading}
                    onClick={async () => {
                      setLlamaPingLoading(true);
                      const res = await pingLlamafileServer(offlineCfg.llamafileUrl);
                      setLlamaPingResult(res);
                      setLlamaPingLoading(false);
                      onNotify(
                        res.ok
                          ? `Llamafile connected (${res.latencyMs}ms)`
                          : 'Llamafile server unreachable — built-in deterministic offline AI active'
                      );
                    }}
                    className="px-3.5 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-200 text-xs font-semibold"
                  >
                    {llamaPingLoading ? 'Checking...' : 'Test Llamafile Server'}
                  </button>
                  {llamaPingResult && (
                    <span
                      className={`text-[11px] font-semibold ${
                        llamaPingResult.ok ? 'text-emerald-300' : 'text-amber-300'
                      }`}
                    >
                      {llamaPingResult.ok
                        ? `Connected (${llamaPingResult.latencyMs}ms · ${llamaPingResult.model})`
                        : 'Offline fallback active'}
                    </span>
                  )}
                </div>

                <div className="pt-2 border-t border-white/10 space-y-2">
                  <textarea
                    rows={2}
                    value={offlinePrompt}
                    onChange={(e) => setOfflinePrompt(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-[#080C18] border border-white/10 text-xs text-white outline-none focus:border-violet-400 resize-none"
                  />
                  <button
                    type="button"
                    disabled={offlineRunning}
                    onClick={async () => {
                      setOfflineRunning(true);
                      const reply = await queryLocalLlamafile(
                        'You are Jarvis local UI architecture assistant.',
                        offlinePrompt
                      );
                      setOfflineReply(
                        reply ||
                          'Local Llamafile is not running on 127.0.0.1:8080 right now. Studio offline commands, templates, SVG art, and VibeVoice still run 100% locally in-browser!'
                      );
                      setOfflineRunning(false);
                    }}
                    className="w-full py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white"
                  >
                    {offlineRunning ? 'Querying Local Model...' : 'Run Local Prompt'}
                  </button>
                  {offlineReply && (
                    <div className="p-3 rounded-xl bg-[#080C18] border border-white/10 text-xs text-slate-200 whitespace-pre-wrap max-h-36 overflow-y-auto">
                      {offlineReply}
                    </div>
                  )}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[#10162B] border border-[#24325B] space-y-3">
                <div>
                  <h3 className="text-sm font-bold text-white">VibeVoice Offline Speech Studio</h3>
                  <p className="text-[11px] text-slate-400">
                    Multi-speaker offline voice synthesis & browser speech recognition fallback.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {(['Jarvis Neural', 'Aria Studio', 'Nova Calm', 'Echo Tech'] as const).map(
                    (speaker) => (
                      <button
                        key={speaker}
                        type="button"
                        onClick={() => {
                          const next = { ...offlineCfg, vibeVoiceSpeaker: speaker };
                          setOfflineCfg(next);
                          saveOfflineStackConfig(next);
                        }}
                        className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-colors ${
                          offlineCfg.vibeVoiceSpeaker === speaker
                            ? 'bg-violet-600/35 border-violet-400 text-white'
                            : 'bg-[#080C18] border-white/10 text-slate-300 hover:text-white'
                        }`}
                      >
                        {speaker}
                      </button>
                    )
                  )}
                </div>

                <textarea
                  rows={3}
                  value={vibeSampleText}
                  onChange={(e) => setVibeSampleText(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-[#080C18] border border-white/10 text-xs text-white outline-none focus:border-cyan-400 resize-none"
                />

                <button
                  type="button"
                  onClick={() => {
                    speakWithVibeVoice(vibeSampleText, offlineCfg.vibeVoiceSpeaker);
                    onNotify(`Speaking via VibeVoice (${offlineCfg.vibeVoiceSpeaker})`);
                  }}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 text-white text-xs font-bold flex items-center justify-center gap-2"
                >
                  <Volume2 className="w-4 h-4" />
                  <span>Test VibeVoice Synthesis</span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 8: OPEN-SOURCE AI TEXT DETECTOR (Lynote-style Two-Level Stylometric Analyzer) */}
          {tab === 'detector' && (
            <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
              <div className="lg:col-span-5 p-4 border-r border-white/10 overflow-y-auto space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                      <ScanSearch className="w-4 h-4 text-cyan-300" />
                      <span>Open-Source AI Text Detector</span>
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      Two-level stylometric inspection (Document + Sentence) — 100% local & free.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const frameCopy =
                        activeFrame?.elements
                          .map((el) => [el.props.text, el.props.subtitle].filter(Boolean).join('. '))
                          .filter(Boolean)
                          .join(' ') || '';
                      if (!frameCopy.trim()) {
                        onNotify('No copy found on the active frame');
                        return;
                      }
                      setDetectorText(frameCopy);
                      setDetectorReport(analyzeAIText(frameCopy));
                      onNotify(`Loaded copy from "${activeFrame?.name}"`);
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-[#131B33] hover:bg-[#1B2647] border border-cyan-400/30 text-[11px] font-semibold text-cyan-200"
                  >
                    Load Active Frame Copy
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = humanizeTextLocally(detectorText);
                      setDetectorText(next);
                      setDetectorReport(analyzeAIText(next));
                      onNotify('Humanized stiff AI phrases locally');
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/35 text-[11px] font-semibold text-emerald-200"
                  >
                    Humanize Locally
                  </button>
                </div>

                <textarea
                  rows={10}
                  value={detectorText}
                  onChange={(e) => {
                    const v = e.target.value;
                    setDetectorText(v);
                    setDetectorReport(analyzeAIText(v));
                  }}
                  placeholder="Paste marketing copy, articles, or UI text to inspect AI writing likelihood..."
                  className="w-full p-3 rounded-xl bg-[#10162B] border border-[#243056] text-xs text-white leading-relaxed outline-none focus:border-cyan-400 resize-none"
                />

                <button
                  type="button"
                  onClick={() => setDetectorReport(analyzeAIText(detectorText))}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 text-white text-xs font-bold flex items-center justify-center gap-2"
                >
                  <ScanSearch className="w-4 h-4" />
                  <span>Analyze Document & Sentences</span>
                </button>
              </div>

              <div className="lg:col-span-7 p-5 overflow-y-auto space-y-4 bg-[#070A13]">
                {detectorReport && (
                  <>
                    <div className="p-4 rounded-2xl bg-[#10162B] border border-white/10 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`px-3 py-1 rounded-lg text-xs font-extrabold uppercase tracking-wide border ${
                              detectorReport.verdict === 'Human'
                                ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                                : detectorReport.verdict === 'AI'
                                  ? 'bg-rose-500/20 border-rose-400/50 text-rose-200'
                                  : 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                            }`}
                          >
                            Verdict: {detectorReport.verdict}
                          </span>
                          <span className="text-xs font-semibold text-slate-300">
                            AI Signal: <strong className="text-white">{detectorReport.aiProbability}%</strong>
                          </span>
                          <span className="text-[11px] text-slate-400">
                            Confidence: <strong className="text-slate-200">{detectorReport.confidence}</strong>
                          </span>
                        </div>
                        <span className="text-[11px] font-mono text-slate-400">
                          {detectorReport.wordCount} words · {detectorReport.sentenceCount} sentences
                        </span>
                      </div>

                      <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                        <div
                          style={{ width: `${detectorReport.aiProbability}%` }}
                          className={`h-full transition-all ${
                            detectorReport.aiProbability >= 64
                              ? 'bg-rose-500'
                              : detectorReport.aiProbability >= 40
                                ? 'bg-amber-400'
                                : 'bg-emerald-400'
                          }`}
                        />
                      </div>

                      <p className="text-xs text-slate-200">{detectorReport.conclusion}</p>

                      {detectorReport.shortSampleWarning && (
                        <div className="p-2.5 rounded-xl bg-amber-500/12 border border-amber-400/35 text-[11px] text-amber-200 flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4 shrink-0" />
                          <span>Sample is under 80 words — accuracy improves on longer passages.</span>
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {detectorReport.signals.map((sig) => (
                        <div
                          key={sig.name}
                          className="p-3 rounded-xl bg-[#0D1326] border border-white/10 space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-bold text-white">{sig.name}</span>
                            <span
                              className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${
                                sig.impact === 'ai'
                                  ? 'bg-rose-500/20 text-rose-300'
                                  : sig.impact === 'human'
                                    ? 'bg-emerald-500/20 text-emerald-300'
                                    : 'bg-white/10 text-slate-300'
                              }`}
                            >
                              {sig.value}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400">{sig.detail}</p>
                        </div>
                      ))}
                    </div>

                    <div className="space-y-2">
                      <div className="text-xs font-bold text-white">Sentence-Level Highlights</div>
                      <div className="space-y-2">
                        {detectorReport.sentences.map((s) => (
                          <div
                            key={s.index}
                            className={`p-3 rounded-xl border text-xs space-y-1 ${
                              s.verdict === 'AI'
                                ? 'bg-rose-500/10 border-rose-400/35'
                                : s.verdict === 'Paraphrased'
                                  ? 'bg-amber-500/10 border-amber-400/35'
                                  : 'bg-emerald-500/10 border-emerald-400/35'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-[10px] uppercase tracking-wider text-slate-200">
                                {s.verdict} ({s.aiScore}% AI signal)
                              </span>
                              <span className="text-[10px] text-slate-400">{s.wordCount} words</span>
                            </div>
                            <p className="text-slate-100 leading-relaxed">{s.text}</p>
                            <p className="text-[10px] text-slate-400">{s.reasons.join(' · ')}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-[#0D1326] border border-white/10 space-y-1">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Detector Caveats
                      </div>
                      {detectorReport.caveats.map((c, idx) => (
                        <div key={idx} className="text-[11px] text-slate-400">
                          • {c}
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* TAB 9: OPEN-SOURCE CLAUDE CODE BEST-PRACTICE AI CODER */}
          {tab === 'coder' && (
            <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
              <div className="lg:col-span-5 p-4 border-r border-white/10 overflow-y-auto space-y-3">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                    <Terminal className="w-4 h-4 text-violet-300" />
                    <span>Open-Source Claude AI Coder</span>
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Command → Agent → Skill orchestration & best-practice repository rules.
                  </p>
                </div>

                {/* Best Practice Hygiene Checks */}
                {bestPracticeChecks.length > 0 && (
                  <div className="p-2.5 rounded-xl bg-[#10162B] border border-white/10 space-y-1.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                      Best-Practice Checklist
                    </div>
                    {bestPracticeChecks.map((chk) => (
                      <div key={chk.id} className="flex items-start gap-2 text-[11px]">
                        <CheckCircle2
                          className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${
                            chk.passed ? 'text-emerald-400' : 'text-amber-400'
                          }`}
                        />
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-200">{chk.rule}</div>
                          <div className="text-[10px] text-slate-400">{chk.note}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Slash Commands */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-slate-300">Slash Command</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {CLAUDE_BEST_PRACTICE_COMMANDS.map((cmd) => (
                      <button
                        key={cmd.command}
                        type="button"
                        onClick={() => {
                          setSelectedSlashCmd(cmd.command);
                          setCoderInstruction(cmd.defaultPrompt);
                        }}
                        className={`p-2 rounded-xl border text-left transition-colors ${
                          selectedSlashCmd === cmd.command
                            ? 'bg-violet-600/30 border-violet-400 text-white'
                            : 'bg-[#10162B] border-white/10 text-slate-300 hover:border-cyan-400/40'
                        }`}
                      >
                        <div className="text-[11px] font-mono font-bold text-cyan-300">
                          {cmd.command}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate">
                          {cmd.agent} · {cmd.skill}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <textarea
                  rows={3}
                  value={coderInstruction}
                  onChange={(e) => setCoderInstruction(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-[#10162B] border border-[#243056] text-xs text-white outline-none focus:border-violet-400 resize-none"
                />

                <button
                  type="button"
                  disabled={coderLoading || !activeProject || !activePage}
                  onClick={handleRunOpenSourceCoder}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 text-white text-xs font-bold flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {coderLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Terminal className="w-4 h-4" />
                  )}
                  <span>Run {selectedSlashCmd} (Open-Source)</span>
                </button>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      setCoderConfigView((v) => (v === 'claude-md' ? 'none' : 'claude-md'))
                    }
                    className="py-1.5 px-2.5 rounded-lg bg-[#131B33] hover:bg-[#1B2647] border border-white/10 text-[11px] font-semibold text-slate-200"
                  >
                    Generate CLAUDE.md
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setCoderConfigView((v) => (v === 'settings' ? 'none' : 'settings'))
                    }
                    className="py-1.5 px-2.5 rounded-lg bg-[#131B33] hover:bg-[#1B2647] border border-white/10 text-[11px] font-semibold text-slate-200"
                  >
                    .claude/settings.json
                  </button>
                </div>
              </div>

              <div className="lg:col-span-7 p-5 overflow-y-auto space-y-3 bg-[#070A13]">
                {coderConfigView !== 'none' && activeProject && activePage ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-cyan-300 font-mono">
                        {coderConfigView === 'claude-md' ? 'CLAUDE.md' : '.claude/settings.json'}
                      </span>
                      <button
                        type="button"
                        onClick={async () => {
                          const txt =
                            coderConfigView === 'claude-md'
                              ? generateClaudeMdForProject(activeProject, activePage)
                              : generateClaudeSettingsJson();
                          await navigator.clipboard.writeText(txt);
                          onNotify('Copied config to clipboard');
                        }}
                        className="px-3 py-1 rounded-lg bg-violet-600/30 border border-violet-400/40 text-[11px] font-semibold text-white flex items-center gap-1"
                      >
                        <Copy className="w-3 h-3" />
                        <span>Copy</span>
                      </button>
                    </div>
                    <pre className="p-4 rounded-2xl bg-[#0D1326] border border-white/10 text-[11px] font-mono text-slate-200 whitespace-pre-wrap overflow-x-auto">
                      {coderConfigView === 'claude-md'
                        ? generateClaudeMdForProject(activeProject, activePage)
                        : generateClaudeSettingsJson()}
                    </pre>
                  </div>
                ) : coderOutput ? (
                  <div className="space-y-3">
                    <div className="p-3.5 rounded-2xl bg-[#10162B] border border-white/10 space-y-1.5">
                      <div className="text-xs font-bold text-cyan-300">Execution Plan</div>
                      {coderOutput.planSteps.map((st, idx) => (
                        <div key={idx} className="text-[11px] text-slate-200">
                          {idx + 1}. {st}
                        </div>
                      ))}
                      <div className="pt-1 text-[11px] font-semibold text-emerald-300">
                        {coderOutput.verificationSummary}
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono font-bold text-white">
                        {coderOutput.codeFilename}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            await navigator.clipboard.writeText(coderOutput.code);
                            onNotify('Copied generated code');
                          }}
                          className="px-3 py-1 rounded-lg bg-[#131B33] border border-white/10 text-[11px] text-slate-200 flex items-center gap-1"
                        >
                          <Copy className="w-3 h-3" />
                          <span>Copy Code</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const blob = new Blob([coderOutput.code], { type: 'text/plain' });
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = coderOutput.codeFilename.split('/').pop() || 'code.tsx';
                            a.click();
                            URL.revokeObjectURL(url);
                          }}
                          className="px-3 py-1 rounded-lg bg-violet-600 text-[11px] font-bold text-white flex items-center gap-1"
                        >
                          <Download className="w-3 h-3" />
                          <span>Download</span>
                        </button>
                      </div>
                    </div>

                    <pre className="p-4 rounded-2xl bg-[#0D1326] border border-white/10 text-[11px] font-mono text-cyan-100 whitespace-pre-wrap overflow-x-auto">
                      {coderOutput.code}
                    </pre>
                  </div>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-2">
                    <Terminal className="w-10 h-10 text-violet-400" />
                    <div className="text-sm font-bold text-white">
                      Explore → Plan → Implement → Audit → Test
                    </div>
                    <p className="text-xs text-slate-400 max-w-md">
                      Pick a slash command on the left to run open-source agentic coding, generate CLAUDE.md memory, or export .claude/settings.json hooks with zero paid plans.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 10: UI/UX PRO MAX OPEN-SOURCE DESIGN SYSTEM STUDIO */}
          {tab === 'promax' && (
            <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
              <div className="lg:col-span-5 p-4 border-r border-white/10 overflow-y-auto space-y-3">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                    <Compass className="w-4 h-4 text-cyan-300" />
                    <span>UI/UX Pro Max Design Intelligence</span>
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Curated 60-30-10 palettes, typography pairings & UX audits — 100% open-source.
                  </p>
                </div>

                <input
                  value={proMaxQuery}
                  onChange={(e) => setProMaxQuery(e.target.value)}
                  placeholder="Filter by industry or style (Fintech, SaaS, Bento, Glass)..."
                  className="w-full px-3 py-2 rounded-xl bg-[#10162B] border border-[#243056] text-xs text-white outline-none focus:border-cyan-400"
                />

                <div className="space-y-2">
                  {filteredProMaxPacks.map((pack) => {
                    const active = pack.id === selectedProMaxPack.id;
                    return (
                      <button
                        key={pack.id}
                        type="button"
                        onClick={() => setSelectedProMaxId(pack.id)}
                        className={`w-full p-3 rounded-xl border text-left transition-all space-y-1.5 ${
                          active
                            ? 'bg-violet-600/25 border-violet-400 shadow-[0_0_18px_rgba(124,58,237,0.3)]'
                            : 'bg-[#10162B] border-white/10 hover:border-cyan-400/40'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-white">{pack.name}</span>
                          <span className="px-1.5 py-0.5 rounded bg-white/10 text-[9px] font-semibold text-cyan-200">
                            {pack.styleTag}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400">{pack.industry}</div>
                        <div className="flex items-center gap-1.5 pt-0.5">
                          {[
                            pack.tokens.background,
                            pack.tokens.surface,
                            pack.tokens.accent,
                            pack.tokens.textPrimary,
                          ].map((hex, i) => (
                            <span
                              key={i}
                              style={{ backgroundColor: hex }}
                              className="w-5 h-3 rounded border border-white/25"
                            />
                          ))}
                          <span className="text-[10px] font-mono text-slate-400 ml-1 truncate">
                            {pack.typography.displayFont} + {pack.typography.bodyFont}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-7 p-5 overflow-y-auto space-y-4 bg-[#070A13]">
                <div className="p-4 rounded-2xl bg-[#10162B] border border-white/10 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-white">{selectedProMaxPack.name}</div>
                      <div className="text-[11px] text-cyan-300">
                        {selectedProMaxPack.industry} · {selectedProMaxPack.typography.displayFont} /{' '}
                        {selectedProMaxPack.typography.bodyFont}
                      </div>
                    </div>
                    <label className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={proMaxFixUx}
                        onChange={(e) => setProMaxFixUx(e.target.checked)}
                        className="accent-emerald-400"
                      />
                      <span>Auto-Fix Touch Targets & Contrast</span>
                    </label>
                  </div>

                  <p className="text-xs text-slate-300">{selectedProMaxPack.description}</p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px]">
                    <div className="p-3 rounded-xl bg-[#0B1124] border border-emerald-400/25 space-y-1">
                      <div className="font-bold text-emerald-300">Reasoning Rules</div>
                      {selectedProMaxPack.reasoningRules.map((r, i) => (
                        <div key={i} className="text-slate-300">
                          • {r}
                        </div>
                      ))}
                    </div>
                    <div className="p-3 rounded-xl bg-[#0B1124] border border-rose-400/25 space-y-1">
                      <div className="font-bold text-rose-300">Avoid Anti-Patterns</div>
                      {selectedProMaxPack.antiPatterns.map((a, i) => (
                        <div key={i} className="text-slate-300">
                          • {a}
                        </div>
                      ))}
                    </div>
                  </div>

                  {onApplyProMaxStyle && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          onApplyProMaxStyle(selectedProMaxPack, 'frame', proMaxFixUx);
                          onClose();
                        }}
                        className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 text-white text-xs font-bold"
                      >
                        Apply to Active Frame
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onApplyProMaxStyle(selectedProMaxPack, 'page', proMaxFixUx);
                          onClose();
                        }}
                        className="px-3.5 py-2 rounded-xl bg-[#141D36] hover:bg-[#1D2A4D] border border-cyan-400/35 text-cyan-200 text-xs font-semibold"
                      >
                        Apply to Current Page
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onApplyProMaxStyle(selectedProMaxPack, 'project', proMaxFixUx);
                          onClose();
                        }}
                        className="px-3.5 py-2 rounded-xl bg-[#141D36] hover:bg-[#1D2A4D] border border-white/15 text-slate-200 text-xs font-semibold"
                      >
                        Apply to Entire Project
                      </button>
                    </div>
                  )}
                </div>

                {/* Live Frame UX Audit */}
                <div className="p-4 rounded-2xl bg-[#0D1326] border border-white/10 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-bold text-white flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-cyan-300" />
                      <span>
                        Live UX Audit — {activeFrame ? `"${activeFrame.name}"` : 'No frame selected'}
                      </span>
                    </div>
                    <span className="text-[11px] font-mono text-slate-400">
                      {proMaxFindings.length === 0
                        ? '0 UX warnings'
                        : `${proMaxFindings.length} fixable`}
                    </span>
                  </div>

                  {proMaxFindings.length === 0 ? (
                    <div className="text-xs text-emerald-300 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>All touch targets, font sizes, and frame bounds pass UX Pro Max rules.</span>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {proMaxFindings.map((f) => (
                        <div
                          key={f.id}
                          className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-400/30 text-xs"
                        >
                          <div className="font-semibold text-amber-200">{f.title}</div>
                          <div className="text-[11px] text-slate-300">{f.detail}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
