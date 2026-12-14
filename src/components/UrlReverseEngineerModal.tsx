import React, { useEffect, useState } from 'react';
import {
  Globe,
  Laptop,
  Loader2,
  Monitor,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Tablet,
  Wand2,
  X,
} from 'lucide-react';
import { DeviceType } from '../types/design';

export interface BulkStyleParams {
  textMatch?: string;
  typeMatch?: string;
  scope: 'project' | 'page' | 'selected';
  fontSize?: number;
  fontSizeDelta?: number;
  scaleFactor?: number;
  color?: string;
  backgroundColor?: string;
}

interface UrlReverseEngineerModalProps {
  isOpen: boolean;
  initialTab?: 'url' | 'redesign';
  activeDevice: DeviceType;
  selectedElementLabel?: string;
  onClose: () => void;
  onReverseEngineerUrl: (url: string, device: DeviceType, instructions: string) => Promise<void>;
  onRedesignPage: (stylePrompt: string, device: DeviceType) => Promise<void>;
  onBulkUpdateElements: (params: BulkStyleParams) => void;
}

const REDESIGN_PRESETS = [
  'Minimalist Apple-inspired luxury dark glass dashboard',
  'Vibrant cyberpunk neon gaming storefront',
  'Clean warm editorial fintech landing page',
  'High-contrast modern Bento grid SaaS workspace',
  'Sleek mobile super-app with floating cards & pills',
];

