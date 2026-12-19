import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Code2,
  Compass,
  Film,
  FolderOpen,
  Image as ImageIcon,
  Keyboard,
  Layers,
  LayoutTemplate,
  Mic,
  MousePointerClick,
  Search,
  Sparkles,
  X,
} from 'lucide-react';

interface UserGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const GUIDE_SECTIONS = [
  {
    id: 'settings-ollama',
    title: 'Settings Hub: Login, Profile, MCP, Manual, Gemini & Offline Ollama Voice',
    Icon: Sparkles,
    points: [
      'Click the Settings gear button in the top-right header to access Profile & Google Login, MCP Server connections, the full User Manual, and the AI Engine switcher.',
      'Choose between Gemini AI (server-side protected) or Ollama Local (100% offline on your PC). Click "Connect Ollama" to auto-detect locally installed models.',
      'If Ollama is not installed, click the Download Ollama link, install it, and click "Re-detect & Connect". When Ollama is active, the built-in Offline Local Voice Assistant communicates in Tamil or English completely offline.',
    ],
  },
  {
    id: 'drag-drop',
    title: 'Universal Drag & Drop (Colors, Glow, Animations, Sounds & OS Images)',
    Icon: MousePointerClick,
    points: [
      'Drag any color swatch or gradient from Elements → Colors directly onto a canvas element (shapes update Shape Color; boxes update Background Color).',
      'Drag any Live Glow or Visual Effect card directly onto an element for instant live lighting and shadow updates.',
      'Drag images directly from your computer desktop/folder (PNG, JPG, WEBP, SVG) onto the canvas to insert them — or drop directly onto an existing image element to replace it.',
    ],
  },
  {
    id: 'animations-1000',
    title: '1,050+ Animations Library, Multi-Animation & Hold-2s-Fade',
    Icon: Film,
    points: [
      'Open the Animate tab in the left rail to browse 1,050+ GPU animations across Rotation (120+), Merging & Transform (120+), Opacity & Visibility (160+), Movement & Slide (250+), Advanced FX (200+), Hover & 3D (100+), and Text Reveal (100+).',
      'Stack multiple animations simultaneously on any element by clicking or dragging several presets onto it.',
      'Right-click any animation preset (or active layer) to customize Duration, Delay, Hold & Fade (e.g., stay visible 2 seconds then smoothly fade out), Speed, Direction, Repeat, Infinite Loop, Easing, Rotation, Scale, and Opacity.',
      'Click Import in the Animate panel to import custom CSS @keyframes, JSON, Lottie JSON, or SVG animation presets.',
    ],
  },
  {
    id: 'sounds-1000',
    title: '1,040+ Sound FX & Social Media Sound Library + External Import',
    Icon: Layers,
    points: [
      'Open the Sounds tab in the left rail for 520 General SFX (UI Click, Button, Hover, Notification, Transition, Gaming, Tech, Cinematic, Futuristic, Nature, Ambient) plus 520 Social Media-inspired synthesized SFX (Reels, Story Flip, Like Chime, Bass Drops, Shutter, Glitch Cuts).',
      'Use Play, Pause, Stop, Volume, Speed, Fade In/Out, Loop, and Trigger selectors (onClick, onHover, onMouseEnter, onMouseLeave, onPageLoad, onAnimStart, onAnimEnd).',
      'Drag any sound onto a canvas element to bind it — in Live Preview mode, clicking or hovering plays the assigned sound! Import custom MP3/WAV/OGG files anytime.',
    ],
  },
  {
    id: 'bg-glow-image',
    title: 'Right-Click Background Glow, Inner Glow & Image Cutout Filters',
    Icon: ImageIcon,
    points: [
      'Right-click any canvas element and click "BG Glow" to control Background Glow Color, Blur/Power, Spread, Opacity, Position X/Y, Animated Pulse, and Inner Glow live.',
      'Shapes strictly separate Shape Color from Box Background Color, with dedicated Thickness, Opacity, Live RGB Glow, Outline Glow, and Flip H/V controls.',
      'Right-clicking an Image element unlocks Brightness, Contrast, and 1-click "Remove White BG" cutout blending.',
    ],
  },
  {
    id: 'mic-quick-chat',
    title: 'Mic Right-Click Quick Chat (+ Upload) & Dynamic AI Website Generator',
    Icon: Mic,
    points: [
      'Right-click the glowing Mic orb and select "Keyboard / AI Chat Assistant" to open a floating chat popup.',
      'Press the + button inside the chat popup to upload Images, Videos, Audio, HTML, CSS, JS, JSON, SVG, or documents.',
      'Ask for custom themed websites (e.g., "Create a Spider-Man theme e-commerce website", "Iron Man theme store", "Natural theme e-commerce website", Cyberpunk, Space, Luxury, Ocean) to generate brand-new responsive HTML/CSS/JS with custom SVG art, product search, cart drawer, login modal, and checkout.',
    ],
  },
  {
    id: 'voice',
    title: 'Draggable Jarvis Live Voice Orb (Online Gemini & Offline Ollama)',
    Icon: Mic,
    points: [
      'Drag and drop the glowing Jarvis microphone orb anywhere across the UI — its position saves automatically; tap it anytime to speak live in English or Tamil (zero captions).',
      'While Jarvis builds your design or custom animation, the orb displays a spinning loader ring and returns to the mic icon the moment the result lands on canvas.',
      'Ask Jarvis for custom animations & FX (e.g. "3 second dot morphing into button", "360 rotating image"), responsive reflow to Desktop/Mobile, or selected-component edits.',
    ],
  },
  {
    id: 'qr-live',
    title: 'Deployed-Feel Live QR Share & Single/Multi-Page Scroll Websites',
    Icon: Sparkles,
    points: [
      'Click the QR Code button to generate a scannable QR & live link that opens ONLY your active screen edge-to-edge on mobile like a real deployed website (zero studio chrome).',
      'Toggle any frame between Single Page and Multi Page right in the frame header, and use the side Scroll Up / Scroll Down / + Section (+520px) buttons to build long scrollable e-commerce or landing pages.',
      'Auto-Live Sync pushes your canvas edits in real time to every connected phone and browser automatically.',
    ],
  },
  {
    id: 'security-find',
    title: 'Security Dashboard, Password Hashing & Universal Find/Replace',
    Icon: Layers,
    points: [
      'Click the Security Shield button in the top toolbar to view your live Security Score, enable salted password hashing & XSS/CSP headers in 1 click, or run AI Full Security Upgrade.',
      'Importing a React or HTML folder automatically scans for code bugs & security issues with a 1-click "AI Fix Glitches & Secure Redesign" button.',
      'Press Ctrl/⌘ + H (or open the Find & Replace tab inside Quick Search, or ask Jarvis Voice) to find and replace text across the active frame, page, or entire project.',
    ],
  },
  {
    id: 'rightclick',
    title: 'Glowing Link Lines, Movable HUD Panels & Right-Click Studio',
    Icon: MousePointerClick,
    points: [
      'Click any prototype connection link line to illuminate it with a glowing animated beam and highlight both the LINK SOURCE element and LINK TARGET frame.',
      'Drag the grip handle on ANY floating canvas toolbar (Device Bar, Auto-Layout, Grid/Snap, Canvas Map, Zoom, or Timeline Drawer) to place it wherever you want; double-click a handle or click Reset Layout to restore.',
      'Right-click ANY text, element, or frame background for 22 Google Fonts, Text Shadows, AI Animation & FX, Isolated Per-Component Undo/Redo, and Background Images/Videos.',
    ],
  },
  {
    id: 'autolayout',
    title: 'Pro Stagger Presets, Entrance Timeline & Vector SVG Export',
    Icon: Film,
    points: [
      'Click the bottom-right Timeline button to apply 1-click Professional Stagger Presets (Hero Cascade, Cinematic Fade, Elastic Pop, Side Sweep, Ambient Float, Dot → Morph, Orbital Spin) and Page Transitions.',
      'Click the Vector SVG icon in the top toolbar (or Frame header / right-click) to export the selected frame as a crisp high-resolution scalable vector SVG file.',
      'Hold Shift + Click to multi-select elements inside a frame and align them with Auto-Stack, Smart 2-Column Grid, or Center Align.',
    ],
  },
  {
    id: 'mcp-url',
    title: 'MCP Server (Claude / ChatGPT / Gemini) & URL Reverse-Engineer',
    Icon: LayoutTemplate,
    points: [
      'Click the Plug icon in the top toolbar to copy ready-to-use MCP Server configs for Claude Code, ChatGPT, Gemini CLI, and Antigravity.',
      'Click the Globe icon to reverse-engineer any public website URL into editable frames sized to your selected device, or totally redesign native/imported pages.',
    ],
  },
  {
    id: 'import',
    title: 'React & HTML Folder Import + Security Scanner',
    Icon: FolderOpen,
    points: [
      'Click the Folder Import icon in the top bar to import an entire React or HTML project folder, scan for glitches & security vulnerabilities, auto-fix with AI, simulate live, and convert to editable canvas layers.',
    ],
  },
  {
    id: 'media-bg',
    title: 'Element Background Images, Video, Audio & Links',
    Icon: ImageIcon,
    points: [
      'Any component (Login button, Card, Navbar, Shape, etc.) supports custom Background Image, Background Video, Background Audio, Overlay Scrim Opacity, and Clickable Link URLs.',
      'In Live Preview and Live QR Shared View, clicking linked elements opens the URL and clicking audio elements plays/pauses sound.',
    ],
  },
  {
    id: 'workspace',
    title: 'Collapsible Panels, Search, Pages & Minimap',
    Icon: Compass,
    points: [
      'Click the Search icon (Ctrl/⌘ + K) to search any component, shape, or template or use inline Find & Replace; click × on any page tab or inside Projects to delete individual pages.',
      'Use the movable Canvas Map to navigate large multi-frame projects and toggle Left/Right sidebars (Ctrl/⌘ + B / I) for a full-screen tablet/desktop canvas.',
    ],
  },
  {
    id: 'code',
    title: 'Code Studio, Background AI & Cloud SQL Sync',
    Icon: Code2,
    points: [
      'Open Code Studio (Ctrl/⌘ + E) to inspect, live-preview, AI-fix, and 1-click download React (.tsx), standalone HTML (.html), or a full React project ZIP with built-in security helpers.',
      'AI Text Detector, Claude AI Coder, UI/UX Pro Max, Editable Layered SVGs, Web Research, Document Analysis, Audio Transcription, Screen Generator, and Llamafile + VibeVoice run automatically in the background whenever you ask via Voice, Terminal, or Right-Click AI.',
      'Sign in with Google to save and sync your projects, pages, and notes securely to Cloud SQL PostgreSQL.',
    ],
  },
  {
    id: 'shortcuts',
    title: 'Complete Keyboard Shortcuts',
    Icon: Keyboard,
    points: [
      'Ctrl/⌘ + H (or Ctrl/⌘ + Shift + F): Open Universal Find & Replace across Frame, Page, or All Pages.',
      'Ctrl + Alt (or Reflow button): Open the Responsive Viewport Converter HUD to switch your design to Mobile, Tablet, Laptop, or Desktop.',
      'Ctrl + Alt + M / T / L / D (or 1 / 2 / 3 / 4): Instantly convert your entire project to Mobile, Tablet, Laptop, or Desktop.',
      'Ctrl/⌘ + Z / Ctrl/⌘ + Shift + Z: Global Project Undo / Redo (for single-component Undo/Redo, right-click that component).',
      'Ctrl/⌘ + C / V / X / D: Copy, Paste, Cut, and Duplicate the selected element.',
      'Ctrl/⌘ + K: Open Compact Tool Search & Quick Find/Replace · Ctrl/⌘ + S: Save project.',
      'Ctrl/⌘ + P: Toggle Live Prototype Preview · Ctrl/⌘ + E: Open Code Export Studio.',
      'Ctrl/⌘ + B / Ctrl/⌘ + I: Toggle Left Sidebar / Right Inspector panel.',
      'Ctrl/⌘ + + / − / 0: Zoom In, Zoom Out, and Reset Zoom to 100%.',
      'Arrow Keys / Shift + Arrow: Nudge selected element by 1px or 10px · Delete: Delete selected layer.',
    ],
  },
];

