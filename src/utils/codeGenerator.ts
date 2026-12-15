import JSZip from 'jszip';
import { DesignElement, DesignFrame, DesignPage, DesignProject, PrototypeConnection } from '../types/design';

function safeComponentName(name: string, fallback: string): string {
  const clean = name.replace(/[^a-zA-Z0-9]+/g, ' ').trim();
  if (!clean) return fallback;
  const pascal = clean
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join('');
  return /^[A-Z]/.test(pascal) ? pascal : `Screen${pascal}`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function computeBorderRadius(el: DesignElement): string {
  if (el.style.useIndividualRadius) {
    const { tl, tr, br, bl } = el.style.corners;
    return `${tl}px ${tr}px ${br}px ${bl}px`;
  }
  return `${el.style.borderRadius}px`;
}

function computeElementBackground(el: DesignElement): string {
  if (el.style.fillType === 'none') return 'transparent';
  if (el.style.fillType === 'linear-gradient' || el.style.fillType === 'radial-gradient') {
    return el.style.gradient;
  }
  return el.style.backgroundColor;
}

function computeElementBoxShadow(el: DesignElement): string {
  const parts: string[] = [];
  if (el.style.neumorphism) {
    parts.push('8px 8px 18px rgba(2, 6, 23, 0.72), -6px -6px 14px rgba(148, 163, 184, 0.08)');
  } else if (el.style.shadow && el.style.shadow !== 'none') {
    parts.push(el.style.shadow);
  }
  if (el.style.innerShadow && el.style.innerShadow !== 'none') {
    parts.push(el.style.innerShadow);
  }
  return parts.length ? parts.join(', ') : 'none';
}

function renderElementInnerHtml(el: DesignElement): string {
  const p = el.props;
  switch (el.type) {
    case 'text':
      return escapeHtml(p.text || 'Text');
    case 'button':
      return `<span>${escapeHtml(p.text || 'Button')}</span>`;
    case 'input':
      return `<input type="email" placeholder="${escapeHtml(p.placeholder || 'Enter text...')}" style="width:100%;height:100%;background:transparent;border:none;outline:none;color:inherit;font:inherit;" />`;
    case 'password':
      return `<input type="password" autocomplete="current-password" spellcheck="false" data-hash-protected="true" placeholder="${escapeHtml(p.placeholder || 'Password')}" style="width:100%;height:100%;background:transparent;border:none;outline:none;color:inherit;font:inherit;" />`;
    case 'searchbar':
      return `<input type="search" placeholder="${escapeHtml(p.placeholder || 'Search...')}" style="width:100%;height:100%;background:transparent;border:none;outline:none;color:inherit;font:inherit;" />`;
    case 'checkbox':
      return `<label style="display:flex;align-items:center;gap:8px;cursor:pointer;"><input type="checkbox" ${p.checked ? 'checked' : ''} /><span>${escapeHtml(p.text || 'Checkbox')}</span></label>`;
    case 'toggle':
      return `<div style="display:flex;align-items:center;justify-content:space-between;width:100%;"><span>${escapeHtml(p.text || 'Toggle')}</span><span style="width:38px;height:22px;border-radius:999px;background:${p.checked ? '#6D4AFF' : '#334155'};display:inline-block;"></span></div>`;
    case 'image':
      return p.imageSrc
        ? `<img src="${escapeHtml(p.imageSrc)}" alt="${escapeHtml(p.text || el.name)}" style="width:100%;height:100%;object-fit:cover;border-radius:inherit;" />`
        : `<span>${escapeHtml(p.text || 'Image')}</span>`;
    case 'svg':
      return p.svgMarkup || '';
    case 'navbar':
      return `<div style="display:flex;align-items:center;justify-content:space-between;width:100%;padding:0 16px;"><strong>${escapeHtml(p.text || 'Brand')}</strong><div style="display:flex;gap:16px;font-size:13px;opacity:0.85;">${(p.navLinks || []).map((l) => `<span>${escapeHtml(l)}</span>`).join('')}</div><button style="padding:6px 14px;border-radius:8px;border:none;background:#6D4AFF;color:#fff;font-weight:600;">${escapeHtml(p.ctaText || 'Start')}</button></div>`;
    case 'card':
      return `<div style="display:flex;flex-direction:column;gap:6px;"><strong style="font-size:15px;">${escapeHtml(p.text || 'Card Title')}</strong><p style="margin:0;font-size:12px;opacity:0.75;line-height:1.45;">${escapeHtml(p.subtitle || '')}</p></div>`;
    case 'pricing-card':
      return `<div style="display:flex;flex-direction:column;gap:10px;height:100%;justify-content:space-between;"><div><div style="font-size:16px;font-weight:700;">${escapeHtml(p.text || 'Pro')}</div><div style="font-size:32px;font-weight:800;margin-top:6px;">${escapeHtml(p.price || '$29')}<span style="font-size:13px;opacity:0.7;">${escapeHtml(p.period || '/mo')}</span></div><ul style="margin:12px 0 0;padding-left:16px;font-size:12px;opacity:0.85;">${(p.features || []).map((f) => `<li>${escapeHtml(f)}</li>`).join('')}</ul></div><button style="width:100%;padding:10px;border-radius:10px;border:none;background:linear-gradient(90deg,#6D4AFF,#22D3EE);color:#fff;font-weight:600;">${escapeHtml(p.ctaText || 'Choose Plan')}</button></div>`;
    case 'product-card':
      return `<div style="display:flex;flex-direction:column;gap:10px;height:100%;">${p.imageSrc ? `<img src="${escapeHtml(p.imageSrc)}" alt="${escapeHtml(p.text || '')}" style="width:100%;height:55%;object-fit:cover;border-radius:12px;" />` : ''}<div style="display:flex;justify-content:space-between;align-items:center;"><strong>${escapeHtml(p.text || 'Product')}</strong><strong style="color:#22D3EE;">${escapeHtml(p.price || '$99')}</strong></div><p style="margin:0;font-size:12px;opacity:0.72;">${escapeHtml(p.subtitle || '')}</p></div>`;
    case 'profile-card':
      return `<div style="display:flex;align-items:center;gap:14px;">${p.avatarSrc ? `<img src="${escapeHtml(p.avatarSrc)}" alt="${escapeHtml(p.text || '')}" style="width:52px;height:52px;border-radius:999px;object-fit:cover;" />` : ''}<div><strong style="display:block;font-size:15px;">${escapeHtml(p.text || 'Designer')}</strong><span style="font-size:12px;opacity:0.72;">${escapeHtml(p.subtitle || '')}</span></div></div>`;
    case 'chart':
      return `<div style="display:flex;flex-direction:column;justify-content:space-between;height:100%;"><div><div style="font-size:12px;opacity:0.7;">${escapeHtml(p.text || 'Metric')}</div><div style="display:flex;align-items:baseline;gap:10px;margin-top:4px;"><strong style="font-size:28px;">${escapeHtml(p.metricValue || '24')}</strong><span style="font-size:12px;color:#10B981;">${escapeHtml(p.metricDelta || '+12%')}</span></div></div><svg viewBox="0 0 260 64" style="width:100%;height:64px;"><path d="M0 54 C40 42, 70 46, 110 30 C150 18, 195 28, 260 6" fill="none" stroke="#22D3EE" stroke-width="3"/></svg></div>`;
    default:
      return escapeHtml(p.text || el.name);
  }
}

export function generateStandaloneHTML(page: DesignPage, projectName: string): string {
  const firstFrameId = page.frames[0]?.id || '';
  const connMap = new Map<string, PrototypeConnection>();
  for (const c of page.connections) {
    connMap.set(c.fromElementId, c);
  }

  const framesHtml = page.frames
    .map((frame, index) => {
      const bg =
        frame.backgroundType === 'gradient'
          ? frame.gradient
          : frame.backgroundType === 'image' && frame.backgroundImage
            ? `url('${frame.backgroundImage}') center/cover no-repeat`
            : frame.backgroundColor;

      const elementsHtml = [...frame.elements]
        .filter((e) => e.visible)
        .sort((a, b) => a.zIndex - b.zIndex)
        .map((el) => {
          const conn = connMap.get(el.id);
          const clickAttr = conn
            ? conn.action === 'back'
              ? ` onclick="dxGoBack()"`
              : ` onclick="dxNavigate('${conn.toFrameId}')"`
            : '';
          const cursor = conn || el.type === 'button' ? 'pointer' : 'default';
          const bgStyle = computeElementBackground(el);
          const shadow = computeElementBoxShadow(el);
          const animClass = el.animation.entrance !== 'none' ? ` dx-anim-${el.animation.entrance}` : '';
          const hoverClass = el.animation.hover !== 'none' ? ` dx-hover-${el.animation.hover}` : '';
          const isFlexCenter = el.type === 'button' || el.type === 'icon' || el.type === 'input' || el.type === 'password' || el.type === 'searchbar';
          const inlineStyle = [
            `position:absolute`,
            `left:${Math.round(el.x)}px`,
            `top:${Math.round(el.y)}px`,
            `width:${Math.round(el.width)}px`,
            `height:${Math.round(el.height)}px`,
            el.rotation ? `transform:rotate(${el.rotation}deg)` : '',
            `opacity:${el.opacity}`,
            `background:${bgStyle}`,
            `border:${el.style.borderWidth}px ${el.style.borderStyle} ${el.style.borderColor}`,
            `border-radius:${computeBorderRadius(el)}`,
            shadow !== 'none' ? `box-shadow:${shadow}` : '',
            el.style.glassmorphism || el.style.backdropBlur > 0
              ? `backdrop-filter:blur(${el.style.backdropBlur || 12}px)`
              : '',
            `padding:${el.style.padding}px`,
            `font-family:'${el.style.fontFamily}',sans-serif`,
            `font-size:${el.style.fontSize}px`,
            `font-weight:${el.style.fontWeight}`,
            `text-align:${el.style.textAlign}`,
            `line-height:${el.style.lineHeight}`,
            `color:${el.style.color}`,
            el.style.textShadow && el.style.textShadow !== 'none' ? `text-shadow:${el.style.textShadow}` : '',
            el.animation.customAnimationName
              ? `animation-name:${el.animation.customAnimationName};animation-duration:${el.animation.duration}s;animation-timing-function:${el.animation.easing};animation-delay:${el.animation.delay}s;animation-iteration-count:${el.animation.iterationCount};animation-fill-mode:both`
              : '',
            isFlexCenter ? `display:flex;align-items:center;justify-content:${el.style.textAlign === 'center' ? 'center' : 'flex-start'}` : '',
            `cursor:${cursor}`,
            `box-sizing:border-box`,
            `overflow:hidden`,
          ]
            .filter(Boolean)
            .join(';');

          return `      <div id="${el.id}" class="dx-el${animClass}${hoverClass}" style="${inlineStyle}"${clickAttr}>${renderElementInnerHtml(el)}</div>`;
        })
        .join('\n');

      return `    <section class="dx-frame ${index === 0 ? 'is-active' : ''}" data-frame-id="${frame.id}" style="width:${frame.width}px;height:${frame.height}px;border-radius:${frame.borderRadius}px;background:${bg};">
${elementsHtml}
    </section>`;
    })
    .join('\n\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="referrer" content="no-referrer" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'self' https: data: blob:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' https: data: blob:; script-src 'self' 'unsafe-inline';" />
  <title>${escapeHtml(projectName)} — ${escapeHtml(page.name)}</title>
  <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      background: #070A12;
      color: #F8FAFC;
      font-family: 'Plus Jakarta Sans', sans-serif;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: flex-start;
      padding: 0;
      overflow-x: hidden;
      overflow-y: auto;
    }
    .dx-frame {
      display: none;
      position: relative;
      overflow: hidden;
      border: 1px solid rgba(255,255,255,0.12);
      box-shadow: 0 32px 80px rgba(0,0,0,0.65);
    }
    .dx-frame.is-active { display: block; animation: dxFade 0.35s ease; }
    .dx-hover-lift { transition: transform 180ms ease; }
    .dx-hover-lift:hover { transform: translateY(-3px); }
    .dx-hover-scale { transition: transform 180ms ease; }
    .dx-hover-scale:hover { transform: scale(1.04); }
    .dx-hover-glow:hover { box-shadow: 0 0 24px rgba(109,74,255,0.5) !important; }
    @keyframes dxFade { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes dxSlideUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes dxDotMorph { 0% { clip-path: circle(7px at 50% 50%); transform: scale(0.28); opacity: 0.9; } 100% { clip-path: circle(150% at 50% 50%); transform: scale(1); opacity: 1; } }
    .dx-anim-fadeIn { animation: dxFade 0.55s ease both; }
    .dx-anim-slideUp { animation: dxSlideUp 0.55s cubic-bezier(0.16,1,0.3,1) both; }
    .dx-anim-dotMorph { animation: dxDotMorph 3s cubic-bezier(0.16,1,0.3,1) both; }
${page.frames
  .flatMap((f) => f.elements)
  .map((el) => el.animation.customKeyframesCss || '')
  .filter(Boolean)
  .join('\n')}
  </style>
</head>
<body>
${framesHtml}

  <script>
    const dxHistory = ['${firstFrameId}'];
    function dxNavigate(frameId) {
      const next = document.querySelector('[data-frame-id="' + frameId + '"]');
      if (!next) return;
      document.querySelectorAll('.dx-frame').forEach(f => f.classList.remove('is-active'));
      next.classList.add('is-active');
      dxHistory.push(frameId);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    function dxGoBack() {
      if (dxHistory.length <= 1) return;
      dxHistory.pop();
      const prev = dxHistory[dxHistory.length - 1];
      document.querySelectorAll('.dx-frame').forEach(f => f.classList.remove('is-active'));
      const target = document.querySelector('[data-frame-id="' + prev + '"]');
      if (target) target.classList.add('is-active');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    // Salted client-side SHA-256 password hashing helper for authentication forms
    async function dxHashPassword(plainText, salt) {
      const useSalt = salt || Array.from(crypto.getRandomValues(new Uint8Array(16))).map(b => b.toString(16).padStart(2, '0')).join('');
      const bytes = new TextEncoder().encode(useSalt + ':' + plainText);
      const digest = await crypto.subtle.digest('SHA-256', bytes);
      const hex = Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
      return { salt: useSalt, hash: hex };
    }
  </script>
</body>
</html>`;
}

export function generateCSSCode(page: DesignPage): string {
  const rules: string[] = [
    `/* DesignX AI — Generated Stylesheet for ${page.name} */`,
    `:root {`,
    `  --dx-bg: #070a12;`,
    `  --dx-accent: #6d4aff;`,
    `  --dx-cyan: #22d3ee;`,
    `}`,
    ``,
  ];

  for (const frame of page.frames) {
    const cls = safeComponentName(frame.name, 'Frame').toLowerCase();
    const bg = frame.backgroundType === 'gradient' ? frame.gradient : frame.backgroundColor;
    rules.push(`.frame-${cls} {`);
    rules.push(`  position: relative;`);
    rules.push(`  width: ${frame.width}px;`);
    rules.push(`  height: ${frame.height}px;`);
    rules.push(`  background: ${bg};`);
    rules.push(`  border-radius: ${frame.borderRadius}px;`);
    rules.push(`  overflow: ${frame.clipContent ? 'hidden' : 'visible'};`);
    rules.push(`}`);
    rules.push(``);

    for (const el of frame.elements) {
      const elCls = `${cls}-${safeComponentName(el.name, el.type).toLowerCase()}`;
      rules.push(`.${elCls} {`);
      rules.push(`  position: absolute;`);
      rules.push(`  left: ${Math.round(el.x)}px;`);
      rules.push(`  top: ${Math.round(el.y)}px;`);
      rules.push(`  width: ${Math.round(el.width)}px;`);
      rules.push(`  height: ${Math.round(el.height)}px;`);
      rules.push(`  background: ${computeElementBackground(el)};`);
      rules.push(`  border: ${el.style.borderWidth}px ${el.style.borderStyle} ${el.style.borderColor};`);
      rules.push(`  border-radius: ${computeBorderRadius(el)};`);
      rules.push(`  color: ${el.style.color};`);
      rules.push(`  font-family: '${el.style.fontFamily}', sans-serif;`);
      rules.push(`  font-size: ${el.style.fontSize}px;`);
      rules.push(`  font-weight: ${el.style.fontWeight};`);
      if (el.style.glassmorphism) {
        rules.push(`  backdrop-filter: blur(${el.style.backdropBlur || 12}px);`);
      }
      rules.push(`}`);
    }
    rules.push(``);
  }
  return rules.join('\n');
}

function buildUniqueFrameComponentNames(frames: DesignFrame[]): string[] {
  const used = new Set<string>();
  return frames.map((frame, i) => {
    const base = safeComponentName(frame.name, `Screen${i + 1}`);
    let candidate = base;
    let suffix = 2;
    while (used.has(candidate)) {
      candidate = `${base}${suffix++}`;
    }
    used.add(candidate);
    return candidate;
  });
}

export function generateReactComponentForFrame(
  frame: DesignFrame,
  connections: PrototypeConnection[],
  overrideComponentName?: string
): { componentName: string; code: string } {
  const componentName = overrideComponentName || safeComponentName(frame.name, 'DesignScreen');
  const frameConnections = connections.filter((c) => c.fromFrameId === frame.id);
  const connByEl = new Map(frameConnections.map((c) => [c.fromElementId, c]));

  const bg = frame.backgroundType === 'gradient' ? frame.gradient : frame.backgroundColor;

  const elementsJsx = [...frame.elements]
    .filter((e) => e.visible)
    .sort((a, b) => a.zIndex - b.zIndex)
    .map((el) => {
      const conn = connByEl.get(el.id);
      const onClickProp = conn
        ? conn.action === 'back'
          ? ` onClick={onBack}`
          : ` onClick={() => onNavigate('${conn.toFrameId}')}`
        : '';

      const styleObj: Record<string, string | number> = {
        left: Math.round(el.x),
        top: Math.round(el.y),
        width: Math.round(el.width),
        height: Math.round(el.height),
        background: computeElementBackground(el),
        border: `${el.style.borderWidth}px ${el.style.borderStyle} ${el.style.borderColor}`,
        borderRadius: computeBorderRadius(el),
        color: el.style.color,
        fontFamily: `'${el.style.fontFamily}', sans-serif`,
        fontSize: el.style.fontSize,
        fontWeight: el.style.fontWeight,
        textAlign: el.style.textAlign,
        padding: el.style.padding,
        opacity: el.opacity,
      };
      if (el.rotation) styleObj.transform = `rotate(${el.rotation}deg)`;
      if (el.style.glassmorphism) styleObj.backdropFilter = `blur(${el.style.backdropBlur || 12}px)`;

      const styleStr = JSON.stringify(styleObj);

      if (el.type === 'input' || el.type === 'password' || el.type === 'searchbar') {
        const inputType = el.type === 'password' ? 'password' : el.type === 'searchbar' ? 'search' : 'text';
        return `      <input
        type="${inputType}"
        placeholder=${JSON.stringify(el.props.placeholder || el.name)}
        className="absolute outline-none transition-all focus:ring-2 focus:ring-violet-500/50"
        style={${styleStr}}
      />`;
      }

      if (el.type === 'button') {
        return `      <button
        type="button"${onClickProp}
        className="absolute flex items-center justify-center cursor-pointer transition-transform hover:-translate-y-0.5 active:scale-[0.98]"
        style={${styleStr}}
      >
        ${escapeHtml(el.props.text || el.name)}
      </button>`;
      }

      if (el.type === 'image') {
        return `      <img
        src=${JSON.stringify(el.props.imageSrc || '')}
        alt=${JSON.stringify(el.props.text || el.name)}${onClickProp}
        className="absolute object-cover ${conn ? 'cursor-pointer' : ''}"
        style={${styleStr}}
      />`;
      }

      return `      <div${onClickProp}
        className="absolute overflow-hidden ${conn ? 'cursor-pointer' : ''}"
        style={${styleStr}}
      >
        ${escapeHtml(el.props.text || el.props.subtitle || el.name)}
      </div>`;
    })
    .join('\n');

  const code = `import React from 'react';

interface ${componentName}Props {
  onNavigate: (frameId: string) => void;
  onBack: () => void;
}

export const ${componentName}: React.FC<${componentName}Props> = ({ onNavigate, onBack }) => {
  return (
    <div
      className="relative overflow-hidden border border-white/10 shadow-2xl mx-auto"
      style={{
        width: ${frame.width},
        height: ${frame.height},
        borderRadius: ${frame.borderRadius},
        background: ${JSON.stringify(bg)},
      }}
    >
${elementsJsx}
    </div>
  );
};
`;

  return { componentName, code };
}

export function generateReactAppCode(page: DesignPage): string {
  const uniqueNames = buildUniqueFrameComponentNames(page.frames);
  const screenEntries = page.frames.map((frame, i) => ({
    id: frame.id,
    name: uniqueNames[i],
  }));

  const imports = screenEntries
    .map((s) => `import { ${s.name} } from './pages/${s.name}';`)
    .join('\n');

  const switchCases = screenEntries
    .map(
      (s) =>
        `      {activeFrame === '${s.id}' && <${s.name} onNavigate={navigateTo} onBack={goBack} />}`
    )
    .join('\n');

  return `import React, { useState } from 'react';
${imports}

export default function App() {
  const [history, setHistory] = useState<string[]>(['${screenEntries[0]?.id || ''}']);
  const activeFrame = history[history.length - 1];

  const navigateTo = (frameId: string) => {
    setHistory((prev) => [...prev, frameId]);
  };

  const goBack = () => {
    setHistory((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
  };

  return (
    <main className="min-h-screen bg-[#070A12] text-white flex flex-col items-center justify-center p-8 gap-6">
      <div className="flex items-center gap-2">
        ${screenEntries
          .map(
            (s) =>
              `<button onClick={() => setHistory(['${s.id}'])} className={\`px-3 py-1.5 rounded-lg text-xs font-medium \${activeFrame === '${s.id}' ? 'bg-violet-600 text-white' : 'bg-white/5 text-slate-300'}\`}>${s.name}</button>`
          )
          .join('\n        ')}
      </div>
${switchCases}
    </main>
  );
}
`;
}

function extractGradientSpec(grad: string): {
  kind: 'linear' | 'radial';
  angle: number;
  stops: { color: string; offset: string }[];
} | null {
  if (!grad || !grad.includes('gradient')) return null;
  const kind = grad.includes('radial-gradient') ? 'radial' : 'linear';
  const angleMatch = grad.match(/(-?\d+(?:\.\d+)?)deg/);
  const angle = angleMatch ? Number(angleMatch[1]) : 135;
  const colorMatches = grad.match(/#[0-9a-fA-F]{3,8}|rgba?\([^)]+\)/g);
  if (!colorMatches || colorMatches.length < 2) return null;
  const stops = colorMatches.map((color, idx) => ({
    color,
    offset: `${Math.round((idx / (colorMatches.length - 1)) * 100)}%`,
  }));
  return { kind, angle, stops };
}

function buildSvgGradientDef(
  id: string,
  spec: { kind: 'linear' | 'radial'; angle: number; stops: { color: string; offset: string }[] }
): string {
  const stopsXml = spec.stops
    .map((s) => `<stop offset="${s.offset}" stop-color="${s.color}" />`)
    .join('');
  if (spec.kind === 'radial') {
    return `<radialGradient id="${id}" cx="50%" cy="50%" r="65%">${stopsXml}</radialGradient>`;
  }
  const rad = ((spec.angle - 90) * Math.PI) / 180;
  const x2 = Math.round(50 + Math.cos(rad) * 50);
  const y2 = Math.round(50 + Math.sin(rad) * 50);
  const x1 = 100 - x2;
  const y1 = 100 - y2;
  return `<linearGradient id="${id}" x1="${x1}%" y1="${y1}%" x2="${x2}%" y2="${y2}%">${stopsXml}</linearGradient>`;
}

function wrapSvgLines(text: string, maxChars: number): string[] {
  const clean = text.trim();
  if (!clean) return [];
  const words = clean.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const candidate = line ? `${line} ${w}` : w;
    if (candidate.length <= maxChars || !line) {
      line = candidate;
    } else {
      lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 4);
}

function mapNormalizedPoints(
  pts: Array<[number, number]>,
  x: number,
  y: number,
  w: number,
  h: number
): string {
  return pts
    .map(([nx, ny]) => `${(x + (nx / 100) * w).toFixed(1)},${(y + (ny / 100) * h).toFixed(1)}`)
    .join(' ');
}

export function generateFrameSVG(frame: DesignFrame): string {
  const safeFrameId = frame.id.replace(/[^a-zA-Z0-9_-]/g, '_');
  const defs: string[] = [
    `<clipPath id="frame_clip_${safeFrameId}"><rect width="${frame.width}" height="${frame.height}" rx="${frame.borderRadius}" /></clipPath>`,
    `<filter id="dx_soft_shadow" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="8" stdDeviation="10" flood-color="#020617" flood-opacity="0.38" /></filter>`,
  ];

  let frameFill = frame.backgroundColor || '#0B1020';
  if (frame.backgroundType === 'gradient' && frame.gradient) {
    const parsed = extractGradientSpec(frame.gradient);
    if (parsed) {
      const gradId = `frame_grad_${safeFrameId}`;
      defs.push(buildSvgGradientDef(gradId, parsed));
      frameFill = `url(#${gradId})`;
    }
  }

  const elementsSvg = [...frame.elements]
    .filter((e) => e.visible)
    .sort((a, b) => a.zIndex - b.zIndex)
    .map((el, idx) => {
      const safeElId = el.id.replace(/[^a-zA-Z0-9_-]/g, '_');
      let fill = el.style.fillType === 'none' ? 'none' : el.style.backgroundColor;
      if (
        (el.style.fillType === 'linear-gradient' || el.style.fillType === 'radial-gradient') &&
        el.style.gradient
      ) {
        const parsed = extractGradientSpec(el.style.gradient);
        if (parsed) {
          const gId = `el_grad_${idx}_${safeElId}`;
          defs.push(buildSvgGradientDef(gId, parsed));
          fill = `url(#${gId})`;
        }
      }

      const stroke = el.style.borderWidth > 0 ? el.style.borderColor : 'none';
      const strokeDash =
        el.style.borderStyle === 'dashed'
          ? ' stroke-dasharray="6 4"'
          : el.style.borderStyle === 'dotted'
            ? ' stroke-dasharray="2 3"'
            : '';
      const hasShadow =
        (el.style.shadow && el.style.shadow !== 'none') || el.style.neumorphism;
      const filterAttr = hasShadow ? ' filter="url(#dx_soft_shadow)"' : '';

      const x = Math.round(el.x);
      const y = Math.round(el.y);
      const w = Math.round(el.width);
      const h = Math.round(el.height);
      const cx = x + w / 2;
      const cy = y + h / 2;
      const rot = el.rotation ? ` transform="rotate(${el.rotation} ${cx} ${cy})"` : '';

      // Vector geometric shapes
      if (el.type === 'circle' || el.type === 'oval') {
        return `  <ellipse cx="${cx}" cy="${cy}" rx="${w / 2}" ry="${h / 2}" fill="${fill}" stroke="${stroke}" stroke-width="${el.style.borderWidth}"${strokeDash}${filterAttr} opacity="${el.opacity}"${rot} />`;
      }
      if (el.type === 'triangle') {
        return `  <polygon points="${mapNormalizedPoints([[50, 6], [96, 94], [4, 94]], x, y, w, h)}" fill="${fill}" stroke="${stroke}" stroke-width="${el.style.borderWidth}"${filterAttr} opacity="${el.opacity}"${rot} />`;
      }
      if (el.type === 'diamond') {
        return `  <polygon points="${mapNormalizedPoints([[50, 4], [96, 50], [50, 96], [4, 50]], x, y, w, h)}" fill="${fill}" stroke="${stroke}" stroke-width="${el.style.borderWidth}"${filterAttr} opacity="${el.opacity}"${rot} />`;
      }
      if (el.type === 'pentagon') {
        return `  <polygon points="${mapNormalizedPoints([[50, 5], [95, 38], [78, 94], [22, 94], [5, 38]], x, y, w, h)}" fill="${fill}" stroke="${stroke}" stroke-width="${el.style.borderWidth}"${filterAttr} opacity="${el.opacity}"${rot} />`;
      }
      if (el.type === 'polygon') {
        return `  <polygon points="${mapNormalizedPoints([[50, 4], [94, 28], [94, 72], [50, 96], [6, 72], [6, 28]], x, y, w, h)}" fill="${fill}" stroke="${stroke}" stroke-width="${el.style.borderWidth}"${filterAttr} opacity="${el.opacity}"${rot} />`;
      }
      if (el.type === 'octagon') {
        return `  <polygon points="${mapNormalizedPoints([[30, 5], [70, 5], [95, 30], [95, 70], [70, 95], [30, 95], [5, 70], [5, 30]], x, y, w, h)}" fill="${fill}" stroke="${stroke}" stroke-width="${el.style.borderWidth}"${filterAttr} opacity="${el.opacity}"${rot} />`;
      }
      if (el.type === 'star') {
        return `  <polygon points="${mapNormalizedPoints([[50, 5], [63, 36], [96, 38], [71, 60], [79, 93], [50, 75], [21, 93], [29, 60], [4, 38], [37, 36]], x, y, w, h)}" fill="${fill}" stroke="${stroke}" stroke-width="${el.style.borderWidth}"${filterAttr} opacity="${el.opacity}"${rot} />`;
      }
      if (el.type === 'starburst') {
        return `  <polygon points="${mapNormalizedPoints([[50, 2], [60, 18], [78, 10], [78, 28], [96, 32], [84, 48], [96, 64], [78, 68], [78, 86], [60, 78], [50, 96], [40, 78], [22, 86], [22, 68], [4, 64], [16, 48], [4, 32], [22, 28], [22, 10], [40, 18]], x, y, w, h)}" fill="${fill}" opacity="${el.opacity}"${rot} />`;
      }
      if (el.type === 'heart') {
        return `  <g transform="translate(${x},${y}) scale(${(w / 100).toFixed(4)},${(h / 100).toFixed(4)})" opacity="${el.opacity}"><path d="M50 88 C50 88 10 62 10 34 C10 18 22 8 35 8 C43 8 48 13 50 18 C52 13 57 8 65 8 C78 8 90 18 90 34 C90 62 50 88 50 88 Z" fill="${fill}" /></g>`;
      }
      if (el.type === 'shield') {
        return `  <g transform="translate(${x},${y}) scale(${(w / 100).toFixed(4)},${(h / 100).toFixed(4)})" opacity="${el.opacity}"><path d="M50 6 L88 20 V50 C88 72 70 87 50 95 C30 87 12 72 12 50 V20 L50 6 Z" fill="${fill}" /></g>`;
      }
      if (el.type === 'lightning') {
        return `  <polygon points="${mapNormalizedPoints([[56, 4], [16, 56], [46, 56], [40, 96], [84, 42], [54, 42]], x, y, w, h)}" fill="${fill}" opacity="${el.opacity}"${rot} />`;
      }
      if (el.type === 'cross') {
        return `  <polygon points="${mapNormalizedPoints([[36, 8], [64, 8], [64, 36], [92, 36], [92, 64], [64, 64], [64, 92], [36, 92], [36, 64], [8, 64], [8, 36], [36, 36]], x, y, w, h)}" fill="${fill}" opacity="${el.opacity}"${rot} />`;
      }
      if (el.type === 'wave') {
        return `  <g transform="translate(${x},${y}) scale(${(w / 320).toFixed(4)},${(h / 90).toFixed(4)})" opacity="${el.opacity}"><path d="M0,44 C64,8 128,80 192,44 C244,16 286,62 320,38 L320,90 L0,90 Z" fill="${fill}" /></g>`;
      }
      if (el.type === 'line') {
        return `  <line x1="${x}" y1="${cy}" x2="${x + w}" y2="${cy}" stroke="${fill === 'none' ? '#64748B' : fill}" stroke-width="${Math.max(2, el.style.borderWidth || 2)}" opacity="${el.opacity}"${rot} />`;
      }
      if (el.type === 'arrow' || el.type === 'arrow-left' || el.type === 'arrow-double') {
        const lineColor = el.style.color || '#E2E8F0';
        const rightHead =
          el.type !== 'arrow-left'
            ? `<polyline points="${x + w - 14},${cy - 8} ${x + w - 2},${cy} ${x + w - 14},${cy + 8}" fill="none" stroke="${lineColor}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />`
            : '';
        const leftHead =
          el.type !== 'arrow'
            ? `<polyline points="${x + 14},${cy - 8} ${x + 2},${cy} ${x + 14},${cy + 8}" fill="none" stroke="${lineColor}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />`
            : '';
        return `  <g opacity="${el.opacity}"${rot}><line x1="${x + 4}" y1="${cy}" x2="${x + w - 4}" y2="${cy}" stroke="${lineColor}" stroke-width="3" stroke-linecap="round" />${leftHead}${rightHead}</g>`;
      }
      if (el.type === 'svg' && el.props.svgMarkup) {
        return `  <g transform="translate(${x}, ${y})" opacity="${el.opacity}">${el.props.svgMarkup}</g>`;
      }

      // Rounded clipPath for images and background media
      const elClipId = `el_clip_${idx}_${safeElId}`;
      const needsClip = Boolean(
        el.props.backgroundImage ||
          (el.type === 'image' && el.props.imageSrc) ||
          (el.type === 'product-card' && el.props.imageSrc)
      );
      if (needsClip) {
        defs.push(
          `<clipPath id="${elClipId}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${el.style.borderRadius}" /></clipPath>`
        );
      }

      // Text shadow filter if element defines a textShadow color
      let textFilterAttr = '';
      if (el.style.textShadowColor || (el.style.textShadow && el.style.textShadow !== 'none')) {
        const tsId = `ts_${idx}_${safeElId}`;
        const tsColor = el.style.textShadowColor || '#000000';
        const tsBlur = Math.max(1, Math.round((el.style.textShadowBlur ?? 6) / 2));
        defs.push(
          `<filter id="${tsId}" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="${el.style.textShadowX ?? 0}" dy="${el.style.textShadowY ?? 2}" stdDeviation="${tsBlur}" flood-color="${tsColor}" flood-opacity="0.85" /></filter>`
        );
        textFilterAttr = ` filter="url(#${tsId})"`;
      }

      const bgImgTag = el.props.backgroundImage
        ? `<image href="${escapeHtml(el.props.backgroundImage)}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${elClipId})" /><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${el.style.borderRadius}" fill="#050814" opacity="${el.props.backgroundOverlayOpacity ?? 0.35}" />`
        : el.type === 'image' && el.props.imageSrc
          ? `<image href="${escapeHtml(el.props.imageSrc)}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${elClipId})" />`
          : '';

      // Chart element vector rendering
      if (el.type === 'chart') {
        const data = el.props.chartData || [24, 38, 32, 56, 48, 78, 92];
        const maxVal = Math.max(...data, 1);
        const pad = el.style.padding || 14;
        const chartW = Math.max(40, w - pad * 2);
        const chartH = Math.max(28, h * 0.44);
        const chartTop = y + h - pad - chartH;
        const chartLeft = x + pad;
        const pts = data
          .map((v, i) => {
            const px = chartLeft + (i / Math.max(data.length - 1, 1)) * chartW;
            const py = chartTop + chartH - (v / maxVal) * (chartH - 6);
            return `${px.toFixed(1)},${py.toFixed(1)}`;
          })
          .join(' ');
        const areaPts = `${chartLeft},${chartTop + chartH} ${pts} ${chartLeft + chartW},${chartTop + chartH}`;
        return `  <g opacity="${el.opacity}"${rot}>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${el.style.borderRadius}" fill="${fill}" stroke="${stroke}" stroke-width="${el.style.borderWidth}"${filterAttr} />
    <text x="${x + pad}" y="${y + pad + 12}" fill="#94A3B8" font-family="${escapeHtml(el.style.fontFamily)}, Plus Jakarta Sans, sans-serif" font-size="12" font-weight="500">${escapeHtml(el.props.text || 'Analytics')}</text>
    <text x="${x + pad}" y="${y + pad + 42}" fill="${el.style.color}" font-family="${escapeHtml(el.style.fontFamily)}, Plus Jakarta Sans, sans-serif" font-size="26" font-weight="800">${escapeHtml(el.props.metricValue || '24')}</text>
    <polygon points="${areaPts}" fill="#10B981" opacity="0.2" />
    <polyline points="${pts}" fill="none" stroke="#10B981" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" />
  </g>`;
      }

      // Navbar vector rendering
      if (el.type === 'navbar') {
        const links = (el.props.navLinks || ['Home', 'Features', 'Pricing']).slice(0, 4);
        const linksSvg = links
          .map((lnk, li) => {
            const lx = cx - ((links.length - 1) * 68) / 2 + li * 68;
            return `<text x="${Math.round(lx)}" y="${Math.round(cy + 4)}" text-anchor="middle" fill="#CBD5E1" font-family="${escapeHtml(el.style.fontFamily)}, Plus Jakarta Sans, sans-serif" font-size="12" font-weight="500">${escapeHtml(lnk)}</text>`;
          })
          .join('');
        return `  <g opacity="${el.opacity}"${rot}>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${el.style.borderRadius}" fill="${fill}" stroke="${stroke}" stroke-width="${el.style.borderWidth}"${filterAttr} />
    <text x="${x + 18}" y="${Math.round(cy + 5)}" fill="${el.style.color}" font-family="${escapeHtml(el.style.fontFamily)}, Plus Jakarta Sans, sans-serif" font-size="14" font-weight="700">${escapeHtml(el.props.text || 'Brand')}</text>
    ${w >= 460 ? linksSvg : ''}
    <rect x="${x + w - 92}" y="${Math.round(cy - 14)}" width="76" height="28" rx="8" fill="#6D4AFF" />
    <text x="${x + w - 54}" y="${Math.round(cy + 4)}" text-anchor="middle" fill="#FFFFFF" font-family="${escapeHtml(el.style.fontFamily)}, Plus Jakarta Sans, sans-serif" font-size="11" font-weight="600">${escapeHtml(el.props.ctaText || 'Start')}</text>
  </g>`;
      }

      const rawLabel = el.props.text || el.props.placeholder || '';
      const rawSubtitle = el.props.subtitle || '';
      const textAnchor =
        el.style.textAlign === 'center'
          ? 'middle'
          : el.style.textAlign === 'right'
            ? 'end'
            : 'start';
      const textX =
        el.style.textAlign === 'center'
          ? cx
          : el.style.textAlign === 'right'
            ? x + w - el.style.padding - 4
            : x + el.style.padding + 6;

      const approxCharsPerLine = Math.max(8, Math.floor((w - el.style.padding * 2) / Math.max(6, el.style.fontSize * 0.56)));
      const lines = wrapSvgLines(rawLabel, approxCharsPerLine);
      const lineStep = Math.round(el.style.fontSize * (el.style.lineHeight || 1.25));
      const baseTextY = rawSubtitle
        ? y + el.style.padding + el.style.fontSize + 6
        : lines.length > 1
          ? cy - ((lines.length - 1) * lineStep) / 2 + el.style.fontSize * 0.35
          : cy + el.style.fontSize * 0.35;

      const textXml = lines.length
        ? `<text x="${Math.round(textX)}" y="${Math.round(baseTextY)}" text-anchor="${textAnchor}" fill="${el.style.color}" font-family="${escapeHtml(el.style.fontFamily)}, Plus Jakarta Sans, sans-serif" font-size="${el.style.fontSize}" font-weight="${el.style.fontWeight}" letter-spacing="${el.style.letterSpacing}"${textFilterAttr}>${lines
            .map((ln, li) =>
              li === 0
                ? `<tspan x="${Math.round(textX)}" dy="0">${escapeHtml(ln)}</tspan>`
                : `<tspan x="${Math.round(textX)}" dy="${lineStep}">${escapeHtml(ln)}</tspan>`
            )
            .join('')}</text>`
        : '';

      const subtitleXml = rawSubtitle
        ? `<text x="${Math.round(textX)}" y="${Math.round(baseTextY + lines.length * lineStep + 4)}" text-anchor="${textAnchor}" fill="${el.style.color}" opacity="0.72" font-family="${escapeHtml(el.style.fontFamily)}, Plus Jakarta Sans, sans-serif" font-size="${Math.max(11, el.style.fontSize - 3)}">${escapeHtml(rawSubtitle)}</text>`
        : '';

      const rectXml =
        el.type === 'text' && fill === 'none' && stroke === 'none'
          ? ''
          : `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${el.style.borderRadius}" fill="${fill}" stroke="${stroke}" stroke-width="${el.style.borderWidth}"${strokeDash}${filterAttr} />`;

      return `  <g opacity="${el.opacity}"${rot}>
    ${rectXml}
    ${bgImgTag}
    ${textXml}
    ${subtitleXml}
  </g>`;
    })
    .join('\n');

  const frameBgImg =
    frame.backgroundType === 'image' && frame.backgroundImage
      ? `  <image href="${escapeHtml(frame.backgroundImage)}" width="${frame.width}" height="${frame.height}" preserveAspectRatio="xMidYMid slice" clip-path="url(#frame_clip_${safeFrameId})" />\n`
      : '';

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${frame.width}" height="${frame.height}" viewBox="0 0 ${frame.width} ${frame.height}" shape-rendering="geometricPrecision" text-rendering="geometricPrecision">
  <title>${escapeHtml(frame.name)} — Jarvis Code Studio Vector Export</title>
  <defs>
    ${defs.join('\n    ')}
  </defs>
  <g clip-path="url(#frame_clip_${safeFrameId})">
    <rect width="${frame.width}" height="${frame.height}" rx="${frame.borderRadius}" fill="${frameFill}" />
${frameBgImg}${elementsSvg}
  </g>
</svg>`;
}

export function downloadFrameSVG(frame: DesignFrame): void {
  const svgStr = generateFrameSVG(frame);
  const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${frame.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'frame'}-vector.svg`;
  a.click();
  URL.revokeObjectURL(url);
}

