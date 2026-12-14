import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  GripHorizontal,
  Replace,
  ReplaceAll,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { DesignProject } from '../types/design';

export type FindReplaceScope = 'frame' | 'page' | 'project';

export interface FindMatchItem {
  pageId: string;
  pageName: string;
  frameId: string;
  frameName: string;
  elementId: string;
  elementName: string;
  field: 'text' | 'subtitle' | 'placeholder' | 'ctaText' | 'name';
  value: string;
}

export interface FindReplaceOptions {
  findText: string;
  replaceText: string;
  scope: FindReplaceScope;
  matchCase: boolean;
  wholeWord: boolean;
  targetMatch?: {
    pageId: string;
    frameId: string;
    elementId: string;
    field: FindMatchItem['field'];
  };
}

interface FindReplaceModalProps {
  open: boolean;
  onClose: () => void;
  project: DesignProject;
  activePageId: string;
  activeFrameId: string;
  onJumpToMatch: (pageId: string, frameId: string, elementId: string) => void;
  onReplaceAll: (opts: FindReplaceOptions) => number;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export const FindReplaceModal: React.FC<FindReplaceModalProps> = ({
  open,
  onClose,
  project,
  activePageId,
  activeFrameId,
  onJumpToMatch,
  onReplaceAll,
}) => {
  const [findText, setFindText] = useState('');
  const [replaceText, setReplaceText] = useState('');
  const [scope, setScope] = useState<FindReplaceScope>('project');
  const [matchCase, setMatchCase] = useState(false);
  const [wholeWord, setWholeWord] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ startX: number; startY: number; ox: number; oy: number } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setFeedback(null);
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  const matches = useMemo<FindMatchItem[]>(() => {
    const q = findText;
    if (!q.trim()) return [];
    const pattern = wholeWord ? `\\b${escapeRegExp(q)}\\b` : escapeRegExp(q);
    let rx: RegExp;
    try {
      rx = new RegExp(pattern, matchCase ? 'g' : 'gi');
    } catch {
      return [];
    }

    const out: FindMatchItem[] = [];
    const pages =
      scope === 'project'
        ? project.pages
        : project.pages.filter((p) => p.id === activePageId);

    for (const page of pages) {
      const frames =
        scope === 'frame'
          ? page.frames.filter((f) => f.id === activeFrameId)
          : page.frames;
      for (const frame of frames) {
        for (const el of frame.elements) {
          const candidates: Array<{ field: FindMatchItem['field']; val?: string }> = [
            { field: 'text', val: el.props.text },
            { field: 'subtitle', val: el.props.subtitle },
            { field: 'placeholder', val: el.props.placeholder },
            { field: 'ctaText', val: el.props.ctaText },
          ];
          for (const c of candidates) {
            if (c.val && rx.test(c.val)) {
              rx.lastIndex = 0;
              out.push({
                pageId: page.id,
                pageName: page.name,
                frameId: frame.id,
                frameName: frame.name,
                elementId: el.id,
                elementName: el.name,
                field: c.field,
                value: c.val,
              });
            }
          }
        }
      }
    }
    return out;
  }, [findText, scope, matchCase, wholeWord, project, activePageId, activeFrameId]);

  if (!open) return null;

  const startDrag = (e: React.PointerEvent) => {
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = { startX: e.clientX, startY: e.clientY, ox: offset.x, oy: offset.y };
  };

  const onDragMove = (e: React.PointerEvent) => {
    if (!dragRef.current) return;
    setOffset({
      x: dragRef.current.ox + (e.clientX - dragRef.current.startX),
      y: dragRef.current.oy + (e.clientY - dragRef.current.startY),
    });
  };

  const endDrag = () => {
    dragRef.current = null;
  };

  const handleReplaceAll = () => {
    if (!findText.trim()) return;
    const count = onReplaceAll({
      findText,
      replaceText,
      scope,
      matchCase,
      wholeWord,
    });
    setFeedback(
      count > 0
        ? `Replaced ${count} occurrence${count === 1 ? '' : 's'} across ${scope}.`
        : 'No matches found to replace.'
    );
  };

  const handleReplaceOne = (item: FindMatchItem) => {
    const count = onReplaceAll({
      findText,
      replaceText,
      scope,
      matchCase,
      wholeWord,
      targetMatch: {
        pageId: item.pageId,
        frameId: item.frameId,
        elementId: item.elementId,
        field: item.field,
      },
    });
    if (count > 0) {
      setFeedback(`Updated "${item.elementName}"`);
    }
  };

