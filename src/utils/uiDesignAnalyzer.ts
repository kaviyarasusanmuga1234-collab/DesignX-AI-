import { createDefaultStyle, createElementFromType, DEVICE_PRESETS, uid } from '../data/presets';
import { DesignElement, DesignFrame, DeviceType } from '../types/design';

export interface AnalyzedCardItem {
  title: string;
  subtitle?: string;
  price?: string;
  badge?: string;
  image?: string;
  cta?: string;
}

export interface AnalyzedInputItem {
  label: string;
  placeholder: string;
  inputType: string;
}

export interface AnalyzedStatItem {
  label: string;
  value: string;
  delta?: string;
}

export interface AnalyzedUiScreen {
  filePath: string;
  name: string;
  kind: 'landing' | 'ecommerce' | 'auth' | 'dashboard' | 'cart' | 'profile' | 'generic';
  brand: string;
  navLinks: string[];
  headings: string[];
  paragraphs: string[];
  buttons: string[];
  cards: AnalyzedCardItem[];
  inputs: AnalyzedInputItem[];
  stats: AnalyzedStatItem[];
  images: string[];
  hasSearch: boolean;
  hasChart: boolean;
  hasTable: boolean;
  footerText: string;
}

export interface AnalyzedPalette {
  theme: 'dark' | 'light';
  bg: string;
  surface: string;
  primary: string;
  secondary: string;
  text: string;
  muted: string;
  border: string;
  swatches: string[];
}

export interface AnalyzedUiProject {
  projectName: string;
  fontFamily: string;
  palette: AnalyzedPalette;
  screens: AnalyzedUiScreen[];
  uiFileCount: number;
  styleFileCount: number;
  totalFiles: number;
  routes: string[];
  summary: string;
}

const TAILWIND_HEX_MAP: Record<string, string> = {
  'slate-950': '#020617',
  'slate-900': '#0F172A',
  'slate-800': '#1E293B',
  'slate-100': '#F1F5F9',
  'slate-50': '#F8FAFC',
  'gray-950': '#030712',
  'gray-900': '#111827',
  'gray-800': '#1F2937',
  'gray-100': '#F3F4F6',
  'gray-50': '#F9FAFB',
  'zinc-950': '#09090B',
  'zinc-900': '#18181B',
  'neutral-950': '#0A0A0A',
  'neutral-900': '#171717',
  white: '#FFFFFF',
  black: '#000000',
  'indigo-600': '#4F46E5',
  'indigo-500': '#6366F1',
  'violet-600': '#7C3AED',
  'violet-500': '#8B5CF6',
  'purple-600': '#9333EA',
  'blue-600': '#2563EB',
  'blue-500': '#3B82F6',
  'sky-500': '#0EA5E9',
  'cyan-500': '#06B6D4',
  'cyan-400': '#22D3EE',
  'teal-500': '#14B8A6',
  'emerald-600': '#059669',
  'emerald-500': '#10B981',
  'green-600': '#16A34A',
  'amber-500': '#F59E0B',
  'orange-600': '#EA580C',
  'orange-500': '#F97316',
  'rose-600': '#E11D48',
  'rose-500': '#F43F5E',
  'pink-600': '#DB2777',
  'pink-500': '#EC4899',
  'red-600': '#DC2626',
  'red-500': '#EF4444',
};

