import React, { useState } from 'react';
import { Laptop, Loader2, Smartphone, Sparkles, Tablet, Wand2, X } from 'lucide-react';
import { DeviceType } from '../types/design';
import { generateAISite } from '../utils/aiClient';

interface AIWebsiteGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSiteGenerated: (generatedData: unknown) => void;
  aiHistory: { prompt: string; summary: string; time: string }[];
}

const PRESET_PROMPTS = [
  'Create a modern e-commerce website with storefront product cards, cart summary, and express checkout',
  'Create a SaaS analytics dashboard with KPI chart, team activity table, and account settings',
  'Create a dark-mode creative design agency portfolio with hero showcase and project inquiry page',
  'Create a mobile fintech wallet app with login, balance dashboard, and transfer confirmation screen',
];

export const AIWebsiteGeneratorModal: React.FC<AIWebsiteGeneratorModalProps> = ({
  isOpen,
  onClose,
  onSiteGenerated,
  aiHistory,
}) => {
  const [prompt, setPrompt] = useState('');
  const [device, setDevice] = useState<DeviceType>('mobile');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setError('');
    setLoading(true);
    try {
      const data = await generateAISite(prompt.trim(), device);
      onSiteGenerated(data);
      setPrompt('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate website');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-6">
      <div className="w-full max-w-2xl rounded-2xl bg-[#0D1222] border border-[#242F54] shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-violet-600 to-cyan-500 flex items-center justify-center text-white">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">AI Multi-Frame Website & App Generator</h2>
              <p className="text-xs text-slate-400">
                Generates fully editable frames, components, and connected prototype flows.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 overflow-y-auto">
          {/* Device Target */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-300">Target Device Breakpoint</label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'mobile', label: 'Mobile (390×844)', Icon: Smartphone },
                  { id: 'tablet', label: 'Tablet (768×980)', Icon: Tablet },
                  { id: 'laptop', label: 'Desktop (1160×760)', Icon: Laptop },
                ] as const
              ).map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setDevice(id)}
                  className={`py-2.5 px-3 rounded-xl border text-xs font-medium flex items-center justify-center gap-2 transition-colors ${
                    device === id
                      ? 'bg-violet-600/25 border-violet-500 text-white'
                      : 'bg-[#12182D] border-[#1F2947] text-slate-400 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Prompt Input */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-300">Describe the Website or App</label>
            <textarea
              rows={4}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g. Create a luxury fitness booking app with onboarding screen, class schedule dashboard, and trainer profile connected via buttons..."
              className="w-full p-3.5 rounded-xl bg-[#080B14] border border-[#232E52] focus:border-violet-500 text-sm text-white placeholder:text-slate-500 outline-none resize-none"
            />
          </div>

          {/* Quick Prompt Starters */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-400">Starter Prompts</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {PRESET_PROMPTS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPrompt(p)}
                  className="text-left p-2.5 rounded-xl bg-[#11172A] hover:bg-[#17203B] border border-[#1E2744] text-xs text-slate-300 hover:text-white transition-colors"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs text-rose-200">
              {error}
            </div>
          )}

          {/* Recent AI Action History */}
          {aiHistory.length > 0 && (
            <div className="space-y-2 pt-3 border-t border-white/10">
              <div className="text-xs font-semibold text-slate-400">Recent AI Canvas Actions</div>
              <div className="space-y-1.5 max-h-32 overflow-y-auto">
                {aiHistory.slice(0, 6).map((item, idx) => (
                  <div
                    key={idx}
                    className="px-3 py-2 rounded-lg bg-[#11172A] border border-white/5 text-xs flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <span className="text-violet-300 font-medium">“{item.prompt}”</span>
                      <span className="text-slate-400"> — {item.summary}</span>
                    </div>
                    <span className="text-[10px] font-mono text-slate-500 shrink-0">{item.time}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-white/10 bg-[#090D18] flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-medium text-slate-300"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={loading || !prompt.trim()}
            onClick={handleGenerate}
            className="px-5 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 hover:brightness-110 text-white text-xs font-bold flex items-center gap-2 disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
            <span>{loading ? 'Generating Multi-Frame Design...' : 'Generate Editable Screens'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
