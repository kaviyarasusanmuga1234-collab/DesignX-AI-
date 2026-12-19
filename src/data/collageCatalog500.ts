export type CollageCategory =
  | 'Grid'
  | 'Magazine'
  | 'Minimal'
  | 'Cinematic'
  | 'Instagram'
  | 'Pinterest'
  | 'Photography'
  | 'Fashion'
  | 'Travel'
  | 'Product'
  | 'Creative'
  | 'Abstract'
  | '3D'
  | 'Freestyle'
  | 'Asymmetrical'
  | 'Geometric'
  | 'Editorial';

export const COLLAGE_CATEGORIES: CollageCategory[] = [
  'Grid',
  'Magazine',
  'Minimal',
  'Cinematic',
  'Instagram',
  'Pinterest',
  'Photography',
  'Fashion',
  'Travel',
  'Product',
  'Creative',
  'Abstract',
  '3D',
  'Freestyle',
  'Asymmetrical',
  'Geometric',
  'Editorial',
];

export interface CollageSlot {
  x: number; // 0..100 %
  y: number; // 0..100 %
  w: number; // 0..100 %
  h: number; // 0..100 %
  rotate?: number;
  borderRadius?: number; // px
  clipPath?: string;
  zIndex?: number;
  skewX?: number;
  skewY?: number;
  perspective?: number;
  rotateY?: number;
  rotateX?: number;
}

export interface CollageTemplate {
  id: string;
  name: string;
  category: CollageCategory;
  aspect: 'square' | 'portrait' | 'landscape' | 'wide';
  slotCount: number;
  slots: CollageSlot[];
  defaultGap: number;
  defaultRadius: number;
  defaultBg: string;
  tags: string[];
  isCustom?: boolean;
}

export type CollageBgGroup =
  | 'Solid'
  | 'Gradient'
  | 'Abstract'
  | 'Nature'
  | 'Cinematic'
  | 'Texture'
  | 'Transparent';

export interface CollageBackgroundPreset {
  id: string;
  name: string;
  group: CollageBgGroup;
  css: string;
  isLight?: boolean;
}

