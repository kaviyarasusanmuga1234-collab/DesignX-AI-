import {
  DesignElement,
  DesignFrame,
  DesignPage,
  DesignProject,
  DeviceType,
  ElementCategory,
  ElementStyle,
  ElementType,
  UploadedAsset,
} from '../types/design';

import {
  COLOR_FAMILIES,
  EXTENDED_FONT_CATALOG,
} from './themesAndCatalogs';

export const STUDIO_ASSETS = {
  avatar: '/src/assets/images/avatar_designer_profile_1797184837392.jpg',
  heroGlass: '/src/assets/images/hero_abstract_aurora_1797184839837.jpg',
  headphones: '/src/assets/images/product_minimal_headphones_1797184837663.jpg',
};

export const DEVICE_PRESETS: Record<
  DeviceType,
  { label: string; width: number; height: number; borderRadius: number }
> = {
  mobile: { label: 'Mobile', width: 390, height: 844, borderRadius: 36 },
  iphone: { label: 'iPhone 16 Pro', width: 393, height: 852, borderRadius: 42 },
  android: { label: 'Android', width: 412, height: 915, borderRadius: 28 },
  tablet: { label: 'Tablet', width: 768, height: 1024, borderRadius: 24 },
  laptop: { label: 'Laptop', width: 1280, height: 760, borderRadius: 14 },
  desktop: { label: 'Desktop', width: 1440, height: 900, borderRadius: 12 },
  custom: { label: 'Custom', width: 640, height: 640, borderRadius: 16 },
};

export const COLOR_PALETTES: Record<string, string[]> = {
  'Off-Red': ['#3B151A', '#5E1E26', '#8C2D38', '#C94A57', '#E67A84', '#F5B8BE'],
  'Off-Green': ['#0F241D', '#183D31', '#225947', '#2E7D63', '#52A88B', '#98D4BE'],
  'Off-White': ['#F8FAFC', '#F4F4F0', '#EFECE6', '#E5E7EB', '#D8DEE9', '#CBD5E1'],
  'Off-Black': ['#05070E', '#0B0F1A', '#111827', '#161B26', '#1F2937', '#2A3142'],
  Pastel: ['#DDD6FE', '#BAE6FD', '#BBF7D0', '#FDE68A', '#FBCFE8', '#FED7AA'],
  Neon: ['#7C3AED', '#22D3EE', '#10B981', '#F43F5E', '#F59E0B', '#EC4899'],
  ...Object.fromEntries(COLOR_FAMILIES.map((fam) => [fam.name, fam.colors])),
};

export const GRADIENT_PRESETS: { name: string; value: string; type: 'linear-gradient' | 'radial-gradient' }[] = [
  {
    name: 'Violet Cyan',
    value: 'linear-gradient(135deg, #6D4AFF 0%, #22D3EE 100%)',
    type: 'linear-gradient',
  },
  {
    name: 'Neon Pulse',
    value: 'linear-gradient(135deg, #EC4899 0%, #6D4AFF 52%, #06D6A0 100%)',
    type: 'linear-gradient',
  },
  {
    name: 'Midnight Aurora',
    value: 'linear-gradient(160deg, #090D1C 0%, #17133B 50%, #0A2535 100%)',
    type: 'linear-gradient',
  },
  {
    name: 'Off-Green Deep',
    value: 'linear-gradient(145deg, #0B1D17 0%, #163D30 55%, #236B53 100%)',
    type: 'linear-gradient',
  },
  {
    name: 'Off-Red Velvet',
    value: 'linear-gradient(145deg, #1E0B10 0%, #4C1622 55%, #88283B 100%)',
    type: 'linear-gradient',
  },
  {
    name: 'Obsidian Radial',
    value: 'radial-gradient(circle at 20% 20%, #2B1F5C 0%, #0D1120 55%, #070A12 100%)',
    type: 'radial-gradient',
  },
  {
    name: 'Cyan Emerald',
    value: 'linear-gradient(135deg, #06B6D4 0%, #10B981 100%)',
    type: 'linear-gradient',
  },
  {
    name: 'Sunset Coral',
    value: 'linear-gradient(135deg, #F43F5E 0%, #F59E0B 100%)',
    type: 'linear-gradient',
  },
  {
    name: 'Spider-Man Web',
    value: 'linear-gradient(135deg, #E11D48 0%, #991B1B 48%, #1D4ED8 100%)',
    type: 'linear-gradient',
  },
  {
    name: 'Iron Man Arc',
    value: 'linear-gradient(135deg, #991B1B 0%, #DC2626 52%, #FACC15 100%)',
    type: 'linear-gradient',
  },
  {
    name: 'Forest Canopy',
    value: 'linear-gradient(145deg, #052E16 0%, #15803D 55%, #4ADE80 100%)',
    type: 'linear-gradient',
  },
];

export const FONT_FAMILIES: string[] = Array.from(
  new Set([
    'Plus Jakarta Sans',
    'Inter',
    'Outfit',
    'DM Sans',
    'Space Grotesk',
    'Poppins',
    'Montserrat',
    'Syne',
    'Unbounded',
    'Bebas Neue',
    'Playfair Display',
    'Cormorant Garamond',
    'Lora',
    'Merriweather',
    'Nunito',
    'Quicksand',
    'Fredoka',
    'Caveat',
    'Pacifico',
    'JetBrains Mono',
    'Fira Code',
    'IBM Plex Mono',
    ...EXTENDED_FONT_CATALOG.map((f) => f.family),
  ])
);

export const TEXT_GRADIENT_PRESETS: { name: string; value: string }[] = [
  { name: 'Cyber Neon', value: 'linear-gradient(90deg, #22D3EE 0%, #8B5CF6 50%, #EC4899 100%)' },
  { name: 'Sunset Gold', value: 'linear-gradient(90deg, #FDE047 0%, #F97316 55%, #F43F5E 100%)' },
  { name: 'Aurora Mint', value: 'linear-gradient(90deg, #34D399 0%, #22D3EE 55%, #60A5FA 100%)' },
  { name: 'Chrome Pearl', value: 'linear-gradient(180deg, #FFFFFF 0%, #CBD5E1 48%, #64748B 100%)' },
  { name: 'Royal Rose', value: 'linear-gradient(90deg, #F472B6 0%, #A855F7 100%)' },
];

export const SAMPLE_VIDEO_CLIPS: { name: string; url: string }[] = [
  {
    name: 'Neon Waves',
    url: 'https://assets.mixkit.co/videos/preview/mixkit-ink-swirling-in-water-231-large.mp4',
  },
  {
    name: 'Abstract Glow',
    url: 'https://assets.mixkit.co/videos/preview/mixkit-colorful-abstract-waves-flowing-4382-large.mp4',
  },
  {
    name: 'Cyber Particles',
    url: 'https://assets.mixkit.co/videos/preview/mixkit-purple-and-blue-abstract-particles-1869-large.mp4',
  },
];

export function createDefaultStyle(overrides: Partial<ElementStyle> = {}): ElementStyle {
  return {
    fillType: 'solid',
    backgroundColor: '#161D33',
    gradient: 'linear-gradient(135deg, #6D4AFF 0%, #22D3EE 100%)',
    borderColor: 'rgba(148, 163, 184, 0.22)',
    borderWidth: 1,
    borderStyle: 'solid',
    borderRadius: 12,
    useIndividualRadius: false,
    corners: { tl: 12, tr: 12, bl: 12, br: 12 },
    shadow: 'none',
    innerShadow: 'none',
    blur: 0,
    backdropBlur: 0,
    glassmorphism: false,
    neumorphism: false,
    blendMode: 'normal',
    padding: 12,
    fontFamily: 'Plus Jakarta Sans',
    fontSize: 15,
    fontWeight: 500,
    textAlign: 'left',
    lineHeight: 1.4,
    letterSpacing: 0,
    color: '#F8FAFC',
    textDecoration: 'none',
    textFillMode: 'solid',
    textGlowIntensity: 0,
    textStrokeWidth: 0,
    textTransform: 'none',
    ...overrides,
  };
}

