import { DesignElement, DesignFrame, DesignPage, ElementType, TemplateKey } from '../types/design';
import { createDefaultStyle, createElementFromType, STUDIO_ASSETS, uid } from './presets';

export interface FontCatalogEntry {
  family: string;
  category: 'Geometric Sans' | 'Display' | 'Editorial Serif' | 'Rounded' | 'Script' | 'Monospace';
}

export const FONT_CATALOG: FontCatalogEntry[] = [
  // Geometric Sans
  { family: 'Plus Jakarta Sans', category: 'Geometric Sans' },
  { family: 'Inter', category: 'Geometric Sans' },
  { family: 'Outfit', category: 'Geometric Sans' },
  { family: 'DM Sans', category: 'Geometric Sans' },
  { family: 'Space Grotesk', category: 'Geometric Sans' },
  { family: 'Poppins', category: 'Geometric Sans' },
  { family: 'Montserrat', category: 'Geometric Sans' },
  // Display
  { family: 'Syne', category: 'Display' },
  { family: 'Unbounded', category: 'Display' },
  { family: 'Bebas Neue', category: 'Display' },
  // Editorial Serif
  { family: 'Playfair Display', category: 'Editorial Serif' },
  { family: 'Cormorant Garamond', category: 'Editorial Serif' },
  { family: 'Lora', category: 'Editorial Serif' },
  { family: 'Merriweather', category: 'Editorial Serif' },
  // Rounded
  { family: 'Nunito', category: 'Rounded' },
  { family: 'Quicksand', category: 'Rounded' },
  { family: 'Fredoka', category: 'Rounded' },
  // Script & Handwritten
  { family: 'Caveat', category: 'Script' },
  { family: 'Pacifico', category: 'Script' },
  // Monospace
  { family: 'JetBrains Mono', category: 'Monospace' },
  { family: 'Fira Code', category: 'Monospace' },
  { family: 'IBM Plex Mono', category: 'Monospace' },
];

export interface ShapeCatalogItem {
  type: ElementType;
  label: string;
  family: 'Basic Geometric' | 'Arrows & Callouts' | 'Decorative & UI';
  previewPath: string;
}

