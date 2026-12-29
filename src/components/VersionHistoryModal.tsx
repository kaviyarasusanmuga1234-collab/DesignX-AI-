import React, { useState } from 'react';
import { Clock, History, Layers, RotateCcw, Save, Trash2, X } from 'lucide-react';
import { DesignActivityHistoryEntry, DesignProject } from '../types/design';
import { HistoryStudioPanel } from './HistoryStudioPanel';

export interface ProjectVersionSnapshot {
  id: string;
  label: string;
  createdAt: string;
  pageCount: number;
  frameCount: number;
  elementCount: number;
  projectJson: string;
}

const VERSIONS_KEY_PREFIX = 'designx_version_history_v1_';

export function loadProjectVersions(projectId: string): ProjectVersionSnapshot[] {
  try {
    const raw = localStorage.getItem(VERSIONS_KEY_PREFIX + projectId);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

export function saveProjectVersions(projectId: string, list: ProjectVersionSnapshot[]): void {
  try {
    localStorage.setItem(VERSIONS_KEY_PREFIX + projectId, JSON.stringify(list.slice(0, 20)));
  } catch {
    // ignore quota errors
  }
}

interface VersionHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: DesignProject;
  activityEntries: DesignActivityHistoryEntry[];
  onRestoreActivityEntry: (
    entry: DesignActivityHistoryEntry,
    mode: 'snapshot' | 'previous'
  ) => void;
  onClearActivityHistory: () => void;
  onRestoreProject: (restored: DesignProject, label: string) => void;
  onNotify: (msg: string) => void;
}

export const VersionHistoryModal: React.FC<VersionHistoryModalProps> = ({
  isOpen,
  onClose,
  project,
  activityEntries,
  onRestoreActivityEntry,
  onClearActivityHistory,
  onRestoreProject,
  onNotify,
}) => {
  const [tab, setTab] = useState<'activity' | 'snapshots'>('activity');
  const [label, setLabel] = useState('');
  const [versions, setVersions] = useState<ProjectVersionSnapshot[]>(() =>
    loadProjectVersions(project.id)
  );

  React.useEffect(() => {
    if (isOpen) setVersions(loadProjectVersions(project.id));
  }, [isOpen, project.id]);

  if (!isOpen) return null;

  const handleSaveSnapshot = () => {
    const frameCount = project.pages.reduce((sum, p) => sum + p.frames.length, 0);
    const elementCount = project.pages.reduce(
      (sum, p) => sum + p.frames.reduce((fs, f) => fs + f.elements.length, 0),
      0
    );
    const snap: ProjectVersionSnapshot = {
      id: `ver_${Date.now()}`,
      label: label.trim() || `Snapshot ${versions.length + 1}`,
      createdAt: new Date().toLocaleString(),
      pageCount: project.pages.length,
      frameCount,
      elementCount,
      projectJson: JSON.stringify(project),
    };
    const next = [snap, ...versions].slice(0, 20);
    setVersions(next);
    saveProjectVersions(project.id, next);
    setLabel('');
    onNotify(`Saved version "${snap.label}"`);
  };

  const handleRestore = (snap: ProjectVersionSnapshot) => {
    try {
      const parsed = JSON.parse(snap.projectJson) as DesignProject;
      onRestoreProject(parsed, snap.label);
      onClose();
    } catch {
      onNotify('Could not restore snapshot (invalid data)');
    }
  };

  const handleDelete = (id: string) => {
    const next = versions.filter((v) => v.id !== id);
    setVersions(next);
    saveProjectVersions(project.id, next);
    onNotify('Deleted version snapshot');
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/75 backdrop-blur-md p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl bg-[#0C1224] border border-[#24325B] shadow-2xl overflow-hidden flex flex-col h-[84vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 border-b border-[#1D2849] bg-[#10172D] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-bold text-white">
            <Clock className="w-4 h-4 text-cyan-400" />
            <span>Design History &amp; Version Restore</span>
            <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-[9px] font-bold text-emerald-300">
              ON
            </span>
          </div>

          <div className="flex items-center gap-1 bg-[#080C17] p-0.5 rounded-lg border border-white/10">
            <button
              type="button"
              onClick={() => setTab('activity')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer ${
                tab === 'activity'
                  ? 'bg-cyan-500/25 text-cyan-100 border border-cyan-400/40'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>Activity ({activityEntries.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('snapshots')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer ${
                tab === 'snapshots'
                  ? 'bg-violet-600/35 text-violet-100 border border-violet-400/45'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Snapshots ({versions.length})</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {tab === 'activity' ? (
          <div className="flex-1 min-h-0 flex flex-col">
            <HistoryStudioPanel
              entries={activityEntries}
              onRestoreEntry={(entry, mode) => {
                onRestoreActivityEntry(entry, mode);
                onClose();
              }}
              onClearHistory={onClearActivityHistory}
            />
          </div>
        ) : (
          <>
            <div className="p-4 border-b border-[#1D2849] flex gap-2">
              <input
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSaveSnapshot()}
                placeholder="Version name (e.g. Hero v2 Neon Glow)"
                className="flex-1 px-3 py-2 rounded-lg bg-[#080C17] border border-[#24325B] text-xs text-white placeholder:text-slate-500 outline-none focus:border-cyan-400"
              />
              <button
                type="button"
                onClick={handleSaveSnapshot}
                className="px-3.5 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {versions.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  No saved versions yet. Capture a snapshot before major redesigns so you can restore anytime.
                </div>
              ) : (
                versions.map((v) => (
                  <div
                    key={v.id}
                    className="p-3 rounded-xl bg-[#111830] border border-[#202C50] flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">{v.label}</div>
                      <div className="text-[10px] text-slate-400">
                        {v.createdAt} · {v.frameCount} frames · {v.elementCount} layers
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleRestore(v)}
                        className="px-2.5 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-[11px] font-semibold text-cyan-100 flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Restore</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(v.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-white/5 cursor-pointer"
                        title="Delete snapshot"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
