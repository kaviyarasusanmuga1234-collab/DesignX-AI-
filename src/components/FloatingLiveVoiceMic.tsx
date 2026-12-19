import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bug,
  Check,
  Code2,
  FlaskConical,
  Keyboard,
  Languages,
  Loader2,
  Mic,
  MicOff,
  Palette,
  RefreshCw,
  Search,
  Settings2,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  isTtsAudioPlaying,
  speakWithVibeVoice,
  stopVibeVoiceSpeech,
  unlockVoiceAudioContext,
} from '../utils/offlineAiEngine';
import { detectBackgroundSkill } from '../utils/backgroundAiOrchestrator';
import { MovableContextPopup } from './MovableContextPopup';
import {
  chatWithLocalOllama,
  loadAISettingsPrefs,
  speakOfflineLocalVoice,
  stopOfflineLocalVoice,
} from '../utils/ollamaLocalClient';

export type AIBuildStage =
  | 'idle'
  | 'plan'
  | 'research'
  | 'design'
  | 'code'
  | 'develop'
  | 'bugfix'
  | 'test'
  | 'complete';

export interface LiveToolCall {
  id?: string;
  name: string;
  args: Record<string, unknown>;
}

export interface StudioVoiceContext {
  activeDevice: string;
  frameWidth: number;
  frameHeight: number;
  frameName: string;
  selectedElementName?: string;
  selectedElementType?: string;
  elementsSummary?: Array<{ name: string; type: string; text?: string }>;
}

export interface ToolCallExecutionResult {
  verified?: boolean;
  message?: string;
}

interface FloatingLiveVoiceMicProps {
  onLiveToolCall: (call: LiveToolCall) => void | Promise<ToolCallExecutionResult | void>;
  onNotify: (msg: string) => void;
  isProcessing?: boolean;
  aiStage?: AIBuildStage;
  studioContext?: StudioVoiceContext;
  onOpenQuickChat?: (pos: { x: number; y: number }) => void;
}

type OrbitalIconKey = 'research' | 'design' | 'code' | 'bugfix' | 'test';

interface OrbitalStageDef {
  id: OrbitalIconKey;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
  angleDeg: number;
}

const ORBITAL_STAGES: OrbitalStageDef[] = [
  { id: 'research', label: 'Research', Icon: Search, angleDeg: -145 },
  { id: 'design', label: 'Designing', Icon: Palette, angleDeg: 180 },
  { id: 'code', label: 'Code Writing', Icon: Code2, angleDeg: 132 },
  { id: 'bugfix', label: 'Bug Finder', Icon: Bug, angleDeg: -96 },
  { id: 'test', label: 'Testing', Icon: FlaskConical, angleDeg: 82 },
];

interface MicCustomizationPrefs {
  micColor: string;
  micAccent: string;
  showLoadingRing: boolean;
  enabledIcons: Record<OrbitalIconKey, boolean>;
}

const MIC_PREFS_STORAGE_KEY = 'designx_mic_customization_v1';

const DEFAULT_MIC_PREFS: MicCustomizationPrefs = {
  micColor: '#6D4AFF',
  micAccent: '#22D3EE',
  showLoadingRing: true,
  enabledIcons: {
    research: true,
    design: true,
    code: true,
    bugfix: true,
    test: true,
  },
};

const MIC_COLOR_PRESETS: Array<{ label: string; color: string; accent: string }> = [
  { label: 'Cyber Violet', color: '#6D4AFF', accent: '#22D3EE' },
  { label: 'Emerald Teal', color: '#10B981', accent: '#06B6D4' },
  { label: 'Crimson Rose', color: '#F43F5E', accent: '#F97316' },
  { label: 'Solar Gold', color: '#F59E0B', accent: '#EF4444' },
  { label: 'Royal Cobalt', color: '#3B82F6', accent: '#8B5CF6' },
  { label: 'Obsidian Slate', color: '#334155', accent: '#94A3B8' },
];