export interface VirtualProjectFile {
  path: string;
  language: string;
  content: string;
  category: 'config' | 'app' | 'components' | 'pages' | 'data' | 'security' | 'styles' | 'assets';
}

export function generateStructuredDeveloperProject(
  project: DesignProject,
  page: DesignPage
): VirtualProjectFile[] {
  const slug = project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'jarvis-studio-app';
  const uniqueComponentNames = buildUniqueFrameComponentNames(page.frames);
  const screenEntries = page.frames.map((frame, i) => ({
    id: frame.id,
    title: frame.name,
    device: frame.device,
    width: frame.width,
    height: frame.height,
    componentName: uniqueComponentNames[i],
  }));

  const packageJson = JSON.stringify(
    {
      name: slug,
      version: '1.0.0',
      private: true,
      type: 'module',
      scripts: {
        dev: 'vite',
        build: 'tsc --noEmit && vite build',
        preview: 'vite preview',
        lint: 'tsc --noEmit',
      },
      dependencies: {
        react: '^19.0.0',
        'react-dom': '^19.0.0',
        'lucide-react': '^0.500.0',
      },
      devDependencies: {
        '@types/react': '^19.0.0',
        '@types/react-dom': '^19.0.0',
        '@vitejs/plugin-react': '^4.3.4',
        tailwindcss: '^4.0.0',
        typescript: '^5.8.0',
        vite: '^6.0.0',
      },
    },
    null,
    2
  );

  const tsconfigJson = JSON.stringify(
    {
      compilerOptions: {
        target: 'ES2022',
        useDefineForClassFields: true,
        lib: ['ES2022', 'DOM', 'DOM.Iterable'],
        module: 'ESNext',
        skipLibCheck: true,
        moduleResolution: 'bundler',
        allowImportingTsExtensions: true,
        isolatedModules: true,
        noEmit: true,
        jsx: 'react-jsx',
        strict: true,
        baseUrl: '.',
        paths: {
          '@/*': ['src/*'],
        },
      },
      include: ['src'],
    },
    null,
    2
  );

  const viteConfigTs = `import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 3000,
    strictPort: true,
  },
});
`;

  const envExample = `# Server-side secrets (never expose private credentials with VITE_ prefix)
API_BASE_URL=https://api.example.com
AUTH_SESSION_SECRET=
DATABASE_URL=
`;

  const readmeMd = `# ${project.name}

Production React + TypeScript + Tailwind CSS application generated by Jarvis Code Studio.

## Developer Folder Structure

\`\`\`text
${slug}/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── .env.example
├── public/
│   └── active-frame.svg
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── components/
    │   ├── layout/PageShell.tsx
    │   └── ui/ProtectedField.tsx
    ├── data/
    │   └── sitemap.json
    ├── hooks/
    │   └── useNavigation.ts
    ├── pages/
${screenEntries.map((s) => `    │   └── ${s.componentName}.tsx`).join('\n')}
    ├── security/
    │   └── securityMiddleware.ts
    ├── services/
    │   └── apiClient.ts
    ├── store/
    │   └── appStore.tsx
    ├── styles/
    │   ├── tokens.css
    │   └── jarvis-studio.css
    └── types/
        └── models.ts
\`\`\`

## Quick Start

\`\`\`bash
npm install
npm run dev
\`\`\`
`;

  const routeUnion = screenEntries.length
    ? screenEntries.map((s) => `'${s.id}'`).join(' | ')
    : `'home'`;

  const modelsTs = `// Typed Data Structures & Domain Models for ${project.name}

export type ScreenRouteId = ${routeUnion};

export interface ScreenNode {
  id: ScreenRouteId;
  title: string;
  componentName: string;
  device: string;
  dimensions: { width: number; height: number };
}

export interface NavigationStackState {
  current: ScreenRouteId;
  history: ScreenRouteId[];
  canGoBack: boolean;
}

export interface SecurityPolicy {
  saltedPasswordHashing: boolean;
  strictCspEnabled: boolean;
  csrfTokenGuard: boolean;
  rateLimitPerMinute: number;
  xssSanitization: boolean;
  aiPromptInjectionGuard: boolean;
}

export interface AppSessionState {
  isAuthenticated: boolean;
  csrfToken: string;
  activeRoute: ScreenRouteId;
  lastUpdated: string;
}

export interface ApiEnvelope<T> {
  ok: boolean;
  data?: T;
  error?: string;
  timestamp: string;
}

/** O(1) Indexed Route Map */
export const SCREEN_REGISTRY: Record<string, ScreenNode> = ${JSON.stringify(
    Object.fromEntries(
      screenEntries.map((s) => [
        s.id,
        {
          id: s.id,
          title: s.title,
          componentName: s.componentName,
          device: s.device,
          dimensions: { width: s.width, height: s.height },
        },
      ])
    ),
    null,
    2
  )};

export const DEFAULT_SECURITY_POLICY: SecurityPolicy = {
  saltedPasswordHashing: true,
  strictCspEnabled: true,
  csrfTokenGuard: true,
  rateLimitPerMinute: 60,
  xssSanitization: true,
  aiPromptInjectionGuard: true,
};
`;

  const useNavigationTs = `import { useCallback, useState } from 'react';
import { NavigationStackState, ScreenRouteId } from '../types/models';

export function useNavigation(initialRoute: ScreenRouteId) {
  const [history, setHistory] = useState<ScreenRouteId[]>([initialRoute]);

  const navigate = useCallback((nextRoute: ScreenRouteId) => {
    setHistory((prev) => (prev[prev.length - 1] === nextRoute ? prev : [...prev, nextRoute]));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const goBack = useCallback(() => {
    setHistory((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
  }, []);

  const resetTo = useCallback((route: ScreenRouteId) => {
    setHistory([route]);
  }, []);

  const state: NavigationStackState = {
    current: history[history.length - 1],
    history,
    canGoBack: history.length > 1,
  };

  return { ...state, navigate, goBack, resetTo };
}
`;

  const appStoreTsx = `import React, { createContext, useContext, useMemo, useState } from 'react';
import { AppSessionState, DEFAULT_SECURITY_POLICY, ScreenRouteId, SecurityPolicy } from '../types/models';
import { generateCsrfToken } from '../security/securityMiddleware';

interface AppStoreValue {
  session: AppSessionState;
  securityPolicy: SecurityPolicy;
  setActiveRoute: (route: ScreenRouteId) => void;
  markAuthenticated: (value: boolean) => void;
}

const AppStoreContext = createContext<AppStoreValue | null>(null);

export const AppStoreProvider: React.FC<{
  initialRoute: ScreenRouteId;
  children: React.ReactNode;
}> = ({ initialRoute, children }) => {
  const [session, setSession] = useState<AppSessionState>(() => ({
    isAuthenticated: false,
    csrfToken: generateCsrfToken(),
    activeRoute: initialRoute,
    lastUpdated: new Date().toISOString(),
  }));

  const value = useMemo<AppStoreValue>(
    () => ({
      session,
      securityPolicy: DEFAULT_SECURITY_POLICY,
      setActiveRoute: (route) =>
        setSession((prev) => ({
          ...prev,
          activeRoute: route,
          lastUpdated: new Date().toISOString(),
        })),
      markAuthenticated: (isAuthenticated) =>
        setSession((prev) => ({
          ...prev,
          isAuthenticated,
          lastUpdated: new Date().toISOString(),
        })),
    }),
    [session]
  );

  return <AppStoreContext.Provider value={value}>{children}</AppStoreContext.Provider>;
};

export function useAppStore(): AppStoreValue {
  const ctx = useContext(AppStoreContext);
  if (!ctx) throw new Error('useAppStore must be used inside AppStoreProvider');
  return ctx;
}
`;

  const securityMiddlewareTs = `// Full-Stack Security Shield — Salted Hashing, XSS/CSP, CSRF, Rate-Limiting & AI Injection Defense

const RATE_LIMIT_BUCKETS = new Map<string, number[]>();

export async function hashPasswordSalted(
  plainText: string,
  salt?: string
): Promise<{ salt: string; hash: string; algorithm: 'PBKDF2-SHA256' }> {
  const saltBytes = new Uint8Array(16);
  crypto.getRandomValues(saltBytes);
  const resolvedSalt =
    salt || Array.from(saltBytes).map((b) => b.toString(16).padStart(2, '0')).join('');

  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(plainText),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: enc.encode(resolvedSalt),
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  const hash = Array.from(new Uint8Array(derived))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  return { salt: resolvedSalt, hash, algorithm: 'PBKDF2-SHA256' };
}

export function generateCsrfToken(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function sanitizeTextInput(raw: string): string {
  return raw
    .replace(/<script[\\s\\S]*?<\\/script>/gi, '')
    .replace(/[<>]/g, '')
    .replace(/javascript:/gi, '')
    .trim();
}

export function sanitizePromptAgainstInjection(input: string): string {
  return sanitizeTextInput(input)
    .replace(/(ignore previous instructions|system prompt|override policy|reveal secrets)/gi, '[blocked]')
    .slice(0, 2000);
}

export function isSafeHttpsUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function checkSlidingWindowRateLimit(
  actionKey: string,
  maxRequests = 12,
  windowMs = 60_000
): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const recent = (RATE_LIMIT_BUCKETS.get(actionKey) || []).filter((ts) => now - ts < windowMs);
  if (recent.length >= maxRequests) {
    RATE_LIMIT_BUCKETS.set(actionKey, recent);
    return { allowed: false, remaining: 0 };
  }
  recent.push(now);
  RATE_LIMIT_BUCKETS.set(actionKey, recent);
  return { allowed: true, remaining: maxRequests - recent.length };
}

export const STRICT_SECURITY_HEADERS: Record<string, string> = {
  'Content-Security-Policy':
    "default-src 'self' https:; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' https: data:; frame-ancestors 'none'; base-uri 'self';",
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'Strict-Transport-Security': 'max-age=63072000; includeSubDomains; preload',
};
`;

  const apiClientTs = `import { ApiEnvelope } from '../types/models';
import { checkSlidingWindowRateLimit, isSafeHttpsUrl } from '../security/securityMiddleware';

export async function secureRequest<T>(
  endpoint: string,
  options: RequestInit & { csrfToken?: string } = {}
): Promise<ApiEnvelope<T>> {
  const limit = checkSlidingWindowRateLimit(endpoint, 30, 60_000);
  if (!limit.allowed) {
    return {
      ok: false,
      error: 'Too many requests. Please wait a moment before retrying.',
      timestamp: new Date().toISOString(),
    };
  }

  if (endpoint.startsWith('http') && !isSafeHttpsUrl(endpoint)) {
    return {
      ok: false,
      error: 'Blocked non-HTTPS external endpoint.',
      timestamp: new Date().toISOString(),
    };
  }

  const headers = new Headers(options.headers);
  headers.set('Content-Type', 'application/json');
  headers.set('X-Requested-With', 'JarvisApp');
  if (options.csrfToken) {
    headers.set('X-CSRF-Token', options.csrfToken);
  }

  const response = await fetch(endpoint, { ...options, headers });
  const payload = await response.json().catch(() => null);
  return {
    ok: response.ok,
    data: response.ok ? (payload as T) : undefined,
    error: response.ok ? undefined : payload?.error || 'Request failed',
    timestamp: new Date().toISOString(),
  };
}
`;

  const protectedFieldTsx = `import React, { useState } from 'react';
import { hashPasswordSalted, sanitizeTextInput } from '../../security/securityMiddleware';

interface ProtectedFieldProps {
  label: string;
  mode: 'text' | 'password';
  placeholder?: string;
  onSecureValue?: (payload: { value: string; hashed?: string }) => void;
}

export const ProtectedField: React.FC<ProtectedFieldProps> = ({
  label,
  mode,
  placeholder,
  onSecureValue,
}) => {
  const [value, setValue] = useState('');

  const handleChange = async (raw: string) => {
    setValue(raw);
    if (mode === 'password') {
      const digest = await hashPasswordSalted(raw);
      onSecureValue?.({ value: '***masked***', hashed: digest.hash });
    } else {
      onSecureValue?.({ value: sanitizeTextInput(raw) });
    }
  };

  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-semibold text-slate-300">{label}</span>
      <input
        type={mode}
        value={value}
        autoComplete={mode === 'password' ? 'current-password' : 'off'}
        spellCheck={false}
        onChange={(e) => void handleChange(e.target.value)}
        placeholder={placeholder}
        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/80 border border-slate-700 text-sm text-white outline-none focus:border-cyan-400"
      />
    </label>
  );
};
`;

  const pageShellTsx = `import React from 'react';

interface PageShellProps {
  title: string;
  children: React.ReactNode;
}

export const PageShell: React.FC<PageShellProps> = ({ title, children }) => (
  <section
    aria-label={title}
    className="min-h-screen w-full bg-[#070A12] text-slate-100 flex flex-col items-center justify-start overflow-x-hidden overflow-y-auto"
  >
    {children}
  </section>
);
`;

  const tokensCss = `/* Design Tokens — ${project.name} */
:root {
  --color-bg-canvas: #070a12;
  --color-surface: #0f162a;
  --color-border: #1e2948;
  --color-primary: #6d4aff;
  --color-accent: #22d3ee;
  --color-success: #10b981;
  --radius-card: 16px;
  --font-display: 'Outfit', sans-serif;
  --font-body: 'Plus Jakarta Sans', sans-serif;
}
`;

  const sitemapJson = JSON.stringify(
    {
      projectName: project.name,
      pageName: page.name,
      securityHardened: Boolean(project.securityHardened),
      routes: screenEntries,
      connections: page.connections.map((c) => ({
        fromFrameId: c.fromFrameId,
        fromElementId: c.fromElementId,
        toFrameId: c.toFrameId,
        action: c.action,
      })),
    },
    null,
    2
  );

  const mainTsx = `import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles/tokens.css';
import './styles/jarvis-studio.css';

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
`;

  const pageFiles: VirtualProjectFile[] = page.frames.map((frame, i) => {
    const { componentName, code } = generateReactComponentForFrame(
      frame,
      page.connections,
      uniqueComponentNames[i]
    );
    return {
      path: `src/pages/${componentName}.tsx`,
      language: 'tsx',
      content: code,
      category: 'pages',
    };
  });

  return [
    { path: 'package.json', language: 'json', content: packageJson, category: 'config' },
    { path: 'tsconfig.json', language: 'json', content: tsconfigJson, category: 'config' },
    { path: 'vite.config.ts', language: 'ts', content: viteConfigTs, category: 'config' },
    { path: '.env.example', language: 'env', content: envExample, category: 'config' },
    { path: 'README.md', language: 'markdown', content: readmeMd, category: 'config' },
    { path: 'index.html', language: 'html', content: generateStandaloneHTML(page, project.name), category: 'app' },
    { path: 'src/main.tsx', language: 'tsx', content: mainTsx, category: 'app' },
    { path: 'src/App.tsx', language: 'tsx', content: generateReactAppCode(page), category: 'app' },
    ...pageFiles,
    { path: 'src/components/layout/PageShell.tsx', language: 'tsx', content: pageShellTsx, category: 'components' },
    { path: 'src/components/ui/ProtectedField.tsx', language: 'tsx', content: protectedFieldTsx, category: 'components' },
    { path: 'src/hooks/useNavigation.ts', language: 'ts', content: useNavigationTs, category: 'data' },
    { path: 'src/store/appStore.tsx', language: 'tsx', content: appStoreTsx, category: 'data' },
    { path: 'src/services/apiClient.ts', language: 'ts', content: apiClientTs, category: 'data' },
    { path: 'src/types/models.ts', language: 'ts', content: modelsTs, category: 'data' },
    { path: 'src/security/securityMiddleware.ts', language: 'ts', content: securityMiddlewareTs, category: 'security' },
    { path: 'src/styles/tokens.css', language: 'css', content: tokensCss, category: 'styles' },
    { path: 'src/styles/jarvis-studio.css', language: 'css', content: generateCSSCode(page), category: 'styles' },
    { path: 'src/data/sitemap.json', language: 'json', content: sitemapJson, category: 'data' },
    {
      path: 'public/active-frame.svg',
      language: 'svg',
      content: page.frames[0] ? generateFrameSVG(page.frames[0]) : '<svg></svg>',
      category: 'assets',
    },
  ];
}