export const UrlReverseEngineerModal: React.FC<UrlReverseEngineerModalProps> = ({
  isOpen,
  initialTab = 'url',
  activeDevice,
  selectedElementLabel,
  onClose,
  onReverseEngineerUrl,
  onRedesignPage,
  onBulkUpdateElements,
}) => {
  const [tab, setTab] = useState<'url' | 'redesign'>(initialTab);
  const [device, setDevice] = useState<DeviceType>(activeDevice);

  // Tab 1: URL Reverse-Engineering (Ria-Extra Skill)
  const [urlInput, setUrlInput] = useState('');
  const [urlNotes, setUrlNotes] = useState('');
  const [urlBusy, setUrlBusy] = useState(false);
  const [urlError, setUrlError] = useState('');

  // Tab 2A: Total Template Redesign / Rebuild
  const [redesignPrompt, setRedesignPrompt] = useState('');
  const [redesignBusy, setRedesignBusy] = useState(false);

  // Tab 2B: Bulk / Single Matching Element Updates
  const [matchText, setMatchText] = useState('');
  const [matchType, setMatchType] = useState<string>('any');
  const [scope, setScope] = useState<'project' | 'page' | 'selected'>('project');
  const [fontSize, setFontSize] = useState<string>('');
  const [fontSizeDelta, setFontSizeDelta] = useState<string>('');
  const [scaleFactor, setScaleFactor] = useState<string>('');
  const [textColor, setTextColor] = useState<string>('');
  const [fillColor, setFillColor] = useState<string>('');

  useEffect(() => {
    if (isOpen) {
      setTab(initialTab);
      setDevice(activeDevice);
    }
  }, [isOpen, initialTab, activeDevice]);

  if (!isOpen) return null;

  const deviceOptions: { id: DeviceType; label: string; Icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'mobile', label: 'Mobile', Icon: Smartphone },
    { id: 'tablet', label: 'Tablet', Icon: Tablet },
    { id: 'laptop', label: 'Laptop', Icon: Laptop },
    { id: 'desktop', label: 'Desktop', Icon: Monitor },
    { id: 'custom', label: 'Custom', Icon: SlidersHorizontal },
  ];

  const handleRunUrlReverseEngineer = async () => {
    const clean = urlInput.trim();
    if (!clean || urlBusy) return;
    setUrlBusy(true);
    setUrlError('');
    try {
      await onReverseEngineerUrl(clean, device, urlNotes.trim());
      onClose();
    } catch (err) {
      setUrlError(
        err instanceof Error ? err.message : 'Unable to clone that URL — verify the link and retry.'
      );
    } finally {
      setUrlBusy(false);
    }
  };

  const handleRunRedesign = async () => {
    const clean = redesignPrompt.trim();
    if (!clean || redesignBusy) return;
    setRedesignBusy(true);
    try {
      await onRedesignPage(clean, device);
      onClose();
    } finally {
      setRedesignBusy(false);
    }
  };

  const handleApplyBulkStyle = () => {
    onBulkUpdateElements({
      textMatch: matchText.trim() || undefined,
      typeMatch: matchType === 'any' ? undefined : matchType,
      scope,
      fontSize: fontSize ? Number(fontSize) : undefined,
      fontSizeDelta: fontSizeDelta ? Number(fontSizeDelta) : undefined,
      scaleFactor: scaleFactor ? Number(scaleFactor) : undefined,
      color: textColor.trim() || undefined,
      backgroundColor: fillColor.trim() || undefined,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl max-h-[88vh] rounded-2xl bg-[#0B1020] border border-[#233058] shadow-[0_32px_90px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/10 bg-[#0F162D] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-violet-600 to-cyan-400 flex items-center justify-center shadow-lg">
              {tab === 'url' ? (
                <Globe className="w-5 h-5 text-white" />
              ) : (
                <Wand2 className="w-5 h-5 text-white" />
              )}
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">
                Jarvis Design Intelligence · URL &amp; Redesign Studio
              </h2>
              <p className="text-xs text-slate-400">
                Reverse-engineer any public website URL or completely redesign &amp; batch-style your project
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="px-5 pt-3 bg-[#0C1225] border-b border-white/8 flex gap-2">
          <button
            type="button"
            onClick={() => setTab('url')}
            className={`px-3.5 py-2 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 ${
              tab === 'url'
                ? 'border-cyan-400 text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Globe className="w-3.5 h-3.5 text-cyan-300" />
            <span>URL Reverse-Engineer (Ria-Extra)</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('redesign')}
            className={`px-3.5 py-2 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 ${
              tab === 'redesign'
                ? 'border-violet-400 text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Wand2 className="w-3.5 h-3.5 text-violet-300" />
            <span>Total Redesign &amp; Bulk Style</span>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Active Device Target Selector */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Target Device Frame (Auto-matched to your active frame)
              </span>
              <span className="text-[11px] font-mono text-cyan-300 uppercase">{device}</span>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {deviceOptions.map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setDevice(id)}
                  className={`py-2 px-2 rounded-xl border text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-all ${
                    device === id
                      ? 'bg-violet-600/25 border-violet-400 text-white'
                      : 'bg-[#10172C] border-[#1E294D] text-slate-400 hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{label}</span>
                </button>
              ))}
            </div>
          </div>

          {tab === 'url' ? (
            <div className="space-y-4">
              {(() => {
                const isGitHubLink = /github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+/i.test(urlInput.trim());
                return (
                  <>
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-xs font-semibold text-white block">
                          GitHub Repo Link (.git) or Public Website URL
                        </label>
                        {isGitHubLink && (
                          <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/40 text-[10px] font-bold text-emerald-300">
                            GitHub Repo Detected · Deep Source Tree Scan
                          </span>
                        )}
                      </div>
                      <input
                        type="url"
                        value={urlInput}
                        onChange={(e) => setUrlInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleRunUrlReverseEngineer();
                        }}
                        placeholder="https://github.com/morluto/rea.git or https://linear.app"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#070B16] border border-[#24325C] text-xs text-white placeholder:text-slate-500 outline-none focus:border-cyan-400"
                      />
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <span className="text-[10px] text-slate-400">Quick paste:</span>
                        {[
                          { label: 'github.com/morluto/rea.git', value: 'https://github.com/morluto/rea.git' },
                          { label: 'linear.app', value: 'https://linear.app' },
                          { label: 'stripe.com', value: 'https://stripe.com' },
                        ].map((chip) => (
                          <button
                            key={chip.value}
                            type="button"
                            onClick={() => setUrlInput(chip.value)}
                            className="px-2 py-0.5 rounded-md bg-white/5 hover:bg-cyan-500/20 border border-white/10 hover:border-cyan-400/40 text-[10px] font-mono text-cyan-200 transition-colors"
                          >
                            {chip.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-200 block">
                        Customization Notes (Optional)
                      </label>
                      <textarea
                        rows={3}
                        value={urlNotes}
                        onChange={(e) => setUrlNotes(e.target.value)}
                        placeholder="e.g. Reverse-engineer this GitHub repo layout, preserve its theme & sections, and customize for my brand..."
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#070B16] border border-[#24325C] text-xs text-white placeholder:text-slate-500 outline-none focus:border-cyan-400 resize-none"
                      />
                    </div>

                    <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-400/25 text-[11px] text-cyan-100 leading-relaxed">
                      <strong>Website &amp; GitHub UI Cloner:</strong> Paste any public website link or GitHub repo. Jarvis inspects live DOM structure, colors, navigation, forms, and layout tokens and clones editable screens sized strictly for your <strong>{device}</strong> viewport.
                    </div>

                    {urlError && (
                      <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-400/40 text-[11px] text-rose-200">
                        {urlError}
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={urlBusy || !urlInput.trim()}
                      onClick={handleRunUrlReverseEngineer}
                      className="w-full py-2.5 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-500 to-cyan-500 hover:brightness-110 text-xs font-bold text-white flex items-center justify-center gap-2 shadow-lg disabled:opacity-50"
                    >
                      {urlBusy ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>
                            {isGitHubLink
                              ? 'Reverse-Engineering GitHub Repo Architecture...'
                              : 'Reverse-Engineering Site Architecture...'}
                          </span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4" />
                          <span>
                            {isGitHubLink
                              ? 'Reverse-Engineer GitHub Repo into Editable Website'
                              : 'Reverse-Engineer URL into Editable Canvas'}
                          </span>
                        </>
                      )}
                    </button>
                  </>
                );
              })()}
            </div>
          ) : (
            <div className="space-y-5">
              {/* Section A: Total Template Redesign / Rebuild */}
              <div className="p-4 rounded-xl bg-[#0F162B] border border-[#23315C] space-y-3">
                <div>
                  <div className="text-xs font-bold text-white">
                    1. Total Page Template Redesign / Rebuild
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Works on both native pages and imported React/HTML projects — rebuilds the entire page into a brand-new template sized for your {device} frame.
                  </div>
                </div>
                <textarea
                  rows={2}
                  value={redesignPrompt}
                  onChange={(e) => setRedesignPrompt(e.target.value)}
                  placeholder="Describe the new template style (e.g. Rebuild into an ultra-clean luxury dark fintech template)..."
                  className="w-full px-3 py-2 rounded-xl bg-[#070B16] border border-[#24325C] text-xs text-white placeholder:text-slate-500 outline-none focus:border-violet-400 resize-none"
                />
                <div className="flex flex-wrap gap-1.5">
                  {REDESIGN_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setRedesignPrompt(preset)}
                      className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-violet-600/25 border border-white/10 text-[10px] text-slate-300 hover:text-white transition-colors"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={redesignBusy || !redesignPrompt.trim()}
                  onClick={handleRunRedesign}
                  className="w-full py-2 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:brightness-110 text-xs font-bold text-white flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {redesignBusy ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Jarvis is Rebuilding Template...</span>
                    </>
                  ) : (
                    <>
                      <Wand2 className="w-3.5 h-3.5" />
                      <span>Rebuild Active Page Template</span>
                    </>
                  )}
                </button>
              </div>

              {/* Section B: Bulk / Single Matching Element Find & Style */}
              <div className="p-4 rounded-xl bg-[#0F162B] border border-cyan-500/25 space-y-3">
                <div>
                  <div className="text-xs font-bold text-white">
                    2. Bulk or Single Matching Element Restyle (Titles, &ldquo;Login&rdquo;, Buttons...)
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Update every matching word/component across your entire project or only the currently selected element{selectedElementLabel ? ` (${selectedElementLabel})` : ''}.
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    value={matchText}
                    onChange={(e) => setMatchText(e.target.value)}
                    placeholder="Match text (e.g. Login)"
                    className="px-2.5 py-2 rounded-lg bg-[#070B16] border border-[#24325C] text-xs text-white placeholder:text-slate-500 outline-none focus:border-cyan-400"
                  />
                  <select
                    value={matchType}
                    onChange={(e) => setMatchType(e.target.value)}
                    className="px-2.5 py-2 rounded-lg bg-[#070B16] border border-[#24325C] text-xs text-slate-200 outline-none"
                  >
                    <option value="any">Any Component Type</option>
                    <option value="title">All Titles / Headings</option>
                    <option value="text">All Text Layers</option>
                    <option value="button">All Buttons</option>
                    <option value="input">All Inputs</option>
                    <option value="card">All Cards</option>
                  </select>
                  <select
                    value={scope}
                    onChange={(e) => setScope(e.target.value as 'project' | 'page' | 'selected')}
                    className="px-2.5 py-2 rounded-lg bg-[#070B16] border border-[#24325C] text-xs text-cyan-200 outline-none"
                  >
                    <option value="project">Entire Project (All Pages)</option>
                    <option value="page">Current Page Only</option>
                    <option value="selected">Selected Component Only</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  <input
                    type="number"
                    value={fontSize}
                    onChange={(e) => setFontSize(e.target.value)}
                    placeholder="Font px"
                    className="px-2.5 py-1.5 rounded-lg bg-[#070B16] border border-[#24325C] text-xs text-white placeholder:text-slate-500 outline-none"
                  />
                  <input
                    type="number"
                    value={fontSizeDelta}
                    onChange={(e) => setFontSizeDelta(e.target.value)}
                    placeholder="Font +/-"
                    className="px-2.5 py-1.5 rounded-lg bg-[#070B16] border border-[#24325C] text-xs text-white placeholder:text-slate-500 outline-none"
                  />
                  <input
                    type="number"
                    step="0.05"
                    value={scaleFactor}
                    onChange={(e) => setScaleFactor(e.target.value)}
                    placeholder="Scale 0.85"
                    className="px-2.5 py-1.5 rounded-lg bg-[#070B16] border border-[#24325C] text-xs text-white placeholder:text-slate-500 outline-none"
                  />
                  <input
                    value={textColor}
                    onChange={(e) => setTextColor(e.target.value)}
                    placeholder="Text #hex"
                    className="px-2.5 py-1.5 rounded-lg bg-[#070B16] border border-[#24325C] text-xs text-white placeholder:text-slate-500 outline-none"
                  />
                  <input
                    value={fillColor}
                    onChange={(e) => setFillColor(e.target.value)}
                    placeholder="Fill #hex"
                    className="px-2.5 py-1.5 rounded-lg bg-[#070B16] border border-[#24325C] text-xs text-white placeholder:text-slate-500 outline-none"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleApplyBulkStyle}
                  className="w-full py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/45 text-xs font-bold text-cyan-200 transition-colors"
                >
                  Apply Uniform Update Now
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
