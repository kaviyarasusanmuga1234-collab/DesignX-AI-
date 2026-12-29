import JSZip from 'jszip';
import {
  DesignElement,
  DesignFrame,
  DesignPage,
  DesignProject,
  InputValidationRule,
  PrototypeConnection,
} from '../types/design';
import { syncCanvasPageToImportedCode } from './importedSourceSync';

function buildGoogleFontsHrefForPage(page: DesignPage): string {
  const families = new Set<string>(['Outfit', 'Plus Jakarta Sans']);
  for (const frame of page.frames) {
    for (const el of frame.elements) {
      if (el.visible && el.style?.fontFamily) {
        const clean = el.style.fontFamily.replace(/['"]/g, '').trim();
        if (clean) families.add(clean);
      }
    }
  }
  const params = Array.from(families)
    .slice(0, 25)
    .map((fam) => `family=${encodeURIComponent(fam).replace(/%20/g, '+')}:wght@400;500;600;700;800`)
    .join('&');
  return `https://fonts.googleapis.com/css2?${params}&display=swap`;
}

function serializeValidationAttr(rule?: InputValidationRule): string {
  if (!rule || rule.mode === 'any') return '';
  return ` data-dx-validation="${escapeHtml(JSON.stringify(rule))}"`;
}

export type ExportLanguage = 'react-ts' | 'react-js' | 'html' | 'nextjs' | 'vue';

export interface ExportLanguageOption {
  id: ExportLanguage;
  label: string;
  shortLabel: string;
  subtitle: string;
  defaultEntryPath: string;
  assetPrefix: string; // path inside zip e.g. 'public/assets' or 'assets'
  publicRefPrefix: string; // URL prefix in code e.g. './assets' or '/assets'
}

export const EXPORT_LANGUAGE_OPTIONS: ExportLanguageOption[] = [
  {
    id: 'react-ts',
    label: 'React + TypeScript',
    shortLabel: 'React TS',
    subtitle: 'Vite + TSX + Used Components',
    defaultEntryPath: 'src/App.tsx',
    assetPrefix: 'public/assets',
    publicRefPrefix: './assets',
  },
  {
    id: 'react-js',
    label: 'React + JavaScript',
    shortLabel: 'React JS',
    subtitle: 'Vite + JSX + Used Components',
    defaultEntryPath: 'src/App.jsx',
    assetPrefix: 'public/assets',
    publicRefPrefix: './assets',
  },
  {
    id: 'html',
    label: 'HTML + CSS + JS',
    shortLabel: 'HTML/CSS/JS',
    subtitle: 'Static Ready-to-Open Bundle',
    defaultEntryPath: 'index.html',
    assetPrefix: 'assets',
    publicRefPrefix: './assets',
  },
  {
    id: 'nextjs',
    label: 'Next.js (App Router)',
    shortLabel: 'Next.js',
    subtitle: 'App Router + TypeScript',
    defaultEntryPath: 'src/app/page.tsx',
    assetPrefix: 'public/assets',
    publicRefPrefix: '/assets',
  },
  {
    id: 'vue',
    label: 'Vue 3 (Vite)',
    shortLabel: 'Vue 3',
    subtitle: 'Single-File Components (.vue)',
    defaultEntryPath: 'src/App.vue',
    assetPrefix: 'public/assets',
    publicRefPrefix: './assets',
  },
];

export function getExportLanguageOption(language: ExportLanguage): ExportLanguageOption {
  return EXPORT_LANGUAGE_OPTIONS.find((o) => o.id === language) || EXPORT_LANGUAGE_OPTIONS[0];
}

function safeComponentName(name: string, fallback: string): string {
  const clean = name.replace(/[^a-zA-Z0-9]+/g, ' ').trim();
  if (!clean) return fallback;
  const pascal = clean
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join('');
  return /^[A-Z]/.test(pascal) ? pascal : `Screen${pascal}`;
}

function sanitizeFileSlug(name: string, fallback = 'asset'): string {
  const cleaned = name
    .toLowerCase()
    .replace(/\.[a-z0-9]+$/i, '')
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || fallback;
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

function computeCombinedTextShadow(el: DesignElement): string {
  const s = el.style;
  const parts: string[] = [];
  if ((s.textGlowIntensity ?? 0) > 0) {
    const gc = s.textGlowColor || '#22D3EE';
    const gr = s.textGlowIntensity || 12;
    parts.push(
      `0 0 ${Math.max(2, Math.round(gr * 0.35))}px ${gc}`,
      `0 0 ${gr}px ${gc}`,
      `0 0 ${Math.round(gr * 1.9)}px ${gc}`
    );
  }
  if (s.textShadow && s.textShadow !== 'none') {
    parts.push(s.textShadow);
  }
  return parts.join(', ');
}

export interface MediaAssetEntry {
  sourceUrl: string;
  zipPath: string;
  publicRef: string;
  filename: string;
  kind: 'image' | 'video' | 'audio' | 'svg';
  mimeType: string;
}

function inferExtFromMimeOrUrl(
  mime: string,
  url: string,
  hintKind: 'image' | 'video' | 'audio' | 'svg'
): string {
  const m = mime.toLowerCase();
  if (m.includes('svg')) return 'svg';
  if (m.includes('png')) return 'png';
  if (m.includes('jpeg') || m.includes('jpg')) return 'jpg';
  if (m.includes('webp')) return 'webp';
  if (m.includes('gif')) return 'gif';
  if (m.includes('avif')) return 'avif';
  if (m.includes('mp4')) return 'mp4';
  if (m.includes('webm')) return 'webm';
  if (m.includes('quicktime') || m.includes('mov')) return 'mov';
  if (m.includes('ogg')) return hintKind === 'audio' ? 'ogg' : 'ogv';
  if (m.includes('mpeg') || m.includes('mp3')) return 'mp3';
  if (m.includes('wav')) return 'wav';

  const cleanUrl = url.split('?')[0].split('#')[0];
  const extMatch = cleanUrl.match(/\.([a-z0-9]{2,5})$/i);
  if (extMatch) return extMatch[1].toLowerCase();

  if (hintKind === 'video') return 'mp4';
  if (hintKind === 'audio') return 'mp3';
  if (hintKind === 'svg') return 'svg';
  return 'png';
}

function inferMimeFromUrl(url: string, hintKind: 'image' | 'video' | 'audio' | 'svg'): string {
  if (url.startsWith('data:')) {
    const match = url.match(/^data:([^;,]+)/i);
    if (match?.[1]) return match[1].toLowerCase();
  }
  const clean = url.split('?')[0].toLowerCase();
  if (clean.endsWith('.svg')) return 'image/svg+xml';
  if (clean.endsWith('.png')) return 'image/png';
  if (clean.endsWith('.jpg') || clean.endsWith('.jpeg')) return 'image/jpeg';
  if (clean.endsWith('.webp')) return 'image/webp';
  if (clean.endsWith('.gif')) return 'image/gif';
  if (clean.endsWith('.mp4')) return 'video/mp4';
  if (clean.endsWith('.webm')) return 'video/webm';
  if (clean.endsWith('.mov')) return 'video/quicktime';
  if (clean.endsWith('.mp3')) return 'audio/mpeg';
  if (clean.endsWith('.wav')) return 'audio/wav';
  if (clean.endsWith('.ogg')) return hintKind === 'audio' ? 'audio/ogg' : 'video/ogg';
  if (hintKind === 'video') return 'video/mp4';
  if (hintKind === 'audio') return 'audio/mpeg';
  if (hintKind === 'svg') return 'image/svg+xml';
  return 'image/png';
}

function isBundleableMediaUrl(url: string): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  return (
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('./') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://')
  );
}

export function collectProjectMediaManifest(
  project: DesignProject,
  page: DesignPage,
  language: ExportLanguage = 'react-ts'
): { entries: MediaAssetEntry[]; urlToPublicRef: Map<string, string> } {
  const langOpt = getExportLanguageOption(language);
  const urlToEntry = new Map<string, MediaAssetEntry>();
  const usedFilenames = new Set<string>();
  let counter = 1;

  const registerMedia = (
    rawUrl: string | undefined,
    preferredName: string,
    hintKind: 'image' | 'video' | 'audio' | 'svg'
  ) => {
    if (!rawUrl || !isBundleableMediaUrl(rawUrl)) return;
    const key = rawUrl.trim();
    if (urlToEntry.has(key)) return;

    const mimeType = inferMimeFromUrl(key, hintKind);
    const kind: 'image' | 'video' | 'audio' | 'svg' = mimeType.startsWith('video/')
      ? 'video'
      : mimeType.startsWith('audio/')
        ? 'audio'
        : mimeType.includes('svg')
          ? 'svg'
          : hintKind;

    const ext = inferExtFromMimeOrUrl(mimeType, key, kind);
    const baseSlug = sanitizeFileSlug(preferredName, `${kind}-${counter}`);
    let filename = `${baseSlug}.${ext}`;
    while (usedFilenames.has(filename)) {
      counter += 1;
      filename = `${baseSlug}-${counter}.${ext}`;
    }
    usedFilenames.add(filename);
    counter += 1;

    urlToEntry.set(key, {
      sourceUrl: key,
      zipPath: `${langOpt.assetPrefix}/${filename}`,
      publicRef: `${langOpt.publicRefPrefix}/${filename}`,
      filename,
      kind,
      mimeType,
    });
  };

  // 1. Collect all media used in active page frames & elements
  for (const frame of page.frames) {
    if (frame.backgroundImage) {
      registerMedia(frame.backgroundImage, `${frame.name}-bg`, 'image');
    }
    if (frame.backgroundVideo) {
      registerMedia(frame.backgroundVideo, `${frame.name}-bg-video`, 'video');
    }
    for (const el of frame.elements) {
      if (!el.visible) continue;
      const p = el.props;
      if (p.imageSrc) registerMedia(p.imageSrc, `${el.name}-image`, 'image');
      if (p.videoSrc) registerMedia(p.videoSrc, `${el.name}-video`, 'video');
      if (p.audioSrc) registerMedia(p.audioSrc, `${el.name}-audio`, 'audio');
      if (p.avatarSrc) registerMedia(p.avatarSrc, `${el.name}-avatar`, 'image');
      if (p.backgroundImage) registerMedia(p.backgroundImage, `${el.name}-bg`, 'image');
      if (p.backgroundVideo) registerMedia(p.backgroundVideo, `${el.name}-bg-video`, 'video');
      if (p.backgroundAudio) registerMedia(p.backgroundAudio, `${el.name}-bg-audio`, 'audio');
      if (p.textImageSrc) registerMedia(p.textImageSrc, `${el.name}-text-img`, 'image');
      if (p.textVideoSrc) registerMedia(p.textVideoSrc, `${el.name}-text-vid`, 'video');
      if (Array.isArray(p.galleryImages)) {
        p.galleryImages.forEach((imgUrl, idx) =>
          registerMedia(imgUrl, `${el.name}-gallery-${idx + 1}`, 'image')
        );
      }
    }
  }

  // 2. Include any imported/uploaded assets in project.assets so imported images & videos always travel in ZIP
  for (const asset of project.assets || []) {
    if (asset?.url) {
      registerMedia(asset.url, asset.name || `imported-${asset.type}`, asset.type);
    }
  }

  // 3. Include any imported codebase assets if attached
  if (page.importedCode?.assets) {
    for (const [assetPath, assetUrl] of Object.entries(page.importedCode.assets)) {
      const nameOnly = assetPath.split('/').pop() || assetPath;
      const kind = /\.(mp4|webm|mov|ogv)$/i.test(nameOnly)
        ? 'video'
        : /\.(mp3|wav|ogg)$/i.test(nameOnly)
          ? 'audio'
          : /\.svg$/i.test(nameOnly)
            ? 'svg'
            : 'image';
      registerMedia(assetUrl, nameOnly, kind);
    }
  }

  const entries = Array.from(urlToEntry.values());
  const urlToPublicRef = new Map<string, string>();
  for (const entry of entries) {
    urlToPublicRef.set(entry.sourceUrl, entry.publicRef);
  }

  return { entries, urlToPublicRef };
}

function resolveMediaRef(url: string | undefined, urlToPublicRef?: Map<string, string>): string {
  if (!url) return '';
  const trimmed = url.trim();
  return urlToPublicRef?.get(trimmed) || trimmed;
}

function decodeBase64ToUint8Array(b64: string): Uint8Array {
  const clean = b64.replace(/\s+/g, '');
  if (typeof atob === 'function') {
    const bin = atob(clean);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) {
      bytes[i] = bin.charCodeAt(i);
    }
    return bytes;
  }
  return new Uint8Array(Buffer.from(clean, 'base64'));
}

function dataUriToBinary(dataUri: string): Uint8Array | null {
  const commaIdx = dataUri.indexOf(',');
  if (commaIdx === -1) return null;
  const header = dataUri.slice(5, commaIdx);
  const payload = dataUri.slice(commaIdx + 1);
  if (/;base64/i.test(header)) {
    try {
      return decodeBase64ToUint8Array(payload);
    } catch {
      return null;
    }
  }
  try {
    const decoded = decodeURIComponent(payload);
    return new TextEncoder().encode(decoded);
  } catch {
    return new TextEncoder().encode(payload);
  }
}

async function resolveAssetBytesForZip(entry: MediaAssetEntry): Promise<Uint8Array | string | null> {
  if (entry.sourceUrl.startsWith('data:')) {
    return dataUriToBinary(entry.sourceUrl);
  }
  if (typeof fetch === 'function') {
    try {
      const resp = await fetch(entry.sourceUrl);
      if (resp.ok) {
        const buf = await resp.arrayBuffer();
        return new Uint8Array(buf);
      }
    } catch {
      // Cross-origin URLs blocked by CORS keep external URL fallback
    }
  }
  return null;
}

export interface UsedComponentSummary {
  hasButton: boolean;
  hasInput: boolean;
  hasPassword: boolean;
  hasMedia: boolean;
  hasVideo: boolean;
  hasAudio: boolean;
  hasNavbar: boolean;
  hasCard: boolean;
  hasChart: boolean;
  hasTable: boolean;
  hasConnections: boolean;
  usedComponentLabels: string[];
}

export function detectUsedComponents(page: DesignPage): UsedComponentSummary {
  let hasButton = false;
  let hasInput = false;
  let hasPassword = false;
  let hasMedia = false;
  let hasVideo = false;
  let hasAudio = false;
  let hasNavbar = false;
  let hasCard = false;
  let hasChart = false;
  let hasTable = false;

  for (const frame of page.frames) {
    if (frame.backgroundImage) hasMedia = true;
    if (frame.backgroundVideo) {
      hasMedia = true;
      hasVideo = true;
    }
    for (const el of frame.elements) {
      if (!el.visible) continue;
      const t = el.type;
      const p = el.props;
      if (t === 'button') hasButton = true;
      if (
        t === 'input' ||
        t === 'password' ||
        t === 'searchbar' ||
        t === 'dropdown' ||
        t === 'form' ||
        t === 'checkbox' ||
        t === 'toggle' ||
        t === 'slider' ||
        t === 'radio'
      ) {
        hasInput = true;
      }
      if (t === 'password') hasPassword = true;
      if (
        t === 'image' ||
        t === 'video' ||
        t === 'audio' ||
        t === 'gallery' ||
        p.imageSrc ||
        p.videoSrc ||
        p.audioSrc ||
        p.avatarSrc ||
        p.backgroundImage ||
        p.backgroundVideo ||
        p.backgroundAudio ||
        p.textImageSrc ||
        p.textVideoSrc ||
        (p.galleryImages && p.galleryImages.length > 0)
      ) {
        hasMedia = true;
      }
      if (t === 'video' || p.videoSrc || p.backgroundVideo || p.textVideoSrc) hasVideo = true;
      if (t === 'audio' || p.audioSrc || p.backgroundAudio) hasAudio = true;
      if (t === 'navbar' || t === 'header' || t === 'footer' || t === 'sidebar' || t === 'tabs') {
        hasNavbar = true;
      }
      if (
        t === 'card' ||
        t === 'pricing-card' ||
        t === 'product-card' ||
        t === 'profile-card' ||
        t === 'modal'
      ) {
        hasCard = true;
      }
      if (t === 'chart') hasChart = true;
      if (t === 'table') hasTable = true;
    }
  }

  const hasConnections = page.connections.length > 0;
  const usedComponentLabels: string[] = [];
  if (hasButton) usedComponentLabels.push('ActionButton');
  if (hasInput) usedComponentLabels.push('FormField');
  if (hasMedia) usedComponentLabels.push('MediaBox');
  if (hasNavbar) usedComponentLabels.push('NavHeader');
  if (hasCard) usedComponentLabels.push('ContentCard');
  if (hasChart) usedComponentLabels.push('DataChart');
  if (hasTable) usedComponentLabels.push('DataTable');

  return {
    hasButton,
    hasInput,
    hasPassword,
    hasMedia,
    hasVideo,
    hasAudio,
    hasNavbar,
    hasCard,
    hasChart,
    hasTable,
    hasConnections,
    usedComponentLabels,
  };
}

function renderRichTextHtml(
  el: DesignElement,
  text: string,
  urlToPublicRef?: Map<string, string>
): string {
  const s = el.style;
  const p = el.props;
  const mode = s.textFillMode || 'solid';
  const safe = escapeHtml(text);

  if (mode === 'video' && p.textVideoSrc) {
    const vidSrc = resolveMediaRef(p.textVideoSrc, urlToPublicRef);
    const w = Math.max(80, Math.round(el.width - s.padding * 2));
    const h = Math.max(28, Math.round(el.height - s.padding * 2));
    const anchor = s.textAlign === 'center' ? 'middle' : s.textAlign === 'right' ? 'end' : 'start';
    const ax = s.textAlign === 'center' ? '50%' : s.textAlign === 'right' ? '96%' : '4%';
    const maskSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><text x="${ax}" y="50%" font-family="${escapeHtml(s.fontFamily)},sans-serif" font-size="${s.fontSize}" font-weight="${s.fontWeight}" text-anchor="${anchor}" dominant-baseline="central" fill="white">${safe}</text></svg>`;
    const maskUrl = `url("data:image/svg+xml;utf8,${encodeURIComponent(maskSvg)}")`;
    return `<span style="position:relative;display:block;width:100%;height:100%;-webkit-mask-image:${maskUrl};mask-image:${maskUrl};-webkit-mask-size:100% 100%;mask-size:100% 100%;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;"><video src="${escapeHtml(vidSrc)}" autoplay muted loop playsinline style="width:100%;height:100%;object-fit:cover;"></video></span>`;
  }

  if ((mode === 'image' && p.textImageSrc) || mode === 'gradient') {
    const imgSrc = resolveMediaRef(p.textImageSrc, urlToPublicRef);
    const fill =
      mode === 'image' && imgSrc
        ? `url('${escapeHtml(imgSrc)}') center/cover`
        : s.textGradient || 'linear-gradient(90deg,#22D3EE,#8B5CF6,#EC4899)';
    return `<span style="background:${fill};-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;color:transparent;">${safe}</span>`;
  }

  return `<span>${safe}</span>`;
}

function renderElementInnerHtml(
  el: DesignElement,
  urlToPublicRef?: Map<string, string>
): string {
  const p = el.props;
  switch (el.type) {
    case 'text':
      return renderRichTextHtml(el, p.text || 'Text', urlToPublicRef);
    case 'button':
      return renderRichTextHtml(el, p.text || 'Button', urlToPublicRef);
    case 'input': {
      const valAttr = serializeValidationAttr(p.inputValidation);
      return `<input type="text" placeholder="${escapeHtml(p.placeholder || 'Enter text...')}"${valAttr} style="width:100%;height:100%;background:transparent;border:none;outline:none;color:inherit;font:inherit;" />`;
    }
    case 'password': {
      const valAttr = serializeValidationAttr(p.inputValidation);
      return `<input type="password" autocomplete="current-password" spellcheck="false" data-hash-protected="true" placeholder="${escapeHtml(p.placeholder || 'Password')}"${valAttr} style="width:100%;height:100%;background:transparent;border:none;outline:none;color:inherit;font:inherit;" />`;
    }
    case 'searchbar': {
      const valAttr = serializeValidationAttr(p.inputValidation);
      return `<input type="search" placeholder="${escapeHtml(p.placeholder || 'Search...')}"${valAttr} style="width:100%;height:100%;background:transparent;border:none;outline:none;color:inherit;font:inherit;" />`;
    }
    case 'checkbox':
      return `<label style="display:flex;align-items:center;gap:8px;cursor:pointer;"><input type="checkbox" ${p.checked ? 'checked' : ''} /><span>${escapeHtml(p.text || 'Checkbox')}</span></label>`;
    case 'toggle':
      return `<div style="display:flex;align-items:center;justify-content:space-between;width:100%;"><span>${escapeHtml(p.text || 'Toggle')}</span><span style="width:38px;height:22px;border-radius:999px;background:${p.checked ? '#6D4AFF' : '#334155'};display:inline-block;"></span></div>`;
    case 'image': {
      const src = resolveMediaRef(p.imageSrc, urlToPublicRef);
      return src
        ? `<img src="${escapeHtml(src)}" alt="${escapeHtml(p.text || el.name)}" style="width:100%;height:100%;object-fit:cover;border-radius:inherit;display:block;" />`
        : `<span>${escapeHtml(p.text || 'Image')}</span>`;
    }
    case 'video': {
      const src = resolveMediaRef(p.videoSrc, urlToPublicRef);
      return src
        ? `<video src="${escapeHtml(src)}" controls autoplay muted loop playsinline style="width:100%;height:100%;object-fit:cover;border-radius:inherit;display:block;"></video>`
        : `<span>${escapeHtml(p.text || 'Video')}</span>`;
    }
    case 'audio': {
      const src = resolveMediaRef(p.audioSrc, urlToPublicRef);
      return src
        ? `<div style="display:flex;flex-direction:column;gap:6px;width:100%;"><span style="font-size:12px;font-weight:600;">${escapeHtml(p.text || 'Audio Track')}</span><audio src="${escapeHtml(src)}" controls style="width:100%;height:34px;"></audio></div>`
        : `<span>${escapeHtml(p.text || 'Audio')}</span>`;
    }
    case 'gallery': {
      const imgs = (p.galleryImages || []).map((g) => resolveMediaRef(g, urlToPublicRef)).filter(Boolean);
      return imgs.length
        ? `<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;width:100%;height:100%;">${imgs.map((g) => `<img src="${escapeHtml(g)}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:8px;" />`).join('')}</div>`
        : `<span>${escapeHtml(p.text || 'Gallery')}</span>`;
    }
    case 'svg':
      return p.svgMarkup || '';
    case 'navbar':
      return `<div style="display:flex;align-items:center;justify-content:space-between;width:100%;padding:0 16px;"><strong>${escapeHtml(p.text || 'Brand')}</strong><div style="display:flex;gap:16px;font-size:13px;opacity:0.85;">${(p.navLinks || []).map((l) => `<span>${escapeHtml(l)}</span>`).join('')}</div><button style="padding:6px 14px;border-radius:8px;border:none;background:#6D4AFF;color:#fff;font-weight:600;">${escapeHtml(p.ctaText || 'Start')}</button></div>`;
    case 'card':
      return `<div style="display:flex;flex-direction:column;gap:6px;"><strong style="font-size:15px;">${escapeHtml(p.text || 'Card Title')}</strong><p style="margin:0;font-size:12px;opacity:0.75;line-height:1.45;">${escapeHtml(p.subtitle || '')}</p></div>`;
    case 'pricing-card':
      return `<div style="display:flex;flex-direction:column;gap:10px;height:100%;justify-content:space-between;"><div><div style="font-size:16px;font-weight:700;">${escapeHtml(p.text || 'Pro')}</div><div style="font-size:32px;font-weight:800;margin-top:6px;">${escapeHtml(p.price || '$29')}<span style="font-size:13px;opacity:0.7;">${escapeHtml(p.period || '/mo')}</span></div><ul style="margin:12px 0 0;padding-left:16px;font-size:12px;opacity:0.85;">${(p.features || []).map((f) => `<li>${escapeHtml(f)}</li>`).join('')}</ul></div><button style="width:100%;padding:10px;border-radius:10px;border:none;background:linear-gradient(90deg,#6D4AFF,#22D3EE);color:#fff;font-weight:600;">${escapeHtml(p.ctaText || 'Choose Plan')}</button></div>`;
    case 'product-card': {
      const img = resolveMediaRef(p.imageSrc, urlToPublicRef);
      return `<div style="display:flex;flex-direction:column;gap:10px;height:100%;">${img ? `<img src="${escapeHtml(img)}" alt="${escapeHtml(p.text || '')}" style="width:100%;height:55%;object-fit:cover;border-radius:12px;" />` : ''}<div style="display:flex;justify-content:space-between;align-items:center;"><strong>${escapeHtml(p.text || 'Product')}</strong><strong style="color:#22D3EE;">${escapeHtml(p.price || '$99')}</strong></div><p style="margin:0;font-size:12px;opacity:0.72;">${escapeHtml(p.subtitle || '')}</p></div>`;
    }
    case 'profile-card': {
      const avatar = resolveMediaRef(p.avatarSrc || p.imageSrc, urlToPublicRef);
      return `<div style="display:flex;align-items:center;gap:14px;">${avatar ? `<img src="${escapeHtml(avatar)}" alt="${escapeHtml(p.text || '')}" style="width:52px;height:52px;border-radius:999px;object-fit:cover;" />` : ''}<div><strong style="display:block;font-size:15px;">${escapeHtml(p.text || 'Designer')}</strong><span style="font-size:12px;opacity:0.72;">${escapeHtml(p.subtitle || '')}</span></div></div>`;
    }
    case 'chart':
      return `<div style="display:flex;flex-direction:column;justify-content:space-between;height:100%;"><div><div style="font-size:12px;opacity:0.7;">${escapeHtml(p.text || 'Metric')}</div><div style="display:flex;align-items:baseline;gap:10px;margin-top:4px;"><strong style="font-size:28px;">${escapeHtml(p.metricValue || '24')}</strong><span style="font-size:12px;color:#10B981;">${escapeHtml(p.metricDelta || '+12%')}</span></div></div><svg viewBox="0 0 260 64" style="width:100%;height:64px;"><path d="M0 54 C40 42, 70 46, 110 30 C150 18, 195 28, 260 6" fill="none" stroke="#22D3EE" stroke-width="3"/></svg></div>`;
    default:
      return escapeHtml(p.text || el.name);
  }
}