export function uid(prefix = 'el'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

export interface ComponentCatalogItem {
  type: ElementType;
  label: string;
  category: ElementCategory;
  uiKit: 'canva' | 'figma' | 'both';
  icon: string;
  defaultWidth: number;
  defaultHeight: number;
  factory: (x: number, y: number, zIndex: number) => DesignElement;
}

export function createElementFromType(
  type: ElementType,
  x: number,
  y: number,
  zIndex = 10,
  overrides: Partial<DesignElement> = {}
): DesignElement {
  const base: DesignElement = {
    id: uid('el'),
    type,
    name: type.replace('-', ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
    x,
    y,
    width: 180,
    height: 60,
    rotation: 0,
    opacity: 1,
    visible: true,
    locked: false,
    zIndex,
    style: createDefaultStyle(),
    props: {},
    animation: {
      entrance: 'none',
      hover: 'none',
      duration: 0.55,
      delay: 0,
      easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
      iterationCount: '1',
    },
  };

  switch (type) {
    case 'rectangle':
      base.width = 180;
      base.height = 110;
      base.style = createDefaultStyle({
        fillType: 'linear-gradient',
        gradient: 'linear-gradient(135deg, #252E4D 0%, #151B2E 100%)',
        borderRadius: 16,
      });
      break;
    case 'circle':
      base.width = 110;
      base.height = 110;
      base.style = createDefaultStyle({
        fillType: 'linear-gradient',
        gradient: 'linear-gradient(135deg, #6D4AFF 0%, #22D3EE 100%)',
        borderRadius: 999,
        borderWidth: 0,
      });
      break;
    case 'rounded-rect':
      base.name = 'Rounded Box';
      base.width = 180;
      base.height = 110;
      base.style = createDefaultStyle({
        fillType: 'linear-gradient',
        gradient: 'linear-gradient(135deg, #6D4AFF 0%, #3B82F6 100%)',
        borderRadius: 28,
        borderWidth: 0,
      });
      break;
    case 'pill':
      base.name = 'Pill Capsule';
      base.width = 180;
      base.height = 54;
      base.style = createDefaultStyle({
        fillType: 'linear-gradient',
        gradient: 'linear-gradient(90deg, #06B6D4 0%, #10B981 100%)',
        borderRadius: 999,
        borderWidth: 0,
      });
      break;
    case 'oval':
      base.name = 'Oval';
      base.width = 170;
      base.height = 100;
      base.style = createDefaultStyle({
        fillType: 'linear-gradient',
        gradient: 'linear-gradient(135deg, #EC4899 0%, #8B5CF6 100%)',
        borderRadius: 999,
        borderWidth: 0,
      });
      break;
    case 'triangle':
    case 'polygon':
    case 'star':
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
    case 'half-circle': {
      const defaultShapeColor =
        type === 'heart'
          ? '#F43F5E'
          : type === 'lightning'
            ? '#FACC15'
            : type === 'shield'
              ? '#10B981'
              : type === 'blob'
                ? '#8B5CF6'
                : type === 'star' || type === 'starburst'
                  ? '#F59E0B'
                  : '#7C3AED';
      base.width = 104;
      base.height = 104;
      base.style = createDefaultStyle({
        fillType: 'none',
        backgroundColor: 'transparent',
        shapeFillType: 'solid',
        shapeColor: defaultShapeColor,
        shapeStrokeColor: '#FFFFFF',
        shapeStrokeWidth: 0,
        shapeOpacity: 1,
        borderWidth: 0,
      });
      break;
    }
    case 'wave':
      base.name = 'Wave Divider';
      base.width = 320;
      base.height = 90;
      base.style = createDefaultStyle({
        fillType: 'none',
        backgroundColor: 'transparent',
        shapeFillType: 'solid',
        shapeColor: '#6D4AFF',
        shapeStrokeColor: '#FFFFFF',
        shapeStrokeWidth: 0,
        shapeOpacity: 1,
        borderWidth: 0,
      });
      break;
    case 'line':
      base.width = 220;
      base.height = 4;
      base.style = createDefaultStyle({
        fillType: 'solid',
        backgroundColor: '#38BDF8',
        shapeColor: '#38BDF8',
        shapeStrokeWidth: 0,
        shapeOpacity: 1,
        borderWidth: 0,
        borderRadius: 4,
      });
      break;
    case 'arrow':
    case 'arrow-left':
    case 'arrow-double':
      base.width = 180;
      base.height = 30;
      base.style = createDefaultStyle({
        fillType: 'none',
        backgroundColor: 'transparent',
        shapeFillType: 'solid',
        shapeColor: '#22D3EE',
        shapeStrokeColor: '#22D3EE',
        shapeStrokeWidth: 3,
        shapeOpacity: 1,
        borderWidth: 0,
        color: '#22D3EE',
      });
      break;
    case 'speech-bubble':
      base.name = 'Speech Bubble';
      base.width = 210;
      base.height = 106;
      base.style = createDefaultStyle({
        fillType: 'none',
        backgroundColor: 'transparent',
        shapeFillType: 'solid',
        shapeColor: '#1E293B',
        shapeStrokeColor: 'rgba(255,255,255,0.22)',
        shapeStrokeWidth: 2,
        shapeOpacity: 1,
        color: '#F8FAFC',
        borderWidth: 0,
        fontSize: 13,
        fontWeight: 600,
        textAlign: 'center',
      });
      base.props = { text: 'Edit callout note' };
      break;
    case 'ribbon':
      base.name = 'Ribbon Banner';
      base.width = 230;
      base.height = 46;
      base.style = createDefaultStyle({
        fillType: 'none',
        backgroundColor: 'transparent',
        shapeFillType: 'solid',
        shapeColor: '#7C3AED',
        shapeStrokeColor: '#FFFFFF',
        shapeStrokeWidth: 0,
        shapeOpacity: 1,
        color: '#FFFFFF',
        borderWidth: 0,
        fontSize: 12,
        fontWeight: 700,
        textAlign: 'center',
      });
      base.props = { text: 'FEATURED RELEASE' };
      break;
    case 'text':
      base.name = 'Heading Text';
      base.width = 260;
      base.height = 48;
      base.style = createDefaultStyle({
        fillType: 'none',
        borderWidth: 0,
        padding: 4,
        fontSize: 24,
        fontWeight: 700,
        color: '#F8FAFC',
      });
      base.props = { text: 'Design Without Limits' };
      break;
    case 'icon':
      base.width = 48;
      base.height = 48;
      base.style = createDefaultStyle({
        fillType: 'solid',
        backgroundColor: 'rgba(109, 74, 255, 0.16)',
        borderColor: 'rgba(109, 74, 255, 0.4)',
        borderRadius: 12,
        color: '#A78BFA',
      });
      base.props = { iconName: 'Sparkles' };
      break;
    case 'svg':
      base.name = 'Custom SVG';
      base.width = 120;
      base.height = 120;
      base.style = createDefaultStyle({ fillType: 'none', borderWidth: 0 });
      base.props = {
        svgMarkup: `<svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="dxLogoG" x1="12" y1="12" x2="108" y2="108" gradientUnits="userSpaceOnUse"><stop stop-color="#EC4899"/><stop offset="0.5" stop-color="#6D4AFF"/><stop offset="1" stop-color="#22D3EE"/></linearGradient></defs><path d="M26 20L98 60L26 100V20Z" stroke="url(#dxLogoG)" stroke-width="10" stroke-linejoin="round"/><path d="M44 44L72 60L44 76V44Z" fill="url(#dxLogoG)"/></svg>`,
      };
      break;
    case 'image':
      base.width = 280;
      base.height = 170;
      base.style = createDefaultStyle({
        borderRadius: 16,
        borderColor: 'rgba(255,255,255,0.12)',
        padding: 0,
      });
      base.props = { imageSrc: STUDIO_ASSETS.heroGlass, text: 'Abstract Glass Visual' };
      break;
    case 'video':
      base.name = 'Video Player';
      base.width = 320;
      base.height = 186;
      base.style = createDefaultStyle({
        backgroundColor: '#0E1424',
        borderRadius: 16,
        borderColor: 'rgba(255,255,255,0.14)',
        padding: 0,
      });
      base.props = {
        text: 'Product Demo Reel',
        imageSrc: STUDIO_ASSETS.heroGlass,
        videoSrc: '',
      };
      break;
    case 'audio':
      base.name = 'Audio Player';
      base.width = 300;
      base.height = 76;
      base.style = createDefaultStyle({
        backgroundColor: '#131A2E',
        borderRadius: 14,
        borderColor: 'rgba(109, 74, 255, 0.3)',
      });
      base.props = { text: 'Ambient Studio Track.mp3', subtitle: '02:48' };
      break;
    case 'button':
      base.name = 'Primary Button';
      base.width = 220;
      base.height = 48;
      base.style = createDefaultStyle({
        fillType: 'linear-gradient',
        gradient: 'linear-gradient(90deg, #6D4AFF 0%, #22D3EE 100%)',
        borderWidth: 0,
        borderRadius: 12,
        fontWeight: 600,
        fontSize: 15,
        textAlign: 'center',
        color: '#FFFFFF',
        shadow: '0 10px 25px -5px rgba(109, 74, 255, 0.45)',
      });
      base.props = { text: 'Get Started' };
      base.animation.hover = 'lift';
      break;
    case 'input':
      base.name = 'Email Input';
      base.width = 300;
      base.height = 46;
      base.style = createDefaultStyle({
        backgroundColor: 'rgba(15, 23, 42, 0.72)',
        borderColor: 'rgba(148, 163, 184, 0.24)',
        borderRadius: 12,
        fontSize: 14,
        color: '#E2E8F0',
      });
      base.props = { placeholder: 'Email Address', iconName: 'Mail' };
      break;
    case 'password':
      base.name = 'Password Input';
      base.width = 300;
      base.height = 46;
      base.style = createDefaultStyle({
        backgroundColor: 'rgba(15, 23, 42, 0.72)',
        borderColor: 'rgba(148, 163, 184, 0.24)',
        borderRadius: 12,
        fontSize: 14,
        color: '#E2E8F0',
      });
      base.props = { placeholder: 'Password', iconName: 'Lock' };
      break;
    case 'searchbar':
      base.name = 'Search Bar';
      base.width = 300;
      base.height = 44;
      base.style = createDefaultStyle({
        backgroundColor: 'rgba(15, 23, 42, 0.8)',
        borderColor: 'rgba(148, 163, 184, 0.22)',
        borderRadius: 999,
        fontSize: 14,
      });
      base.props = { placeholder: 'Search components, templates...' };
      break;
    case 'checkbox':
      base.name = 'Checkbox';
      base.width = 180;
      base.height = 32;
      base.style = createDefaultStyle({ fillType: 'none', borderWidth: 0, padding: 4 });
      base.props = { text: 'Remember session', checked: true };
      break;
    case 'radio':
      base.name = 'Radio Group';
      base.width = 200;
      base.height = 34;
      base.style = createDefaultStyle({ fillType: 'none', borderWidth: 0, padding: 4 });
      base.props = { text: 'Pro Workspace Plan', checked: true };
      break;
    case 'toggle':
      base.name = 'Toggle Switch';
      base.width = 180;
      base.height = 36;
      base.style = createDefaultStyle({ fillType: 'none', borderWidth: 0, padding: 4 });
      base.props = { text: 'Auto Sync', checked: true };
      break;
    case 'dropdown':
      base.name = 'Dropdown Select';
      base.width = 240;
      base.height = 44;
      base.style = createDefaultStyle({
        backgroundColor: '#12182B',
        borderColor: 'rgba(148, 163, 184, 0.25)',
        borderRadius: 10,
      });
      base.props = { text: 'Select Role', options: ['Product Designer', 'Frontend Engineer', 'Founder'] };
      break;
    case 'navbar':
      base.name = 'Navigation Bar';
      base.width = 360;
      base.height = 60;
      base.style = createDefaultStyle({
        backgroundColor: 'rgba(12, 16, 28, 0.82)',
        glassmorphism: true,
        backdropBlur: 12,
        borderColor: 'rgba(255,255,255,0.1)',
        borderRadius: 14,
      });
      base.props = {
        text: 'DesignX',
        navLinks: ['Features', 'Pricing', 'Docs'],
        ctaText: 'Start Free',
      };
      break;
    case 'sidebar':
      base.name = 'App Sidebar';
      base.width = 210;
      base.height = 420;
      base.style = createDefaultStyle({
        backgroundColor: '#0E1322',
        borderColor: 'rgba(255,255,255,0.08)',
        borderRadius: 16,
      });
      base.props = {
        text: 'Workspace',
        navLinks: ['Overview', 'Analytics', 'Projects', 'Team', 'Settings'],
      };
      break;
    case 'header':
      base.name = 'Hero Header';
      base.width = 340;
      base.height = 170;
      base.style = createDefaultStyle({
        fillType: 'none',
        borderWidth: 0,
        padding: 8,
      });
      base.props = {
        text: 'Build Faster with Visual AI',
        subtitle: 'Design multi-frame interactive interfaces and export clean React code in seconds.',
        ctaText: 'Launch Studio',
      };
      break;
    case 'footer':
      base.name = 'Site Footer';
      base.width = 360;
      base.height = 96;
      base.style = createDefaultStyle({
        backgroundColor: '#0A0E19',
        borderColor: 'rgba(255,255,255,0.08)',
        borderRadius: 14,
      });
      base.props = {
        text: 'DesignX Studio',
        subtitle: '© 2026 DesignX Inc. All rights reserved.',
        navLinks: ['Privacy', 'Terms', 'Status'],
      };
      break;
    case 'card':
      base.name = 'Feature Card';
      base.width = 310;
      base.height = 148;
      base.style = createDefaultStyle({
        backgroundColor: 'rgba(20, 26, 46, 0.78)',
        glassmorphism: true,
        backdropBlur: 12,
        borderColor: 'rgba(255,255,255,0.1)',
        borderRadius: 18,
        padding: 18,
      });
      base.props = {
        text: 'Interactive Prototyping',
        subtitle: 'Connect screens visually with curved flows and instant transitions.',
        iconName: 'Layers',
      };
      break;
    case 'pricing-card':
      base.name = 'Pricing Card';
      base.width = 290;
      base.height = 310;
      base.style = createDefaultStyle({
        backgroundColor: '#12182D',
        borderColor: 'rgba(109, 74, 255, 0.45)',
        borderRadius: 20,
        padding: 20,
        shadow: '0 20px 40px -15px rgba(109, 74, 255, 0.25)',
      });
      base.props = {
        text: 'Pro Studio',
        price: '$29',
        period: '/month',
        subtitle: 'For product teams shipping fast',
        features: ['Unlimited multi-frame flows', 'AI Voice Design Assistant', 'React & Tailwind code export'],
        ctaText: 'Upgrade Now',
      };
      break;
    case 'product-card':
      base.name = 'Product Card';
      base.width = 260;
      base.height = 300;
      base.style = createDefaultStyle({
        backgroundColor: '#111729',
        borderColor: 'rgba(255,255,255,0.1)',
        borderRadius: 18,
        padding: 14,
      });
      base.props = {
        text: 'Aether Studio ANC',
        subtitle: 'Spatial matte obsidian audio',
        price: '$349',
        imageSrc: STUDIO_ASSETS.headphones,
        ctaText: 'Add to Cart',
      };
      break;
    case 'profile-card':
      base.name = 'Profile Card';
      base.width = 310;
      base.height = 120;
      base.style = createDefaultStyle({
        backgroundColor: '#131A2F',
        borderColor: 'rgba(255,255,255,0.1)',
        borderRadius: 18,
        padding: 16,
      });
      base.props = {
        text: 'Kaviyarasu S.',
        subtitle: 'Lead Product Architect · San Francisco',
        avatarSrc: STUDIO_ASSETS.avatar,
      };
      break;
    case 'modal':
      base.name = 'Modal Dialog';
      base.width = 320;
      base.height = 190;
      base.style = createDefaultStyle({
        backgroundColor: '#141B30',
        borderColor: 'rgba(255,255,255,0.14)',
        borderRadius: 18,
        padding: 20,
        shadow: '0 24px 60px rgba(0,0,0,0.65)',
      });
      base.props = {
        text: 'Publish Prototype',
        subtitle: 'Share a live interactive link with your engineering team.',
        ctaText: 'Publish Now',
      };
      break;
    case 'tabs':
      base.name = 'Tab Switcher';
      base.width = 310;
      base.height = 44;
      base.style = createDefaultStyle({
        backgroundColor: '#101627',
        borderColor: 'rgba(255,255,255,0.08)',
        borderRadius: 12,
        padding: 4,
      });
      base.props = { tabs: ['Overview', 'Activity', 'Billing'], activeTab: 0 };
      break;
    case 'table':
      base.name = 'Data Table';
      base.width = 340;
      base.height = 172;
      base.style = createDefaultStyle({
        backgroundColor: '#101628',
        borderColor: 'rgba(255,255,255,0.1)',
        borderRadius: 14,
        padding: 12,
      });
      base.props = {
        tableHeaders: ['Project', 'Status', 'Frames'],
        tableRows: [
          ['Fintech Mobile', 'Active', '12'],
          ['Commerce Web', 'Review', '8'],
          ['Design System', 'Shipped', '24'],
        ],
      };
      break;
    case 'form':
      base.name = 'Auth Form';
      base.width = 320;
      base.height = 240;
      base.style = createDefaultStyle({
        backgroundColor: 'rgba(18, 24, 43, 0.85)',
        glassmorphism: true,
        backdropBlur: 14,
        borderColor: 'rgba(255,255,255,0.1)',
        borderRadius: 18,
        padding: 20,
      });
      base.props = {
        text: 'Create Account',
        subtitle: 'Start building with DesignX AI',
        ctaText: 'Sign Up',
      };
      break;
    case 'chart':
      base.name = 'Analytics Chart';
      base.width = 330;
      base.height = 160;
      base.style = createDefaultStyle({
        backgroundColor: '#11182D',
        borderColor: 'rgba(34, 211, 238, 0.22)',
        borderRadius: 18,
        padding: 16,
      });
      base.props = {
        text: 'Total Projects',
        metricValue: '24',
        metricDelta: '+12%',
        chartType: 'area',
        chartData: [24, 38, 34, 52, 46, 74, 88],
        chartLabels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      };
      break;
    case 'slider':
      base.name = 'Range Slider';
      base.width = 260;
      base.height = 46;
      base.style = createDefaultStyle({ fillType: 'none', borderWidth: 0, padding: 6 });
      base.props = { text: 'Intensity', sliderValue: 68 };
      break;
    case 'gallery':
      base.name = 'Image Gallery';
      base.width = 330;
      base.height = 128;
      base.style = createDefaultStyle({
        backgroundColor: '#101627',
        borderColor: 'rgba(255,255,255,0.08)',
        borderRadius: 14,
        padding: 8,
      });
      base.props = {
        galleryImages: [STUDIO_ASSETS.heroGlass, STUDIO_ASSETS.headphones, STUDIO_ASSETS.avatar],
      };
      break;
    case 'lottie':
      base.name = 'Motion Badge';
      base.width = 160;
      base.height = 120;
      base.style = createDefaultStyle({
        backgroundColor: '#12182C',
        borderColor: 'rgba(109, 74, 255, 0.35)',
        borderRadius: 18,
      });
      base.props = { text: 'Pulse Motion' };
      base.animation.entrance = 'float';
      break;
    case 'container':
      base.name = 'Auto Container';
      base.width = 320;
      base.height = 180;
      base.style = createDefaultStyle({
        backgroundColor: 'rgba(22, 29, 51, 0.55)',
        borderColor: 'rgba(148, 163, 184, 0.24)',
        borderStyle: 'dashed',
        borderRadius: 16,
      });
      break;
  }

  return {
    ...base,
    ...overrides,
    style: { ...base.style, ...(overrides.style || {}) },
    props: { ...base.props, ...(overrides.props || {}) },
    animation: { ...base.animation, ...(overrides.animation || {}) },
  };
}

export const COMPONENT_CATALOG: {
  type: ElementType;
  label: string;
  category: ElementCategory;
  uiKit: 'canva' | 'figma' | 'openbb' | 'both';
  overrides?: Partial<DesignElement>;
}[] = [
  // Basic
  { type: 'rectangle', label: 'Box', category: 'basic', uiKit: 'both' },
  { type: 'text', label: 'Text', category: 'basic', uiKit: 'both' },
  { type: 'image', label: 'Image', category: 'basic', uiKit: 'canva' },
  { type: 'icon', label: 'Icon', category: 'basic', uiKit: 'both' },
  { type: 'circle', label: 'Circle', category: 'basic', uiKit: 'canva' },
  { type: 'triangle', label: 'Triangle', category: 'basic', uiKit: 'canva' },
  { type: 'star', label: 'Star', category: 'basic', uiKit: 'canva' },
  { type: 'line', label: 'Line', category: 'basic', uiKit: 'both' },
  { type: 'arrow', label: 'Arrow', category: 'basic', uiKit: 'both' },
  { type: 'svg', label: 'Custom SVG', category: 'basic', uiKit: 'figma' },
  // Canva UI Pack (DavidHDev/canvas-ui inspired presets)
  {
    type: 'card',
    label: 'Promo Hero',
    category: 'cards',
    uiKit: 'canva',
    overrides: {
      name: 'Canva Promo Hero',
      width: 320,
      height: 150,
      style: createDefaultStyle({
        fillType: 'linear-gradient',
        gradient: 'linear-gradient(135deg, #EC4899 0%, #8B5CF6 55%, #22D3EE 100%)',
        borderRadius: 20,
        color: '#FFFFFF',
        borderWidth: 0,
      }),
      props: {
        text: 'Launch Weekend · 40% Off',
        subtitle: 'Bold promotional canvas block with radiant gradient lockup.',
      },
    },
  },
  {
    type: 'pill',
    label: 'Sticker Pill',
    category: 'basic',
    uiKit: 'canva',
    overrides: {
      name: 'Sticker Badge',
      width: 150,
      height: 44,
      style: createDefaultStyle({
        fillType: 'linear-gradient',
        gradient: 'linear-gradient(90deg, #F59E0B 0%, #EF4444 100%)',
        borderRadius: 999,
        color: '#FFFFFF',
        fontWeight: 800,
        borderWidth: 0,
      }),
      props: { text: 'NEW DROP ★' },
    },
  },
  // OpenBB Figma Pro Kit (OpenBB-finance/figma inspired widgets)
  {
    type: 'chart',
    label: 'OBB Ticker',
    category: 'charts',
    uiKit: 'openbb',
    overrides: {
      name: 'OpenBB Market Ticker',
      width: 320,
      height: 190,
      style: createDefaultStyle({
        fillType: 'solid',
        backgroundColor: '#0A101D',
        borderColor: 'rgba(34, 211, 238, 0.35)',
        borderRadius: 14,
        color: '#F8FAFC',
      }),
      props: {
        text: 'NVDA · NASDAQ Terminal',
        chartType: 'area',
        chartData: [112, 118, 116, 124, 131, 129, 138, 146],
        chartLabels: ['9:30', '10:30', '11:30', '12:30', '1:30', '2:30', '3:30', '4:00'],
        metricValue: '$146.20',
        metricDelta: '+4.82%',
      },
    },
  },
  {
    type: 'table',
    label: 'Order Book',
    category: 'charts',
    uiKit: 'openbb',
    overrides: {
      name: 'OpenBB Order Book',
      width: 320,
      height: 185,
      style: createDefaultStyle({
        fillType: 'solid',
        backgroundColor: '#090E1A',
        borderColor: 'rgba(16, 185, 129, 0.32)',
        borderRadius: 12,
        color: '#E2E8F0',
      }),
      props: {
        text: 'OpenBB Depth Book',
        tableHeaders: ['Ticker', 'Last', 'Chg %', 'Vol'],
        tableRows: [
          ['AAPL', '$228.40', '+1.4%', '42.1M'],
          ['BTC-USD', '$94,820', '+3.2%', '1.9B'],
          ['SPY', '$598.15', '+0.7%', '68.4M'],
        ],
      },
    },
  },
  {
    type: 'searchbar',
    label: 'OBB Command',
    category: 'navigation',
    uiKit: 'openbb',
    overrides: {
      name: 'OpenBB Terminal Bar',
      width: 320,
      height: 46,
      style: createDefaultStyle({
        fillType: 'solid',
        backgroundColor: '#0D1526',
        borderColor: 'rgba(56, 189, 248, 0.45)',
        borderRadius: 10,
        color: '#E2E8F0',
      }),
      props: { placeholder: '/stocks/quote NVDA --interval 1d' },
    },
  },
  {
    type: 'card',
    label: 'OBB KPI',
    category: 'charts',
    uiKit: 'openbb',
    overrides: {
      name: 'OpenBB Portfolio KPI',
      width: 320,
      height: 132,
      style: createDefaultStyle({
        fillType: 'solid',
        backgroundColor: '#0C1424',
        borderColor: 'rgba(99, 102, 241, 0.35)',
        borderRadius: 14,
        color: '#F8FAFC',
      }),
      props: {
        text: 'Portfolio Net Alpha: +$24,910',
        subtitle: 'Sharpe 2.14 · Max Drawdown -3.2% · Risk Parity Balanced',
      },
    },
  },
  // Form
  { type: 'input', label: 'Input', category: 'form', uiKit: 'both' },
  { type: 'button', label: 'Button', category: 'form', uiKit: 'both' },
  { type: 'password', label: 'Password', category: 'form', uiKit: 'figma' },
  { type: 'checkbox', label: 'Checkbox', category: 'form', uiKit: 'figma' },
  { type: 'radio', label: 'Radio', category: 'form', uiKit: 'figma' },
  { type: 'toggle', label: 'Toggle', category: 'form', uiKit: 'figma' },
  { type: 'dropdown', label: 'Dropdown', category: 'form', uiKit: 'figma' },
  { type: 'searchbar', label: 'Search', category: 'form', uiKit: 'both' },
  // Navigation
  { type: 'navbar', label: 'Navbar', category: 'navigation', uiKit: 'both' },
  { type: 'sidebar', label: 'Sidebar', category: 'navigation', uiKit: 'figma' },
  { type: 'tabs', label: 'Tabs', category: 'navigation', uiKit: 'figma' },
  { type: 'header', label: 'Header', category: 'navigation', uiKit: 'canva' },
  { type: 'footer', label: 'Footer', category: 'navigation', uiKit: 'both' },
  // Cards & UI
  { type: 'card', label: 'Card', category: 'cards', uiKit: 'both' },
  { type: 'product-card', label: 'Product', category: 'cards', uiKit: 'canva' },
  { type: 'profile-card', label: 'Profile', category: 'cards', uiKit: 'both' },
  { type: 'pricing-card', label: 'Pricing', category: 'cards', uiKit: 'figma' },
  { type: 'modal', label: 'Modal', category: 'cards', uiKit: 'figma' },
  { type: 'table', label: 'Table', category: 'cards', uiKit: 'figma' },
  { type: 'form', label: 'Auth Form', category: 'cards', uiKit: 'figma' },
  // Media
  { type: 'video', label: 'Video', category: 'media', uiKit: 'canva' },
  { type: 'audio', label: 'Audio', category: 'media', uiKit: 'canva' },
  { type: 'slider', label: 'Slider', category: 'media', uiKit: 'figma' },
  { type: 'gallery', label: 'Gallery', category: 'media', uiKit: 'canva' },
  { type: 'lottie', label: 'Motion', category: 'media', uiKit: 'canva' },
  // Charts & Layout
  { type: 'chart', label: 'Analytics', category: 'charts', uiKit: 'both' },
  { type: 'container', label: 'Container', category: 'layout', uiKit: 'figma' },
];

export function createStarterLoginFlowPage(): DesignPage {
  const loginFrameId = 'frame_login';
  const dashboardFrameId = 'frame_dashboard';
  const profileFrameId = 'frame_profile';
  const loginBtnId = 'el_login_btn';
  const profileActionId = 'el_dash_profile_btn';
  const backBtnId = 'el_profile_back_btn';

  const loginFrame: DesignFrame = {
    id: loginFrameId,
    name: 'Frame 1 - Login',
    device: 'mobile',
    x: 80,
    y: 70,
    width: 390,
    height: 844,
    backgroundType: 'gradient',
    backgroundColor: '#0A0E1C',
    gradient: 'radial-gradient(circle at 18% 12%, #31175E 0%, #0D1224 48%, #071921 100%)',
    backgroundBlur: 0,
    backgroundOpacity: 1,
    overlayColor: '#000000',
    overlayOpacity: 0,
    animatedBackground: false,
    clipContent: true,
    locked: false,
    borderRadius: 38,
    autoLayout: {
      enabled: false,
      mode: 'flex-col',
      gap: 16,
      paddingX: 24,
      paddingY: 24,
      align: 'stretch',
      justify: 'start',
    },
    elements: [
      createElementFromType('card', 18, 60, 1, {
        id: 'el_login_card',
        name: 'Login Card Container',
        width: 354,
        height: 648,
        style: createDefaultStyle({
          backgroundColor: 'rgba(13, 18, 36, 0.74)',
          glassmorphism: true,
          backdropBlur: 18,
          borderWidth: 1,
          borderColor: 'rgba(148, 163, 184, 0.2)',
          borderRadius: 28,
          shadow: '0 24px 60px -16px rgba(2, 6, 23, 0.85)',
        }),
        animation: {
          entrance: 'slideUp',
          hover: 'none',
          duration: 0.68,
          delay: 0,
          easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
          iterationCount: '1',
        },
      }),
      createElementFromType('svg', 155, 84, 2, {
        id: 'el_login_logo',
        name: 'Brand Mark',
        width: 80,
        height: 80,
      }),
      createElementFromType('text', 45, 186, 3, {
        id: 'el_login_title',
        name: 'Welcome Heading',
        width: 300,
        height: 46,
        style: createDefaultStyle({
          fillType: 'none',
          borderWidth: 0,
          fontSize: 30,
          fontWeight: 800,
          textAlign: 'center',
          color: '#FFFFFF',
          fontFamily: 'Outfit',
        }),
        props: { text: 'Welcome Back' },
      }),
      createElementFromType('text', 55, 234, 4, {
        id: 'el_login_sub',
        name: 'Subtitle',
        width: 280,
        height: 30,
        style: createDefaultStyle({
          fillType: 'none',
          borderWidth: 0,
          fontSize: 14,
          fontWeight: 400,
          textAlign: 'center',
          color: '#94A3B8',
        }),
        props: { text: 'Sign in to continue your studio flow' },
      }),
      createElementFromType('input', 34, 294, 5, {
        id: 'el_login_email',
        name: 'Email Input',
        width: 322,
        height: 52,
        style: createDefaultStyle({
          backgroundColor: 'rgba(20, 27, 48, 0.78)',
          glassmorphism: true,
          backdropBlur: 10,
          borderColor: 'rgba(148, 163, 184, 0.22)',
          borderRadius: 14,
        }),
        props: { placeholder: 'Email Address', iconName: 'Mail' },
      }),
      createElementFromType('password', 34, 362, 6, {
        id: 'el_login_pass',
        name: 'Password Input',
        width: 322,
        height: 86,
        style: createDefaultStyle({
          backgroundColor: 'rgba(20, 27, 48, 0.78)',
          glassmorphism: true,
          backdropBlur: 10,
          borderColor: 'rgba(148, 163, 184, 0.22)',
          borderRadius: 14,
        }),
        props: { placeholder: 'Password', iconName: 'Lock' },
      }),
      createElementFromType('button', 34, 466, 7, {
        id: loginBtnId,
        name: 'Login Button',
        width: 322,
        height: 54,
        style: createDefaultStyle({
          fillType: 'linear-gradient',
          gradient: 'linear-gradient(90deg, #EC4899 0%, #7C3AED 50%, #10B981 100%)',
          borderWidth: 0,
          borderRadius: 16,
          fontSize: 16,
          fontWeight: 700,
          textAlign: 'center',
          color: '#FFFFFF',
          shadow: '0 14px 32px -6px rgba(124, 58, 237, 0.5)',
        }),
        props: { text: 'Login' },
        animation: {
          entrance: 'slideUp',
          hover: 'glow',
          duration: 0.5,
          delay: 0.1,
          easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
          iterationCount: '1',
        },
      }),
      createElementFromType('text', 65, 530, 8, {
        id: 'el_login_or',
        name: 'Divider Label',
        width: 260,
        height: 26,
        style: createDefaultStyle({
          fillType: 'none',
          borderWidth: 0,
          fontSize: 13,
          textAlign: 'center',
          color: '#64748B',
        }),
        props: { text: 'or continue with workspace SSO' },
      }),
      createElementFromType('card', 34, 574, 9, {
        id: 'el_login_sso',
        name: 'SSO Card',
        width: 322,
        height: 112,
        style: createDefaultStyle({
          backgroundColor: 'rgba(15, 22, 41, 0.65)',
          glassmorphism: true,
          backdropBlur: 10,
          borderColor: 'rgba(255,255,255,0.09)',
          borderRadius: 16,
          padding: 16,
        }),
        props: {
          text: 'Enterprise Single Sign-On',
          subtitle: 'Sync projects, frames, and voice history across devices.',
          iconName: 'Shield',
        },
      }),
      createElementFromType('text', 45, 742, 10, {
        id: 'el_login_footer',
        name: 'Signup Hint',
        width: 300,
        height: 30,
        style: createDefaultStyle({
          fillType: 'none',
          borderWidth: 0,
          fontSize: 13,
          textAlign: 'center',
          color: '#94A3B8',
        }),
        props: { text: "Don't have an account? Create one" },
      }),
    ],
  };

  const dashboardFrame: DesignFrame = {
    id: dashboardFrameId,
    name: 'Frame 2 - Dashboard',
    device: 'mobile',
    x: 610,
    y: 70,
    width: 390,
    height: 844,
    backgroundType: 'gradient',
    backgroundColor: '#0A0E1C',
    gradient: 'linear-gradient(165deg, #0D1226 0%, #111633 52%, #081822 100%)',
    backgroundBlur: 0,
    backgroundOpacity: 1,
    overlayColor: '#000000',
    overlayOpacity: 0,
    animatedBackground: false,
    clipContent: true,
    locked: false,
    borderRadius: 38,
    autoLayout: {
      enabled: false,
      mode: 'flex-col',
      gap: 16,
      paddingX: 20,
      paddingY: 20,
      align: 'stretch',
      justify: 'start',
    },
    elements: [
      createElementFromType('text', 24, 54, 2, {
        id: 'el_dash_greeting',
        name: 'Greeting Title',
        width: 245,
        height: 36,
        style: createDefaultStyle({
          fillType: 'none',
          borderWidth: 0,
          fontSize: 22,
          fontWeight: 700,
          color: '#FFFFFF',
          fontFamily: 'Outfit',
        }),
        props: { text: 'Hello, Designer' },
      }),
      createElementFromType('text', 24, 90, 3, {
        id: 'el_dash_sub',
        name: 'Dashboard Subtitle',
        width: 245,
        height: 24,
        style: createDefaultStyle({
          fillType: 'none',
          borderWidth: 0,
          fontSize: 13,
          color: '#94A3B8',
        }),
        props: { text: 'Welcome to your live workspace' },
      }),
      createElementFromType('image', 312, 54, 4, {
        id: profileActionId,
        name: 'Profile Avatar Button',
        width: 52,
        height: 52,
        style: createDefaultStyle({
          borderRadius: 999,
          borderWidth: 2,
          borderColor: '#22D3EE',
          padding: 0,
        }),
        props: { imageSrc: STUDIO_ASSETS.avatar, text: 'Profile Avatar' },
      }),
      createElementFromType('chart', 24, 144, 5, {
        id: 'el_dash_chart',
        name: 'Projects Chart',
        width: 342,
        height: 176,
        style: createDefaultStyle({
          backgroundColor: 'rgba(19, 26, 48, 0.88)',
          borderColor: 'rgba(34, 211, 238, 0.24)',
          borderRadius: 20,
          padding: 18,
        }),
        props: {
          text: 'Total Projects',
          metricValue: '24',
          metricDelta: '+12%',
          chartType: 'area',
          chartData: [22, 34, 30, 48, 42, 72, 92],
          chartLabels: ['M', 'T', 'W', 'T', 'F', 'S', 'S'],
        },
      }),
      createElementFromType('text', 24, 346, 6, {
        id: 'el_dash_qa_title',
        name: 'Quick Actions Label',
        width: 220,
        height: 30,
        style: createDefaultStyle({
          fillType: 'none',
          borderWidth: 0,
          fontSize: 16,
          fontWeight: 700,
          color: '#F1F5F9',
        }),
        props: { text: 'Quick Actions' },
      }),
      createElementFromType('card', 24, 386, 7, {
        id: 'el_dash_qa1',
        name: 'Create Design Card',
        width: 164,
        height: 126,
        style: createDefaultStyle({
          backgroundColor: 'rgba(22, 30, 54, 0.85)',
          borderColor: 'rgba(109, 74, 255, 0.28)',
          borderRadius: 16,
          padding: 14,
        }),
        props: {
          text: 'Create Design',
          subtitle: 'New canvas frame',
          iconName: 'Wand2',
        },
      }),
      createElementFromType('card', 202, 386, 8, {
        id: 'el_dash_qa2',
        name: 'Export Code Card',
        width: 164,
        height: 126,
        style: createDefaultStyle({
          backgroundColor: 'rgba(22, 30, 54, 0.85)',
          borderColor: 'rgba(34, 211, 238, 0.28)',
          borderRadius: 16,
          padding: 14,
        }),
        props: {
          text: 'Export Code',
          subtitle: 'React & Tailwind',
          iconName: 'Code2',
        },
      }),
      createElementFromType('image', 24, 536, 9, {
        id: 'el_dash_banner_img',
        name: 'AI Studio Banner',
        width: 342,
        height: 152,
        style: createDefaultStyle({
          borderRadius: 18,
          borderColor: 'rgba(109, 74, 255, 0.35)',
          padding: 0,
        }),
        props: {
          imageSrc: STUDIO_ASSETS.heroGlass,
          text: 'Design faster with AI',
        },
      }),
      createElementFromType('button', 24, 718, 10, {
        id: 'el_dash_open_profile',
        name: 'View Profile Button',
        width: 342,
        height: 50,
        style: createDefaultStyle({
          fillType: 'linear-gradient',
          gradient: 'linear-gradient(90deg, #6D4AFF 0%, #22D3EE 100%)',
          borderWidth: 0,
          borderRadius: 14,
          fontWeight: 600,
          textAlign: 'center',
          color: '#FFFFFF',
        }),
        props: { text: 'Open Designer Profile' },
      }),
    ],
  };

  const profileFrame: DesignFrame = {
    id: profileFrameId,
    name: 'Frame 3 - Profile',
    device: 'mobile',
    x: 1140,
    y: 70,
    width: 390,
    height: 844,
    backgroundType: 'gradient',
    backgroundColor: '#0A0E1C',
    gradient: 'linear-gradient(170deg, #0D1224 0%, #151736 60%, #09131F 100%)',
    backgroundBlur: 0,
    backgroundOpacity: 1,
    overlayColor: '#000000',
    overlayOpacity: 0,
    animatedBackground: false,
    clipContent: true,
    locked: false,
    borderRadius: 38,
    autoLayout: {
      enabled: false,
      mode: 'flex-col',
      gap: 16,
      paddingX: 20,
      paddingY: 20,
      align: 'stretch',
      justify: 'start',
    },
    elements: [
      createElementFromType('button', 24, 52, 2, {
        id: backBtnId,
        name: 'Back Button',
        width: 112,
        height: 38,
        style: createDefaultStyle({
          backgroundColor: 'rgba(255,255,255,0.08)',
          borderColor: 'rgba(255,255,255,0.14)',
          borderRadius: 10,
          fontSize: 13,
          fontWeight: 600,
          textAlign: 'center',
          color: '#E2E8F0',
        }),
        props: { text: '← Back' },
      }),
      createElementFromType('profile-card', 24, 114, 3, {
        id: 'el_prof_card',
        name: 'Designer Card',
        width: 342,
        height: 124,
      }),
      createElementFromType('tabs', 24, 260, 4, {
        id: 'el_prof_tabs',
        name: 'Profile Tabs',
        width: 342,
        height: 44,
        props: { tabs: ['Portfolio', 'Prototypes', 'Exports'], activeTab: 0 },
      }),
      createElementFromType('product-card', 24, 324, 5, {
        id: 'el_prof_showcase',
        name: 'Featured Showcase',
        width: 342,
        height: 300,
        props: {
          text: 'Spatial Audio Kit',
          subtitle: 'Recent interactive showcase project',
          price: 'v2.4 UI',
          imageSrc: STUDIO_ASSETS.headphones,
          ctaText: 'Inspect Flow',
        },
      }),
      createElementFromType('toggle', 24, 650, 6, {
        id: 'el_prof_toggle',
        name: 'Voice Assistant Toggle',
        width: 342,
        height: 40,
        props: { text: 'AI Voice Commands Enabled', checked: true },
      }),
    ],
  };

  return {
    id: 'page_login_flow',
    name: 'Login Flow',
    frames: [loginFrame, dashboardFrame, profileFrame],
    connections: [
      {
        id: 'conn_1',
        fromFrameId: loginFrameId,
        fromElementId: loginBtnId,
        toFrameId: dashboardFrameId,
        trigger: 'onClick',
        action: 'navigate',
        transition: 'smartAnimate',
        duration: 0.4,
      },
      {
        id: 'conn_2',
        fromFrameId: dashboardFrameId,
        fromElementId: 'el_dash_open_profile',
        toFrameId: profileFrameId,
        trigger: 'onClick',
        action: 'navigate',
        transition: 'slide',
        duration: 0.35,
      },
      {
        id: 'conn_3',
        fromFrameId: profileFrameId,
        fromElementId: backBtnId,
        toFrameId: dashboardFrameId,
        trigger: 'onClick',
        action: 'back',
        transition: 'dissolve',
        duration: 0.3,
      },
    ],
  };
}

export function createLandingPageTemplate(): DesignPage {
  const heroFrameId = uid('frame');
  const pricingFrameId = uid('frame');
  const ctaBtnId = uid('btn');

  return {
    id: uid('page'),
    name: 'SaaS Landing',
    frames: [
      {
        id: heroFrameId,
        name: 'Desktop - Home Page',
        device: 'laptop',
        x: 60,
        y: 60,
        width: 1120,
        height: 700,
        backgroundType: 'gradient',
        backgroundColor: '#090D1A',
        gradient: 'radial-gradient(circle at 75% 35%, #2D1B69 0%, #0D1226 52%, #070A12 100%)',
        backgroundBlur: 0,
        backgroundOpacity: 1,
        overlayColor: '#000000',
        overlayOpacity: 0,
        animatedBackground: false,
        clipContent: true,
        locked: false,
        borderRadius: 18,
        autoLayout: {
          enabled: false,
          mode: 'flex-col',
          gap: 20,
          paddingX: 40,
          paddingY: 32,
          align: 'stretch',
          justify: 'start',
        },
        elements: [
          createElementFromType('navbar', 32, 24, 2, {
            width: 1056,
            height: 64,
            props: {
              text: 'DesignX Studio',
              navLinks: ['Home', 'Features', 'Pricing', 'Showcase'],
              ctaText: 'Get Started',
            },
          }),
          createElementFromType('text', 56, 152, 3, {
            name: 'Hero Headline',
            width: 520,
            height: 124,
            style: createDefaultStyle({
              fillType: 'none',
              borderWidth: 0,
              fontFamily: 'Outfit',
              fontSize: 54,
              fontWeight: 800,
              lineHeight: 1.08,
              color: '#FFFFFF',
            }),
            props: { text: 'Design Without Limits' },
          }),
          createElementFromType('text', 56, 290, 4, {
            name: 'Hero Lead',
            width: 490,
            height: 76,
            style: createDefaultStyle({
              fillType: 'none',
              borderWidth: 0,
              fontSize: 17,
              lineHeight: 1.55,
              color: '#CBD5E1',
            }),
            props: {
              text: 'Combine creative visual editing, multi-frame prototyping, and AI voice commands in one precision workspace.',
            },
          }),
          createElementFromType('button', 56, 396, 5, {
            id: ctaBtnId,
            name: 'Start Designing CTA',
            width: 210,
            height: 52,
            style: createDefaultStyle({
              fillType: 'linear-gradient',
              gradient: 'linear-gradient(90deg, #6D4AFF 0%, #22D3EE 100%)',
              borderWidth: 0,
              borderRadius: 14,
              fontSize: 15,
              fontWeight: 700,
              textAlign: 'center',
              color: '#FFFFFF',
            }),
            props: { text: 'Start Designing →' },
          }),
          createElementFromType('button', 284, 396, 6, {
            name: 'Secondary CTA',
            width: 176,
            height: 52,
            style: createDefaultStyle({
              backgroundColor: 'rgba(255,255,255,0.06)',
              borderColor: 'rgba(255,255,255,0.2)',
              borderRadius: 14,
              fontSize: 15,
              fontWeight: 600,
              textAlign: 'center',
              color: '#F8FAFC',
            }),
            props: { text: 'View Pricing' },
          }),
          createElementFromType('image', 606, 134, 7, {
            name: 'Hero Artwork',
            width: 468,
            height: 360,
            style: createDefaultStyle({
              borderRadius: 24,
              borderColor: 'rgba(109, 74, 255, 0.35)',
              padding: 0,
              shadow: '0 28px 64px -12px rgba(0, 0, 0, 0.65)',
            }),
            props: { imageSrc: STUDIO_ASSETS.heroGlass, text: 'Architectural Glass Hero' },
          }),
          createElementFromType('card', 56, 536, 8, {
            name: 'Highlights Strip',
            width: 1018,
            height: 112,
            style: createDefaultStyle({
              backgroundColor: 'rgba(17, 24, 46, 0.72)',
              glassmorphism: true,
              backdropBlur: 16,
              borderColor: 'rgba(255,255,255,0.1)',
              borderRadius: 18,
              padding: 20,
            }),
            props: {
              text: 'Instant Code Generation · Voice-First Editing · Multi-Device Breakpoints',
              subtitle: 'Ship clean React, TypeScript, and Tailwind CSS straight from your live canvas.',
              iconName: 'Zap',
            },
          }),
        ],
      },
      {
        id: pricingFrameId,
        name: 'Desktop - Pricing',
        device: 'laptop',
        x: 1260,
        y: 60,
        width: 960,
        height: 700,
        backgroundType: 'solid',
        backgroundColor: '#0A0E1B',
        gradient: '',
        backgroundBlur: 0,
        backgroundOpacity: 1,
        overlayColor: '#000000',
        overlayOpacity: 0,
        animatedBackground: false,
        clipContent: true,
        locked: false,
        borderRadius: 18,
        autoLayout: {
          enabled: false,
          mode: 'flex-col',
          gap: 20,
          paddingX: 32,
          paddingY: 32,
          align: 'center',
          justify: 'start',
        },
        elements: [
          createElementFromType('text', 230, 56, 2, {
            width: 500,
            height: 52,
            style: createDefaultStyle({
              fillType: 'none',
              borderWidth: 0,
              fontFamily: 'Outfit',
              fontSize: 38,
              fontWeight: 700,
              textAlign: 'center',
            }),
            props: { text: 'Transparent Team Pricing' },
          }),
          createElementFromType('pricing-card', 140, 150, 3, {
            width: 310,
            height: 360,
            props: {
              text: 'Creator',
              price: '$0',
              period: '/month',
              subtitle: 'For solo makers & prototypes',
              features: ['3 active projects', 'HTML & CSS export', 'Interactive preview'],
              ctaText: 'Start Free',
            },
          }),
          createElementFromType('pricing-card', 500, 150, 4, {
            width: 320,
            height: 360,
            props: {
              text: 'Studio Pro',
              price: '$29',
              period: '/month',
              subtitle: 'For product & engineering teams',
              features: ['Unlimited multi-frame flows', 'AI Voice Design Assistant', 'React + Tailwind ZIP export'],
              ctaText: 'Choose Studio Pro',
            },
          }),
        ],
      },
    ],
    connections: [
      {
        id: uid('conn'),
        fromFrameId: heroFrameId,
        fromElementId: ctaBtnId,
        toFrameId: pricingFrameId,
        trigger: 'onClick',
        action: 'navigate',
        transition: 'smartAnimate',
        duration: 0.4,
      },
    ],
  };
}

export function createEcommerceTemplate(): DesignPage {
  const shopFrameId = uid('frame');
  const checkoutFrameId = uid('frame');
  const buyBtnId = uid('btn');

  return {
    id: uid('page'),
    name: 'E-Commerce Flow',
    frames: [
      {
        id: shopFrameId,
        name: 'Storefront - Mobile',
        device: 'mobile',
        x: 80,
        y: 70,
        width: 390,
        height: 844,
        backgroundType: 'solid',
        backgroundColor: '#0A0D18',
        gradient: '',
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
          paddingX: 20,
          paddingY: 20,
          align: 'stretch',
          justify: 'start',
        },
        elements: [
          createElementFromType('searchbar', 24, 48, 2, {
            width: 342,
            height: 44,
            props: { placeholder: 'Search audio gear...' },
          }),
          createElementFromType('text', 24, 114, 3, {
            width: 342,
            height: 36,
            style: createDefaultStyle({
              fillType: 'none',
              borderWidth: 0,
              fontFamily: 'Outfit',
              fontSize: 24,
              fontWeight: 700,
            }),
            props: { text: 'Featured Hardware' },
          }),
          createElementFromType('product-card', 24, 166, 4, {
            width: 342,
            height: 340,
            props: {
              text: 'Aether Studio ANC',
              subtitle: 'Acoustic titanium driver · 48h battery',
              price: '$349',
              imageSrc: STUDIO_ASSETS.headphones,
              ctaText: 'Add to Bag',
            },
          }),
          createElementFromType('button', 24, 540, 5, {
            id: buyBtnId,
            name: 'Checkout Button',
            width: 342,
            height: 52,
            props: { text: 'Proceed to Checkout ($349)' },
          }),
        ],
      },
      {
        id: checkoutFrameId,
        name: 'Checkout - Mobile',
        device: 'mobile',
        x: 590,
        y: 70,
        width: 390,
        height: 844,
        backgroundType: 'solid',
        backgroundColor: '#0A0D18',
        gradient: '',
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
          paddingX: 20,
          paddingY: 20,
          align: 'stretch',
          justify: 'start',
        },
        elements: [
          createElementFromType('text', 24, 58, 2, {
            width: 342,
            height: 40,
            style: createDefaultStyle({
              fillType: 'none',
              borderWidth: 0,
              fontFamily: 'Outfit',
              fontSize: 24,
              fontWeight: 700,
            }),
            props: { text: 'Express Checkout' },
          }),
          createElementFromType('input', 24, 124, 3, {
            width: 342,
            height: 48,
            props: { placeholder: 'Full Name' },
          }),
          createElementFromType('input', 24, 188, 4, {
            width: 342,
            height: 48,
            props: { placeholder: 'Shipping Address' },
          }),
          createElementFromType('card', 24, 260, 5, {
            width: 342,
            height: 118,
            props: {
              text: 'Order Summary',
              subtitle: '1× Aether Studio ANC — Free Express Delivery · Total $349',
              iconName: 'ShoppingBag',
            },
          }),
          createElementFromType('button', 24, 412, 6, {
            width: 342,
            height: 54,
            style: createDefaultStyle({
              fillType: 'linear-gradient',
              gradient: 'linear-gradient(90deg, #10B981 0%, #06B6D4 100%)',
              borderWidth: 0,
              borderRadius: 14,
              fontWeight: 700,
              textAlign: 'center',
            }),
            props: { text: 'Complete Order' },
          }),
        ],
      },
    ],
    connections: [
      {
        id: uid('conn'),
        fromFrameId: shopFrameId,
        fromElementId: buyBtnId,
        toFrameId: checkoutFrameId,
        trigger: 'onClick',
        action: 'navigate',
        transition: 'slide',
        duration: 0.35,
      },
    ],
  };
}

export const INITIAL_ASSETS: UploadedAsset[] = [
  {
    id: 'asset_glass',
    name: 'Abstract Glass Aurora',
    type: 'image',
    url: STUDIO_ASSETS.heroGlass,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'asset_headphones',
    name: 'Aether Studio Headphones',
    type: 'image',
    url: STUDIO_ASSETS.headphones,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'asset_avatar',
    name: 'Designer Portrait',
    type: 'image',
    url: STUDIO_ASSETS.avatar,
    createdAt: new Date().toISOString(),
  },
];

export function createInitialProject(): DesignProject {
  const loginFlow = createStarterLoginFlowPage();
  const landing = createLandingPageTemplate();
  return {
    id: 'proj_designx_starter',
    name: 'DesignX Mobile & Web Suite',
    updatedAt: new Date().toISOString(),
    activePageId: loginFlow.id,
    pages: [loginFlow, landing],
    assets: INITIAL_ASSETS,
  };
}