export const COLLAGE_BACKGROUND_LIBRARY: CollageBackgroundPreset[] = [
  // Solid
  { id: 'bg-s-1', name: 'Studio Obsidian', group: 'Solid', css: '#090d16' },
  { id: 'bg-s-2', name: 'Gallery Ivory', group: 'Solid', css: '#f8fafc', isLight: true },
  { id: 'bg-s-3', name: 'Warm Paper', group: 'Solid', css: '#f3ede2', isLight: true },
  { id: 'bg-s-4', name: 'Slate Charcoal', group: 'Solid', css: '#1e293b' },
  { id: 'bg-s-5', name: 'Midnight Navy', group: 'Solid', css: '#0f172a' },
  { id: 'bg-s-6', name: 'Blush Cream', group: 'Solid', css: '#fdf2f8', isLight: true },
  // Gradient
  { id: 'bg-g-1', name: 'Neon Aurora', group: 'Gradient', css: 'linear-gradient(135deg, #0f172a 0%, #312e81 45%, #0ea5e9 100%)' },
  { id: 'bg-g-2', name: 'Sunset Silk', group: 'Gradient', css: 'linear-gradient(135deg, #ff6b6b 0%, #feca57 55%, #ff9ff3 100%)', isLight: true },
  { id: 'bg-g-3', name: 'Cyber Violet', group: 'Gradient', css: 'linear-gradient(135deg, #0b0617 0%, #4c1d95 52%, #ec4899 100%)' },
  { id: 'bg-g-4', name: 'Emerald Lagoon', group: 'Gradient', css: 'linear-gradient(135deg, #022c22 0%, #065f46 48%, #22d3ee 100%)' },
  { id: 'bg-g-5', name: 'Gold Noir', group: 'Gradient', css: 'linear-gradient(135deg, #09090b 0%, #27272a 55%, #b45309 100%)' },
  { id: 'bg-g-6', name: 'Arctic Mist', group: 'Gradient', css: 'linear-gradient(160deg, #e0f2fe 0%, #f1f5f9 50%, #fae8ff 100%)', isLight: true },
  // Abstract
  { id: 'bg-a-1', name: 'Prism Mesh', group: 'Abstract', css: 'radial-gradient(at 15% 20%, rgba(168,85,247,0.65), transparent 55%), radial-gradient(at 85% 30%, rgba(34,211,238,0.55), transparent 50%), radial-gradient(at 50% 85%, rgba(244,63,94,0.5), transparent 55%), #0a0c16' },
  { id: 'bg-a-2', name: 'Fluid Coral', group: 'Abstract', css: 'radial-gradient(at 20% 80%, rgba(251,146,60,0.7), transparent 55%), radial-gradient(at 80% 15%, rgba(236,72,153,0.65), transparent 55%), #1b1026' },
  { id: 'bg-a-3', name: 'Electric Swirl', group: 'Abstract', css: 'conic-gradient(from 180deg at 50% 50%, #0f172a, #1d4ed8, #7c3aed, #06b6d4, #0f172a)' },
  { id: 'bg-a-4', name: 'Soft Pastel Bloom', group: 'Abstract', css: 'radial-gradient(at 25% 25%, #fbcfe8, transparent 55%), radial-gradient(at 80% 75%, #bae6fd, transparent 55%), #f8fafc', isLight: true },
  // Nature
  { id: 'bg-n-1', name: 'Forest Canopy', group: 'Nature', css: 'linear-gradient(180deg, #064e3b 0%, #14532d 48%, #052e16 100%)' },
  { id: 'bg-n-2', name: 'Ocean Horizon', group: 'Nature', css: 'linear-gradient(180deg, #0284c7 0%, #0ea5e9 40%, #0c4a6e 100%)' },
  { id: 'bg-n-3', name: 'Desert Dusk', group: 'Nature', css: 'linear-gradient(180deg, #7c2d12 0%, #ea580c 42%, #fde68a 100%)', isLight: true },
  { id: 'bg-n-4', name: 'Botanical Sage', group: 'Nature', css: 'linear-gradient(145deg, #ecfdf5 0%, #d1fae5 50%, #a7f3d0 100%)', isLight: true },
  // Cinematic
  { id: 'bg-c-1', name: 'Teal & Amber Film', group: 'Cinematic', css: 'linear-gradient(125deg, #042f2e 0%, #0f172a 48%, #9a3412 100%)' },
  { id: 'bg-c-2', name: 'Noir Spotlight', group: 'Cinematic', css: 'radial-gradient(circle at 50% 35%, #334155 0%, #0f172a 55%, #020617 100%)' },
  { id: 'bg-c-3', name: 'Anamorphic Flare', group: 'Cinematic', css: 'radial-gradient(ellipse at 50% 50%, rgba(56,189,248,0.45) 0%, rgba(15,23,42,0.95) 58%, #020617 100%)' },
  { id: 'bg-c-4', name: 'Golden Hour', group: 'Cinematic', css: 'linear-gradient(135deg, #451a03 0%, #b45309 45%, #fde047 100%)' },
  // Texture
  { id: 'bg-t-1', name: 'Fine Dot Grid', group: 'Texture', css: 'radial-gradient(rgba(148,163,184,0.35) 1px, transparent 1px) 0 0 / 16px 16px, #0f172a' },
  { id: 'bg-t-2', name: 'Editorial Blueprint', group: 'Texture', css: 'linear-gradient(rgba(56,189,248,0.16) 1px, transparent 1px) 0 0 / 24px 24px, linear-gradient(90deg, rgba(56,189,248,0.16) 1px, transparent 1px) 0 0 / 24px 24px, #0c1f3d' },
  { id: 'bg-t-3', name: 'Diagonal Canvas', group: 'Texture', css: 'repeating-linear-gradient(45deg, rgba(255,255,255,0.04) 0, rgba(255,255,255,0.04) 4px, transparent 4px, transparent 14px), #111827' },
  { id: 'bg-t-4', name: 'Warm Linen', group: 'Texture', css: 'repeating-linear-gradient(0deg, rgba(120,113,108,0.08) 0 2px, transparent 2px 6px), repeating-linear-gradient(90deg, rgba(120,113,108,0.08) 0 2px, transparent 2px 6px), #f5f0e6', isLight: true },
  // Transparent
  { id: 'bg-tr-1', name: 'Transparent Alpha', group: 'Transparent', css: 'transparent' },
];

