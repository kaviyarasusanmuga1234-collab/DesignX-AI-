import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Disc3,
  ExternalLink,
  Music,
  Pause,
  Play,
  Plus,
  Search,
  Square,
  Trash2,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import { DesignElement, ElementSoundBinding, MusicTrackPreset, SoundPreset, SoundTriggerType } from '../types/design';
import {
  addCustomSoundFile,
  deleteCustomSound,
  getAllSounds,
  SOUND_CATEGORIES_GENERAL,
  SOUND_CATEGORIES_SOCIAL,
} from '../data/soundLibrary1000';
import {
  MUSIC_GENRE_CATEGORIES,
  OPEN_LICENSE_AUDIO_SOURCES,
  SOCIAL_AUDIO_CATEGORIES,
  UNIQUE_MUSIC_CATALOG,
} from '../data/uniqueMusicCatalog';
import { soundSynthEngine } from '../utils/soundSynthEngine';
import { musicComposerEngine } from '../utils/musicComposerEngine';

interface SoundsLibraryPanelProps {
  selectedElement?: DesignElement | null;
  onBindSound: (binding: ElementSoundBinding) => void;
  onUpdateSoundBindings?: (bindings: ElementSoundBinding[]) => void;
  onNotify: (msg: string) => void;
}

const TRIGGERS: SoundTriggerType[] = [
  'onClick',
  'onHover',
  'onMouseEnter',
  'onMouseLeave',
  'onPageLoad',
  'onAnimStart',
  'onAnimEnd',
];

const WaveformCanvas: React.FC<{ bars: number[]; playing: boolean; trimStart: number; trimEnd: number }> = ({
  bars,
  playing,
  trimStart,
  trimEnd,
}) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    const barW = w / bars.length;
    bars.forEach((amp, i) => {
      const frac = i / bars.length;
      const inTrim = frac >= trimStart && frac <= trimEnd;
      const bh = Math.max(3, amp * (h - 6));
      const y = (h - bh) / 2;
      ctx.fillStyle = inTrim
        ? playing
          ? `hsl(${165 + i * 2}, 90%, 60%)`
          : '#34d399'
        : 'rgba(148,163,184,0.28)';
      ctx.fillRect(i * barW + 1, y, Math.max(1.5, barW - 2), bh);
    });
  }, [bars, playing, trimStart, trimEnd]);

  return <canvas ref={ref} width={220} height={36} className="w-full h-9 rounded bg-black/35 border border-white/10" />;
};