export const UserGuideModal: React.FC<UserGuideModalProps> = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return GUIDE_SECTIONS;
    return GUIDE_SECTIONS.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.points.some((p) => p.toLowerCase().includes(q))
    );
  }, [query]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-4xl max-h-[86vh] rounded-2xl bg-[#0B1020] border border-[#243056] shadow-[0_32px_90px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-white/10 bg-[#0E1529] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center text-cyan-300">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">DesignX · User Guide &amp; Shortcuts</h2>
              <p className="text-[11px] text-slate-400">
                Complete guide to DesignX Jarvis voice design, live React Build preview, MCP server, URL reverse-engineering &amp; shortcuts
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 border-b border-white/10 bg-[#0A0F1D]">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search guide topics or shortcuts (e.g. voice, react, folder, right-click, ctrl+c, background)..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#11172A] border border-[#232F54] text-xs text-white placeholder:text-slate-500 outline-none focus:border-violet-500"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filtered.map(({ id, title, Icon, points }) => (
            <div
              key={id}
              className={`p-4 rounded-2xl bg-[#10162B] border border-white/8 space-y-2.5 ${
                id === 'shortcuts' ? 'md:col-span-2 border-cyan-500/25 bg-[#0F1730]' : ''
              }`}
            >
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-violet-600/20 border border-violet-500/35 flex items-center justify-center text-violet-300 shrink-0">
                  <Icon className="w-3.5 h-3.5" />
                </div>
                <h3 className="text-xs font-bold text-white">{title}</h3>
              </div>
              <ul
                className={`space-y-1.5 text-[11px] text-slate-300 leading-relaxed list-disc pl-4 ${
                  id === 'shortcuts' ? 'grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1.5 space-y-0' : ''
                }`}
              >
                {points.map((pt, idx) => (
                  <li key={idx}>{pt}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