function loadMicPrefs(): MicCustomizationPrefs {
  try {
    const raw = localStorage.getItem(MIC_PREFS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<MicCustomizationPrefs>;
      return {
        micColor: typeof parsed.micColor === 'string' ? parsed.micColor : DEFAULT_MIC_PREFS.micColor,
        micAccent: typeof parsed.micAccent === 'string' ? parsed.micAccent : DEFAULT_MIC_PREFS.micAccent,
        showLoadingRing:
          typeof parsed.showLoadingRing === 'boolean'
            ? parsed.showLoadingRing
            : DEFAULT_MIC_PREFS.showLoadingRing,
        enabledIcons: {
          ...DEFAULT_MIC_PREFS.enabledIcons,
          ...(parsed.enabledIcons || {}),
        },
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    ...DEFAULT_MIC_PREFS,
    enabledIcons: { ...DEFAULT_MIC_PREFS.enabledIcons },
  };
}

function saveMicPrefs(prefs: MicCustomizationPrefs): void {
  try {
    localStorage.setItem(MIC_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage errors
  }
}

function getStageStatus(
  nodeId: OrbitalIconKey,
  currentStage: AIBuildStage,
  isProcessing: boolean
): 'done' | 'active' | 'pending' {
  const effective: AIBuildStage =
    currentStage !== 'idle' ? currentStage : isProcessing ? 'design' : 'idle';
  const order: Record<OrbitalIconKey, number> = {
    research: 1,
    design: 2,
    code: 3,
    bugfix: 4,
    test: 5,
  };
  const currentIdx =
    effective === 'plan' || effective === 'research'
      ? 1
      : effective === 'design'
        ? 2
        : effective === 'code' || effective === 'develop'
          ? 3
          : effective === 'bugfix'
            ? 4
            : effective === 'test'
              ? 5
              : effective === 'complete'
                ? 6
                : 0;
  const targetIdx = order[nodeId];
  if (currentIdx === 0) return 'pending';
  if (effective === 'complete') return 'done';
  if (currentIdx > targetIdx) return 'done';
  if (currentIdx === targetIdx) return 'active';
  return 'pending';
}

function downsampleBuffer(buffer: Float32Array, inputRate: number, outputRate: number): Int16Array {
  if (inputRate === outputRate) {
    const out = new Int16Array(buffer.length);
    for (let i = 0; i < buffer.length; i++) {
      const s = Math.max(-1, Math.min(1, buffer[i]));
      out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }
    return out;
  }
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

function int16ToBase64(pcm: Int16Array): string {
  const bytes = new Uint8Array(pcm.buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

function base64ToInt16(b64: string): Int16Array {
  const binary = atob(b64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Int16Array(bytes.buffer);
}

interface SpeechRecognitionErrorEventMinimal {
  error?: string;
}

interface SpeechRecognitionMinimal {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal?: boolean }> }) => void) | null;
  onerror: ((ev: SpeechRecognitionErrorEventMinimal) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export const FloatingLiveVoiceMic: React.FC<FloatingLiveVoiceMicProps> = ({
  onLiveToolCall,
  onNotify,
  isProcessing = false,
  aiStage = 'idle',
  studioContext,
  onOpenQuickChat,
}) => {
  const [status, setStatus] = useState<'idle' | 'connecting' | 'live'>('idle');
  const [voiceLang, setVoiceLang] = useState<'en-US' | 'ta-IN'>(() => {
    try {
      const saved = localStorage.getItem('designx_voice_lang_v1');
      if (saved === 'ta-IN' || saved === 'en-US') return saved;
    } catch {
      // ignore
    }
    return 'en-US';
  });
  const [mutedOutput, setMutedOutput] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [aiSpeaking, setAiSpeaking] = useState(false);
  const [micPrefs, setMicPrefs] = useState<MicCustomizationPrefs>(loadMicPrefs);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsPos, setSettingsPos] = useState<{ x: number; y: number }>({ x: 820, y: 110 });

  const [orbPos, setOrbPos] = useState<{ x: number; y: number }>(() => {
    try {
      const saved = localStorage.getItem('jarvis_mic_pos_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (typeof parsed?.x === 'number' && typeof parsed?.y === 'number') {
          return {
            x: Math.max(12, Math.min(window.innerWidth - 54, parsed.x)),
            y: Math.max(12, Math.min(window.innerHeight - 54, parsed.y)),
          };
        }
      }
    } catch {
      // ignore storage failure
    }
    return {
      x: typeof window !== 'undefined' ? Math.max(16, window.innerWidth - 54) : 920,
      y: 62,
    };
  });
  const [isDraggingOrb, setIsDraggingOrb] = useState(false);
  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  }>({ active: false, moved: false, startX: 0, startY: 0, origX: 0, origY: 0 });
  const suppressNextClickRef = useRef(false);

  useEffect(() => {
    saveMicPrefs(micPrefs);
  }, [micPrefs]);

  useEffect(() => {
    const handleResize = () => {
      setOrbPos((prev) => ({
        x: Math.max(12, Math.min(window.innerWidth - 54, prev.x)),
        y: Math.max(12, Math.min(window.innerHeight - 54, prev.y)),
      }));
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      if (!dragRef.current.active) return;
      const dx = e.clientX - dragRef.current.startX;
      const dy = e.clientY - dragRef.current.startY;
      if (!dragRef.current.moved && Math.hypot(dx, dy) > 5) {
        dragRef.current.moved = true;
        setIsDraggingOrb(true);
      }
      if (dragRef.current.moved) {
        const nextX = Math.max(12, Math.min(window.innerWidth - 54, dragRef.current.origX + dx));
        const nextY = Math.max(12, Math.min(window.innerHeight - 54, dragRef.current.origY + dy));
        setOrbPos({ x: nextX, y: nextY });
      }
    };

    const handlePointerUp = () => {
      if (!dragRef.current.active) return;
      const didMove = dragRef.current.moved;
      dragRef.current.active = false;
      dragRef.current.moved = false;
      setIsDraggingOrb(false);
      if (didMove) {
        suppressNextClickRef.current = true;
        setOrbPos((current) => {
          try {
            localStorage.setItem('jarvis_mic_pos_v1', JSON.stringify(current));
          } catch {
            // ignore
          }
          return current;
        });
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, []);

  const wsRef = useRef<WebSocket | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const speechRecRef = useRef<SpeechRecognitionMinimal | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const mutedOutputRef = useRef(false);
  const isLiveRef = useRef(false);
  const offlineVoiceActiveRef = useRef(false);
  const wsUnavailableRef = useRef(false);
  const voiceLangRef = useRef<'en-US' | 'ta-IN'>(voiceLang);
  const voiceHistoryRef = useRef<Array<{ role: 'user' | 'assistant'; text: string }>>([]);
  const onToolCallRef = useRef(onLiveToolCall);
  const studioContextRef = useRef<StudioVoiceContext | undefined>(studioContext);

  useEffect(() => {
    onToolCallRef.current = onLiveToolCall;
  }, [onLiveToolCall]);

  useEffect(() => {
    mutedOutputRef.current = mutedOutput;
    if (mutedOutput) {
      stopVibeVoiceSpeech();
      for (const src of activeSourcesRef.current) {
        try {
          src.stop();
        } catch {
          // ignore
        }
      }
      activeSourcesRef.current = [];
      setAiSpeaking(false);
    }
  }, [mutedOutput]);

  useEffect(() => {
    voiceLangRef.current = voiceLang;
    try {
      localStorage.setItem('designx_voice_lang_v1', voiceLang);
    } catch {
      // ignore
    }
    if (offlineVoiceActiveRef.current && speechRecRef.current) {
      speechRecRef.current.lang = voiceLang;
      try {
        speechRecRef.current.stop();
      } catch {
        // onend will restart with updated lang
      }
    }
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      try {
        wsRef.current.send(JSON.stringify({ type: 'lang', lang: voiceLang }));
      } catch {
        // ignore
      }
    }
  }, [voiceLang]);

  useEffect(() => {
    studioContextRef.current = studioContext;
    if (status === 'live' && studioContext && wsRef.current?.readyState === WebSocket.OPEN) {
      try {
        wsRef.current.send(
          JSON.stringify({ type: 'context', lang: voiceLangRef.current, ...studioContext })
        );
      } catch {
        // ignore
      }
    }
  }, [status, studioContext]);

  const stopPlaybackQueue = useCallback(() => {
    stopVibeVoiceSpeech();
    stopOfflineLocalVoice();
    for (const src of activeSourcesRef.current) {
      try {
        src.stop();
      } catch {
        // ignore
      }
    }
    activeSourcesRef.current = [];
    setAiSpeaking(false);
    if (outputCtxRef.current) {
      nextStartTimeRef.current = outputCtxRef.current.currentTime;
    }
  }, []);

  const speakReply = useCallback((replyText: string, overrideLang?: 'en-US' | 'ta-IN') => {
    if (!replyText.trim() || mutedOutputRef.current) return;
    const aiPrefs = loadAISettingsPrefs();
    const effectiveLang = overrideLang || voiceLangRef.current;
    if (aiPrefs.engine === 'ollama' || (typeof navigator !== 'undefined' && !navigator.onLine)) {
      if (!aiPrefs.offlineVoiceEnabled) return;
      const spoke = speakOfflineLocalVoice(replyText, {
        lang: effectiveLang,
        rate: aiPrefs.offlineVoiceRate,
        pitch: aiPrefs.offlineVoicePitch,
        onStart: () => setAiSpeaking(true),
        onEnd: () => setAiSpeaking(false),
      });
      if (spoke) return;
    }
    speakWithVibeVoice(replyText, undefined, {
      lang: effectiveLang,
      onStart: () => setAiSpeaking(true),
      onEnd: () => setAiSpeaking(false),
    });
  }, []);

  const schedulePcmPlayback = useCallback((base64Pcm: string) => {
    if (mutedOutputRef.current) return;
    if (!outputCtxRef.current) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      outputCtxRef.current = new AudioCtx({ sampleRate: 24000 });
      nextStartTimeRef.current = outputCtxRef.current.currentTime;
    }
    const ctx = outputCtxRef.current;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const int16 = base64ToInt16(base64Pcm);
    const float32 = new Float32Array(int16.length);
    for (let i = 0; i < int16.length; i++) {
      float32[i] = int16[i] / 32768;
    }

    const buffer = ctx.createBuffer(1, float32.length, 24000);
    buffer.copyToChannel(float32, 0);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);

    const startAt = Math.max(ctx.currentTime + 0.01, nextStartTimeRef.current);
    source.start(startAt);
    nextStartTimeRef.current = startAt + buffer.duration;
    activeSourcesRef.current.push(source);
    setAiSpeaking(true);
    source.onended = () => {
      activeSourcesRef.current = activeSourcesRef.current.filter((s) => s !== source);
      if (activeSourcesRef.current.length === 0) {
        setAiSpeaking(false);
      }
    };
  }, []);

  const releaseMediaAndSocket = useCallback(() => {
    try {
      processorRef.current?.disconnect();
    } catch {
      // ignore
    }
    processorRef.current = null;

    try {
      inputCtxRef.current?.close();
    } catch {
      // ignore
    }
    inputCtxRef.current = null;

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }

    if (wsRef.current) {
      const sock = wsRef.current;
      wsRef.current = null;
      sock.onopen = null;
      sock.onmessage = null;
      sock.onerror = null;
      sock.onclose = null;
      try {
        sock.close();
      } catch {
        // ignore
      }
    }
  }, []);

  const stopSession = useCallback(() => {
    isLiveRef.current = false;
    offlineVoiceActiveRef.current = false;
    voiceHistoryRef.current = [];
    setStatus('idle');
    setAudioLevel(0);
    setAiSpeaking(false);

    if (speechRecRef.current) {
      const rec = speechRecRef.current;
      speechRecRef.current = null;
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      try {
        rec.stop();
      } catch {
        // ignore
      }
    }

    stopPlaybackQueue();
    try {
      outputCtxRef.current?.close();
    } catch {
      // ignore
    }
    outputCtxRef.current = null;

    releaseMediaAndSocket();
  }, [stopPlaybackQueue, releaseMediaAndSocket]);

  useEffect(() => {
    return () => {
      stopSession();
    };
  }, [stopSession]);

  /**
   * Full-Potential Gemini + Instant Multilingual Voice Command Dispatcher (Vercel & AI Studio)
   * Speaks Tamil fluently when voiceLang is ta-IN, and never renders bottom spoken captions.
   */
  const dispatchSpokenTranscript = useCallback(
    async (transcript: string) => {
      const clean = transcript.trim();
      if (!clean) return;

      // 0. Voice-triggered live language switch (works mid-conversation!)
      if (
        /(?:speak|talk|switch|change|reply)\s*(?:in|to)?\s*tamil\b|\btamil\s*(?:la|ல)\s*pesu\b|தமிழ்(?:ல|ல்|இல்)\s*(?:பேசு|பேசுங்க|மாத்து)/i.test(
          clean
        )
      ) {
        voiceLangRef.current = 'ta-IN';
        setVoiceLang('ta-IN');
        const reply = 'சரி, இனி நான் தமிழில் பேசுகிறேன். உங்களுக்கு என்ன உதவி வேண்டும்?';
        voiceHistoryRef.current = [
          ...voiceHistoryRef.current.slice(-5),
          { role: 'user', text: clean },
          { role: 'assistant', text: reply },
        ];
        speakReply(reply, 'ta-IN');
        return;
      }
      if (
        /(?:speak|talk|switch|change|reply)\s*(?:in|to)?\s*english\b|இங்கிலீஷ்(?:ல|ல்)\s*(?:பேசு|மாத்து)|ஆங்கிலத்தில்\s*பேசு/i.test(
          clean
        )
      ) {
        voiceLangRef.current = 'en-US';
        setVoiceLang('en-US');
        const reply = 'Sure, I will speak in English now. How can I help with your design?';
        voiceHistoryRef.current = [
          ...voiceHistoryRef.current.slice(-5),
          { role: 'user', text: clean },
          { role: 'assistant', text: reply },
        ];
        speakReply(reply, 'en-US');
        return;
      }

      const hasTamilCue =
        /[\u0B80-\u0BFF]/.test(clean) ||
        /\b(vanakkam|epdi|eppadi|irukka|irukkinga|pesu|sollu|pannu|maathu|venum|podu|enna|yaaru)\b/i.test(
          clean
        );
      const isTa = voiceLangRef.current === 'ta-IN' || hasTamilCue;
      const effectiveLang: 'en-US' | 'ta-IN' = isTa ? 'ta-IN' : 'en-US';

      const aiPrefs = loadAISettingsPrefs();
      // 0.5 Offline Local Ollama Voice Engine (zero internet / API key required!)
      if (aiPrefs.engine === 'ollama') {
        const isPureCanvasEdit =
          /(add|insert|create|build|change|color|glow|delete|resize|move|button|card|theme|சேர்|மாத்து|கலர்|பட்டன்|தீம்)/i.test(clean);
        if (!isPureCanvasEdit) {
          const ollamaRes = await chatWithLocalOllama(clean, {
            baseUrl: aiPrefs.ollamaUrl,
            model: aiPrefs.ollamaModel,
            lang: effectiveLang,
            history: voiceHistoryRef.current,
          });
          if (ollamaRes.ok && ollamaRes.reply) {
            voiceHistoryRef.current = [
              ...voiceHistoryRef.current.slice(-5),
              { role: 'user', text: clean },
              { role: 'assistant', text: ollamaRes.reply },
            ];
            speakReply(ollamaRes.reply, effectiveLang);
            return;
          }
        }
      }

      // 1. HTTPS Serverless Gemini Voice Router (/api/voice-command — works identically on Vercel & Node!)
      if (aiPrefs.engine !== 'ollama' && (typeof navigator === 'undefined' || navigator.onLine)) {
        try {
          const resp = await fetch('/api/voice-command', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              transcript: clean,
              lang: effectiveLang,
              history: voiceHistoryRef.current.slice(-6),
              studioContext: studioContextRef.current,
            }),
          });
          if (resp.ok) {
            const data = (await resp.json()) as {
              spokenReply?: string;
              toolCalls?: LiveToolCall[];
              fallback?: boolean;
            };
            if (!data.fallback) {
              if (Array.isArray(data.toolCalls) && data.toolCalls.length > 0) {
                let verifiedCount = 0;
                let anyUnverified = false;
                let lastFeedback = '';

                for (const tc of data.toolCalls) {
                  try {
                    const execRes = await onToolCallRef.current(tc);
                    if (execRes && execRes.verified === false) {
                      anyUnverified = true;
                      if (execRes.message) lastFeedback = execRes.message;
                    } else {
                      verifiedCount += 1;
                      if (execRes?.message) lastFeedback = execRes.message;
                    }
                  } catch {
                    anyUnverified = true;
                  }
                }

                // Always honor Tamil spokenReply from Gemini rather than overwriting it with English internal messages!
                const replyText =
                  anyUnverified && verifiedCount === 0
                    ? isTa
                      ? 'கேன்வாஸில் எந்த மாற்றமும் பொருந்தவில்லை.'
                      : lastFeedback || 'No visual changes were applied to the canvas.'
                    : data.spokenReply ||
                      (isTa ? 'உங்கள் கட்டளையை செயல்படுத்திவிட்டேன்.' : lastFeedback || 'Done!');

                voiceHistoryRef.current = [
                  ...voiceHistoryRef.current.slice(-5),
                  { role: 'user', text: clean },
                  { role: 'assistant', text: replyText },
                ];
                speakReply(replyText, effectiveLang);
                return;
              }

              // Direct conversational Tamil / English reply (no canvas mutation needed!)
              if (data.spokenReply && data.spokenReply.trim()) {
                const replyText = data.spokenReply.trim();
                voiceHistoryRef.current = [
                  ...voiceHistoryRef.current.slice(-5),
                  { role: 'user', text: clean },
                  { role: 'assistant', text: replyText },
                ];
                speakReply(replyText, effectiveLang);
                return;
              }
            }
          }
        } catch {
          // Fall through seamlessly to instant multilingual intent router
        }
      }

      // 2. Instant Multilingual Local Intent Router (English + Tamil + Tanglish)
      const lower = clean.toLowerCase();

      // Instant conversational fallback (works offline or during transient API 503 spikes)
      if (/^(hi|hello|hey|good\s*(morning|afternoon|evening)|vanakkam|வணக்கம்|ஹலோ|ஹாய்|வணக்கங்கள்)[\s!?.]*$/i.test(clean) || /எப்படி\s*இருக்க|epdi\s*irukk|how\s+are\s+you/i.test(clean)) {
        const reply = isTa
          ? 'வணக்கம்! நான் நலமாக இருக்கிறேன். உங்கள் டிசைனில் இன்று என்ன மாற்றம் அல்லது புதிய பக்கம் உருவாக்க வேண்டும்?'
          : 'Hello! I am doing great. What would you like to design or edit today?';
        speakReply(reply, effectiveLang);
        return;
      }
      if (/who\s+are\s+you|what\s+can\s+you\s+do|நீ\s*யாரு|நீங்கள்\s*யார்|என்னெல்லாம்\s*பண்ணுவ|என்ன\s*செய்வ/i.test(clean)) {
        const reply = isTa
          ? 'நான் ஜார்விஸ், உங்கள் டிசைன் எக்ஸ் AI உதவியாளர். வெப்சைட் டிசைன், கலர் மாற்றம், தீம், அனிமேஷன் மற்றும் கோட் பிரிவியூ எல்லாவற்றையும் குரலாலேயே செய்து தருவேன்.'
          : 'I am Jarvis, your DesignX AI assistant. I can create screens, change colors, apply themes, add animations, and run live previews by voice.';
        speakReply(reply, effectiveLang);
        return;
      }
      if (/^(thanks|thank\s*you|nanri|nandri|நன்றி|சூப்பர்|super|ok|okay|சரி)[\s!?.]*$/i.test(clean)) {
        const reply = isTa
          ? 'மகிழ்ச்சி! வேறு ஏதாவது மாற்றம் வேண்டுமா?'
          : 'You are welcome! Let me know what you would like to do next.';
        speakReply(reply, effectiveLang);
        return;
      }

      const matchedBgSkill = detectBackgroundSkill(clean);

      if (matchedBgSkill) {
        await onToolCallRef.current({
          name: 'run_background_ai_skill',
          args: {
            skill: matchedBgSkill,
            prompt: clean,
            speakReply: false,
          },
        });
        speakReply(
          isTa
            ? 'உங்கள் கட்டளையை செயல்படுத்திவிட்டேன்.'
            : 'Completed your AI request.'
        );
      } else if (/(?:change|convert|turn|make).*\b(?:into|to|as)\s+button\b|பட்டனாக\s*மாத்து|பட்டனா\s*மாத்து/i.test(clean)) {
        await onToolCallRef.current({
          name: 'convert_to_button',
          args: { elementNameMatch: studioContextRef.current?.selectedElementName || '' },
        });
        speakReply(
          isTa
            ? 'தேர்ந்தெடுத்த பகுதியை பட்டனாக மாற்றிவிட்டேன்.'
            : 'Converted the selected component into an interactive button.'
        );
      } else if (/(?:write|add|set)\s*(?:js|javascript|script|code)|ஸ்கிரிப்ட்\s*(?:சேர்|ஆட்)/i.test(clean) && /[:=]/.test(clean)) {
        const scriptBody = clean.slice(clean.search(/[:=]/) + 1).trim();
        await onToolCallRef.current({
          name: 'set_element_script',
          args: {
            elementNameMatch: studioContextRef.current?.selectedElementName || '',
            script: scriptBody,
          },
        });
        speakReply(
          isTa
            ? 'ஜாவாஸ்கிரிப்ட் செயல்பாட்டை சேர்த்துவிட்டேன்.'
            : 'Attached custom JavaScript to your component.'
        );
      } else if (/(?:only\s+numbers|numbers\s+only|letters\s+only|text\s+only|require\s+@|must\s+include\s+@)/i.test(clean)) {
        const mode = /numbers/i.test(clean)
          ? 'numbers'
          : /letters|text/i.test(clean)
            ? 'text'
            : 'email-at';
        await onToolCallRef.current({
          name: 'set_input_validation',
          args: { elementNameMatch: studioContextRef.current?.selectedElementName || '', mode },
        });
        speakReply(
          isTa
            ? 'இன்புட் விதிமுறையை அமைத்துவிட்டேன்.'
            : `Applied ${mode} input rule.`
        );
      } else if (/(add|insert|சேர்|ஆட்|போடு|வை)/i.test(clean) && /(button|card|text|input|navbar|header|பட்டன்|கார்டு|டெக்ஸ்ட்|இன்புட்)/i.test(clean) && !/(கலர்|color|நிறம்)/i.test(clean)) {
        const elType = /card|கார்டு/i.test(clean)
          ? 'card'
          : /text|டெக்ஸ்ட்/i.test(clean)
            ? 'text'
            : /input|இன்புட்/i.test(clean)
              ? 'input'
              : /navbar/i.test(clean)
                ? 'navbar'
                : 'button';
        await onToolCallRef.current({
          name: 'add_ui_component',
          args: { elementType: elType },
        });
        speakReply(
          isTa
            ? `புதிய ${elType === 'button' ? 'பட்டன்' : elType === 'card' ? 'கார்டு' : 'பகுதியை'} சேர்த்துவிட்டேன்.`
            : `Added a new ${elType} to the frame.`
        );
      } else if (/(theme|தீம்|spiderman|iron\s*man|tree\s*theme|forest\s*theme|glassmorphism|ஸ்பைடர்மேன்|அயன்மேன்)/i.test(lower) && !/(create|build)\s+(website|app|login)/i.test(lower)) {
        await onToolCallRef.current({
          name: 'apply_design_theme',
          args: { theme: clean, prompt: clean },
        });
        speakReply(
          isTa
            ? 'நீங்கள் கேட்ட தீமை டிசைனில் மாற்றிவிட்டேன்.'
            : 'Applied your requested theme across the design.'
        );
      } else if (/(fix error|clear error|bug|எரர்|கிளியர்|சரி\s*பண்ணு)/i.test(clean)) {
        await onToolCallRef.current({
          name: 'run_project_in_studio',
          args: { action: 'fix_errors' },
        });
        speakReply(
          isTa
            ? 'பிழைகளை சரிசெய்ய டெர்மினலை திறந்துவிட்டேன்.'
            : 'Scanning and fixing project errors in terminal.'
        );
      } else if (/(terminal|powershell|டெர்மினல்)/i.test(clean)) {
        await onToolCallRef.current({
          name: 'run_project_in_studio',
          args: { action: 'open_terminal' },
        });
        speakReply(isTa ? 'டெர்மினலை திறந்துவிட்டேன்.' : 'Opening PowerShell terminal.');
      } else if (/(preview|பிரிவியூ|run project|run my project|ப்ராஜெக்ட்.*ரன்|ரன் பண்ணு)/i.test(clean)) {
        await onToolCallRef.current({
          name: 'run_project_in_studio',
          args: { action: /preview|பிரிவியூ/i.test(clean) ? 'live_preview' : 'run_project' },
        });
        speakReply(
          isTa
            ? 'லைவ் ரியாக்ட் பிரிவியூவை திறந்துவிட்டேன்.'
            : 'Opening live React project preview.'
        );
      } else if (/(readme|index\.html)/i.test(lower)) {
        const fileMatch = clean.match(/([\w./-]+\.(?:md|html?|tsx|jsx|css|json))/i);
        await onToolCallRef.current({
          name: 'run_project_in_studio',
          args: { action: 'view_file', filePath: fileMatch?.[1] || 'README.md' },
        });
        speakReply(
          isTa ? 'கோப்பை எடிட்டிங் பக்கத்தில் திறந்துவிட்டேன்.' : 'Opening the requested file.'
        );
      } else if (/(mobile|phone|desktop|laptop|tablet|டெஸ்க்டாப்|மொபைல்|போன்)/i.test(clean) && /(convert|switch|reflow|adapt|change|மாத்து|மாற்று)/i.test(clean)) {
        const device = /mobile|phone|மொபைல்|போன்/i.test(clean)
          ? 'mobile'
          : /tablet/i.test(clean)
            ? 'tablet'
            : /laptop/i.test(clean)
              ? 'laptop'
              : 'desktop';
        await onToolCallRef.current({
          name: 'reflow_design_to_device',
          args: { device, scope: 'project' },
        });
        speakReply(
          isTa
            ? `${device} அளவிற்கு டிசைனை மாற்றிவிட்டேன்.`
            : `Converted layout to ${device} viewport.`
        );
      } else if (/(create|build|design|make|generate|உருவாக்கு|டிசைன்|கிரியேட்)/i.test(clean) && !/(கலர்|color|நிறம்|பட்டன்|button|background|பேக்ரவுண்ட்)/i.test(clean)) {
        await onToolCallRef.current({
          name: 'generate_custom_design',
          args: { prompt: clean, device: studioContextRef.current?.activeDevice || 'desktop' },
        });
        speakReply(
          isTa
            ? 'நீங்கள் கேட்ட புதிய டிசைனை உருவாக்குகிறேன்.'
            : 'Planning and building your requested design.'
        );
      } else {
        const execRes = await onToolCallRef.current({
          name: 'self_update_canvas',
          args: { instruction: clean },
        });
        if (execRes?.verified) {
          speakReply(
            isTa
              ? 'உங்கள் விருப்பப்படி டிசைனை மாற்றிவிட்டேன்.'
              : execRes.message || 'Updated your design.'
          );
        } else {
          speakReply(
            isTa
              ? 'கேன்வாஸில் எந்த மாற்றமும் பொருந்தவில்லை. தெளிவாக மீண்டும் கூறுங்கள்.'
              : execRes?.message || 'Please specify the element or color change you want.'
          );
        }
      }
    },
    [speakReply]
  );

  /**
   * Smart Web Speech + HTTPS Gemini Voice Mode
   * Works reliably on Vercel (no WebSocket server required), Chrome, Edge, Safari, and offline.
   */
  const startSmartSpeechSession = useCallback(() => {
    releaseMediaAndSocket();

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionMinimal;
      webkitSpeechRecognition?: new () => SpeechRecognitionMinimal;
    };
    const Rec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Rec) {
      onNotify('Speech recognition is not supported in this browser. Please use Chrome or Edge.');
      stopSession();
      return;
    }

    const rec = new Rec();
    rec.continuous = true;
    rec.interimResults = false;
    rec.lang = voiceLangRef.current;
    speechRecRef.current = rec;
    isLiveRef.current = true;
    offlineVoiceActiveRef.current = true;
    setStatus('live');
    setAudioLevel(0.32);

    let lastTranscript = '';
    let lastTranscriptAt = 0;

    rec.onresult = (ev) => {
      // Ignore microphone pickup while Jarvis is speaking via TTS audio or Web Speech
      if (isTtsAudioPlaying()) {
        return;
      }
      const idx = ev.results.length - 1;
      const resultItem = ev.results[idx];
      if (resultItem && resultItem.isFinal === false) return;
      const transcript = resultItem?.[0]?.transcript?.trim();
      if (!transcript) return;
      const now = Date.now();
      if (transcript.toLowerCase() === lastTranscript && now - lastTranscriptAt < 1800) {
        return;
      }
      lastTranscript = transcript.toLowerCase();
      lastTranscriptAt = now;
      setAudioLevel(0.85);
      setTimeout(() => {
        if (isLiveRef.current) setAudioLevel(0.3);
      }, 450);
      void dispatchSpokenTranscript(transcript);
    };

    rec.onerror = (ev) => {
      const code = ev?.error || '';
      if (code === 'no-speech' || code === 'aborted') {
        return;
      }
      if (code === 'not-allowed' || code === 'service-not-allowed') {
        onNotify('Microphone permission denied. Please allow microphone access in your browser.');
        stopSession();
        return;
      }
      if (code === 'audio-capture') {
        onNotify('No microphone detected. Check your microphone input device.');
        stopSession();
      }
    };

    rec.onend = () => {
      if (isLiveRef.current && offlineVoiceActiveRef.current && speechRecRef.current === rec) {
        setTimeout(() => {
          if (isLiveRef.current && offlineVoiceActiveRef.current && speechRecRef.current === rec) {
            try {
              rec.lang = voiceLangRef.current;
              rec.start();
            } catch {
              // ignore restart race
            }
          }
        }, 250);
      }
    };

    try {
      rec.start();
    } catch {
      onNotify('Unable to start browser voice recognition. Please allow microphone access.');
      stopSession();
    }
  }, [dispatchSpokenTranscript, onNotify, releaseMediaAndSocket, stopSession]);

  const startSession = async () => {
    // Synchronously unlock Web AudioContext inside user gesture so async Tamil TTS never gets blocked by browser autoplay policy
    unlockVoiceAudioContext();

    if (status !== 'idle') {
      stopSession();
      return;
    }

    setStatus('connecting');

    const isVercelHost =
      typeof window !== 'undefined' && /\.vercel\.app$/i.test(window.location.hostname);
    if ((typeof navigator !== 'undefined' && !navigator.onLine) || isVercelHost || wsUnavailableRef.current) {
      startSmartSpeechSession();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
        },
      });
      streamRef.current = stream;

      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/ws/live`);
      wsRef.current = ws;

      let connectedReady = false;
      let switchedToFallback = false;

      const triggerFallback = () => {
        if (switchedToFallback || connectedReady) return;
        switchedToFallback = true;
        wsUnavailableRef.current = true;
        clearTimeout(fallbackTimer);
        startSmartSpeechSession();
      };

      const fallbackTimer = setTimeout(() => {
        if (!connectedReady && wsRef.current === ws) {
          triggerFallback();
        }
      }, 2400);

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === 'ready') {
            connectedReady = true;
            clearTimeout(fallbackTimer);
            isLiveRef.current = true;
            offlineVoiceActiveRef.current = false;
            setStatus('live');

            if (wsRef.current?.readyState === WebSocket.OPEN) {
              if (studioContextRef.current) {
                wsRef.current.send(
                  JSON.stringify({
                    type: 'context',
                    lang: voiceLangRef.current,
                    ...studioContextRef.current,
                  })
                );
              } else {
                wsRef.current.send(
                  JSON.stringify({ type: 'lang', lang: voiceLangRef.current })
                );
              }
            }

            const AudioCtx =
              window.AudioContext ||
              (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
            const inputCtx = new AudioCtx();
            inputCtxRef.current = inputCtx;
            const source = inputCtx.createMediaStreamSource(stream);
            const processor = inputCtx.createScriptProcessor(4096, 1, 1);
            processorRef.current = processor;

            processor.onaudioprocess = (e) => {
              if (!isLiveRef.current || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
                return;
              }
              const inputData = e.inputBuffer.getChannelData(0);
              let sum = 0;
              for (let i = 0; i < inputData.length; i += 4) {
                sum += inputData[i] * inputData[i];
              }
              const rms = Math.sqrt(sum / (inputData.length / 4));
              setAudioLevel(Math.min(1, rms * 8));

              const pcm16 = downsampleBuffer(inputData, inputCtx.sampleRate, 16000);
              const b64 = int16ToBase64(pcm16);
              wsRef.current.send(JSON.stringify({ type: 'audio', data: b64 }));
            };

            source.connect(processor);
            processor.connect(inputCtx.destination);
          } else if (msg.type === 'audio' && msg.data) {
            schedulePcmPlayback(msg.data);
          } else if (msg.type === 'interrupted') {
            stopPlaybackQueue();
          } else if (msg.type === 'tool_calls' && Array.isArray(msg.calls)) {
            for (const call of msg.calls as LiveToolCall[]) {
              onToolCallRef.current(call);
            }
          } else if (msg.type === 'error') {
            clearTimeout(fallbackTimer);
            if (!connectedReady) {
              triggerFallback();
            } else {
              onNotify(msg.message || 'Jarvis Live voice error');
              stopSession();
            }
          } else if (msg.type === 'closed') {
            clearTimeout(fallbackTimer);
            if (!offlineVoiceActiveRef.current) {
              stopSession();
            }
          }
        } catch {
          // ignore
        }
      };

      ws.onerror = () => {
        clearTimeout(fallbackTimer);
        if (!connectedReady) {
          triggerFallback();
        } else {
          onNotify('Could not connect to Jarvis Live Voice');
          stopSession();
        }
      };

      ws.onclose = () => {
        clearTimeout(fallbackTimer);
        if (!connectedReady && !switchedToFallback) {
          triggerFallback();
          return;
        }
        if (isLiveRef.current && !offlineVoiceActiveRef.current) {
          stopSession();
        }
      };
    } catch (err) {
      onNotify(
        err instanceof Error
          ? err.message
          : 'Microphone access denied. Please allow microphone permission.'
      );
      stopSession();
    }
  };

  const toggleLanguage = (nextLang?: 'en-US' | 'ta-IN') => {
    setVoiceLang((prev) => nextLang ?? (prev === 'en-US' ? 'ta-IN' : 'en-US'));
  };

  const toggleIconPref = (key: OrbitalIconKey) => {
    setMicPrefs((prev) => ({
      ...prev,
      enabledIcons: {
        ...prev.enabledIcons,
        [key]: !prev.enabledIcons[key],
      },
    }));
  };

  const setAllIcons = (enabled: boolean) => {
    setMicPrefs((prev) => ({
      ...prev,
      showLoadingRing: enabled,
      enabledIcons: {
        research: enabled,
        design: enabled,
        code: enabled,
        bugfix: enabled,
        test: enabled,
      },
    }));
  };

  const energy = Math.max(audioLevel, aiSpeaking ? 0.55 : 0);
  const showOrbitalPipeline = isProcessing || aiStage !== 'idle';
  const showOrbitalIcons = showOrbitalPipeline || settingsOpen;
  const visibleOrbitalStages = ORBITAL_STAGES.filter((s) => micPrefs.enabledIcons[s.id]);
  const orbGradient = `linear-gradient(135deg, ${micPrefs.micColor}, ${micPrefs.micAccent})`;

  return (
    <>
      <div
        style={{ left: orbPos.x, top: orbPos.y }}
        className="fixed z-50 flex items-center gap-1.5 pointer-events-none select-none touch-none"
      >
        {/* Live Language Switch (EN / தமிழ்) directly beside the mic anytime when Live */}
        {status === 'live' && (
          <button
            type="button"
            onClick={() => toggleLanguage()}
            title={
              voiceLang === 'ta-IN'
                ? 'Speaking Tamil (ta-IN) — click to switch to English mid-call'
                : 'Speaking English (en-US) — click to switch to Tamil mid-call'
            }
            style={{ borderColor: `${micPrefs.micAccent}66` }}
            className="pointer-events-auto h-6 px-2 rounded-full bg-[#0C1226]/92 border text-[10px] font-bold text-white flex items-center gap-1 shadow-lg backdrop-blur-md transition-transform hover:scale-105 cursor-pointer"
          >
            <span className={voiceLang === 'en-US' ? 'text-cyan-300' : 'text-slate-400'}>EN</span>
            <span className="text-slate-600">/</span>
            <span className={voiceLang === 'ta-IN' ? 'text-cyan-300' : 'text-slate-400'}>த</span>
          </button>
        )}

        {/* Voice output Mute / Unmute toggle when Live */}
        {status === 'live' && (
          <button
            type="button"
            onClick={() => setMutedOutput((v) => !v)}
            title={mutedOutput ? 'Unmute voice replies' : 'Mute voice replies'}
            className="pointer-events-auto w-6 h-6 rounded-full bg-[#0C1226]/92 border border-white/15 text-slate-300 hover:text-white flex items-center justify-center shadow-lg backdrop-blur-md transition-transform hover:scale-110 cursor-pointer"
          >
            {mutedOutput ? (
              <VolumeX className="w-3 h-3 text-rose-400" />
            ) : (
              <Volume2 className="w-3 h-3 text-cyan-300" />
            )}
          </button>
        )}

        {/* Compact Voice Orb (36px) with User-Filtered Orbital Icons & Ring */}
        <div className="relative pointer-events-auto flex items-center justify-center">
          {showOrbitalIcons && visibleOrbitalStages.length > 0 && (
            <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
              {visibleOrbitalStages.map((stage) => {
                const rad = (stage.angleDeg * Math.PI) / 180;
                const radius = 30;
                const dx = Math.round(Math.cos(rad) * radius);
                const dy = Math.round(Math.sin(rad) * radius);
                const nodeStatus = getStageStatus(stage.id, aiStage, isProcessing);
                const isActive = nodeStatus === 'active';
                const isDone = nodeStatus === 'done';
                const StageIcon = stage.Icon;

                return (
                  <div
                    key={stage.id}
                    style={{
                      transform: `translate(${dx}px, ${dy}px)`,
                    }}
                    title={stage.label}
                    aria-label={stage.label}
                    className="absolute flex items-center justify-center transition-all duration-300"
                  >
                    <div className="relative flex items-center justify-center">
                      {isActive && (
                        <span
                          style={{ borderColor: micPrefs.micAccent }}
                          className="absolute -inset-1 rounded-full border opacity-80 animate-ping"
                        />
                      )}
                      <div
                        className={`w-5 h-5 rounded-full border flex items-center justify-center shadow-md transition-all ${
                          isDone
                            ? 'bg-emerald-500 border-emerald-200 text-white shadow-[0_0_12px_rgba(16,185,129,0.8)]'
                            : isActive
                              ? 'bg-cyan-400 border-white text-slate-950 animate-pulse shadow-[0_0_14px_rgba(34,211,238,0.95)] scale-110'
                              : 'bg-[#0B1226]/95 border-slate-500/55 text-slate-400'
                        }`}
                      >
                        <StageIcon className="w-2.5 h-2.5" />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {showOrbitalPipeline && micPrefs.showLoadingRing && (
            <>
              <div
                style={{
                  borderTopColor: micPrefs.micAccent,
                  borderRightColor: micPrefs.micColor,
                }}
                className="absolute -inset-2 rounded-full border-[2px] border-white/10 animate-spin pointer-events-none"
              />
              <div
                style={{
                  borderBottomColor: micPrefs.micColor,
                  borderLeftColor: micPrefs.micAccent,
                }}
                className="absolute -inset-1 rounded-full border border-white/10 animate-spin pointer-events-none"
              />
              <div
                style={{ backgroundColor: micPrefs.micAccent }}
                className="absolute inset-0 rounded-full opacity-30 blur-md animate-pulse pointer-events-none"
              />
            </>
          )}

          {!showOrbitalPipeline && status === 'live' && micPrefs.showLoadingRing && (
            <>
              <div
                style={{
                  transform: `scale(${1.24 + energy * 0.75})`,
                  opacity: 0.35 + energy * 0.45,
                  background: orbGradient,
                }}
                className="absolute inset-0 rounded-full blur-lg transition-transform duration-100 pointer-events-none"
              />
              <div
                style={{
                  transform: `scale(${1.1 + energy * 0.4})`,
                  background: `conic-gradient(${micPrefs.micAccent}, ${micPrefs.micColor}, ${micPrefs.micAccent})`,
                }}
                className="absolute -inset-1 rounded-full opacity-85 blur-[2px] animate-spin pointer-events-none"
              />
              <div
                style={{
                  transform: `scale(${1.04 + energy * 0.5})`,
                  borderColor: micPrefs.micAccent,
                }}
                className="absolute -inset-0.5 rounded-full border opacity-60 animate-ping pointer-events-none"
              />
            </>
          )}

          <button
            type="button"
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              dragRef.current = {
                active: true,
                moved: false,
                startX: e.clientX,
                startY: e.clientY,
                origX: orbPos.x,
                origY: orbPos.y,
              };
            }}
            onClick={() => {
              if (suppressNextClickRef.current) {
                suppressNextClickRef.current = false;
                return;
              }
              startSession();
            }}
            onContextMenu={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setSettingsPos({
                x: Math.max(12, orbPos.x - 270),
                y: Math.min(window.innerHeight - 360, orbPos.y + 44),
              });
              setSettingsOpen((prev) => !prev);
            }}
            style={
              showOrbitalPipeline
                ? {
                    backgroundColor: '#0B1228',
                    borderColor: micPrefs.micAccent,
                    boxShadow: `0 0 22px ${micPrefs.micAccent}AA`,
                  }
                : status === 'live'
                  ? {
                      background: orbGradient,
                      borderColor: 'rgba(255,255,255,0.65)',
                      boxShadow: `0 0 24px ${micPrefs.micAccent}CC`,
                    }
                  : status === 'connecting'
                    ? {
                        backgroundColor: '#141B36',
                        borderColor: micPrefs.micAccent,
                        boxShadow: `0 0 16px ${micPrefs.micAccent}66`,
                      }
                    : {
                        background: orbGradient,
                        borderColor: 'rgba(255,255,255,0.28)',
                        boxShadow: `0 6px 22px ${micPrefs.micColor}88`,
                      }
            }
            title="Left-click: Talk · Right-click: Mic Settings · Drag to Move"
            className={`relative w-9 h-9 rounded-full flex items-center justify-center text-white border transition-transform duration-200 ${
              isDraggingOrb ? 'cursor-grabbing scale-110 ring-2 ring-cyan-300/80' : 'cursor-grab'
            } ${status === 'idle' && !showOrbitalPipeline ? 'hover:scale-110 active:scale-95' : 'scale-105'}`}
          >
            {showOrbitalPipeline && micPrefs.showLoadingRing ? (
              <Loader2 className="w-4 h-4 animate-spin text-white" />
            ) : status === 'connecting' ? (
              <Loader2 className="w-4 h-4 animate-spin text-white" />
            ) : status === 'live' ? (
              <MicOff className="w-4 h-4 drop-shadow" />
            ) : (
              <Mic className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {/* Right-Click Movable Mic Settings Popup */}
      {settingsOpen && (
        <MovableContextPopup
          initialX={settingsPos.x}
          initialY={settingsPos.y}
          storageKey="designx_mic_settings_popup_v1"
          headerIcon={<Settings2 className="w-3.5 h-3.5 text-cyan-300 shrink-0" />}
          headerTitle="Voice & Mic Settings"
          onClose={() => setSettingsOpen(false)}
          className="w-[300px] rounded-2xl bg-[#0D1326]/95 border border-white/15 shadow-[0_24px_70px_rgba(0,0,0,0.65)] backdrop-blur-xl overflow-hidden text-xs text-slate-200"
        >
          <div className="p-3.5 space-y-3.5">
            {/* 0. Quick Keyboard / AI Chat Assistant Button */}
            {onOpenQuickChat && (
              <button
                type="button"
                onClick={() => {
                  onOpenQuickChat({ x: Math.max(12, orbPos.x - 360), y: Math.max(58, orbPos.y + 42) });
                  setSettingsOpen(false);
                }}
                className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-violet-600/90 to-cyan-500/90 hover:brightness-110 border border-white/25 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer"
              >
                <Keyboard className="w-4 h-4" />
                Keyboard / AI Chat Assistant
              </button>
            )}

            {/* 1. Language Switcher */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-semibold text-slate-300">
                <span className="flex items-center gap-1.5">
                  <Languages className="w-3.5 h-3.5 text-cyan-300" />
                  Voice Language
                </span>
                <span className="text-[10px] text-cyan-300/90">
                  {status === 'live' ? 'Live switchable' : 'Ready'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 bg-[#080C18] p-1 rounded-xl border border-white/10">
                <button
                  type="button"
                  onClick={() => toggleLanguage('en-US')}
                  className={`py-1.5 px-2.5 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                    voiceLang === 'en-US'
                      ? 'bg-gradient-to-r from-violet-600 to-cyan-500 text-white shadow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  English (US)
                </button>
                <button
                  type="button"
                  onClick={() => toggleLanguage('ta-IN')}
                  className={`py-1.5 px-2.5 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                    voiceLang === 'ta-IN'
                      ? 'bg-gradient-to-r from-violet-600 to-cyan-500 text-white shadow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  தமிழ் (Tamil)
                </button>
              </div>
            </div>

            {/* 2. Voice Audio Output Toggle */}
            <div className="flex items-center justify-between px-2.5 py-2 rounded-xl bg-white/5 border border-white/10">
              <div className="flex items-center gap-2">
                {mutedOutput ? (
                  <VolumeX className="w-3.5 h-3.5 text-rose-400" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5 text-cyan-300" />
                )}
                <span className="text-[11px] font-medium text-slate-200">Spoken Voice Reply</span>
              </div>
              <button
                type="button"
                onClick={() => setMutedOutput((v) => !v)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-colors cursor-pointer ${
                  !mutedOutput
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/35'
                    : 'bg-rose-500/20 text-rose-300 border border-rose-400/35'
                }`}
              >
                {mutedOutput ? 'Muted' : 'On'}
              </button>
            </div>

            {/* 3. Mic Color Customizer */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] font-semibold text-slate-300">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-violet-300" />
                  Mic Orb Color
                </span>
                <label className="flex items-center gap-1.5 cursor-pointer text-[10px] text-slate-400 hover:text-white">
                  <span>Custom</span>
                  <input
                    type="color"
                    value={micPrefs.micColor}
                    onChange={(e) => {
                      const val = e.target.value;
                      setMicPrefs((prev) => ({
                        ...prev,
                        micColor: val,
                        micAccent: val,
                      }));
                    }}
                    className="w-5 h-5 rounded cursor-pointer bg-transparent border-0 p-0"
                  />
                </label>
              </div>
              <div className="grid grid-cols-6 gap-1.5">
                {MIC_COLOR_PRESETS.map((preset) => {
                  const selected =
                    micPrefs.micColor.toLowerCase() === preset.color.toLowerCase() &&
                    micPrefs.micAccent.toLowerCase() === preset.accent.toLowerCase();
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      title={preset.label}
                      onClick={() =>
                        setMicPrefs((prev) => ({
                          ...prev,
                          micColor: preset.color,
                          micAccent: preset.accent,
                        }))
                      }
                      style={{
                        background: `linear-gradient(135deg, ${preset.color}, ${preset.accent})`,
                      }}
                      className={`h-7 rounded-lg border flex items-center justify-center transition-transform hover:scale-105 cursor-pointer ${
                        selected ? 'border-white ring-2 ring-cyan-300/70' : 'border-white/20'
                      }`}
                    >
                      {selected && <Check className="w-3 h-3 text-white drop-shadow" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4. Surrounding Icons & Loading Ring Visibility */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-slate-300">
                  Surrounding Icons
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setAllIcons(true)}
                    className="px-1.5 py-0.5 rounded bg-white/10 hover:bg-white/15 text-[10px] text-slate-200 cursor-pointer"
                  >
                    All
                  </button>
                  <button
                    type="button"
                    onClick={() => setAllIcons(false)}
                    className="px-1.5 py-0.5 rounded bg-white/5 hover:bg-white/15 text-[10px] text-slate-400 hover:text-white cursor-pointer"
                  >
                    None
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                {/* Loading Ring Switch */}
                <button
                  type="button"
                  onClick={() =>
                    setMicPrefs((prev) => ({ ...prev, showLoadingRing: !prev.showLoadingRing }))
                  }
                  className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2 text-[11px] text-slate-200">
                    <RefreshCw className="w-3.5 h-3.5 text-cyan-300" />
                    Loading / Glow Ring
                  </span>
                  <span
                    className={`w-7 h-4 rounded-full p-0.5 transition-colors flex items-center ${
                      micPrefs.showLoadingRing ? 'bg-cyan-500 justify-end' : 'bg-slate-700 justify-start'
                    }`}
                  >
                    <span className="w-3 h-3 rounded-full bg-white shadow" />
                  </span>
                </button>

                {/* Individual Stage Icons */}
                {ORBITAL_STAGES.map((stage) => {
                  const Icon = stage.Icon;
                  const on = micPrefs.enabledIcons[stage.id];
                  return (
                    <button
                      key={stage.id}
                      type="button"
                      onClick={() => toggleIconPref(stage.id)}
                      className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      <span className="flex items-center gap-2 text-[11px] text-slate-200">
                        <Icon className="w-3.5 h-3.5 text-slate-300" />
                        {stage.label}
                      </span>
                      <span
                        className={`w-7 h-4 rounded-full p-0.5 transition-colors flex items-center ${
                          on ? 'bg-cyan-500 justify-end' : 'bg-slate-700 justify-start'
                        }`}
                      >
                        <span className="w-3 h-3 rounded-full bg-white shadow" />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </MovableContextPopup>
      )}
    </>
  );
};