export function generateStandaloneHTML(
  page: DesignPage,
  projectName: string,
  urlToPublicRef?: Map<string, string>,
  externalAssets?: { cssHref?: string; scriptSrc?: string }
): string {
  const firstFrameId = page.frames[0]?.id || '';
  const connMap = new Map<string, PrototypeConnection>();
  for (const c of page.connections) {
    connMap.set(c.fromElementId, c);
  }

  const framesHtml = page.frames
    .map((frame, index) => {
      const frameBgImg = resolveMediaRef(frame.backgroundImage, urlToPublicRef);
      const frameBgVid = resolveMediaRef(frame.backgroundVideo, urlToPublicRef);
      const bg =
        frame.backgroundType === 'gradient'
          ? frame.gradient
          : frame.backgroundType === 'image' && frameBgImg
            ? `url('${escapeHtml(frameBgImg)}') center/cover no-repeat`
            : frame.backgroundColor;

      const frameBgVideoTag =
        frame.backgroundType === 'video' && frameBgVid
          ? `      <video src="${escapeHtml(frameBgVid)}" autoplay muted loop playsinline style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none;z-index:0;"></video>\n`
          : '';

      const elementsHtml = [...frame.elements]
        .filter((e) => e.visible)
        .sort((a, b) => a.zIndex - b.zIndex)
        .map((el) => {
          const conn = connMap.get(el.id);
          const hasCustomAction = Boolean(
            el.props.customScript ||
              (el.props.inputValidation && el.props.inputValidation.mode !== 'any') ||
              el.type === 'button'
          );
          const navTarget = conn ? (conn.action === 'back' ? '__back__' : conn.toFrameId) : '';
          const clickAttr =
            conn || hasCustomAction
              ? ` onclick="dxHandleClick(this, '${escapeHtml(navTarget)}')"`
              : '';
          const scriptAttr = el.props.customScript
            ? ` data-dx-script="${escapeHtml(el.props.customScript)}"`
            : '';
          const btnValAttr = serializeValidationAttr(el.props.inputValidation);
          const cursor = conn || el.type === 'button' || el.props.customScript ? 'pointer' : 'default';
          const bgStyle = computeElementBackground(el);
          const shadow = computeElementBoxShadow(el);
          const textShadow = computeCombinedTextShadow(el);
          const animClass =
            el.animation.entrance !== 'none' ? ` dx-anim-${el.animation.entrance}` : '';
          const hoverClass = el.animation.hover !== 'none' ? ` dx-hover-${el.animation.hover}` : '';
          const isFlexCenter =
            el.type === 'button' ||
            el.type === 'icon' ||
            el.type === 'input' ||
            el.type === 'password' ||
            el.type === 'searchbar';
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
            el.style.textTransform && el.style.textTransform !== 'none'
              ? `text-transform:${el.style.textTransform}`
              : '',
            (el.style.textStrokeWidth ?? 0) > 0
              ? `-webkit-text-stroke:${el.style.textStrokeWidth}px ${el.style.textStrokeColor || '#0F172A'}`
              : '',
            `color:${el.style.color}`,
            textShadow ? `text-shadow:${textShadow}` : '',
            el.animation.customAnimationName
              ? `animation-name:${el.animation.customAnimationName};animation-duration:${el.animation.duration}s;animation-timing-function:${el.animation.easing};animation-delay:${el.animation.delay}s;animation-iteration-count:${el.animation.iterationCount};animation-fill-mode:both`
              : '',
            isFlexCenter
              ? `display:flex;align-items:center;justify-content:${el.style.textAlign === 'center' ? 'center' : 'flex-start'}`
              : '',
            `cursor:${cursor}`,
            `box-sizing:border-box`,
            `overflow:hidden`,
          ]
            .filter(Boolean)
            .join(';');

          const bgImg = resolveMediaRef(el.props.backgroundImage, urlToPublicRef);
          const bgVid = resolveMediaRef(el.props.backgroundVideo, urlToPublicRef);
          const bgAud = resolveMediaRef(el.props.backgroundAudio, urlToPublicRef);

          const bgMediaHtml = [
            bgImg
              ? `<div style="position:absolute;inset:0;background:url('${escapeHtml(bgImg)}') center/cover no-repeat;pointer-events:none;z-index:0;"></div>`
              : '',
            bgVid
              ? `<video src="${escapeHtml(bgVid)}" autoplay muted loop playsinline style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none;z-index:0;"></video>`
              : '',
            bgAud ? `<audio src="${escapeHtml(bgAud)}" loop preload="auto"></audio>` : '',
          ]
            .filter(Boolean)
            .join('');

          const motionAttr =
            el.animation.motionPath?.enabled && el.animation.motionPath.points.length >= 2
              ? ` data-dx-motion="${escapeHtml(JSON.stringify(el.animation.motionPath))}"`
              : '';
          const scriptLangAttr = el.props.customScriptLanguage
            ? ` data-dx-script-lang="${escapeHtml(el.props.customScriptLanguage)}"`
            : '';

          return `      <div id="${el.id}" class="dx-el${animClass}${hoverClass}" style="${inlineStyle}"${clickAttr}${scriptAttr}${scriptLangAttr}${motionAttr}${btnValAttr}>${bgMediaHtml}<div style="position:relative;z-index:2;width:100%;height:100%;display:inherit;align-items:inherit;justify-content:inherit;">${renderElementInnerHtml(el, urlToPublicRef)}</div></div>`;
        })
        .join('\n');

      // Group elements clipped inside a square/container clipBox if motionPath.clipToBoxId is set
      return `    <section class="dx-frame ${index === 0 ? 'is-active' : ''}" data-frame-id="${frame.id}" style="width:${frame.width}px;height:${frame.height}px;border-radius:${frame.borderRadius}px;background:${bg};">
${frameBgVideoTag}${elementsHtml}
    </section>`;
    })
    .join('\n\n');

  const inlineStyleTag = externalAssets?.cssHref
    ? `  <link rel="stylesheet" href="${externalAssets.cssHref}" />`
    : `  <style>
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
  </style>`;

  const scriptSection = externalAssets?.scriptSrc
    ? `  <script src="${externalAssets.scriptSrc}"></script>`
    : `  <script>
    const dxHistory = ['${firstFrameId}'];
    function dxShowToast(msg, isError) {
      const el = document.createElement('div');
      el.textContent = msg;
      el.style.cssText = 'position:fixed;bottom:20px;left:50%;transform:translateX(-50%);z-index:9999;padding:10px 16px;border-radius:10px;font-size:12px;font-weight:600;color:#fff;background:' + (isError ? '#9f1239' : '#0f172a') + ';border:1px solid rgba(255,255,255,0.2);box-shadow:0 12px 30px rgba(0,0,0,0.45);';
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 3200);
    }
    function dxValidateValue(val, rule) {
      if (!rule || rule.mode === 'any') return { valid: true };
      const trimmed = (val || '').trim();
      if (!trimmed) return { valid: false, reason: rule.errorMessage || 'This field is required' };
      if (rule.minLength && trimmed.length < rule.minLength) return { valid: false, reason: rule.errorMessage || ('Min ' + rule.minLength + ' chars required') };
      if (rule.mode === 'numbers' && !/^\\d+$/.test(trimmed)) return { valid: false, reason: rule.errorMessage || 'Numbers only allowed' };
      if (rule.mode === 'text' && !/^[a-zA-Z\\s\\u0B80-\\u0BFF]+$/.test(val)) return { valid: false, reason: rule.errorMessage || 'Letters only allowed' };
      if (rule.mode === 'alphanumeric' && !/^[a-zA-Z0-9\\s\\u0B80-\\u0BFF]+$/.test(val)) return { valid: false, reason: rule.errorMessage || 'Letters and numbers only' };
      if (rule.mode === 'email-at' && (!val.includes('@') || val.startsWith('@') || val.endsWith('@'))) return { valid: false, reason: rule.errorMessage || 'Must include @ symbol' };
      if (rule.mode === 'custom') {
        if (rule.requiredChars) {
          const tokens = rule.requiredChars.split(/[,\\s]+/).filter(Boolean);
          const chars = tokens.length === 1 && tokens[0].length > 1 ? tokens[0].split('') : tokens;
          const missing = chars.filter(c => !val.includes(c));
          if (missing.length) return { valid: false, reason: rule.errorMessage || ('Must include: ' + missing.join(' ')) };
        }
        if (rule.customRegex) {
          try { if (!new RegExp(rule.customRegex).test(val)) return { valid: false, reason: rule.errorMessage || 'Invalid format' }; } catch (e) {}
        }
      }
      return { valid: true };
    }
    function dxHandleClick(el, navTarget) {
      const frame = el.closest('.dx-frame') || document;
      let btnRule = null;
      try { if (el.dataset.dxValidation) btnRule = JSON.parse(el.dataset.dxValidation); } catch (e) {}
      const inputs = {};
      const fields = frame.querySelectorAll('input');
      for (const f of fields) {
        inputs[f.placeholder || f.id || 'input'] = f.value;
        let rule = btnRule;
        try { if (f.dataset.dxValidation) rule = JSON.parse(f.dataset.dxValidation); } catch (e) {}
        if (rule) {
          const check = dxValidateValue(f.value, rule);
          if (!check.valid) {
            f.style.outline = '1.5px solid #fb7185';
            dxShowToast(check.reason, true);
            return;
          }
          f.style.outline = 'none';
        }
      }
      if (el.dataset.dxScript) {
        const lang = (el.dataset.dxScriptLang || 'javascript').toLowerCase();
        const code = el.dataset.dxScript;
        try {
          if (lang === 'python') {
            const prints = Array.from(code.matchAll(/print\s*\(([^)]*)\)/g));
            if (prints.length) {
              prints.forEach(m => dxShowToast(m[1].replace(/^['"]|['"]$/g, ''), false));
            } else {
              dxShowToast('Python script ran!', false);
            }
          } else if (lang === 'java') {
            const prints = Array.from(code.matchAll(/System\.out\.println?\s*\(([^)]*)\)/g));
            if (prints.length) {
              prints.forEach(m => dxShowToast(m[1].replace(/^['"]|['"]$/g, ''), false));
            } else {
              dxShowToast('Java script ran!', false);
            }
          } else {
            const cleaned = lang === 'react'
              ? code.replace(/import\s+[\s\S]*?from\s+['"][^'"]+['"];?/g, '').replace(/export\s+default\s+/g, '')
              : code;
            const fn = new Function('inputs', 'toast', 'navigate', 'goBack', 'alert', cleaned);
            fn(inputs, dxShowToast, dxNavigate, dxGoBack, (m) => dxShowToast(String(m), false));
          }
        } catch (err) {
          dxShowToast('Script error: ' + err.message, true);
          return;
        }
      }
      if (navTarget === '__back__') dxGoBack();
      else if (navTarget) dxNavigate(navTarget);
    }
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
    // Motion Path (Animation Line) + Clip Box Runtime
    (function dxInitMotionPaths() {
      const moving = Array.from(document.querySelectorAll('[data-dx-motion]'));
      if (!moving.length) return;
      const startTs = performance.now();
      moving.forEach((node) => {
        try {
          const mp = JSON.parse(node.dataset.dxMotion || '{}');
          if (mp.clipToBoxId) {
            const box = document.getElementById(mp.clipToBoxId);
            if (box) {
              const clipWrap = document.createElement('div');
              clipWrap.style.cssText = 'position:absolute;left:' + box.style.left + ';top:' + box.style.top + ';width:' + box.style.width + ';height:' + box.style.height + ';border-radius:' + (box.style.borderRadius || '0px') + ';overflow:hidden;pointer-events:none;z-index:' + (box.style.zIndex || 2) + ';';
              box.parentElement.appendChild(clipWrap);
              node.dataset.dxClipOx = String(parseFloat(box.style.left || '0'));
              node.dataset.dxClipOy = String(parseFloat(box.style.top || '0'));
              node.style.pointerEvents = 'auto';
              clipWrap.appendChild(node);
            }
          }
        } catch (e) {}
      });
      function dxEase(t, mode) {
        var c = Math.max(0, Math.min(1, t));
        if (mode === 'ease-in') return c * c;
        if (mode === 'ease-out') return 1 - (1 - c) * (1 - c);
        if (mode === 'ease-in-out' || mode === 'ease') return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
        return c;
      }
      function tick(now) {
        const elapsed = (now - startTs) / 1000;
        for (const node of moving) {
          try {
            const mp = JSON.parse(node.dataset.dxMotion || '{}');
            const pts = mp.points || [];
            if (!mp.enabled || pts.length < 2) continue;
            const speed = Math.max(0.2, mp.speedScale || 1);
            const dur = Math.max(0.15, (mp.duration || 2.5) / speed);
            const delay = Math.max(0, mp.delay || 0);
            if (elapsed < delay) continue;
            const active = elapsed - delay;
            const maxCycles = mp.loop ? (mp.loopCount === 'infinite' ? Infinity : Math.max(1, Number(mp.loopCount) || 1)) : 1;
            const raw = active / dur;
            const done = raw >= maxCycles;
            const cycleIdx = done ? Math.max(0, maxCycles - 1) : Math.floor(raw);
            let t = done ? 1 : raw - cycleIdx;
            if (mp.direction === 'reverse' || (mp.direction === 'alternate' && cycleIdx % 2 === 1)) t = 1 - t;
            t = dxEase(t, mp.easing || 'linear');
            let total = 0; const lens = [];
            for (let i = 0; i < pts.length - 1; i++) { const l = Math.hypot(pts[i+1].x - pts[i].x, pts[i+1].y - pts[i].y); lens.push(l); total += l; }
            const targetDist = t * total;
            let acc = 0, cx = pts[0].x, cy = pts[0].y, angleDeg = 0;
            for (let i = 0; i < lens.length; i++) {
              if (acc + lens[i] >= targetDist || i === lens.length - 1) {
                const lt = lens[i] > 0 ? Math.max(0, Math.min(1, (targetDist - acc) / lens[i])) : 0;
                cx = pts[i].x + (pts[i+1].x - pts[i].x) * lt;
                cy = pts[i].y + (pts[i+1].y - pts[i].y) * lt;
                angleDeg = (Math.atan2(pts[i+1].y - pts[i].y, pts[i+1].x - pts[i].x) * 180) / Math.PI;
                break;
              }
              acc += lens[i];
            }
            const w = parseFloat(node.style.width || '40');
            const h = parseFloat(node.style.height || '40');
            const ox = parseFloat(node.dataset.dxClipOx || '0');
            const oy = parseFloat(node.dataset.dxClipOy || '0');
            node.style.left = Math.round(cx - w / 2 - ox) + 'px';
            node.style.top = Math.round(cy - h / 2 - oy) + 'px';
            if (mp.orientAlongPath || mp.rotateAlongPath) {
              node.style.transform = 'rotate(' + angleDeg.toFixed(1) + 'deg)';
            }
            node.style.visibility = mp.hideAtEnd && (done || (!done && (raw - cycleIdx) >= 0.992)) ? 'hidden' : 'visible';
          } catch (e) {}
        }
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    })();
  </script>`;

  const googleFontsHref = buildGoogleFontsHrefForPage(page);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="referrer" content="no-referrer" />
  <title>${escapeHtml(projectName)} — ${escapeHtml(page.name)}</title>
  <link href="${googleFontsHref}" rel="stylesheet" />