export const SHAPES_FAMILY_CATALOG: ShapeCatalogItem[] = [
  // Basic Geometric
  { type: 'rectangle', label: 'Rectangle', family: 'Basic Geometric', previewPath: 'M4 7h16v10H4z' },
  { type: 'rounded-rect', label: 'Rounded Box', family: 'Basic Geometric', previewPath: 'M6 6h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z' },
  { type: 'pill', label: 'Pill / Capsule', family: 'Basic Geometric', previewPath: 'M7 8h10a4 4 0 0 1 0 8H7a4 4 0 0 1 0-8z' },
  { type: 'circle', label: 'Circle', family: 'Basic Geometric', previewPath: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16z' },
  { type: 'oval', label: 'Oval', family: 'Basic Geometric', previewPath: 'M12 6c5 0 9 2.7 9 6s-4 6-9 6-9-2.7-9-6 4-6 9-6z' },
  { type: 'triangle', label: 'Triangle', family: 'Basic Geometric', previewPath: 'M12 4l9 16H3L12 4z' },
  { type: 'diamond', label: 'Diamond', family: 'Basic Geometric', previewPath: 'M12 3l8 9-8 9-8-9 8-9z' },
  { type: 'pentagon', label: 'Pentagon', family: 'Basic Geometric', previewPath: 'M12 3l8.5 6.2-3.2 9.8H6.7L3.5 9.2 12 3z' },
  { type: 'polygon', label: 'Hexagon', family: 'Basic Geometric', previewPath: 'M12 3l7.8 4.5v9L12 21l-7.8-4.5v-9L12 3z' },
  { type: 'octagon', label: 'Octagon', family: 'Basic Geometric', previewPath: 'M8 3h8l5 5v8l-5 5H8l-5-5V8l5-5z' },
  { type: 'half-circle', label: 'Half Circle', family: 'Basic Geometric', previewPath: 'M4 16a8 8 0 0 1 16 0H4z' },
  { type: 'line', label: 'Line Divider', family: 'Basic Geometric', previewPath: 'M3 12h18' },
  // Arrows & Callouts
  { type: 'arrow', label: 'Right Arrow', family: 'Arrows & Callouts', previewPath: 'M4 12h15m-5-5l5 5-5 5' },
  { type: 'arrow-left', label: 'Left Arrow', family: 'Arrows & Callouts', previewPath: 'M20 12H5m5-5l-5 5 5 5' },
  { type: 'arrow-double', label: 'Double Arrow', family: 'Arrows & Callouts', previewPath: 'M4 12h16M8 8l-4 4 4 4m8-8l4 4-4 4' },
  { type: 'speech-bubble', label: 'Speech Bubble', family: 'Arrows & Callouts', previewPath: 'M4 6h16v10H9l-5 4V6z' },
  { type: 'ribbon', label: 'Ribbon Banner', family: 'Arrows & Callouts', previewPath: 'M3 7h18l-2.5 5L21 17H3l2.5-5L3 7z' },
  // Decorative & UI
  { type: 'star', label: '5-Point Star', family: 'Decorative & UI', previewPath: 'M12 3l2.7 5.6 6.2.9-4.5 4.4 1.1 6.1L12 17l-5.5 3 1.1-6.1L3.1 9.5l6.2-.9L12 3z' },
  { type: 'starburst', label: 'Badge Burst', family: 'Decorative & UI', previewPath: 'M12 2l2.1 3.4 3.9-.6.5 3.9L22 10.8 19.3 13.7l1.2 3.8-3.8 1.2L15 22l-3-2.5L9 22l-1.7-3.3-3.8-1.2 1.2-3.8L2 10.8l3.5-2.1.5-3.9 3.9.6L12 2z' },
  { type: 'heart', label: 'Heart', family: 'Decorative & UI', previewPath: 'M12 20s-7.5-4.7-9-9.2C1.8 7.3 4.3 4 7.7 4c1.9 0 3.5 1 4.3 2.5C12.8 5 14.4 4 16.3 4 19.7 4 22.2 7.3 21 10.8 19.5 15.3 12 20 12 20z' },
  { type: 'shield', label: 'Shield', family: 'Decorative & UI', previewPath: 'M12 3l8 3v6c0 4.6-3.4 8.2-8 9.5C7.4 20.2 4 16.6 4 12V6l8-3z' },
  { type: 'lightning', label: 'Lightning', family: 'Decorative & UI', previewPath: 'M13 2L4 14h7l-1 8 10-12h-7l0-8z' },
  { type: 'arch', label: 'Arch Window', family: 'Decorative & UI', previewPath: 'M5 20V11a7 7 0 0 1 14 0v9H5z' },
  { type: 'blob', label: 'Organic Blob', family: 'Decorative & UI', previewPath: 'M15 4c3.5 1 6 4.5 5.2 8.2-.8 3.7-4.7 6.8-8.8 7.3-4.1.5-8.1-2-8.4-6-.3-4 2.4-7.5 6-8.9C11.2 3.7 13.1 3.4 15 4z' },
  { type: 'cross', label: 'Plus / Cross', family: 'Decorative & UI', previewPath: 'M9 4h6v5h5v6h-5v5H9v-5H4V9h5V4z' },
  { type: 'wave', label: 'Wave Divider', family: 'Decorative & UI', previewPath: 'M2 14c3.5-5 6.5 5 10 0s6.5 5 10 0v6H2v-6z' },
];

export interface TemplateMetadata {
  key: TemplateKey;
  title: string;
  desc: string;
  styleTag: 'Glassmorphism' | 'Neumorphism' | 'SaaS & Bento' | 'Mobile Apps' | 'Editorial' | 'Starter';
  accentGradient: string;
  img?: string;
}

export const TEMPLATE_CATALOG: TemplateMetadata[] = [
  {
    key: 'glassmorphism',
    title: 'Glassmorphism Aura OS',
    desc: '2 mobile screens · Frosted translucent glass cards & vivid aurora backdrop',
    styleTag: 'Glassmorphism',
    accentGradient: 'linear-gradient(135deg, #4F46E5 0%, #06B6D4 55%, #EC4899 100%)',
    img: STUDIO_ASSETS.heroGlass,
  },
  {
    key: 'neumorphism',
    title: 'Neumorphism Smart Home',
    desc: '2 mobile screens · Soft extruded tactile controls & ambient climate dial',
    styleTag: 'Neumorphism',
    accentGradient: 'linear-gradient(135deg, #1E2436 0%, #2C354F 100%)',
  },
  {
    key: 'bento',
    title: 'Bento SaaS Analytics',
    desc: 'Desktop workspace · Asymmetric KPI bento cards, live chart & command bar',
    styleTag: 'SaaS & Bento',
    accentGradient: 'linear-gradient(135deg, #0F172A 0%, #312E81 60%, #0E7490 100%)',
  },
  {
    key: 'cyberpunk',
    title: 'Cyberpunk Neon Drop',
    desc: '2 mobile screens · High-contrast electric cyan & magenta limited edition store',
    styleTag: 'Mobile Apps',
    accentGradient: 'linear-gradient(135deg, #EC4899 0%, #7C3AED 50%, #22D3EE 100%)',
    img: STUDIO_ASSETS.headphones,
  },
  {
    key: 'fintech',
    title: 'Fintech Vault Wallet',
    desc: '2 mobile screens · Virtual metallic card, spending graph & instant transfer',
    styleTag: 'Mobile Apps',
    accentGradient: 'linear-gradient(135deg, #064E3B 0%, #047857 55%, #10B981 100%)',
  },
  {
    key: 'aichat',
    title: 'AI Copilot Workspace',
    desc: 'Desktop screen · Sidebar prompt library, conversation cards & voice trigger',
    styleTag: 'SaaS & Bento',
    accentGradient: 'linear-gradient(135deg, #1E1B4B 0%, #4338CA 55%, #06B6D4 100%)',
  },
  {
    key: 'music',
    title: 'Spatial Music Player',
    desc: '2 mobile screens · Now Playing vinyl deck, equalizer wave & queue list',
    styleTag: 'Mobile Apps',
    accentGradient: 'linear-gradient(135deg, #3B0764 0%, #9333EA 50%, #F43F5E 100%)',
  },
  {
    key: 'brutalist',
    title: 'Neo-Brutalist Agency',
    desc: 'Desktop screen · Bold display type, stark high-contrast blocks & acid yellow CTA',
    styleTag: 'Editorial',
    accentGradient: 'linear-gradient(135deg, #FACC15 0%, #F97316 100%)',
  },
  {
    key: 'swiss',
    title: 'Minimal Swiss Editorial',
    desc: 'Desktop screen · Light architectural grid, serif typography & calm whitespace',
    styleTag: 'Editorial',
    accentGradient: 'linear-gradient(135deg, #F8FAFC 0%, #CBD5E1 100%)',
  },
  {
    key: 'login',
    title: 'Mobile Auth & Dashboard',
    desc: '3 wired mobile screens · Login → Dashboard → Profile',
    styleTag: 'Mobile Apps',
    accentGradient: 'linear-gradient(135deg, #6D4AFF 0%, #22D3EE 100%)',
    img: STUDIO_ASSETS.avatar,
  },
  {
    key: 'landing',
    title: 'SaaS Hero & Pricing',
    desc: '2 desktop screens · Hero → Pricing comparison',
    styleTag: 'SaaS & Bento',
    accentGradient: 'linear-gradient(135deg, #3730A3 0%, #0891B2 100%)',
  },
  {
    key: 'ecommerce',
    title: 'Audio Store & Checkout',
    desc: '2 mobile screens · Product storefront → Express Checkout',
    styleTag: 'Mobile Apps',
    accentGradient: 'linear-gradient(135deg, #1E293B 0%, #7C3AED 100%)',
  },
  {
    key: 'blank',
    title: 'Blank Canvas Frame',
    desc: 'Clean single frame ready for drag-and-drop or Gemini Live voice',
    styleTag: 'Starter',
    accentGradient: 'linear-gradient(135deg, #0F172A 0%, #1E293B 100%)',
  },
];

function makeFrame(partial: Partial<DesignFrame> & { id: string; name: string }): DesignFrame {
  return {
    device: 'mobile',
    x: 70,
    y: 70,
    width: 390,
    height: 844,
    backgroundType: 'gradient',
    backgroundColor: '#0A0E1C',
    gradient: 'linear-gradient(160deg, #0D1226 0%, #18143E 55%, #081C2B 100%)',
    backgroundBlur: 0,
    backgroundOpacity: 1,
    overlayColor: '#000000',
    overlayOpacity: 0,
    animatedBackground: false,
    clipContent: true,
    locked: false,
    borderRadius: 36,
    autoLayout: {
      enabled: false,
      mode: 'flex-col',
      gap: 16,
      paddingX: 24,
      paddingY: 24,
      align: 'stretch',
      justify: 'start',
    },
    elements: [],
    ...partial,
  };
}

export function createExpandedTemplatePage(key: TemplateKey): DesignPage | null {
  if (key === 'glassmorphism') {
    const f1Id = uid('frame');
    const f2Id = uid('frame');
    const ctaId = uid('el');
    const frame1 = makeFrame({
      id: f1Id,
      name: 'Glass Aura — Welcome',
      x: 80,
      y: 70,
      backgroundType: 'gradient',
      gradient: 'linear-gradient(145deg, #1A1044 0%, #3B1D7A 35%, #0D4B6E 75%, #091326 100%)',
      animatedBackground: true,
      elements: [
        createElementFromType('blob', -40, 60, 1, {
          width: 240,
          height: 240,
          opacity: 0.45,
          style: createDefaultStyle({ fillType: 'solid', backgroundColor: '#EC4899', blur: 18, borderWidth: 0 }),
        }),
        createElementFromType('circle', 210, 440, 2, {
          width: 220,
          height: 220,
          opacity: 0.4,
          style: createDefaultStyle({ fillType: 'solid', backgroundColor: '#22D3EE', blur: 18, borderWidth: 0 }),
        }),
        createElementFromType('card', 24, 150, 4, {
          name: 'Glass Hero Panel',
          width: 342,
          height: 360,
          style: createDefaultStyle({
            fillType: 'solid',
            backgroundColor: 'rgba(255, 255, 255, 0.11)',
            borderColor: 'rgba(255, 255, 255, 0.28)',
            borderWidth: 1,
            borderRadius: 28,
            glassmorphism: true,
            backdropBlur: 20,
            shadow: '0 24px 60px rgba(0, 0, 0, 0.45)',
          }),
          props: {
            text: 'Lumina Glass OS',
            subtitle: 'Translucent spatial interface designed with multi-layered frost optics.',
          },
          animation: { entrance: 'fadeIn', hover: 'lift', duration: 0.6, delay: 0.1, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', iterationCount: '1' },
        }),
        createElementFromType('input', 42, 310, 6, {
          width: 306,
          height: 48,
          style: createDefaultStyle({
            backgroundColor: 'rgba(15, 23, 42, 0.42)',
            borderColor: 'rgba(255, 255, 255, 0.25)',
            borderRadius: 14,
            glassmorphism: true,
            backdropBlur: 12,
          }),
          props: { placeholder: 'Workspace email...' },
        }),
        createElementFromType('button', 42, 376, 7, {
          id: ctaId,
          name: 'Enter Glass Workspace',
          width: 306,
          height: 52,
          style: createDefaultStyle({
            fillType: 'linear-gradient',
            gradient: 'linear-gradient(90deg, #EC4899 0%, #8B5CF6 50%, #22D3EE 100%)',
            borderRadius: 16,
            borderWidth: 0,
            fontWeight: 700,
            textAlign: 'center',
            shadow: '0 14px 36px -6px rgba(139, 92, 246, 0.55)',
          }),
          props: { text: 'Enter Workspace →' },
          animation: { entrance: 'slideUp', hover: 'glow', duration: 0.55, delay: 0.2, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', iterationCount: '1' },
        }),
      ],
    });

    const frame2 = makeFrame({
      id: f2Id,
      name: 'Glass Aura — Overview',
      x: 590,
      y: 70,
      backgroundType: 'gradient',
      gradient: 'linear-gradient(155deg, #0D142E 0%, #2B145C 50%, #09344E 100%)',
      elements: [
        createElementFromType('text', 24, 58, 3, {
          width: 342,
          height: 42,
          style: createDefaultStyle({ fillType: 'none', borderWidth: 0, fontFamily: 'Outfit', fontSize: 26, fontWeight: 700 }),
          props: { text: 'Spatial Overview' },
        }),
        createElementFromType('chart', 24, 120, 4, {
          width: 342,
          height: 210,
          style: createDefaultStyle({
            backgroundColor: 'rgba(255,255,255,0.09)',
            borderColor: 'rgba(255,255,255,0.22)',
            borderRadius: 24,
            glassmorphism: true,
            backdropBlur: 18,
          }),
          props: { text: 'Focus Flow Score', metricValue: '94.8%', metricDelta: '+14.2%', chartType: 'area', chartData: [42, 58, 66, 74, 88, 95] },
        }),
        createElementFromType('card', 24, 352, 5, {
          width: 164,
          height: 150,
          style: createDefaultStyle({
            backgroundColor: 'rgba(255,255,255,0.1)',
            borderColor: 'rgba(255,255,255,0.22)',
            borderRadius: 22,
            glassmorphism: true,
            backdropBlur: 16,
          }),
          props: { text: '18 Active', subtitle: 'Design tokens synced' },
        }),
        createElementFromType('card', 202, 352, 6, {
          width: 164,
          height: 150,
          style: createDefaultStyle({
            backgroundColor: 'rgba(34,211,238,0.14)',
            borderColor: 'rgba(34,211,238,0.35)',
            borderRadius: 22,
            glassmorphism: true,
            backdropBlur: 16,
          }),
          props: { text: '4.9 ★', subtitle: 'Glass prototype score' },
        }),
      ],
    });

    return {
      id: uid('page'),
      name: 'Glassmorphism Aura',
      frames: [frame1, frame2],
      connections: [
        {
          id: uid('conn'),
          fromFrameId: f1Id,
          fromElementId: ctaId,
          toFrameId: f2Id,
          trigger: 'onClick',
          action: 'navigate',
          transition: 'smartAnimate',
          duration: 0.4,
        },
      ],
    };
  }

  if (key === 'neumorphism') {
    const f1Id = uid('frame');
    const f2Id = uid('frame');
    const btnId = uid('el');
    const frame1 = makeFrame({
      id: f1Id,
      name: 'NeoHome — Climate',
      x: 80,
      y: 70,
      backgroundType: 'solid',
      backgroundColor: '#171C2B',
      elements: [
        createElementFromType('text', 28, 60, 2, {
          width: 334,
          height: 44,
          style: createDefaultStyle({ fillType: 'none', borderWidth: 0, fontFamily: 'Outfit', fontSize: 24, fontWeight: 700, color: '#E2E8F0' }),
          props: { text: 'Living Room Climate' },
        }),
        createElementFromType('circle', 95, 145, 3, {
          name: 'Tactile Dial',
          width: 200,
          height: 200,
          style: createDefaultStyle({
            fillType: 'solid',
            backgroundColor: '#171C2B',
            borderColor: 'rgba(34,211,238,0.35)',
            borderWidth: 3,
            borderRadius: 999,
            neumorphism: true,
          }),
        }),
        createElementFromType('text', 120, 215, 4, {
          width: 150,
          height: 58,
          style: createDefaultStyle({ fillType: 'none', borderWidth: 0, fontFamily: 'Space Grotesk', fontSize: 40, fontWeight: 700, textAlign: 'center', color: '#38BDF8' }),
          props: { text: '21.5°' },
        }),
        createElementFromType('slider', 28, 390, 5, {
          width: 334,
          height: 76,
          style: createDefaultStyle({ backgroundColor: '#171C2B', borderWidth: 0, borderRadius: 20, neumorphism: true }),
          props: { text: 'Ambient Brightness', sliderValue: 74 },
        }),
        createElementFromType('toggle', 28, 490, 6, {
          width: 334,
          height: 60,
          style: createDefaultStyle({ backgroundColor: '#171C2B', borderWidth: 0, borderRadius: 18, neumorphism: true }),
          props: { text: 'Eco Air Purifier', checked: true },
        }),
        createElementFromType('button', 28, 580, 7, {
          id: btnId,
          width: 334,
          height: 54,
          style: createDefaultStyle({
            fillType: 'solid',
            backgroundColor: '#1E263A',
            borderColor: 'rgba(56, 189, 248, 0.35)',
            borderWidth: 1,
            borderRadius: 18,
            neumorphism: true,
            textAlign: 'center',
            color: '#38BDF8',
            fontWeight: 700,
          }),
          props: { text: 'Open Scenes →' },
        }),
      ],
    });

    const frame2 = makeFrame({
      id: f2Id,
      name: 'NeoHome — Scenes',
      x: 590,
      y: 70,
      backgroundType: 'solid',
      backgroundColor: '#171C2B',
      elements: [
        createElementFromType('text', 28, 60, 2, {
          width: 334,
          height: 44,
          style: createDefaultStyle({ fillType: 'none', borderWidth: 0, fontFamily: 'Outfit', fontSize: 24, fontWeight: 700 }),
          props: { text: 'Tactile Scenes' },
        }),
        createElementFromType('card', 28, 130, 3, {
          width: 334,
          height: 120,
          style: createDefaultStyle({ backgroundColor: '#171C2B', borderWidth: 0, borderRadius: 24, neumorphism: true }),
          props: { text: 'Cinema Dusk', subtitle: 'Warm 2700K strips · Sub-bass acoustic mode' },
        }),
        createElementFromType('card', 28, 274, 4, {
          width: 334,
          height: 120,
          style: createDefaultStyle({ backgroundColor: '#171C2B', borderWidth: 0, borderRadius: 24, neumorphism: true }),
          props: { text: 'Deep Studio Focus', subtitle: 'Cool 5200K desk lamp · Notifications paused' },
        }),
      ],
    });

    return {
      id: uid('page'),
      name: 'Neumorphism Smart Home',
      frames: [frame1, frame2],
      connections: [
        {
          id: uid('conn'),
          fromFrameId: f1Id,
          fromElementId: btnId,
          toFrameId: f2Id,
          trigger: 'onClick',
          action: 'navigate',
          transition: 'slide',
          duration: 0.35,
        },
      ],
    };
  }

  if (key === 'bento') {
    const f1 = makeFrame({
      id: uid('frame'),
      name: 'Bento SaaS Analytics',
      device: 'laptop',
      x: 60,
      y: 60,
      width: 1200,
      height: 760,
      borderRadius: 18,
      backgroundType: 'solid',
      backgroundColor: '#090D18',
      elements: [
        createElementFromType('navbar', 24, 20, 2, {
          width: 1152,
          height: 60,
          props: { text: 'PulseBento', navLinks: ['Overview', 'Revenue', 'Cohorts', 'Alerts'], ctaText: 'Upgrade' },
        }),
        createElementFromType('chart', 24, 100, 3, {
          width: 740,
          height: 310,
          style: createDefaultStyle({ backgroundColor: '#10172B', borderRadius: 22, borderColor: 'rgba(124,58,237,0.3)' }),
          props: { text: 'Net Recurring Revenue', metricValue: '$184,920', metricDelta: '+28.4%', chartType: 'area', chartData: [24, 38, 52, 49, 76, 89, 100] },
        }),
        createElementFromType('card', 784, 100, 4, {
          width: 392,
          height: 145,
          style: createDefaultStyle({ fillType: 'linear-gradient', gradient: 'linear-gradient(135deg, #4F46E5 0%, #0EA5E9 100%)', borderRadius: 22, borderWidth: 0 }),
          props: { text: '99.98% Uptime', subtitle: 'Zero incidents across 14 edge regions' },
        }),
        createElementFromType('card', 784, 265, 5, {
          width: 392,
          height: 145,
          style: createDefaultStyle({ backgroundColor: '#10172B', borderRadius: 22, borderColor: 'rgba(34,211,238,0.28)' }),
          props: { text: '14,280 Active Teams', subtitle: '+1,420 signed up this week' },
        }),
        createElementFromType('table', 24, 430, 6, {
          width: 740,
          height: 290,
          props: {
            text: 'Top Enterprise Accounts',
            tableHeaders: ['Organization', 'Plan', 'MRR', 'Status'],
            tableRows: [
              ['Linear Labs', 'Enterprise', '$12,400', 'Healthy'],
              ['Northstar AI', 'Scale', '$8,900', 'Expanding'],
              ['Velvet Cloud', 'Enterprise', '$15,200', 'Healthy'],
            ],
          },
        }),
        createElementFromType('pricing-card', 784, 430, 7, {
          width: 392,
          height: 290,
          props: {
            text: 'Scale Cluster',
            price: '$299',
            period: '/mo',
            features: ['Unlimited AI seats', 'Dedicated PostgreSQL', 'SOC2 audit logs'],
            ctaText: 'Deploy Cluster',
          },
        }),
      ],
    });
    return { id: uid('page'), name: 'Bento SaaS Analytics', frames: [f1], connections: [] };
  }

  if (key === 'fintech') {
    const f1Id = uid('frame');
    const f2Id = uid('frame');
    const sendBtn = uid('el');
    const frame1 = makeFrame({
      id: f1Id,
      name: 'Vault — Balance',
      x: 80,
      y: 70,
      backgroundType: 'gradient',
      gradient: 'linear-gradient(165deg, #061714 0%, #0A2E25 55%, #071216 100%)',
      elements: [
        createElementFromType('text', 24, 54, 2, {
          width: 342,
          height: 36,
          style: createDefaultStyle({ fillType: 'none', borderWidth: 0, fontFamily: 'Outfit', fontSize: 16, color: '#98D4BE' }),
          props: { text: 'Total Liquid Balance' },
        }),
        createElementFromType('text', 24, 88, 3, {
          width: 342,
          height: 54,
          style: createDefaultStyle({ fillType: 'none', borderWidth: 0, fontFamily: 'Space Grotesk', fontSize: 38, fontWeight: 700, color: '#FFFFFF' }),
          props: { text: '$48,920.50' },
        }),
        createElementFromType('card', 24, 165, 4, {
          name: 'Metallic Virtual Card',
          width: 342,
          height: 185,
          style: createDefaultStyle({
            fillType: 'linear-gradient',
            gradient: 'linear-gradient(135deg, #059669 0%, #0D9488 50%, #064E3B 100%)',
            borderRadius: 24,
            borderColor: 'rgba(255,255,255,0.28)',
            shadow: '0 20px 45px rgba(5, 150, 105, 0.35)',
          }),
          props: { text: 'VAULT BLACK · •••• 8492', subtitle: 'EXP 09/29 · Contactless Enabled' },
        }),
        createElementFromType('chart', 24, 374, 5, {
          width: 342,
          height: 205,
          style: createDefaultStyle({ backgroundColor: 'rgba(15, 36, 29, 0.85)', borderColor: 'rgba(82, 168, 139, 0.25)', borderRadius: 20 }),
          props: { text: 'Weekly Cashflow', metricValue: '+$4,120', metricDelta: '+11.4%', chartType: 'bar', chartData: [45, 72, 58, 90, 64, 82] },
        }),
        createElementFromType('button', 24, 608, 6, {
          id: sendBtn,
          width: 342,
          height: 54,
          style: createDefaultStyle({
            fillType: 'linear-gradient',
            gradient: 'linear-gradient(90deg, #10B981 0%, #14B8A6 100%)',
            borderRadius: 16,
            borderWidth: 0,
            color: '#031510',
            fontWeight: 800,
            textAlign: 'center',
          }),
          props: { text: 'Instant Wire Transfer →' },
        }),
      ],
    });
    const frame2 = makeFrame({
      id: f2Id,
      name: 'Vault — Send Money',
      x: 590,
      y: 70,
      backgroundType: 'gradient',
      gradient: 'linear-gradient(165deg, #061714 0%, #0A2E25 55%, #071216 100%)',
      elements: [
        createElementFromType('text', 24, 64, 2, {
          width: 342,
          height: 44,
          style: createDefaultStyle({ fillType: 'none', borderWidth: 0, fontFamily: 'Outfit', fontSize: 24, fontWeight: 700 }),
          props: { text: 'Send Instant Funds' },
        }),
        createElementFromType('input', 24, 132, 3, { width: 342, height: 52, props: { placeholder: 'Recipient @handle or IBAN' } }),
        createElementFromType('input', 24, 200, 4, { width: 342, height: 52, props: { placeholder: 'Amount (USD)' } }),
        createElementFromType('button', 24, 280, 5, {
          width: 342,
          height: 54,
          style: createDefaultStyle({ fillType: 'solid', backgroundColor: '#10B981', color: '#031510', borderRadius: 16, fontWeight: 800, textAlign: 'center', borderWidth: 0 }),
          props: { text: 'Confirm & Send Now' },
        }),
      ],
    });
    return {
      id: uid('page'),
      name: 'Fintech Vault Wallet',
      frames: [frame1, frame2],
      connections: [
        { id: uid('conn'), fromFrameId: f1Id, fromElementId: sendBtn, toFrameId: f2Id, trigger: 'onClick', action: 'navigate', transition: 'push', duration: 0.35 },
      ],
    };
  }

  if (key === 'cyberpunk') {
    const f1Id = uid('frame');
    const f1 = makeFrame({
      id: f1Id,
      name: 'CYBER//DROP 09',
      x: 90,
      y: 70,
      backgroundType: 'gradient',
      gradient: 'linear-gradient(155deg, #090314 0%, #24073B 55%, #061826 100%)',
      elements: [
        createElementFromType('text', 24, 54, 2, {
          width: 342,
          height: 56,
          style: createDefaultStyle({ fillType: 'none', borderWidth: 0, fontFamily: 'Unbounded', fontSize: 26, fontWeight: 800, color: '#22D3EE' }),
          props: { text: 'NEO//AUDIO 2099' },
        }),
        createElementFromType('product-card', 24, 128, 3, {
          width: 342,
          height: 360,
          style: createDefaultStyle({
            backgroundColor: '#110924',
            borderColor: '#EC4899',
            borderWidth: 2,
            borderRadius: 18,
            shadow: '0 14px 36px -6px rgba(236, 72, 153, 0.45)',
          }),
          props: {
            text: 'PULSE-X Spatial Headset',
            subtitle: 'Zero-latency neural bass · Limited 500 units',
            price: '$420',
            imageSrc: STUDIO_ASSETS.headphones,
            ctaText: 'CLAIM DROP',
          },
        }),
        createElementFromType('ribbon', 24, 514, 4, {
          width: 342,
          height: 44,
          style: createDefaultStyle({ backgroundColor: '#EC4899', color: '#FFFFFF', borderWidth: 0, fontFamily: 'JetBrains Mono', fontSize: 12, fontWeight: 700, textAlign: 'center' }),
          props: { text: 'FLASH DROP ENDS IN 02:14:09' },
        }),
      ],
    });
    return { id: uid('page'), name: 'Cyberpunk Neon Drop', frames: [f1], connections: [] };
  }

  if (key === 'brutalist') {
    const f1 = makeFrame({
      id: uid('frame'),
      name: 'Brutalist Studio',
      device: 'laptop',
      x: 60,
      y: 60,
      width: 1200,
      height: 760,
      borderRadius: 4,
      backgroundType: 'solid',
      backgroundColor: '#F5F0E6',
      elements: [
        createElementFromType('navbar', 28, 24, 2, {
          width: 1144,
          height: 60,
          style: createDefaultStyle({ backgroundColor: '#111111', color: '#FACC15', borderRadius: 4, borderWidth: 3, borderColor: '#111111', fontFamily: 'Space Grotesk', fontWeight: 700 }),
          props: { text: 'KINETIK/LAB', navLinks: ['WORK', 'MANIFESTO', 'ARCHIVE'], ctaText: 'HIRE US' },
        }),
        createElementFromType('text', 36, 128, 3, {
          width: 780,
          height: 150,
          style: createDefaultStyle({ fillType: 'none', borderWidth: 0, fontFamily: 'Syne', fontSize: 64, fontWeight: 800, color: '#111111', lineHeight: 1.02 }),
          props: { text: 'LOUD DIGITAL PRODUCTS.' },
        }),
        createElementFromType('card', 36, 320, 4, {
          width: 540,
          height: 220,
          style: createDefaultStyle({ backgroundColor: '#FACC15', color: '#111111', borderRadius: 4, borderWidth: 3, borderColor: '#111111', shadow: '8px 8px 0px #111111' }),
          props: { text: '01 / BRAND SYSTEMS', subtitle: 'Unforgettable visual identities engineered for bold founders.' },
        }),
        createElementFromType('card', 610, 320, 5, {
          width: 540,
          height: 220,
          style: createDefaultStyle({ backgroundColor: '#FFFFFF', color: '#111111', borderRadius: 4, borderWidth: 3, borderColor: '#111111', shadow: '8px 8px 0px #111111' }),
          props: { text: '02 / INTERACTIVE WEB', subtitle: 'Zero-template web engineering with kinetic motion.' },
        }),
        createElementFromType('button', 36, 590, 6, {
          width: 280,
          height: 62,
          style: createDefaultStyle({ backgroundColor: '#111111', color: '#FACC15', borderRadius: 4, borderWidth: 3, borderColor: '#111111', fontFamily: 'Space Grotesk', fontSize: 18, fontWeight: 800, textAlign: 'center', shadow: '6px 6px 0px #F97316' }),
          props: { text: 'BOOK A SPRINT →' },
        }),
      ],
    });
    return { id: uid('page'), name: 'Neo-Brutalist Agency', frames: [f1], connections: [] };
  }

  if (key === 'swiss') {
    const f1 = makeFrame({
      id: uid('frame'),
      name: 'Swiss Editorial Journal',
      device: 'laptop',
      x: 60,
      y: 60,
      width: 1200,
      height: 760,
      borderRadius: 10,
      backgroundType: 'solid',
      backgroundColor: '#F8F7F4',
      elements: [
        createElementFromType('text', 56, 52, 2, {
          width: 420,
          height: 36,
          style: createDefaultStyle({ fillType: 'none', borderWidth: 0, fontFamily: 'IBM Plex Mono', fontSize: 13, fontWeight: 600, color: '#64748B', letterSpacing: 2 }),
          props: { text: 'ISSUE NO. 14 — ARCHITECTURE & FORM' },
        }),
        createElementFromType('line', 56, 98, 3, {
          width: 1088,
          height: 2,
          style: createDefaultStyle({ backgroundColor: '#0F172A', borderWidth: 0, borderRadius: 0 }),
        }),
        createElementFromType('text', 56, 130, 4, {
          width: 680,
          height: 180,
          style: createDefaultStyle({ fillType: 'none', borderWidth: 0, fontFamily: 'Playfair Display', fontSize: 56, fontWeight: 700, color: '#0F172A', lineHeight: 1.08 }),
          props: { text: 'Clarity through disciplined grid proportions.' },
        }),
        createElementFromType('image', 780, 130, 5, {
          width: 364,
          height: 460,
          style: createDefaultStyle({ borderRadius: 8, borderWidth: 0 }),
          props: { imageSrc: STUDIO_ASSETS.heroGlass, text: 'Plate 01 — Spatial Optics' },
        }),
        createElementFromType('text', 56, 340, 6, {
          width: 620,
          height: 120,
          style: createDefaultStyle({ fillType: 'none', borderWidth: 0, fontFamily: 'Lora', fontSize: 18, fontWeight: 500, color: '#334155', lineHeight: 1.65 }),
          props: { text: 'Swiss typographic systems celebrate generous negative space, crisp baselines, and timeless editorial contrast.' },
        }),
      ],
    });
    return { id: uid('page'), name: 'Minimal Swiss Editorial', frames: [f1], connections: [] };
  }

  if (key === 'aichat') {
    const f1 = makeFrame({
      id: uid('frame'),
      name: 'AI Copilot Workspace',
      device: 'laptop',
      x: 60,
      y: 60,
      width: 1200,
      height: 760,
      borderRadius: 16,
      backgroundType: 'gradient',
      gradient: 'linear-gradient(150deg, #090D1A 0%, #111834 60%, #091B28 100%)',
      elements: [
        createElementFromType('sidebar', 20, 20, 2, {
          width: 240,
          height: 720,
          props: { text: 'Copilot Studio', navLinks: ['New Thread', 'Design Critique', 'Token Audit', 'Voice Notes'] },
        }),
        createElementFromType('text', 310, 120, 3, {
          width: 780,
          height: 64,
          style: createDefaultStyle({ fillType: 'none', borderWidth: 0, fontFamily: 'Outfit', fontSize: 36, fontWeight: 700, textAlign: 'center' }),
          props: { text: 'What are we creating today?' },
        }),
        createElementFromType('card', 310, 220, 4, {
          width: 248,
          height: 150,
          props: { text: 'Design a Mobile App', subtitle: 'Generate connected onboarding screens' },
        }),
        createElementFromType('card', 576, 220, 5, {
          width: 248,
          height: 150,
          props: { text: 'Analyze Spec PDF', subtitle: 'Extract user flows & KPI tables' },
        }),
        createElementFromType('card', 842, 220, 6, {
          width: 248,
          height: 150,
          props: { text: 'Export React Code', subtitle: 'Tailwind + accessible JSX bundle' },
        }),
        createElementFromType('searchbar', 310, 610, 7, {
          width: 780,
          height: 58,
          style: createDefaultStyle({ backgroundColor: '#131B33', borderColor: 'rgba(124, 58, 237, 0.45)', borderRadius: 18 }),
          props: { placeholder: 'Ask anything, attach a document, or start live voice...' },
        }),
      ],
    });
    return { id: uid('page'), name: 'AI Copilot Workspace', frames: [f1], connections: [] };
  }

  if (key === 'music') {
    const f1 = makeFrame({
      id: uid('frame'),
      name: 'Spatial — Now Playing',
      x: 90,
      y: 70,
      backgroundType: 'gradient',
      gradient: 'linear-gradient(160deg, #1E0836 0%, #3F0F5C 48%, #0E1024 100%)',
      elements: [
        createElementFromType('image', 45, 86, 2, {
          width: 300,
          height: 300,
          style: createDefaultStyle({ borderRadius: 28, shadow: '0 24px 60px rgba(0,0,0,0.65)' }),
          props: { imageSrc: STUDIO_ASSETS.heroGlass, text: '' },
        }),
        createElementFromType('text', 36, 416, 3, {
          width: 318,
          height: 40,
          style: createDefaultStyle({ fillType: 'none', borderWidth: 0, fontFamily: 'Outfit', fontSize: 26, fontWeight: 700, textAlign: 'center' }),
          props: { text: 'Midnight Aurora' },
        }),
        createElementFromType('text', 36, 456, 4, {
          width: 318,
          height: 28,
          style: createDefaultStyle({ fillType: 'none', borderWidth: 0, fontSize: 14, color: '#C4B5FD', textAlign: 'center' }),
          props: { text: 'Aether Collective · Lossless Atmos' },
        }),
        createElementFromType('audio', 28, 510, 5, {
          width: 334,
          height: 76,
          props: { text: '02:18 / 04:06' },
        }),
        createElementFromType('wave', 0, 690, 6, {
          width: 390,
          height: 154,
          opacity: 0.35,
          style: createDefaultStyle({ backgroundColor: '#EC4899', borderWidth: 0 }),
        }),
      ],
    });
    return { id: uid('page'), name: 'Spatial Music Player', frames: [f1], connections: [] };
  }

  return null;
}

export function createShapeDefaults(type: ElementType): Partial<DesignElement> | null {
  switch (type) {
    case 'rounded-rect':
      return {
        width: 180,
        height: 110,
        style: createDefaultStyle({
          fillType: 'linear-gradient',
          gradient: 'linear-gradient(135deg, #6D4AFF 0%, #3B82F6 100%)',
          borderRadius: 28,
          borderWidth: 0,
        }),
      };
    case 'pill':
      return {
        width: 180,
        height: 54,
        style: createDefaultStyle({
          fillType: 'linear-gradient',
          gradient: 'linear-gradient(90deg, #06B6D4 0%, #10B981 100%)',
          borderRadius: 999,
          borderWidth: 0,
        }),
      };
    case 'oval':
      return {
        width: 170,
        height: 100,
        style: createDefaultStyle({
          fillType: 'linear-gradient',
          gradient: 'linear-gradient(135deg, #EC4899 0%, #8B5CF6 100%)',
          borderRadius: 999,
          borderWidth: 0,
        }),
      };
    case 'diamond':
    case 'pentagon':
    case 'octagon':
    case 'starburst':
    case 'heart':
    case 'shield':
    case 'lightning':
    case 'arch':
    case 'blob':
    case 'cross':
    case 'half-circle':
      return {
        width: 110,
        height: 110,
        style: createDefaultStyle({
          fillType: 'none',
          backgroundColor:
            type === 'heart'
              ? '#F43F5E'
              : type === 'lightning'
                ? '#FACC15'
                : type === 'shield'
                  ? '#10B981'
                  : type === 'blob'
                    ? '#8B5CF6'
                    : '#22D3EE',
          borderWidth: 0,
        }),
      };
    case 'wave':
      return {
        width: 320,
        height: 90,
        style: createDefaultStyle({
          fillType: 'none',
          backgroundColor: '#6D4AFF',
          borderWidth: 0,
        }),
      };
    case 'arrow-left':
    case 'arrow-double':
      return {
        width: 180,
        height: 32,
        style: createDefaultStyle({
          fillType: 'none',
          borderWidth: 0,
          color: '#22D3EE',
        }),
      };
    case 'speech-bubble':
      return {
        width: 210,
        height: 110,
        style: createDefaultStyle({
          fillType: 'none',
          backgroundColor: '#1E293B',
          color: '#F8FAFC',
          borderWidth: 0,
          fontSize: 13,
          fontWeight: 600,
          textAlign: 'center',
        }),
        props: { text: 'Hey! Edit this callout' },
      };
    case 'ribbon':
      return {
        width: 230,
        height: 46,
        style: createDefaultStyle({
          fillType: 'none',
          backgroundColor: '#7C3AED',
          color: '#FFFFFF',
          borderWidth: 0,
          fontSize: 13,
          fontWeight: 700,
          textAlign: 'center',
        }),
        props: { text: 'FEATURED RELEASE' },
      };
    default:
      return null;
  }
}
