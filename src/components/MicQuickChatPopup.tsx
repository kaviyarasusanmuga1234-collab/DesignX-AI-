import React, { useRef, useState } from 'react';
import {
  FileCode2,
  FileText,
  Image as ImageIcon,
  Keyboard,
  Loader2,
  Music,
  Plus,
  Send,
  Sparkles,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { MovableContextPopup } from './MovableContextPopup';

export interface QuickChatAttachment {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  kind: 'image' | 'video' | 'audio' | 'svg' | 'code' | 'document';
  dataUrl?: string;
  textContent?: string;
}

export interface QuickChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  attachments?: QuickChatAttachment[];
  createdAt: string;
}

interface MicQuickChatPopupProps {
  open: boolean;
  onClose: () => void;
  initialX?: number;
  initialY?: number;
  isProcessing?: boolean;
  messages: QuickChatMessage[];
  onSend: (prompt: string, attachments: QuickChatAttachment[]) => Promise<void> | void;
  onClearHistory: () => void;
}

const QUICK_CHIPS = [
  'Create a Spider-Man theme e-commerce website',
  'Create an Iron Man theme e-commerce website',
  'Create a Natural theme e-commerce website',
  'Create a Cyberpunk neon store website',
  'Add background glow cyan',
  'Change button color to emerald',
];

function classifyAttachment(file: File): QuickChatAttachment['kind'] {
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.svg') || file.type === 'image/svg+xml') return 'svg';
  if (file.type.startsWith('image/')) return 'image';
  if (file.type.startsWith('video/')) return 'video';
  if (file.type.startsWith('audio/')) return 'audio';
  if (/\.(html?|css|js|jsx|ts|tsx|json)$/i.test(lower)) return 'code';
  return 'document';
}

