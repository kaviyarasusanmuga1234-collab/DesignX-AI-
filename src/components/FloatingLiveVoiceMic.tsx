import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bug,
  Code2,
  FlaskConical,
  Loader2,
  Mic,
  MicOff,
  Palette,
  Search,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { speakWithVibeVoice } from '../utils/offlineAiEngine';
import { detectBackgroundSkill } from '../utils/backgroundAiOrchestrator';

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
}

interface OrbitalStageDef {
  id: 'research' | 'design' | 'code' | 'bugfix' | 'test';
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

function getStageStatus(
  nodeId: OrbitalStageDef['id'],
  currentStage: AIBuildStage,
  isProcessing: boolean
): 'done' | 'active' | 'pending' {
  const effective: AIBuildStage =
    currentStage !== 'idle' ? currentStage : isProcessing ? 'design' : 'idle';
  const order: Record<OrbitalStageDef['id'], number> = {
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
}) => {
  const [status, setStatus] = useState<'idle' | 'connecting' | 'live'>('idle');
  const [offlineVoiceActive, setOfflineVoiceActive] = useState(false);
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
  const onToolCallRef = useRef(onLiveToolCall);
  const studioContextRef = useRef<StudioVoiceContext | undefined>(studioContext);

  useEffect(() => {
    onToolCallRef.current = onLiveToolCall;
  }, [onLiveToolCall]);

  useEffect(() => {
    mutedOutputRef.current = mutedOutput;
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
  }, [voiceLang]);

  useEffect(() => {
    studioContextRef.current = studioContext;
    if (status === 'live' && studioContext && wsRef.current?.readyState === WebSocket.OPEN) {
      try {
        wsRef.current.send(JSON.stringify({ type: 'context', ...studioContext }));
      } catch {
        // ignore
      }
    }
  }, [status, studioContext]);

  const stopPlaybackQueue = useCallback(() => {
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
    setStatus('idle');
    setOfflineVoiceActive(false);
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
   * Local + HTTPS Gemini Voice Command Dispatcher (works 100% on Vercel & offline)
   */
  const dispatchSpokenTranscript = useCallback(
    async (transcript: string) => {
      const clean = transcript.trim();
      if (!clean) return;
      onNotify(`Voice: "${clean}"`);

      // 1. Try HTTPS Serverless Gemini Voice Router (/api/voice-command — works natively on Vercel!)
      if (typeof navigator === 'undefined' || navigator.onLine) {
        try {
          const resp = await fetch('/api/voice-command', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              transcript: clean,
              lang: voiceLangRef.current,
              studioContext: studioContextRef.current,
            }),
          });
          if (resp.ok) {
            const data = (await resp.json()) as {
              spokenReply?: string;
              toolCalls?: LiveToolCall[];
            };
            if (Array.isArray(data.toolCalls) && data.toolCalls.length > 0) {
              const verifiedMessages: string[] = [];
              let anyUnverified = false;
              for (const tc of data.toolCalls) {
                const execRes = await onToolCallRef.current(tc);
                if (execRes && execRes.verified === false) {
                  anyUnverified = true;
                  if (execRes.message) verifiedMessages.push(execRes.message);
                } else if (execRes?.message) {
                  verifiedMessages.push(execRes.message);
                }
              }
              const spoken =
                verifiedMessages.length > 0
                  ? verifiedMessages[verifiedMessages.length - 1]
                  : anyUnverified
                    ? 'No visual changes were applied to the canvas.'
                    : data.spokenReply;
              if (spoken && !mutedOutputRef.current) {
                speakWithVibeVoice(spoken);
              }
              return;
            }
          }
        } catch {
          // Fall through seamlessly to instant local intent router
        }
      }

      // 2. Instant local multilingual intent router (English + Tamil + Tanglish)
      const lower = clean.toLowerCase();
      const matchedBgSkill = detectBackgroundSkill(clean);

      if (matchedBgSkill) {
        onToolCallRef.current({
          name: 'run_background_ai_skill',
          args: {
            skill: matchedBgSkill,
            prompt: clean,
            speakReply: !mutedOutputRef.current,
          },
        });
      } else if (/(?:change|convert|turn|make).*\b(?:into|to|as)\s+button\b|பட்டனாக\s*மாத்து/i.test(clean)) {
        onToolCallRef.current({
          name: 'convert_to_button',
          args: { elementNameMatch: studioContextRef.current?.selectedElementName || '' },
        });
        if (!mutedOutputRef.current) {
          speakWithVibeVoice('Converted the selected component into an interactive button.');
        }
      } else if (/(?:write|add|set)\s*(?:js|javascript|script|code)/i.test(clean) && /[:=]/.test(clean)) {
        const scriptBody = clean.slice(clean.search(/[:=]/) + 1).trim();
        onToolCallRef.current({
          name: 'set_element_script',
          args: {
            elementNameMatch: studioContextRef.current?.selectedElementName || '',
            script: scriptBody,
          },
        });
        if (!mutedOutputRef.current) {
          speakWithVibeVoice('Attached custom JavaScript to your component.');
        }
      } else if (/(?:only\s+numbers|numbers\s+only|letters\s+only|text\s+only|require\s+@|must\s+include\s+@)/i.test(clean)) {
        const mode = /numbers/i.test(clean)
          ? 'numbers'
          : /letters|text/i.test(clean)
            ? 'text'
            : 'email-at';
        onToolCallRef.current({
          name: 'set_input_validation',
          args: { elementNameMatch: studioContextRef.current?.selectedElementName || '', mode },
        });
        if (!mutedOutputRef.current) {
          speakWithVibeVoice(`Applied ${mode} input rule.`);
        }
      } else if (/(theme|தீம்|spiderman|iron\s*man|tree\s*theme|forest\s*theme|glassmorphism)/i.test(lower) && !/(create|build)\s+(website|app|login)/i.test(lower)) {
        onToolCallRef.current({
          name: 'apply_design_theme',
          args: { theme: clean, prompt: clean },
        });
        if (!mutedOutputRef.current) {
          speakWithVibeVoice('Applied your requested theme across the design.');
        }
      } else if (/(fix error|clear error|bug|எரர்|கிளியர்)/i.test(clean)) {
        onToolCallRef.current({
          name: 'run_project_in_studio',
          args: { action: 'fix_errors' },
        });
        if (!mutedOutputRef.current) {
          speakWithVibeVoice('Scanning and fixing project errors in terminal.');
        }
      } else if (/(terminal|powershell|டெர்மினல்)/i.test(clean)) {
        onToolCallRef.current({
          name: 'run_project_in_studio',
          args: { action: 'open_terminal' },
        });
        if (!mutedOutputRef.current) {
          speakWithVibeVoice('Opening PowerShell terminal.');
        }
      } else if (/(preview|பிரிவியூ|run project|run my project|ப்ராஜெக்ட்.*ரன்|ரன் பண்ணு)/i.test(clean)) {
        onToolCallRef.current({
          name: 'run_project_in_studio',
          args: { action: /preview|பிரிவியூ/i.test(clean) ? 'live_preview' : 'run_project' },
        });
        if (!mutedOutputRef.current) {
          speakWithVibeVoice('Opening live React project preview.');
        }
      } else if (/(readme|index\.html)/i.test(lower)) {
        const fileMatch = clean.match(/([\w./-]+\.(?:md|html?|tsx|jsx|css|json))/i);
        onToolCallRef.current({
          name: 'run_project_in_studio',
          args: { action: 'view_file', filePath: fileMatch?.[1] || 'README.md' },
        });
        if (!mutedOutputRef.current) {
          speakWithVibeVoice('Opening the requested file on the editing page.');
        }
      } else if (/(mobile|phone|desktop|laptop|tablet|டெஸ்க்டாப்|மொபைல்)/i.test(clean) && /(convert|switch|reflow|adapt|change|மாத்து)/i.test(clean)) {
        const device = /mobile|phone|மொபைல்/i.test(clean)
          ? 'mobile'
          : /tablet/i.test(clean)
            ? 'tablet'
            : /laptop/i.test(clean)
              ? 'laptop'
              : 'desktop';
        onToolCallRef.current({
          name: 'reflow_design_to_device',
          args: { device, scope: 'project' },
        });
        if (!mutedOutputRef.current) {
          speakWithVibeVoice(`Converted layout to ${device} viewport.`);
        }
      } else if (/(create|build|design|make|generate|உருவாக்கு|டிசைன்)/i.test(clean)) {
        onToolCallRef.current({
          name: 'generate_custom_design',
          args: { prompt: clean, device: studioContextRef.current?.activeDevice || 'desktop' },
        });
        if (!mutedOutputRef.current) {
          speakWithVibeVoice('Planning and building your requested design.');
        }
      } else {
        const execRes = await onToolCallRef.current({
          name: 'update_selected_component_ai',
          args: { instruction: clean },
        });
        if (!mutedOutputRef.current) {
          speakWithVibeVoice(
            execRes?.message || 'Checked your voice request on the active element.'
          );
        }
      }
    },
    [onNotify]
  );

