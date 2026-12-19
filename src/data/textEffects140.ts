import { ElementStyle } from '../types/design';

export type TextEffectCategory =
  | 'Basic'
  | 'Shadow'
  | 'Glow & Neon'
  | 'Gradient'
  | '3D'
  | 'Outline'
  | 'Creative'
  | 'Animation'
  | 'Typography'
  | 'Professional';

export interface TextEffectPreset {
  id: string;
  name: string;
  category: TextEffectCategory;
  stylePatch: Partial<ElementStyle>;
  effectClass?: string;
}

export interface CustomSavedTextEffect {
  id: string;
  name: string;
  stylePatch: Partial<ElementStyle>;
  createdAt: string;
}

const CUSTOM_FX_STORAGE_KEY = 'designx_custom_text_fx_v1';
const COPIED_TEXT_STYLE_KEY = 'designx_copied_text_style_v1';

export const TEXT_EFFECT_CATEGORIES: Array<'All' | TextEffectCategory> = [
  'All',
  'Basic',
  'Shadow',
  'Glow & Neon',
  'Gradient',
  '3D',
  'Outline',
  'Creative',
  'Animation',
  'Typography',
  'Professional',
];

export const TEXT_EFFECTS_140: TextEffectPreset[] = [
  // ================= 1. BASIC (1-10) =================
  { id: 'fx-001', name: 'Bold', category: 'Basic', stylePatch: { fontWeight: 800 } },
  { id: 'fx-002', name: 'Italic', category: 'Basic', stylePatch: { fontStyle: 'italic' } },
  { id: 'fx-003', name: 'Underline', category: 'Basic', stylePatch: { textDecorationLine: 'underline', textDecorationStyle: 'solid' } },
  { id: 'fx-004', name: 'Overline', category: 'Basic', stylePatch: { textDecorationLine: 'overline', textDecorationStyle: 'solid' } },
  { id: 'fx-005', name: 'Strikethrough', category: 'Basic', stylePatch: { textDecorationLine: 'line-through', textDecorationStyle: 'solid' } },
  { id: 'fx-006', name: 'Double Underline', category: 'Basic', stylePatch: { textDecorationLine: 'underline', textDecorationStyle: 'double' } },
  { id: 'fx-007', name: 'Small Caps', category: 'Basic', stylePatch: { fontVariant: 'small-caps', letterSpacing: 1 } },
  { id: 'fx-008', name: 'Uppercase', category: 'Basic', stylePatch: { textTransform: 'uppercase' } },
  { id: 'fx-009', name: 'Lowercase', category: 'Basic', stylePatch: { textTransform: 'lowercase' } },
  { id: 'fx-010', name: 'Capitalize', category: 'Basic', stylePatch: { textTransform: 'capitalize' } },

  // ================= 2. SHADOW (11-22) =================
  { id: 'fx-011', name: 'Soft Shadow', category: 'Shadow', stylePatch: { textShadow: '0 4px 14px rgba(0,0,0,0.55)' } },
  { id: 'fx-012', name: 'Hard Shadow', category: 'Shadow', stylePatch: { textShadow: '4px 4px 0px #020617' } },
  { id: 'fx-013', name: 'Long Shadow', category: 'Shadow', stylePatch: { textShadow: '1px 1px 0 #1e1b4b,2px 2px 0 #1e1b4b,3px 3px 0 #1e1b4b,4px 4px 0 #1e1b4b,5px 5px 0 #1e1b4b,6px 6px 0 #1e1b4b,7px 7px 0 #1e1b4b,8px 8px 0 #1e1b4b,9px 9px 0 #1e1b4b' } },
  { id: 'fx-014', name: 'Double Shadow', category: 'Shadow', stylePatch: { textShadow: '3px 3px 0 #7C3AED, 6px 6px 0 #06B6D4' } },
  { id: 'fx-015', name: 'Neon Shadow', category: 'Shadow', stylePatch: { textShadow: '0 0 8px #22D3EE, 0 0 22px #22D3EE, 0 8px 24px rgba(34,211,238,0.4)' } },
  { id: 'fx-016', name: 'Glow Shadow', category: 'Shadow', stylePatch: { textShadow: '0 0 18px rgba(168,85,247,0.85), 0 4px 14px rgba(0,0,0,0.5)' } },
  { id: 'fx-017', name: '3D Shadow', category: 'Shadow', stylePatch: { textShadow: '1px 1px 0 #475569,2px 2px 0 #334155,3px 3px 0 #1E293B,4px 4px 0 #0F172A,6px 8px 16px rgba(0,0,0,0.7)' } },
  { id: 'fx-018', name: 'Retro Shadow', category: 'Shadow', stylePatch: { textShadow: '3px 3px 0 #F97316, 6px 6px 0 #DB2777' } },
  { id: 'fx-019', name: 'Floating Shadow', category: 'Shadow', stylePatch: { textShadow: '0 18px 22px rgba(0,0,0,0.65), 0 4px 6px rgba(0,0,0,0.35)' } },
  { id: 'fx-020', name: 'Colored Shadow', category: 'Shadow', stylePatch: { textShadow: '4px 6px 14px rgba(236,72,153,0.75)' } },
  { id: 'fx-021', name: 'Inner Shadow', category: 'Shadow', stylePatch: { textShadow: '0 1px 1px rgba(255,255,255,0.22), 0 -1px 2px rgba(0,0,0,0.8)' } },
  { id: 'fx-022', name: 'Multi-Layer Shadow', category: 'Shadow', stylePatch: { textShadow: '2px 2px 0 #F43F5E, 4px 4px 0 #F59E0B, 6px 6px 0 #10B981, 8px 8px 0 #3B82F6' } },

  // ================= 3. GLOW & NEON (23-34) =================
  { id: 'fx-023', name: 'Neon Blue Glow', category: 'Glow & Neon', stylePatch: { color: '#ECFEFF', textGlowColor: '#38BDF8', textGlowIntensity: 22, textLiveGlow: false } },
  { id: 'fx-024', name: 'Neon Pink Glow', category: 'Glow & Neon', stylePatch: { color: '#FDF2F8', textGlowColor: '#EC4899', textGlowIntensity: 24, textLiveGlow: false } },
  { id: 'fx-025', name: 'Neon Green Glow', category: 'Glow & Neon', stylePatch: { color: '#ECFDF5', textGlowColor: '#10B981', textGlowIntensity: 22, textLiveGlow: false } },
  { id: 'fx-026', name: 'Neon Purple Glow', category: 'Glow & Neon', stylePatch: { color: '#F5F3FF', textGlowColor: '#A855F7', textGlowIntensity: 24, textLiveGlow: false } },
  { id: 'fx-027', name: 'Neon Red Glow', category: 'Glow & Neon', stylePatch: { color: '#FEF2F2', textGlowColor: '#EF4444', textGlowIntensity: 24, textLiveGlow: false } },
  { id: 'fx-028', name: 'Neon Rainbow Glow', category: 'Glow & Neon', stylePatch: { color: '#FFFFFF', textGlowColor: '#22D3EE', textGlowIntensity: 18 }, effectClass: 'dx-txt-rainbow-glow' },
  { id: 'fx-029', name: 'Cyber Glow', category: 'Glow & Neon', stylePatch: { color: '#CFFAFE', textGlowColor: '#06B6D4', textGlowIntensity: 26, textStrokeWidth: 0.5, textStrokeColor: '#0891B2' } },
  { id: 'fx-030', name: 'Outer Glow', category: 'Glow & Neon', stylePatch: { textGlowColor: '#818CF8', textGlowIntensity: 28 } },
  { id: 'fx-031', name: 'Soft Glow', category: 'Glow & Neon', stylePatch: { textGlowColor: '#FDE68A', textGlowIntensity: 12 } },
  { id: 'fx-032', name: 'Intense Glow', category: 'Glow & Neon', stylePatch: { color: '#FFFFFF', textGlowColor: '#22D3EE', textGlowIntensity: 36 } },
  { id: 'fx-033', name: 'Pulsating Glow', category: 'Glow & Neon', stylePatch: { color: '#ECFEFF', textGlowColor: '#22D3EE', textGlowIntensity: 22, textLiveGlow: true } },
  { id: 'fx-034', name: 'Electric Glow', category: 'Glow & Neon', stylePatch: { color: '#E0F2FE', textGlowColor: '#38BDF8', textGlowIntensity: 26 }, effectClass: 'dx-txt-electric' },

  // ================= 4. GRADIENT (35-46) =================
  { id: 'fx-035', name: 'Linear Gradient', category: 'Gradient', stylePatch: { textFillMode: 'gradient', textGradient: 'linear-gradient(90deg, #22D3EE 0%, #8B5CF6 100%)' } },
  { id: 'fx-036', name: 'Radial Gradient', category: 'Gradient', stylePatch: { textFillMode: 'gradient', textGradient: 'radial-gradient(circle, #FEF08A 0%, #F97316 55%, #DC2626 100%)' } },
  { id: 'fx-037', name: 'Conic Gradient', category: 'Gradient', stylePatch: { textFillMode: 'gradient', textGradient: 'conic-gradient(from 0deg, #22D3EE, #A855F7, #EC4899, #FACC15, #22D3EE)' } },
  { id: 'fx-038', name: 'Rainbow Gradient', category: 'Gradient', stylePatch: { textFillMode: 'gradient', textGradient: 'linear-gradient(90deg, #EF4444, #F59E0B, #10B981, #3B82F6, #8B5CF6, #EC4899)' } },
  { id: 'fx-039', name: 'Sunset Gradient', category: 'Gradient', stylePatch: { textFillMode: 'gradient', textGradient: 'linear-gradient(90deg, #FB7185 0%, #F97316 50%, #FACC15 100%)' } },
  { id: 'fx-040', name: 'Ocean Gradient', category: 'Gradient', stylePatch: { textFillMode: 'gradient', textGradient: 'linear-gradient(90deg, #0284C7 0%, #22D3EE 50%, #34D399 100%)' } },
  { id: 'fx-041', name: 'Fire Gradient', category: 'Gradient', stylePatch: { textFillMode: 'gradient', textGradient: 'linear-gradient(180deg, #FEF08A 0%, #F97316 50%, #DC2626 100%)' } },
  { id: 'fx-042', name: 'Gold Gradient', category: 'Gradient', stylePatch: { textFillMode: 'gradient', textGradient: 'linear-gradient(135deg, #FEF9C3 0%, #FACC15 35%, #CA8A04 70%, #FEF08A 100%)' } },
  { id: 'fx-043', name: 'Silver Gradient', category: 'Gradient', stylePatch: { textFillMode: 'gradient', textGradient: 'linear-gradient(135deg, #FFFFFF 0%, #CBD5E1 40%, #64748B 75%, #F1F5F9 100%)' } },
  { id: 'fx-044', name: 'Metallic Gradient', category: 'Gradient', stylePatch: { textFillMode: 'gradient', textGradient: 'linear-gradient(180deg, #F8FAFC 0%, #94A3B8 48%, #334155 52%, #E2E8F0 100%)' } },
  { id: 'fx-045', name: 'Pastel Gradient', category: 'Gradient', stylePatch: { textFillMode: 'gradient', textGradient: 'linear-gradient(90deg, #FBCFE8 0%, #DDD6FE 50%, #BAE6FD 100%)' } },
  { id: 'fx-046', name: 'Animated Gradient', category: 'Gradient', stylePatch: { textFillMode: 'gradient', textGradient: 'linear-gradient(90deg, #22D3EE, #A855F7, #EC4899, #FACC15, #22D3EE)' }, effectClass: 'dx-txt-grad-anim' },

  // ================= 5. 3D (47-58) =================
  { id: 'fx-047', name: '3D Extrusion', category: '3D', stylePatch: { fontWeight: 800, color: '#F8FAFC', textShadow: '1px 1px 0 #7C3AED,2px 2px 0 #6D28D9,3px 3px 0 #5B21B6,4px 4px 0 #4C1D95,5px 5px 0 #3B0764,7px 9px 18px rgba(0,0,0,0.65)' } },
  { id: 'fx-048', name: '3D Depth', category: '3D', stylePatch: { fontWeight: 800, color: '#E2E8F0', textShadow: '0 1px 0 #94A3B8,0 2px 0 #64748B,0 3px 0 #475569,0 4px 0 #334155,0 5px 0 #1E293B,0 10px 20px rgba(0,0,0,0.75)' } },
  { id: 'fx-049', name: '3D Bevel', category: '3D', stylePatch: { fontWeight: 800, color: '#CBD5E1', textShadow: '-1px -1px 0 #FFFFFF, 1px 1px 0 #0F172A, 2px 2px 3px rgba(0,0,0,0.7)' } },
  { id: 'fx-050', name: '3D Emboss', category: '3D', stylePatch: { fontWeight: 700, color: '#94A3B8', textShadow: '-1px -1px 1px rgba(255,255,255,0.45), 1px 1px 1px rgba(0,0,0,0.85)' } },
  { id: 'fx-051', name: '3D Engraved', category: '3D', stylePatch: { fontWeight: 700, color: '#1E293B', textShadow: '0 1px 0 rgba(255,255,255,0.28), 0 -1px 1px rgba(0,0,0,0.9)' } },
  { id: 'fx-052', name: '3D Perspective', category: '3D', stylePatch: { fontWeight: 800, textShadow: '3px 6px 0 #4F46E5, 6px 12px 16px rgba(0,0,0,0.6)' }, effectClass: 'dx-txt-perspective' },
  { id: 'fx-053', name: '3D Floating Text', category: '3D', stylePatch: { fontWeight: 800, textShadow: '0 16px 26px rgba(0,0,0,0.75), 0 4px 0 #312E81' }, effectClass: 'dx-txt-float' },
  { id: 'fx-054', name: 'Chrome 3D', category: '3D', stylePatch: { fontWeight: 800, textFillMode: 'gradient', textGradient: 'linear-gradient(180deg, #FFFFFF 0%, #94A3B8 48%, #1E293B 52%, #E2E8F0 100%)', textShadow: '2px 2px 0 #334155, 4px 4px 0 #0F172A' } },
  { id: 'fx-055', name: 'Metallic 3D', category: '3D', stylePatch: { fontWeight: 800, color: '#FEF08A', textShadow: '1px 1px 0 #CA8A04,2px 2px 0 #A16207,3px 3px 0 #713F12,5px 7px 16px rgba(0,0,0,0.7)' } },
  { id: 'fx-056', name: 'Retro 3D', category: '3D', stylePatch: { fontWeight: 800, color: '#FFF7ED', textShadow: '3px 3px 0 #F97316,6px 6px 0 #EC4899,9px 9px 0 #6D28D9' } },
  { id: 'fx-057', name: 'Isometric Text', category: '3D', stylePatch: { fontWeight: 800, textShadow: '1px 1px 0 #0284C7,2px 2px 0 #0369A1,3px 3px 0 #075985,4px 4px 0 #0C4A6E' }, effectClass: 'dx-txt-isometric' },
  { id: 'fx-058', name: 'Layered 3D', category: '3D', stylePatch: { fontWeight: 800, color: '#F8FAFC', textStrokeWidth: 0.75, textStrokeColor: '#0F172A', textShadow: '2px 2px 0 #22D3EE, 4px 4px 0 #8B5CF6, 6px 6px 0 #EC4899, 8px 8px 18px rgba(0,0,0,0.6)' } },

  // ================= 6. OUTLINE & STROKE (59-70) =================
  { id: 'fx-059', name: 'Text Outline', category: 'Outline', stylePatch: { textStrokeWidth: 1.5, textStrokeColor: '#0F172A', textStrokeOpacity: 1 } },
  { id: 'fx-060', name: 'Double Outline', category: 'Outline', stylePatch: { textStrokeWidth: 1.5, textStrokeColor: '#22D3EE', textShadow: '-2px -2px 0 #7C3AED, 2px 2px 0 #7C3AED' } },
  { id: 'fx-061', name: 'Gradient Outline', category: 'Outline', stylePatch: { textFillMode: 'gradient', textGradient: 'linear-gradient(90deg, #22D3EE, #EC4899)', textStrokeWidth: 1, textStrokeColor: '#FFFFFF', textStrokeOpacity: 0.85 } },
  { id: 'fx-062', name: 'Neon Outline', category: 'Outline', stylePatch: { color: 'transparent', textStrokeWidth: 1.5, textStrokeColor: '#22D3EE', textGlowColor: '#22D3EE', textGlowIntensity: 18 } },
  { id: 'fx-063', name: 'Thick Stroke', category: 'Outline', stylePatch: { textStrokeWidth: 4, textStrokeColor: '#0F172A', textStrokeOpacity: 1 } },
  { id: 'fx-064', name: 'Thin Stroke', category: 'Outline', stylePatch: { textStrokeWidth: 0.5, textStrokeColor: '#FFFFFF', textStrokeOpacity: 0.8 } },
  { id: 'fx-065', name: 'Dashed Outline', category: 'Outline', stylePatch: { textStrokeWidth: 1, textStrokeColor: '#FACC15', textDecorationLine: 'underline', textDecorationStyle: 'dashed' } },
  { id: 'fx-066', name: 'Dotted Outline', category: 'Outline', stylePatch: { textStrokeWidth: 1, textStrokeColor: '#38BDF8', textDecorationLine: 'underline', textDecorationStyle: 'dotted' } },
  { id: 'fx-067', name: 'Hollow Text', category: 'Outline', stylePatch: { color: 'transparent', textStrokeWidth: 1.5, textStrokeColor: '#FFFFFF', textStrokeOpacity: 1 } },
  { id: 'fx-068', name: 'Transparent Fill', category: 'Outline', stylePatch: { color: 'rgba(255,255,255,0.12)', textStrokeWidth: 1.25, textStrokeColor: '#E2E8F0', textStrokeOpacity: 0.95 } },
  { id: 'fx-069', name: 'Offset Outline', category: 'Outline', stylePatch: { textStrokeWidth: 1, textStrokeColor: '#0F172A', textShadow: '3px 3px 0 #22D3EE' } },
  { id: 'fx-070', name: 'Animated Outline', category: 'Outline', stylePatch: { color: 'transparent', textStrokeWidth: 1.5, textStrokeColor: '#22D3EE', textLiveGlow: true, textGlowColor: '#22D3EE', textGlowIntensity: 16 } },

  // ================= 7. CREATIVE (71-90) =================
  { id: 'fx-071', name: 'Glitch Text', category: 'Creative', stylePatch: { textShadow: '-2px 0 #22D3EE, 2px 0 #EC4899' }, effectClass: 'dx-txt-glitch' },
  { id: 'fx-072', name: 'RGB Split', category: 'Creative', stylePatch: { textShadow: '-3px 0 rgba(239,68,68,0.9), 3px 0 rgba(34,211,238,0.9), 0 2px rgba(16,185,129,0.75)' } },
  { id: 'fx-073', name: 'VHS Effect', category: 'Creative', stylePatch: { textShadow: '-2px 0 #F43F5E, 2px 0 #38BDF8' }, effectClass: 'dx-txt-vhs' },
  { id: 'fx-074', name: 'Pixel Text', category: 'Creative', stylePatch: { fontFamily: 'Press Start 2P', letterSpacing: 1, textShadow: '2px 2px 0 #0F172A' } },
  { id: 'fx-075', name: 'Retro Wave', category: 'Creative', stylePatch: { textFillMode: 'gradient', textGradient: 'linear-gradient(180deg, #22D3EE 0%, #EC4899 55%, #FACC15 100%)', textShadow: '0 0 18px rgba(236,72,153,0.7)' } },
  { id: 'fx-076', name: 'Distorted Text', category: 'Creative', stylePatch: { textSkewX: -14, letterSpacing: 2 } },
  { id: 'fx-077', name: 'Wave Text', category: 'Creative', stylePatch: {}, effectClass: 'dx-txt-wave' },
  { id: 'fx-078', name: 'Curved Text', category: 'Creative', stylePatch: { letterSpacing: 3 }, effectClass: 'dx-txt-curved' },
  { id: 'fx-079', name: 'Circular Text', category: 'Creative', stylePatch: { letterSpacing: 4, textTransform: 'uppercase' }, effectClass: 'dx-txt-rotate-slow' },
  { id: 'fx-080', name: 'Wavy Baseline', category: 'Creative', stylePatch: { textDecorationLine: 'underline', textDecorationStyle: 'wavy' } },
  { id: 'fx-081', name: 'Typewriter Effect', category: 'Creative', stylePatch: { fontFamily: 'JetBrains Mono' }, effectClass: 'dx-txt-typewriter' },
  { id: 'fx-082', name: 'Rotating Text', category: 'Creative', stylePatch: {}, effectClass: 'dx-txt-rotate-slow' },
  { id: 'fx-083', name: 'Vertical Text', category: 'Creative', stylePatch: {}, effectClass: 'dx-txt-vertical' },
  { id: 'fx-084', name: 'Reflection Text', category: 'Creative', stylePatch: {}, effectClass: 'dx-txt-reflect' },
  { id: 'fx-085', name: 'Mirror Text', category: 'Creative', stylePatch: { flipX: true } },
  { id: 'fx-086', name: 'Liquid Text', category: 'Creative', stylePatch: { textFillMode: 'gradient', textGradient: 'linear-gradient(135deg, #38BDF8, #818CF8, #22D3EE)' }, effectClass: 'dx-txt-liquid' },
  { id: 'fx-087', name: 'Smoke Text', category: 'Creative', stylePatch: { color: '#CBD5E1', textShadow: '0 0 12px rgba(203,213,225,0.65), 0 -4px 18px rgba(148,163,184,0.45)' }, effectClass: 'dx-txt-smoke' },
  { id: 'fx-088', name: 'Fire Text', category: 'Creative', stylePatch: { color: '#FEF08A', textShadow: '0 -2px 6px #F97316, 0 -6px 14px #EF4444, 0 -10px 24px #991B1B' }, effectClass: 'dx-txt-fire' },
  { id: 'fx-089', name: 'Ice Text', category: 'Creative', stylePatch: { textFillMode: 'gradient', textGradient: 'linear-gradient(180deg, #FFFFFF 0%, #BAE6FD 50%, #0284C7 100%)', textGlowColor: '#7DD3FC', textGlowIntensity: 14 } },
  { id: 'fx-090', name: 'Electric Text', category: 'Creative', stylePatch: { color: '#E0F2FE', textGlowColor: '#38BDF8', textGlowIntensity: 24 }, effectClass: 'dx-txt-electric' },

  // ================= 8. ANIMATION (91-115) =================
  { id: 'fx-091', name: 'Fade In', category: 'Animation', stylePatch: {}, effectClass: 'dx-anim-fadeIn' },
  { id: 'fx-092', name: 'Fade Out', category: 'Animation', stylePatch: {}, effectClass: 'dx-anim-fadeOut' },
  { id: 'fx-093', name: 'Slide Up', category: 'Animation', stylePatch: {}, effectClass: 'dx-anim-slideUp' },
  { id: 'fx-094', name: 'Slide Down', category: 'Animation', stylePatch: {}, effectClass: 'dx-txt-slide-down' },
  { id: 'fx-095', name: 'Slide Left', category: 'Animation', stylePatch: {}, effectClass: 'dx-anim-slideLeft' },
  { id: 'fx-096', name: 'Slide Right', category: 'Animation', stylePatch: {}, effectClass: 'dx-txt-slide-right' },
  { id: 'fx-097', name: 'Zoom In', category: 'Animation', stylePatch: {}, effectClass: 'dx-anim-scale' },
  { id: 'fx-098', name: 'Zoom Out', category: 'Animation', stylePatch: {}, effectClass: 'dx-txt-zoom-out' },
  { id: 'fx-099', name: 'Bounce', category: 'Animation', stylePatch: {}, effectClass: 'dx-txt-bounce' },
  { id: 'fx-100', name: 'Pulse', category: 'Animation', stylePatch: {}, effectClass: 'dx-txt-pulse' },
  { id: 'fx-101', name: 'Shake', category: 'Animation', stylePatch: {}, effectClass: 'dx-txt-shake' },
  { id: 'fx-102', name: 'Swing', category: 'Animation', stylePatch: {}, effectClass: 'dx-txt-swing' },
  { id: 'fx-103', name: 'Rotate', category: 'Animation', stylePatch: {}, effectClass: 'dx-txt-rotate-slow' },
  { id: 'fx-104', name: 'Flip', category: 'Animation', stylePatch: {}, effectClass: 'dx-txt-flip' },
  { id: 'fx-105', name: 'Typing Animation', category: 'Animation', stylePatch: {}, effectClass: 'dx-txt-typewriter' },
  { id: 'fx-106', name: 'Letter-by-Letter Animation', category: 'Animation', stylePatch: { letterSpacing: 1 }, effectClass: 'dx-txt-reveal' },
  { id: 'fx-107', name: 'Word-by-Word Animation', category: 'Animation', stylePatch: {}, effectClass: 'dx-txt-slide-right' },
  { id: 'fx-108', name: 'Text Reveal', category: 'Animation', stylePatch: {}, effectClass: 'dx-txt-reveal' },
  { id: 'fx-109', name: 'Blur Reveal', category: 'Animation', stylePatch: {}, effectClass: 'dx-txt-blur-reveal' },
  { id: 'fx-110', name: 'Wave Animation', category: 'Animation', stylePatch: {}, effectClass: 'dx-txt-wave' },
  { id: 'fx-111', name: 'Color Change', category: 'Animation', stylePatch: {}, effectClass: 'dx-txt-color-shift' },
  { id: 'fx-112', name: 'Glow Pulse', category: 'Animation', stylePatch: { textLiveGlow: true, textGlowColor: '#22D3EE', textGlowIntensity: 20 } },
  { id: 'fx-113', name: 'Floating Animation', category: 'Animation', stylePatch: {}, effectClass: 'dx-txt-float' },
  { id: 'fx-114', name: 'Gradient Animation', category: 'Animation', stylePatch: { textFillMode: 'gradient', textGradient: 'linear-gradient(90deg, #22D3EE, #A855F7, #EC4899, #FACC15, #22D3EE)' }, effectClass: 'dx-txt-grad-anim' },
  { id: 'fx-115', name: 'Text Scramble', category: 'Animation', stylePatch: {}, effectClass: 'dx-txt-glitch' },

  // ================= 9. TYPOGRAPHY (116-125) =================
  { id: 'fx-116', name: 'Letter Spacing', category: 'Typography', stylePatch: { letterSpacing: 4 } },
  { id: 'fx-117', name: 'Word Spacing', category: 'Typography', stylePatch: { wordSpacing: 12 } },
  { id: 'fx-118', name: 'Line Height', category: 'Typography', stylePatch: { lineHeight: 1.75 } },
  { id: 'fx-119', name: 'Text Indentation', category: 'Typography', stylePatch: { textIndent: 24 } },
  { id: 'fx-120', name: 'Text Alignment', category: 'Typography', stylePatch: { textAlign: 'center' } },
  { id: 'fx-121', name: 'Vertical Alignment', category: 'Typography', stylePatch: { alignItems: 'center' } },
  { id: 'fx-122', name: 'Character Rotation', category: 'Typography', stylePatch: { textSkewX: -8, letterSpacing: 2 } },
  { id: 'fx-123', name: 'Text Scaling', category: 'Typography', stylePatch: { textScaleX: 1.15, textScaleY: 1.15 } },
  { id: 'fx-124', name: 'Text Stretch', category: 'Typography', stylePatch: { textScaleX: 1.35, textScaleY: 0.9 } },
  { id: 'fx-125', name: 'Text Compression', category: 'Typography', stylePatch: { textScaleX: 0.78, textScaleY: 1.1, letterSpacing: -0.5 } },

  // ================= 10. PROFESSIONAL (126-140) =================
  { id: 'fx-126', name: 'Glass Text', category: 'Professional', stylePatch: { color: 'rgba(255,255,255,0.65)', textStrokeWidth: 0.75, textStrokeColor: '#FFFFFF', textStrokeOpacity: 0.55, textShadow: '0 4px 18px rgba(255,255,255,0.22)' } },
  { id: 'fx-127', name: 'Frosted Glass Text', category: 'Professional', stylePatch: { color: 'rgba(241,245,249,0.52)', textStrokeWidth: 0.5, textStrokeColor: '#E2E8F0', textStrokeOpacity: 0.5, textShadow: '0 0 12px rgba(255,255,255,0.35)' } },
  { id: 'fx-128', name: 'Liquid Chrome', category: 'Professional', stylePatch: { textFillMode: 'gradient', textGradient: 'linear-gradient(180deg, #FFFFFF 0%, #94A3B8 35%, #1E293B 50%, #CBD5E1 68%, #FFFFFF 100%)', textShadow: '0 4px 14px rgba(148,163,184,0.35)' } },
  { id: 'fx-129', name: 'Gold Foil', category: 'Professional', stylePatch: { textFillMode: 'gradient', textGradient: 'linear-gradient(135deg, #FFFBEB 0%, #FACC15 28%, #B45309 52%, #FDE047 75%, #92400E 100%)', textShadow: '0 4px 12px rgba(234,179,8,0.4)' } },
  { id: 'fx-130', name: 'Silver Metallic', category: 'Professional', stylePatch: { textFillMode: 'gradient', textGradient: 'linear-gradient(135deg, #F8FAFC 0%, #94A3B8 45%, #475569 55%, #E2E8F0 100%)', textShadow: '0 3px 10px rgba(0,0,0,0.5)' } },
  { id: 'fx-131', name: 'Holographic Text', category: 'Professional', stylePatch: { textFillMode: 'gradient', textGradient: 'linear-gradient(90deg, #67E8F9, #E879F9, #FDE047, #6EE7B7, #67E8F9)' }, effectClass: 'dx-txt-grad-anim' },
  { id: 'fx-132', name: 'Iridescent Text', category: 'Professional', stylePatch: { textFillMode: 'gradient', textGradient: 'linear-gradient(120deg, #C4B5FD, #F9A8D4, #A5F3FC, #BBF7D0)' } },
  { id: 'fx-133', name: 'Carbon Fiber', category: 'Professional', stylePatch: { textFillMode: 'gradient', textGradient: 'repeating-linear-gradient(45deg, #1E293B 0px, #1E293B 4px, #334155 4px, #334155 8px)', textStrokeWidth: 0.75, textStrokeColor: '#64748B' } },
  { id: 'fx-134', name: 'Marble Texture', category: 'Professional', stylePatch: { textFillMode: 'gradient', textGradient: 'linear-gradient(125deg, #F8FAFC 0%, #CBD5E1 22%, #F1F5F9 40%, #94A3B8 58%, #FFFFFF 80%, #CBD5E1 100%)' } },
  { id: 'fx-135', name: 'Wood Texture', category: 'Professional', stylePatch: { textFillMode: 'gradient', textGradient: 'repeating-linear-gradient(90deg, #78350F 0px, #92400E 6px, #B45309 10px, #78350F 16px)', textShadow: '0 2px 6px rgba(0,0,0,0.55)' } },
  { id: 'fx-136', name: 'Paper Texture', category: 'Professional', stylePatch: { color: '#FEFCE8', textShadow: '0 1px 0 rgba(0,0,0,0.25), 0 4px 10px rgba(0,0,0,0.2)' } },
  { id: 'fx-137', name: 'Concrete Texture', category: 'Professional', stylePatch: { textFillMode: 'gradient', textGradient: 'linear-gradient(180deg, #D1D5DB 0%, #9CA3AF 50%, #6B7280 100%)', textShadow: '1px 1px 0 rgba(0,0,0,0.45)' } },
  { id: 'fx-138', name: 'Denim Texture', category: 'Professional', stylePatch: { textFillMode: 'gradient', textGradient: 'repeating-linear-gradient(-45deg, #1E3A8A 0px, #1D4ED8 3px, #1E40AF 6px)', textStrokeWidth: 0.5, textStrokeColor: '#93C5FD' } },
  { id: 'fx-139', name: 'Water Reflection', category: 'Professional', stylePatch: { textFillMode: 'gradient', textGradient: 'linear-gradient(180deg, #E0F2FE 0%, #38BDF8 55%, #0369A1 100%)' }, effectClass: 'dx-txt-reflect' },
  { id: 'fx-140', name: 'Crystal Text', category: 'Professional', stylePatch: { textFillMode: 'gradient', textGradient: 'linear-gradient(135deg, #FFFFFF 0%, #E0F2FE 30%, #F5D0FE 60%, #A5F3FC 100%)', textGlowColor: '#BAE6FD', textGlowIntensity: 18 } },
];