export const SoundsLibraryPanel: React.FC<SoundsLibraryPanelProps> = ({
  selectedElement,
  onBindSound,
  onUpdateSoundBindings,
  onNotify,
}) => {
  const [libraryTab, setLibraryTab] = useState<'music' | 'sfx' | 'social' | 'cc0' | 'custom'>('music');
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [showLimit, setShowLimit] = useState(40);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [selectedMusic, setSelectedMusic] = useState<MusicTrackPreset>(UNIQUE_MUSIC_CATALOG[0]);
  const [volume, setVolume] = useState(0.75);
  const [speed, setSpeed] = useState(1.0);
  const [pitch, setPitch] = useState(0);
  const [fadeIn, setFadeIn] = useState(0.08);
  const [fadeOut, setFadeOut] = useState(0.25);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(1);
  const [loop, setLoop] = useState(false);
  const [trigger, setTrigger] = useState<SoundTriggerType>('onClick');
  const [refreshTick, setRefreshTick] = useState(0);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const allSounds = useMemo(() => getAllSounds(), [refreshTick]);
  const categories =
    libraryTab === 'music'
      ? ['All', ...MUSIC_GENRE_CATEGORIES, ...SOCIAL_AUDIO_CATEGORIES]
      : libraryTab === 'social'
      ? SOUND_CATEGORIES_SOCIAL
      : SOUND_CATEGORIES_GENERAL;

  const filteredMusic = useMemo(() => {
    const q = search.trim().toLowerCase();
    return UNIQUE_MUSIC_CATALOG.filter((t) => {
      if (category !== 'All' && t.category !== category) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.tags.some((tg) => tg.includes(q))
      );
    });
  }, [category, search]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allSounds.filter((s) => {
      if (s.library !== libraryTab) return false;
      if (libraryTab !== 'custom' && category !== 'All' && s.category !== category) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        s.tags.some((t) => t.includes(q))
      );
    });
  }, [allSounds, libraryTab, category, search]);

  const visibleItems = filtered.slice(0, showLimit);
  const activeBindings = selectedElement?.animation?.soundBindings || [];
  const waveformBars = useMemo(() => musicComposerEngine.computeWaveformBars(selectedMusic, 48), [selectedMusic]);

  const stopAll = () => {
    soundSynthEngine.stop();
    musicComposerEngine.stop();
    setPlayingId(null);
  };

  const handlePlayMusic = (track: MusicTrackPreset) => {
    setSelectedMusic(track);
    if (playingId === track.id) {
      stopAll();
      return;
    }
    soundSynthEngine.stop();
    setPlayingId(track.id);
    musicComposerEngine.playTrack(
      track,
      { volume, speed, pitchShiftSemitones: pitch, fadeIn, fadeOut, trimStart, trimEnd, loop },
      () => setPlayingId((cur) => (cur === track.id ? null : cur))
    );
  };

  const handlePlay = (preset: SoundPreset) => {
    if (playingId === preset.id) {
      stopAll();
      return;
    }
    musicComposerEngine.stop();
    setPlayingId(preset.id);
    soundSynthEngine.playPreset(preset, { volume, playbackRate: speed, fadeIn, fadeOut, loop });
    if (!loop) {
      window.setTimeout(() => {
        setPlayingId((cur) => (cur === preset.id ? null : cur));
      }, Math.max(220, (preset.duration / speed) * 1000 + 120));
    }
  };

  const makeBinding = (preset: SoundPreset): ElementSoundBinding => ({
    id: `snd_bind_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    soundId: preset.id,
    name: preset.name,
    trigger,
    volume,
    playbackRate: speed,
    fadeIn,
    fadeOut,
    loop,
    duration: preset.duration,
    customAudioUrl: preset.customAudioUrl,
  });

  const makeMusicBinding = (track: MusicTrackPreset): ElementSoundBinding => ({
    id: `mus_bind_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    soundId: track.id,
    name: `${track.name} (${track.bpm} BPM)`,
    trigger,
    volume,
    playbackRate: speed,
    fadeIn,
    fadeOut,
    loop,
    duration: track.duration,
  });

  const handleImportAudio = async (files: FileList | null) => {
    if (!files || !files.length) return;
    let added = 0;
    for (const file of Array.from(files)) {
      if (!file.type.startsWith('audio/') && !/\.(mp3|wav|ogg|m4a|aac)$/i.test(file.name)) continue;
      if (file.size > 4 * 1024 * 1024) {
        onNotify(`${file.name} exceeds 4MB browser storage limit.`);
        continue;
      }
      const dataUrl = await new Promise<string>((resolve) => {
        const r = new FileReader();
        r.onload = () => resolve(String(r.result || ''));
        r.readAsDataURL(file);
      });
      if (dataUrl) {
        addCustomSoundFile(file.name, dataUrl);
        added += 1;
      }
    }
    if (added > 0) {
      setRefreshTick((t) => t + 1);
      setLibraryTab('custom');
      onNotify(`Imported ${added} custom audio file${added > 1 ? 's' : ''}!`);
    }
    if (fileRef.current) fileRef.current.value = '';
  };

  return (
    <div className="flex flex-col h-full min-h-0 overflow-hidden text-xs text-slate-200">
      {/* Compact Sticky Header & Tabs */}
      <div className="px-3 pt-2.5 pb-2 border-b border-white/10 space-y-2 shrink-0 bg-[#0B0F1C]">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5 font-bold text-white text-xs">
              <Music className="w-3.5 h-3.5 text-emerald-300" />
              Music & Sound FX Studio
            </div>
            <div className="text-[10px] text-slate-400">
              {UNIQUE_MUSIC_CATALOG.length} unique tracks · {allSounds.length.toLocaleString()}+ SFX
            </div>
          </div>
          <input
            ref={fileRef}
            type="file"
            multiple
            accept="audio/*,.mp3,.wav,.ogg,.m4a"
            className="hidden"
            onChange={(e) => void handleImportAudio(e.target.files)}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="px-2 py-1 rounded-lg bg-emerald-600/30 hover:bg-emerald-600/50 border border-emerald-400/40 text-emerald-200 text-[10px] font-semibold flex items-center gap-1 cursor-pointer"
          >
            <Upload className="w-3 h-3" />
            Import
          </button>
        </div>

        {/* Library Switcher */}
        <div className="grid grid-cols-5 gap-0.5 bg-black/30 p-0.5 rounded-lg border border-white/10">
          {[
            { id: 'music' as const, label: 'Music' },
            { id: 'sfx' as const, label: 'SFX' },
            { id: 'social' as const, label: 'Social' },
            { id: 'cc0' as const, label: 'CC0' },
            { id: 'custom' as const, label: 'Mine' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setLibraryTab(tab.id);
                setCategory('All');
                setShowLimit(40);
              }}
              className={`py-1 rounded-md text-[9.5px] font-bold transition-colors cursor-pointer ${
                libraryTab === tab.id ? 'bg-emerald-500/30 text-emerald-200' : 'text-slate-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Fully Scrollable Body (Waveform + Controls + Tracks) */}
      <div className="flex-1 min-h-0 overflow-y-auto">
      <div className="px-3 py-2 border-b border-white/10 space-y-2">

        {/* Waveform Preview for Selected Track */}
        {libraryTab === 'music' && (
          <div className="space-y-1 p-2 rounded-xl bg-slate-950/70 border border-emerald-500/20">
            <div className="flex items-center justify-between text-[10px]">
              <span className="font-semibold text-emerald-200 truncate">{selectedMusic.name}</span>
              <span className="font-mono text-[9px] text-slate-400 shrink-0">{selectedMusic.bpm} BPM</span>
            </div>
            <WaveformCanvas
              bars={waveformBars}
              playing={playingId === selectedMusic.id}
              trimStart={trimStart}
              trimEnd={trimEnd}
            />
            <div className="grid grid-cols-2 gap-1.5 text-[9px] text-slate-400">
              <label>
                Trim Start {Math.round(trimStart * 100)}%
                <input
                  type="range"
                  min={0}
                  max={0.7}
                  step={0.05}
                  value={trimStart}
                  onChange={(e) => setTrimStart(Math.min(Number(e.target.value), trimEnd - 0.15))}
                  className="w-full accent-emerald-400"
                />
              </label>
              <label>
                Trim End {Math.round(trimEnd * 100)}%
                <input
                  type="range"
                  min={0.3}
                  max={1}
                  step={0.05}
                  value={trimEnd}
                  onChange={(e) => setTrimEnd(Math.max(Number(e.target.value), trimStart + 0.15))}
                  className="w-full accent-emerald-400"
                />
              </label>
            </div>
          </div>
        )}

        {/* Search */}
        {libraryTab !== 'cc0' && (
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setShowLimit(40);
              }}
              placeholder={libraryTab === 'music' ? 'Search Cinematic, Synthwave, Piano, Gaming...' : 'Search click, whoosh, drop, bell...'}
              className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-white/6 border border-white/10 focus:border-emerald-400/50 text-[11px] text-white placeholder:text-slate-500 outline-none"
            />
          </div>
        )}

        {/* Categories */}
        {libraryTab !== 'custom' && libraryTab !== 'cc0' && (
          <div className="flex gap-1 overflow-x-auto pb-1 no-scrollbar">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategory(cat);
                  setShowLimit(40);
                }}
                className={`shrink-0 px-2 py-0.5 rounded text-[9.5px] font-semibold cursor-pointer ${
                  category === cat
                    ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/50'
                    : 'bg-white/5 text-slate-400 hover:text-white border border-transparent'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        {/* Playback Controls */}
        <div className="p-2 rounded-xl bg-white/[0.04] border border-white/10 space-y-1.5 text-[10px]">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1 text-slate-300">
              <Volume2 className="w-3 h-3 text-emerald-300" />
              Vol {Math.round(volume * 100)}%
            </span>
            <input
              type="range"
              min="0.1"
              max="1"
              step="0.05"
              value={volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              className="w-24 accent-emerald-400"
            />
            <button
              type="button"
              onClick={stopAll}
              className="p-1 rounded bg-white/10 hover:bg-rose-500/30 text-slate-300 cursor-pointer"
              title="Stop audio"
            >
              <Square className="w-2.5 h-2.5" />
            </button>
            <button
              type="button"
              onClick={() => soundSynthEngine.pause()}
              className="p-1 rounded bg-white/10 hover:bg-white/20 text-slate-300 cursor-pointer"
              title="Pause SFX"
            >
              <Pause className="w-2.5 h-2.5" />
            </button>
          </div>
          <div className="grid grid-cols-4 gap-1 items-center">
            <label className="text-[8.5px] text-slate-400">
              Spd {speed.toFixed(1)}×
              <input type="range" min="0.5" max="2" step="0.1" value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className="w-full accent-cyan-400" />
            </label>
            <label className="text-[8.5px] text-slate-400">
              Pitch {pitch > 0 ? `+${pitch}` : pitch}
              <input type="range" min="-12" max="12" step="1" value={pitch} onChange={(e) => setPitch(Number(e.target.value))} className="w-full accent-pink-400" />
            </label>
            <label className="text-[8.5px] text-slate-400">
              In {fadeIn}s
              <input type="range" min="0" max="1" step="0.05" value={fadeIn} onChange={(e) => setFadeIn(Number(e.target.value))} className="w-full accent-violet-400" />
            </label>
            <label className="text-[8.5px] text-slate-400">
              Out {fadeOut}s
              <input type="range" min="0" max="1" step="0.05" value={fadeOut} onChange={(e) => setFadeOut(Number(e.target.value))} className="w-full accent-violet-400" />
            </label>
          </div>
          <div className="flex items-center justify-between gap-1.5">
            <select
              value={trigger}
              onChange={(e) => setTrigger(e.target.value as SoundTriggerType)}
              className="flex-1 bg-[#080D1C] border border-white/12 rounded px-1.5 py-0.5 text-[10px] text-white"
            >
              {TRIGGERS.map((t) => (
                <option key={t} value={t}>
                  Trigger: {t}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setLoop((v) => !v)}
              className={`px-2 py-0.5 rounded text-[9.5px] font-bold cursor-pointer ${
                loop ? 'bg-emerald-500/30 text-emerald-200 border border-emerald-400/50' : 'bg-white/6 text-slate-400 border border-white/10'
              }`}
            >
              Loop {loop ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>
      </div>

      {/* Active Sound Bindings on Selected Element */}
      {selectedElement && activeBindings.length > 0 && onUpdateSoundBindings && (
        <div className="px-3 py-2 border-b border-white/10 bg-emerald-950/20 space-y-1">
          <div className="flex items-center justify-between text-[10px] font-semibold text-emerald-200">
            <span>Bound to {selectedElement.name} ({activeBindings.length})</span>
            <button
              type="button"
              onClick={() => onUpdateSoundBindings([])}
              className="text-rose-300 hover:underline cursor-pointer"
            >
              Clear
            </button>
          </div>
          {activeBindings.map((b) => (
            <div key={b.id} className="flex items-center justify-between gap-1 px-2 py-1 rounded bg-white/6 text-[10px]">
              <button
                type="button"
                onClick={() => {
                  const track = UNIQUE_MUSIC_CATALOG.find((t) => t.id === b.soundId);
                  if (track) musicComposerEngine.playTrack(track, { volume: b.volume, speed: b.playbackRate, fadeIn: b.fadeIn, fadeOut: b.fadeOut, loop: b.loop });
                  else soundSynthEngine.playBinding(b);
                }}
                className="truncate text-left flex-1 hover:text-emerald-200 cursor-pointer"
              >
                🔊 {b.name} · <span className="text-emerald-300">{b.trigger}</span>
              </button>
              <button
                type="button"
                onClick={() => onUpdateSoundBindings(activeBindings.filter((x) => x.id !== b.id))}
                className="text-slate-400 hover:text-rose-300 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* List Body */}
      <div className="p-2.5 space-y-1.5">
        {libraryTab === 'music' ? (
          filteredMusic.map((track) => {
            const isPlaying = playingId === track.id;
            const isSel = selectedMusic.id === track.id;
            return (
              <div
                key={track.id}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData('application/designx-sound', JSON.stringify(makeMusicBinding(track)));
                  e.dataTransfer.effectAllowed = 'copy';
                }}
                onClick={() => setSelectedMusic(track)}
                className={`p-2 rounded-xl border transition-all cursor-grab active:cursor-grabbing ${
                  isPlaying
                    ? 'bg-emerald-500/20 border-emerald-400/60'
                    : isSel
                    ? 'bg-white/[0.06] border-cyan-500/40'
                    : 'bg-white/[0.03] hover:bg-white/[0.07] border-white/8'
                }`}
              >
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handlePlayMusic(track);
                    }}
                    className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 cursor-pointer ${
                      isPlaying ? 'bg-rose-500/30 text-rose-200' : 'bg-emerald-500/25 hover:bg-emerald-500/45 text-emerald-200'
                    }`}
                  >
                    {isPlaying ? <Square className="w-3 h-3" /> : <Play className="w-3 h-3 ml-0.5" />}
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10.5px] font-bold text-white truncate">{track.name}</span>
                    </div>
                    <div className="text-[9px] text-slate-400 flex items-center gap-1.5">
                      <span className="text-emerald-300 font-semibold">{track.category}</span>
                      <span>· {track.bpm} BPM</span>
                      <span>· {track.duration}s</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onBindSound(makeMusicBinding(track));
                      onNotify(`Assigned music "${track.name}" (${trigger})`);
                    }}
                    title="Attach music track to selected element"
                    className="p-1 rounded bg-white/8 hover:bg-cyan-500/30 text-cyan-200 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
                <p className="text-[9px] text-slate-400 mt-1 line-clamp-1">{track.description}</p>
              </div>
            );
          })
        ) : libraryTab === 'cc0' ? (
          <div className="space-y-2">
            <div className="p-2.5 rounded-xl bg-cyan-950/30 border border-cyan-500/30 text-[10px] text-cyan-100 leading-relaxed">
              <div className="font-bold flex items-center gap-1.5 mb-1">
                <Disc3 className="w-3.5 h-3.5 text-cyan-300" />
                Open-Source & CC0 Audio Discovery
              </div>
              Download royalty-free CC0 / Public Domain / CC-BY audio legally from the verified portals below, then click <strong>Import</strong> to load them into your timeline with full attribution.
            </div>
            {OPEN_LICENSE_AUDIO_SOURCES.map((src) => (
              <div key={src.id} className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-white">{src.name}</span>
                  <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    {src.license}
                  </span>
                </div>
                <p className="text-[9.5px] text-slate-400">{src.attributionNote}</p>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[9px] text-slate-500">{src.genres.join(' · ')}</span>
                  <a
                    href={src.portalUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[9.5px] font-semibold text-cyan-300 hover:text-cyan-200"
                  >
                    Browse <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        ) : visibleItems.length === 0 ? (
          <div className="text-center py-8 text-slate-400 text-[11px]">
            {libraryTab === 'custom'
              ? 'No imported audio yet. Click Import to add MP3/WAV/OGG files.'
              : `No sounds match "${search}".`}
          </div>
        ) : (
          visibleItems.map((preset) => {
            const isPlaying = playingId === preset.id;
            return (
              <div
                key={preset.id}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData('application/designx-sound', JSON.stringify(makeBinding(preset)));
                  e.dataTransfer.effectAllowed = 'copy';
                }}
                className={`flex items-center gap-2 px-2 py-1.5 rounded-lg border transition-all cursor-grab active:cursor-grabbing ${
                  isPlaying
                    ? 'bg-emerald-500/20 border-emerald-400/50'
                    : 'bg-white/[0.03] hover:bg-white/[0.08] border-white/8'
                }`}
              >
                <button
                  type="button"
                  onClick={() => handlePlay(preset)}
                  className="w-6 h-6 rounded-full bg-emerald-500/25 hover:bg-emerald-500/45 text-emerald-200 flex items-center justify-center shrink-0 cursor-pointer"
                  title={isPlaying ? 'Stop' : 'Preview sound'}
                >
                  {isPlaying ? <Square className="w-2.5 h-2.5" /> : <Play className="w-2.5 h-2.5 ml-0.5" />}
                </button>
                <div className="flex-1 min-w-0">
                  <div className="text-[10.5px] font-semibold text-white truncate">{preset.name}</div>
                  <div className="text-[9px] text-slate-400 truncate">
                    {preset.category} · {preset.duration}s
                  </div>
                </div>
                {preset.library === 'custom' && (
                  <button
                    type="button"
                    onClick={() => {
                      deleteCustomSound(preset.id);
                      setRefreshTick((t) => t + 1);
                    }}
                    className="text-slate-500 hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onBindSound(makeBinding(preset));
                    onNotify(`Assigned "${preset.name}" (${trigger})`);
                  }}
                  title={`Assign to selected element (${trigger})`}
                  className="p-1 rounded bg-white/8 hover:bg-cyan-500/30 text-cyan-200 cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>
            );
          })
        )}

        {libraryTab !== 'music' && libraryTab !== 'cc0' && filtered.length > showLimit && (
          <button
            type="button"
            onClick={() => setShowLimit((s) => s + 48)}
            className="w-full mt-2 py-2 rounded-xl bg-white/8 hover:bg-white/14 border border-white/12 text-[11px] font-semibold text-emerald-200 cursor-pointer"
          >
            Load More ({filtered.length - showLimit} remaining)
          </button>
        )}
      </div>
      </div>
    </div>
  );
};