  /**
   * Smart Web Speech + HTTPS Gemini Voice Mode
   * Works reliably on Vercel (no WebSocket server required), Chrome, Edge, Safari, and offline.
   */
  const startSmartSpeechSession = useCallback(() => {
    // Release any raw getUserMedia stream & failed WS first so the mic hardware is free for SpeechRecognition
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
    setOfflineVoiceActive(true);
    setStatus('live');
    setAudioLevel(0.32);
    onNotify(
      `DesignX Voice Listening (${voiceLangRef.current === 'ta-IN' ? 'Tamil' : 'English'})`
    );

    let lastTranscript = '';
    let lastTranscriptAt = 0;

    rec.onresult = (ev) => {
      if (typeof window !== 'undefined' && window.speechSynthesis?.speaking) {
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
      // Ignore normal silence/pause events — onend will seamlessly keep listening alive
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
        return;
      }
      if (isLiveRef.current) {
        onNotify(`Voice listener paused (${code || 'network'}) — retrying...`);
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
    if (status !== 'idle') {
      stopSession();
      return;
    }

    setStatus('connecting');

    // Immediately use Smart Speech + HTTPS AI mode when offline, on Vercel static hosting, or if WS already proved unavailable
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

            if (studioContextRef.current && wsRef.current?.readyState === WebSocket.OPEN) {
              wsRef.current.send(
                JSON.stringify({ type: 'context', ...studioContextRef.current })
              );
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

  const energy = Math.max(audioLevel, aiSpeaking ? 0.55 : 0);
  const showOrbitalPipeline = isProcessing || aiStage !== 'idle';

  return (
    <div
      style={{ left: orbPos.x, top: orbPos.y }}
      className="fixed z-50 flex items-center gap-1.5 pointer-events-none select-none touch-none"
    >
      {/* Language Switch (EN / Tamil) when Smart Speech mode is active (e.g. Vercel) */}
      {status === 'live' && offlineVoiceActive && (
        <button
          type="button"
          onClick={() => setVoiceLang((prev) => (prev === 'en-US' ? 'ta-IN' : 'en-US'))}
          title={
            voiceLang === 'ta-IN'
              ? 'Speaking in Tamil (ta-IN) — click to switch to English'
              : 'Speaking in English (en-US) — click to switch to Tamil'
          }
          className="pointer-events-auto h-6 px-1.5 rounded-full bg-[#0C1226]/90 border border-cyan-400/35 text-[10px] font-bold text-cyan-200 hover:text-white flex items-center justify-center shadow-lg backdrop-blur-md transition-transform hover:scale-105 cursor-pointer"
        >
          {voiceLang === 'ta-IN' ? 'த' : 'EN'}
        </button>
      )}

      {/* Optional silent mute toggle only while live */}
      {status === 'live' && (
        <button
          type="button"
          onClick={() => setMutedOutput((v) => !v)}
          title={mutedOutput ? 'Unmute Jarvis voice' : 'Mute Jarvis voice'}
          className="pointer-events-auto w-6 h-6 rounded-full bg-[#0C1226]/90 border border-white/15 text-slate-300 hover:text-white flex items-center justify-center shadow-lg backdrop-blur-md transition-transform hover:scale-110"
        >
          {mutedOutput ? (
            <VolumeX className="w-3 h-3 text-rose-400" />
          ) : (
            <Volume2 className="w-3 h-3 text-cyan-300" />
          )}
        </button>
      )}

      {/* Compact Voice Orb (36px) with Icon-Only Orbital Checkpoints during AI build */}
      <div className="relative pointer-events-auto flex items-center justify-center">
        {showOrbitalPipeline && (
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            {ORBITAL_STAGES.map((stage) => {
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
                      <span className="absolute -inset-1 rounded-full border border-cyan-300/80 animate-ping" />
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

        {showOrbitalPipeline && (
          <>
            <div className="absolute -inset-2 rounded-full border-[2px] border-cyan-400/20 border-t-cyan-300 border-r-violet-400 animate-spin pointer-events-none" />
            <div className="absolute -inset-1 rounded-full border border-fuchsia-400/20 border-b-fuchsia-400 border-l-cyan-300 animate-spin pointer-events-none" />
            <div className="absolute inset-0 rounded-full bg-cyan-400/30 blur-md animate-pulse pointer-events-none" />
          </>
        )}

        {!showOrbitalPipeline && status === 'live' && (
          <>
            <div
              style={{
                transform: `scale(${1.24 + energy * 0.75})`,
                opacity: 0.35 + energy * 0.45,
              }}
              className="absolute inset-0 rounded-full bg-gradient-to-tr from-cyan-400 via-violet-500 to-fuchsia-500 blur-lg transition-transform duration-100 pointer-events-none"
            />
            <div
              style={{
                transform: `scale(${1.1 + energy * 0.4})`,
              }}
              className="absolute -inset-1 rounded-full bg-conic from-cyan-400 via-fuchsia-500 via-violet-500 to-cyan-400 opacity-85 blur-[2px] animate-spin pointer-events-none"
            />
            <div
              style={{
                transform: `scale(${1.04 + energy * 0.5})`,
              }}
              className="absolute -inset-0.5 rounded-full border border-cyan-300/60 animate-ping pointer-events-none"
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
          title={
            showOrbitalPipeline
              ? `Jarvis Stage: ${aiStage === 'idle' ? 'Building' : aiStage.toUpperCase()}... (Drag orb anywhere)`
              : status === 'live'
                ? offlineVoiceActive
                  ? 'VibeVoice Offline Listening Active — Tap to Stop'
                  : 'Jarvis Live Voice Active — Tap to Stop · Drag to Move'
                : 'Tap to Talk Live with Jarvis · Drag Anywhere to Reposition'
          }
          className={`relative w-9 h-9 rounded-full flex items-center justify-center text-white border transition-shadow duration-200 ${
            isDraggingOrb ? 'cursor-grabbing scale-110 ring-2 ring-cyan-300/80' : 'cursor-grab'
          } ${
            showOrbitalPipeline
              ? 'bg-[#0B1228] border-cyan-300 shadow-[0_0_24px_rgba(34,211,238,0.8)] scale-105'
              : status === 'live'
                ? 'bg-gradient-to-tr from-[#06B6D4] via-[#7C3AED] to-[#EC4899] border-white/60 shadow-[0_0_24px_rgba(34,211,238,0.85)] scale-105'
                : status === 'connecting'
                  ? 'bg-[#141B36] border-cyan-400/60 shadow-[0_0_16px_rgba(34,211,238,0.35)]'
                  : 'bg-gradient-to-tr from-[#6D4AFF] via-[#7C3AED] to-[#22D3EE] border-white/25 shadow-[0_6px_22px_rgba(109,74,255,0.55)] hover:scale-110 active:scale-95'
          }`}
        >
          {showOrbitalPipeline ? (
            <Loader2 className="w-4 h-4 animate-spin text-cyan-300" />
          ) : status === 'connecting' ? (
            <Loader2 className="w-4 h-4 animate-spin text-cyan-300" />
          ) : status === 'live' ? (
            <MicOff className="w-4 h-4 drop-shadow" />
          ) : (
            <Mic className="w-4 h-4" />
          )}
        </button>
      </div>
    </div>
  );
};