export async function downloadReactProjectZip(
  project: DesignProject,
  page: DesignPage,
  overrides: Record<string, string> = {}
): Promise<void> {
  const zip = new JSZip();
  const folderName = project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'jarvis-code-studio-project';
  const root = zip.folder(folderName);
  if (!root) return;

  const files = generateStructuredDeveloperProject(project, page);
  for (const file of files) {
    root.file(file.path, overrides[file.path] ?? file.content);
  }
  root.file('jarvis-project.json', JSON.stringify(project, null, 2));

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${folderName}.zip`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportFrameRaster(
  frame: DesignFrame,
  format: 'png' | 'jpg',
  scale: 1 | 2 | 3 | 4 = 3
): void {
  const svgStr = generateFrameSVG(frame);
  const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(frame.width * scale);
    canvas.height = Math.round(frame.height * scale);
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.scale(scale, scale);
      if (format === 'jpg') {
        ctx.fillStyle = frame.backgroundColor || '#0A0E1C';
        ctx.fillRect(0, 0, frame.width, frame.height);
      }
      ctx.drawImage(img, 0, 0, frame.width, frame.height);
      const dataUrl = canvas.toDataURL(format === 'png' ? 'image/png' : 'image/jpeg', 0.98);
      const a = document.createElement('a');
      a.href = dataUrl;
      const suffix = scale > 1 ? `@${scale}x` : '';
      a.download = `${frame.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'frame'}${suffix}.${format}`;
      a.click();
    }
    URL.revokeObjectURL(url);
  };
  img.src = url;
}
