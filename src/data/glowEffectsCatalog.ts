import { ElementStyle } from '../types/design';

export interface LiveGlowEffectPreset {
  id: string;
  name: string;
  category:
    | 'RGB Live'
    | 'Neon Cyber'
    | 'Aurora'
    | 'Fire & Magma'
    | 'Ice & Cryo'
    | 'Gold & Luxury'
    | 'Pastel Dream'
    | 'Matrix & Bio'
    | 'Plasma'
    | 'Outline Halo';
  color: string;
  secondary: string;
  glowIntensity: number;
  outlineGlowIntensity: number;
  bgGlowIntensity: number;
  liveRgb?: boolean;
  rgbSpeed?: number;
  previewBg: string;
}

export interface VisualEffectPreset {
  id: string;
  name: string;
  category:
    | 'Soft Shadow'
    | 'Deep Elevation'
    | 'Colored Shadow'
    | 'Glass & Frost'
    | 'Neon Outline'
    | 'Bevel & 3D'
    | 'Ambient Aura'
    | 'Retro & Glitch'
    | 'Editorial';
  shadowColor: string;
  shadowBlur: number;
  shadowX: number;
  shadowY: number;
  backdropBlur?: number;
  glassmorphism?: boolean;
  neumorphism?: boolean;
  borderWidth?: number;
  borderColor?: string;
  outlineGlowColor?: string;
  outlineGlowIntensity?: number;
  bgGlowColor?: string;
  bgGlowIntensity?: number;
  blendMode?: ElementStyle['blendMode'];
  previewCss: string;
}

