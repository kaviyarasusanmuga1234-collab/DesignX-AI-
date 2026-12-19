import React, { useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Image as ImageIcon,
  Palette,
  RotateCcw,
  Search,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import { DesignElement } from '../types/design';
import {
  applyCodeOverrides,
  CodeComponentOverrides,
  extractCodeTextSlots,
  hasCodeAvatarImage,
  readCodeOverrides,
  setCodeAvatarImage,
  updateCodeTextSlot,
} from '../utils/socialCodeEditor';
import { getAllFontEntries, loadFontSafely, recordRecentFont } from '../data/fontsCatalog500';

interface SocialComponentEditorProps {
  frameId: string;
  element: DesignElement;
  onUpdateElement: (
    frameId: string,
    elementId: string,
    patch: Partial<DesignElement>,
    recordHistory?: boolean
  ) => void;
  onNotify?: (msg: string) => void;
  compact?: boolean;
}

export const SocialComponentEditor: React.FC<SocialComponentEditorProps> = ({
  frameId,
  element,
  onUpdateElement,
  onNotify,
  compact = false,
}) => {
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const [fontQuery, setFontQuery] = useState('');

  const codeHtml = element.props.codeHtml || '';
  const codeCss = element.props.codeCss || '';

  const textSlots = useMemo(() => extractCodeTextSlots(codeHtml), [codeHtml]);
  const overrides = useMemo(() => readCodeOverrides(codeCss), [codeCss]);
  const hasAvatar = useMemo(() => hasCodeAvatarImage(codeHtml), [codeHtml]);
  const allFonts = useMemo(() => getAllFontEntries(), []);

  const filteredFonts = useMemo(() => {
    const q = fontQuery.trim().toLowerCase();
    if (!q) return allFonts.slice(0, 220);
    return allFonts
      .filter((f) => f.family.toLowerCase().includes(q) || f.category.toLowerCase().includes(q))
      .slice(0, 220);
  }, [allFonts, fontQuery]);

  const patchProps = (nextHtml: string, nextCss: string, commit = true) => {
    onUpdateElement(
      frameId,
      element.id,
      {
        props: {
          ...element.props,
          codeHtml: nextHtml,
          codeCss: nextCss,
        },
      },
      commit
    );
  };

  const updateOverride = (patch: Partial<CodeComponentOverrides>) => {
    const nextCss = applyCodeOverrides(codeCss, patch);
    patchProps(codeHtml, nextCss, true);
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      if (!dataUrl) return;
      const nextHtml = setCodeAvatarImage(codeHtml, dataUrl);
      patchProps(nextHtml, codeCss, true);
      onNotify?.('Updated profile image!');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const colorFields: Array<{
    key: keyof CodeComponentOverrides;
    label: string;
    fallback: string;
  }> = [
    { key: 'bgColor', label: 'Card BG', fallback: '#0f172a' },
    { key: 'borderColor', label: 'Border', fallback: '#6366f1' },
    { key: 'accentColor', label: 'Button BG', fallback: '#ec4899' },
    { key: 'btnTextColor', label: 'Btn Text', fallback: '#ffffff' },
    { key: 'textColor', label: 'Heading', fallback: '#f8fafc' },
    { key: 'subColor', label: 'Sub / Bio', fallback: '#94a3b8' },
    { key: 'pillBg', label: 'Badge BG', fallback: '#1e293b' },
    { key: 'pillText', label: 'Badge Txt', fallback: '#22d3ee' },
  ];

  return (
    <div className={`rounded-xl bg-[#090F22] border border-cyan-500/30 space-y-2.5 ${compact ? 'p-2' : 'p-2.5'}`}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Palette className="w-3.5 h-3.5 text-cyan-300" />
          <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-200">
            Social / Card Live Editor
          </span>
        </div>
        <button
          type="button"
          title="Reset color/font/alignment overrides"
          onClick={() => {
            const cleaned = codeCss.replace(/\s*\/\* __DX_OVERRIDES_START__ \*\/[\s\S]*?\/\* __DX_OVERRIDES_END__ \*\/\s*/g, '\n').trim();
            patchProps(codeHtml, cleaned, true);
            onNotify?.('Reset component colors & font');
          }}
          className="px-1.5 py-0.5 rounded bg-white/8 hover:bg-rose-500/25 text-[9px] text-slate-300 hover:text-rose-200 flex items-center gap-1 cursor-pointer"
        >
          <RotateCcw className="w-2.5 h-2.5" />
          Reset
        </button>
      </div>

      {/* Profile Image Upload */}
      <input
        ref={avatarInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleAvatarUpload}
      />
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => avatarInputRef.current?.click()}
          className="flex-1 py-1.5 px-2 rounded-lg bg-gradient-to-r from-pink-500/25 to-violet-600/25 hover:from-pink-500/40 hover:to-violet-600/40 border border-pink-400/40 text-[10px] font-bold text-pink-100 flex items-center justify-center gap-1.5 cursor-pointer"
        >
          {hasAvatar ? <ImageIcon className="w-3 h-3" /> : <Upload className="w-3 h-3" />}
          <span>{hasAvatar ? 'Change Profile Image' : 'Upload Profile Image'}</span>
        </button>
        {hasAvatar && (
          <button
            type="button"
            title="Remove profile image"
            onClick={() => {
              const nextHtml = setCodeAvatarImage(codeHtml, null);
              patchProps(nextHtml, codeCss, true);
              onNotify?.('Removed profile image');
            }}
            className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 border border-rose-400/30 text-rose-200 cursor-pointer"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        )}
      </div>

      {/* Text Alignment */}
      <div className="flex items-center justify-between gap-1.5">
        <span className="text-[9.5px] font-semibold text-slate-300">Align Text</span>
        <div className="flex items-center gap-1">
          {([
            ['left', AlignLeft],
            ['center', AlignCenter],
            ['right', AlignRight],
          ] as const).map(([al, Icon]) => (
            <button
              key={al}
              type="button"
              onClick={() => updateOverride({ textAlign: al })}
              className={`p-1.5 rounded-md border cursor-pointer transition ${
                overrides.textAlign === al
                  ? 'bg-cyan-500/30 border-cyan-400 text-white'
                  : 'bg-[#060A15] border-white/10 text-slate-400 hover:text-white'
              }`}
              title={`Align ${al}`}
            >
              <Icon className="w-3 h-3" />
            </button>
          ))}
        </div>
      </div>

      {/* Colors Grid (Card BG, Border, Button BG, Btn Text, Heading, Sub, Badges) */}
      <div className="space-y-1">
        <span className="text-[9px] font-bold uppercase tracking-wider text-violet-300">
          Component Colors
        </span>
        <div className="grid grid-cols-4 gap-1">
          {colorFields.map((cf) => {
            const val = (overrides[cf.key] as string) || cf.fallback;
            return (
              <label
                key={cf.key}
                className="flex flex-col items-center gap-0.5 p-1 rounded-md bg-[#060A15] border border-white/10 hover:border-cyan-400/50 cursor-pointer"
                title={cf.label}
              >
                <input
                  type="color"
                  value={val.startsWith('#') ? val.slice(0, 7) : cf.fallback}
                  onChange={(e) => updateOverride({ [cf.key]: e.target.value })}
                  className="w-6 h-4 rounded border-0 bg-transparent cursor-pointer"
                />
                <span className="text-[7.5px] text-slate-300 truncate max-w-full">{cf.label}</span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Quick Accent Palette */}
      <div className="flex items-center gap-1">
        {['#EC4899', '#8B5CF6', '#22D3EE', '#10B981', '#F59E0B', '#EF4444', '#0F172A', '#FFFFFF'].map((hex) => (
          <button
            key={hex}
            type="button"
            onClick={() => updateOverride({ accentColor: hex })}
            style={{ background: hex }}
            title={`Set Button/Accent ${hex}`}
            className="flex-1 h-4 rounded border border-white/25 hover:scale-110 transition-transform cursor-pointer"
          />
        ))}
      </div>

      {/* Font Family (876+ fonts) */}
      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <span className="text-[9px] font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1">
            <Type className="w-2.5 h-2.5" />
            Font ({allFonts.length}+)
          </span>
        </div>
        <div className="relative">
          <Search className="w-2.5 h-2.5 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2" />
          <input
            value={fontQuery}
            onChange={(e) => setFontQuery(e.target.value)}
            placeholder="Search fonts..."
            className="w-full pl-6 pr-2 py-1 rounded-md bg-[#060A15] border border-[#232F54] text-[10px] text-white placeholder:text-slate-500 outline-none focus:border-cyan-400"
          />
        </div>
        <select
          value={overrides.fontFamily || 'Plus Jakarta Sans'}
          onChange={(e) => {
            const fam = e.target.value;
            loadFontSafely(fam);
            recordRecentFont(fam);
            updateOverride({ fontFamily: fam });
          }}
          className="w-full px-2 py-1 rounded-md bg-[#060A15] border border-[#232F54] text-[10px] text-white outline-none focus:border-cyan-400"
        >
          {filteredFonts.map((f) => (
            <option key={`${f.category}_${f.family}`} value={f.family}>
              {f.family}
            </option>
          ))}
        </select>
      </div>

      {/* Editable Text, Names, Counts, Likes, Posts, Buttons */}
      {textSlots.length > 0 && (
        <div className="space-y-1 pt-1 border-t border-white/10">
          <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-300">
            Edit Text, Name &amp; Counts ({textSlots.length})
          </span>
          <div className={`space-y-1 overflow-y-auto pr-0.5 ${compact ? 'max-h-40' : 'max-h-60'}`}>
            {textSlots.map((slot) => (
              <div key={slot.index} className="space-y-0.5">
                <div className="text-[8px] font-semibold text-slate-400">{slot.label}</div>
                <input
                  value={slot.value}
                  onChange={(e) => {
                    const nextHtml = updateCodeTextSlot(codeHtml, slot.index, e.target.value);
                    patchProps(nextHtml, codeCss, true);
                  }}
                  className="w-full px-2 py-1 rounded-md bg-[#060A15] border border-[#232F54] focus:border-emerald-400 text-[10px] text-white outline-none"
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