function expandHex(hex: string): string {
  const clean = hex.trim().toUpperCase();
  if (/^#[0-9A-F]{3}$/.test(clean)) {
    return `#${clean[1]}${clean[1]}${clean[2]}${clean[2]}${clean[3]}${clean[3]}`;
  }
  if (/^#[0-9A-F]{6}$/.test(clean)) return clean;
  return '';
}

function hexLuminance(hex: string): number {
  const full = expandHex(hex);
  if (!full) return 0.5;
  const r = parseInt(full.slice(1, 3), 16) / 255;
  const g = parseInt(full.slice(3, 5), 16) / 255;
  const b = parseInt(full.slice(5, 7), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function hexSaturation(hex: string): number {
  const full = expandHex(hex);
  if (!full) return 0;
  const r = parseInt(full.slice(1, 3), 16) / 255;
  const g = parseInt(full.slice(3, 5), 16) / 255;
  const b = parseInt(full.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return max === 0 ? 0 : (max - min) / max;
}

function cleanJsxText(raw: string): string {
  return raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/\{[^}]{0,80}\}/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function uniqueNonEmpty(items: string[], max = 12): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const raw of items) {
    const t = raw.trim();
    if (!t || t.length < 2 || t.length > 160) continue;
    if (/^[\{\}\(\)\[\];:=<>\/\\|+*&^%$#@!~`]+$/.test(t)) continue;
    const key = t.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(t);
    if (out.length >= max) break;
  }
  return out;
}

function extractPalette(files: Array<{ path: string; content: string }>): AnalyzedPalette {
  const colorCounts = new Map<string, number>();
  let darkVotes = 0;
  let lightVotes = 0;
  let explicitPrimary = '';
  let explicitBg = '';
  let explicitSurface = '';

  const bump = (hex: string, weight = 1) => {
    const norm = expandHex(hex);
    if (!norm) return;
    colorCounts.set(norm, (colorCounts.get(norm) || 0) + weight);
  };

  for (const f of files) {
    if (!/\.(css|scss|sass|tsx|jsx|html|htm|ts|js)$/i.test(f.path)) continue;
    const src = f.content;

    // CSS variables
    const varRegex = /--([\w-]+)\s*:\s*(#[0-9a-fA-F]{3,6})/g;
    let vm: RegExpExecArray | null;
    while ((vm = varRegex.exec(src))) {
      const name = vm[1].toLowerCase();
      const val = expandHex(vm[2]);
      if (!val) continue;
      bump(val, 4);
      if (/(primary|accent|brand)/.test(name) && !explicitPrimary) explicitPrimary = val;
      if (/(bg|background|canvas)$/.test(name) && !explicitBg) explicitBg = val;
      if (/(surface|card|panel)/.test(name) && !explicitSurface) explicitSurface = val;
    }

    // Hex colors across styles & JSX
    const hexRegex = /#[0-9a-fA-F]{3,6}\b/g;
    let hm: RegExpExecArray | null;
    let localHexHits = 0;
    while ((hm = hexRegex.exec(src)) && localHexHits < 120) {
      localHexHits++;
      bump(hm[0], /\.(css|scss|sass)$/i.test(f.path) ? 2 : 1);
    }

    // Tailwind theme & accent classes
    const twBgMatches = src.match(/\bbg-(?:slate|gray|zinc|neutral|stone)-(?:950|900|800)\b|\bbg-black\b/g);
    if (twBgMatches) darkVotes += twBgMatches.length * 2;
    const twLightMatches = src.match(/\bbg-white\b|\bbg-(?:slate|gray|zinc|neutral)-(?:50|100)\b/g);
    if (twLightMatches) lightVotes += twLightMatches.length * 2;

    const twAccentRegex =
      /\b(?:bg|text|from|to|border)-((?:indigo|violet|purple|blue|sky|cyan|teal|emerald|green|amber|orange|rose|pink|red)-(?:400|500|600))\b/g;
    let tm: RegExpExecArray | null;
    while ((tm = twAccentRegex.exec(src))) {
      const mapped = TAILWIND_HEX_MAP[tm[1]];
      if (mapped) bump(mapped, 3);
    }
  }

  const sortedColors = Array.from(colorCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([c]) => c);

  if (explicitBg) {
    if (hexLuminance(explicitBg) < 0.35) darkVotes += 8;
    else lightVotes += 8;
  }

  const theme: 'dark' | 'light' = lightVotes > darkVotes + 2 ? 'light' : 'dark';

  const vividColors = sortedColors.filter((c) => {
    const sat = hexSaturation(c);
    const lum = hexLuminance(c);
    return sat > 0.32 && lum > 0.12 && lum < 0.88;
  });

  const primary = explicitPrimary || vividColors[0] || (theme === 'dark' ? '#6D4AFF' : '#2563EB');
  const secondary =
    vividColors.find((c) => c !== primary) || (theme === 'dark' ? '#22D3EE' : '#10B981');

  const darkNeutrals = sortedColors.filter((c) => hexLuminance(c) < 0.16 && hexSaturation(c) < 0.38);
  const lightNeutrals = sortedColors.filter((c) => hexLuminance(c) > 0.88 && hexSaturation(c) < 0.2);

  const bg =
    explicitBg ||
    (theme === 'dark' ? darkNeutrals[0] || '#0B1020' : lightNeutrals[0] || '#F8FAFC');
  const surface =
    explicitSurface ||
    (theme === 'dark'
      ? darkNeutrals.find((c) => c !== bg) || '#131B31'
      : '#FFFFFF');

  const text = theme === 'dark' ? '#F8FAFC' : '#0F172A';
  const muted = theme === 'dark' ? '#94A3B8' : '#475569';
  const border = theme === 'dark' ? 'rgba(148, 163, 184, 0.2)' : 'rgba(15, 23, 42, 0.12)';

  const swatches = uniqueNonEmpty([primary, secondary, bg, surface, ...sortedColors], 6);

  return { theme, bg, surface, primary, secondary, text, muted, border, swatches };
}

function extractFontFamily(files: Array<{ path: string; content: string }>): string {
  for (const f of files) {
    if (!/\.(html|htm|css|scss|tsx|jsx)$/i.test(f.path)) continue;
    const gf = f.content.match(/fonts\.googleapis\.com\/css2?\?family=([A-Za-z0-9+]+)/i);
    if (gf) return gf[1].replace(/\+/g, ' ');
    const ff = f.content.match(/font-family\s*:\s*['"]?([A-Za-z][A-Za-z0-9\s-]{2,28})['"]?/i);
    if (ff && !/^(sans-serif|serif|monospace|system-ui|inherit|initial)$/i.test(ff[1].trim())) {
      return ff[1].trim();
    }
  }
  return 'Plus Jakarta Sans';
}

function extractDataObjects(
  files: Array<{ path: string; content: string }>,
  assets: Record<string, string>
): AnalyzedCardItem[] {
  const cards: AnalyzedCardItem[] = [];
  const assetKeys = Object.keys(assets);

  const resolveImg = (raw?: string): string | undefined => {
    if (!raw) return undefined;
    const clean = raw.trim().replace(/^['"]|['"]$/g, '');
    if (/^(https?:\/\/|data:image\/)/i.test(clean)) return clean;
    const base = clean.split('/').pop()?.toLowerCase() || '';
    if (base) {
      const matched = assetKeys.find((k) => k.toLowerCase().endsWith(base));
      if (matched) return assets[matched];
    }
    return undefined;
  };

  for (const f of files) {
    if (!/\.(tsx|jsx|ts|js|json)$/i.test(f.path)) continue;
    const objRegex = /\{[^{}]{20,520}\}/g;
    let m: RegExpExecArray | null;
    while ((m = objRegex.exec(f.content)) && cards.length < 24) {
      const block = m[0];
      const titleMatch = block.match(/(?:name|title|productName|label|heading)\s*[:=]\s*['"`]([^'"`]{2,64})['"`]/i);
      if (!titleMatch) continue;
      const title = titleMatch[1].trim();
      if (/^(true|false|null|undefined|string|number|object)$/i.test(title)) continue;
      const priceMatch = block.match(
        /(?:price|cost|amount|mrp)\s*[:=]\s*(?:['"`]([^'"`]{1,20})['"`]|(\d+(?:\.\d{1,2})?))/i
      );
      const descMatch = block.match(/(?:description|desc|subtitle|category|tagline)\s*[:=]\s*['"`]([^'"`]{4,120})['"`]/i);
      const imgMatch = block.match(/(?:image|img|thumbnail|photo|src|avatar|cover)\s*[:=]\s*['"`]([^'"`]{4,260})['"`]/i);
      const badgeMatch = block.match(/(?:category|tag|badge|status)\s*[:=]\s*['"`]([^'"`]{2,24})['"`]/i);

      const rawPrice = priceMatch ? priceMatch[1] || (priceMatch[2] ? `$${priceMatch[2]}` : undefined) : undefined;
      if (!cards.some((c) => c.title.toLowerCase() === title.toLowerCase())) {
        cards.push({
          title,
          subtitle: descMatch?.[1]?.trim(),
          price: rawPrice,
          badge: badgeMatch?.[1]?.trim(),
          image: resolveImg(imgMatch?.[1]),
        });
      }
    }
  }
  return cards;
}

function classifyScreenKind(
  filePath: string,
  src: string,
  inputs: AnalyzedInputItem[],
  cards: AnalyzedCardItem[]
): AnalyzedUiScreen['kind'] {
  const lower = (filePath + ' ' + src.slice(0, 1200)).toLowerCase();
  if (/(login|signin|sign-in|signup|sign-up|register|auth|forgot)/.test(filePath.toLowerCase())) {
    return 'auth';
  }
  if (/(cart|checkout|bag|basket|order)/.test(filePath.toLowerCase())) {
    return 'cart';
  }
  if (/(dashboard|analytics|admin|metrics|overview|report)/.test(filePath.toLowerCase())) {
    return 'dashboard';
  }
  if (/(profile|account|settings|user)/.test(filePath.toLowerCase())) {
    return 'profile';
  }
  if (
    /(shop|store|product|catalog|commerce|mart|menu|collection)/.test(lower) ||
    cards.some((c) => Boolean(c.price))
  ) {
    return 'ecommerce';
  }
  if (inputs.length >= 2 && /(password|email|sign in|log in|create account)/i.test(src)) {
    return 'auth';
  }
  if (/(revenue|analytics|kpi|active users|dashboard)/i.test(lower)) {
    return 'dashboard';
  }
  return 'landing';
}

function analyzeSingleUiFile(
  file: { path: string; content: string },
  projectName: string,
  globalCards: AnalyzedCardItem[],
  assets: Record<string, string>
): AnalyzedUiScreen {
  const src = file.content;
  const baseName = file.path
    .split('/')
    .pop()
    ?.replace(/\.[^.]+$/, '')
    .replace(/[-_]+/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .trim() || projectName;

  const screenName = /^(app|index|main|page)$/i.test(baseName)
    ? `${projectName} Home`
    : baseName.replace(/\b\w/g, (c) => c.toUpperCase());

  // Extract headings
  const headingMatches: string[] = [];
  const hRegex = /<h[1-4][^>]*>([\s\S]*?)<\/h[1-4]>/gi;
  let hm: RegExpExecArray | null;
  while ((hm = hRegex.exec(src))) {
    const txt = cleanJsxText(hm[1]);
    if (txt) headingMatches.push(txt);
  }
  const titleTag = src.match(/<title[^>]*>([^<]{2,80})<\/title>/i);
  if (titleTag) headingMatches.unshift(titleTag[1].trim());

  // Extract paragraphs
  const paraMatches: string[] = [];
  const pRegex = /<p[^>]*>([\s\S]*?)<\/p>/gi;
  let pm: RegExpExecArray | null;
  while ((pm = pRegex.exec(src))) {
    const txt = cleanJsxText(pm[1]);
    if (txt && txt.length >= 10) paraMatches.push(txt);
  }

  // Extract nav links
  const navLinks: string[] = [];
  const navBlock = src.match(/<(?:nav|header)[^>]*>[\s\S]*?<\/(?:nav|header)>/i)?.[0] || '';
  const linkRegex = /<(?:a|Link|NavLink)[^>]*>([\s\S]*?)<\/(?:a|Link|NavLink)>/gi;
  let lm: RegExpExecArray | null;
  while ((lm = linkRegex.exec(navBlock || src.slice(0, 3000)))) {
    const txt = cleanJsxText(lm[1]);
    if (txt && txt.length <= 24) navLinks.push(txt);
  }

  // Extract buttons
  const buttons: string[] = [];
  const btnRegex = /<button[^>]*>([\s\S]*?)<\/button>/gi;
  let bm: RegExpExecArray | null;
  while ((bm = btnRegex.exec(src))) {
    const txt = cleanJsxText(bm[1]);
    if (txt && txt.length <= 32) buttons.push(txt);
  }

  // Extract inputs
  const inputs: AnalyzedInputItem[] = [];
  const inputRegex = /<(?:input|textarea)\b([^>]*)\/?>/gi;
  let im: RegExpExecArray | null;
  while ((im = inputRegex.exec(src)) && inputs.length < 8) {
    const attrs = im[1];
    const ph = attrs.match(/placeholder\s*=\s*['"]([^'"]+)['"]/i)?.[1] || '';
    const nm = attrs.match(/name\s*=\s*['"]([^'"]+)['"]/i)?.[1] || '';
    const tp = attrs.match(/type\s*=\s*['"]([^'"]+)['"]/i)?.[1] || 'text';
    if (tp === 'hidden' || tp === 'checkbox' || tp === 'radio') continue;
    const label = ph || nm.replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) || 'Enter value';
    inputs.push({ label, placeholder: ph || label, inputType: tp });
  }

  // Extract inline images
  const images: string[] = [];
  const imgRegex = /src\s*=\s*['"`]([^'"`]{4,260})['"`]/gi;
  let igm: RegExpExecArray | null;
  const assetKeys = Object.keys(assets);
  while ((igm = imgRegex.exec(src))) {
    const raw = igm[1];
    if (/^(https?:\/\/|data:image\/)/i.test(raw)) {
      images.push(raw);
    } else {
      const base = raw.split('/').pop()?.toLowerCase() || '';
      const matched = base ? assetKeys.find((k) => k.toLowerCase().endsWith(base)) : undefined;
      if (matched) images.push(assets[matched]);
    }
  }
  // Also attach project image assets if none matched inline
  if (images.length === 0 && assetKeys.length > 0) {
    assetKeys.slice(0, 6).forEach((k) => images.push(assets[k]));
  }

  // Extract stats/KPI numbers
  const stats: AnalyzedStatItem[] = [];
  const kpiRegex = /([$₹€£]\s?\d[\d,]*(?:\.\d+)?[KMB]?|\d[\d,]*(?:\.\d+)?%|\d{2,3},\d{3}\+?)/g;
  const kpiMatches = src.match(kpiRegex) || [];
  const statLabels = ['Total Revenue', 'Active Users', 'Conversion Rate', 'Orders Today'];
  uniqueNonEmpty(kpiMatches, 4).forEach((val, idx) => {
    stats.push({
      label: headingMatches[idx + 1]?.slice(0, 22) || statLabels[idx] || `Metric ${idx + 1}`,
      value: val,
      delta: idx % 2 === 0 ? '+14.2%' : '+6.8%',
    });
  });

  // Extract local cards or reuse project data objects
  const localCards = extractDataObjects([file], assets);
  const cards = localCards.length > 0 ? localCards : globalCards;

  // Footer text
  const footerMatch = src.match(/<footer[^>]*>([\s\S]*?)<\/footer>/i);
  const footerText = footerMatch
    ? cleanJsxText(footerMatch[1]).slice(0, 110)
    : `© ${new Date().getFullYear()} ${projectName}. All rights reserved.`;

  const brand =
    cleanJsxText(navBlock.match(/<(?:span|a|h1|div)[^>]*>([\s\S]{2,40}?)<\/(?:span|a|h1|div)>/i)?.[1] || '') ||
    projectName;

  const cleanHeadings = uniqueNonEmpty(headingMatches, 8);
  const cleanParas = uniqueNonEmpty(paraMatches, 6);
  const cleanButtons = uniqueNonEmpty(buttons, 8);
  const cleanNav = uniqueNonEmpty(navLinks, 6);
  const kind = classifyScreenKind(file.path, src, inputs, cards);

  return {
    filePath: file.path,
    name: screenName,
    kind,
    brand: brand.length <= 28 ? brand : projectName,
    navLinks: cleanNav,
    headings: cleanHeadings,
    paragraphs: cleanParas,
    buttons: cleanButtons,
    cards: cards.slice(0, 8),
    inputs,
    stats,
    images: uniqueNonEmpty(images, 8),
    hasSearch: /type\s*=\s*['"]search['"]|placeholder\s*=\s*['"][^'"]*search/i.test(src),
    hasChart: /(Recharts|ResponsiveContainer|LineChart|BarChart|AreaChart|<canvas|Chart)/i.test(src),
    hasTable: /<table\b/i.test(src),
    footerText,
  };
}

export function analyzeImportedUiProject(
  projectName: string,
  files: Array<{ path: string; content: string }>,
  assets: Record<string, string> = {}
): AnalyzedUiProject {
  const palette = extractPalette(files);
  const fontFamily = extractFontFamily(files);
  const globalCards = extractDataObjects(files, assets);

  const styleFileCount = files.filter((f) => /\.(css|scss|sass)$/i.test(f.path)).length;

  // Discover declared routes
  const routes: string[] = [];
  for (const f of files) {
    const routeRegex = /path\s*=\s*['"`](\/[^'"`]*)['"`]/g;
    let rm: RegExpExecArray | null;
    while ((rm = routeRegex.exec(f.content))) {
      if (!routes.includes(rm[1])) routes.push(rm[1]);
    }
  }

  // Pick actual UI designing files (pages, screens, App, index.html, rich components)
  const uiCandidates = files.filter((f) => {
    const p = f.path.toLowerCase();
    if (/(node_modules|dist|build|\.test\.|\.spec\.|vite\.config|tailwind\.config|eslint|main\.(t|j)sx?$|index\.(t|j)s$)/.test(p)) {
      return false;
    }
    if (/\.html?$/i.test(p)) {
      return /<(div|section|header|main|nav|h1|form|article)/i.test(f.content) && f.content.length > 260;
    }
    if (/\.(tsx|jsx)$/i.test(p)) {
      return /<[a-zA-Z]/.test(f.content);
    }
    return false;
  });

  // Prioritize entry / page / screen files first
  const scoreUiFile = (f: { path: string; content: string }): number => {
    const p = f.path.toLowerCase();
    let score = 0;
    if (/(^|\/)app\.(tsx|jsx)$/.test(p)) score += 100;
    if (/(pages|screens|views|routes)\//i.test(p)) score += 85;
    if (/index\.html?$/i.test(p)) score += 70;
    if (/\.html?$/i.test(p)) score += 55;
    if (/(home|landing|shop|store|product|cart|checkout|dashboard|login|signup|profile|pricing)/i.test(p)) {
      score += 45;
    }
    if (/components\//i.test(p)) score += 18;
    score += Math.min(30, Math.floor(f.content.length / 400));
    return score;
  };

  const rankedUiFiles = [...uiCandidates].sort((a, b) => scoreUiFile(b) - scoreUiFile(a));

  // If App.tsx is mainly a router shell and there are dedicated page files, prioritize the dedicated page files + App if rich
  const pageFiles = rankedUiFiles.filter((f) => /(pages|screens|views)\//i.test(f.path));
  const selectedUiFiles =
    pageFiles.length >= 2
      ? pageFiles.slice(0, 6)
      : rankedUiFiles.slice(0, 6);

  const screens = selectedUiFiles.map((f) =>
    analyzeSingleUiFile(f, projectName, globalCards, assets)
  );

  // Merge shared navbar & footer across screens if a Header/Navbar component exists
  const headerFile = files.find((f) => /(navbar|header)\.(tsx|jsx)$/i.test(f.path));
  if (headerFile) {
    const headerInfo = analyzeSingleUiFile(headerFile, projectName, [], assets);
    screens.forEach((s) => {
      if (s.navLinks.length === 0 && headerInfo.navLinks.length > 0) {
        s.navLinks = headerInfo.navLinks;
      }
      if (s.brand === projectName && headerInfo.brand) {
        s.brand = headerInfo.brand;
      }
      if (!s.hasSearch && headerInfo.hasSearch) {
        s.hasSearch = true;
      }
    });
  }

  const summary = `Analyzed ${uiCandidates.length} UI files & ${styleFileCount} stylesheets (${palette.theme} theme, ${fontFamily}, ${screens.length} screen${screens.length === 1 ? '' : 's'})`;

  return {
    projectName,
    fontFamily,
    palette,
    screens,
    uiFileCount: uiCandidates.length,
    styleFileCount,
    totalFiles: files.length,
    routes,
    summary,
  };
}

function buildEditableElementsForScreen(
  screen: AnalyzedUiScreen,
  palette: AnalyzedPalette,
  fontFamily: string,
  width: number,
  height: number
): { elements: DesignElement[]; contentHeight: number } {
  const els: DesignElement[] = [];
  let z = 10;
  const isCompact = width <= 500;
  const pad = isCompact ? 18 : 48;
  const innerW = width - pad * 2;
  const isDark = palette.theme === 'dark';

  const makeEl = (
    type: DesignElement['type'],
    x: number,
    y: number,
    w: number,
    h: number,
    name: string,
    styleOverrides: Partial<DesignElement['style']>,
    propsOverrides: DesignElement['props'] = {}
  ) => {
    const el = createElementFromType(type, Math.round(x), Math.round(y), z++);
    el.name = name;
    el.width = Math.round(w);
    el.height = Math.round(h);
    el.style = createDefaultStyle({
      ...el.style,
      fontFamily,
      ...styleOverrides,
    });
    el.props = {
      ...el.props,
      ...propsOverrides,
    };
    els.push(el);
    return el;
  };

  let cursorY = 0;

  // 1. Authentic Navbar (unless auth-only centered screen)
  if (screen.kind !== 'auth') {
    const navH = isCompact ? 62 : 72;
    const navItems =
      screen.navLinks.length > 0
        ? screen.navLinks.slice(0, isCompact ? 3 : 5)
        : screen.kind === 'ecommerce'
          ? ['Home', 'Shop', 'Categories', 'Cart']
          : screen.kind === 'dashboard'
            ? ['Overview', 'Analytics', 'Orders', 'Settings']
            : ['Home', 'Features', 'About', 'Contact'];

    makeEl(
      'navbar',
      0,
      0,
      width,
      navH,
      `${screen.brand} Navbar`,
      {
        fillType: 'solid',
        backgroundColor: isDark ? palette.surface : '#FFFFFF',
        borderColor: palette.border,
        borderWidth: 1,
        borderRadius: 0,
        color: palette.text,
        fontSize: isCompact ? 13 : 15,
        fontWeight: 700,
      },
      {
        text: screen.brand,
        navLinks: navItems,
      }
    );
    cursorY = navH + (isCompact ? 20 : 32);

    if (screen.hasSearch) {
      const searchW = isCompact ? innerW : Math.min(460, innerW);
      makeEl(
        'searchbar',
        pad,
        cursorY,
        searchW,
        44,
        'Search Input',
        {
          fillType: 'solid',
          backgroundColor: isDark ? palette.surface : '#FFFFFF',
          borderColor: palette.border,
          borderWidth: 1,
          borderRadius: 12,
          color: palette.text,
          fontSize: 13,
        },
        {
          placeholder: `Search ${screen.brand}...`,
          text: '',
        }
      );
      cursorY += 62;
    }
  } else {
    cursorY = isCompact ? 56 : 80;
  }

  // 2. Auth Screen Layout (Login / Signup)
  if (screen.kind === 'auth') {
    const cardW = isCompact ? innerW : Math.min(460, innerW);
    const cardX = Math.round((width - cardW) / 2);
    const authFields =
      screen.inputs.length > 0
        ? screen.inputs.slice(0, 4)
        : [
            { label: 'Email Address', placeholder: 'you@example.com', inputType: 'email' },
            { label: 'Password', placeholder: 'Enter your password', inputType: 'password' },
          ];
    const cardH = 190 + authFields.length * 70 + 84;

    makeEl(
      'card',
      cardX,
      cursorY,
      cardW,
      cardH,
      `${screen.name} Auth Card`,
      {
        fillType: 'solid',
        backgroundColor: palette.surface,
        borderColor: palette.border,
        borderWidth: 1,
        borderRadius: 20,
        shadow: isDark ? '0 24px 60px rgba(0,0,0,0.45)' : '0 20px 50px rgba(15,23,42,0.08)',
        color: palette.text,
      },
      { text: '' }
    );

    const innerX = cardX + 28;
    const fieldW = cardW - 56;
    let fy = cursorY + 30;

    makeEl(
      'text',
      innerX,
      fy,
      fieldW,
      40,
      'Auth Heading',
      {
        fillType: 'solid',
        backgroundColor: 'transparent',
        borderWidth: 0,
        color: palette.text,
        fontSize: 26,
        fontWeight: 800,
      },
      { text: screen.headings[0] || screen.name }
    );
    fy += 46;

    makeEl(
      'text',
      innerX,
      fy,
      fieldW,
      36,
      'Auth Subtitle',
      {
        fillType: 'solid',
        backgroundColor: 'transparent',
        borderWidth: 0,
        color: palette.muted,
        fontSize: 13,
        fontWeight: 400,
      },
      {
        text:
          screen.paragraphs[0] ||
          `Sign in to continue to ${screen.brand}.`,
      }
    );
    fy += 48;

    authFields.forEach((inp, idx) => {
      makeEl(
        inp.inputType === 'password' ? 'password' : 'input',
        innerX,
        fy,
        fieldW,
        48,
        inp.label || `Field ${idx + 1}`,
        {
          fillType: 'solid',
          backgroundColor: isDark ? palette.bg : '#F8FAFC',
          borderColor: palette.border,
          borderWidth: 1,
          borderRadius: 12,
          color: palette.text,
          fontSize: 13,
        },
        {
          placeholder: inp.placeholder,
          text: '',
        }
      );
      fy += 64;
    });

    const authButtons = screen.buttons.length > 0 ? screen.buttons.slice(0, 3) : ['Login', 'Continue with Google'];
    authButtons.forEach((btnText, bIdx) => {
      const isPrimary = bIdx === 0;
      makeEl(
        'button',
        innerX,
        fy + 8 + bIdx * 58,
        fieldW,
        48,
        bIdx === 0 ? 'Login Button' : `Action Button ${bIdx + 1}`,
        {
          fillType: 'solid',
          backgroundColor: isPrimary ? palette.primary : (isDark ? '#1E293B' : '#FFFFFF'),
          borderColor: isPrimary ? 'transparent' : palette.border,
          borderWidth: isPrimary ? 0 : 1,
          borderRadius: 12,
          color: isPrimary ? '#FFFFFF' : palette.text,
          fontSize: 14,
          fontWeight: 700,
          textAlign: 'center',
        },
        { text: btnText }
      );
    });

    cursorY += cardH + 50 + authButtons.length * 16;
    return { elements: els, contentHeight: Math.max(height, cursorY) };
  }

  // 3. Hero Section (Heading + Subtitle + Primary/Secondary CTA + Hero Image if present)
  const heroHeading = screen.headings[0] || screen.name;
  const heroSub =
    screen.paragraphs[0] ||
    `Built from ${screen.filePath} with ${screen.brand}'s live design tokens and layout.`;
  const hasHeroVisual = !isCompact && Boolean(screen.images[0]) && screen.kind !== 'dashboard';
  const heroTextW = hasHeroVisual ? Math.round(innerW * 0.54) : innerW;

  makeEl(
    'text',
    pad,
    cursorY,
    heroTextW,
    isCompact ? 76 : 92,
    `${screen.name} Hero Title`,
    {
      fillType: 'solid',
      backgroundColor: 'transparent',
      borderWidth: 0,
      color: palette.text,
      fontSize: isCompact ? 28 : 42,
      fontWeight: 800,
      lineHeight: 1.15,
    },
    { text: heroHeading }
  );

  makeEl(
    'text',
    pad,
    cursorY + (isCompact ? 80 : 98),
    heroTextW,
    56,
    `${screen.name} Hero Subtitle`,
    {
      fillType: 'solid',
      backgroundColor: 'transparent',
      borderWidth: 0,
      color: palette.muted,
      fontSize: isCompact ? 13 : 16,
      fontWeight: 400,
      lineHeight: 1.5,
    },
    { text: heroSub }
  );

  const ctaY = cursorY + (isCompact ? 144 : 168);
  const primaryBtnLabel = screen.buttons[0] || (screen.kind === 'ecommerce' ? 'Shop Now' : 'Get Started');
  makeEl(
    'button',
    pad,
    ctaY,
    isCompact ? 160 : 186,
    46,
    'Primary CTA Button',
    {
      fillType: 'solid',
      backgroundColor: palette.primary,
      borderWidth: 0,
      borderRadius: 12,
      color: '#FFFFFF',
      fontSize: 14,
      fontWeight: 700,
      textAlign: 'center',
    },
    { text: primaryBtnLabel }
  );

  if (screen.buttons[1]) {
    makeEl(
      'button',
      pad + (isCompact ? 172 : 202),
      ctaY,
      isCompact ? 150 : 172,
      46,
      'Secondary CTA Button',
      {
        fillType: 'solid',
        backgroundColor: palette.surface,
        borderColor: palette.border,
        borderWidth: 1,
        borderRadius: 12,
        color: palette.text,
        fontSize: 14,
        fontWeight: 600,
        textAlign: 'center',
      },
      { text: screen.buttons[1] }
    );
  }

  if (hasHeroVisual && screen.images[0]) {
    const imgX = pad + heroTextW + 32;
    const imgW = innerW - heroTextW - 32;
    makeEl(
      'image',
      imgX,
      cursorY,
      imgW,
      230,
      'Hero Visual',
      {
        fillType: 'solid',
        backgroundColor: palette.surface,
        borderColor: palette.border,
        borderWidth: 1,
        borderRadius: 20,
      },
      { imageSrc: screen.images[0], text: heroHeading }
    );
  }

  cursorY = ctaY + 76;

  // 4. Dashboard KPI Stats & Chart/Table
  if (screen.kind === 'dashboard' || screen.stats.length >= 2) {
    const kpis =
      screen.stats.length > 0
        ? screen.stats.slice(0, 4)
        : [
            { label: 'Total Revenue', value: '$48,290', delta: '+18.4%' },
            { label: 'Active Orders', value: '1,284', delta: '+9.2%' },
            { label: 'Customers', value: '8,420', delta: '+12.1%' },
            { label: 'Conversion', value: '4.6%', delta: '+2.3%' },
          ];
    const cols = isCompact ? 2 : Math.min(4, kpis.length);
    const gap = 16;
    const cardW = Math.floor((innerW - gap * (cols - 1)) / cols);
    const cardH = 104;

    kpis.forEach((stat, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = pad + col * (cardW + gap);
      const y = cursorY + row * (cardH + gap);
      makeEl(
        'card',
        x,
        y,
        cardW,
        cardH,
        `KPI · ${stat.label}`,
        {
          fillType: 'solid',
          backgroundColor: palette.surface,
          borderColor: palette.border,
          borderWidth: 1,
          borderRadius: 16,
          color: palette.text,
          fontSize: 22,
          fontWeight: 800,
        },
        {
          text: stat.label,
          metricValue: stat.value,
          metricDelta: stat.delta || '+8.4%',
          subtitle: stat.delta || '+8.4%',
        }
      );
    });
    const rows = Math.ceil(kpis.length / cols);
    cursorY += rows * (cardH + gap) + 16;

    if (screen.hasChart || screen.kind === 'dashboard') {
      makeEl(
        'chart',
        pad,
        cursorY,
        innerW,
        240,
        'Analytics Chart',
        {
          fillType: 'solid',
          backgroundColor: palette.surface,
          borderColor: palette.border,
          borderWidth: 1,
          borderRadius: 18,
          color: palette.primary,
        },
        {
          text: screen.headings[1] || `${screen.brand} Performance`,
          chartType: 'bar',
          chartData: [42, 68, 54, 86, 74, 95, 88],
        }
      );
      cursorY += 264;
    }

    if (screen.hasTable) {
      makeEl(
        'table',
        pad,
        cursorY,
        innerW,
        220,
        'Data Table',
        {
          fillType: 'solid',
          backgroundColor: palette.surface,
          borderColor: palette.border,
          borderWidth: 1,
          borderRadius: 16,
          color: palette.text,
        },
        {
          text: screen.headings[2] || 'Recent Records',
        }
      );
      cursorY += 244;
    }
  }

  // 5. Real Product / Feature Cards Grid (Extracted from actual code & data arrays!)
  const cardsToRender: AnalyzedCardItem[] =
    screen.cards.length > 0
      ? screen.cards.slice(0, isCompact ? 4 : 6)
      : screen.headings.slice(1, 4).map((h, idx) => ({
          title: h,
          subtitle: screen.paragraphs[idx + 1] || `Editable module from ${screen.filePath}`,
          image: screen.images[idx + 1],
        }));

  if (cardsToRender.length > 0) {
    if (screen.headings[1]) {
      makeEl(
        'text',
        pad,
        cursorY,
        innerW,
        36,
        'Section Heading',
        {
          fillType: 'solid',
          backgroundColor: 'transparent',
          borderWidth: 0,
          color: palette.text,
          fontSize: isCompact ? 19 : 24,
          fontWeight: 700,
        },
        { text: screen.headings[1] }
      );
      cursorY += 46;
    }

    const cols = isCompact ? 1 : Math.min(3, cardsToRender.length);
    const gap = 20;
    const cardW = Math.floor((innerW - gap * (cols - 1)) / cols);
    const isProductGrid =
      screen.kind === 'ecommerce' ||
      screen.kind === 'cart' ||
      cardsToRender.some((c) => Boolean(c.price));
    const cardH = isProductGrid ? 256 : 168;

    cardsToRender.forEach((item, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = pad + col * (cardW + gap);
      const y = cursorY + row * (cardH + gap);

      makeEl(
        isProductGrid ? 'product-card' : 'card',
        x,
        y,
        cardW,
        cardH,
        item.title,
        {
          fillType: 'solid',
          backgroundColor: palette.surface,
          borderColor: palette.border,
          borderWidth: 1,
          borderRadius: 18,
          color: palette.text,
          fontSize: 15,
          fontWeight: 700,
        },
        {
          text: item.title,
          subtitle: item.subtitle || item.badge || screen.brand,
          price: item.price || (isProductGrid ? '$49.00' : undefined),
          imageSrc: item.image || screen.images[idx % Math.max(1, screen.images.length)],
          ctaText: item.cta || (isProductGrid ? 'Add to Cart' : 'Explore'),
        }
      );
    });

    const rows = Math.ceil(cardsToRender.length / cols);
    cursorY += rows * (cardH + gap) + 24;
  }

  // 6. Form Inputs (if page has a form section like Checkout / Contact / Profile)
  if (screen.inputs.length > 0) {
    const formW = isCompact ? innerW : Math.min(560, innerW);
    screen.inputs.slice(0, 4).forEach((inp, idx) => {
      makeEl(
        inp.inputType === 'password' ? 'password' : 'input',
        pad,
        cursorY,
        formW,
        46,
        inp.label || `Input ${idx + 1}`,
        {
          fillType: 'solid',
          backgroundColor: palette.surface,
          borderColor: palette.border,
          borderWidth: 1,
          borderRadius: 12,
          color: palette.text,
          fontSize: 13,
        },
        {
          placeholder: inp.placeholder,
          text: '',
        }
      );
      cursorY += 58;
    });
    cursorY += 12;
  }

  // 7. Footer
  const footerY = Math.max(cursorY + 16, height - 76);
  makeEl(
    'footer',
    0,
    footerY,
    width,
    72,
    `${screen.brand} Footer`,
    {
      fillType: 'solid',
      backgroundColor: palette.surface,
      borderColor: palette.border,
      borderWidth: 1,
      borderRadius: 0,
      color: palette.muted,
      fontSize: 12,
      fontWeight: 500,
    },
    { text: screen.footerText }
  );

  return {
    elements: els,
    contentHeight: Math.max(height, footerY + 72),
  };
}

export function generateEditableFramesFromAnalysis(
  projectName: string,
  files: Array<{ path: string; content: string }>,
  assets: Record<string, string> = {},
  targetDevice: DeviceType = 'desktop'
): { analysis: AnalyzedUiProject; frames: DesignFrame[] } {
  const analysis = analyzeImportedUiProject(projectName, files, assets);
  const preset = DEVICE_PRESETS[targetDevice] || DEVICE_PRESETS.desktop;
  const screensToBuild =
    analysis.screens.length > 0
      ? analysis.screens
      : [
          {
            filePath: files[0]?.path || 'App.tsx',
            name: `${projectName} Screen`,
            kind: 'landing' as const,
            brand: projectName,
            navLinks: ['Home', 'Products', 'About', 'Contact'],
            headings: [projectName],
            paragraphs: [`Editable visual screen generated from ${projectName}.`],
            buttons: ['Get Started'],
            cards: [],
            inputs: [],
            stats: [],
            images: Object.values(assets).slice(0, 4),
            hasSearch: false,
            hasChart: false,
            hasTable: false,
            footerText: `© ${new Date().getFullYear()} ${projectName}`,
          },
        ];

  const frames: DesignFrame[] = [];
  let cursorX = 60;

  for (const screen of screensToBuild) {
    const built = buildEditableElementsForScreen(
      screen,
      analysis.palette,
      analysis.fontFamily,
      preset.width,
      preset.height
    );

    frames.push({
      id: uid('frame'),
      name: `${screen.name} (Editable)`,
      device: targetDevice,
      x: cursorX,
      y: 60,
      width: preset.width,
      height: preset.height,
      scrollContentHeight: built.contentHeight > preset.height ? built.contentHeight : undefined,
      backgroundType: 'solid',
      backgroundColor: analysis.palette.bg,
      gradient: `linear-gradient(135deg, ${analysis.palette.bg} 0%, ${analysis.palette.surface} 100%)`,
      backgroundBlur: 0,
      backgroundOpacity: 1,
      overlayColor: '#000000',
      overlayOpacity: 0,
      animatedBackground: false,
      clipContent: true,
      locked: false,
      borderRadius: preset.borderRadius,
      autoLayout: {
        enabled: false,
        mode: 'flex-col',
        gap: 16,
        paddingX: 24,
        paddingY: 24,
        align: 'stretch',
        justify: 'start',
      },
      elements: built.elements,
      liveCodePreview: false,
    });

    cursorX += preset.width + 90;
  }

  return { analysis, frames };
}