const GLOW_PALETTES: Array<{
  category: LiveGlowEffectPreset['category'];
  pairs: Array<[string, string, string]>;
  liveRgb?: boolean;
}> = [
  {
    category: 'RGB Live',
    liveRgb: true,
    pairs: [
      ['Chroma Pulse', '#FF006E', '#00D4FF'],
      ['Prism Wave', '#7C3AED', '#22D3EE'],
      ['Arcade Spectrum', '#FF2E63', '#08D9D6'],
      ['Rainbow Drift', '#FACC15', '#EC4899'],
      ['Hyper Cycle', '#10B981', '#8B5CF6'],
      ['Laser Loop', '#00F5D4', '#F15BB5'],
      ['Vortex RGB', '#3A86FF', '#FFBE0B'],
      ['Disco Core', '#FF007F', '#00FF87'],
      ['Sonic Beam', '#06B6D4', '#F43F5E'],
      ['Turbo Prism', '#F97316', '#38BDF8'],
      ['Spectrum Edge', '#A855F7', '#4ADE80'],
      ['RGB Aura', '#EC4899', '#3B82F6'],
    ],
  },
  {
    category: 'Neon Cyber',
    pairs: [
      ['Cyber Magenta', '#FF00AA', '#7C3AED'],
      ['Electric Cyan', '#00F0FF', '#2563EB'],
      ['Synth Pink', '#FF2A85', '#9333EA'],
      ['Tokyo Night', '#38BDF8', '#F472B6'],
      ['Blade Blue', '#0EA5E9', '#22D3EE'],
      ['Voltage Lime', '#A3E635', '#10B981'],
      ['Arcade Violet', '#8B5CF6', '#EC4899'],
      ['Neon Coral', '#FB7185', '#F97316'],
      ['Laser Teal', '#14B8A6', '#06B6D4'],
      ['Overdrive Red', '#EF4444', '#F43F5E'],
      ['Grid Amber', '#F59E0B', '#EF4444'],
      ['Chrome Pulse', '#E2E8F0', '#38BDF8'],
    ],
  },
  {
    category: 'Aurora',
    pairs: [
      ['Nordic Mint', '#34D399', '#22D3EE'],
      ['Polar Sky', '#60A5FA', '#A78BFA'],
      ['Borealis Green', '#10B981', '#6366F1'],
      ['Arctic Rose', '#F472B6', '#38BDF8'],
      ['Celestial Mist', '#818CF8', '#2DD4BF'],
      ['Glacier Lilac', '#C084FC', '#7DD3FC'],
      ['Dawn Ribbon', '#FDE047', '#34D399'],
      ['Night Horizon', '#06B6D4', '#8B5CF6'],
      ['Fjord Glow', '#2DD4BF', '#3B82F6'],
      ['Cosmic Curtain', '#A855F7', '#10B981'],
      ['Starlight Teal', '#5EEAD4', '#A78BFA'],
      ['Subzero Veil', '#BAE6FD', '#6366F1'],
    ],
  },
  {
    category: 'Fire & Magma',
    pairs: [
      ['Solar Flare', '#F97316', '#FACC15'],
      ['Lava Core', '#DC2626', '#F97316'],
      ['Phoenix Wing', '#EF4444', '#FBBF24'],
      ['Ember Spark', '#EA580C', '#FB7185'],
      ['Inferno Ring', '#B91C1C', '#F59E0B'],
      ['Sunburst Edge', '#FDE047', '#F97316'],
      ['Molten Amber', '#D97706', '#EF4444'],
      ['Blaze Coral', '#FB7185', '#FDE047'],
      ['Volcano Pulse', '#991B1B', '#FB923C'],
      ['Dragon Breath', '#F43F5E', '#FACC15'],
      ['Heatwave', '#F97316', '#EC4899'],
      ['Magma Gold', '#F59E0B', '#FEF08A'],
    ],
  },
  {
    category: 'Ice & Cryo',
    pairs: [
      ['Cryo Blue', '#38BDF8', '#E0F2FE'],
      ['Frost Bite', '#7DD3FC', '#0284C7'],
      ['Diamond Ice', '#E0F2FE', '#60A5FA'],
      ['Permafrost', '#22D3EE', '#818CF8'],
      ['Iceberg Cyan', '#06B6D4', '#BAE6FD'],
      ['Snow Halo', '#F8FAFC', '#38BDF8'],
      ['Glacier Edge', '#60A5FA', '#2DD4BF'],
      ['Crystal Mint', '#99F6E4', '#3B82F6'],
      ['Winter Spark', '#93C5FD', '#C4B5FD'],
      ['Subarctic', '#0EA5E9', '#14B8A6'],
      ['Avalanche', '#E2E8F0', '#22D3EE'],
      ['Arctic Cobalt', '#2563EB', '#7DD3FC'],
    ],
  },
  {
    category: 'Gold & Luxury',
    pairs: [
      ['Royal Gold', '#FACC15', '#D97706'],
      ['Champagne Halo', '#FDE68A', '#F59E0B'],
      ['Rose Gold', '#FDA4AF', '#F59E0B'],
      ['Imperial Bronze', '#F59E0B', '#B45309'],
      ['Platinum Shine', '#F1F5F9', '#94A3B8'],
      ['Amber Crown', '#FBBF24', '#EA580C'],
      ['Sunlit Brass', '#EAB308', '#A16207'],
      ['Saffron Silk', '#FB923C', '#FDE047'],
      ['Diamond Luxe', '#FFFFFF', '#FDE68A'],
      ['Velvet Gold', '#F59E0B', '#7C3AED'],
      ['Gilded Emerald', '#FACC15', '#10B981'],
      ['Opal Luxe', '#F9A8D4', '#FDE68A'],
    ],
  },
  {
    category: 'Pastel Dream',
    pairs: [
      ['Cotton Candy', '#F9A8D4', '#93C5FD'],
      ['Lavender Haze', '#C4B5FD', '#FBCFE8'],
      ['Mint Cloud', '#A7F3D0', '#BAE6FD'],
      ['Peach Mist', '#FDBA74', '#F9A8D4'],
      ['Bubblegum Glow', '#F472B6', '#C084FC'],
      ['Sky Blossom', '#BAE6FD', '#FDE68A'],
      ['Lilac Breeze', '#DDD6FE', '#6EE7B7'],
      ['Honey Dew', '#FEF08A', '#86EFAC'],
      ['Sakura Aura', '#FBCFE8', '#FB7185'],
      ['Matcha Glow', '#BBF7D0', '#2DD4BF'],
      ['Dreamy Iris', '#A5B4FC', '#F9A8D4'],
      ['Cloud Nine', '#E0E7FF', '#BAE6FD'],
    ],
  },
  {
    category: 'Matrix & Bio',
    pairs: [
      ['Matrix Code', '#22C55E', '#4ADE80'],
      ['Biohazard', '#84CC16', '#22C55E'],
      ['Acid Lime', '#A3E635', '#FACC15'],
      ['Emerald Pulse', '#10B981', '#059669'],
      ['Toxic Mint', '#34D399', '#A3E635'],
      ['Radioactive', '#BEF264', '#10B981'],
      ['Cyber Fern', '#4ADE80', '#06B6D4'],
      ['Venom Green', '#16A34A', '#84CC16'],
      ['Plasma Leaf', '#2DD4BF', '#4ADE80'],
      ['Hacker Glow', '#00FF66', '#00CC88'],
      ['Jade Energy', '#10B981', '#22D3EE'],
      ['Neon Moss', '#65A30D', '#34D399'],
    ],
  },
  {
    category: 'Plasma',
    pairs: [
      ['Arc Reactor', '#22D3EE', '#3B82F6'],
      ['Plasma Violet', '#A855F7', '#EC4899'],
      ['Quantum Flare', '#6366F1', '#06B6D4'],
      ['Nova Burst', '#F43F5E', '#8B5CF6'],
      ['Fusion Core', '#F97316', '#7C3AED'],
      ['Warp Drive', '#38BDF8', '#A855F7'],
      ['Nebula Surge', '#EC4899', '#22D3EE'],
      ['Gamma Ray', '#4ADE80', '#7C3AED'],
      ['Supernova', '#FDE047', '#EC4899'],
      ['Ion Thruster', '#0EA5E9', '#10B981'],
      ['Pulsar Beam', '#818CF8', '#F472B6'],
      ['Dark Matter', '#6D28D9', '#22D3EE'],
    ],
  },
  {
    category: 'Outline Halo',
    pairs: [
      ['White Halo', '#FFFFFF', '#94A3B8'],
      ['Cyan Rim', '#22D3EE', '#0284C7'],
      ['Violet Rim', '#8B5CF6', '#4C1D95'],
      ['Rose Rim', '#FB7185', '#BE123C'],
      ['Amber Rim', '#FBBF24', '#B45309'],
      ['Emerald Rim', '#34D399', '#047857'],
      ['Sky Rim', '#38BDF8', '#1D4ED8'],
      ['Pink Rim', '#F472B6', '#9D174D'],
      ['Lime Rim', '#A3E635', '#4D7C0F'],
      ['Indigo Rim', '#818CF8', '#312E81'],
      ['Red Rim', '#F87171', '#991B1B'],
      ['Gold Rim', '#FDE047', '#CA8A04'],
    ],
  },
];