const GEO_CLIPS = [
  'polygon(50% 0%, 100% 38%, 82% 100%, 18% 100%, 0% 38%)', // pentagon
  'polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)', // hex
  'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)', // diamond
  'polygon(0% 0%, 100% 0%, 85% 100%, 0% 100%)', // slanted right
  'polygon(15% 0%, 100% 0%, 100% 100%, 0% 100%)', // slanted left
  'polygon(0% 8%, 100% 0%, 100% 92%, 0% 100%)', // trapezoid skew
  'polygon(30% 0%, 70% 0%, 100% 30%, 100% 70%, 70% 100%, 30% 100%, 0% 70%, 0% 30%)', // octagon
  'ellipse(48% 48% at 50% 50%)', // circle
];

const round2 = (n: number) => Math.round(n * 100) / 100;

// Deterministic pseudo-random helper so every template ID is repeatable & unique
function seeded(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// Binary Space Partitioning layout generator that guarantees genuinely distinct non-overlapping rectangles
function bspSplit(
  x: number,
  y: number,
  w: number,
  h: number,
  targetCount: number,
  rng: () => number,
  biasMode: 'balanced' | 'hero-left' | 'hero-top' | 'strip' | 'asymmetric',
  depth = 0
): CollageSlot[] {
  if (targetCount <= 1 || w < 10 || h < 10 || depth > 6) {
    return [{ x: round2(x), y: round2(y), w: round2(w), h: round2(h) }];
  }

  let horizontal: boolean;
  if (biasMode === 'strip') {
    horizontal = depth % 2 === 0 ? w < h * 1.1 : w > h * 1.6;
  } else if (biasMode === 'hero-top' && depth === 0) {
    horizontal = true;
  } else if (biasMode === 'hero-left' && depth === 0) {
    horizontal = false;
  } else {
    horizontal = w / h < 0.95 ? true : h / w < 0.95 ? false : rng() > 0.5;
  }

  let ratio = 0.5;
  if (biasMode === 'hero-left' && depth === 0) ratio = 0.56 + rng() * 0.14;
  else if (biasMode === 'hero-top' && depth === 0) ratio = 0.54 + rng() * 0.16;
  else if (biasMode === 'asymmetric') ratio = 0.28 + rng() * 0.44;
  else ratio = 0.34 + rng() * 0.32;

  const firstCount = Math.max(1, Math.min(targetCount - 1, Math.round(targetCount * ratio)));
  const secondCount = targetCount - firstCount;

  if (horizontal) {
    const h1 = h * ratio;
    return [
      ...bspSplit(x, y, w, h1, firstCount, rng, biasMode, depth + 1),
      ...bspSplit(x, y + h1, w, h - h1, secondCount, rng, biasMode, depth + 1),
    ];
  }
  const w1 = w * ratio;
  return [
    ...bspSplit(x, y, w1, h, firstCount, rng, biasMode, depth + 1),
    ...bspSplit(x + w1, y, w - w1, h, secondCount, rng, biasMode, depth + 1),
  ];
}

function buildRegularGrid(cols: number, rows: number): CollageSlot[] {
  const slots: CollageSlot[] = [];
  const cw = 100 / cols;
  const ch = 100 / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      slots.push({ x: round2(c * cw), y: round2(r * ch), w: round2(cw), h: round2(ch) });
    }
  }
  return slots;
}

function buildMasonryColumns(colCounts: number[], rng: () => number): CollageSlot[] {
  const slots: CollageSlot[] = [];
  const cw = 100 / colCounts.length;
  colCounts.forEach((count, colIdx) => {
    const weights = Array.from({ length: count }, () => 0.55 + rng() * 1.15);
    const sum = weights.reduce((a, b) => a + b, 0);
    let cy = 0;
    weights.forEach((wt) => {
      const ch = (wt / sum) * 100;
      slots.push({ x: round2(colIdx * cw), y: round2(cy), w: round2(cw), h: round2(ch) });
      cy += ch;
    });
  });
  return slots;
}

