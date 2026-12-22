import { DeviceType, TemplateKey } from '../types/design';

export type FrameCatalogCategory = 'device' | 'website' | 'layout' | 'social';

export interface AdvancedFramePreset {
  id: string;
  name: string;
  category: FrameCatalogCategory;
  device: DeviceType;
  width: number;
  height: number;
  aspectLabel: string;
  description: string;
  background?: string;
  autoLayout?: {
    enabled: boolean;
    mode: 'flex-col' | 'flex-row' | 'grid';
    gap: number;
    paddingX: number;
    paddingY: number;
    gridColumns?: number;
  };
  templateKey?: TemplateKey;
  clipContent?: boolean;
  overflowScroll?: boolean;
}

export const ADVANCED_FRAME_CATEGORIES: { id: FrameCatalogCategory; label: string }[] = [
  { id: 'device', label: 'Device' },
  { id: 'website', label: 'Website' },
  { id: 'layout', label: 'UI Layout' },
  { id: 'social', label: 'Social' },
];

export const ADVANCED_FRAMES_CATALOG: AdvancedFramePreset[] = [
  // A. Device Frames
  { id: 'dev-desktop', name: 'Desktop', category: 'device', device: 'desktop', width: 1440, height: 900, aspectLabel: '16:10', description: 'Widescreen web app frame', background: '#0B1020' },
  { id: 'dev-laptop', name: 'Laptop', category: 'device', device: 'laptop', width: 1280, height: 720, aspectLabel: '16:9', description: 'HD laptop workspace', background: '#0B1020' },
  { id: 'dev-tablet', name: 'Tablet', category: 'device', device: 'tablet', width: 768, height: 1024, aspectLabel: '3:4', description: 'Standard portrait tablet', background: '#0D1326' },
  { id: 'dev-ipad', name: 'iPad Pro', category: 'device', device: 'tablet', width: 834, height: 1194, aspectLabel: '7:10', description: 'iPad Pro 11" layout', background: '#0D1326' },
  { id: 'dev-mobile', name: 'Mobile', category: 'device', device: 'mobile', width: 390, height: 844, aspectLabel: '9:19.5', description: 'Responsive mobile screen', background: '#0E1428' },
  { id: 'dev-iphone', name: 'iPhone 16 Pro', category: 'device', device: 'iphone', width: 393, height: 852, aspectLabel: '9:19.5', description: 'iPhone Dynamic Island frame', background: '#0E1428' },
  { id: 'dev-android', name: 'Android Flagship', category: 'device', device: 'android', width: 412, height: 915, aspectLabel: '9:20', description: 'Pixel / Galaxy viewport', background: '#0E1428' },
  { id: 'dev-watch', name: 'Smartwatch', category: 'device', device: 'custom', width: 240, height: 290, aspectLabel: '4:5', description: 'Wearable UI canvas', background: '#060912', clipContent: true },

  // B. Website Frames
  { id: 'web-header', name: 'Website Header', category: 'website', device: 'desktop', width: 1440, height: 110, aspectLabel: 'Header', description: 'Top brand & action bar', background: '#0D1326', autoLayout: { enabled: true, mode: 'flex-row', gap: 24, paddingX: 40, paddingY: 20 } },
  { id: 'web-navbar', name: 'Navigation Bar', category: 'website', device: 'desktop', width: 1280, height: 76, aspectLabel: 'Nav', description: 'Sticky navigation strip', background: '#111830', autoLayout: { enabled: true, mode: 'flex-row', gap: 16, paddingX: 28, paddingY: 14 } },
  { id: 'web-hero', name: 'Hero Section', category: 'website', device: 'desktop', width: 1440, height: 720, aspectLabel: 'Hero', description: 'Above-the-fold landing banner', templateKey: 'landing', background: 'linear-gradient(135deg,#0B1024,#1B1142)' },
  { id: 'web-login', name: 'Login Page', category: 'website', device: 'laptop', width: 1280, height: 760, aspectLabel: 'Auth', description: 'Modern auth sign-in screen', templateKey: 'login', background: '#090E1F' },
  { id: 'web-register', name: 'Registration Page', category: 'website', device: 'laptop', width: 1280, height: 820, aspectLabel: 'Sign Up', description: 'Account onboarding form', templateKey: 'glassmorphism', background: '#090E1F' },
  { id: 'web-dashboard', name: 'Dashboard', category: 'website', device: 'desktop', width: 1440, height: 920, aspectLabel: 'App', description: 'Analytics & KPI workspace', templateKey: 'fintech', background: '#0A0F1D' },
  { id: 'web-profile', name: 'Profile Page', category: 'website', device: 'laptop', width: 1280, height: 860, aspectLabel: 'Profile', description: 'Creator profile & portfolio', templateKey: 'bento', background: '#0B1020' },
  { id: 'web-product', name: 'Product Page', category: 'website', device: 'desktop', width: 1440, height: 980, aspectLabel: 'Store', description: 'E-commerce product showcase', templateKey: 'ecommerce', background: '#0B1020' },
  { id: 'web-checkout', name: 'Checkout Page', category: 'website', device: 'laptop', width: 1280, height: 820, aspectLabel: 'Cart', description: 'Order summary & payment', templateKey: 'swiss', background: '#0C1222' },
  { id: 'web-footer', name: 'Footer Section', category: 'website', device: 'desktop', width: 1440, height: 300, aspectLabel: 'Footer', description: 'Multi-column sitemap footer', background: '#070B16', autoLayout: { enabled: true, mode: 'grid', gap: 24, paddingX: 48, paddingY: 40, gridColumns: 4 } },

  // C. UI Layout Frames
  { id: 'lay-auto', name: 'Auto Layout Frame', category: 'layout', device: 'custom', width: 720, height: 420, aspectLabel: 'Auto', description: 'Smart vertical spacing container', background: '#11182E', autoLayout: { enabled: true, mode: 'flex-col', gap: 16, paddingX: 24, paddingY: 24 } },
  { id: 'lay-horizontal', name: 'Horizontal Frame', category: 'layout', device: 'custom', width: 880, height: 220, aspectLabel: 'Row', description: 'Horizontal flex row layout', background: '#11182E', autoLayout: { enabled: true, mode: 'flex-row', gap: 16, paddingX: 20, paddingY: 20 } },
  { id: 'lay-vertical', name: 'Vertical Frame', category: 'layout', device: 'custom', width: 420, height: 640, aspectLabel: 'Col', description: 'Vertical column stack', background: '#11182E', autoLayout: { enabled: true, mode: 'flex-col', gap: 16, paddingX: 20, paddingY: 20 } },
  { id: 'lay-grid', name: 'Grid Frame (3×N)', category: 'layout', device: 'custom', width: 960, height: 520, aspectLabel: 'Grid', description: 'Responsive 3-column CSS grid', background: '#0F162B', autoLayout: { enabled: true, mode: 'grid', gap: 20, paddingX: 24, paddingY: 24, gridColumns: 3 } },
  { id: 'lay-flex', name: 'Flexbox Frame', category: 'layout', device: 'custom', width: 800, height: 320, aspectLabel: 'Flex', description: 'Balanced flexbox container', background: '#10172C', autoLayout: { enabled: true, mode: 'flex-row', gap: 20, paddingX: 24, paddingY: 24 } },
  { id: 'lay-stack', name: 'Stack Frame', category: 'layout', device: 'custom', width: 540, height: 380, aspectLabel: 'Stack', description: 'Layered overlapping card stack', background: '#121933', clipContent: true },
  { id: 'lay-container', name: 'Container Frame', category: 'layout', device: 'custom', width: 1140, height: 680, aspectLabel: 'Box', description: 'Centered content container', background: '#0D1325' },
  { id: 'lay-nested', name: 'Nested Frame', category: 'layout', device: 'custom', width: 640, height: 480, aspectLabel: 'Nest', description: 'Scrollable inner UI frame', background: '#131B34', clipContent: true, overflowScroll: true },
  { id: 'lay-responsive', name: 'Responsive Frame', category: 'layout', device: 'desktop', width: 1200, height: 740, aspectLabel: 'Fluid', description: 'Adapts cleanly across breakpoints', background: '#0D1428', autoLayout: { enabled: true, mode: 'flex-col', gap: 20, paddingX: 32, paddingY: 28 } },

  // D. Social Media Frames
  { id: 'soc-ig-post', name: 'Instagram Post', category: 'social', device: 'custom', width: 1080, height: 1080, aspectLabel: '1:1', description: 'Square feed graphic', background: 'linear-gradient(135deg,#1E1B4B,#4C1D95)', clipContent: true },
  { id: 'soc-ig-story', name: 'Instagram Story / Reel', category: 'social', device: 'custom', width: 1080, height: 1920, aspectLabel: '9:16', description: 'Full-height vertical story', background: 'linear-gradient(180deg,#0F172A,#312E81)', clipContent: true },
  { id: 'soc-yt-thumb', name: 'YouTube Thumbnail', category: 'social', device: 'custom', width: 1280, height: 720, aspectLabel: '16:9', description: 'High-impact video cover', background: 'linear-gradient(135deg,#0B1120,#1D4ED8)', clipContent: true },
  { id: 'soc-yt-banner', name: 'YouTube Banner', category: 'social', device: 'custom', width: 2560, height: 1440, aspectLabel: '16:9 HD', description: 'Channel header artwork', background: 'linear-gradient(135deg,#090D1B,#4338CA)', clipContent: true },
  { id: 'soc-fb-post', name: 'Facebook Post', category: 'social', device: 'custom', width: 1200, height: 630, aspectLabel: '1.91:1', description: 'Link preview & feed card', background: 'linear-gradient(135deg,#0C152B,#1E3A8A)', clipContent: true },
  { id: 'soc-li-post', name: 'LinkedIn Post', category: 'social', device: 'custom', width: 1200, height: 627, aspectLabel: '1.91:1', description: 'Professional announcement banner', background: 'linear-gradient(135deg,#0F172A,#0E7490)', clipContent: true },
];