export const LIVE_GLOW_EFFECTS: LiveGlowEffectPreset[] = GLOW_PALETTES.flatMap((group, gIdx) =>
  group.pairs.map(([name, color, secondary], pIdx) => {
    const isOutline = group.category === 'Outline Halo';
    const glowInt = isOutline ? 10 : 18 + (pIdx % 3) * 8;
    const outlineInt = isOutline ? 20 : 14 + (pIdx % 2) * 8;
    const bgInt = group.liveRgb ? 28 : 20 + (pIdx % 3) * 6;
    return {
      id: `glow_${gIdx}_${pIdx}`,
      name,
      category: group.category,
      color,
      secondary,
      glowIntensity: glowInt,
      outlineGlowIntensity: outlineInt,
      bgGlowIntensity: bgInt,
      liveRgb: Boolean(group.liveRgb),
      rgbSpeed: group.liveRgb ? 2.4 + (pIdx % 4) * 0.7 : undefined,
      previewBg: group.liveRgb
        ? `conic-gradient(from 0deg, ${color}, ${secondary}, #10B981, #FACC15, ${color})`
        : `radial-gradient(circle at 30% 30%, ${color} 0%, ${secondary} 70%, #090D18 100%)`,
    };
  })
);

// 120+ Visual Effects Catalog
const EFFECT_GROUPS: Array<{
  category: VisualEffectPreset['category'];
  items: Array<{
    name: string;
    color: string;
    blur: number;
    x: number;
    y: number;
    backdropBlur?: number;
    glass?: boolean;
    neu?: boolean;
    borderW?: number;
    borderC?: string;
    outlineC?: string;
    outlineI?: number;
    bgGlowC?: string;
    bgGlowI?: number;
    blend?: ElementStyle['blendMode'];
  }>;
}> = [
  {
    category: 'Soft Shadow',
    items: Array.from({ length: 14 }, (_, i) => ({
      name: `Soft Lift ${i + 1}`,
      color: i % 2 === 0 ? 'rgba(0,0,0,0.45)' : 'rgba(15,23,42,0.55)',
      blur: 8 + i * 3,
      x: 0,
      y: 2 + Math.round(i * 1.4),
    })),
  },
  {
    category: 'Deep Elevation',
    items: Array.from({ length: 14 }, (_, i) => ({
      name: `Elevation ${i + 1}D`,
      color: i % 3 === 0 ? 'rgba(2,6,23,0.82)' : 'rgba(0,0,0,0.72)',
      blur: 18 + i * 4,
      x: i % 2 === 0 ? 0 : Math.round(i * 0.8),
      y: 8 + i * 2,
    })),
  },
  {
    category: 'Colored Shadow',
    items: [
      ['Violet Drop', '#6D4AFF'],
      ['Cyan Drop', '#06B6D4'],
      ['Rose Drop', '#F43F5E'],
      ['Emerald Drop', '#10B981'],
      ['Amber Drop', '#F59E0B'],
      ['Pink Drop', '#EC4899'],
      ['Blue Drop', '#3B82F6'],
      ['Lime Drop', '#84CC16'],
      ['Orange Drop', '#F97316'],
      ['Indigo Drop', '#6366F1'],
      ['Teal Drop', '#14B8A6'],
      ['Red Drop', '#EF4444'],
      ['Gold Drop', '#EAB308'],
      ['Fuchsia Drop', '#D946EF'],
    ].map(([name, color], i) => ({
      name,
      color,
      blur: 20 + (i % 4) * 8,
      x: i % 2 === 0 ? 0 : 6,
      y: 8 + (i % 3) * 4,
    })),
  },
  {
    category: 'Glass & Frost',
    items: Array.from({ length: 14 }, (_, i) => ({
      name: `Frost Glass ${i + 1}`,
      color: 'rgba(15,23,42,0.55)',
      blur: 16 + i * 2,
      x: 0,
      y: 8,
      backdropBlur: 6 + i * 2,
      glass: true,
      borderW: 1,
      borderC: i % 2 === 0 ? 'rgba(255,255,255,0.28)' : 'rgba(56,189,248,0.35)',
    })),
  },
  {
    category: 'Neon Outline',
    items: [
      '#22D3EE', '#8B5CF6', '#EC4899', '#10B981', '#F59E0B', '#F43F5E', '#38BDF8',
      '#A855F7', '#4ADE80', '#FACC15', '#FB923C', '#60A5FA', '#E879F9', '#2DD4BF',
    ].map((c, i) => ({
      name: `Neon Edge ${i + 1}`,
      color: c,
      blur: 16,
      x: 0,
      y: 0,
      borderW: 2,
      borderC: c,
      outlineC: c,
      outlineI: 14 + (i % 3) * 6,
    })),
  },
  {
    category: 'Bevel & 3D',
    items: Array.from({ length: 14 }, (_, i) => ({
      name: `3D Sculpt ${i + 1}`,
      color: 'rgba(0,0,0,0.68)',
      blur: 14 + i * 2,
      x: (i % 3) * 3 - 3,
      y: 6 + i,
      neu: i % 2 === 0,
      borderW: i % 2 === 0 ? 1 : 2,
      borderC: 'rgba(255,255,255,0.18)',
    })),
  },
  {
    category: 'Ambient Aura',
    items: [
      '#6D4AFF', '#22D3EE', '#EC4899', '#10B981', '#F97316', '#3B82F6', '#FACC15',
      '#F43F5E', '#14B8A6', '#A855F7', '#84CC16', '#E11D48', '#0EA5E9', '#D946EF',
    ].map((c, i) => ({
      name: `Ambient Aura ${i + 1}`,
      color: c,
      blur: 28 + (i % 3) * 10,
      x: 0,
      y: 0,
      bgGlowC: c,
      bgGlowI: 22 + (i % 3) * 8,
    })),
  },
  {
    category: 'Retro & Glitch',
    items: [
      ['Offset Cyan', '#00F0FF', -6, 6],
      ['Offset Pink', '#FF007F', 6, -6],
      ['Arcade Hard', '#FACC15', 6, 6],
      ['Comic Ink', '#000000', 8, 8],
      ['Vapor Red', '#EF4444', -8, 4],
      ['Synth Teal', '#2DD4BF', 8, 4],
      ['VHS Violet', '#8B5CF6', -5, -5],
      ['Brutal Lime', '#A3E635', 7, 7],
      ['Pop Magenta', '#EC4899', 5, 8],
      ['Matrix Hard', '#22C55E', 6, 6],
      ['Pixel Gold', '#F59E0B', -6, 6],
      ['Cobalt Slab', '#2563EB', 8, 8],
      ['Crimson Cut', '#DC2626', -7, 7],
      ['Mono Brutal', '#FFFFFF', 6, 6],
    ].map(([name, color, x, y]) => ({
      name: String(name),
      color: String(color),
      blur: 0,
      x: Number(x),
      y: Number(y),
      borderW: 2,
      borderC: String(color),
    })),
  },
  {
    category: 'Editorial',
    items: [
      ['Screen Soft', 'rgba(255,255,255,0.2)', 'screen'],
      ['Overlay Luxe', 'rgba(139,92,246,0.35)', 'overlay'],
      ['Multiply Ink', 'rgba(0,0,0,0.6)', 'multiply'],
      ['Subtle Card', 'rgba(15,23,42,0.32)', 'normal'],
      ['Gallery Float', 'rgba(0,0,0,0.42)', 'normal'],
      ['Paper Lift', 'rgba(30,41,59,0.28)', 'normal'],
      ['Studio Halo', 'rgba(148,163,184,0.38)', 'normal'],
      ['Warm Glow', 'rgba(251,146,60,0.35)', 'normal'],
      ['Cool Tint', 'rgba(56,189,248,0.35)', 'normal'],
      ['Velvet Haze', 'rgba(168,85,247,0.35)', 'normal'],
    ].map(([name, color, blend], i) => ({
      name: String(name),
      color: String(color),
      blur: 14 + i * 3,
      x: 0,
      y: 4 + i,
      blend: blend as ElementStyle['blendMode'],
    })),
  },
];

