import { createDefaultStyle } from './presets';
import { DesignElement, ElementCategory, ElementType } from '../types/design';

export interface ExtendedShapeItem {
  id: string;
  label: string;
  family: 'Shapes' | 'Arrows & Counts' | 'Creativity & UI';
  subGroup: string;
  type: ElementType;
  path: string;
  strokeOnly?: boolean;
  defaultColor: string;
  width?: number;
  height?: number;
  badgeCount?: string;
  kit?: 'canva' | 'figma' | 'openbb' | 'all';
}

export interface ExpandedKitItem {
  id: string;
  label: string;
  category: ElementCategory | 'shapes';
  uiKit: 'canva' | 'figma' | 'openbb';
  type: ElementType;
  previewPath?: string;
  strokeOnly?: boolean;
  accentColor: string;
  overrides: Partial<DesignElement>;
}

// Helper to create regular polygon path inside 0..24 viewBox
function polyPath(sides: number, r = 10, rotDeg = -90, cx = 12, cy = 12): string {
  const pts: string[] = [];
  for (let i = 0; i < sides; i++) {
    const a = ((rotDeg + (i * 360) / sides) * Math.PI) / 180;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
  }
  return `M${pts.join('L')}Z`;
}

// Helper to create star path inside 0..24 viewBox
function starPath(points: number, rOuter = 10.5, rInner = 4.8, cx = 12, cy = 12): string {
  const pts: string[] = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? rOuter : rInner;
    const a = ((-90 + (i * 180) / points) * Math.PI) / 180;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
  }
  return `M${pts.join('L')}Z`;
}

// Helper for scalloped badge / seal
function sealPath(lobes: number, rOuter = 10.5, rInner = 8.4): string {
  const pts: string[] = [];
  const total = lobes * 2;
  for (let i = 0; i < total; i++) {
    const r = i % 2 === 0 ? rOuter : rInner;
    const a = ((-90 + (i * 360) / total) * Math.PI) / 180;
    pts.push(`${(12 + r * Math.cos(a)).toFixed(1)},${(12 + r * Math.sin(a)).toFixed(1)}`);
  }
  return `M${pts.join('L')}Z`;
}

