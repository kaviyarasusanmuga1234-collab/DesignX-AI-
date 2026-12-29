import React, { useMemo, useState } from 'react';
import {
  Film,
  History,
  MapPin,
  Palette,
  PlusCircle,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Type,
  Undo2,
} from 'lucide-react';
import {
  ActivityHistoryActionType,
  DesignActivityHistoryEntry,
  DesignElement,
} from '../types/design';

const ACTIVITY_HISTORY_KEY_PREFIX = 'designx_activity_history_v1_';
const MAX_ACTIVITY_ENTRIES = 120;

export function loadActivityHistory(projectId: string): DesignActivityHistoryEntry[] {
  try {
    const raw = localStorage.getItem(ACTIVITY_HISTORY_KEY_PREFIX + projectId);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

export function saveActivityHistory(
  projectId: string,
  list: DesignActivityHistoryEntry[]
): void {
  try {
    localStorage.setItem(
      ACTIVITY_HISTORY_KEY_PREFIX + projectId,
      JSON.stringify(list.slice(0, MAX_ACTIVITY_ENTRIES))
    );
  } catch {
    // ignore storage quota errors
  }
}

export function classifyElementUpdate(
  prevEl: DesignElement,
  nextEl: DesignElement,
  patch: Partial<DesignElement>
): {
  actionType: ActivityHistoryActionType;
  summary: string;
  meta: { fontFamily?: string; effectName?: string; coords?: { x: number; y: number } };
} {
  const coords = { x: Math.round(nextEl.x), y: Math.round(nextEl.y) };
  const sPrev = prevEl.style;
  const sNext = nextEl.style;

  if (patch.style) {
    if (
      sPrev.fontFamily !== sNext.fontFamily ||
      sPrev.fontSize !== sNext.fontSize ||
      sPrev.fontWeight !== sNext.fontWeight
    ) {
      return {
        actionType: 'font',
        summary: `Font changed to "${sNext.fontFamily}" (${sNext.fontSize}px) on "${nextEl.name}"`,
        meta: { fontFamily: sNext.fontFamily, coords },
      };
    }

    const effectChanged =
      sPrev.glassmorphism !== sNext.glassmorphism ||
      sPrev.neumorphism !== sNext.neumorphism ||
      sPrev.glowColor !== sNext.glowColor ||
      sPrev.glowIntensity !== sNext.glowIntensity ||
      sPrev.glowAnimated !== sNext.glowAnimated ||
      sPrev.liveRgbGlow !== sNext.liveRgbGlow ||
      sPrev.liveEffectId !== sNext.liveEffectId ||
      sPrev.textEffectClass !== sNext.textEffectClass ||
      sPrev.textGlowColor !== sNext.textGlowColor ||
      sPrev.text3dPreset !== sNext.text3dPreset ||
      sPrev.shadow !== sNext.shadow ||
      sPrev.backdropBlur !== sNext.backdropBlur ||
      JSON.stringify(sPrev.textEffectIds || []) !== JSON.stringify(sNext.textEffectIds || []);

    if (effectChanged) {
      const effectLabel =
        sNext.liveEffectId ||
        sNext.text3dPreset ||
        sNext.textEffectClass ||
        (sNext.glassmorphism ? 'Glassmorphism' : '') ||
        (sNext.liveRgbGlow ? 'Live RGB Glow' : '') ||
        (sNext.glowColor ? `Glow ${sNext.glowColor}` : 'Visual Effect');
      return {
        actionType: 'effect',
        summary: `Applied effect "${effectLabel}" to "${nextEl.name}"`,
        meta: { effectName: effectLabel, fontFamily: sNext.fontFamily, coords },
      };
    }
  }

  if (patch.animation) {
    const mp = nextEl.animation.motionPath;
    const animLabel = mp?.enabled
      ? `Animation Line (${mp.duration}s)`
      : nextEl.animation.entrance !== 'none'
        ? nextEl.animation.entrance
        : nextEl.animation.fxEffect || 'Motion Update';
    return {
      actionType: 'animation',
      summary: `Updated animation "${animLabel}" on "${nextEl.name}"`,
      meta: { effectName: animLabel, coords },
    };
  }

  return {
    actionType: 'style',
    summary: `Updated "${nextEl.name}" at (${coords.x}, ${coords.y})`,
    meta: { fontFamily: sNext.fontFamily, coords },
  };
}

interface HistoryStudioPanelProps {
  entries: DesignActivityHistoryEntry[];
  onRestoreEntry: (entry: DesignActivityHistoryEntry, mode: 'snapshot' | 'previous') => void;
  onClearHistory?: () => void;
  onOpenSnapshotsModal?: () => void;
  compact?: boolean;
}

const ACTION_BADGE_MAP: Record<
  ActivityHistoryActionType,
  { label: string; cls: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  add: {
    label: 'ADDED',
    cls: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40',
    Icon: PlusCircle,
  },
  delete: {
    label: 'DELETED',
    cls: 'bg-rose-500/20 text-rose-200 border-rose-400/45',
    Icon: Trash2,
  },
  font: {
    label: 'FONT',
    cls: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
    Icon: Type,
  },
  effect: {
    label: 'EFFECT',
    cls: 'bg-fuchsia-500/20 text-fuchsia-200 border-fuchsia-400/40',
    Icon: Sparkles,
  },
  animation: {
    label: 'ANIM',
    cls: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40',
    Icon: Film,
  },
  style: {
    label: 'STYLE',
    cls: 'bg-violet-500/20 text-violet-200 border-violet-400/40',
    Icon: Palette,
  },
  frame: {
    label: 'FRAME',
    cls: 'bg-slate-500/20 text-slate-200 border-slate-400/40',
    Icon: History,
  },
};

export const HistoryStudioPanel: React.FC<HistoryStudioPanelProps> = ({
  entries,
  onRestoreEntry,
  onClearHistory,
  onOpenSnapshotsModal,
  compact = false,
}) => {
  const [filter, setFilter] = useState<'all' | 'add' | 'delete' | 'font' | 'effect' | 'animation'>('all');
  const [query, setQuery] = useState('');

  const counts = useMemo(() => {
    return {
      all: entries.length,
      add: entries.filter((e) => e.actionType === 'add').length,
      delete: entries.filter((e) => e.actionType === 'delete').length,
      font: entries.filter((e) => e.actionType === 'font').length,
      effect: entries.filter((e) => e.actionType === 'effect').length,
      animation: entries.filter((e) => e.actionType === 'animation').length,
    };
  }, [entries]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((item) => {
      if (filter !== 'all' && item.actionType !== filter) return false;
      if (!q) return true;
      return (
        item.summary.toLowerCase().includes(q) ||
        (item.elementName || '').toLowerCase().includes(q) ||
        item.frameName.toLowerCase().includes(q) ||
        (item.meta?.fontFamily || '').toLowerCase().includes(q) ||
        (item.meta?.effectName || '').toLowerCase().includes(q)
      );
    });
  }, [entries, filter, query]);

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className={`${compact ? 'p-2.5' : 'p-3'} border-b border-[#182037] space-y-2`}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <History className="w-3.5 h-3.5 text-cyan-400" />
            <span className="text-xs font-bold text-white">Design History</span>
            <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-[9px] font-bold text-emerald-300">
              ON
            </span>
          </div>
          <div className="flex items-center gap-1">
            {onOpenSnapshotsModal && (
              <button
                type="button"
                onClick={onOpenSnapshotsModal}
                className="px-2 py-0.5 rounded bg-violet-600/30 hover:bg-violet-600/50 border border-violet-400/40 text-[9.5px] font-semibold text-violet-100 cursor-pointer"
              >
                Snapshots
              </button>
            )}
            {onClearHistory && entries.length > 0 && (
              <button
                type="button"
                onClick={onClearHistory}
                className="px-1.5 py-0.5 rounded bg-white/5 hover:bg-rose-500/20 text-[9.5px] text-slate-400 hover:text-rose-200 cursor-pointer"
                title="Clear activity log"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        <div className="relative">
          <Search className="w-3 h-3 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search elements, fonts, effects..."
            className="w-full pl-7 pr-2.5 py-1.5 rounded-lg bg-[#11172A] border border-[#1E2744] text-[11px] text-white placeholder:text-slate-500 outline-none focus:border-cyan-400"
          />
        </div>

        <div className="flex flex-wrap gap-1">
          {(
            [
              ['all', `All (${counts.all})`],
              ['delete', `Deleted (${counts.delete})`],
              ['add', `Added (${counts.add})`],
              ['font', `Fonts (${counts.font})`],
              ['effect', `Effects (${counts.effect})`],
              ['animation', `Anim (${counts.animation})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`px-1.5 py-0.5 rounded text-[9.5px] font-semibold cursor-pointer transition-colors ${
                filter === key
                  ? 'bg-cyan-500/25 text-cyan-100 border border-cyan-400/50'
                  : 'bg-[#11172A] text-slate-400 hover:text-white border border-white/5'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto p-2.5 space-y-2">
        {filtered.length === 0 ? (
          <div className="py-10 px-3 text-center space-y-1.5">
            <History className="w-6 h-6 text-slate-600 mx-auto" />
            <div className="text-xs font-semibold text-slate-300">
              {entries.length === 0 ? 'History tracking is ON' : 'No matching history entries'}
            </div>
            <p className="text-[10.5px] text-slate-500">
              {entries.length === 0
                ? 'Every element you add, delete, style, animate, or change fonts/effects on is recorded here with exact coordinates for 1-click restore.'
                : 'Try clearing the search filter.'}
            </p>
          </div>
        ) : (
          filtered.map((entry) => {
            const badge = ACTION_BADGE_MAP[entry.actionType] || ACTION_BADGE_MAP.style;
            const BadgeIcon = badge.Icon;
            const coords =
              entry.meta?.coords ||
              (entry.elementSnapshot
                ? {
                    x: Math.round(entry.elementSnapshot.x),
                    y: Math.round(entry.elementSnapshot.y),
                  }
                : null);

            return (
              <div
                key={entry.id}
                className="p-2.5 rounded-xl bg-[#10172B] border border-[#1E2949] hover:border-cyan-500/40 space-y-1.5 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[9px] font-bold ${badge.cls}`}
                      >
                        <BadgeIcon className="w-2.5 h-2.5" />
                        <span>{badge.label}</span>
                      </span>
                      <span className="text-[11px] font-bold text-white truncate">
                        {entry.elementName || entry.frameName}
                      </span>
                    </div>
                    <div className="text-[10.5px] text-slate-300 mt-1 leading-snug">
                      {entry.summary}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-[9.5px] text-slate-400">
                  <span>{entry.timestamp}</span>
                  <span>·</span>
                  <span className="truncate max-w-[110px] text-slate-300">{entry.frameName}</span>
                  {coords && (
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-white/5 text-cyan-200 font-mono">
                      <MapPin className="w-2.5 h-2.5 text-cyan-400" />
                      {coords.x},{coords.y}
                    </span>
                  )}
                  {entry.meta?.fontFamily && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-200 truncate max-w-[110px]">
                      {entry.meta.fontFamily}
                    </span>
                  )}
                  {entry.meta?.effectName && (
                    <span className="px-1.5 py-0.5 rounded bg-fuchsia-500/15 text-fuchsia-200 truncate max-w-[110px]">
                      {entry.meta.effectName}
                    </span>
                  )}
                </div>

                {entry.elementSnapshot && (
                  <div className="flex items-center gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => onRestoreEntry(entry, 'snapshot')}
                      className={`flex-1 py-1 px-2 rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer border transition-colors ${
                        entry.actionType === 'delete'
                          ? 'bg-emerald-500/20 hover:bg-emerald-500/35 border-emerald-400/45 text-emerald-100'
                          : 'bg-cyan-500/20 hover:bg-cyan-500/35 border-cyan-400/45 text-cyan-100'
                      }`}
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>
                        {entry.actionType === 'delete'
                          ? `Restore to (${coords?.x ?? 0}, ${coords?.y ?? 0})`
                          : 'Restore State'}
                      </span>
                    </button>
                    {entry.prevElementSnapshot && entry.actionType !== 'delete' && (
                      <button
                        type="button"
                        onClick={() => onRestoreEntry(entry, 'previous')}
                        title="Revert to state before this change"
                        className="py-1 px-2 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-[10px] text-slate-300 flex items-center gap-1 cursor-pointer"
                      >
                        <Undo2 className="w-3 h-3" />
                        <span>Before</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