export const VISUAL_EFFECTS_CATALOG: VisualEffectPreset[] = EFFECT_GROUPS.flatMap((group, gIdx) =>
  group.items.map((item, idx) => ({
    id: `fx_${gIdx}_${idx}`,
    name: item.name,
    category: group.category,
    shadowColor: item.color,
    shadowBlur: item.blur,
    shadowX: item.x,
    shadowY: item.y,
    backdropBlur: item.backdropBlur,
    glassmorphism: item.glass,
    neumorphism: item.neu,
    borderWidth: item.borderW,
    borderColor: item.borderC,
    outlineGlowColor: item.outlineC,
    outlineGlowIntensity: item.outlineI,
    bgGlowColor: item.bgGlowC,
    bgGlowIntensity: item.bgGlowI,
    blendMode: item.blend,
    previewCss: `${item.x}px ${item.y}px ${item.blur}px ${item.color}`,
  }))
);

export function applyLiveGlowToStyle(
  style: ElementStyle,
  preset: LiveGlowEffectPreset
): Partial<ElementStyle> {
  return {
    glowColor: preset.color,
    glowIntensity: preset.glowIntensity,
    outlineGlowColor: preset.secondary,
    outlineGlowIntensity: preset.outlineGlowIntensity,
    bgGlowColor: preset.color,
    bgGlowIntensity: preset.bgGlowIntensity,
    liveRgbGlow: Boolean(preset.liveRgb),
    liveRgbSpeed: preset.rgbSpeed || 3.2,
    liveEffectId: preset.id,
  };
}