export const RESET_TEXT_EFFECT_PATCH: Partial<ElementStyle> = {
  fontStyle: 'normal',
  fontVariant: 'normal',
  wordSpacing: 0,
  textIndent: 0,
  textDecoration: 'none',
  textDecorationLine: 'none',
  textDecorationStyle: 'solid',
  textTransform: 'none',
  textShadow: 'none',
  textShadowColor: undefined,
  textGlowIntensity: 0,
  textLiveGlow: false,
  textFillMode: 'solid',
  textStrokeWidth: 0,
  textStrokeDarkness: 0,
  textStrokeOpacity: 1,
  textEffectClass: undefined,
  textEffectIds: [],
  textScaleX: 1,
  textScaleY: 1,
  textSkewX: 0,
  flipX: false,
};

export function loadCustomTextEffects(): CustomSavedTextEffect[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(CUSTOM_FX_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomTextEffect(name: string, stylePatch: Partial<ElementStyle>): CustomSavedTextEffect[] {
  const cleanName = name.trim() || 'Custom Effect';
  const entry: CustomSavedTextEffect = {
    id: `cfx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: cleanName,
    stylePatch,
    createdAt: new Date().toISOString(),
  };
  const next = [entry, ...loadCustomTextEffects()].slice(0, 50);
  try {
    localStorage.setItem(CUSTOM_FX_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore quota errors
  }
  return next;
}

export function deleteCustomTextEffect(id: string): CustomSavedTextEffect[] {
  const next = loadCustomTextEffects().filter((e) => e.id !== id);
  try {
    localStorage.setItem(CUSTOM_FX_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function copyTextStyleToClipboard(style: ElementStyle): void {
  const snapshot: Partial<ElementStyle> = {
    fontFamily: style.fontFamily,
    fontSize: style.fontSize,
    fontWeight: style.fontWeight,
    fontStyle: style.fontStyle,
    fontVariant: style.fontVariant,
    color: style.color,
    letterSpacing: style.letterSpacing,
    wordSpacing: style.wordSpacing,
    lineHeight: style.lineHeight,
    textDecoration: style.textDecoration,
    textDecorationLine: style.textDecorationLine,
    textDecorationStyle: style.textDecorationStyle,
    textTransform: style.textTransform,
    textShadow: style.textShadow,
    textGlowColor: style.textGlowColor,
    textGlowIntensity: style.textGlowIntensity,
    textLiveGlow: style.textLiveGlow,
    textFillMode: style.textFillMode,
    textGradient: style.textGradient,
    textStrokeWidth: style.textStrokeWidth,
    textStrokeColor: style.textStrokeColor,
    textStrokeOpacity: style.textStrokeOpacity,
    textStrokeDarkness: style.textStrokeDarkness,
    textEffectClass: style.textEffectClass,
    textScaleX: style.textScaleX,
    textScaleY: style.textScaleY,
    textSkewX: style.textSkewX,
  };
  try {
    localStorage.setItem(COPIED_TEXT_STYLE_KEY, JSON.stringify(snapshot));
  } catch {
    // ignore
  }
}

export function readCopiedTextStyle(): Partial<ElementStyle> | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(COPIED_TEXT_STYLE_KEY);
    return raw ? (JSON.parse(raw) as Partial<ElementStyle>) : null;
  } catch {
    return null;
  }
}

export function buildTextEffectCssString(style: ElementStyle): string {
  const lines: string[] = [
    `font-family: '${style.fontFamily}', sans-serif;`,
    `font-size: ${style.fontSize}px;`,
    `font-weight: ${style.fontWeight};`,
  ];
  if (style.fontStyle && style.fontStyle !== 'normal') lines.push(`font-style: ${style.fontStyle};`);
  if (style.fontVariant && style.fontVariant !== 'normal') lines.push(`font-variant: ${style.fontVariant};`);
  if (style.color) lines.push(`color: ${style.color};`);
  if (style.letterSpacing) lines.push(`letter-spacing: ${style.letterSpacing}px;`);
  if (style.wordSpacing) lines.push(`word-spacing: ${style.wordSpacing}px;`);
  if (style.textTransform && style.textTransform !== 'none') lines.push(`text-transform: ${style.textTransform};`);
  if (style.textDecorationLine && style.textDecorationLine !== 'none') {
    lines.push(`text-decoration: ${style.textDecorationLine} ${style.textDecorationStyle || 'solid'};`);
  }
  if (style.textShadow && style.textShadow !== 'none') lines.push(`text-shadow: ${style.textShadow};`);
  if ((style.textStrokeWidth ?? 0) > 0) {
    lines.push(`-webkit-text-stroke: ${style.textStrokeWidth}px ${style.textStrokeColor || '#0F172A'};`);
  }
  if (style.textFillMode === 'gradient' && style.textGradient) {
    lines.push(`background: ${style.textGradient};`);
    lines.push(`-webkit-background-clip: text;`);
    lines.push(`-webkit-text-fill-color: transparent;`);
  }
  return lines.join('\n');
}