  return (
    <div
      style={{ transform: `translate3d(${offset.x}px, ${offset.y}px, 0)` }}
      className="fixed top-20 right-6 z-50 w-[410px] max-w-[calc(100vw-2rem)] rounded-2xl bg-[#0C1224]/98 border border-cyan-400/35 shadow-[0_28px_80px_rgba(0,0,0,0.88)] backdrop-blur-xl overflow-hidden text-slate-200"
    >
      {/* Draggable Header */}
      <div
        onPointerDown={startDrag}
        onPointerMove={onDragMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onDoubleClick={() => setOffset({ x: 0, y: 0 })}
        title="Drag to move anywhere · Double-click to reset position"
        className="px-4 py-2.5 border-b border-white/10 bg-[#111A34] flex items-center justify-between cursor-grab active:cursor-grabbing select-none"
      >
        <div className="flex items-center gap-2">
          <GripHorizontal className="w-3.5 h-3.5 text-slate-500" />
          <Replace className="w-4 h-4 text-cyan-400" />
          <span className="text-xs font-bold text-white">Find & Replace</span>
          <span className="text-[10px] font-mono text-slate-400 bg-white/5 px-1.5 py-0.5 rounded">
            Ctrl+H
          </span>
        </div>
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={onClose}
          className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Inputs & Controls */}
      <div className="p-3.5 space-y-2.5">
        <div className="flex items-center gap-2 px-2.5 py-2 rounded-xl bg-[#070B16] border border-white/12 focus-within:border-cyan-400/60">
          <Search className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
          <input
            ref={inputRef}
            value={findText}
            onChange={(e) => {
              setFindText(e.target.value);
              setFeedback(null);
            }}
            placeholder="Find text across design..."
            className="flex-1 bg-transparent text-xs text-white placeholder:text-slate-500 outline-none"
          />
          <button
            type="button"
            onClick={() => setMatchCase((v) => !v)}
            title="Match Case"
            className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold border ${
              matchCase
                ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200'
                : 'border-white/10 text-slate-400 hover:text-white'
            }`}
          >
            Aa
          </button>
          <button
            type="button"
            onClick={() => setWholeWord((v) => !v)}
            title="Whole Word Only"
            className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold border ${
              wholeWord
                ? 'bg-violet-500/25 border-violet-400 text-violet-200'
                : 'border-white/10 text-slate-400 hover:text-white'
            }`}
          >
            \b
          </button>
        </div>

        <div className="flex items-center gap-2 px-2.5 py-2 rounded-xl bg-[#070B16] border border-white/12 focus-within:border-violet-400/60">
          <Replace className="w-3.5 h-3.5 text-violet-400 shrink-0" />
          <input
            value={replaceText}
            onChange={(e) => setReplaceText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleReplaceAll();
            }}
            placeholder="Replace with..."
            className="flex-1 bg-transparent text-xs text-white placeholder:text-slate-500 outline-none"
          />
          <button
            type="button"
            disabled={!findText.trim() || matches.length === 0}
            onClick={handleReplaceAll}
            className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-violet-600 to-cyan-500 hover:brightness-110 text-white text-[11px] font-bold flex items-center gap-1 disabled:opacity-40 shrink-0"
          >
            <ReplaceAll className="w-3.5 h-3.5" />
            <span>Replace All</span>
          </button>
        </div>

        {/* Scope Selector */}
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-1 bg-[#070B16] p-0.5 rounded-lg border border-white/10">
            {(
              [
                { id: 'frame', label: 'Active Frame' },
                { id: 'page', label: 'Current Page' },
                { id: 'project', label: 'All Pages' },
              ] as const
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setScope(s.id)}
                className={`px-2 py-1 rounded-md font-medium transition-colors ${
                  scope === s.id
                    ? 'bg-violet-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
          <span className="text-[11px] text-cyan-300 font-semibold tabular-nums">
            {matches.length} match{matches.length === 1 ? '' : 'es'}
          </span>
        </div>

        {feedback && (
          <div className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-[11px] text-emerald-300 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>{feedback}</span>
          </div>
        )}

        {/* Matches List */}
        <div className="max-h-56 overflow-y-auto space-y-1 pr-0.5">
          {findText.trim() && matches.length === 0 ? (
            <div className="py-6 text-center text-[11px] text-slate-500">
              No text matches "{findText}" in this scope.
            </div>
          ) : (
            matches.map((m, idx) => (
              <div
                key={`${m.elementId}_${m.field}_${idx}`}
                className="p-2 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/8 flex items-center justify-between gap-2 group"
              >
                <button
                  type="button"
                  onClick={() => onJumpToMatch(m.pageId, m.frameId, m.elementId)}
                  className="min-w-0 flex-1 text-left"
                >
                  <div className="text-[10px] text-slate-400 flex items-center gap-1 truncate">
                    <span className="text-violet-300 font-medium">{m.frameName}</span>
                    <span>·</span>
                    <span className="truncate">{m.elementName}</span>
                    <span className="text-slate-500">({m.field})</span>
                  </div>
                  <div className="text-xs text-white truncate mt-0.5">{m.value}</div>
                </button>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onJumpToMatch(m.pageId, m.frameId, m.elementId)}
                    title="Jump to element"
                    className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300"
                  >
                    <ArrowRight className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReplaceOne(m)}
                    title="Replace this match"
                    className="px-2 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/35 text-cyan-200 text-[10px] font-semibold"
                  >
                    Replace
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="pt-1 border-t border-white/8 flex items-center gap-1.5 text-[10px] text-slate-400">
          <Sparkles className="w-3 h-3 text-violet-400 shrink-0" />
          <span>Tip: You can also say to Jarvis Voice: &quot;Replace Login with Sign In everywhere&quot;</span>
        </div>
      </div>
    </div>
  );
};