function generateCategoryTemplates(category: CollageCategory, count: number, catIndex: number): CollageTemplate[] {
  const out: CollageTemplate[] = [];
  const seenSignatures = new Set<string>();

  for (let i = 0; i < count; i++) {
    const seed = (catIndex + 1) * 10007 + (i + 1) * 131 + (i * i * 7);
    const rng = seeded(seed);
    let slots: CollageSlot[] = [];
    let aspect: CollageTemplate['aspect'] = 'square';
    let defaultGap = 6;
    let defaultRadius = 10;
    let defaultBg = COLLAGE_BACKGROUND_LIBRARY[(catIndex + i) % (COLLAGE_BACKGROUND_LIBRARY.length - 1)].css;

    const variant = i % 6;

    switch (category) {
      case 'Grid': {
        const patterns: [number, number][] = [
          [2, 1], [1, 2], [2, 2], [3, 1], [1, 3], [3, 2], [2, 3], [3, 3], [4, 2], [2, 4], [4, 3], [3, 4], [4, 4],
        ];
        if (i < patterns.length) {
          const [c, r] = patterns[i];
          slots = buildRegularGrid(c, r);
        } else {
          slots = bspSplit(0, 0, 100, 100, 3 + (i % 7), rng, 'balanced');
        }
        defaultGap = 4 + (i % 4) * 3;
        defaultRadius = (i % 5) * 4;
        aspect = i % 3 === 0 ? 'landscape' : i % 3 === 1 ? 'square' : 'portrait';
        break;
      }
      case 'Magazine': {
        aspect = i % 2 === 0 ? 'portrait' : 'landscape';
        const target = 3 + (i % 6);
        slots = bspSplit(0, 0, 100, 100, target, rng, i % 2 === 0 ? 'hero-left' : 'hero-top');
        // Add subtle editorial inset margin variance
        if (variant === 0) {
          slots[0] = { ...slots[0], zIndex: 2 };
        }
        defaultBg = i % 2 === 0 ? '#f8fafc' : '#0f172a';
        defaultGap = 6 + (i % 3) * 4;
        defaultRadius = i % 2 === 0 ? 0 : 8;
        break;
      }
      case 'Minimal': {
        aspect = i % 2 === 0 ? 'square' : 'portrait';
        const pad = 10 + (i % 4) * 4;
        const inner = 100 - pad * 2;
        slots = bspSplit(pad, pad, inner, inner, 1 + (i % 4), rng, 'balanced');
        defaultBg = i % 2 === 0 ? '#f3ede2' : '#0b1020';
        defaultGap = 10 + (i % 3) * 4;
        defaultRadius = 2 + (i % 4) * 3;
        break;
      }
      case 'Cinematic': {
        aspect = 'wide';
        const countSlots = 2 + (i % 5);
        if (variant < 2) {
          // Letterbox horizontal strip
          const w = 100 / countSlots;
          slots = Array.from({ length: countSlots }, (_, k) => ({
            x: round2(k * w),
            y: round2(12 + (k % 2 === 0 ? 0 : (i % 3) * 4)),
            w: round2(w),
            h: round2(76 - (k % 2 === 0 ? 0 : (i % 3) * 8)),
          }));
        } else {
          slots = bspSplit(0, 8, 100, 84, countSlots, rng, 'hero-left');
        }
        defaultBg = COLLAGE_BACKGROUND_LIBRARY[20 + (i % 4)].css;
        defaultGap = 4;
        defaultRadius = 2;
        break;
      }
      case 'Instagram': {
        aspect = i % 2 === 0 ? 'square' : 'portrait';
        const target = 2 + (i % 7);
        if (variant === 0) {
          slots = buildMasonryColumns([2, 1 + (i % 2), 2], rng);
        } else {
          slots = bspSplit(0, 0, 100, 100, target, rng, i % 3 === 0 ? 'hero-top' : 'balanced');
        }
        defaultRadius = 12 + (i % 4) * 4;
        defaultGap = 5 + (i % 3) * 2;
        break;
      }
      case 'Pinterest': {
        aspect = 'portrait';
        const cols = 2 + (i % 2);
        const colCounts = Array.from({ length: cols }, (_, k) => 2 + ((i + k) % 3));
        slots = buildMasonryColumns(colCounts, rng);
        defaultRadius = 16;
        defaultGap = 8;
        defaultBg = '#f8fafc';
        break;
      }
      case 'Photography': {
        aspect = i % 2 === 0 ? 'landscape' : 'portrait';
        const target = 2 + (i % 6);
        slots = bspSplit(4, 4, 92, 92, target, rng, variant === 0 ? 'hero-left' : 'balanced');
        defaultBg = i % 3 === 0 ? '#090d16' : '#f8fafc';
        defaultRadius = 0;
        defaultGap = 5;
        break;
      }
      case 'Fashion': {
        aspect = 'portrait';
        const base = bspSplit(0, 0, 100, 100, 3 + (i % 4), rng, 'hero-left');
        // Add an overlapping floating detail card on top
        slots = base.map((s, idx) => (idx === 0 ? { ...s, zIndex: 1 } : s));
        if (i % 2 === 0) {
          slots.push({
            x: round2(28 + rng() * 32),
            y: round2(32 + rng() * 28),
            w: round2(24 + rng() * 14),
            h: round2(26 + rng() * 14),
            rotate: round2((rng() - 0.5) * 6),
            zIndex: 5,
            borderRadius: 6,
          });
        }
        defaultBg = '#f3ede2';
        defaultGap = 6;
        break;
      }
      case 'Travel': {
        aspect = i % 2 === 0 ? 'landscape' : 'square';
        const n = 3 + (i % 4);
        slots = [];
        // Polaroid-style slightly rotated floating snapshots
        for (let k = 0; k < n; k++) {
          const col = k % 2;
          const row = Math.floor(k / 2);
          const w = round2(42 + rng() * 16);
          const h = round2(40 + rng() * 16);
          slots.push({
            x: round2(Math.min(100 - w - 3, col * 42 + 4 + rng() * 10)),
            y: round2(Math.min(100 - h - 3, row * 38 + 4 + rng() * 10)),
            w,
            h,
            rotate: round2((rng() - 0.5) * 18),
            borderRadius: 6,
            zIndex: k + 1,
          });
        }
        defaultBg = COLLAGE_BACKGROUND_LIBRARY[16 + (i % 4)].css;
        defaultGap = 4;
        break;
      }
      case 'Product': {
        aspect = i % 2 === 0 ? 'square' : 'landscape';
        slots = bspSplit(3, 3, 94, 94, 2 + (i % 4), rng, i % 2 === 0 ? 'hero-left' : 'hero-top');
        defaultRadius = 14 + (i % 3) * 4;
        defaultGap = 8;
        defaultBg = '#0f172a';
        break;
      }
      case 'Creative': {
        aspect = 'square';
        const n = 3 + (i % 5);
        slots = bspSplit(0, 0, 100, 100, n, rng, 'asymmetric').map((s, idx) => ({
          ...s,
          borderRadius: idx % 2 === 0 ? 999 : 14,
          rotate: idx % 3 === 0 ? round2((rng() - 0.5) * 8) : 0,
          zIndex: idx + 1,
        }));
        defaultGap = 6;
        defaultBg = COLLAGE_BACKGROUND_LIBRARY[12 + (i % 4)].css;
        break;
      }
      case 'Abstract': {
        aspect = i % 2 === 0 ? 'square' : 'landscape';
        const n = 3 + (i % 5);
        slots = bspSplit(2, 2, 96, 96, n, rng, 'asymmetric').map((s, idx) => ({
          ...s,
          clipPath: GEO_CLIPS[(i + idx) % GEO_CLIPS.length],
          rotate: round2((rng() - 0.5) * 14),
          zIndex: idx + 1,
        }));
        defaultBg = COLLAGE_BACKGROUND_LIBRARY[12 + (i % 4)].css;
        break;
      }
      case '3D': {
        aspect = 'landscape';
        const n = 3 + (i % 4);
        const stepX = 76 / Math.max(1, n - 1);
        slots = Array.from({ length: n }, (_, k) => ({
          x: round2(4 + k * stepX * 0.85),
          y: round2(12 + Math.abs(k - (n - 1) / 2) * (5 + (i % 4))),
          w: round2(Math.max(24, 48 - n * 4)),
          h: round2(68 - (i % 3) * 6),
          perspective: 700,
          rotateY: round2((k - (n - 1) / 2) * (10 + (i % 5) * 3)),
          rotateX: round2((rng() - 0.5) * 10),
          zIndex: n - Math.abs(k - Math.floor(n / 2)),
          borderRadius: 12,
        }));
        defaultBg = '#070a12';
        break;
      }
      case 'Freestyle': {
        aspect = i % 3 === 0 ? 'landscape' : 'square';
        const n = 3 + (i % 5);
        slots = Array.from({ length: n }, (_, k) => {
          const w = round2(28 + rng() * 30);
          const h = round2(28 + rng() * 30);
          return {
            x: round2(rng() * (98 - w) + 1),
            y: round2(rng() * (98 - h) + 1),
            w,
            h,
            rotate: round2((rng() - 0.5) * 28),
            borderRadius: 4 + Math.floor(rng() * 18),
            zIndex: k + 1,
          };
        });
        defaultBg = COLLAGE_BACKGROUND_LIBRARY[(i * 3) % (COLLAGE_BACKGROUND_LIBRARY.length - 1)].css;
        break;
      }
      case 'Asymmetrical': {
        aspect = i % 2 === 0 ? 'landscape' : 'portrait';
        slots = bspSplit(0, 0, 100, 100, 3 + (i % 6), rng, 'asymmetric');
        defaultGap = 5 + (i % 4) * 2;
        defaultRadius = 6 + (i % 3) * 4;
        break;
      }
      case 'Geometric': {
        aspect = 'square';
        const n = 3 + (i % 5);
        const cols = n <= 4 ? 2 : 3;
        const rows = Math.ceil(n / cols);
        const cw = 100 / cols;
        const ch = 100 / rows;
        slots = Array.from({ length: n }, (_, k) => ({
          x: round2((k % cols) * cw + 2),
          y: round2(Math.floor(k / cols) * ch + 2),
          w: round2(cw - 4),
          h: round2(ch - 4),
          clipPath: GEO_CLIPS[(i + (k % 3 === 0 ? 0 : k)) % GEO_CLIPS.length],
          skewX: i % 4 === 0 ? round2((k % 2 === 0 ? 1 : -1) * 6) : 0,
        }));
        defaultBg = '#090d16';
        break;
      }
      case 'Editorial': {
        aspect = 'portrait';
        const n = 2 + (i % 5);
        slots = bspSplit(5, 8, 90, 84, n, rng, variant % 2 === 0 ? 'hero-top' : 'strip');
        defaultBg = i % 2 === 0 ? '#f8fafc' : '#111827';
        defaultGap = 7;
        defaultRadius = 0;
        break;
      }
    }

    // Deduplicate structurally using signature
    const sig = slots.map((s) => `${Math.round(s.x)}:${Math.round(s.y)}:${Math.round(s.w)}:${Math.round(s.h)}:${s.rotate || 0}:${s.clipPath || ''}`).join('|');
    if (seenSignatures.has(sig)) {
      // Shift first split slightly to guarantee distinct geometry
      slots = slots.map((s, idx) => ({
        ...s,
        rotate: (s.rotate || 0) + (idx === 0 ? (i % 2 === 0 ? 2 : -2) : 0),
        borderRadius: ((s.borderRadius ?? defaultRadius) + (idx + i) * 3) % 36,
      }));
    }
    seenSignatures.add(sig);

    const styleAdj = ['Classic', 'Studio', 'Vogue', 'Split', 'Prism', 'Nova', 'Apex', 'Flow', 'Frame', 'Pure', 'Focus', 'Aura', 'Edge', 'Drift', 'Mosaic', 'Horizon'];
    out.push({
      id: `col-${category.toLowerCase().replace(/[^a-z0-9]/g, '')}-${i + 1}`,
      name: `${category} ${styleAdj[i % styleAdj.length]} #${i + 1}`,
      category,
      aspect,
      slotCount: slots.length,
      slots,
      defaultGap,
      defaultRadius,
      defaultBg,
      tags: [category.toLowerCase(), `${slots.length}-photo`, aspect, 'collage'],
    });
  }
  return out;
}

// 17 categories * 30 unique layouts = 510 structurally distinct collage templates!
export const COLLAGE_CATALOG_500: CollageTemplate[] = COLLAGE_CATEGORIES.flatMap((cat, idx) =>
  generateCategoryTemplates(cat, 30, idx)
);

const CUSTOM_COLLAGE_KEY = 'designx_custom_collages_v1';

export function loadCustomCollages(): CollageTemplate[] {
  try {
    const raw = localStorage.getItem(CUSTOM_COLLAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomCollage(template: CollageTemplate): CollageTemplate[] {
  const existing = loadCustomCollages().filter((t) => t.id !== template.id);
  const next = [{ ...template, isCustom: true }, ...existing];
  try {
    localStorage.setItem(CUSTOM_COLLAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore quota errors
  }
  return next;
}

export function deleteCustomCollage(id: string): CollageTemplate[] {
  const next = loadCustomCollages().filter((t) => t.id !== id);
  try {
    localStorage.setItem(CUSTOM_COLLAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore quota errors
  }
  return next;
}