export const MicQuickChatPopup: React.FC<MicQuickChatPopupProps> = ({
  open,
  onClose,
  initialX = 760,
  initialY = 96,
  isProcessing = false,
  messages,
  onSend,
  onClearHistory,
}) => {
  const [input, setInput] = useState('');
  const [attachments, setAttachments] = useState<QuickChatAttachment[]>([]);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  if (!open) return null;

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const loaded: QuickChatAttachment[] = [];

    for (const file of Array.from(files)) {
      const kind = classifyAttachment(file);
      const id = `att_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      try {
        if (kind === 'code' || kind === 'svg' || kind === 'document') {
          const isBinaryDoc = /\.(pdf|docx?|xlsx?|zip)$/i.test(file.name);
          if (isBinaryDoc) {
            const dataUrl = await new Promise<string>((resolve) => {
              const r = new FileReader();
              r.onload = () => resolve(String(r.result || ''));
              r.readAsDataURL(file);
            });
            loaded.push({ id, name: file.name, mimeType: file.type, size: file.size, kind, dataUrl });
          } else {
            const textContent = await file.text();
            loaded.push({ id, name: file.name, mimeType: file.type, size: file.size, kind, textContent });
          }
        } else {
          const dataUrl = await new Promise<string>((resolve) => {
            const r = new FileReader();
            r.onload = () => resolve(String(r.result || ''));
            r.readAsDataURL(file);
          });
          loaded.push({ id, name: file.name, mimeType: file.type, size: file.size, kind, dataUrl });
        }
      } catch {
        // skip unreadable file
      }
    }

    setAttachments((prev) => [...prev, ...loaded]);
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleSubmit = async (overridePrompt?: string) => {
    const text = (overridePrompt ?? input).trim();
    if (!text && attachments.length === 0) return;
    const outgoingAtts = [...attachments];
    if (!overridePrompt) setInput('');
    setAttachments([]);
    await onSend(text || `Import uploaded file${outgoingAtts.length > 1 ? 's' : ''}`, outgoingAtts);
    requestAnimationFrame(() => {
      if (scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      }
    });
  };

  const renderAttIcon = (kind: QuickChatAttachment['kind']) => {
    if (kind === 'image' || kind === 'svg') return <ImageIcon className="w-3 h-3 text-cyan-300" />;
    if (kind === 'video') return <Video className="w-3 h-3 text-violet-300" />;
    if (kind === 'audio') return <Music className="w-3 h-3 text-emerald-300" />;
    if (kind === 'code') return <FileCode2 className="w-3 h-3 text-amber-300" />;
    return <FileText className="w-3 h-3 text-slate-300" />;
  };

  return (
    <MovableContextPopup
      initialX={Math.max(12, Math.min(window.innerWidth - 392, initialX))}
      initialY={Math.max(52, Math.min(window.innerHeight - 520, initialY))}
      storageKey="designx_mic_quick_chat_popup_v1"
      headerIcon={<Keyboard className="w-3.5 h-3.5 text-cyan-300 shrink-0" />}
      headerTitle="AI Chat & Code Assistant"
      onClose={onClose}
      className="w-[370px] rounded-2xl bg-[#0B1022]/96 border border-cyan-400/30 shadow-[0_24px_72px_rgba(0,0,0,0.72)] backdrop-blur-2xl overflow-hidden text-xs text-slate-200"
    >
      <div className="flex flex-col h-[430px]">
        {/* Sub-toolbar */}
        <div className="px-3 py-1.5 border-b border-white/10 flex items-center justify-between bg-[#070B18]/70">
          <span className="flex items-center gap-1.5 text-[10px] text-cyan-300/90 font-semibold">
            <Sparkles className="w-3 h-3" />
            Custom Themes · Websites · Files
          </span>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              className="flex items-center gap-1 text-[10px] text-slate-400 hover:text-rose-300 cursor-pointer"
              title="Clear chat"
            >
              <Trash2 className="w-3 h-3" />
              Clear
            </button>
          )}
        </div>

        {/* Messages */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 space-y-2.5">
          {messages.length === 0 ? (
            <div className="space-y-3 py-2">
              <div className="p-3 rounded-xl bg-gradient-to-br from-violet-600/18 to-cyan-500/14 border border-white/10">
                <div className="font-semibold text-white mb-1">Type a prompt or press + to upload</div>
                <p className="text-[11px] text-slate-300/90 leading-relaxed">
                  Ask for custom websites (Spider-Man, Iron Man, Natural, Cyberpunk), apply live glows, animations, or upload images, audio, video, HTML/CSS/JS/JSON/SVG files.
                </p>
              </div>
              <div className="space-y-1.5">
                <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Quick Prompts</div>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_CHIPS.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => void handleSubmit(chip)}
                      className="text-left px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-cyan-500/20 border border-white/10 hover:border-cyan-400/40 text-[10.5px] text-slate-200 transition-colors cursor-pointer"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[90%] px-3 py-2 rounded-xl text-[11.5px] leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-gradient-to-r from-violet-600 to-cyan-600 text-white rounded-br-sm'
                      : 'bg-white/8 border border-white/10 text-slate-100 rounded-bl-sm'
                  }`}
                >
                  {msg.text}
                  {msg.attachments && msg.attachments.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {msg.attachments.map((att) => (
                        <span
                          key={att.id}
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-black/30 text-[10px] text-cyan-100"
                        >
                          {renderAttIcon(att.kind)}
                          <span className="max-w-[130px] truncate">{att.name}</span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
          {isProcessing && (
            <div className="flex items-center gap-2 text-[11px] text-cyan-300 px-2 py-1">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Generating design & code...
            </div>
          )}
        </div>

        {/* Pending Attachment Chips */}
        {attachments.length > 0 && (
          <div className="px-2.5 py-1.5 border-t border-white/10 bg-[#080D1C] flex flex-wrap gap-1.5 max-h-20 overflow-y-auto">
            {attachments.map((att) => (
              <div
                key={att.id}
                className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-white/8 border border-white/15 text-[10px] text-slate-200"
              >
                {renderAttIcon(att.kind)}
                <span className="max-w-[120px] truncate">{att.name}</span>
                <button
                  type="button"
                  onClick={() => setAttachments((prev) => prev.filter((a) => a.id !== att.id))}
                  className="text-slate-400 hover:text-rose-300 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Composer with + Upload Button */}
        <div className="p-2.5 border-t border-white/10 bg-[#070B18] flex items-end gap-1.5">
          <input
            ref={fileRef}
            type="file"
            multiple
            accept="image/*,video/*,audio/*,.html,.htm,.css,.js,.jsx,.ts,.tsx,.json,.svg,.txt,.md,.pdf,.doc,.docx"
            className="hidden"
            onChange={(e) => void handleFilesSelected(e.target.files)}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            title="Upload Images, Videos, Audio, HTML, CSS, JS, JSON, SVG, Documents"
            className="w-9 h-9 shrink-0 rounded-xl bg-white/8 hover:bg-cyan-500/25 border border-white/15 hover:border-cyan-400/50 text-cyan-300 flex items-center justify-center transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void handleSubmit();
              }
            }}
            rows={1}
            placeholder="Type theme, edit command, or upload..."
            className="flex-1 max-h-24 resize-none rounded-xl bg-white/6 border border-white/12 focus:border-cyan-400/50 px-3 py-2 text-[11.5px] text-white placeholder:text-slate-500 outline-none"
          />
          <button
            type="button"
            disabled={isProcessing || (!input.trim() && attachments.length === 0)}
            onClick={() => void handleSubmit()}
            title="Send command"
            className="w-9 h-9 shrink-0 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 disabled:opacity-40 text-white flex items-center justify-center shadow-lg hover:brightness-110 transition-all cursor-pointer"
          >
            {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>
    </MovableContextPopup>
  );
};
