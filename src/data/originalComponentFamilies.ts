import { DesignElement } from '../types/design';
import { createDefaultStyle } from './presets';

export interface OriginalComponentEntry {
  id: string;
  family: 'creative-studio' | 'dev-pro' | 'animation-pro';
  familyLabel: string;
  name: string;
  description: string;
  badge: string;
  width: number;
  height: number;
  accentColor: string;
  buildElement: () => DesignElement;
}

function makeCodeWidget(
  id: string,
  family: OriginalComponentEntry['family'],
  name: string,
  width: number,
  height: number,
  html: string,
  css: string,
  js = ''
): DesignElement {
  return {
    id: `${id}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    type: 'code-element',
    name,
    x: 36,
    y: 36,
    width,
    height,
    rotation: 0,
    opacity: 1,
    visible: true,
    locked: false,
    zIndex: 20,
    style: {
      ...createDefaultStyle(),
      fillType: 'none',
      backgroundColor: 'transparent',
      borderWidth: 0,
      borderRadius: 14,
    },
    props: {
      kitSource: family,
      codeTitle: name,
      codeKind: 'html',
      codeHtml: html,
      codeCss: css,
      codeJs: js,
    },
    animation: { entrance: 'fadeIn', hover: 'none', duration: 0.35, delay: 0, easing: 'ease-out', iterationCount: '1' },
  };
}

export const ORIGINAL_COMPONENT_FAMILIES: OriginalComponentEntry[] = [
  // === A. CREATIVE DESIGN COMPONENTS ===
  {
    id: 'cd-floating-toolbar',
    family: 'creative-studio',
    familyLabel: 'Creative Design',
    name: 'Floating Tool Panel',
    description: 'Studio tool dock with active selection indicator',
    badge: 'TOOL',
    width: 300,
    height: 76,
    accentColor: '#ec4899',
    buildElement: () =>
      makeCodeWidget(
        'cd-ft',
        'creative-studio',
        'Floating Tool Panel',
        300,
        76,
        `<div class="bar"><button class="on">Select</button><button>Brush</button><button>Mask</button><button>Crop</button><button>FX</button></div>`,
        `body{margin:0;display:flex;align-items:center;justify-content:center;height:100vh;font-family:system-ui}.bar{display:flex;gap:6px;padding:8px;border-radius:99px;background:rgba(15,23,42,.92);border:1px solid #ec489966;box-shadow:0 12px 32px rgba(0,0,0,.5)}button{border:0;background:transparent;color:#cbd5e1;padding:7px 12px;border-radius:99px;font-size:12px;font-weight:600;cursor:pointer}.on{background:linear-gradient(90deg,#ec4899,#8b5cf6);color:#fff}`
      ),
  },
  {
    id: 'cd-asset-card',
    family: 'creative-studio',
    familyLabel: 'Creative Design',
    name: 'Visual Asset Card',
    description: 'Gallery preview card with resolution & tag metadata',
    badge: 'ASSET',
    width: 240,
    height: 210,
    accentColor: '#f43f5e',
    buildElement: () =>
      makeCodeWidget(
        'cd-ac',
        'creative-studio',
        'Visual Asset Card',
        240,
        210,
        `<div class="c"><div class="thumb"><span>4K PNG</span></div><div class="meta"><b>Aurora Glass Pack</b><small>2400 × 1600 · Vector</small></div></div>`,
        `body{margin:0;display:flex;align-items:center;justify-content:center;height:100vh;font-family:system-ui}.c{width:92%;border-radius:16px;overflow:hidden;background:#0f172a;border:1px solid #f43f5e55;color:#fff}.thumb{height:120px;background:linear-gradient(135deg,#f43f5e,#a855f7,#06b6d4);padding:10px}.thumb span{font-size:9px;font-weight:800;padding:3px 7px;border-radius:6px;background:rgba(0,0,0,.55)}.meta{padding:10px 12px;display:flex;flex-direction:column;gap:2px}b{font-size:13px}small{font-size:10px;color:#94a3b8}`
      ),
  },
  {
    id: 'cd-collage-ctrl',
    family: 'creative-studio',
    familyLabel: 'Creative Design',
    name: 'Collage Controls',
    description: 'Interactive gap, corner radius & frame filter control bar',
    badge: 'COLLAGE',
    width: 280,
    height: 170,
    accentColor: '#f59e0b',
    buildElement: () =>
      makeCodeWidget(
        'cd-cc',
        'creative-studio',
        'Collage Controls',
        280,
        170,
        `<div class="p"><b>COLLAGE TUNER</b><label>Gap <input type="range" value="8" max="24"></label><label>Radius <input type="range" value="14" max="48"></label><label>Shadow <input type="range" value="12" max="32"></label></div>`,
        `body{margin:0;display:flex;align-items:center;justify-content:center;height:100vh;font-family:system-ui}.p{width:92%;padding:14px;border-radius:14px;background:#111827;border:1px solid #f59e0b55;color:#f8fafc;display:flex;flex-direction:column;gap:9px}b{font-size:10px;letter-spacing:1.4px;color:#fbbf24}label{display:flex;justify-content:space-between;align-items:center;font-size:11px;color:#cbd5e1}input{width:130px;accent-color:#f59e0b}`
      ),
  },
  {
    id: 'cd-layer-panel',
    family: 'creative-studio',
    familyLabel: 'Creative Design',
    name: 'Layer Panel Widget',
    description: 'Compact Photoshop/Figma-inspired layer hierarchy card',
    badge: 'LAYER',
    width: 250,
    height: 190,
    accentColor: '#fb7185',
    buildElement: () =>
      makeCodeWidget(
        'cd-lp',
        'creative-studio',
        'Layer Panel Widget',
        250,
        190,
        `<div class="lp"><div class="hd">LAYERS <span>+</span></div><div class="r on">◆ Hero Glow Frame</div><div class="r">T Display Headline</div><div class="r">▣ Product Collage</div><div class="r">○ Ambient Gradient</div></div>`,
        `body{margin:0;display:flex;align-items:center;justify-content:center;height:100vh;font-family:system-ui}.lp{width:92%;border-radius:14px;background:#0f172a;border:1px solid #334155;overflow:hidden;color:#e2e8f0}.hd{padding:8px 12px;font-size:10px;font-weight:800;letter-spacing:1.2px;color:#94a3b8;display:flex;justify-content:space-between;border-bottom:1px solid #1e293b}.r{padding:8px 12px;font-size:11.5px;border-bottom:1px solid #1e293b44}.on{background:#ec489926;color:#f9a8d4;font-weight:600}`
      ),
  },
  {
    id: 'cd-color-ramp',
    family: 'creative-studio',
    familyLabel: 'Creative Design',
    name: 'Color Management Card',
    description: 'Interactive brand palette ramp with hex swatches',
    badge: 'COLOR',
    width: 290,
    height: 130,
    accentColor: '#a855f7',
    buildElement: () =>
      makeCodeWidget(
        'cd-cr',
        'creative-studio',
        'Color Management Card',
        290,
        130,
        `<div class="cr"><b>BRAND SWATCHES</b><div class="sw"><i style="background:#06b6d4"></i><i style="background:#3b82f6"></i><i style="background:#8b5cf6"></i><i style="background:#ec4899"></i><i style="background:#f59e0b"></i></div><small>#06B6D4 · #3B82F6 · #8B5CF6 · #EC4899</small></div>`,
        `body{margin:0;display:flex;align-items:center;justify-content:center;height:100vh;font-family:system-ui}.cr{width:92%;padding:14px;border-radius:14px;background:#0f172a;border:1px solid #8b5cf655;color:#fff}b{font-size:10px;letter-spacing:1.4px;color:#c4b5fd}.sw{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin:10px 0}.sw i{height:38px;border-radius:8px;display:block}small{font-size:9.5px;color:#94a3b8;font-family:monospace}`
      ),
  },

  // === B. PROFESSIONAL DEVELOPMENT COMPONENTS ===
  {
    id: 'dp-code-editor',
    family: 'dev-pro',
    familyLabel: 'Pro Dev Tools',
    name: 'Code Editor Card',
    description: 'Syntax-styled TSX/HTML snippet card with window chrome',
    badge: 'CODE',
    width: 340,
    height: 195,
    accentColor: '#22d3ee',
    buildElement: () =>
      makeCodeWidget(
        'dp-ce',
        'dev-pro',
        'Code Editor Card',
        340,
        195,
        `<div class="ed"><div class="top"><i></i><i></i><i></i><span>Hero.tsx</span></div><pre><span class="k">export const</span> <span class="f">Hero</span> = () =&gt; (\n  &lt;<span class="t">section</span> className=<span class="s">"glow"</span>&gt;\n    &lt;<span class="t">h1</span>&gt;DesignX Studio&lt;/<span class="t">h1</span>&gt;\n  &lt;/<span class="t">section</span>&gt;\n);</pre></div>`,
        `body{margin:0;display:flex;align-items:center;justify-content:center;height:100vh;font-family:monospace}.ed{width:94%;border-radius:14px;background:#020617;border:1px solid #0ea5e955;overflow:hidden;color:#e2e8f0}.top{display:flex;align-items:center;gap:6px;padding:8px 12px;background:#0f172a;border-bottom:1px solid #1e293b}.top i{width:9px;height:9px;border-radius:99px;background:#ef4444;display:block}.top i:nth-child(2){background:#f59e0b}.top i:nth-child(3){background:#10b981}.top span{margin-left:8px;font-size:10.5px;color:#94a3b8}pre{margin:0;padding:12px;font-size:11.5px;line-height:1.55}.k{color:#c084fc}.f{color:#38bdf8}.t{color:#f472b6}.s{color:#34d399}`
      ),
  },
  {
    id: 'dp-console',
    family: 'dev-pro',
    familyLabel: 'Pro Dev Tools',
    name: 'Developer Console',
    description: 'Live terminal log panel with status tags',
    badge: 'LOG',
    width: 340,
    height: 165,
    accentColor: '#10b981',
    buildElement: () =>
      makeCodeWidget(
        'dp-con',
        'dev-pro',
        'Developer Console',
        340,
        165,
        `<div class="con"><div class="h">CONSOLE · LIVE</div><div class="ok">[OK] Vite bundle built in 148ms</div><div class="in">[INFO] MCP server connected (4 tools)</div><div class="wn">[SYNC] Canvas → index.html synced</div></div>`,
        `body{margin:0;display:flex;align-items:center;justify-content:center;height:100vh;font-family:monospace}.con{width:94%;padding:12px;border-radius:12px;background:#030712;border:1px solid #10b98155;font-size:11px;display:flex;flex-direction:column;gap:6px}.h{font-size:9px;color:#64748b;letter-spacing:1.4px;border-bottom:1px solid #1e293b;padding-bottom:4px}.ok{color:#34d399}.in{color:#38bdf8}.wn{color:#fbbf24}`
      ),
  },
  {
    id: 'dp-api-config',
    family: 'dev-pro',
    familyLabel: 'Pro Dev Tools',
    name: 'API Config Card',
    description: 'REST/Webhook endpoint configuration box',
    badge: 'API',
    width: 320,
    height: 160,
    accentColor: '#38bdf8',
    buildElement: () =>
      makeCodeWidget(
        'dp-api',
        'dev-pro',
        'API Config Card',
        320,
        160,
        `<div class="api"><div class="row"><span class="m">POST</span><code>/api/v1/render</code></div><div class="kv"><span>Timeout</span><b>15,000 ms</b></div><div class="kv"><span>Auth</span><b>Server Bearer</b></div><button>Send Test Ping</button></div>`,
        `body{margin:0;display:flex;align-items:center;justify-content:center;height:100vh;font-family:system-ui}.api{width:92%;padding:12px;border-radius:14px;background:#0f172a;border:1px solid #38bdf855;color:#e2e8f0;display:flex;flex-direction:column;gap:8px}.row{display:flex;align-items:center;gap:8px;background:#020617;padding:6px 8px;border-radius:8px}.m{font-size:9px;font-weight:800;padding:2px 6px;border-radius:4px;background:#10b98133;color:#34d399}code{font-size:11px;color:#7dd3fc}.kv{display:flex;justify-content:space-between;font-size:11px;color:#94a3b8}.kv b{color:#fff}button{padding:7px;border-radius:8px;border:0;background:#0284c7;color:#fff;font-weight:700;font-size:11px;cursor:pointer}`
      ),
  },
  {
    id: 'dp-mcp-widget',
    family: 'dev-pro',
    familyLabel: 'Pro Dev Tools',
    name: 'MCP Manager Widget',
    description: 'Compact connected MCP server tool status monitor',
    badge: 'MCP',
    width: 300,
    height: 155,
    accentColor: '#6366f1',
    buildElement: () =>
      makeCodeWidget(
        'dp-mcp',
        'dev-pro',
        'MCP Manager Widget',
        300,
        155,
        `<div class="mc"><div class="hd"><span>● MCP Connected</span><small>v1.2</small></div><div class="t">designx_ui_generator <b>ACTIVE</b></div><div class="t">theme_token_exporter <b>READY</b></div><div class="t">dom_ast_inspector <b>READY</b></div></div>`,
        `body{margin:0;display:flex;align-items:center;justify-content:center;height:100vh;font-family:system-ui}.mc{width:92%;padding:12px;border-radius:14px;background:#0f172a;border:1px solid #6366f166;color:#e2e8f0;display:flex;flex-direction:column;gap:7px}.hd{display:flex;justify-content:space-between;font-size:11px;font-weight:700;color:#34d399}.hd small{color:#94a3b8}.t{display:flex;justify-content:space-between;font-size:10.5px;padding:6px 8px;border-radius:8px;background:#1e293b99;font-family:monospace}.t b{color:#818cf8;font-size:9px}`
      ),
  },
  {
    id: 'dp-file-tree',
    family: 'dev-pro',
    familyLabel: 'Pro Dev Tools',
    name: 'Project Explorer Card',
    description: 'Clean collapsible project source directory widget',
    badge: 'TREE',
    width: 260,
    height: 195,
    accentColor: '#0ea5e9',
    buildElement: () =>
      makeCodeWidget(
        'dp-ft',
        'dev-pro',
        'Project Explorer Card',
        260,
        195,
        `<div class="tr"><b>EXPLORER</b><div>▾ src/</div><div class="i">▸ components/</div><div class="i">▸ data/</div><div class="i on">◇ App.tsx</div><div class="i">◇ index.css</div></div>`,
        `body{margin:0;display:flex;align-items:center;justify-content:center;height:100vh;font-family:monospace}.tr{width:92%;padding:12px;border-radius:14px;background:#090d16;border:1px solid #334155;color:#cbd5e1;font-size:11.5px;display:flex;flex-direction:column;gap:6px}b{font-size:9px;letter-spacing:1.5px;color:#64748b}.i{padding-left:14px}.on{color:#38bdf8;font-weight:700}`
      ),
  },

  // === C. ADVANCED ANIMATION COMPONENTS ===
  {
    id: 'ap-timeline',
    family: 'animation-pro',
    familyLabel: 'Animation Pro',
    name: 'Animation Timeline Widget',
    description: 'Multi-track keyframe timeline bar with playhead',
    badge: 'TIME',
    width: 380,
    height: 145,
    accentColor: '#a855f7',
    buildElement: () =>
      makeCodeWidget(
        'ap-tl',
        'animation-pro',
        'Animation Timeline Widget',
        380,
        145,
        `<div class="tl"><div class="hd"><span>TIMELINE 00:02.4s</span><span>60 FPS</span></div><div class="tr"><em>Opacity</em><div class="bar b1">◆────────◆</div></div><div class="tr"><em>Scale</em><div class="bar b2">◆──────◆</div></div><div class="tr"><em>Glow</em><div class="bar b3">◆──────────◆</div></div></div>`,
        `body{margin:0;display:flex;align-items:center;justify-content:center;height:100vh;font-family:monospace}.tl{width:95%;padding:12px;border-radius:14px;background:#0b0719;border:1px solid #a855f766;color:#f5f3ff;display:flex;flex-direction:column;gap:8px}.hd{display:flex;justify-content:space-between;font-size:9.5px;color:#c4b5fd}.tr{display:flex;align-items:center;gap:8px;font-size:10px}em{width:50px;font-style:normal;color:#94a3b8}.bar{flex:1;padding:4px 8px;border-radius:6px;font-size:9px;text-align:center;color:#fff}.b1{background:linear-gradient(90deg,#7c3aed,#c084fc)}.b2{background:linear-gradient(90deg,#06b6d4,#3b82f6);margin-left:14%}.b3{background:linear-gradient(90deg,#ec4899,#f59e0b)}`
      ),
  },
  {
    id: 'ap-easing-curve',
    family: 'animation-pro',
    familyLabel: 'Animation Pro',
    name: 'Easing Curve Card',
    description: 'Cubic-bezier SVG curve visualizer widget',
    badge: 'EASE',
    width: 240,
    height: 195,
    accentColor: '#22d3ee',
    buildElement: () =>
      makeCodeWidget(
        'ap-ec',
        'animation-pro',
        'Easing Curve Card',
        240,
        195,
        `<div class="ec"><b>SPRING EASE-OUT</b><svg viewBox="0 0 120 80"><path d="M10 70 C 20 10, 50 10, 110 10" stroke="#22d3ee" stroke-width="3" fill="none"/><circle cx="20" cy="10" r="4" fill="#a855f7"/><circle cx="50" cy="10" r="4" fill="#ec4899"/></svg><small>cubic-bezier(0.16, 1, 0.3, 1)</small></div>`,
        `body{margin:0;display:flex;align-items:center;justify-content:center;height:100vh;font-family:monospace}.ec{width:92%;padding:12px;border-radius:14px;background:#090d16;border:1px solid #22d3ee55;color:#fff;text-align:center}b{font-size:10px;letter-spacing:1.2px;color:#67e8f9}svg{width:100%;height:96px;margin:8px 0;background:#020617;border-radius:8px}small{font-size:9.5px;color:#94a3b8}`
      ),
  },
  {
    id: 'ap-glow-editor',
    family: 'animation-pro',
    familyLabel: 'Animation Pro',
    name: 'Glow Editor Widget',
    description: 'Live neon glow & intensity tuner card',
    badge: 'GLOW',
    width: 280,
    height: 165,
    accentColor: '#f472b6',
    buildElement: () =>
      makeCodeWidget(
        'ap-ge',
        'animation-pro',
        'Glow Editor Widget',
        280,
        165,
        `<div class="ge"><div class="orb"></div><div class="ctrl"><b>LIVE GLOW</b><label>Blur <input type="range" value="24" max="60"></label><label>Spread <input type="range" value="8" max="24"></label></div></div>`,
        `body{margin:0;display:flex;align-items:center;justify-content:center;height:100vh;font-family:system-ui}.ge{width:92%;padding:14px;border-radius:16px;background:#090d16;border:1px solid #f472b666;display:flex;align-items:center;gap:14px;color:#fff}.orb{width:54px;height:54px;border-radius:99px;background:radial-gradient(circle,#fff,#22d3ee,#a855f7);box-shadow:0 0 28px #22d3ee,0 0 48px #a855f7;flex-shrink:0}.ctrl{flex:1;display:flex;flex-direction:column;gap:7px}b{font-size:10px;letter-spacing:1.4px;color:#f9a8d4}label{font-size:10px;display:flex;justify-content:space-between;align-items:center}input{width:100px;accent-color:#ec4899}`
      ),
  },
  {
    id: 'ap-particle-ctrl',
    family: 'animation-pro',
    familyLabel: 'Animation Pro',
    name: 'Particle Controls',
    description: 'Interactive particle density, speed & mode card',
    badge: 'FX',
    width: 280,
    height: 160,
    accentColor: '#c084fc',
    buildElement: () =>
      makeCodeWidget(
        'ap-pc',
        'animation-pro',
        'Particle Controls',
        280,
        160,
        `<div class="pc"><b>PARTICLE ENGINE</b><label>Density <input type="range" value="65" max="100"></label><label>Velocity <input type="range" value="40" max="100"></label><div class="chips"><span class="on">Spark</span><span>Rain</span><span>Orb</span></div></div>`,
        `body{margin:0;display:flex;align-items:center;justify-content:center;height:100vh;font-family:system-ui}.pc{width:92%;padding:14px;border-radius:14px;background:#110a24;border:1px solid #c084fc55;color:#fff;display:flex;flex-direction:column;gap:8px}b{font-size:10px;letter-spacing:1.3px;color:#d8b4fe}label{display:flex;justify-content:space-between;font-size:10.5px;color:#cbd5e1}input{width:130px;accent-color:#a855f7}.chips{display:flex;gap:6px}.chips span{font-size:10px;padding:3px 9px;border-radius:99px;background:#1e1b4b;color:#cbd5e1}.on{background:#9333ea!important;color:#fff!important;font-weight:700}`
      ),
  },
];