${inlineStyleTag}
</head>
<body>
${framesHtml}

${scriptSection}
</body>
</html>`;
}

export function generateCSSCode(page: DesignPage): string {
  const rules: string[] = [
    `/* Generated Stylesheet for ${page.name} */`,
    `:root {`,
    `  --dx-bg: #070a12;`,
    `  --dx-accent: #6d4aff;`,
    `  --dx-cyan: #22d3ee;`,
    `}`,
    ``,
    `* { box-sizing: border-box; }`,
    `body { margin: 0; min-height: 100vh; background: var(--dx-bg); color: #f8fafc; font-family: 'Plus Jakarta Sans', sans-serif; }`,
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
      rules.push(
        `  border: ${el.style.borderWidth}px ${el.style.borderStyle} ${el.style.borderColor};`
      );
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

function buildReactElementJsx(
  el: DesignElement,
  conn: PrototypeConnection | undefined,
  urlToPublicRef?: Map<string, string>,
  isTypeScript = true
): { jsx: string; usedImports: Set<string> } {
  const usedImports = new Set<string>();
  const onClickProp = conn
    ? conn.action === 'back'
      ? ` onClick={onBack}`
      : ` onClick={() => onNavigate('${conn.toFrameId}')}`
    : '';

  const styleObj: Record<string, string | number> = {
    position: 'absolute',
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
    boxSizing: 'border-box',
    overflow: 'hidden',
  };
  if (el.rotation) styleObj.transform = `rotate(${el.rotation}deg)`;
  if (el.style.glassmorphism || el.style.backdropBlur > 0) {
    styleObj.backdropFilter = `blur(${el.style.backdropBlur || 12}px)`;
  }
  const shadow = computeElementBoxShadow(el);
  if (shadow !== 'none') styleObj.boxShadow = shadow;
  const textShadow = computeCombinedTextShadow(el);
  if (textShadow) styleObj.textShadow = textShadow;

  const styleStr = JSON.stringify(styleObj);
  const bgImg = resolveMediaRef(el.props.backgroundImage, urlToPublicRef);
  const bgVid = resolveMediaRef(el.props.backgroundVideo, urlToPublicRef);
  const imgSrc = resolveMediaRef(el.props.imageSrc, urlToPublicRef);
  const vidSrc = resolveMediaRef(el.props.videoSrc, urlToPublicRef);
  const audSrc = resolveMediaRef(el.props.audioSrc, urlToPublicRef);
  const avatarSrc = resolveMediaRef(el.props.avatarSrc || el.props.imageSrc, urlToPublicRef);
  const textImgSrc = resolveMediaRef(el.props.textImageSrc, urlToPublicRef);
  const textVidSrc = resolveMediaRef(el.props.textVideoSrc, urlToPublicRef);

  const bgMediaLayer = [
    bgImg
      ? `<img src=${JSON.stringify(bgImg)} alt="" className="absolute inset-0 w-full h-full object-cover pointer-events-none" />`
      : '',
    bgVid
      ? `<video src=${JSON.stringify(bgVid)} autoPlay muted loop playsInline className="absolute inset-0 w-full h-full object-cover pointer-events-none" />`
      : '',
  ]
    .filter(Boolean)
    .join('');

  if (el.type === 'button') {
    usedImports.add('ActionButton');
    const customScriptProp = el.props.customScript
      ? ` customScript={${JSON.stringify(el.props.customScript)}}`
      : '';
    return {
      usedImports,
      jsx: `      <ActionButton${onClickProp}${customScriptProp} style={${styleStr}} bgImage={${JSON.stringify(bgImg || undefined)}} bgVideo={${JSON.stringify(bgVid || undefined)}}>${escapeHtml(el.props.text || el.name)}</ActionButton>`,
    };
  }

  if (el.type === 'input' || el.type === 'password' || el.type === 'searchbar') {
    usedImports.add('FormField');
    const mode = el.type === 'password' ? 'password' : el.type === 'searchbar' ? 'search' : 'text';
    const validationProp =
      el.props.inputValidation && el.props.inputValidation.mode !== 'any'
        ? ` validationRule={${JSON.stringify(el.props.inputValidation)}}`
        : '';
    return {
      usedImports,
      jsx: `      <FormField mode="${mode}" placeholder=${JSON.stringify(el.props.placeholder || el.name)}${validationProp} style={${styleStr}} />`,
    };
  }

  if (el.type === 'image' || el.type === 'video' || el.type === 'audio') {
    usedImports.add('MediaBox');
    const kind = el.type;
    const src = el.type === 'video' ? vidSrc : el.type === 'audio' ? audSrc : imgSrc;
    return {
      usedImports,
      jsx: `      <MediaBox kind="${kind}" src=${JSON.stringify(src)} alt=${JSON.stringify(el.props.text || el.name)}${onClickProp} style={${styleStr}} />`,
    };
  }

  if (el.type === 'navbar') {
    usedImports.add('NavHeader');
    return {
      usedImports,
      jsx: `      <NavHeader brand=${JSON.stringify(el.props.text || 'Brand')} links={${JSON.stringify(el.props.navLinks || ['Home', 'Features', 'Pricing'])}} ctaText=${JSON.stringify(el.props.ctaText || 'Start')} style={${styleStr}} />`,
    };
  }

  if (
    el.type === 'card' ||
    el.type === 'pricing-card' ||
    el.type === 'product-card' ||
    el.type === 'profile-card'
  ) {
    usedImports.add('ContentCard');
    return {
      usedImports,
      jsx: `      <ContentCard variant="${el.type}" title=${JSON.stringify(el.props.text || el.name)} subtitle=${JSON.stringify(el.props.subtitle || '')} price=${JSON.stringify(el.props.price || '')} period=${JSON.stringify(el.props.period || '')} imageSrc=${JSON.stringify(el.type === 'profile-card' ? avatarSrc : imgSrc)} features={${JSON.stringify(el.props.features || [])}} ctaText=${JSON.stringify(el.props.ctaText || '')}${onClickProp} style={${styleStr}} />`,
    };
  }

  if (el.type === 'chart') {
    usedImports.add('DataChart');
    return {
      usedImports,
      jsx: `      <DataChart title=${JSON.stringify(el.props.text || 'Analytics')} value=${JSON.stringify(el.props.metricValue || '24')} delta=${JSON.stringify(el.props.metricDelta || '+12%')} data={${JSON.stringify(el.props.chartData || [24, 38, 32, 56, 48, 78, 92])}} style={${styleStr}} />`,
    };
  }

  // Rich text with image/video/gradient fill
  const mode = el.style.textFillMode || 'solid';
  if (mode === 'video' && textVidSrc) {
    usedImports.add('MediaBox');
    return {
      usedImports,
      jsx: `      <div${onClickProp} className="${conn ? 'cursor-pointer' : ''}" style={${styleStr}}>${bgMediaLayer}<MediaBox kind="video" src=${JSON.stringify(textVidSrc)} alt=${JSON.stringify(el.props.text || el.name)} style={{ position: 'relative', zIndex: 2, width: '100%', height: '100%' }} /></div>`,
    };
  }

  const labelContent =
    mode === 'image' && textImgSrc
      ? `<span style={{ background: \`url(${JSON.stringify(textImgSrc)}) center/cover\`, WebkitBackgroundClip: 'text', backgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>${escapeHtml(el.props.text || el.name)}</span>`
      : mode === 'gradient'
        ? `<span style={{ background: ${JSON.stringify(el.style.textGradient || 'linear-gradient(90deg,#22D3EE,#8B5CF6,#EC4899)')}, WebkitBackgroundClip: 'text', backgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>${escapeHtml(el.props.text || el.name)}</span>`
        : escapeHtml(el.props.text || el.props.subtitle || el.name);

  if (el.type === 'svg' && el.props.svgMarkup) {
    return {
      usedImports,
      jsx: `      <div${onClickProp} className="${conn ? 'cursor-pointer' : ''}" style={${styleStr}} dangerouslySetInnerHTML={{ __html: ${JSON.stringify(el.props.svgMarkup)} }} />`,
    };
  }

  return {
    usedImports,
    jsx: `      <div${onClickProp} className="${conn ? 'cursor-pointer' : ''}" style={${styleStr}}>${bgMediaLayer}<span style={{ position: 'relative', zIndex: 2 }}>${labelContent}</span></div>`,
  };
}

export function generateReactComponentForFrame(
  frame: DesignFrame,
  connections: PrototypeConnection[],
  overrideComponentName?: string,
  options?: {
    urlToPublicRef?: Map<string, string>;
    isTypeScript?: boolean;
    useModularComponents?: boolean;
    componentsImportPrefix?: string;
    includeUseClient?: boolean;
  }
): { componentName: string; code: string } {
  const isTs = options?.isTypeScript !== false;
  const useModular = options?.useModularComponents !== false;
  const importPrefix = options?.componentsImportPrefix || '../components/ui';
  const componentName = overrideComponentName || safeComponentName(frame.name, 'DesignScreen');
  const frameConnections = connections.filter((c) => c.fromFrameId === frame.id);
  const connByEl = new Map(frameConnections.map((c) => [c.fromElementId, c]));

  const frameBgImg = resolveMediaRef(frame.backgroundImage, options?.urlToPublicRef);
  const frameBgVid = resolveMediaRef(frame.backgroundVideo, options?.urlToPublicRef);
  const bg =
    frame.backgroundType === 'gradient'
      ? frame.gradient
      : frame.backgroundType === 'image' && frameBgImg
        ? `url('${frameBgImg}') center/cover no-repeat`
        : frame.backgroundColor;

  const allUsedImports = new Set<string>();
  const elementsJsx = [...frame.elements]
    .filter((e) => e.visible)
    .sort((a, b) => a.zIndex - b.zIndex)
    .map((el) => {
      const conn = connByEl.get(el.id);
      if (useModular) {
        const built = buildReactElementJsx(el, conn, options?.urlToPublicRef, isTs);
        built.usedImports.forEach((imp) => allUsedImports.add(imp));
        return built.jsx;
      }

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
      const styleStr = JSON.stringify(styleObj);

      if (el.type === 'video') {
        const src = resolveMediaRef(el.props.videoSrc, options?.urlToPublicRef);
        return `      <video src=${JSON.stringify(src)} controls autoPlay muted loop playsInline className="absolute object-cover" style={${styleStr}} />`;
      }
      if (el.type === 'image') {
        const src = resolveMediaRef(el.props.imageSrc, options?.urlToPublicRef);
        return `      <img src=${JSON.stringify(src)} alt=${JSON.stringify(el.props.text || el.name)}${onClickProp} className="absolute object-cover" style={${styleStr}} />`;
      }
      return `      <div${onClickProp} className="absolute overflow-hidden" style={${styleStr}}>${escapeHtml(el.props.text || el.props.subtitle || el.name)}</div>`;
    })
    .join('\n');

  const componentImports = Array.from(allUsedImports)
    .sort()
    .map((name) => `import { ${name} } from '${importPrefix}/${name}';`)
    .join('\n');

  const frameBgVideoJsx =
    frame.backgroundType === 'video' && frameBgVid
      ? `      <video src=${JSON.stringify(frameBgVid)} autoPlay muted loop playsInline className="absolute inset-0 w-full h-full object-cover pointer-events-none" />\n`
      : '';

  const useClientHeader = options?.includeUseClient ? `'use client';\n\n` : '';
  const tsInterface = isTs
    ? `\ninterface ${componentName}Props {\n  onNavigate: (frameId: string) => void;\n  onBack: () => void;\n}\n\nexport const ${componentName}: React.FC<${componentName}Props> = ({ onNavigate, onBack }) => {`
    : `\nexport function ${componentName}({ onNavigate, onBack }) {`;

  const code = `${useClientHeader}import React from 'react';
${componentImports ? `${componentImports}\n` : ''}${tsInterface}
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
${frameBgVideoJsx}${elementsJsx}
    </div>
  );
${isTs ? '};' : '}'}
`;

  return { componentName, code };
}

export function generateReactAppCode(page: DesignPage, isTypeScript = true): string {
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

  const historyHook = isTypeScript
    ? `const [history, setHistory] = useState<string[]>(['${screenEntries[0]?.id || ''}']);`
    : `const [history, setHistory] = useState(['${screenEntries[0]?.id || ''}']);`;

  const navFn = isTypeScript
    ? `const navigateTo = (frameId: string) => {\n    setHistory((prev) => [...prev, frameId]);\n  };`
    : `const navigateTo = (frameId) => {\n    setHistory((prev) => [...prev, frameId]);\n  };`;

  const navButtons =
    screenEntries.length > 1
      ? `      <div className="flex items-center gap-2">\n        ${screenEntries
          .map(
            (s) =>
              `<button onClick={() => setHistory(['${s.id}'])} className={\`px-3 py-1.5 rounded-lg text-xs font-medium \${activeFrame === '${s.id}' ? 'bg-violet-600 text-white' : 'bg-white/5 text-slate-300'}\`}>${s.name}</button>`
          )
          .join('\n        ')}\n      </div>\n`
      : '';

  return `import React, { useState } from 'react';
${imports}

export default function App() {
  ${historyHook}
  const activeFrame = history[history.length - 1];

  ${navFn}

  const goBack = () => {
    setHistory((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
  };

  return (
    <main className="min-h-screen bg-[#070A12] text-white flex flex-col items-center justify-center p-8 gap-6">
${navButtons}${switchCases}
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
      const hasShadow = (el.style.shadow && el.style.shadow !== 'none') || el.style.neumorphism;
      const filterAttr = hasShadow ? ' filter="url(#dx_soft_shadow)"' : '';

      const x = Math.round(el.x);
      const y = Math.round(el.y);
      const w = Math.round(el.width);
      const h = Math.round(el.height);
      const cx = x + w / 2;
      const cy = y + h / 2;
      const rot = el.rotation ? ` transform="rotate(${el.rotation} ${cx} ${cy})"` : '';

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

      const approxCharsPerLine = Math.max(
        8,
        Math.floor((w - el.style.padding * 2) / Math.max(6, el.style.fontSize * 0.56))
      );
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
  <title>${escapeHtml(frame.name)} — Vector Export</title>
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
  sourceUrl?: string;
}

function generateUsedReactUiComponents(
  used: UsedComponentSummary,
  isTypeScript: boolean,
  includeUseClient = false
): VirtualProjectFile[] {
  const ext = isTypeScript ? 'tsx' : 'jsx';
  const prefix = includeUseClient ? `'use client';\n\n` : '';
  const files: VirtualProjectFile[] = [];

  if (used.hasButton) {
    files.push({
      path: `${includeUseClient ? 'src/components/ui' : 'src/components/ui'}/ActionButton.${ext}`,
      language: ext,
      category: 'components',
      content: `${prefix}import React from 'react';

${
  isTypeScript
    ? `interface ActionButtonProps {
  children: React.ReactNode;
  style?: React.CSSProperties;
  bgImage?: string;
  bgVideo?: string;
  customScript?: string;
  onClick?: () => void;
}

export const ActionButton: React.FC<ActionButtonProps> = ({ children, style, bgImage, bgVideo, customScript, onClick }) => {`
    : `export function ActionButton({ children, style, bgImage, bgVideo, customScript, onClick }) {`
}
  const handlePress = () => {
    if (customScript) {
      try {
        const fn = new Function('toast', 'alert', customScript);
        fn((m${isTypeScript ? ': string' : ''}) => console.info(m), (m${isTypeScript ? ': unknown' : ''}) => console.info(String(m)));
      } catch (err) {
        console.error('Button script error:', err);
      }
    }
    onClick?.();
  };

  return (
    <button
      type="button"
      onClick={handlePress}
      className="flex items-center justify-center cursor-pointer transition-transform hover:-translate-y-0.5 active:scale-[0.98]"
      style={style}
    >
      {bgImage && <img src={bgImage} alt="" className="absolute inset-0 w-full h-full object-cover pointer-events-none" />}
      {bgVideo && <video src={bgVideo} autoPlay muted loop playsInline className="absolute inset-0 w-full h-full object-cover pointer-events-none" />}
      <span className="relative z-10">{children}</span>
    </button>
  );
${isTypeScript ? '};' : '}'}
`,
    });
  }

  if (used.hasInput) {
    files.push({
      path: `src/components/ui/FormField.${ext}`,
      language: ext,
      category: 'components',
      content: `${prefix}import React, { useState } from 'react';

${
  isTypeScript
    ? `interface ValidationRule {
  mode: 'any' | 'numbers' | 'text' | 'alphanumeric' | 'email-at' | 'custom';
  requiredChars?: string;
  customRegex?: string;
  minLength?: number;
  errorMessage?: string;
}

interface FormFieldProps {
  mode?: 'text' | 'password' | 'search' | 'textarea';
  placeholder?: string;
  validationRule?: ValidationRule;
  style?: React.CSSProperties;
}

export const FormField: React.FC<FormFieldProps> = ({ mode = 'text', placeholder, validationRule, style }) => {`
    : `export function FormField({ mode = 'text', placeholder, validationRule, style }) {`
}
  const [value, setValue] = useState('');
  const [error, setError] = useState${isTypeScript ? '<string | null>' : ''}(null);

  const validate = (nextVal${isTypeScript ? ': string' : ''}) => {
    if (!validationRule || validationRule.mode === 'any' || !nextVal) {
      setError(null);
      return;
    }
    if (validationRule.mode === 'numbers' && !/^\\d+$/.test(nextVal.trim())) {
      setError(validationRule.errorMessage || 'Numbers only allowed');
      return;
    }
    if (validationRule.mode === 'text' && !/^[a-zA-Z\\s\\u0B80-\\u0BFF]+$/.test(nextVal)) {
      setError(validationRule.errorMessage || 'Letters only allowed');
      return;
    }
    if (validationRule.mode === 'alphanumeric' && !/^[a-zA-Z0-9\\s]+$/.test(nextVal)) {
      setError(validationRule.errorMessage || 'Letters and numbers only');
      return;
    }
    if (validationRule.mode === 'email-at' && !nextVal.includes('@')) {
      setError(validationRule.errorMessage || 'Must include @ symbol');
      return;
    }
    setError(null);
  };

  if (mode === 'textarea') {
    return (
      <textarea
        value={value}
        onChange={(e) => { setValue(e.target.value); validate(e.target.value); }}
        placeholder={placeholder}
        className="outline-none resize-none"
        style={style}
      />
    );
  }
  return (
    <div style={style} className="flex flex-col justify-center">
      <input
        type={mode}
        value={value}
        onChange={(e) => { setValue(e.target.value); validate(e.target.value); }}
        placeholder={placeholder}
        autoComplete={mode === 'password' ? 'current-password' : 'off'}
        className="w-full bg-transparent outline-none"
      />
      {error && <span className="text-[10px] text-rose-400 truncate">{error}</span>}
    </div>
  );
${isTypeScript ? '};' : '}'}
`,
    });
  }

  if (used.hasMedia) {
    files.push({
      path: `src/components/ui/MediaBox.${ext}`,
      language: ext,
      category: 'components',
      content: `${prefix}import React from 'react';

${
  isTypeScript
    ? `interface MediaBoxProps {
  kind: 'image' | 'video' | 'audio';
  src: string;
  alt?: string;
  roundedFull?: boolean;
  style?: React.CSSProperties;
  onClick?: () => void;
}

export const MediaBox: React.FC<MediaBoxProps> = ({ kind, src, alt = '', roundedFull, style, onClick }) => {`
    : `export function MediaBox({ kind, src, alt = '', roundedFull, style, onClick }) {`
}
  if (kind === 'video') {
    return (
      <video
        src={src}
        controls
        autoPlay
        muted
        loop
        playsInline
        onClick={onClick}
        className="object-cover block"
        style={style}
      />
    );
  }
  if (kind === 'audio') {
    return (
      <div className="flex flex-col justify-center gap-1" style={style}>
        <span className="text-xs font-semibold truncate">{alt || 'Audio'}</span>
        <audio src={src} controls className="w-full h-8" />
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      onClick={onClick}
      className={\`object-cover block \${roundedFull ? 'rounded-full' : ''}\`}
      style={style}
    />
  );
${isTypeScript ? '};' : '}'}
`,
    });
  }

  if (used.hasNavbar) {
    files.push({
      path: `src/components/ui/NavHeader.${ext}`,
      language: ext,
      category: 'components',
      content: `${prefix}import React from 'react';

${
  isTypeScript
    ? `interface NavHeaderProps {
  brand: string;
  links: string[];
  ctaText: string;
  style?: React.CSSProperties;
}

export const NavHeader: React.FC<NavHeaderProps> = ({ brand, links, ctaText, style }) => (`
    : `export function NavHeader({ brand, links = [], ctaText, style }) { return (`
}
  <header className="flex items-center justify-between px-4" style={style}>
    <strong className="font-bold">{brand}</strong>
    <nav className="flex items-center gap-4 text-xs opacity-85">
      {links.map((item) => (
        <span key={item} className="cursor-pointer hover:opacity-100">{item}</span>
      ))}
    </nav>
    <button type="button" className="px-3 py-1.5 rounded-lg bg-violet-600 text-white text-xs font-semibold">
      {ctaText}
    </button>
  </header>
${isTypeScript ? ');' : '); }'}
`,
    });
  }

  if (used.hasCard) {
    files.push({
      path: `src/components/ui/ContentCard.${ext}`,
      language: ext,
      category: 'components',
      content: `${prefix}import React from 'react';

${
  isTypeScript
    ? `interface ContentCardProps {
  variant: string;
  title: string;
  subtitle?: string;
  price?: string;
  period?: string;
  imageSrc?: string;
  features?: string[];
  ctaText?: string;
  style?: React.CSSProperties;
  onClick?: () => void;
}

export const ContentCard: React.FC<ContentCardProps> = ({
  variant,
  title,
  subtitle,
  price,
  period,
  imageSrc,
  features = [],
  ctaText,
  style,
  onClick,
}) => (`
    : `export function ContentCard({ variant, title, subtitle, price, period, imageSrc, features = [], ctaText, style, onClick }) { return (`
}
  <article onClick={onClick} className="flex flex-col justify-between gap-2" style={style}>
    {imageSrc && (
      <img
        src={imageSrc}
        alt={title}
        className={variant === 'profile-card' ? 'w-12 h-12 rounded-full object-cover' : 'w-full h-1/2 object-cover rounded-xl'}
      />
    )}
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-bold text-sm">{title}</h3>
        {price && <span className="font-bold text-cyan-300 text-sm">{price}<small className="opacity-70">{period}</small></span>}
      </div>
      {subtitle && <p className="text-xs opacity-75">{subtitle}</p>}
      {features.length > 0 && (
        <ul className="text-xs opacity-80 list-disc pl-4 space-y-0.5 pt-1">
          {features.map((f) => <li key={f}>{f}</li>)}
        </ul>
      )}
    </div>
    {ctaText && (
      <button type="button" className="w-full py-2 rounded-lg bg-gradient-to-r from-violet-600 to-cyan-500 text-white text-xs font-semibold">
        {ctaText}
      </button>
    )}
  </article>
${isTypeScript ? ');' : '); }'}
`,
    });
  }

  if (used.hasChart) {
    files.push({
      path: `src/components/ui/DataChart.${ext}`,
      language: ext,
      category: 'components',
      content: `${prefix}import React from 'react';

${
  isTypeScript
    ? `interface DataChartProps {
  title: string;
  value: string;
  delta?: string;
  data: number[];
  style?: React.CSSProperties;
}

export const DataChart: React.FC<DataChartProps> = ({ title, value, delta, data, style }) => {`
    : `export function DataChart({ title, value, delta, data = [], style }) {`
}
  const max = Math.max(...data, 1);
  const pts = data
    .map((v, idx) => \`\${(idx / Math.max(data.length - 1, 1)) * 260},\${58 - (v / max) * 48}\`)
    .join(' ');
  return (
    <div className="flex flex-col justify-between" style={style}>
      <div>
        <div className="text-xs opacity-70">{title}</div>
        <div className="flex items-baseline gap-2 mt-1">
          <strong className="text-2xl font-extrabold">{value}</strong>
          {delta && <span className="text-xs text-emerald-400">{delta}</span>}
        </div>
      </div>
      <svg viewBox="0 0 260 64" className="w-full h-16">
        <polyline points={pts} fill="none" stroke="#22D3EE" strokeWidth="3" strokeLinecap="round" />
      </svg>
    </div>
  );
${isTypeScript ? '};' : '}'}
`,
    });
  }

  return files;
}

export function generateWindowsRunBatFile(
  projectName: string,
  mode: 'node' | 'static',
  entryHtml = 'index.html'
): string {
  const safeName = (projectName || 'DesignX Project').replace(/[&|<>^"%]/g, '');
  const cleanEntry = (entryHtml || 'index.html').replace(/[^a-zA-Z0-9._/-]/g, '') || 'index.html';

  if (mode === 'node') {
    return `@echo off\r
title ${safeName} - Launcher\r
cd /d "%~dp0"\r
echo ==================================================\r
echo   Launching ${safeName} ...\r
echo ==================================================\r
where node >nul 2>nul\r
if errorlevel 1 (\r
  echo [ERROR] Node.js is required to run this project.\r
  start "" "https://nodejs.org"\r
  pause\r
  exit /b 1\r
)\r
if not exist "node_modules" (\r
  echo Installing project dependencies...\r
  call npm install\r
  if errorlevel 1 (\r
    echo Dependency installation failed.\r
    pause\r
    exit /b 1\r
  )\r
)\r
echo Starting dev server and opening browser...\r
start "" cmd /c "timeout /t 3 /nobreak >nul && start http://localhost:3000"\r
call npm run dev\r
pause\r
`;
  }

  return `@echo off\r
title ${safeName} - Launcher\r
cd /d "%~dp0"\r
echo ==================================================\r
echo   Launching ${safeName} ...\r
echo ==================================================\r
where python >nul 2>nul\r
if not errorlevel 1 (\r
  echo Starting local web server at http://localhost:4173/${cleanEntry}\r
  start "" cmd /c "timeout /t 2 /nobreak >nul && start http://localhost:4173/${cleanEntry}"\r
  python -m http.server 4173\r
  goto :eof\r
)\r
where npx >nul 2>nul\r
if not errorlevel 1 (\r
  echo Starting local web server at http://localhost:4173/${cleanEntry}\r
  start "" cmd /c "timeout /t 2 /nobreak >nul && start http://localhost:4173/${cleanEntry}"\r
  call npx --yes serve -l 4173 .\r
  goto :eof\r
)\r
echo Opening ${cleanEntry} directly in your browser...\r
start "" "%~dp0${cleanEntry}"\r
`;
}

export interface GenerateProjectOptions {
  language?: ExportLanguage;
  bundleMediaAssets?: boolean;
}

export function generateStructuredDeveloperProject(
  project: DesignProject,
  rawPage: DesignPage,
  options: GenerateProjectOptions = {}
): VirtualProjectFile[] {
  const page = syncCanvasPageToImportedCode(rawPage);
  const language: ExportLanguage = options.language || 'react-ts';
  const bundleMediaAssets = options.bundleMediaAssets ?? false;
  const slug = project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'designx-project';
  const uniqueComponentNames = buildUniqueFrameComponentNames(page.frames);
  const used = detectUsedComponents(page);
  const { entries: mediaEntries, urlToPublicRef } = collectProjectMediaManifest(
    project,
    page,
    language
  );
  const activeUrlMap = bundleMediaAssets ? urlToPublicRef : undefined;

  const mediaVirtualFiles: VirtualProjectFile[] = bundleMediaAssets
    ? mediaEntries.map((m) => ({
        path: m.zipPath,
        language: m.kind === 'svg' ? 'svg' : m.kind,
        category: 'assets',
        sourceUrl: m.sourceUrl,
        content:
          m.kind === 'svg' && m.sourceUrl.startsWith('data:image/svg+xml')
            ? decodeURIComponent(m.sourceUrl.split(',')[1] || '')
            : `[Bundled ${m.kind.toUpperCase()} Asset: ${m.filename} (${m.mimeType})]`,
      }))
    : [];

  // Export synced imported HTML + CSS + JS project with live canvas overrides preserved
  if (language === 'html' && page.importedCode?.kind === 'html' && page.importedCode.files.length > 0) {
    const exportedImported: VirtualProjectFile[] = page.importedCode.files
      .filter((f) => !/(^|\/)\.env(\.|$)/i.test(f.path))
      .map((f) => {
        const ext = (f.path.split('.').pop() || 'txt').toLowerCase();
        const cat: VirtualProjectFile['category'] =
          ext === 'css' || ext === 'scss'
            ? 'styles'
            : ext === 'html' || ext === 'htm' || ext === 'js'
              ? 'app'
              : 'config';
        return {
          path: f.path,
          language: ext,
          content: f.content,
          category: cat,
        };
      });

    const entryFileObj = exportedImported.find((f) => f.path === page.importedCode?.entryFile);
    if (entryFileObj && !exportedImported.some((f) => /^index\.html?$/i.test(f.path))) {
      exportedImported.unshift({
        path: 'index.html',
        language: 'html',
        content: entryFileObj.content,
        category: 'app',
      });
    }
    if (!exportedImported.some((f) => /^run-project\.bat$/i.test(f.path))) {
      exportedImported.push({
        path: 'run-project.bat',
        language: 'bat',
        content: generateWindowsRunBatFile(
          page.importedCode.projectName || project.name,
          'static',
          page.importedCode.entryFile || 'index.html'
        ),
        category: 'config',
      });
    }
    return [...exportedImported, ...mediaVirtualFiles];
  }

  // Export raw imported React codebase when no converted canvas layers exist yet
  if (
    (language === 'react-ts' || language === 'react-js') &&
    page.importedCode?.kind === 'react' &&
    page.importedCode.files.length > 0 &&
    page.frames.every((f) => f.elements.length === 0)
  ) {
    const reactImported: VirtualProjectFile[] = page.importedCode.files
      .filter((f) => !/(^|\/)\.env(\.|$)/i.test(f.path))
      .map((f) => {
        const ext = (f.path.split('.').pop() || 'txt').toLowerCase();
        return {
          path: f.path,
          language: ext,
          content: f.content,
          category: (ext === 'css' ? 'styles' : ext === 'json' ? 'config' : 'app') as VirtualProjectFile['category'],
        };
      });
    if (!reactImported.some((f) => /^run-project\.bat$/i.test(f.path))) {
      reactImported.push({
        path: 'run-project.bat',
        language: 'bat',
        content: generateWindowsRunBatFile(
          page.importedCode.projectName || project.name,
          'node'
        ),
        category: 'config',
      });
    }
    return [...reactImported, ...mediaVirtualFiles];
  }

  const tokensCss = `/* Design Tokens — ${project.name} */
:root {
  --color-bg-canvas: #070a12;
  --color-surface: #0f162a;
  --color-border: #1e2948;
  --color-primary: #6d4aff;
  --color-accent: #22d3ee;
  --radius-card: 16px;
  --font-display: 'Outfit', sans-serif;
  --font-body: 'Plus Jakarta Sans', sans-serif;
}
`;

  if (language === 'html') {
    const jsFiles: VirtualProjectFile[] = [];
    const scriptTags: string[] = [];

    if (page.frames.length > 1 || used.hasConnections) {
      scriptTags.push('scripts/navigation.js');
      jsFiles.push({
        path: 'scripts/navigation.js',
        language: 'js',
        category: 'app',
        content: `const dxHistory = ['${page.frames[0]?.id || ''}'];
function dxNavigate(frameId) {
  const next = document.querySelector('[data-frame-id="' + frameId + '"]');
  if (!next) return;
  document.querySelectorAll('.dx-frame').forEach((f) => f.classList.remove('is-active'));
  next.classList.add('is-active');
  dxHistory.push(frameId);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function dxGoBack() {
  if (dxHistory.length <= 1) return;
  dxHistory.pop();
  const prev = dxHistory[dxHistory.length - 1];
  document.querySelectorAll('.dx-frame').forEach((f) => f.classList.remove('is-active'));
  const target = document.querySelector('[data-frame-id="' + prev + '"]');
  if (target) target.classList.add('is-active');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
`,
      });
    }

    if (used.hasMedia) {
      scriptTags.push('scripts/media.js');
      jsFiles.push({
        path: 'scripts/media.js',
        language: 'js',
        category: 'components',
        content: `// Media playback initialization for imported images, videos & audio
document.querySelectorAll('video[autoplay]').forEach((video) => {
  video.muted = true;
  video.play().catch(() => {});
});
`,
      });
    }

    if (used.hasInput) {
      scriptTags.push('scripts/forms.js');
      jsFiles.push({
        path: 'scripts/forms.js',
        language: 'js',
        category: 'components',
        content: `// Form field validation & input sanitization helper
document.querySelectorAll('input, textarea').forEach((field) => {
  field.addEventListener('input', () => {
    field.dataset.dirty = 'true';
  });
});
`,
      });
    }

    const htmlDoc = generateStandaloneHTML(page, project.name, activeUrlMap, {
      cssHref: 'styles/main.css',
      scriptSrc: scriptTags[0],
    }).replace(
      '</body>',
      `${scriptTags
        .slice(1)
        .map((src) => `  <script src="${src}"></script>`)
        .join('\n')}\n</body>`
    );

    const staticCss = `${tokensCss}\n${generateCSSCode(page)}\n.dx-frame { display: none; position: relative; overflow: hidden; margin: 0 auto; }\n.dx-frame.is-active { display: block; }\n`;

    const readmeMd = `# ${project.name}\n\nClean HTML + CSS + JS bundle (${used.usedComponentLabels.join(', ') || 'Canvas Layout'}).\n\nOpen \`index.html\` in any browser — all imported images and videos are bundled in \`assets/\`.\n`;

    return [
      { path: 'index.html', language: 'html', content: htmlDoc, category: 'app' },
      { path: 'styles/tokens.css', language: 'css', content: tokensCss, category: 'styles' },
      { path: 'styles/main.css', language: 'css', content: staticCss, category: 'styles' },
      ...jsFiles,
      {
        path: 'run-project.bat',
        language: 'bat',
        content: generateWindowsRunBatFile(project.name, 'static', 'index.html'),
        category: 'config',
      },
      { path: 'README.md', language: 'markdown', content: readmeMd, category: 'config' },
      ...mediaVirtualFiles,
    ];
  }

  if (language === 'vue') {
    const vuePackageJson = JSON.stringify(
      {
        name: slug,
        version: '1.0.0',
        private: true,
        type: 'module',
        scripts: {
          dev: 'vite',
          build: 'vite build',
          preview: 'vite preview',
        },
        dependencies: {
          vue: '^3.5.0',
        },
        devDependencies: {
          '@vitejs/plugin-vue': '^5.2.0',
          vite: '^6.0.0',
        },
      },
      null,
      2
    );

    const viteVueConfig = `import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  base: './',
  plugins: [vue()],
  server: { port: 3000 },
});
`;

    const vueGoogleFontsHref = buildGoogleFontsHrefForPage(page);
    const vueIndexHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(project.name)}</title>
  <link href="${vueGoogleFontsHref}" rel="stylesheet" />
</head>
<body>
  <div id="app"></div>
  <script type="module" src="/src/main.js"></script>
</body>
</html>
`;

    const connByFrame = new Map<string, Map<string, PrototypeConnection>>();
    for (const c of page.connections) {
      if (!connByFrame.has(c.fromFrameId)) connByFrame.set(c.fromFrameId, new Map());
      connByFrame.get(c.fromFrameId)!.set(c.fromElementId, c);
    }

    const vuePages: VirtualProjectFile[] = page.frames.map((frame, i) => {
      const compName = uniqueComponentNames[i];
      const frameBgImg = resolveMediaRef(frame.backgroundImage, activeUrlMap);
      const frameBgVid = resolveMediaRef(frame.backgroundVideo, activeUrlMap);
      const bg =
        frame.backgroundType === 'gradient'
          ? frame.gradient
          : frame.backgroundType === 'image' && frameBgImg
            ? `url('${frameBgImg}') center/cover no-repeat`
            : frame.backgroundColor;

      const els = [...frame.elements]
        .filter((e) => e.visible)
        .sort((a, b) => a.zIndex - b.zIndex)
        .map((el) => {
          const styleAttr = `position:absolute;left:${Math.round(el.x)}px;top:${Math.round(el.y)}px;width:${Math.round(el.width)}px;height:${Math.round(el.height)}px;background:${computeElementBackground(el)};border:${el.style.borderWidth}px ${el.style.borderStyle} ${el.style.borderColor};border-radius:${computeBorderRadius(el)};color:${el.style.color};font-size:${el.style.fontSize}px;font-weight:${el.style.fontWeight};padding:${el.style.padding}px;opacity:${el.opacity};overflow:hidden;box-sizing:border-box;`;
          const conn = connByFrame.get(frame.id)?.get(el.id);
          const clickDirective = conn
            ? conn.action === 'back'
              ? ` @click="$emit('back')"`
              : ` @click="$emit('navigate', '${conn.toFrameId}')"`
            : '';

          if (el.type === 'video') {
            return `    <video src="${escapeHtml(resolveMediaRef(el.props.videoSrc, activeUrlMap))}" controls autoplay muted loop playsinline style="${styleAttr}object-fit:cover;" />`;
          }
          if (el.type === 'audio') {
            return `    <audio src="${escapeHtml(resolveMediaRef(el.props.audioSrc, activeUrlMap))}" controls style="${styleAttr}" />`;
          }
          if (el.type === 'image') {
            return `    <img src="${escapeHtml(resolveMediaRef(el.props.imageSrc, activeUrlMap))}" alt="${escapeHtml(el.props.text || el.name)}"${clickDirective} style="${styleAttr}object-fit:cover;" />`;
          }
          if (el.type === 'button') {
            return `    <button type="button"${clickDirective} style="${styleAttr}display:flex;align-items:center;justify-content:center;cursor:pointer;">${escapeHtml(el.props.text || el.name)}</button>`;
          }
          return `    <div${clickDirective} style="${styleAttr}">${escapeHtml(el.props.text || el.props.subtitle || el.name)}</div>`;
        })
        .join('\n');

      return {
        path: `src/pages/${compName}.vue`,
        language: 'vue',
        category: 'pages',
        content: `<template>
  <section style="position:relative;width:${frame.width}px;height:${frame.height}px;border-radius:${frame.borderRadius}px;background:${escapeHtml(bg)};overflow:hidden;margin:0 auto;">
${frame.backgroundType === 'video' && frameBgVid ? `    <video src="${escapeHtml(frameBgVid)}" autoplay muted loop playsinline style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none;" />\n` : ''}${els}
  </section>
</template>

<script setup>
defineEmits(['navigate', 'back']);
</script>
`,
      };
    });

    const appVue = `<template>
  <main style="min-height:100vh;background:#070A12;color:#fff;padding:24px;display:flex;flex-direction:column;align-items:center;gap:16px;">
    ${page.frames.length > 1 ? `<div style="display:flex;gap:8px;">\n      ${page.frames.map((f, idx) => `<button @click="history = ['${f.id}']">${uniqueComponentNames[idx]}</button>`).join('\n      ')}\n    </div>` : ''}
    ${page.frames.map((f, idx) => `<${uniqueComponentNames[idx]} v-if="activeFrame === '${f.id}'" @navigate="navigateTo" @back="goBack" />`).join('\n    ')}
  </main>
</template>

<script setup>
import { computed, ref } from 'vue';
${uniqueComponentNames.map((n) => `import ${n} from './pages/${n}.vue';`).join('\n')}

const history = ref(['${page.frames[0]?.id || ''}']);
const activeFrame = computed(() => history.value[history.value.length - 1]);
const navigateTo = (id) => history.value.push(id);
const goBack = () => {
  if (history.value.length > 1) history.value.pop();
};
</script>
`;

    return [
      { path: 'package.json', language: 'json', content: vuePackageJson, category: 'config' },
      { path: 'vite.config.js', language: 'js', content: viteVueConfig, category: 'config' },
      { path: 'index.html', language: 'html', content: vueIndexHtml, category: 'app' },
      {
        path: 'src/main.js',
        language: 'js',
        content: `import { createApp } from 'vue';\nimport App from './App.vue';\nimport './style.css';\ncreateApp(App).mount('#app');\n`,
        category: 'app',
      },
      { path: 'src/App.vue', language: 'vue', content: appVue, category: 'app' },
      ...vuePages,
      {
        path: 'src/style.css',
        language: 'css',
        content: `${tokensCss}\n${generateCSSCode(page)}`,
        category: 'styles',
      },
      {
        path: 'run-project.bat',
        language: 'bat',
        content: generateWindowsRunBatFile(project.name, 'node'),
        category: 'config',
      },
      {
        path: 'README.md',
        language: 'markdown',
        content: `# ${project.name}\n\nVue 3 + Vite project generated with used components only and bundled media assets.\n\n\`\`\`bash\nnpm install && npm run dev\n\`\`\`\n`,
        category: 'config',
      },
      ...mediaVirtualFiles,
    ];
  }

  if (language === 'nextjs') {
    const nextPackageJson = JSON.stringify(
      {
        name: slug,
        version: '1.0.0',
        private: true,
        scripts: {
          dev: 'next dev -p 3000',
          build: 'next build',
          start: 'next start -p 3000',
        },
        dependencies: {
          next: '^15.2.0',
          react: '^19.0.0',
          'react-dom': '^19.0.0',
          'lucide-react': '^0.500.0',
        },
        devDependencies: {
          '@types/node': '^22.0.0',
          '@types/react': '^19.0.0',
          '@types/react-dom': '^19.0.0',
          tailwindcss: '^4.0.0',
          typescript: '^5.8.0',
        },
      },
      null,
      2
    );

    const nextTsconfig = JSON.stringify(
      {
        compilerOptions: {
          target: 'ES2022',
          lib: ['dom', 'dom.iterable', 'esnext'],
          allowJs: true,
          skipLibCheck: true,
          strict: true,
          noEmit: true,
          esModuleInterop: true,
          module: 'esnext',
          moduleResolution: 'bundler',
          resolveJsonModule: true,
          isolatedModules: true,
          jsx: 'preserve',
          plugins: [{ name: 'next' }],
          paths: { '@/*': ['./src/*'] },
        },
        include: ['next-env.d.ts', '**/*.ts', '**/*.tsx'],
        exclude: ['node_modules'],
      },
      null,
      2
    );

    const nextConfigMjs = `/** @type {import('next').NextConfig} */
const nextConfig = {
  images: { unoptimized: true },
};

export default nextConfig;
`;

    const nextGoogleFontsHref = buildGoogleFontsHrefForPage(page);
    const layoutTsx = `import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: ${JSON.stringify(project.name)},
  description: ${JSON.stringify(`Generated application for ${project.name}`)},
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link href=${JSON.stringify(nextGoogleFontsHref)} rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}
`;

    const screenEntries = page.frames.map((f, i) => ({
      id: f.id,
      name: uniqueComponentNames[i],
    }));

    const nextPageTsx = `'use client';

import React, { useState } from 'react';
${screenEntries.map((s) => `import { ${s.name} } from '../components/screens/${s.name}';`).join('\n')}

export default function HomePage() {
  const [history, setHistory] = useState<string[]>(['${screenEntries[0]?.id || ''}']);
  const activeFrame = history[history.length - 1];

  return (
    <main className="min-h-screen bg-[#070A12] text-white flex flex-col items-center justify-center p-8 gap-6">
      ${screenEntries.map((s) => `{activeFrame === '${s.id}' && <${s.name} onNavigate={(id) => setHistory((p) => [...p, id])} onBack={() => setHistory((p) => (p.length > 1 ? p.slice(0, -1) : p))} />}`).join('\n      ')}
    </main>
  );
}
`;

    const screenFiles: VirtualProjectFile[] = page.frames.map((frame, i) => {
      const { componentName, code } = generateReactComponentForFrame(
        frame,
        page.connections,
        uniqueComponentNames[i],
        {
          urlToPublicRef: activeUrlMap,
          isTypeScript: true,
          useModularComponents: true,
          componentsImportPrefix: '../ui',
          includeUseClient: true,
        }
      );
      return {
        path: `src/components/screens/${componentName}.tsx`,
        language: 'tsx',
        content: code,
        category: 'pages',
      };
    });

    const usedUiComponents = generateUsedReactUiComponents(used, true, true);

    return [
      { path: 'package.json', language: 'json', content: nextPackageJson, category: 'config' },
      { path: 'tsconfig.json', language: 'json', content: nextTsconfig, category: 'config' },
      { path: 'next.config.mjs', language: 'js', content: nextConfigMjs, category: 'config' },
      {
        path: 'run-project.bat',
        language: 'bat',
        content: generateWindowsRunBatFile(project.name, 'node'),
        category: 'config',
      },
      {
        path: 'README.md',
        language: 'markdown',
        content: `# ${project.name}\n\nNext.js App Router project with used-only components (${used.usedComponentLabels.join(', ') || 'None'}) and bundled media in \`public/assets/\`.\n\n\`\`\`bash\nnpm install && npm run dev\n\`\`\`\n`,
        category: 'config',
      },
      { path: 'src/app/layout.tsx', language: 'tsx', content: layoutTsx, category: 'app' },
      {
        path: 'src/app/globals.css',
        language: 'css',
        content: `${tokensCss}\n${generateCSSCode(page)}`,
        category: 'styles',
      },
      { path: 'src/app/page.tsx', language: 'tsx', content: nextPageTsx, category: 'app' },
      ...screenFiles,
      ...usedUiComponents,
      ...mediaVirtualFiles,
    ];
  }

  // React + TypeScript (react-ts) OR React + JavaScript (react-js)
  const isTs = language === 'react-ts';
  const ext = isTs ? 'tsx' : 'jsx';
  const mainExt = isTs ? 'tsx' : 'jsx';
  const configExt = isTs ? 'ts' : 'js';

  const packageJson = JSON.stringify(
    {
      name: slug,
      version: '1.0.0',
      private: true,
      type: 'module',
      scripts: {
        dev: 'vite',
        build: isTs ? 'tsc --noEmit && vite build' : 'vite build',
        preview: 'vite preview',
      },
      dependencies: {
        react: '^19.0.0',
        'react-dom': '^19.0.0',
        'lucide-react': '^0.500.0',
      },
      devDependencies: {
        ...(isTs
          ? {
              '@types/react': '^19.0.0',
              '@types/react-dom': '^19.0.0',
              typescript: '^5.8.0',
            }
          : {}),
        '@vitejs/plugin-react': '^4.3.4',
        tailwindcss: '^4.0.0',
        vite: '^6.0.0',
      },
    },
    null,
    2
  );

  const viteConfig = `import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    port: 3000,
    strictPort: true,
  },
});
`;

  const viteGoogleFontsHref = buildGoogleFontsHrefForPage(page);
  const viteIndexHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(project.name)} — ${escapeHtml(page.name)}</title>
  <link href="${viteGoogleFontsHref}" rel="stylesheet" />
</head>
<body>
  <div id="root"></div>
  <script type="module" src="/src/main.${mainExt}"></script>
</body>
</html>
`;

  const mainFile = `import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles/tokens.css';
import './styles/app.css';

createRoot(document.getElementById('root')${isTs ? '!' : ''}).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
`;

  const pageFiles: VirtualProjectFile[] = page.frames.map((frame, i) => {
    const { componentName, code } = generateReactComponentForFrame(
      frame,
      page.connections,
      uniqueComponentNames[i],
      {
        urlToPublicRef: activeUrlMap,
        isTypeScript: isTs,
        useModularComponents: true,
        componentsImportPrefix: '../components/ui',
      }
    );
    return {
      path: `src/pages/${componentName}.${ext}`,
      language: ext,
      content: code,
      category: 'pages',
    };
  });

  const usedUiComponents = generateUsedReactUiComponents(used, isTs, false);

  const readmeMd = `# ${project.name}

Structured ${isTs ? 'React + TypeScript' : 'React + JavaScript'} application containing ONLY the components used in your design, plus all imported images and videos in \`public/assets/\`.

## Used Components
${used.usedComponentLabels.length ? used.usedComponentLabels.map((c) => `- \`src/components/ui/${c}.${ext}\``).join('\n') : '- Custom page layouts only'}

## Quick Start

\`\`\`bash
npm install
npm run dev
\`\`\`
`;

  const baseFiles: VirtualProjectFile[] = [
    { path: 'package.json', language: 'json', content: packageJson, category: 'config' },
    {
      path: `vite.config.${configExt}`,
      language: configExt,
      content: viteConfig,
      category: 'config',
    },
    {
      path: 'run-project.bat',
      language: 'bat',
      content: generateWindowsRunBatFile(project.name, 'node'),
      category: 'config',
    },
    { path: 'README.md', language: 'markdown', content: readmeMd, category: 'config' },
    { path: 'index.html', language: 'html', content: viteIndexHtml, category: 'app' },
    { path: `src/main.${mainExt}`, language: mainExt, content: mainFile, category: 'app' },
    {
      path: `src/App.${ext}`,
      language: ext,
      content: generateReactAppCode(page, isTs),
      category: 'app',
    },
    ...pageFiles,
    ...usedUiComponents,
    { path: 'src/styles/tokens.css', language: 'css', content: tokensCss, category: 'styles' },
    {
      path: 'src/styles/app.css',
      language: 'css',
      content: `${tokensCss}\n${generateCSSCode(page)}`,
      category: 'styles',
    },
    ...mediaVirtualFiles,
  ];

  if (isTs) {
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
        },
        include: ['src'],
      },
      null,
      2
    );
    baseFiles.splice(1, 0, {
      path: 'tsconfig.json',
      language: 'json',
      content: tsconfigJson,
      category: 'config',
    });
  }

  return baseFiles;
}

export async function buildProjectZipBlob(
  project: DesignProject,
  page: DesignPage,
  language: ExportLanguage = 'react-ts',
  overrides: Record<string, string> = {}
): Promise<{ blob: Blob; filename: string; fileCount: number; mediaCount: number }> {
  const zip = new JSZip();
  const folderName =
    project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'designx-project';
  const root = zip.folder(folderName);
  if (!root) {
    throw new Error('Failed to create ZIP archive folder');
  }

  const files = generateStructuredDeveloperProject(project, page, {
    language,
    bundleMediaAssets: true,
  });

  const { entries: mediaEntries } = collectProjectMediaManifest(project, page, language);
  const mediaByZipPath = new Map(mediaEntries.map((m) => [m.zipPath, m]));
  let bundledMediaCount = 0;

  for (const file of files) {
    // Strictly skip any .env file
    if (/(^|\/)\.env(\.|$)/i.test(file.path)) continue;

    if (file.category === 'assets') {
      const entry = mediaByZipPath.get(file.path);
      if (entry) {
        const bytes = await resolveAssetBytesForZip(entry);
        if (bytes) {
          root.file(file.path, bytes, { binary: bytes instanceof Uint8Array });
          bundledMediaCount += 1;
        }
      }
      continue;
    }

    root.file(file.path, overrides[file.path] ?? file.content);
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const langSuffix = language === 'react-ts' ? 'react-ts' : language;
  return {
    blob,
    filename: `${folderName}-${langSuffix}.zip`,
    fileCount: files.filter((f) => f.category !== 'assets').length + bundledMediaCount,
    mediaCount: bundledMediaCount,
  };
}

export async function downloadProjectZip(
  project: DesignProject,
  page: DesignPage,
  language: ExportLanguage = 'react-ts',
  overrides: Record<string, string> = {}
): Promise<{ filename: string; fileCount: number; mediaCount: number }> {
  const { blob, filename, fileCount, mediaCount } = await buildProjectZipBlob(
    project,
    page,
    language,
    overrides
  );
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
  return { filename, fileCount, mediaCount };
}

export async function downloadReactProjectZip(
  project: DesignProject,
  page: DesignPage,
  overrides: Record<string, string> = {},
  language: ExportLanguage = 'react-ts'
): Promise<void> {
  await downloadProjectZip(project, page, language, overrides);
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
