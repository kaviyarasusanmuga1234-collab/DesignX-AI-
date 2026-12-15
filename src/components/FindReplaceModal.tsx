import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  GripHorizontal,
  Palette,
  Replace,
  ReplaceAll,
  Search,
  Sparkles,
  Type,
  X,
} from 'lucide-react';
import { COLOR_FAMILIES, loadSavedCustomColors } from '../data/themesAndCatalogs';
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

export interface ColorReplaceOptions {
  findColor: string;
  replaceColor: string;
  scope: 'page' | 'project';
}

interface FindReplaceModalProps {
  open: boolean;
  onClose: () => void;
  project: DesignProject;
  activePageId: string;
  activeFrameId: string;
  onJumpToMatch: (pageId: string, frameId: string, elementId: string) => void;
  onReplaceAll: (opts: FindReplaceOptions) => number;
  onReplaceColor?: (opts: ColorReplaceOptions) => number;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function extractHexColors(str?: string): string[] {
  if (!str || typeof str !== 'string') return [];
  const matches = str.match(/#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g) || [];
  return matches.map((m) => {
    const up = m.toUpperCase();
    if (up.length === 4) {
      return `#${up[1]}${up[1]}${up[2]}${up[2]}${up[3]}${up[3]}`;
    }
    return up;
  });
}

export const FindReplaceModal: React.FC<FindReplaceModalProps> = ({
  open,
  onClose,
  project,
  activePageId,
  activeFrameId,
  onJumpToMatch,
  onReplaceAll,
  onReplaceColor,
}) => {
  const [mode, setMode] = useState<'text' | 'color'>('text');
  const [findText, setFindText] = useState('');
  const [replaceText, setReplaceText] = useState('');
  const [scope, setScope] = useState<FindReplaceScope>('project');
  const [matchCase, setMatchCase] = useState(false);
  const [wholeWord, setWholeWord] = useState(false);

  const [findColor, setFindColor] = useState('#6D4AFF');
  const [replaceColor, setReplaceColor] = useState('#22D3EE');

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

  const savedColors = useMemo(() => (open ? loadSavedCustomColors() : []), [open]);

  // Scan all used colors in current page or entire project
  const usedColors = useMemo(() => {
    const pageCounts = new Map<string, number>();
    const projectCounts = new Map<string, number>();

    const record = (map: Map<string, number>, raw?: string) => {
      for (const hex of extractHexColors(raw)) {
        map.set(hex, (map.get(hex) || 0) + 1);
      }
    };

    for (const page of project.pages) {
      const isCurrentPage = page.id === activePageId;
      for (const frame of page.frames) {
        const targets = [frame.backgroundColor, frame.gradient, frame.overlayColor];
        for (const t of targets) {
          record(projectCounts, t);
          if (isCurrentPage) record(pageCounts, t);
        }
        for (const el of frame.elements) {
          const elFields = [
            el.style.backgroundColor,
            el.style.gradient,
            el.style.borderColor,
            el.style.color,
            el.style.textGlowColor,
            el.style.textGradient,
            el.style.textShadowColor,
          ];
          for (const f of elFields) {
            record(projectCounts, f);
            if (isCurrentPage) record(pageCounts, f);
          }
        }
      }
    }

    return Array.from(projectCounts.entries())
      .map(([hex, projectCount]) => ({
        hex,
        projectCount,
        pageCount: pageCounts.get(hex) || 0,
      }))
      .sort((a, b) => b.projectCount - a.projectCount);
  }, [project, activePageId]);

  useEffect(() => {
    if (open && usedColors.length > 0 && !usedColors.some((c) => c.hex === findColor.toUpperCase())) {
      setFindColor(usedColors[0].hex);
    }
  }, [open, usedColors, findColor]);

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

  const handleColorReplace = (colorScope: 'page' | 'project') => {
    if (!onReplaceColor || !findColor.trim() || !replaceColor.trim()) return;
    const count = onReplaceColor({
      findColor: findColor.trim(),
      replaceColor: replaceColor.trim(),
      scope: colorScope,
    });
    setFeedback(
      count > 0
        ? colorScope === 'page'
          ? `Replace All: Updated ${count} color property${count === 1 ? '' : 'ies'} in current page.`
          : `Replace Full: Updated ${count} color property${count === 1 ? '' : 'ies'} across entire UI.`
        : `No matching ${findColor.toUpperCase()} color found in ${colorScope === 'page' ? 'current page' : 'UI'}.`
    );
  };

  return (
    <div
      style={{ transform: `translate3d(${offset.x}px, ${offset.y}px, 0)` }}
      className="fixed top-20 right-6 z-50 w-[430px] max-w-[calc(100vw-2rem)] rounded-2xl bg-[#0C1224]/98 border border-cyan-400/35 shadow-[0_28px_80px_rgba(0,0,0,0.88)] backdrop-blur-xl overflow-hidden text-slate-200"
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
          <span className="text-xs font-bold text-white">Find &amp; Replace</span>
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

      {/* Mode Switch: Text vs Colors */}
      <div className="px-3.5 pt-3">
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#070B16] border border-white/10">
          <button
            type="button"
            onClick={() => {
              setMode('text');
              setFeedback(null);
            }}
            className={`py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
              mode === 'text'
                ? 'bg-violet-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Type className="w-3.5 h-3.5" />
            <span>Text</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('color');
              setFeedback(null);
            }}
            className={`py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
              mode === 'color'
                ? 'bg-gradient-to-r from-violet-600 to-cyan-500 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Palette className="w-3.5 h-3.5" />
            <span>Colors ({usedColors.length})</span>
          </button>
        </div>
      </div>

      {mode === 'text' ? (
        /* TEXT FIND & REPLACE */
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

          <div className="max-h-56 overflow-y-auto space-y-1 pr-0.5">
            {findText.trim() && matches.length === 0 ? (
              <div className="py-6 text-center text-[11px] text-slate-500">
                No text matches &quot;{findText}&quot; in this scope.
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
            <span>Tip: Switch to Colors tab to find &amp; replace palette colors!</span>
          </div>
        </div>
      ) : (
        /* COLOR FIND & REPLACE */
        <div className="p-3.5 space-y-3">
          {/* Detected UI Colors */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-300 font-semibold">Colors Used in UI</span>
              <span className="text-[10px] text-slate-400">Click to select Find Color</span>
            </div>
            <div className="max-h-28 overflow-y-auto flex flex-wrap gap-1.5 p-2 rounded-xl bg-[#070B16] border border-white/10">
              {usedColors.length === 0 ? (
                <span className="text-[11px] text-slate-500">No hex colors detected.</span>
              ) : (
                usedColors.map((c) => {
                  const selected = c.hex.toUpperCase() === findColor.toUpperCase();
                  return (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => setFindColor(c.hex)}
                      title={`${c.hex} (${c.pageCount} on page · ${c.projectCount} total)`}
                      className={`px-1.5 py-1 rounded-lg border flex items-center gap-1.5 text-[10px] font-mono transition-all ${
                        selected
                          ? 'bg-cyan-500/20 border-cyan-400 text-white'
                          : 'bg-white/5 border-white/10 text-slate-300 hover:border-white/30'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded border border-white/25 shrink-0"
                        style={{ background: c.hex }}
                      />
                      <span>{c.hex}</span>
                      <span className="text-[9px] text-slate-400">({c.projectCount})</span>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Find Color & Replace Color Pickers */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="p-2 rounded-xl bg-[#070B16] border border-white/12 space-y-1">
              <div className="text-[10px] text-slate-400 font-medium">Find Color</div>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={/^#[0-9a-f]{6}$/i.test(findColor) ? findColor : '#6D4AFF'}
                  onChange={(e) => setFindColor(e.target.value.toUpperCase())}
                  className="w-7 h-7 rounded border-0 bg-transparent cursor-pointer shrink-0"
                />
                <input
                  value={findColor}
                  onChange={(e) => setFindColor(e.target.value)}
                  className="w-full min-w-0 bg-transparent text-xs font-mono text-white outline-none uppercase"
                />
              </div>
            </div>

            <div className="p-2 rounded-xl bg-[#070B16] border border-white/12 space-y-1">
              <div className="text-[10px] text-slate-400 font-medium">Replace With</div>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={/^#[0-9a-f]{6}$/i.test(replaceColor) ? replaceColor : '#22D3EE'}
                  onChange={(e) => setReplaceColor(e.target.value.toUpperCase())}
                  className="w-7 h-7 rounded border-0 bg-transparent cursor-pointer shrink-0"
                />
                <input
                  value={replaceColor}
                  onChange={(e) => setReplaceColor(e.target.value)}
                  className="w-full min-w-0 bg-transparent text-xs font-mono text-white outline-none uppercase"
                />
              </div>
            </div>
          </div>

          {/* Quick Pick Replacement Swatches (Saved + Families) */}
          <div className="space-y-1">
            <div className="text-[10px] text-slate-400">Quick Pick Replacement Swatch</div>
            <div className="flex flex-wrap gap-1">
              {[
                ...savedColors.map((s) => s.value),
                ...COLOR_FAMILIES.slice(0, 6).flatMap((f) => f.colors.slice(2, 5)),
              ]
                .slice(0, 18)
                .map((hex, i) => (
                  <button
                    key={`${hex}_${i}`}
                    type="button"
                    onClick={() => setReplaceColor(hex.toUpperCase())}
                    title={`Pick ${hex}`}
                    className="w-5 h-5 rounded-md border border-white/20 hover:scale-110 transition-transform"
                    style={{ background: hex }}
                  />
                ))}
            </div>
          </div>

          {/* Action Buttons: Replace All (Page Only) vs Replace Full (Entire UI) */}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => handleColorReplace('page')}
              title="Replace this color across the Current Active Page only"
              className="py-2 px-3 rounded-xl bg-[#14203B] hover:bg-[#1B2B4E] border border-cyan-400/45 text-cyan-100 text-xs font-bold flex flex-col items-center justify-center gap-0.5 cursor-pointer"
            >
              <span>Replace All</span>
              <span className="text-[9px] font-normal text-cyan-300/80">Current Page Only</span>
            </button>
            <button
              type="button"
              onClick={() => handleColorReplace('project')}
              title="Replace this color across the Entire UI (all pages)"
              className="py-2 px-3 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 hover:brightness-110 text-white text-xs font-bold flex flex-col items-center justify-center gap-0.5 cursor-pointer"
            >
              <span>Replace Full</span>
              <span className="text-[9px] font-normal text-white/85">Entire UI (All Pages)</span>
            </button>
          </div>

          {feedback && (
            <div className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-[11px] text-emerald-300 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>{feedback}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