// 120+ Unique Real Vector SVG Shapes
export const EXTENDED_SHAPES_CATALOG: ExtendedShapeItem[] = [
  // Basic Geometry (29)
  { id: 'shp_sq', label: 'Square', family: 'Shapes', subGroup: 'Geometry', type: 'rectangle', path: 'M3 3h18v18H3z', defaultColor: '#6D4AFF' },
  { id: 'shp_sq_outline', label: 'Square Line', family: 'Shapes', subGroup: 'Geometry', type: 'rectangle', path: 'M3 3h18v18H3z', strokeOnly: true, defaultColor: '#22D3EE', width: 160, height: 120 },
  { id: 'shp_rsq', label: 'Rounded Sq', family: 'Shapes', subGroup: 'Geometry', type: 'rounded-rect', path: 'M4 3h16a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z', defaultColor: '#7C3AED' },
  { id: 'shp_rsq_outline', label: 'Round Line', family: 'Shapes', subGroup: 'Geometry', type: 'rounded-rect', path: 'M4 3h16a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z', strokeOnly: true, defaultColor: '#A855F7', width: 160, height: 120 },
  { id: 'shp_sq_dashed', label: 'Dash Frame', family: 'Shapes', subGroup: 'Geometry', type: 'rectangle', path: 'M3 3h18v18H3z', strokeOnly: true, defaultColor: '#10B981', width: 160, height: 120 },
  { id: 'shp_pill', label: 'Capsule Pill', family: 'Shapes', subGroup: 'Geometry', type: 'pill', path: 'M7 6h10a6 6 0 0 1 0 12H7a6 6 0 0 1 0-12z', defaultColor: '#06B6D4' },
  { id: 'shp_pill_outline', label: 'Pill Line', family: 'Shapes', subGroup: 'Geometry', type: 'pill', path: 'M7 6h10a6 6 0 0 1 0 12H7a6 6 0 0 1 0-12z', strokeOnly: true, defaultColor: '#38BDF8', width: 160, height: 60 },
  { id: 'shp_circ', label: 'Circle', family: 'Shapes', subGroup: 'Geometry', type: 'circle', path: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z', defaultColor: '#22D3EE' },
  { id: 'shp_circ_outline', label: 'Circle Line', family: 'Shapes', subGroup: 'Geometry', type: 'circle', path: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z', strokeOnly: true, defaultColor: '#EC4899', width: 120, height: 120 },
  { id: 'shp_oval', label: 'Oval', family: 'Shapes', subGroup: 'Geometry', type: 'oval', path: 'M12 4C6 4 2 7.5 2 12s4 8 10 8 10-3.5 10-8-4-8-10-8z', defaultColor: '#3B82F6' },
  { id: 'shp_tri', label: 'Triangle', family: 'Shapes', subGroup: 'Geometry', type: 'triangle', path: 'M12 3L22 20H2Z', defaultColor: '#EC4899' },
  { id: 'shp_tri_r', label: 'Right Tri', family: 'Shapes', subGroup: 'Geometry', type: 'polygon', path: 'M4 3L21 20H4Z', defaultColor: '#F43F5E' },
  { id: 'shp_tri_d', label: 'Down Tri', family: 'Shapes', subGroup: 'Geometry', type: 'polygon', path: 'M2 4h20L12 21Z', defaultColor: '#FB7185' },
  { id: 'shp_dia', label: 'Diamond', family: 'Shapes', subGroup: 'Geometry', type: 'diamond', path: 'M12 2L22 12L12 22L2 12Z', defaultColor: '#A855F7' },
  { id: 'shp_kite', label: 'Kite', family: 'Shapes', subGroup: 'Geometry', type: 'polygon', path: 'M12 2L20 9L12 22L4 9Z', defaultColor: '#8B5CF6' },
  { id: 'shp_trap', label: 'Trapezoid', family: 'Shapes', subGroup: 'Geometry', type: 'polygon', path: 'M6 5h12l4 14H2z', defaultColor: '#14B8A6' },
  { id: 'shp_para', label: 'Parallelogram', family: 'Shapes', subGroup: 'Geometry', type: 'polygon', path: 'M6 5h16l-4 14H2z', defaultColor: '#0EA5E9' },
  { id: 'shp_rhom', label: 'Slant Block', family: 'Shapes', subGroup: 'Geometry', type: 'polygon', path: 'M2 5h16l4 14H6z', defaultColor: '#6366F1' },
  { id: 'shp_half_u', label: 'Half Circle', family: 'Shapes', subGroup: 'Geometry', type: 'half-circle', path: 'M2 17a10 10 0 0 1 20 0z', defaultColor: '#F59E0B' },
  { id: 'shp_half_d', label: 'Bowl Arc', family: 'Shapes', subGroup: 'Geometry', type: 'polygon', path: 'M2 7h20a10 10 0 0 1-20 0z', defaultColor: '#EAB308' },
  { id: 'shp_quarter', label: 'Quarter Pie', family: 'Shapes', subGroup: 'Geometry', type: 'polygon', path: 'M4 20V4a16 16 0 0 1 16 16z', defaultColor: '#10B981' },
  { id: 'shp_ring', label: 'Ring Donut', family: 'Shapes', subGroup: 'Geometry', type: 'circle', path: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', strokeOnly: true, defaultColor: '#38BDF8' },
  { id: 'shp_arc', label: 'Arch Door', family: 'Shapes', subGroup: 'Geometry', type: 'arch', path: 'M4 21V11a8 8 0 0 1 16 0v10z', defaultColor: '#818CF8' },
  { id: 'shp_lshape', label: 'L-Corner', family: 'Shapes', subGroup: 'Geometry', type: 'polygon', path: 'M4 3h6v12h10v6H4z', defaultColor: '#F97316' },
  { id: 'shp_tshape', label: 'T-Block', family: 'Shapes', subGroup: 'Geometry', type: 'polygon', path: 'M3 4h18v6h-6v11H9V10H3z', defaultColor: '#EF4444' },
  { id: 'shp_ushape', label: 'U-Frame', family: 'Shapes', subGroup: 'Geometry', type: 'polygon', path: 'M4 3h5v11a3 3 0 0 0 6 0V3h5v11a8 8 0 0 1-16 0z', defaultColor: '#22C55E' },
  { id: 'shp_cross', label: 'Plus Cross', family: 'Shapes', subGroup: 'Geometry', type: 'cross', path: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z', defaultColor: '#EC4899' },
  { id: 'shp_x', label: 'X-Mark', family: 'Shapes', subGroup: 'Geometry', type: 'polygon', path: 'M5 3l7 7 7-7 2 2-7 7 7 7-2 2-7-7-7 7-2-2 7-7-7-7z', defaultColor: '#F43F5E' },
  { id: 'shp_cut_sq', label: 'Bevel Box', family: 'Shapes', subGroup: 'Geometry', type: 'polygon', path: 'M6 3h12l3 3v12l-3 3H6l-3-3V6z', defaultColor: '#06B6D4' },

  // Polygons (12)
  ...([3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 20] as const).map((sides, idx) => ({
    id: `shp_poly_${sides}`,
    label: `${sides}-Gon`,
    family: 'Shapes' as const,
    subGroup: 'Polygons',
    type: 'polygon' as ElementType,
    path: polyPath(sides, 10.5, sides % 2 === 0 ? 0 : -90),
    defaultColor: ['#6D4AFF', '#22D3EE', '#EC4899', '#10B981', '#F59E0B', '#3B82F6'][idx % 6],
  })),

  // Stars & Bursts (18)
  ...([4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18, 24] as const).map((pts, idx) => ({
    id: `shp_star_${pts}`,
    label: `${pts}-Pt Star`,
    family: 'Shapes' as const,
    subGroup: 'Stars & Bursts',
    type: (idx % 2 === 0 ? 'star' : 'starburst') as ElementType,
    path: starPath(pts, 10.8, idx % 3 === 0 ? 4.2 : 5.8),
    defaultColor: ['#FACC15', '#F59E0B', '#EC4899', '#22D3EE', '#A855F7', '#F97316'][idx % 6],
  })),
  ...([8, 10, 12, 16, 20, 24] as const).map((lobes, idx) => ({
    id: `shp_seal_${lobes}`,
    label: `Seal ${lobes}`,
    family: 'Shapes' as const,
    subGroup: 'Stars & Bursts',
    type: 'starburst' as ElementType,
    path: sealPath(lobes, 10.6, 8.6),
    defaultColor: ['#8B5CF6', '#10B981', '#F43F5E', '#0EA5E9', '#EAB308', '#D946EF'][idx % 6],
  })),

  // Hearts, Shields, Organic & Nature (24)
  { id: 'shp_heart', label: 'Heart', family: 'Shapes', subGroup: 'Symbols', type: 'heart', path: 'M12 21s-7-4.5-9.5-8.5C.5 9 2.5 5 6.5 5c2.2 0 4 1.3 5.5 3 1.5-1.7 3.3-3 5.5-3 4 0 6 4 4 7.5C19 16.5 12 21 12 21z', defaultColor: '#F43F5E' },
  { id: 'shp_heart_o', label: 'Heart Line', family: 'Shapes', subGroup: 'Symbols', type: 'heart', path: 'M12 21s-7-4.5-9.5-8.5C.5 9 2.5 5 6.5 5c2.2 0 4 1.3 5.5 3 1.5-1.7 3.3-3 5.5-3 4 0 6 4 4 7.5C19 16.5 12 21 12 21z', strokeOnly: true, defaultColor: '#FB7185' },
  { id: 'shp_shield', label: 'Shield', family: 'Shapes', subGroup: 'Symbols', type: 'shield', path: 'M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z', defaultColor: '#10B981' },
  { id: 'shp_shield_r', label: 'Crest', family: 'Shapes', subGroup: 'Symbols', type: 'shield', path: 'M4 3h16v8c0 5.5-3.5 8.5-8 11-4.5-2.5-8-5.5-8-11z', defaultColor: '#059669' },
  { id: 'shp_bolt', label: 'Lightning', family: 'Shapes', subGroup: 'Symbols', type: 'lightning', path: 'M13 2L4 14h6l-1 8 11-13h-6z', defaultColor: '#FACC15' },
  { id: 'shp_cloud', label: 'Cloud', family: 'Shapes', subGroup: 'Symbols', type: 'blob', path: 'M6 19h11a4 4 0 0 0 0-8 5 5 0 0 0-9.6-1.5A4.5 4.5 0 0 0 6 19z', defaultColor: '#38BDF8' },
  { id: 'shp_moon', label: 'Crescent', family: 'Shapes', subGroup: 'Symbols', type: 'polygon', path: 'M15 3a9 9 0 1 0 6 14 7 7 0 0 1-6-14z', defaultColor: '#FDE047' },
  { id: 'shp_drop', label: 'Water Drop', family: 'Shapes', subGroup: 'Symbols', type: 'blob', path: 'M12 2C12 2 5 10 5 15a7 7 0 0 0 14 0C19 10 12 2 12 2z', defaultColor: '#06B6D4' },
  { id: 'shp_flame', label: 'Flame', family: 'Shapes', subGroup: 'Symbols', type: 'blob', path: 'M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6-.5 2 1 3 2 2 0-3 1-5 1-8z', defaultColor: '#F97316' },
  { id: 'shp_leaf', label: 'Leaf', family: 'Shapes', subGroup: 'Symbols', type: 'blob', path: 'M20 4C11 4 4 10 4 20c10 0 16-7 16-16z', defaultColor: '#22C55E' },
  { id: 'shp_petal', label: 'Petal', family: 'Shapes', subGroup: 'Symbols', type: 'blob', path: 'M12 2c5 4 7 9 0 20C5 11 7 6 12 2z', defaultColor: '#EC4899' },
  { id: 'shp_crown', label: 'Crown', family: 'Shapes', subGroup: 'Symbols', type: 'polygon', path: 'M3 18L2 6l6 5 4-7 4 7 6-5-1 12z', defaultColor: '#EAB308' },
  { id: 'shp_gem', label: 'Gemstone', family: 'Shapes', subGroup: 'Symbols', type: 'polygon', path: 'M6 4h12l4 5-10 12L2 9z', defaultColor: '#22D3EE' },
  { id: 'shp_pin', label: 'Map Pin', family: 'Shapes', subGroup: 'Symbols', type: 'blob', path: 'M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7z', defaultColor: '#EF4444' },
  { id: 'shp_tag', label: 'Price Tag', family: 'Shapes', subGroup: 'Symbols', type: 'polygon', path: 'M3 12V4h8l10 10-8 8z', defaultColor: '#8B5CF6' },
  { id: 'shp_flag', label: 'Pennant', family: 'Shapes', subGroup: 'Symbols', type: 'polygon', path: 'M4 3h16l-4 6 4 6H4z', defaultColor: '#F43F5E' },
  { id: 'shp_banner', label: 'Notch Banner', family: 'Shapes', subGroup: 'Symbols', type: 'ribbon', path: 'M2 5h20l-3 7 3 7H2l3-7z', defaultColor: '#6366F1' },
  { id: 'shp_ticket', label: 'Ticket', family: 'Shapes', subGroup: 'Symbols', type: 'polygon', path: 'M3 6h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4z', defaultColor: '#F59E0B' },
  { id: 'shp_blob1', label: 'Blob Soft', family: 'Shapes', subGroup: 'Organic', type: 'blob', path: 'M15 3c4 1 7 5 6 9s-4 9-9 9-9-3-9-8 2-7 6-9 4-1 6-1z', defaultColor: '#8B5CF6' },
  { id: 'shp_blob2', label: 'Blob Liquid', family: 'Shapes', subGroup: 'Organic', type: 'blob', path: 'M12 2c6 0 10 4 9 10s-5 10-10 9S2 16 3 10 6 2 12 2z', defaultColor: '#EC4899' },
  { id: 'shp_blob3', label: 'Blob Pebble', family: 'Shapes', subGroup: 'Organic', type: 'blob', path: 'M5 6c3-3 10-4 14 0s4 10 0 14-11 2-14-2-3-9 0-12z', defaultColor: '#14B8A6' },
  { id: 'shp_blob4', label: 'Blob Wave', family: 'Shapes', subGroup: 'Organic', type: 'blob', path: 'M3 12c1-6 6-9 11-8s9 5 7 10-6 8-11 7S2 18 3 12z', defaultColor: '#3B82F6' },
  { id: 'shp_egg', label: 'Egg Shape', family: 'Shapes', subGroup: 'Organic', type: 'blob', path: 'M12 2C7 2 4 9 4 14a8 8 0 0 0 16 0c0-5-3-12-8-12z', defaultColor: '#FACC15' },
  { id: 'shp_quat', label: 'Clover', family: 'Shapes', subGroup: 'Organic', type: 'blob', path: 'M12 3a4.5 4.5 0 0 1 4.5 4.5A4.5 4.5 0 0 1 21 12a4.5 4.5 0 0 1-4.5 4.5A4.5 4.5 0 0 1 12 21a4.5 4.5 0 0 1-4.5-4.5A4.5 4.5 0 0 1 3 12a4.5 4.5 0 0 1 4.5-4.5A4.5 4.5 0 0 1 12 3z', defaultColor: '#10B981' },

  // Frames, Chamfers & UI Masks (42 more => total 120 shapes!)
  ...Array.from({ length: 42 }, (_, i) => {
    const mode = i % 7;
    const names = ['Chamfer', 'Tab Frame', 'Hex Card', 'Angle Cut', 'Wave Box', 'Corner Cut', 'Notch Card'];
    const colors = ['#6D4AFF', '#06B6D4', '#EC4899', '#10B981', '#F59E0B', '#3B82F6', '#F43F5E'];
    const c = i + 2;
    const paths = [
      `M${2 + (i % 4)} 3h${20 - (i % 4) * 2}l${i % 4} ${i % 4}v${18 - (i % 4) * 2}l-${i % 4} ${i % 4}H${2 + (i % 4)}l-${i % 4}-${i % 4}V${3 + (i % 4)}z`,
      `M2 7h7l2-3h11v17H2z`,
      polyPath(6 + (i % 5), 10, (i * 15) % 90),
      `M2 4h20v12l-6 5H2z`,
      `M2 5c5-2 10 2 20 0v14c-10 2-15-2-20 0z`,
      `M2 2h15l5 5v15H7l-5-5z`,
      `M2 4h7a3 3 0 0 0 6 0h7v16H15a3 3 0 0 0-6 0H2z`,
    ];
    return {
      id: `shp_frame_${c}`,
      label: `${names[mode]} ${Math.floor(i / 7) + 1}`,
      family: 'Shapes' as const,
      subGroup: 'Frames & Masks',
      type: 'polygon' as ElementType,
      path: paths[mode],
      strokeOnly: i % 3 === 1,
      defaultColor: colors[mode],
    };
  }),
];

// 110+ Arrows, Connectors & Counts
export const EXTENDED_ARROWS_COUNTS_CATALOG: ExtendedShapeItem[] = [
  // Directional & Block Arrows (36)
  { id: 'arr_r', label: 'Arrow Right', family: 'Arrows & Counts', subGroup: 'Arrows', type: 'arrow', path: 'M3 12h16M13 6l6 6-6 6', strokeOnly: true, defaultColor: '#22D3EE' },
  { id: 'arr_l', label: 'Arrow Left', family: 'Arrows & Counts', subGroup: 'Arrows', type: 'arrow-left', path: 'M21 12H5M11 6l-6 6 6 6', strokeOnly: true, defaultColor: '#22D3EE' },
  { id: 'arr_u', label: 'Arrow Up', family: 'Arrows & Counts', subGroup: 'Arrows', type: 'arrow', path: 'M12 21V5M6 11l6-6 6 6', strokeOnly: true, defaultColor: '#38BDF8' },
  { id: 'arr_d', label: 'Arrow Down', family: 'Arrows & Counts', subGroup: 'Arrows', type: 'arrow', path: 'M12 3v16M6 13l6 6 6-6', strokeOnly: true, defaultColor: '#38BDF8' },
  { id: 'arr_lr', label: 'Double H', family: 'Arrows & Counts', subGroup: 'Arrows', type: 'arrow-double', path: 'M4 12h16M8 8l-4 4 4 4M16 8l4 4-4 4', strokeOnly: true, defaultColor: '#8B5CF6' },
  { id: 'arr_ud', label: 'Double V', family: 'Arrows & Counts', subGroup: 'Arrows', type: 'arrow-double', path: 'M12 4v16M8 8l4-4 4 4M8 16l4 4 4-4', strokeOnly: true, defaultColor: '#8B5CF6' },
  { id: 'arr_ne', label: 'Trend Up NE', family: 'Arrows & Counts', subGroup: 'Arrows', type: 'arrow', path: 'M5 19L19 5M11 5h8v8', strokeOnly: true, defaultColor: '#10B981' },
  { id: 'arr_se', label: 'Trend Down SE', family: 'Arrows & Counts', subGroup: 'Arrows', type: 'arrow', path: 'M5 5l14 14M19 11v8h-8', strokeOnly: true, defaultColor: '#F43F5E' },
  { id: 'arr_blk_r', label: 'Block Right', family: 'Arrows & Counts', subGroup: 'Arrows', type: 'polygon', path: 'M3 8h10V4l8 8-8 8v-4H3z', defaultColor: '#6D4AFF' },
  { id: 'arr_blk_l', label: 'Block Left', family: 'Arrows & Counts', subGroup: 'Arrows', type: 'polygon', path: 'M21 8H11V4l-8 8 8 8v-4h10z', defaultColor: '#6D4AFF' },
  { id: 'arr_blk_u', label: 'Block Up', family: 'Arrows & Counts', subGroup: 'Arrows', type: 'polygon', path: 'M8 21V11H4l8-8 8 8h-4v10z', defaultColor: '#06B6D4' },
  { id: 'arr_blk_d', label: 'Block Down', family: 'Arrows & Counts', subGroup: 'Arrows', type: 'polygon', path: 'M8 3v10H4l8 8 8-8h-4V3z', defaultColor: '#06B6D4' },
  ...Array.from({ length: 24 }, (_, i) => {
    const kind = i % 6;
    const labels = ['Chevron', 'Elbow Pipe', 'Curved Arc', 'Step Flow', 'Pointer', 'Zig Flow'];
    const colors = ['#22D3EE', '#A855F7', '#10B981', '#F59E0B', '#EC4899', '#38BDF8'];
    const paths = [
      'M6 5l8 7-8 7M12 5l8 7-8 7',
      'M4 5v12h15M15 13l4 4-4 4',
      'M4 18C4 9 10 6 19 6M15 3l4 3-4 3',
      'M3 18h6v-6h6V6h6',
      'M3 6h13l5 6-5 6H3l4-6z',
      'M3 17l5-6 4 4 8-9M15 6h5v5',
    ];
    return {
      id: `arr_flow_${i}`,
      label: `${labels[kind]} ${Math.floor(i / 6) + 1}`,
      family: 'Arrows & Counts' as const,
      subGroup: 'Flow & Pipes',
      type: 'arrow' as ElementType,
      path: paths[kind],
      strokeOnly: kind !== 4,
      defaultColor: colors[kind],
    };
  }),

  // Callouts & Speech Bubbles (20)
  ...Array.from({ length: 20 }, (_, i) => {
    const kind = i % 5;
    const labels = ['Speech', 'Thought', 'Tooltip', 'Banner', 'Shout'];
    const colors = ['#6D4AFF', '#0EA5E9', '#10B981', '#F59E0B', '#F43F5E'];
    const paths = [
      'M3 4h18v12H9l-5 4v-4H3z',
      'M6 15a4 4 0 0 1 0-8 5 5 0 0 1 9.5-1A4 4 0 0 1 18 15H6zm-1 4a1.5 1.5 0 1 0 0 .1z',
      'M4 5h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-6l-2 3-2-3H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z',
      'M2 6h20v9H12l-3 4-1-4H2z',
      starPath(8, 11, 7.2),
    ];
    return {
      id: `callout_${i}`,
      label: `${labels[kind]} ${Math.floor(i / 5) + 1}`,
      family: 'Arrows & Counts' as const,
      subGroup: 'Callouts',
      type: 'speech-bubble' as ElementType,
      path: paths[kind],
      strokeOnly: i % 4 === 2,
      defaultColor: colors[kind],
      width: 170,
      height: 82,
    };
  }),

  // Numbered Counters & Count Badges 1..30 (30)
  ...Array.from({ length: 30 }, (_, i) => ({
    id: `cnt_num_${i + 1}`,
    label: `Count ${i + 1}`,
    family: 'Arrows & Counts' as const,
    subGroup: 'Counts & Steps',
    type: 'pill' as ElementType,
    path: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
    defaultColor: ['#6D4AFF', '#22D3EE', '#10B981', '#F43F5E', '#F59E0B', '#EC4899'][i % 6],
    badgeCount: String(i + 1),
    width: 60,
    height: 60,
  })),

  // Status Count Chips & Metric Dots (24 => total 110!)
  ...[
    '01', '02', '03', '04', '05', '06', '99+', '1K', '10K', '100K', '1M', 'NEW',
    'HOT', 'TOP', 'PRO', 'VIP', '+5%', '+12%', '+24%', '-3%', '24/7', 'LIVE', 'BETA', 'OK',
  ].map((txt, i) => ({
    id: `cnt_chip_${i}`,
    label: `Badge ${txt}`,
    family: 'Arrows & Counts' as const,
    subGroup: 'Metric Chips',
    type: 'pill' as ElementType,
    path: 'M5 7h14a5 5 0 0 1 0 10H5a5 5 0 0 1 0-10z',
    defaultColor: ['#6D4AFF', '#EF4444', '#10B981', '#F59E0B', '#06B6D4', '#EC4899'][i % 6],
    badgeCount: txt,
    width: 96,
    height: 36,
  })),
];

// 110+ Creativity & UI Elements (Stickers, Dividers, Corner Brackets, HUD, Ribbons, Seals)
export const EXTENDED_CREATIVITY_UI_CATALOG: ExtendedShapeItem[] = [
  ...Array.from({ length: 110 }, (_, i) => {
    const groupIdx = i % 10;
    const groupMeta = [
      { sub: 'Stickers', name: 'Sticker Seal', color: '#EC4899', path: sealPath(10 + (i % 5), 10.6, 8.2), stroke: false },
      { sub: 'HUD & Tech', name: 'HUD Reticle', color: '#22D3EE', path: 'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6M12 8v8M8 12h8', stroke: true },
      { sub: 'Dividers', name: 'Wave Line', color: '#8B5CF6', path: 'M2 12c3-5 6 5 9 0s6-5 11 0', stroke: true },
      { sub: 'Ribbons', name: 'Ribbon', color: '#F59E0B', path: 'M2 7h20l-2.5 5L22 17H2l2.5-5z', stroke: false },
      { sub: 'Pipelines', name: 'Node Pipe', color: '#10B981', path: 'M4 12a2 2 0 1 0 0-.1M20 12a2 2 0 1 0 0-.1M6 12h12M12 12V6h6', stroke: true },
      { sub: 'Brackets', name: 'Corner Frame', color: '#38BDF8', path: 'M3 8V3h5M21 8V3h-5M3 16v5h5M21 16v5h-5', stroke: true },
      { sub: 'Sparkles', name: 'Sparkle FX', color: '#FACC15', path: starPath(4 + (i % 4), 10.5, 2.8), stroke: false },
      { sub: 'Progress', name: 'Meter Arc', color: '#06B6D4', path: 'M4 16a8 8 0 0 1 16 0', stroke: true },
      { sub: 'Stamps', name: 'Stamp Ring', color: '#F43F5E', path: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-5 10h10', stroke: true },
      { sub: 'UI Marks', name: 'Focus Tag', color: '#A855F7', path: 'M4 5h16v10H10l-4 4v-4H4z', stroke: false },
    ][groupIdx];

    return {
      id: `cr_ui_${i}`,
      label: `${groupMeta.name} ${Math.floor(i / 10) + 1}`,
      family: 'Creativity & UI' as const,
      subGroup: groupMeta.sub,
      type: (groupIdx === 3 ? 'ribbon' : groupIdx === 4 ? 'arrow' : 'polygon') as ElementType,
      path: groupMeta.path,
      strokeOnly: groupMeta.stroke,
      defaultColor: groupMeta.color,
      width: groupIdx === 2 || groupIdx === 3 ? 220 : 96,
      height: groupIdx === 2 ? 44 : groupIdx === 3 ? 52 : 96,
    };
  }),
];

const KIT_CACHE = new Map<'canva' | 'figma' | 'openbb', ExpandedKitItem[]>();

function makeStyledPreset(
  id: string,
  label: string,
  category: ElementCategory | 'shapes',
  uiKit: 'canva' | 'figma' | 'openbb',
  type: ElementType,
  accentColor: string,
  overrides: Partial<DesignElement> = {},
  previewPath?: string,
  strokeOnly?: boolean
): ExpandedKitItem {
  return {
    id,
    label,
    category,
    uiKit,
    type,
    accentColor,
    previewPath,
    strokeOnly,
    overrides: {
      name: label,
      ...overrides,
      props: {
        ...(overrides.props || {}),
        kitSource: uiKit,
      },
    },
  };
}

export function getExpandedKitCatalog(uiKit: 'canva' | 'figma' | 'openbb'): ExpandedKitItem[] {
  const cached = KIT_CACHE.get(uiKit);
  if (cached) return cached;

  const items: ExpandedKitItem[] = [];
  const palette =
    uiKit === 'canva'
      ? ['#EC4899', '#8B5CF6', '#22D3EE', '#F59E0B', '#10B981', '#F43F5E']
      : uiKit === 'figma'
        ? ['#6D4AFF', '#0EA5E9', '#10B981', '#A855F7', '#38BDF8', '#F97316']
        : ['#22D3EE', '#10B981', '#3B82F6', '#F59E0B', '#EF4444', '#818CF8'];

  // === BASICS: 52+ for Canva, Figma, AND OpenBB ===
  const basicLabels = [
    'Box', 'Line', 'Text', 'Heading', 'Subtitle', 'Caption', 'Badge', 'Pill', 'Tag', 'Button',
    'Outline Btn', 'Ghost Btn', 'Icon Btn', 'FAB', 'Sticker', 'Pipeline', 'Divider', 'Spacer', 'Frame', 'Section',
    'Avatar', 'Status Dot', 'Chip', 'KBD Key', 'Code Line', 'Quote', 'Alert', 'Tooltip', 'Callout', 'Ribbon',
    'Banner', 'Link', 'Breadcrumb', 'Step Dot', 'Counter', 'Timer', 'Clock', 'Calendar', 'Location', 'Rating',
    'Progress', 'Loader', 'Skeleton', 'Checkmark', 'Close X', 'Plus FAB', 'Minus', 'Info Box', 'Tip Card', 'Note',
    'Watermark', 'Label Row',
  ];
  basicLabels.forEach((lbl, i) => {
    const color = palette[i % palette.length];
    const isLine = /line|divider|spacer|rule/i.test(lbl);
    const isPipe = /pipeline/i.test(lbl);
    const isBtn = /btn|button|fab/i.test(lbl);
    const isText = /text|heading|subtitle|caption|quote|code|link/i.test(lbl);
    const isSticker = /sticker|badge|ribbon|chip|pill|tag|counter/i.test(lbl);
    const type: ElementType = isLine
      ? 'line'
      : isPipe
        ? 'arrow'
        : isBtn
          ? 'button'
          : isText
            ? 'text'
            : isSticker
              ? 'pill'
              : i % 3 === 0
                ? 'rounded-rect'
                : 'rectangle';

    items.push(
      makeStyledPreset(
        `${uiKit}_basic_${i}`,
        lbl,
        'basic',
        uiKit,
        type,
        color,
        {
          width: isLine ? 220 : isText ? 240 : isBtn ? 160 : isSticker ? 120 : 180,
          height: isLine ? 4 : isBtn ? 44 : isSticker ? 34 : isText ? 40 : 110,
          style: createDefaultStyle({
            fillType: isLine || isBtn || isSticker ? 'solid' : 'solid',
            backgroundColor: isText ? 'transparent' : /outline|ghost/i.test(lbl) ? 'transparent' : color,
            borderWidth: /outline/i.test(lbl) ? 2 : 0,
            borderColor: color,
            borderRadius: isSticker ? 999 : isBtn ? 10 : isLine ? 4 : 12,
            color: isText ? color : '#FFFFFF',
            fontSize: /heading/i.test(lbl) ? 28 : /subtitle/i.test(lbl) ? 18 : 14,
            fontWeight: /heading|btn|sticker|badge/i.test(lbl) ? 700 : 500,
            textAlign: isBtn || isSticker ? 'center' : 'left',
          }),
          props: {
            text: isLine ? undefined : lbl,
          },
        }
      )
    );
  });

  // === SHAPES: 108+ across Canva, Figma, AND OpenBB ===
  EXTENDED_SHAPES_CATALOG.slice(0, 108).forEach((s, i) => {
    const color = palette[i % palette.length];
    items.push(
      makeStyledPreset(
        `${uiKit}_shape_${s.id}`,
        s.label,
        'shapes',
        uiKit,
        s.type,
        color,
        {
          width: s.width || 110,
          height: s.height || 110,
          style: createDefaultStyle({
            fillType: 'none',
            backgroundColor: 'transparent',
            shapeFillType: s.strokeOnly ? 'none' : 'solid',
            shapeColor: color,
            shapeStrokeColor: color,
            shapeStrokeWidth: s.strokeOnly ? 3 : 0,
            shapeOpacity: 1,
            borderWidth: 0,
          }),
          props: {
            customShapePath: s.path,
            customShapeViewBox: '0 0 24 24',
            customShapeStrokeOnly: s.strokeOnly,
          },
        },
        s.path,
        s.strokeOnly
      )
    );
  });

  // === MEDIA: 52+ for Canva, 104+ for Figma ===
  const mediaCount = uiKit === 'figma' ? 104 : uiKit === 'canva' ? 54 : 0;
  for (let i = 0; i < mediaCount; i++) {
    const kind = i % 4;
    const names = ['Hero Banner', 'Video Frame', 'Audio Card', 'Gallery Tile'];
    const suffixes = ['Cinema', 'Square', 'Reel 9:16', 'Polaroid', 'Story', 'Cover', 'Thumb', 'Grid'];
    const color = palette[i % palette.length];
    const lbl = `${names[kind]} · ${suffixes[i % suffixes.length]} ${Math.floor(i / 8) + 1}`;
    const type: ElementType = kind === 1 ? 'video' : kind === 2 ? 'audio' : kind === 3 ? 'gallery' : 'image';
    items.push(
      makeStyledPreset(`${uiKit}_media_${i}`, lbl, 'media', uiKit, type, color, {
        width: kind === 2 ? 280 : 240,
        height: kind === 2 ? 76 : kind === 1 ? 160 : 150,
        style: createDefaultStyle({
          fillType: 'solid',
          backgroundColor: '#0F172A',
          borderWidth: 1,
          borderColor: `${color}55`,
          borderRadius: 14,
          color: '#F8FAFC',
        }),
        props: {
          text: lbl,
          subtitle: kind === 2 ? '03:12' : 'HD Media',
        },
      })
    );
  }

  // === CARDS: 52+ for Canva and OpenBB ===
  const cardCount = uiKit === 'canva' || uiKit === 'openbb' ? 52 : 24;
  for (let i = 0; i < cardCount; i++) {
    const cardTypes: ElementType[] = ['card', 'pricing-card', 'product-card', 'profile-card'];
    const obbLabels = [
      'Ticker Card', 'Portfolio KPI', 'Earnings Box', 'Risk Gauge', 'Macro Panel', 'Alpha Score',
      'Watchlist', 'News Brief', 'Dividend', 'Margin Card', 'Yield Card', 'Spread Box',
    ];
    const canvaLabels = [
      'Promo Hero', 'Story Card', 'Sale Tile', 'Review Box', 'Feature Card', 'Testimonial',
      'Event Poster', 'Course Card', 'Bio Card', 'Quote Tile', 'Offer Card', 'Newsletter',
    ];
    const list = uiKit === 'openbb' ? obbLabels : canvaLabels;
    const color = palette[i % palette.length];
    const lbl = `${list[i % list.length]} ${Math.floor(i / list.length) + 1}`;
    items.push(
      makeStyledPreset(`${uiKit}_card_${i}`, lbl, 'cards', uiKit, cardTypes[i % cardTypes.length], color, {
        width: 260,
        height: 150,
        style: createDefaultStyle({
          fillType: i % 3 === 0 ? 'linear-gradient' : 'solid',
          backgroundColor: uiKit === 'openbb' ? '#0A101D' : '#131A2E',
          gradient: `linear-gradient(135deg, ${color}33 0%, #0F172A 100%)`,
          borderWidth: 1,
          borderColor: `${color}66`,
          borderRadius: 16,
          color: '#F8FAFC',
        }),
        props: {
          text: lbl,
          subtitle: uiKit === 'openbb' ? 'Live telemetry metric' : 'Customizable design card',
          price: `$${19 + (i % 8) * 10}`,
          metricValue: `$${(120 + i * 3.4).toFixed(2)}`,
          metricDelta: `+${(1.2 + (i % 9) * 0.7).toFixed(1)}%`,
        },
      })
    );
  }

  // === FORMS: 52+ for Figma and OpenBB ===
  const formCount = uiKit === 'figma' || uiKit === 'openbb' ? 52 : 12;
  for (let i = 0; i < formCount; i++) {
    const fTypes: ElementType[] = ['input', 'password', 'searchbar', 'checkbox', 'radio', 'toggle', 'dropdown', 'slider', 'form'];
    const t = fTypes[i % fTypes.length];
    const color = palette[i % palette.length];
    const names: Record<string, string> = {
      input: 'Text Field',
      password: 'Password Box',
      searchbar: 'Search Bar',
      checkbox: 'Checkbox',
      radio: 'Radio Option',
      toggle: 'Toggle Switch',
      dropdown: 'Select Menu',
      slider: 'Range Slider',
      form: 'Form Block',
    };
    const lbl = `${names[t]} ${Math.floor(i / fTypes.length) + 1}`;
    items.push(
      makeStyledPreset(`${uiKit}_form_${i}`, lbl, 'form', uiKit, t, color, {
        width: t === 'form' ? 300 : t === 'checkbox' || t === 'radio' ? 180 : 240,
        height: t === 'form' ? 240 : t === 'checkbox' || t === 'radio' || t === 'toggle' ? 36 : 44,
        style: createDefaultStyle({
          fillType: t === 'checkbox' || t === 'radio' ? 'none' : 'solid',
          backgroundColor: '#0E1528',
          borderWidth: t === 'checkbox' || t === 'radio' ? 0 : 1,
          borderColor: `${color}66`,
          borderRadius: 10,
          color: '#F8FAFC',
        }),
        props: {
          text: lbl,
          placeholder: `Enter ${names[t].toLowerCase()}...`,
        },
      })
    );
  }

  // === NAVIGATION: 52+ for Figma and OpenBB ===
  const navCount = uiKit === 'figma' || uiKit === 'openbb' ? 52 : 12;
  for (let i = 0; i < navCount; i++) {
    const nTypes: ElementType[] = ['navbar', 'sidebar', 'tabs', 'header', 'footer'];
    const t = nTypes[i % nTypes.length];
    const color = palette[i % palette.length];
    const labels: Record<string, string> = {
      navbar: 'Top Navbar',
      sidebar: 'Side Rail',
      tabs: 'Tab Bar',
      header: 'Hero Header',
      footer: 'App Footer',
    };
    const lbl = `${labels[t]} ${Math.floor(i / nTypes.length) + 1}`;
    items.push(
      makeStyledPreset(`${uiKit}_nav_${i}`, lbl, 'navigation', uiKit, t, color, {
        width: t === 'sidebar' ? 220 : 380,
        height: t === 'sidebar' ? 280 : t === 'header' ? 130 : 58,
        style: createDefaultStyle({
          fillType: 'solid',
          backgroundColor: uiKit === 'openbb' ? '#090E1A' : '#111827',
          borderWidth: 1,
          borderColor: `${color}55`,
          borderRadius: 12,
          color: '#F8FAFC',
        }),
        props: {
          text: lbl,
          navLinks: uiKit === 'openbb' ? ['Markets', 'Screener', 'Macro', 'News'] : ['Home', 'Features', 'Pricing', 'About'],
        },
      })
    );
  }

  // === CHARTS: 52+ for Figma and OpenBB ===
  const chartCount = uiKit === 'figma' || uiKit === 'openbb' ? 52 : 8;
  for (let i = 0; i < chartCount; i++) {
    const cTypes: Array<'area' | 'bar' | 'donut' | 'line'> = ['area', 'bar', 'donut', 'line'];
    const cType = cTypes[i % 4];
    const color = palette[i % palette.length];
    const labels = ['Area Chart', 'Bar Graph', 'Donut Ring', 'Line Plot', 'Candle Feed', 'Order Book'];
    const lbl = `${labels[i % labels.length]} ${Math.floor(i / labels.length) + 1}`;
    const isTable = labels[i % labels.length] === 'Order Book';
    items.push(
      makeStyledPreset(`${uiKit}_chart_${i}`, lbl, 'charts', uiKit, isTable ? 'table' : 'chart', color, {
        width: 300,
        height: 190,
        style: createDefaultStyle({
          fillType: 'solid',
          backgroundColor: '#0A101D',
          borderWidth: 1,
          borderColor: `${color}55`,
          borderRadius: 14,
          color: '#F8FAFC',
        }),
        props: {
          text: lbl,
          chartType: cType,
          chartData: [24 + (i % 7) * 6, 42, 35, 62, 54, 78, 70, 92 - (i % 15)],
          chartLabels: ['M', 'T', 'W', 'T', 'F', 'S', 'S', 'N'],
          metricValue: `$${(42 + i * 2.1).toFixed(1)}K`,
          metricDelta: `+${(3.4 + (i % 12) * 0.9).toFixed(1)}%`,
        },
      })
    );
  }

  // === LAYOUTS: 52+ for Figma ===
  const layoutCount = uiKit === 'figma' ? 52 : 12;
  for (let i = 0; i < layoutCount; i++) {
    const lTypes: ElementType[] = ['container', 'modal', 'table', 'gallery'];
    const t = lTypes[i % lTypes.length];
    const color = palette[i % palette.length];
    const names = ['Bento Grid', 'Auto Flex', 'Split Panes', 'Modal Sheet', 'Data Grid', 'Masonry'];
    const lbl = `${names[i % names.length]} ${Math.floor(i / names.length) + 1}`;
    items.push(
      makeStyledPreset(`${uiKit}_layout_${i}`, lbl, 'layout', uiKit, t, color, {
        width: 320,
        height: 200,
        style: createDefaultStyle({
          fillType: 'solid',
          backgroundColor: 'rgba(15, 23, 42, 0.72)',
          borderWidth: 1,
          borderColor: `${color}55`,
          borderRadius: 14,
          color: '#F8FAFC',
        }),
        props: {
          text: lbl,
        },
      })
    );
  }

  KIT_CACHE.set(uiKit, items);
  return items;
}