export function applyVisualEffectToStyle(
  style: ElementStyle,
  preset: VisualEffectPreset
): Partial<ElementStyle> {
  const patch: Partial<ElementStyle> = {
    shadowColor: preset.shadowColor,
    shadowBlur: preset.shadowBlur,
    shadowX: preset.shadowX,
    shadowY: preset.shadowY,
    shadow: `${preset.shadowX}px ${preset.shadowY}px ${preset.shadowBlur}px ${preset.shadowColor}`,
    liveEffectId: preset.id,
  };
  if (preset.backdropBlur !== undefined) patch.backdropBlur = preset.backdropBlur;
  if (preset.glassmorphism !== undefined) patch.glassmorphism = preset.glassmorphism;
  if (preset.neumorphism !== undefined) patch.neumorphism = preset.neumorphism;
  if (preset.borderWidth !== undefined) patch.borderWidth = preset.borderWidth;
  if (preset.borderColor !== undefined) patch.borderColor = preset.borderColor;
  if (preset.outlineGlowColor !== undefined) patch.outlineGlowColor = preset.outlineGlowColor;
  if (preset.outlineGlowIntensity !== undefined) patch.outlineGlowIntensity = preset.outlineGlowIntensity;
  if (preset.bgGlowColor !== undefined) patch.bgGlowColor = preset.bgGlowColor;
  if (preset.bgGlowIntensity !== undefined) patch.bgGlowIntensity = preset.bgGlowIntensity;
  if (preset.blendMode !== undefined) patch.blendMode = preset.blendMode;
  return patch;
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  const hex = (n: number) => clamp(n).toString(16).padStart(2, '0').toUpperCase();
  return `#${hex(r)}${hex(g)}${hex(b)}`;
}

export function hexToRgb(hex: string | undefined): { r: number; g: number; b: number } {
  const clean = (hex || '#6D4AFF').trim().replace(/^#/, '');
  if (clean.length === 3) {
    return {
      r: parseInt(clean[0] + clean[0], 16) || 0,
      g: parseInt(clean[1] + clean[1], 16) || 0,
      b: parseInt(clean[2] + clean[2], 16) || 0,
    };
  }
  if (clean.length >= 6) {
    return {
      r: parseInt(clean.slice(0, 2), 16) || 0,
      g: parseInt(clean.slice(2, 4), 16) || 0,
      b: parseInt(clean.slice(4, 6), 16) || 0,
    };
  }
  return { r: 109, g: 74, b: 255 };
}
