import {
  ColorFamily,
  DesignElement,
  DesignFrame,
  DesignPage,
  SavedCustomColor,
  SocialMediaIconEntry,
  ThemePreset,
} from '../types/design';

export interface ExtendedFontEntry {
  family: string;
  category:
    | 'Tamil'
    | '3D & Extruded'
    | 'Neon & Glowing'
    | 'Video & Image Text'
    | 'Geometric Sans'
    | 'Editorial Serif'
    | 'Rounded'
    | 'Script'
    | 'Monospace';
  previewTag?: string;
}

export const EXTENDED_FONT_CATALOG: ExtendedFontEntry[] = [
  // Tamil Fonts (12)
  { family: 'Noto Sans Tamil', category: 'Tamil', previewTag: 'தமிழ்' },
  { family: 'Noto Serif Tamil', category: 'Tamil', previewTag: 'தமிழ்' },
  { family: 'Mukta Malar', category: 'Tamil', previewTag: 'தமிழ்' },
  { family: 'Hind Madurai', category: 'Tamil', previewTag: 'தமிழ்' },
  { family: 'Catamaran', category: 'Tamil', previewTag: 'தமிழ்' },
  { family: 'Baloo Thambi 2', category: 'Tamil', previewTag: 'தமிழ்' },
  { family: 'Arima', category: 'Tamil', previewTag: 'தமிழ்' },
  { family: 'Kavivanar', category: 'Tamil', previewTag: 'தமிழ்' },
  { family: 'Meera Inimai', category: 'Tamil', previewTag: 'தமிழ்' },
  { family: 'Tiro Tamil', category: 'Tamil', previewTag: 'தமிழ்' },
  { family: 'Anek Tamil', category: 'Tamil', previewTag: 'தமிழ்' },
  { family: 'Coiny', category: 'Tamil', previewTag: 'தமிழ்' },

  // 3D & Extruded Display Fonts (14)
  { family: 'Bungee Shade', category: '3D & Extruded', previewTag: '3D' },
  { family: 'Bungee', category: '3D & Extruded', previewTag: '3D' },
  { family: 'Rubik Iso', category: '3D & Extruded', previewTag: '3D' },
  { family: 'Rubik Bubbles', category: '3D & Extruded', previewTag: '3D' },
  { family: 'Monoton', category: '3D & Extruded', previewTag: '3D' },
  { family: 'Black Ops One', category: '3D & Extruded', previewTag: '3D' },
  { family: 'Nabla', category: '3D & Extruded', previewTag: '3D' },
  { family: 'Rampart One', category: '3D & Extruded', previewTag: '3D' },
  { family: 'Press Start 2P', category: '3D & Extruded', previewTag: '3D' },
  { family: 'Silkscreen', category: '3D & Extruded', previewTag: '3D' },
  { family: 'Shrikhand', category: '3D & Extruded', previewTag: '3D' },
  { family: 'Righteous', category: '3D & Extruded', previewTag: '3D' },
  { family: 'Tourney', category: '3D & Extruded', previewTag: '3D' },
  { family: 'Faster One', category: '3D & Extruded', previewTag: '3D' },

  // Neon & Glowing Fonts (14)
  { family: 'Orbitron', category: 'Neon & Glowing', previewTag: 'Glow' },
  { family: 'Audiowide', category: 'Neon & Glowing', previewTag: 'Glow' },
  { family: 'Rajdhani', category: 'Neon & Glowing', previewTag: 'Glow' },
  { family: 'Syncopate', category: 'Neon & Glowing', previewTag: 'Glow' },
  { family: 'Michroma', category: 'Neon & Glowing', previewTag: 'Glow' },
  { family: 'Chakra Petch', category: 'Neon & Glowing', previewTag: 'Glow' },
  { family: 'Exo 2', category: 'Neon & Glowing', previewTag: 'Glow' },
  { family: 'Electrolize', category: 'Neon & Glowing', previewTag: 'Glow' },
  { family: 'Gruppo', category: 'Neon & Glowing', previewTag: 'Glow' },
  { family: 'Major Mono Display', category: 'Neon & Glowing', previewTag: 'Glow' },
  { family: 'Iceland', category: 'Neon & Glowing', previewTag: 'Glow' },
  { family: 'Nova Square', category: 'Neon & Glowing', previewTag: 'Glow' },
  { family: 'Share Tech Mono', category: 'Neon & Glowing', previewTag: 'Glow' },
  { family: 'Syne', category: 'Neon & Glowing', previewTag: 'Glow' },

  // Video & Image Text Ready Bold Fonts (14)
  { family: 'Anton', category: 'Video & Image Text', previewTag: 'Vid' },
  { family: 'Bebas Neue', category: 'Video & Image Text', previewTag: 'Vid' },
  { family: 'Oswald', category: 'Video & Image Text', previewTag: 'Vid' },
  { family: 'Archivo Black', category: 'Video & Image Text', previewTag: 'Vid' },
  { family: 'Titan One', category: 'Video & Image Text', previewTag: 'Vid' },
  { family: 'Luckiest Guy', category: 'Video & Image Text', previewTag: 'Vid' },
  { family: 'Passion One', category: 'Video & Image Text', previewTag: 'Vid' },
  { family: 'Ultra', category: 'Video & Image Text', previewTag: 'Vid' },
  { family: 'Russo One', category: 'Video & Image Text', previewTag: 'Vid' },
  { family: 'Alfa Slab One', category: 'Video & Image Text', previewTag: 'Vid' },
  { family: 'Bowlby One SC', category: 'Video & Image Text', previewTag: 'Vid' },
  { family: 'Bangers', category: 'Video & Image Text', previewTag: 'Vid' },
  { family: 'Lilita One', category: 'Video & Image Text', previewTag: 'Vid' },
  { family: 'Unbounded', category: 'Video & Image Text', previewTag: 'Vid' },

  // Geometric Sans (22)
  { family: 'Plus Jakarta Sans', category: 'Geometric Sans' },
  { family: 'Inter', category: 'Geometric Sans' },
  { family: 'Outfit', category: 'Geometric Sans' },
  { family: 'DM Sans', category: 'Geometric Sans' },
  { family: 'Space Grotesk', category: 'Geometric Sans' },
  { family: 'Poppins', category: 'Geometric Sans' },
  { family: 'Montserrat', category: 'Geometric Sans' },
  { family: 'Sora', category: 'Geometric Sans' },
  { family: 'Manrope', category: 'Geometric Sans' },
  { family: 'Work Sans', category: 'Geometric Sans' },
  { family: 'Urbanist', category: 'Geometric Sans' },
  { family: 'Figtree', category: 'Geometric Sans' },
  { family: 'Lexend', category: 'Geometric Sans' },
  { family: 'Jost', category: 'Geometric Sans' },
  { family: 'Raleway', category: 'Geometric Sans' },
  { family: 'Rubik', category: 'Geometric Sans' },
  { family: 'Mulish', category: 'Geometric Sans' },
  { family: 'Barlow', category: 'Geometric Sans' },
  { family: 'Kanit', category: 'Geometric Sans' },
  { family: 'Karla', category: 'Geometric Sans' },
  { family: 'Nunito Sans', category: 'Geometric Sans' },
  { family: 'Red Hat Display', category: 'Geometric Sans' },

  // Editorial Serif (16)
  { family: 'Playfair Display', category: 'Editorial Serif' },
  { family: 'Cormorant Garamond', category: 'Editorial Serif' },
  { family: 'Lora', category: 'Editorial Serif' },
  { family: 'Merriweather', category: 'Editorial Serif' },
  { family: 'Cinzel', category: 'Editorial Serif' },
  { family: 'Bodoni Moda', category: 'Editorial Serif' },
  { family: 'DM Serif Display', category: 'Editorial Serif' },
  { family: 'Libre Baskerville', category: 'Editorial Serif' },
  { family: 'EB Garamond', category: 'Editorial Serif' },
  { family: 'Crimson Pro', category: 'Editorial Serif' },
  { family: 'Spectral', category: 'Editorial Serif' },
  { family: 'Bitter', category: 'Editorial Serif' },
  { family: 'Fraunces', category: 'Editorial Serif' },
  { family: 'Instrument Serif', category: 'Editorial Serif' },
  { family: 'Prata', category: 'Editorial Serif' },
  { family: 'Abril Fatface', category: 'Editorial Serif' },

  // Rounded (8)
  { family: 'Nunito', category: 'Rounded' },
  { family: 'Quicksand', category: 'Rounded' },
  { family: 'Fredoka', category: 'Rounded' },
  { family: 'Comfortaa', category: 'Rounded' },
  { family: 'Varela Round', category: 'Rounded' },
  { family: 'Baloo 2', category: 'Rounded' },
  { family: 'Sniglet', category: 'Rounded' },
  { family: 'M PLUS Rounded 1c', category: 'Rounded' },

  // Script & Handwritten (12)
  { family: 'Caveat', category: 'Script' },
  { family: 'Pacifico', category: 'Script' },
  { family: 'Dancing Script', category: 'Script' },
  { family: 'Great Vibes', category: 'Script' },
  { family: 'Satisfy', category: 'Script' },
  { family: 'Sacramento', category: 'Script' },
  { family: 'Kaushan Script', category: 'Script' },
  { family: 'Permanent Marker', category: 'Script' },
  { family: 'Shadows Into Light', category: 'Script' },
  { family: 'Indie Flower', category: 'Script' },
  { family: 'Lobster', category: 'Script' },
  { family: 'Yellowtail', category: 'Script' },

  // Monospace (8)
  { family: 'JetBrains Mono', category: 'Monospace' },
  { family: 'Fira Code', category: 'Monospace' },
  { family: 'IBM Plex Mono', category: 'Monospace' },
  { family: 'Source Code Pro', category: 'Monospace' },
  { family: 'Space Mono', category: 'Monospace' },
  { family: 'Roboto Mono', category: 'Monospace' },
  { family: 'Inconsolata', category: 'Monospace' },
  { family: 'Ubuntu Mono', category: 'Monospace' },
];

const loadedFontSet = new Set<string>();

export function ensureGoogleFontLoaded(fontFamily?: string): void {
  if (typeof document === 'undefined' || !fontFamily) return;
  const clean = fontFamily.replace(/['"]/g, '').trim();
  if (!clean || loadedFontSet.has(clean)) return;
  loadedFontSet.add(clean);
  try {
    const id = `dx-gfont-${clean.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
    if (document.getElementById(id)) return;
    const link = document.createElement('link');
    link.id = id;
    link.rel = 'stylesheet';
    const encoded = encodeURIComponent(clean).replace(/%20/g, '+');
    link.href = `https://fonts.googleapis.com/css2?family=${encoded}:wght@400;500;600;700;800&display=swap`;
    document.head.appendChild(link);
  } catch {
    // ignore DOM insertion errors in headless test envs
  }
}

export function ensureFontCategoryLoaded(category: ExtendedFontEntry['category']): void {
  if (typeof document === 'undefined') return;
  const batch = EXTENDED_FONT_CATALOG.filter((f) => f.category === category && !loadedFontSet.has(f.family));
  if (batch.length === 0) return;
  batch.forEach((f) => loadedFontSet.add(f.family));
  try {
    const familiesParam = batch
      .map((f) => `family=${encodeURIComponent(f.family).replace(/%20/g, '+')}:wght@400;600;700`)
      .join('&');
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = `https://fonts.googleapis.com/css2?${familiesParam}&display=swap`;
    document.head.appendChild(link);
  } catch {
    // ignore
  }
}

// =========================================================================
// 110+ CURATED COLOR FAMILIES
// =========================================================================
export const COLOR_FAMILIES: ColorFamily[] = [
  {
    id: 'marvel-spider',
    name: 'Spider-Man Web',
    badge: 'Hero',
    colors: ['#0B0F1E', '#1E293B', '#B91C1C', '#EF4444', '#1D4ED8', '#3B82F6', '#F8FAFC', '#38BDF8'],
  },
  {
    id: 'stark-ironman',
    name: 'Iron Man Stark',
    badge: 'Hero',
    colors: ['#1A0708', '#450A0A', '#991B1B', '#DC2626', '#D97706', '#FACC15', '#38BDF8', '#FEF3C7'],
  },
  {
    id: 'tree-forest',
    name: 'Tree & Forest',
    badge: 'Nature',
    colors: ['#051610', '#0B2B1F', '#14532D', '#15803D', '#22C55E', '#84CC16', '#A16207', '#ECFDF5'],
  },
  {
    id: 'glassmorphism-aura',
    name: 'Glassmorphism',
    badge: 'Glass',
    colors: ['#090E1E', '#132043', '#38BDF8', '#818CF8', '#C084FC', '#F472B6', '#E0F2FE', '#FFFFFF'],
  },
  {
    id: 'cyber-neon',
    name: 'Cyberpunk Neon',
    badge: 'Neon',
    colors: ['#070514', '#160D33', '#EC4899', '#A855F7', '#22D3EE', '#FACC15', '#10B981', '#F8FAFC'],
  },
  {
    id: 'tamil-silk',
    name: 'Tamil Silk & Temple',
    badge: 'Tamil',
    colors: ['#240914', '#581228', '#881337', '#B45309', '#F59E0B', '#FDE047', '#065F46', '#FFFBEB'],
  },
  {
    id: 'luxury-gold',
    name: 'Royal Gold',
    badge: 'Luxury',
    colors: ['#09090B', '#18181B', '#27272A', '#78350F', '#B45309', '#D97706', '#FBBF24', '#FEF9C3'],
  },
  {
    id: 'ocean-abyss',
    name: 'Ocean & Deep Sea',
    badge: 'Water',
    colors: ['#04111E', '#082F49', '#0369A1', '#0284C7', '#0EA5E9', '#38BDF8', '#2DD4BF', '#E0F2FE'],
  },
  {
    id: 'sunset-coral',
    name: 'Sunset Fire',
    badge: 'Warm',
    colors: ['#1E0B18', '#4C0D26', '#9D174D', '#E11D48', '#F97316', '#FB923C', '#FDE047', '#FFF1F2'],
  },
  {
    id: 'pastel-sorbet',
    name: 'Pastel Dream',
    badge: 'Soft',
    colors: ['#DDD6FE', '#BAE6FD', '#BBF7D0', '#FDE68A', '#FBCFE8', '#FED7AA', '#E9D5FF', '#F8FAFC'],
  },
  {
    id: 'off-red',
    name: 'Off-Red Velvet',
    badge: 'Rich',
    colors: ['#1E0A0E', '#3B151A', '#5E1E26', '#8C2D38', '#C94A57', '#E67A84', '#F5B8BE', '#FFF1F2'],
  },
  {
    id: 'off-green',
    name: 'Off-Green Sage',
    badge: 'Rich',
    colors: ['#081712', '#0F241D', '#183D31', '#225947', '#2E7D63', '#52A88B', '#98D4BE', '#ECFDF5'],
  },
  {
    id: 'off-white',
    name: 'Off-White Minimal',
    badge: 'Light',
    colors: ['#FFFFFF', '#F8FAFC', '#F4F4F0', '#EFECE6', '#E5E7EB', '#D8DEE9', '#CBD5E1', '#0F172A'],
  },
  {
    id: 'off-black',
    name: 'Off-Black Obsidian',
    badge: 'Dark',
    colors: ['#03050A', '#05070E', '#0B0F1A', '#111827', '#161B26', '#1F2937', '#2A3142', '#94A3B8'],
  },
  {
    id: 'sakura-blossom',
    name: 'Sakura Blossom',
    badge: 'Floral',
    colors: ['#1F0C18', '#4A1836', '#831843', '#DB2777', '#F472B6', '#F9A8D4', '#FCE7F3', '#FFFFFF'],
  },
  {
    id: 'hulk-gamma',
    name: 'Gamma Emerald',
    badge: 'Hero',
    colors: ['#04150B', '#092E18', '#166534', '#22C55E', '#84CC16', '#4C1D95', '#7C3AED', '#ECFDF5'],
  },
  {
    id: 'wakanda-vibranium',
    name: 'Vibranium Violet',
    badge: 'Hero',
    colors: ['#090614', '#160E2E', '#3B0764', '#6D28D9', '#8B5CF6', '#C084FC', '#E2E8F0', '#A855F7'],
  },
  {
    id: 'earth-terracotta',
    name: 'Earth Terracotta',
    badge: 'Organic',
    colors: ['#1C120C', '#3B2314', '#7C2D12', '#C2410C', '#EA580C', '#D97706', '#FDE68A', '#FFFBEB'],
  },
];

// =========================================================================
// 105+ CURATED THEMES CATALOG
// =========================================================================
interface CompactThemeSeed {
  id: string;
  name: string;
  category: ThemePreset['category'];
  description: string;
  bg1: string;
  bg2: string;
  surface: string;
  primary: string;
  accent: string;
  text?: string;
  muted?: string;
  radius?: number;
  font?: string;
  glass?: boolean;
  neu?: boolean;
  light?: boolean;
  keywords?: string[];
}

const THEME_SEEDS: CompactThemeSeed[] = [
  // Superhero & Action (14)
  { id: 'spiderman', name: 'Spider-Man Webverse', category: 'Superhero & Action', description: 'Crimson suit red, royal web blue & high-contrast tech glow', bg1: '#0A0D1C', bg2: '#230C18', surface: 'rgba(18, 22, 42, 0.92)', primary: '#EF4444', accent: '#2563EB', font: 'Russo One', radius: 14, keywords: ['spiderman', 'spider-man', 'spider', 'peter parker', 'miles morales', 'spidey', 'web'] },
  { id: 'ironman', name: 'Iron Man Stark HUD', category: 'Superhero & Action', description: 'Hot-rod armor crimson, arc-reactor cyan & Mark-85 gold', bg1: '#180507', bg2: '#3B0B10', surface: 'rgba(34, 12, 16, 0.92)', primary: '#DC2626', accent: '#FACC15', font: 'Orbitron', radius: 12, keywords: ['ironman', 'iron man', 'tony stark', 'stark', 'jarvis armor', 'arc reactor'] },
  { id: 'captain-america', name: 'Captain Shield Tactix', category: 'Superhero & Action', description: 'Patriot cobalt blue, vibranium silver & star crimson', bg1: '#071126', bg2: '#132B5E', surface: 'rgba(12, 24, 52, 0.92)', primary: '#2563EB', accent: '#EF4444', font: 'Bebas Neue', radius: 12, keywords: ['captain america', 'shield', 'steve rogers'] },
  { id: 'thor-storm', name: 'Thor Stormbreaker', category: 'Superhero & Action', description: 'Asgardian thunder slate, bifrost lightning & storm blue', bg1: '#070E1A', bg2: '#142642', surface: 'rgba(15, 29, 52, 0.9)', primary: '#38BDF8', accent: '#A855F7', font: 'Cinzel', radius: 14, keywords: ['thor', 'asgard', 'lightning', 'mjolnir', 'stormbreaker'] },
  { id: 'hulk-gamma', name: 'Hulk Gamma Core', category: 'Superhero & Action', description: 'Gamma neon green paired with deep indestructible purple', bg1: '#05160C', bg2: '#152B19', surface: 'rgba(12, 34, 20, 0.92)', primary: '#22C55E', accent: '#9333EA', font: 'Anton', radius: 10, keywords: ['hulk', 'gamma', 'smash', 'banner'] },
  { id: 'black-panther', name: 'Wakanda Vibranium', category: 'Superhero & Action', description: 'Obsidian stealth suit, kinetic violet pulse & royal silver', bg1: '#080512', bg2: '#1E113A', surface: 'rgba(18, 12, 36, 0.94)', primary: '#8B5CF6', accent: '#C084FC', font: 'Syncopate', radius: 14, keywords: ['black panther', 'wakanda', 'vibranium', 'tchalla'] },
  { id: 'doctor-strange', name: 'Doctor Strange Mystic', category: 'Superhero & Action', description: 'Sanctum indigo, fiery mandala sparks & time stone emerald', bg1: '#0E091A', bg2: '#2B1321', surface: 'rgba(26, 15, 34, 0.92)', primary: '#F97316', accent: '#10B981', font: 'Cinzel', radius: 16, keywords: ['doctor strange', 'mystic', 'multiverse', 'sanctum'] },
  { id: 'batman-gotham', name: 'Batman Gotham Noir', category: 'Superhero & Action', description: 'Stealth bat-cave obsidian, signal amber & rain-slick slate', bg1: '#05060A', bg2: '#12151E', surface: 'rgba(16, 19, 28, 0.95)', primary: '#FACC15', accent: '#64748B', font: 'Oswald', radius: 8, keywords: ['batman', 'gotham', 'dark knight', 'bruce wayne'] },
  { id: 'superman-metro', name: 'Superman Metropolis', category: 'Superhero & Action', description: 'Solar fortress blue, cape crimson & dawn gold', bg1: '#061229', bg2: '#102C60', surface: 'rgba(14, 30, 68, 0.92)', primary: '#2563EB', accent: '#EF4444', font: 'Montserrat', radius: 14, keywords: ['superman', 'krypton', 'metropolis'] },
  { id: 'deadpool-chaos', name: 'Deadpool Katana', category: 'Superhero & Action', description: 'Mercenary crimson red, tactical charcoal & steel silver', bg1: '#140608', bg2: '#2C0A0F', surface: 'rgba(28, 11, 15, 0.94)', primary: '#DC2626', accent: '#F8FAFC', font: 'Bangers', radius: 10, keywords: ['deadpool', 'wolverine', 'xmen'] },
  { id: 'venom-symbiote', name: 'Venom Symbiote', category: 'Superhero & Action', description: 'Pitch black liquid carbon & stark white symbiote contrast', bg1: '#030305', bg2: '#11131A', surface: 'rgba(15, 17, 24, 0.96)', primary: '#E2E8F0', accent: '#22D3EE', font: 'Black Ops One', radius: 12, keywords: ['venom', 'symbiote', 'carnage'] },
  { id: 'flash-speed', name: 'Flash Speedforce', category: 'Superhero & Action', description: 'Scarlet speedster red & kinetic lightning gold', bg1: '#1D0609', bg2: '#450B11', surface: 'rgba(36, 11, 16, 0.92)', primary: '#EF4444', accent: '#FDE047', font: 'Faster One', radius: 16, keywords: ['flash', 'speedforce', 'barry allen'] },
  { id: 'thanos-infinity', name: 'Infinity Gauntlet', category: 'Superhero & Action', description: 'Titan cosmic violet, sovereign gold & space stone blue', bg1: '#120824', bg2: '#2B1248', surface: 'rgba(28, 14, 52, 0.92)', primary: '#F59E0B', accent: '#A855F7', font: 'Unbounded', radius: 14, keywords: ['thanos', 'infinity', 'avengers', 'marvel'] },
  { id: 'aquaman-atlantis', name: 'Atlantis Trident', category: 'Superhero & Action', description: 'Deep ocean teal, coral emerald & royal trident gold', bg1: '#041A1C', bg2: '#0B3B3C', surface: 'rgba(9, 44, 46, 0.92)', primary: '#14B8A6', accent: '#F59E0B', font: 'Righteous', radius: 16, keywords: ['aquaman', 'atlantis', 'trident'] },

  // Nature & Organic / Tree Themes (14)
  { id: 'tree-canopy', name: 'Ancient Tree Canopy', category: 'Nature & Organic', description: 'Deep woodland moss, sunlit leaf emerald & warm bark timber', bg1: '#06150E', bg2: '#113321', surface: 'rgba(14, 38, 25, 0.92)', primary: '#22C55E', accent: '#A3E635', font: 'Outfit', radius: 18, keywords: ['tree', 'trees', 'forest', 'wood', 'leaf', 'leaves', 'plant', 'botanical', 'eco', 'maram'] },
  { id: 'emerald-rainforest', name: 'Emerald Rainforest', category: 'Nature & Organic', description: 'Lush tropical fern green, mist teal & dewdrop highlights', bg1: '#041B14', bg2: '#0A3B2C', surface: 'rgba(8, 42, 31, 0.92)', primary: '#10B981', accent: '#2DD4BF', font: 'Plus Jakarta Sans', radius: 16, keywords: ['rainforest', 'jungle', 'tropical', 'nature'] },
  { id: 'sakura-grove', name: 'Sakura Tree Blossom', category: 'Nature & Organic', description: 'Spring cherry blossom pink over twilight indigo bark', bg1: '#1B0D18', bg2: '#3B1932', surface: 'rgba(38, 18, 34, 0.9)', primary: '#F472B6', accent: '#FBBF24', font: 'Cormorant Garamond', radius: 20, keywords: ['sakura', 'cherry blossom', 'flower', 'spring'] },
  { id: 'bamboo-zen', name: 'Bamboo Zen Garden', category: 'Nature & Organic', description: 'Calm sage bamboo stalks, stone pebble & tranquil moss', bg1: '#0E1712', bg2: '#1F2F23', surface: 'rgba(24, 38, 28, 0.92)', primary: '#84CC16', accent: '#34D399', font: 'Quicksand', radius: 18, keywords: ['bamboo', 'zen', 'spa', 'meditation', 'calm'] },
  { id: 'autumn-oak', name: 'Autumn Maple Oak', category: 'Nature & Organic', description: 'Crisp fallen oak amber, maple crimson & warm cedar', bg1: '#1A0D07', bg2: '#3D1D0D', surface: 'rgba(42, 22, 12, 0.92)', primary: '#F97316', accent: '#EAB308', font: 'Lora', radius: 14, keywords: ['autumn', 'maple', 'oak', 'fall', 'cedar'] },
  { id: 'pine-alpine', name: 'Alpine Pine Ridge', category: 'Nature & Organic', description: 'Evergreen pine needles, crisp glacier air & slate stone', bg1: '#081517', bg2: '#132D30', surface: 'rgba(15, 34, 38, 0.92)', primary: '#2DD4BF', accent: '#10B981', font: 'DM Sans', radius: 14, keywords: ['pine', 'alpine', 'mountain', 'evergreen'] },
  { id: 'olive-grove', name: 'Mediterranean Olive', category: 'Nature & Organic', description: 'Warm sunlit limestone cream & organic olive leaf green', bg1: '#F4F5EF', bg2: '#E4E8D8', surface: '#FFFFFF', primary: '#4D7C0F', accent: '#65A30D', text: '#1A2E05', muted: '#4B5563', radius: 16, light: true, keywords: ['olive', 'organic light', 'natural', 'farm'] },
  { id: 'desert-canyon', name: 'Sahara Sandstone', category: 'Nature & Organic', description: 'Sun-baked terracotta dune, canyon clay & horizon gold', bg1: '#1C100B', bg2: '#3E2116', surface: 'rgba(45, 25, 17, 0.92)', primary: '#EA580C', accent: '#F59E0B', font: 'Space Grotesk', radius: 14, keywords: ['desert', 'sand', 'canyon', 'sahara'] },
  { id: 'coral-reef', name: 'Ocean Coral Reef', category: 'Nature & Organic', description: 'Turquoise lagoon water paired with living reef coral', bg1: '#041C24', bg2: '#093947', surface: 'rgba(10, 44, 56, 0.9)', primary: '#06B6D4', accent: '#FB7185', font: 'Poppins', radius: 18, keywords: ['coral', 'reef', 'ocean', 'lagoon', 'sea'] },
  { id: 'waterfall-mist', name: 'Waterfall Cascade', category: 'Nature & Organic', description: 'Cool waterfall aqua spray, wet slate rock & fern mint', bg1: '#06181F', bg2: '#0F333F', surface: 'rgba(12, 40, 49, 0.88)', primary: '#38BDF8', accent: '#34D399', glass: true, radius: 18, keywords: ['waterfall', 'river', 'stream', 'water'] },
  { id: 'lavender-meadow', name: 'Lavender Valley', category: 'Nature & Organic', description: 'Fragrant twilight lavender fields & soft sage mist', bg1: '#140F26', bg2: '#2B204A', surface: 'rgba(34, 26, 62, 0.9)', primary: '#A78BFA', accent: '#34D399', font: 'Nunito', radius: 18, keywords: ['lavender', 'meadow', 'valley', 'botanic'] },
  { id: 'banyan-roots', name: 'Sacred Banyan Roots', category: 'Nature & Organic', description: 'Earth brown bark, dense canopy green & golden sunbeams', bg1: '#0A170D', bg2: '#1C301B', surface: 'rgba(22, 38, 22, 0.94)', primary: '#16A34A', accent: '#FBBF24', font: 'Merriweather', radius: 14, keywords: ['banyan', 'roots', 'nature green'] },
  { id: 'monsoon-petrichor', name: 'Monsoon Rainstorm', category: 'Nature & Organic', description: 'Deep raincloud slate, thunder teal & fresh leaf green', bg1: '#09111A', bg2: '#162636', surface: 'rgba(18, 30, 44, 0.92)', primary: '#0EA5E9', accent: '#22C55E', font: 'Inter', radius: 14, keywords: ['rain', 'monsoon', 'cloud', 'storm'] },
  { id: 'sunflower-field', name: 'Sunflower Harvest', category: 'Nature & Organic', description: 'Warm meadow espresso & bright radiant sunflower gold', bg1: '#1A1407', bg2: '#362A0D', surface: 'rgba(42, 32, 12, 0.92)', primary: '#EAB308', accent: '#84CC16', font: 'Fredoka', radius: 18, keywords: ['sunflower', 'harvest', 'yellow flower'] },

  // Glassmorphism (18)
  { id: 'glass-aurora', name: 'Glassmorphism Aurora', category: 'Glassmorphism', description: 'Frosted translucent panels floating over vivid northern lights', bg1: '#090E24', bg2: '#172554', surface: 'rgba(255, 255, 255, 0.08)', primary: '#38BDF8', accent: '#8B5CF6', glass: true, radius: 22, keywords: ['glassmorphism', 'glass', 'frosted', 'blur', 'translucent', 'acrylic', 'aurora'] },
  { id: 'glass-arctic', name: 'Arctic Crystal Glass', category: 'Glassmorphism', description: 'Crisp glacier ice frosted glass with sapphire frost glow', bg1: '#061529', bg2: '#0E3156', surface: 'rgba(224, 242, 254, 0.1)', primary: '#38BDF8', accent: '#22D3EE', glass: true, radius: 24, keywords: ['arctic', 'ice glass', 'crystal'] },
  { id: 'glass-obsidian', name: 'Obsidian Smoked Glass', category: 'Glassmorphism', description: 'Dark smoked polycarbonate layers with razor-thin highlights', bg1: '#05070D', bg2: '#111827', surface: 'rgba(255, 255, 255, 0.06)', primary: '#A855F7', accent: '#EC4899', glass: true, radius: 20, keywords: ['smoked glass', 'dark glass', 'obsidian glass'] },
  { id: 'glass-emerald', name: 'Emerald Mist Glass', category: 'Glassmorphism', description: 'Translucent bio-glass panels over deep forest cyan', bg1: '#041A16', bg2: '#0B3A32', surface: 'rgba(167, 243, 208, 0.08)', primary: '#10B981', accent: '#2DD4BF', glass: true, radius: 22, keywords: ['green glass', 'emerald glass'] },
  { id: 'glass-rose', name: 'Rose Quartz Acrylic', category: 'Glassmorphism', description: 'Soft magenta velvet backdrop with luminous frosted quartz', bg1: '#1C0A1E', bg2: '#3B1242', surface: 'rgba(251, 207, 232, 0.09)', primary: '#F472B6', accent: '#C084FC', glass: true, radius: 24, keywords: ['rose glass', 'pink glass'] },
  { id: 'glass-solar', name: 'Solar Amber Glass', category: 'Glassmorphism', description: 'Warm amber glassmorphic tiles over obsidian dusk', bg1: '#1A0D07', bg2: '#3D190C', surface: 'rgba(254, 243, 199, 0.08)', primary: '#F59E0B', accent: '#F43F5E', glass: true, radius: 20, keywords: ['amber glass', 'orange glass'] },
  { id: 'glass-light-frost', name: 'Light Frost Air', category: 'Glassmorphism', description: 'Apple-style bright frosted acrylic cards on pastel sky', bg1: '#E0EAFF', bg2: '#F5E8FF', surface: 'rgba(255, 255, 255, 0.65)', primary: '#4F46E5', accent: '#0EA5E9', text: '#0F172A', muted: '#475569', glass: true, light: true, radius: 22, keywords: ['light glass', 'white glass', 'apple glass', 'visionos'] },
  { id: 'glass-midnight', name: 'Midnight Indigo Glass', category: 'Glassmorphism', description: 'Deep cobalt frosted panes with electric cyan rims', bg1: '#070B1E', bg2: '#1B1954', surface: 'rgba(129, 140, 248, 0.1)', primary: '#6366F1', accent: '#22D3EE', glass: true, radius: 20, keywords: ['indigo glass', 'blue glass'] },
  { id: 'glass-holo', name: 'Prism Holo Glass', category: 'Glassmorphism', description: 'Iridescent prism glass edges with cyan & fuchsia sheen', bg1: '#0B091D', bg2: '#1F1642', surface: 'rgba(255, 255, 255, 0.09)', primary: '#22D3EE', accent: '#EC4899', glass: true, radius: 22, keywords: ['holo glass', 'prism', 'iridescent'] },
  { id: 'glass-copper', name: 'Smoked Copper Glass', category: 'Glassmorphism', description: 'Warm bronze glass panels over espresso slate', bg1: '#120C0A', bg2: '#291B14', surface: 'rgba(253, 186, 116, 0.08)', primary: '#FB923C', accent: '#FBBF24', glass: true, radius: 18, keywords: ['copper glass', 'bronze glass'] },
  { id: 'glass-mint-cloud', name: 'Mint Cloud Frost', category: 'Glassmorphism', description: 'Airy mint-tinted bright glass UI for wellness & health', bg1: '#DCFCE7', bg2: '#E0F2FE', surface: 'rgba(255, 255, 255, 0.72)', primary: '#059669', accent: '#0284C7', text: '#064E3B', muted: '#475569', glass: true, light: true, radius: 24, keywords: ['mint glass', 'wellness glass'] },
  { id: 'glass-ruby', name: 'Ruby Crystal Glass', category: 'Glassmorphism', description: 'Deep ruby crimson glassmorphic cards with crisp rim light', bg1: '#1B070D', bg2: '#42101F', surface: 'rgba(254, 205, 211, 0.09)', primary: '#F43F5E', accent: '#FB7185', glass: true, radius: 20, keywords: ['ruby glass', 'red glass'] },
  { id: 'glass-vision-spatial', name: 'VisionOS Spatial Glass', category: 'Glassmorphism', description: 'Spatial computing frosted glass panes with subtle specular rim', bg1: '#0A0F1F', bg2: '#1C2947', surface: 'rgba(255, 255, 255, 0.13)', primary: '#38BDF8', accent: '#E2E8F0', glass: true, radius: 28, keywords: ['visionos', 'spatial', 'apple glass', 'frosted'] },
  { id: 'glass-liquid-neon', name: 'Liquid Neon Glass', category: 'Glassmorphism', description: 'Electric magenta-cyan liquid glass blur over dark carbon', bg1: '#070617', bg2: '#1D0F3A', surface: 'rgba(255, 255, 255, 0.08)', primary: '#E879F9', accent: '#22D3EE', glass: true, radius: 24, keywords: ['liquid glass', 'neon glass', 'cyber glass'] },
  { id: 'glass-cyber-aqua', name: 'Cyber Aqua Bento Glass', category: 'Glassmorphism', description: 'Crisp aqua frosted bento cards with glowing teal borders', bg1: '#03131A', bg2: '#092B38', surface: 'rgba(34, 211, 238, 0.09)', primary: '#06B6D4', accent: '#34D399', glass: true, radius: 20, keywords: ['aqua glass', 'bento glass', 'teal frost'] },
  { id: 'glass-titanium', name: 'Smoked Titanium Glass', category: 'Glassmorphism', description: 'Metallic dark titanium translucency with ice-blue focus highlights', bg1: '#08090D', bg2: '#181C26', surface: 'rgba(226, 232, 240, 0.08)', primary: '#94A3B8', accent: '#38BDF8', glass: true, radius: 18, keywords: ['titanium', 'metallic glass', 'pro glass'] },
  { id: 'glass-sakura', name: 'Sakura Blossom Frost', category: 'Glassmorphism', description: 'Translucent cherry blossom blush glass on soft lavender sky', bg1: '#FCE7F3', bg2: '#EDE9FE', surface: 'rgba(255, 255, 255, 0.68)', primary: '#DB2777', accent: '#8B5CF6', text: '#1E1B4B', muted: '#475569', glass: true, light: true, radius: 26, keywords: ['sakura glass', 'pink frost', 'pastel glass'] },
  { id: 'glass-biolume', name: 'Biolume Ocean Glass', category: 'Glassmorphism', description: 'Abyssal ocean sapphire with bioluminescent cyan glass panels', bg1: '#020B18', bg2: '#072242', surface: 'rgba(56, 189, 248, 0.09)', primary: '#0EA5E9', accent: '#818CF8', glass: true, radius: 24, keywords: ['ocean glass', 'biolume', 'deep frost'] },

  // Cyber & Neon (14)
  { id: 'cyberpunk-2077', name: 'Cyberpunk Night City', category: 'Cyber & Neon', description: 'Acid cyber yellow, hot neon magenta & dark chrome streets', bg1: '#090612', bg2: '#1F0C2E', surface: 'rgba(20, 12, 38, 0.94)', primary: '#FACC15', accent: '#EC4899', font: 'Chakra Petch', radius: 6, keywords: ['cyberpunk', 'night city', 'cyber', 'futuristic'] },
  { id: 'matrix-code', name: 'Matrix Digital Rain', category: 'Cyber & Neon', description: 'Terminal phosphor emerald green over pitch black void', bg1: '#020804', bg2: '#071F0E', surface: 'rgba(5, 24, 10, 0.94)', primary: '#22C55E', accent: '#4ADE80', font: 'JetBrains Mono', radius: 6, keywords: ['matrix', 'hacker', 'terminal', 'code rain'] },
  { id: 'synthwave-84', name: 'Synthwave 1984 Grid', category: 'Cyber & Neon', description: 'Retro vapor sunset magenta, laser violet & horizon orange', bg1: '#120624', bg2: '#340F4A', surface: 'rgba(28, 10, 52, 0.9)', primary: '#F43F5E', accent: '#22D3EE', font: 'Audiowide', radius: 12, keywords: ['synthwave', 'vaporwave', 'retro', '80s', 'outrun'] },
  { id: 'tron-grid', name: 'Tron Laser Grid', category: 'Cyber & Neon', description: 'Electric lightcycle cyan circuits over deep black obsidian', bg1: '#030812', bg2: '#08182E', surface: 'rgba(6, 20, 38, 0.95)', primary: '#06B6D4', accent: '#38BDF8', font: 'Orbitron', radius: 4, keywords: ['tron', 'laser', 'circuit', 'grid'] },
  { id: 'neon-tokyo', name: 'Neon Tokyo Midnight', category: 'Cyber & Neon', description: 'Shinjuku rain neon pink, electric cyan & asphalt indigo', bg1: '#080A1A', bg2: '#1A1336', surface: 'rgba(18, 15, 42, 0.92)', primary: '#EC4899', accent: '#22D3EE', font: 'Space Grotesk', radius: 14, keywords: ['tokyo', 'anime neon', 'shinjuku'] },
  { id: 'ultraviolet-pulse', name: 'Ultraviolet Pulse', category: 'Cyber & Neon', description: 'High-energy UV violet paired with bright neon mint', bg1: '#0A051A', bg2: '#230F4F', surface: 'rgba(22, 12, 52, 0.92)', primary: '#8B5CF6', accent: '#34D399', font: 'Unbounded', radius: 16, keywords: ['ultraviolet', 'uv', 'violet neon'] },
  { id: 'acid-lime', name: 'Acid Lime Glitch', category: 'Cyber & Neon', description: 'Brutal electric chartreuse neon over matte carbon black', bg1: '#070907', bg2: '#141B10', surface: 'rgba(18, 24, 15, 0.95)', primary: '#A3E635', accent: '#22D3EE', font: 'Syne', radius: 8, keywords: ['acid', 'lime', 'chartreuse', 'glitch'] },
  { id: 'plasma-crimson', name: 'Plasma Overdrive', category: 'Cyber & Neon', description: 'Voltaic crimson laser & plasma violet arcs', bg1: '#12040B', bg2: '#2E091E', surface: 'rgba(30, 8, 22, 0.94)', primary: '#F43F5E', accent: '#A855F7', font: 'Exo 2', radius: 12, keywords: ['plasma', 'overdrive', 'red neon'] },
  { id: 'quantum-cyan', name: 'Quantum Flux', category: 'Cyber & Neon', description: 'Deep space navy & bioluminescent teal waves', bg1: '#040B1A', bg2: '#0B2340', surface: 'rgba(9, 28, 52, 0.9)', primary: '#22D3EE', accent: '#3B82F6', font: 'Michroma', radius: 14, keywords: ['quantum', 'flux', 'ai dark'] },
  { id: 'disco-chrome', name: 'Hyper Chrome Neon', category: 'Cyber & Neon', description: 'Metallic dark chrome & candy neon coral accents', bg1: '#0B0B10', bg2: '#1E1E2B', surface: 'rgba(26, 26, 38, 0.92)', primary: '#FB7185', accent: '#818CF8', font: 'Righteous', radius: 18, keywords: ['chrome', 'disco'] },
  { id: 'cyber-ice', name: 'Subzero Cryo Neon', category: 'Cyber & Neon', description: 'Freezing arctic cobalt & electric sky neon', bg1: '#030E1A', bg2: '#0A2540', surface: 'rgba(8, 30, 54, 0.92)', primary: '#38BDF8', accent: '#A5F3FC', font: 'Electrolize', radius: 10, keywords: ['cryo', 'ice neon', 'subzero'] },
  { id: 'arcade-8bit', name: 'Arcade 8-Bit Glow', category: 'Cyber & Neon', description: 'Classic arcade cabinet violet, coin gold & laser pink', bg1: '#0B071C', bg2: '#201148', surface: 'rgba(24, 14, 52, 0.94)', primary: '#FACC15', accent: '#F472B6', font: 'Press Start 2P', radius: 4, keywords: ['arcade', '8bit', 'pixel', 'retro game'] },
  { id: 'cobalt-spark', name: 'Cobalt Arc Spark', category: 'Cyber & Neon', description: 'High-voltage electric blue over deep midnight obsidian', bg1: '#040817', bg2: '#0E1C47', surface: 'rgba(11, 22, 54, 0.94)', primary: '#3B82F6', accent: '#06B6D4', font: 'Rajdhani', radius: 12, keywords: ['cobalt', 'electric blue'] },
  { id: 'vapor-sunset', name: 'Vaporwave Palm', category: 'Cyber & Neon', description: 'Dreamy magenta haze, cyan grid & warm peach neon', bg1: '#180B29', bg2: '#3B154A', surface: 'rgba(42, 16, 56, 0.9)', primary: '#F472B6', accent: '#22D3EE', font: 'Monoton', radius: 16, keywords: ['vapor', 'palm'] },

  // Luxury & Gold (12)
  { id: 'obsidian-gold', name: 'Obsidian & 24K Gold', category: 'Luxury & Gold', description: 'Ultra-matte black obsidian & brushed sovereign gold', bg1: '#070709', bg2: '#161412', surface: 'rgba(22, 20, 18, 0.95)', primary: '#F59E0B', accent: '#FDE047', font: 'Cinzel', radius: 10, keywords: ['gold', 'luxury', '24k', 'vip', 'premium', 'royal'] },
  { id: 'champagne-atelier', name: 'Champagne Atelier', category: 'Luxury & Gold', description: 'Warm ivory champagne silk & rose-brass accents', bg1: '#FAF7F2', bg2: '#EFE8DC', surface: '#FFFFFF', primary: '#B45309', accent: '#92400E', text: '#1C1917', muted: '#78716C', light: true, font: 'Cormorant Garamond', radius: 12, keywords: ['champagne', 'ivory', 'fashion luxury'] },
  { id: 'emerald-sovereign', name: 'Emerald Sovereign', category: 'Luxury & Gold', description: 'Imperial jewelry-box emerald paired with champagne gold', bg1: '#04140F', bg2: '#0B2E23', surface: 'rgba(10, 36, 28, 0.94)', primary: '#10B981', accent: '#FBBF24', font: 'Playfair Display', radius: 12, keywords: ['emerald gold', 'jewelry', 'sovereign'] },
  { id: 'velvet-burgundy', name: 'Velvet Burgundy Wine', category: 'Luxury & Gold', description: 'Rich vintage Bordeaux velvet & warm antique brass', bg1: '#17070B', bg2: '#380E1A', surface: 'rgba(42, 12, 22, 0.94)', primary: '#E11D48', accent: '#FBBF24', font: 'Bodoni Moda', radius: 12, keywords: ['burgundy', 'wine', 'velvet', 'bordeaux'] },
  { id: 'rose-gold', name: 'Rose Gold Boutique', category: 'Luxury & Gold', description: 'Blush rose gold highlights over warm charcoal cocoa', bg1: '#171014', bg2: '#2B1D24', surface: 'rgba(34, 23, 29, 0.92)', primary: '#FB7185', accent: '#FDBA74', font: 'Playfair Display', radius: 18, keywords: ['rose gold', 'boutique', 'beauty', 'jewelry'] },
  { id: 'platinum-noir', name: 'Platinum Noir Club', category: 'Luxury & Gold', description: 'Sleek brushed titanium silver on deep obsidian black', bg1: '#050608', bg2: '#13161C', surface: 'rgba(20, 23, 30, 0.95)', primary: '#E2E8F0', accent: '#94A3B8', font: 'Plus Jakarta Sans', radius: 10, keywords: ['platinum', 'silver', 'noir', 'black card'] },
  { id: 'carrara-marble', name: 'Carrara Marble Palace', category: 'Luxury & Gold', description: 'Crisp Italian white marble canvas with gold trim', bg1: '#F8FAFC', bg2: '#E2E8F0', surface: '#FFFFFF', primary: '#D97706', accent: '#0F172A', text: '#0F172A', muted: '#64748B', light: true, font: 'DM Serif Display', radius: 10, keywords: ['marble', 'palace', 'white gold'] },
  { id: 'sapphire-crown', name: 'Sapphire Crown', category: 'Luxury & Gold', description: 'Deep royal sapphire velvet & bright celestial diamond', bg1: '#050B21', bg2: '#0F1E54', surface: 'rgba(13, 26, 68, 0.92)', primary: '#3B82F6', accent: '#FACC15', font: 'Cinzel', radius: 12, keywords: ['sapphire', 'crown', 'royal blue'] },
  { id: 'amber-cognac', name: 'Cognac Lounge', category: 'Luxury & Gold', description: 'Aged oak leather brown, warm cognac & brass glow', bg1: '#140C07', bg2: '#2D1A10', surface: 'rgba(36, 21, 14, 0.94)', primary: '#D97706', accent: '#F59E0B', font: 'Libre Baskerville', radius: 12, keywords: ['cognac', 'leather', 'lounge', 'whiskey'] },
  { id: 'diamond-frost', name: 'Diamond Atelier', category: 'Luxury & Gold', description: 'Pure glacier silver & icy crystal violet shimmer', bg1: '#0C0F1D', bg2: '#1B223D', surface: 'rgba(255, 255, 255, 0.08)', primary: '#E0F2FE', accent: '#C084FC', glass: true, font: 'Cormorant Garamond', radius: 16, keywords: ['diamond', 'crystal luxury'] },
  { id: 'onyx-brass', name: 'Onyx & Brass Watch', category: 'Luxury & Gold', description: 'Swiss horology matte onyx dial & precision brass', bg1: '#08090B', bg2: '#15171C', surface: 'rgba(21, 23, 28, 0.96)', primary: '#CA8A04', accent: '#EAB308', font: 'Montserrat', radius: 8, keywords: ['watch', 'onyx', 'brass', 'horology'] },
  { id: 'pearl-silk', name: 'Pearl Silk Editorial', category: 'Luxury & Gold', description: 'Soft warm pearl cream & brushed champagne accents', bg1: '#FDFBF7', bg2: '#F5EFE6', surface: '#FFFFFF', primary: '#9A3412', accent: '#D97706', text: '#1C1917', muted: '#57534E', light: true, font: 'Fraunces', radius: 16, keywords: ['pearl', 'silk'] },

  // Tamil & Cultural (12)
  { id: 'tamil-kanjeevaram', name: 'Kanjeevaram Silk', category: 'Tamil & Cultural', description: 'Rich Kanjeevaram silk magenta & pure temple zari gold', bg1: '#210712', bg2: '#4A1026', surface: 'rgba(54, 13, 29, 0.92)', primary: '#E11D48', accent: '#FACC15', font: 'Noto Sans Tamil', radius: 14, keywords: ['tamil', 'kanjeevaram', 'silk', 'saree', 'wedding', 'தமிழ்'] },
  { id: 'chola-bronze', name: 'Chola Temple Bronze', category: 'Tamil & Cultural', description: 'Thanjavur heritage stone, sacred bronze & deep vermilion', bg1: '#171009', bg2: '#332211', surface: 'rgba(40, 26, 14, 0.94)', primary: '#D97706', accent: '#EF4444', font: 'Noto Serif Tamil', radius: 12, keywords: ['chola', 'temple', 'thanjavur', 'heritage', 'bronze'] },
  { id: 'marina-sunrise', name: 'Marina Beach Dawn', category: 'Tamil & Cultural', description: 'Chennai Bay of Bengal sunrise amber & ocean turquoise', bg1: '#071726', bg2: '#12334D', surface: 'rgba(13, 38, 58, 0.9)', primary: '#F97316', accent: '#22D3EE', font: 'Catamaran', radius: 16, keywords: ['chennai', 'marina', 'sunrise', 'beach'] },
  { id: 'madurai-jasmine', name: 'Madurai Malligai', category: 'Tamil & Cultural', description: 'Crisp jasmine ivory & vibrant temple kumkum crimson', bg1: '#FFFDF7', bg2: '#FEF3C7', surface: '#FFFFFF', primary: '#BE123C', accent: '#D97706', text: '#1C1917', muted: '#57534E', light: true, font: 'Hind Madurai', radius: 16, keywords: ['madurai', 'malligai', 'jasmine'] },
  { id: 'nilgiri-tea', name: 'Nilgiri Tea Mist', category: 'Tamil & Cultural', description: 'Ooty misty mountain emerald green & cool morning fog', bg1: '#061A14', bg2: '#10382B', surface: 'rgba(12, 42, 32, 0.9)', primary: '#10B981', accent: '#A7F3D0', font: 'Mukta Malar', radius: 16, keywords: ['nilgiri', 'ooty', 'tea', 'hills'] },
  { id: 'chettinad-tile', name: 'Chettinad Heritage Tile', category: 'Tamil & Cultural', description: 'Athangudi terracotta red, cobalt indigo & lime cream', bg1: '#1C0D0B', bg2: '#3B1B17', surface: 'rgba(44, 21, 18, 0.92)', primary: '#EA580C', accent: '#3B82F6', font: 'Anek Tamil', radius: 10, keywords: ['chettinad', 'athangudi', 'terracotta'] },
  { id: 'pongal-harvest', name: 'Pongal Harvest Sun', category: 'Tamil & Cultural', description: 'Golden sugarcane turmeric yellow & lush paddy green', bg1: '#171506', bg2: '#332C0C', surface: 'rgba(38, 34, 10, 0.92)', primary: '#EAB308', accent: '#22C55E', font: 'Baloo Thambi 2', radius: 18, keywords: ['pongal', 'harvest', 'turmeric', 'festival'] },
  { id: 'cauvery-delta', name: 'Cauvery Delta Lush', category: 'Tamil & Cultural', description: 'Fertile delta river cyan & deep paddy emerald', bg1: '#051916', bg2: '#0B3630', surface: 'rgba(9, 41, 37, 0.92)', primary: '#14B8A6', accent: '#4ADE80', font: 'Tiro Tamil', radius: 16, keywords: ['cauvery', 'delta', 'river'] },
  { id: 'thirukkural-scroll', name: 'Thirukkural Palm Scroll', category: 'Tamil & Cultural', description: 'Aged palm-leaf parchment & classic scholar ink', bg1: '#F7F1E1', bg2: '#EDE0C4', surface: '#FFFDF7', primary: '#92400E', accent: '#B91C1C', text: '#292524', muted: '#57534E', light: true, font: 'Tiro Tamil', radius: 10, keywords: ['thirukkural', 'scroll', 'poetry', 'classic tamil'] },
  { id: 'kollywood-neon', name: 'Chennai Neon Cinema', category: 'Tamil & Cultural', description: 'Electric cinema marquee amber, crimson & midnight slate', bg1: '#090914', bg2: '#1C1433', surface: 'rgba(20, 16, 40, 0.94)', primary: '#F59E0B', accent: '#EF4444', font: 'Kavivanar', radius: 14, keywords: ['cinema', 'kollywood', 'movie', 'poster'] },
  { id: 'kanyakumari-trisea', name: 'Kanyakumari Tri-Sea', category: 'Tamil & Cultural', description: 'Deep ocean sapphire meets golden horizon glow', bg1: '#051224', bg2: '#0F2B4C', surface: 'rgba(11, 31, 56, 0.9)', primary: '#0EA5E9', accent: '#F59E0B', font: 'Arima', radius: 16, keywords: ['kanyakumari', 'trisea', 'sunset sea'] },
  { id: 'tamil-tech-dark', name: 'Tamil Tech SaaS', category: 'Tamil & Cultural', description: 'Modern Tamil typography with sleek violet & cyan SaaS UI', bg1: '#070B18', bg2: '#141B38', surface: 'rgba(16, 22, 46, 0.92)', primary: '#7C3AED', accent: '#22D3EE', font: 'Noto Sans Tamil', radius: 14, keywords: ['tamil saas', 'tamil app', 'tamil ui'] },

  // Minimal & Editorial (14)
  { id: 'swiss-minimal', name: 'Swiss Grid Editorial', category: 'Minimal & Editorial', description: 'Clean alabaster gallery grid, stark ink & international red', bg1: '#F8FAFC', bg2: '#EEF2F6', surface: '#FFFFFF', primary: '#0F172A', accent: '#EF4444', text: '#0F172A', muted: '#64748B', light: true, font: 'Inter', radius: 8, keywords: ['swiss', 'minimal', 'white', 'clean', 'light'] },
  { id: 'neo-brutalist', name: 'Neo-Brutalist Acid', category: 'Minimal & Editorial', description: 'Stark high-contrast ink borders & punchy acid yellow blocks', bg1: '#FEF08A', bg2: '#FDE047', surface: '#FFFFFF', primary: '#000000', accent: '#F97316', text: '#000000', muted: '#334155', light: true, font: 'Space Grotesk', radius: 2, keywords: ['brutalist', 'neo-brutalist', 'bold', 'yellow'] },
  { id: 'monochrome-ink', name: 'Monochrome Obsidian', category: 'Minimal & Editorial', description: 'Pure grayscale contrast with crisp alabaster typography', bg1: '#09090B', bg2: '#18181B', surface: '#121216', primary: '#FFFFFF', accent: '#A1A1AA', font: 'DM Sans', radius: 10, keywords: ['monochrome', 'bw', 'black and white', 'grayscale'] },
  { id: 'warm-paper', name: 'Warm Paper Journal', category: 'Minimal & Editorial', description: 'Soft reading-friendly oatmeal paper & deep espresso ink', bg1: '#FBF8F3', bg2: '#F3ECE1', surface: '#FFFFFF', primary: '#292524', accent: '#EA580C', text: '#1C1917', muted: '#78716C', light: true, font: 'Lora', radius: 12, keywords: ['paper', 'journal', 'blog', 'reading', 'editorial'] },
  { id: 'nord-arctic', name: 'Nord Polar Slate', category: 'Minimal & Editorial', description: 'Scandinavian cool frost blue & calm slate matte surfaces', bg1: '#1E2430', bg2: '#2E3440', surface: '#3B4252', primary: '#88C0D0', accent: '#81A1C1', font: 'Inter', radius: 10, keywords: ['nord', 'slate', 'scandinavian'] },
  { id: 'bauhaus-primary', name: 'Bauhaus Primary Studio', category: 'Minimal & Editorial', description: 'Modernist off-white canvas with geometric red, blue & yellow', bg1: '#F5F5F0', bg2: '#EAEAE2', surface: '#FFFFFF', primary: '#DC2626', accent: '#2563EB', text: '#111827', muted: '#4B5563', light: true, font: 'Jost', radius: 4, keywords: ['bauhaus', 'geometric', 'poster'] },
  { id: 'porcelain-sage', name: 'Porcelain Studio', category: 'Minimal & Editorial', description: 'Airy clean porcelain white with subtle teal-gray accents', bg1: '#FFFFFF', bg2: '#F1F5F9', surface: '#F8FAFC', primary: '#0F766E', accent: '#0284C7', text: '#0F172A', muted: '#64748B', light: true, font: 'Plus Jakarta Sans', radius: 14, keywords: ['porcelain', 'clean light', 'saas light'] },
  { id: 'graphite-pro', name: 'Graphite Pro Workspace', category: 'Minimal & Editorial', description: 'Neutral calibrated dark gray for photo & code tools', bg1: '#121316', bg2: '#1C1E24', surface: '#23262E', primary: '#3B82F6', accent: '#60A5FA', font: 'Inter', radius: 10, keywords: ['graphite', 'pro', 'ide', 'tool'] },
  { id: 'neumorph-dark', name: 'Neumorphism Tactile Dark', category: 'Minimal & Editorial', description: 'Soft extruded dark surfaces with gentle highlights', bg1: '#1A202C', bg2: '#232B3B', surface: '#1E2534', primary: '#6366F1', accent: '#22D3EE', neu: true, font: 'Outfit', radius: 18, keywords: ['neumorphism', 'soft ui', 'extruded'] },
  { id: 'neumorph-light', name: 'Neumorphism Clay Light', category: 'Minimal & Editorial', description: 'Soft tactile porcelain clay buttons & raised cards', bg1: '#E6EAF2', bg2: '#DDE3EE', surface: '#E6EAF2', primary: '#4F46E5', accent: '#0EA5E9', text: '#1E293B', muted: '#64748B', neu: true, light: true, font: 'Nunito', radius: 20, keywords: ['light neumorphism', 'claymorphism', 'clay'] },
  { id: 'magazine-vogue', name: 'Atelier Fashion Mag', category: 'Minimal & Editorial', description: 'High-fashion serif display on stark gallery cream', bg1: '#FAF9F6', bg2: '#F0ECE6', surface: '#FFFFFF', primary: '#18181B', accent: '#BE123C', text: '#09090B', muted: '#52525B', light: true, font: 'Playfair Display', radius: 4, keywords: ['magazine', 'vogue', 'fashion'] },
  { id: 'tokyo-ink', name: 'Kyoto Minimal Ink', category: 'Minimal & Editorial', description: 'Wabi-sabi charcoal stone & vermilion seal stamp', bg1: '#141413', bg2: '#22211E', surface: '#1C1B19', primary: '#EF4444', accent: '#F59E0B', font: 'Outfit', radius: 8, keywords: ['kyoto', 'wabi sabi', 'japanese'] },
  { id: 'linear-midnight', name: 'Linear Precision Dark', category: 'Minimal & Editorial', description: 'Ultra-crisp 1px hairlines, deep indigo & razor typography', bg1: '#08090F', bg2: '#111424', surface: 'rgba(18, 21, 36, 0.9)', primary: '#6366F1', accent: '#8B5CF6', font: 'Inter', radius: 12, keywords: ['linear', 'vercel', 'saas dark'] },
  { id: 'stripe-gradient', name: 'Fintech Aura Mesh', category: 'Minimal & Editorial', description: 'Crisp fintech slate & electric indigo-cyan gradient CTAs', bg1: '#0A2540', bg2: '#14375C', surface: 'rgba(16, 42, 72, 0.92)', primary: '#635BFF', accent: '#00D4B6', font: 'Plus Jakarta Sans', radius: 14, keywords: ['stripe', 'fintech', 'payments'] },

  // Gaming & Sci-Fi (14)
  { id: 'valorant-tac', name: 'Valorant Tactical Red', category: 'Gaming & Sci-Fi', description: 'Esports tactical crimson, sharp corners & dark slate', bg1: '#0F141C', bg2: '#1C2533', surface: 'rgba(22, 29, 41, 0.95)', primary: '#FF4655', accent: '#22D3EE', font: 'Tungsten', radius: 4, keywords: ['valorant', 'esports', 'fps', 'gaming'] },
  { id: 'starfield-orbit', name: 'Starfield Deep Orbit', category: 'Gaming & Sci-Fi', description: 'NASA-punk deep space navy & constellation amber stripes', bg1: '#070B16', bg2: '#131D36', surface: 'rgba(16, 24, 46, 0.92)', primary: '#F59E0B', accent: '#38BDF8', font: 'Space Grotesk', radius: 10, keywords: ['starfield', 'space', 'nasa', 'scifi', 'sci-fi'] },
  { id: 'dune-arrakis', name: 'Dune Arrakis Spice', category: 'Gaming & Sci-Fi', description: 'Spice melange orange, deep desert night & Fremen eyes blue', bg1: '#140C06', bg2: '#331D0C', surface: 'rgba(38, 22, 10, 0.92)', primary: '#EA580C', accent: '#38BDF8', font: 'Cinzel', radius: 10, keywords: ['dune', 'arrakis', 'desert scifi'] },
  { id: 'elden-grace', name: 'Elden Golden Grace', category: 'Gaming & Sci-Fi', description: 'Dark tarnished slate illuminated by Erdtree gold', bg1: '#0B0B09', bg2: '#1D1A12', surface: 'rgba(24, 21, 14, 0.94)', primary: '#EAB308', accent: '#F59E0B', font: 'Cinzel', radius: 8, keywords: ['elden', 'fantasy', 'rpg', 'medieval'] },
  { id: 'zelda-hyrule', name: 'Hyrule Ancient Zonai', category: 'Gaming & Sci-Fi', description: 'Sheikah cyan tech runes paired with royal tunic emerald', bg1: '#071417', bg2: '#102C30', surface: 'rgba(13, 36, 40, 0.92)', primary: '#10B981', accent: '#22D3EE', font: 'Outfit', radius: 14, keywords: ['zelda', 'hyrule', 'adventure'] },
  { id: 'minecraft-block', name: 'Voxel Emerald Craft', category: 'Gaming & Sci-Fi', description: 'Crisp block-grid grass green & diamond sky blue', bg1: '#0E1710', bg2: '#1B2D1F', surface: 'rgba(24, 40, 28, 0.95)', primary: '#22C55E', accent: '#38BDF8', font: 'Silkscreen', radius: 2, keywords: ['minecraft', 'voxel', 'block'] },
  { id: 'halo-unsc', name: 'Spartan UNSC Visor', category: 'Gaming & Sci-Fi', description: 'Military olive titanium & gold visor HUD telemetry', bg1: '#0A100D', bg2: '#18241D', surface: 'rgba(20, 30, 24, 0.94)', primary: '#F59E0B', accent: '#10B981', font: 'Rajdhani', radius: 6, keywords: ['halo', 'spartan', 'hud'] },
  { id: 'doom-hellfire', name: 'Hellfire Argent', category: 'Gaming & Sci-Fi', description: 'Molten volcanic magma red & forge steel charcoal', bg1: '#140505', bg2: '#330A0A', surface: 'rgba(34, 9, 9, 0.95)', primary: '#EF4444', accent: '#F97316', font: 'Black Ops One', radius: 6, keywords: ['doom', 'lava', 'fire', 'magma', 'volcano'] },
  { id: 'portal-aperture', name: 'Aperture Test Lab', category: 'Gaming & Sci-Fi', description: 'Sterile clean white lab panels with portal cyan & orange', bg1: '#F1F5F9', bg2: '#E2E8F0', surface: '#FFFFFF', primary: '#0EA5E9', accent: '#F97316', text: '#0F172A', muted: '#475569', light: true, font: 'Space Grotesk', radius: 8, keywords: ['portal', 'lab', 'science'] },
  { id: 'avatar-pandora', name: 'Pandora Biolume', category: 'Gaming & Sci-Fi', description: 'Glowing bioluminescent cyan flora in midnight rainforest', bg1: '#040B1A', bg2: '#0B243D', surface: 'rgba(8, 28, 48, 0.88)', primary: '#22D3EE', accent: '#C084FC', glass: true, font: 'Outfit', radius: 20, keywords: ['avatar', 'pandora', 'bioluminescent', 'glowing forest'] },
  { id: 'masseffect-n7', name: 'Normandy N7 Spec', category: 'Gaming & Sci-Fi', description: 'Carbon alloy slate with iconic N7 red stripe & hologram blue', bg1: '#090C12', bg2: '#161C28', surface: 'rgba(20, 25, 36, 0.94)', primary: '#EF4444', accent: '#38BDF8', font: 'Exo 2', radius: 8, keywords: ['mass effect', 'n7', 'starship'] },
  { id: 'pokemon-arcade', name: 'PokeDex Scarlet', category: 'Gaming & Sci-Fi', description: 'Bright Pokeball crimson, electric Pikachu gold & crisp screen', bg1: '#1C090D', bg2: '#3B111A', surface: 'rgba(38, 14, 21, 0.92)', primary: '#EF4444', accent: '#FACC15', font: 'Fredoka', radius: 18, keywords: ['pokemon', 'pokedex', 'pikachu'] },
  { id: 'gta-vice', name: 'Vice City Miami', category: 'Gaming & Sci-Fi', description: 'Tropical neon sunset pink, ocean palm cyan & twilight', bg1: '#140924', bg2: '#2D144D', surface: 'rgba(32, 14, 54, 0.9)', primary: '#EC4899', accent: '#22D3EE', font: 'Pacifico', radius: 16, keywords: ['vice city', 'gta', 'miami'] },
  { id: 'destiny-orbit', name: 'Guardian Light', category: 'Gaming & Sci-Fi', description: 'Minimal celestial white & golden solar super energy', bg1: '#0C111E', bg2: '#19223B', surface: 'rgba(22, 30, 52, 0.9)', primary: '#FBBF24', accent: '#38BDF8', font: 'Montserrat', radius: 12, keywords: ['destiny', 'guardian'] },

  // Pastel & Soft (13)
  { id: 'pastel-candy', name: 'Pastel Cotton Candy', category: 'Pastel & Soft', description: 'Soft dreamy lavender, baby sky blue & strawberry cream', bg1: '#1F1B33', bg2: '#2E254B', surface: 'rgba(46, 38, 74, 0.9)', primary: '#DDD6FE', accent: '#FBCFE8', font: 'Quicksand', radius: 22, keywords: ['pastel', 'candy', 'cute', 'soft'] },
  { id: 'barbie-dream', name: 'Barbie Dreamhouse', category: 'Pastel & Soft', description: 'Glossy hot bubblegum pink, pastel rose & playful white', bg1: '#3B0827', bg2: '#70124A', surface: 'rgba(84, 16, 56, 0.9)', primary: '#EC4899', accent: '#F9A8D4', font: 'Pacifico', radius: 24, keywords: ['barbie', 'hot pink', 'dreamhouse', 'pink'] },
  { id: 'matcha-cream', name: 'Matcha Latte Cream', category: 'Pastel & Soft', description: 'Creamy oat milk white & calming ceremonial matcha green', bg1: '#F4F8F0', bg2: '#E4EEDB', surface: '#FFFFFF', primary: '#4D7C0F', accent: '#84CC16', text: '#1A2E05', muted: '#4D7C0F', light: true, font: 'Nunito', radius: 20, keywords: ['matcha', 'latte', 'cafe', 'tea light'] },
  { id: 'peach-sorbet', name: 'Peach Sorbet Glow', category: 'Pastel & Soft', description: 'Warm summer peach cream & soft tangerine accents', bg1: '#FFF5F0', bg2: '#FFE5D9', surface: '#FFFFFF', primary: '#F97316', accent: '#FB7185', text: '#431407', muted: '#9A3412', light: true, font: 'Fredoka', radius: 22, keywords: ['peach', 'sorbet', 'apricot'] },
  { id: 'baby-sky', name: 'Cloud Nine Sky', category: 'Pastel & Soft', description: 'Weightless cloud white & serene pastel sky blue', bg1: '#F0F9FF', bg2: '#E0F2FE', surface: '#FFFFFF', primary: '#0284C7', accent: '#38BDF8', text: '#0C4A6E', muted: '#475569', light: true, font: 'Quicksand', radius: 22, keywords: ['cloud', 'sky', 'baby blue'] },
  { id: 'strawberry-milk', name: 'Strawberry Milkshake', category: 'Pastel & Soft', description: 'Sweet blush berry cream & soft cherry rose CTA', bg1: '#FFF1F5', bg2: '#FFE4EC', surface: '#FFFFFF', primary: '#E11D48', accent: '#F472B6', text: '#4C0519', muted: '#9F1239', light: true, font: 'Comfortaa', radius: 24, keywords: ['strawberry', 'bakery', 'sweet'] },
  { id: 'mint-macaron', name: 'Paris Mint Macaron', category: 'Pastel & Soft', description: 'Delicate French patisserie mint & soft lavender', bg1: '#ECFDF5', bg2: '#D1FAE5', surface: '#FFFFFF', primary: '#059669', accent: '#8B5CF6', text: '#064E3B', muted: '#475569', light: true, font: 'Poppins', radius: 20, keywords: ['macaron', 'mint light', 'paris'] },
  { id: 'lilac-breeze', name: 'Lilac Dream Cloud', category: 'Pastel & Soft', description: 'Airy pastel violet mist & gentle blueberry accents', bg1: '#F5F3FF', bg2: '#EDE9FE', surface: '#FFFFFF', primary: '#7C3AED', accent: '#3B82F6', text: '#2E1065', muted: '#5B21B6', light: true, font: 'DM Sans', radius: 22, keywords: ['lilac', 'pastel purple', 'violet light'] },
  { id: 'buttercream-sun', name: 'Buttercream Morning', category: 'Pastel & Soft', description: 'Warm bakery vanilla cream & golden honey amber', bg1: '#FEFCE8', bg2: '#FEF9C3', surface: '#FFFFFF', primary: '#CA8A04', accent: '#F59E0B', text: '#422006', muted: '#854D0E', light: true, font: 'Varela Round', radius: 20, keywords: ['buttercream', 'honey', 'vanilla'] },
  { id: 'pistachio-soft', name: 'Pistachio Gelato', category: 'Pastel & Soft', description: 'Cool pastel pistachio & soft almond milk surfaces', bg1: '#F3FAF1', bg2: '#E1F2DC', surface: '#FFFFFF', primary: '#15803D', accent: '#84CC16', text: '#14532D', muted: '#3F6212', light: true, font: 'Quicksand', radius: 20, keywords: ['pistachio', 'gelato', 'ice cream'] },
  { id: 'aurora-pastel', name: 'Pastel Aurora Night', category: 'Pastel & Soft', description: 'Gentle twilight indigo illuminated by pastel mint & rose', bg1: '#17152B', bg2: '#272347', surface: 'rgba(42, 38, 76, 0.88)', primary: '#93C5FD', accent: '#F9A8D4', font: 'Outfit', radius: 20, keywords: ['pastel dark', 'soft night'] },
  { id: 'lavender-milk', name: 'Ube Taro Latte', category: 'Pastel & Soft', description: 'Soft creamy taro violet & pastel cream cards', bg1: '#1E162B', bg2: '#33244B', surface: 'rgba(48, 34, 72, 0.9)', primary: '#C084FC', accent: '#FDE68A', font: 'Fredoka', radius: 20, keywords: ['ube', 'taro', 'purple soft'] },
  { id: 'sunrise-pastel', name: 'Morning Dawn Blush', category: 'Pastel & Soft', description: 'Soft coral sunrise gradient with crisp white glass', bg1: '#FFE4E6', bg2: '#FEF3C7', surface: 'rgba(255, 255, 255, 0.78)', primary: '#E11D48', accent: '#F59E0B', text: '#1E293B', muted: '#64748B', light: true, glass: true, font: 'Plus Jakarta Sans', radius: 22, keywords: ['morning', 'dawn', 'blush'] },

  // Additional Bonus Specialized Themes to exceed 110 total (10+)
  { id: 'harry-potter', name: 'Hogwarts Arcane Gold', category: 'Luxury & Gold', description: 'Midnight wizard velvet, Gryffindor crimson & golden snitch', bg1: '#0F0B16', bg2: '#241829', surface: 'rgba(30, 21, 36, 0.94)', primary: '#D97706', accent: '#B91C1C', font: 'Cinzel', radius: 12, keywords: ['harry potter', 'hogwarts', 'magic', 'wizard'] },
  { id: 'netflix-cinema', name: 'Crimson Stream Theater', category: 'Cyber & Neon', description: 'Theater pitch black backdrop with bold streaming scarlet', bg1: '#09090B', bg2: '#180B0D', surface: 'rgba(24, 24, 27, 0.95)', primary: '#E50914', accent: '#F43F5E', font: 'Bebas Neue', radius: 8, keywords: ['netflix', 'streaming', 'movies', 'cinema dark'] },
  { id: 'spotify-sound', name: 'Sonic Pulse Green', category: 'Cyber & Neon', description: 'Deep studio charcoal with vibrant audio waveform green', bg1: '#0A0D0B', bg2: '#121F16', surface: 'rgba(20, 28, 22, 0.94)', primary: '#1DB954', accent: '#34D399', font: 'Circular', radius: 16, keywords: ['spotify', 'music', 'podcast', 'audio'] },
  { id: 'medical-clinic', name: 'MediCare Clean Teal', category: 'Minimal & Editorial', description: 'Trustworthy clinical white, calm medical teal & clarity', bg1: '#F0FDFA', bg2: '#E0F2FE', surface: '#FFFFFF', primary: '#0D9488', accent: '#0284C7', text: '#0F172A', muted: '#475569', light: true, font: 'Plus Jakarta Sans', radius: 16, keywords: ['medical', 'hospital', 'doctor', 'health', 'clinic'] },
  { id: 'education-campus', name: 'Campus Indigo Academy', category: 'Minimal & Editorial', description: 'Bright academic cobalt, warm notebook cream & clear focus', bg1: '#F8FAFC', bg2: '#EEF2FF', surface: '#FFFFFF', primary: '#4F46E5', accent: '#0EA5E9', text: '#0F172A', muted: '#475569', light: true, font: 'Outfit', radius: 14, keywords: ['school', 'college', 'education', 'learning', 'course'] },
  { id: 'crypto-web3', name: 'Web3 DeFi Vault', category: 'Cyber & Neon', description: 'Obsidian DeFi terminal with laser cyan & mint yield', bg1: '#060914', bg2: '#0F1733', surface: 'rgba(13, 21, 46, 0.92)', primary: '#06B6D4', accent: '#10B981', font: 'Space Grotesk', radius: 14, keywords: ['crypto', 'web3', 'defi', 'blockchain', 'bitcoin'] },
  { id: 'coffee-roast', name: 'Espresso Coffee Roastery', category: 'Nature & Organic', description: 'Roasted espresso bean brown, steamed oat crema & copper', bg1: '#140C08', bg2: '#2B1911', surface: 'rgba(38, 23, 15, 0.94)', primary: '#D97706', accent: '#FDBA74', font: 'Lora', radius: 14, keywords: ['coffee', 'espresso', 'roastery', 'cafe dark'] },
  { id: 'fitness-gym', name: 'Kinetic Gym Volt', category: 'Gaming & Sci-Fi', description: 'High-adrenaline carbon black & electric volt lime energy', bg1: '#090B0A', bg2: '#141B15', surface: 'rgba(18, 24, 20, 0.94)', primary: '#84CC16', accent: '#F97316', font: 'Anton', radius: 10, keywords: ['gym', 'fitness', 'workout', 'sports', 'nike'] },
  { id: 'travel-atlas', name: 'Wanderlust Atlas', category: 'Nature & Organic', description: 'Skyline azure blue, compass sunset coral & clean cards', bg1: '#071526', bg2: '#102C4A', surface: 'rgba(13, 35, 60, 0.9)', primary: '#0EA5E9', accent: '#F97316', font: 'Montserrat', radius: 18, keywords: ['travel', 'flight', 'hotel', 'booking', 'vacation'] },
  { id: 'foodie-zomato', name: 'Gourmet Crimson Kitchen', category: 'Nature & Organic', description: 'Appetizing chili red, saffron amber & crisp menu cards', bg1: '#18090B', bg2: '#331116', surface: 'rgba(38, 14, 18, 0.94)', primary: '#EF4444', accent: '#F59E0B', font: 'Poppins', radius: 16, keywords: ['food', 'restaurant', 'zomato', 'swiggy', 'pizza', 'menu'] },
];

export const THEME_CATALOG: ThemePreset[] = THEME_SEEDS.map((s) => ({
  id: s.id,
  name: s.name,
  category: s.category,
  description: s.description,
  bg1: s.bg1,
  bg2: s.bg2,
  surface: s.surface,
  primary: s.primary,
  accent: s.accent,
  text: s.text || '#F8FAFC',
  muted: s.muted || '#CBD5E1',
  border: s.light ? 'rgba(15, 23, 42, 0.12)' : 'rgba(255, 255, 255, 0.14)',
  borderRadius: s.radius ?? 14,
  fontFamily: s.font || 'Plus Jakarta Sans',
  glassmorphism: Boolean(s.glass),
  neumorphism: Boolean(s.neu),
  glowColor: s.glass || s.category === 'Cyber & Neon' || s.category === 'Superhero & Action' ? s.accent : undefined,
  isLight: Boolean(s.light),
  frameGradient: `linear-gradient(155deg, ${s.bg1} 0%, ${s.bg2} 58%, ${s.bg1} 100%)`,
  buttonGradient: `linear-gradient(90deg, ${s.primary} 0%, ${s.accent} 100%)`,
  keywords: s.keywords || [],
}));

// =========================================================================
// CUSTOM THEMES & CUSTOM COLORS PERSISTENCE (localStorage)
// =========================================================================
const CUSTOM_THEMES_KEY = 'designx_custom_themes_v1';
const CUSTOM_COLORS_KEY = 'designx_custom_colors_v1';

export function loadSavedCustomThemes(): ThemePreset[] {
  try {
    const raw = localStorage.getItem(CUSTOM_THEMES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomTheme(theme: ThemePreset): ThemePreset[] {
  const existing = loadSavedCustomThemes().filter((t) => t.id !== theme.id);
  const next = [theme, ...existing].slice(0, 60);
  try {
    localStorage.setItem(CUSTOM_THEMES_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

export function deleteCustomTheme(id: string): ThemePreset[] {
  const next = loadSavedCustomThemes().filter((t) => t.id !== id);
  try {
    localStorage.setItem(CUSTOM_THEMES_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function loadSavedCustomColors(): SavedCustomColor[] {
  try {
    const raw = localStorage.getItem(CUSTOM_COLORS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomColor(color: SavedCustomColor): SavedCustomColor[] {
  const existing = loadSavedCustomColors().filter(
    (c) => c.value.toLowerCase() !== color.value.toLowerCase()
  );
  const next = [color, ...existing].slice(0, 120);
  try {
    localStorage.setItem(CUSTOM_COLORS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function deleteCustomColor(id: string): SavedCustomColor[] {
  const next = loadSavedCustomColors().filter((c) => c.id !== id);
  try {
    localStorage.setItem(CUSTOM_COLORS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

// =========================================================================
// DYNAMIC PROMPT → THEME RESOLVER & PAGE STYLER
// =========================================================================
export function resolveThemeFromPrompt(prompt: string): ThemePreset | null {
  const q = (prompt || '').toLowerCase().trim();
  if (!q) return null;

  const customList = loadSavedCustomThemes();
  const allThemes = [...customList, ...THEME_CATALOG];

  // 1. Exact ID or full name match
  const exact = allThemes.find(
    (t) => t.id.toLowerCase() === q || t.name.toLowerCase() === q
  );
  if (exact) return exact;

  // 2. Keyword & partial matching (prioritize longest keyword match so "spiderman" wins before generic)
  let best: ThemePreset | null = null;
  let bestScore = 0;
  for (const t of allThemes) {
    let score = 0;
    if (q.includes(t.id.replace(/-/g, ' ')) || q.includes(t.id)) score += 10;
    if (q.includes(t.name.toLowerCase())) score += 12;
    for (const kw of t.keywords || []) {
      const k = kw.toLowerCase();
      if (q.includes(k)) {
        score += 4 + k.length * 0.25;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      best = t;
    }
  }
  if (best && bestScore >= 4) return best;

  return null;
}

export function buildDeterministicThemeFromPrompt(prompt: string): ThemePreset {
  const matched = resolveThemeFromPrompt(prompt);
  if (matched) return matched;

  const q = (prompt || 'Custom AI Theme').trim();
  const lower = q.toLowerCase();
  const isLight = /light|white|clean|minimal|paper|ivory|snow/.test(lower);
  const isGlass = /glass|frost|blur|acrylic|transparent/.test(lower);

  const hash = Array.from(lower).reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) >>> 0, 7);
  const hues = [
    ['#EF4444', '#3B82F6'],
    ['#22C55E', '#10B981'],
    ['#8B5CF6', '#22D3EE'],
    ['#F59E0B', '#EC4899'],
    ['#0EA5E9', '#6366F1'],
    ['#EC4899', '#FACC15'],
  ];
  const [primary, accent] = hues[hash % hues.length];
  const bg1 = isLight ? '#F8FAFC' : '#080C18';
  const bg2 = isLight ? '#E2E8F0' : '#141D38';
  const surface = isGlass
    ? isLight
      ? 'rgba(255,255,255,0.68)'
      : 'rgba(255,255,255,0.08)'
    : isLight
      ? '#FFFFFF'
      : 'rgba(17, 24, 46, 0.92)';

  const cleanName = q
    .replace(/\b(theme|style|design|create|make|generate|in|for|ui|website)\b/gi, '')
    .trim()
    .slice(0, 28) || 'AI Custom Theme';

  return {
    id: `ai_${hash.toString(36)}`,
    name: cleanName.replace(/\b\w/g, (c) => c.toUpperCase()),
    category: isGlass ? 'Glassmorphism' : 'Custom',
    description: `Custom generated aesthetic for "${q}"`,
    bg1,
    bg2,
    surface,
    primary,
    accent,
    text: isLight ? '#0F172A' : '#F8FAFC',
    muted: isLight ? '#475569' : '#CBD5E1',
    border: isLight ? 'rgba(15,23,42,0.12)' : 'rgba(255,255,255,0.16)',
    borderRadius: isGlass ? 20 : 14,
    fontFamily: 'Plus Jakarta Sans',
    glassmorphism: isGlass,
    isLight,
    frameGradient: `linear-gradient(155deg, ${bg1} 0%, ${bg2} 58%, ${bg1} 100%)`,
    buttonGradient: `linear-gradient(90deg, ${primary} 0%, ${accent} 100%)`,
  };
}

export function applyThemePresetToFrame(frame: DesignFrame, theme: ThemePreset): DesignFrame {
  ensureGoogleFontLoaded(theme.fontFamily);
  const frameGrad =
    theme.frameGradient ||
    `linear-gradient(155deg, ${theme.bg1} 0%, ${theme.bg2} 58%, ${theme.bg1} 100%)`;
  const btnGrad =
    theme.buttonGradient || `linear-gradient(90deg, ${theme.primary} 0%, ${theme.accent} 100%)`;

  const nextElements: DesignElement[] = frame.elements.map((el) => {
    const nextStyle = { ...el.style, corners: { ...el.style.corners } };
    nextStyle.fontFamily = theme.fontFamily || nextStyle.fontFamily;

    if (el.type === 'button' || el.type === 'pill') {
      nextStyle.fillType = 'linear-gradient';
      nextStyle.gradient = btnGrad;
      nextStyle.backgroundColor = theme.primary;
      nextStyle.color = '#FFFFFF';
      nextStyle.borderColor = theme.accent;
      if (!nextStyle.useIndividualRadius) {
        nextStyle.borderRadius = theme.borderRadius;
      }
      if (theme.glowColor) {
        nextStyle.shadow = `0 0 22px ${theme.glowColor}55`;
      }
    } else if (
      el.type === 'card' ||
      el.type === 'pricing-card' ||
      el.type === 'product-card' ||
      el.type === 'profile-card' ||
      el.type === 'modal' ||
      el.type === 'container' ||
      el.type === 'form' ||
      el.type === 'chart' ||
      el.type === 'table'
    ) {
      nextStyle.fillType = 'solid';
      nextStyle.backgroundColor = theme.surface;
      nextStyle.borderColor = theme.border;
      nextStyle.color = theme.text;
      if (theme.glassmorphism) {
        nextStyle.glassmorphism = true;
        nextStyle.backdropBlur = 16;
      } else {
        nextStyle.glassmorphism = false;
      }
      if (theme.neumorphism) {
        nextStyle.neumorphism = true;
      }
      if (!nextStyle.useIndividualRadius) {
        nextStyle.borderRadius = theme.borderRadius;
      }
    } else if (el.type === 'navbar' || el.type === 'header' || el.type === 'footer' || el.type === 'sidebar') {
      nextStyle.fillType = 'solid';
      nextStyle.backgroundColor = theme.surface;
      nextStyle.borderColor = theme.border;
      nextStyle.color = theme.text;
      if (theme.glassmorphism) {
        nextStyle.glassmorphism = true;
        nextStyle.backdropBlur = 14;
      }
    } else if (el.type === 'input' || el.type === 'password' || el.type === 'searchbar' || el.type === 'dropdown') {
      nextStyle.fillType = 'solid';
      nextStyle.backgroundColor = theme.isLight ? '#FFFFFF' : 'rgba(6, 10, 22, 0.85)';
      nextStyle.borderColor = theme.border;
      nextStyle.color = theme.text;
    } else if (el.type === 'text') {
      nextStyle.color = el.style.fontSize >= 16 ? theme.text : theme.muted;
      if (theme.glowColor && el.style.fontSize >= 20) {
        nextStyle.textGlowColor = theme.glowColor;
        nextStyle.textGlowIntensity = 10;
      }
    } else {
      nextStyle.color = theme.text;
      if (el.style.fillType === 'solid') {
        nextStyle.backgroundColor = theme.primary;
      } else if (el.style.fillType === 'linear-gradient') {
        nextStyle.gradient = btnGrad;
      }
    }

    return {
      ...el,
      style: nextStyle,
    };
  });

  return {
    ...frame,
    backgroundType: 'gradient',
    backgroundColor: theme.bg1,
    gradient: frameGrad,
    elements: nextElements,
  };
}

export function applyThemePresetToPage(
  page: DesignPage,
  theme: ThemePreset,
  targetFrameId?: string | null
): DesignPage {
  return {
    ...page,
    frames: page.frames.map((f) =>
      !targetFrameId || f.id === targetFrameId ? applyThemePresetToFrame(f, theme) : f
    ),
  };
}

// =========================================================================
// 110+ SOCIAL MEDIA & PLATFORM SVG ICONS CATALOG
// =========================================================================
interface CompactIconSeed {
  id: string;
  name: string;
  cat: SocialMediaIconEntry['category'];
  color: string;
  path: string;
  vb?: string;
}

const SOCIAL_ICON_SEEDS: CompactIconSeed[] = [
  // Social (24)
  { id: 'instagram', name: 'Instagram', cat: 'Social', color: '#E4405F', path: 'M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5zm5 5a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm0 2a3 3 0 1 1 0 6 3 3 0 0 1 0-6zm5.5-2.5a1 1 0 1 0 0 2 1 1 0 0 0 0-2z' },
  { id: 'x-twitter', name: 'X / Twitter', cat: 'Social', color: '#FFFFFF', path: 'M4 4l11.7 16H20L8.3 4H4zm0 16l6.5-7.4M20 4l-6.5 7.4' },
  { id: 'facebook', name: 'Facebook', cat: 'Social', color: '#1877F2', path: 'M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z' },
  { id: 'youtube', name: 'YouTube', cat: 'Social', color: '#FF0000', path: 'M22.5 6.8a2.8 2.8 0 0 0-2-2C18.8 4.3 12 4.3 12 4.3s-6.8 0-8.5.5a2.8 2.8 0 0 0-2 2C1 8.5 1 12 1 12s0 3.5.5 5.2a2.8 2.8 0 0 0 2 2c1.7.5 8.5.5 8.5.5s6.8 0 8.5-.5a2.8 2.8 0 0 0 2-2c.5-1.7.5-5.2.5-5.2s0-3.5-.5-5.2zM9.8 15.2V8.8L15.6 12l-5.8 3.2z' },
  { id: 'linkedin', name: 'LinkedIn', cat: 'Social', color: '#0A66C2', path: 'M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6zM2 9h4v12H2zM4 6a2 2 0 1 0 0-4 2 2 0 0 0 0 4z' },
  { id: 'tiktok', name: 'TikTok', cat: 'Social', color: '#25F4EE', path: 'M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5' },
  { id: 'threads', name: 'Threads', cat: 'Social', color: '#F8FAFC', path: 'M12 22c5.5 0 10-4.5 10-10S17.5 2 12 2 2 6.5 2 12s4.5 10 10 10zm3.5-8.5c0 2.2-1.6 3.5-3.8 3.5-2.3 0-4-1.5-4-4s1.7-4 4-4c1.8 0 3.2 1 3.5 2.5' },
  { id: 'snapchat', name: 'Snapchat', cat: 'Social', color: '#FFFC00', path: 'M12 3c-3 0-5 2.2-5 5.2v2.3c-1.2.4-2 .9-2 1.7 0 .7.8 1.2 1.6 1.5-.4 1.6-1.8 2.7-3.6 3.3.8.8 2.3 1.2 4 1.3.7 1 2 1.7 5 1.7s4.3-.7 5-1.7c1.7-.1 3.2-.5 4-1.3-1.8-.6-3.2-1.7-3.6-3.3.8-.3 1.6-.8 1.6-1.5 0-.8-.8-1.3-2-1.7V8.2C17 5.2 15 3 12 3z' },
  { id: 'pinterest', name: 'Pinterest', cat: 'Social', color: '#E60023', path: 'M12 2a10 10 0 0 0-3.6 19.3c-.1-.8-.1-2 .1-2.9l1.2-5s-.3-.6-.3-1.5c0-1.4.8-2.5 1.9-2.5.9 0 1.3.7 1.3 1.5 0 .9-.6 2.3-.9 3.5-.3 1 .5 1.9 1.5 1.9 1.9 0 3.3-2 3.3-4.8 0-2.5-1.8-4.3-4.4-4.3-3 0-4.8 2.3-4.8 4.6 0 .9.3 1.9.8 2.4' },
  { id: 'reddit', name: 'Reddit', cat: 'Social', color: '#FF4500', path: 'M12 22c5.5 0 10-4.5 10-10S17.5 2 12 2 2 6.5 2 12s4.5 10 10 10zm-3-9a1.2 1.2 0 1 1 0-2.4 1.2 1.2 0 0 1 0 2.4zm6 0a1.2 1.2 0 1 1 0-2.4 1.2 1.2 0 0 1 0 2.4zm-5.5 3c.7.7 1.6 1 2.5 1s1.8-.3 2.5-1' },
  { id: 'bluesky', name: 'Bluesky', cat: 'Social', color: '#0085FF', path: 'M12 10.8c-1.8-3.4-5.4-6-7.5-4.3-2 1.6-1.4 5.9.5 7.4 1.4 1.1 3.7.8 5-.2-1.6 1.2-3.5 3.6-1.8 5.6 1.6 1.8 3.3-.6 3.8-2.6.5 2 2.2 4.4 3.8 2.6 1.7-2-.2-4.4-1.8-5.6 1.3 1 3.6 1.3 5 .2 1.9-1.5 2.5-5.8.5-7.4-2.1-1.7-5.7.9-7.5 4.3z' },
  { id: 'mastodon', name: 'Mastodon', cat: 'Social', color: '#6364FF', path: 'M21 10.5c0-4.3-2.8-5.6-2.8-5.6C16.8 4.2 14.4 4 12 4s-4.8.2-6.2.9c0 0-2.8 1.3-2.8 5.6v3.7c0 3.7 2.5 5.4 6.5 5.7 1.8.1 3.5-.1 4.8-.5v-2c-1.3.3-2.7.5-4 .4-2.4-.1-3-.9-3-2v-1.2h9.5c2.2 0 4.2-1.5 4.2-4.1z' },
  { id: 'tumblr', name: 'Tumblr', cat: 'Social', color: '#36465D', path: 'M14 20h3v-3h-2.5c-.8 0-1.5-.6-1.5-1.5V11h4V8h-4V4h-3c0 2.3-1.4 4-3.5 4V11H9v5c0 2.4 1.8 4 5 4z' },
  { id: 'quora', name: 'Quora', cat: 'Social', color: '#B92B27', path: 'M12 3a8.5 8.5 0 1 0 5.3 15.1L20 21l2-2-2.7-2.7A8.5 8.5 0 0 0 12 3zm0 4a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9z' },
  { id: 'medium', name: 'Medium', cat: 'Social', color: '#FFFFFF', path: 'M4 12a4.5 4.5 0 1 1 9 0 4.5 4.5 0 0 1-9 0zm11 0a2.2 4 0 1 1 4.4 0 2.2 4 0 0 1-4.4 0zm5.5 0a.9 3.6 0 1 1 1.8 0 .9 3.6 0 0 1-1.8 0z' },
  { id: 'substack', name: 'Substack', cat: 'Social', color: '#FF6719', path: 'M5 4h14v2.5H5V4zm0 4.5h14V11H5V8.5zm0 4.5h14v8l-7-4-7 4v-8z' },
  { id: 'flickr', name: 'Flickr', cat: 'Social', color: '#FF0084', path: 'M7.5 12a3.5 3.5 0 1 0 0-.1zm9 0a3.5 3.5 0 1 0 0-.1z' },
  { id: 'vk', name: 'VK Social', cat: 'Social', color: '#0077FF', path: 'M3 7h3c.3 4.2 2 6.5 3.5 6.8V7h2.8v3.8c1.5-.2 3-2 3.6-3.8H19c-.5 2.4-2 4.3-3.2 5.1 1.2.7 2.9 2.3 3.5 4.9h-3.2c-.6-2-2-3.5-3.8-3.7V17H11.5C6.5 17 3.7 13.5 3 7z' },
  { id: 'weibo', name: 'Weibo', cat: 'Social', color: '#E6162D', path: 'M10 18c4.4 0 8-2.5 8-5.5S14.4 7 10 7s-8 2.5-8 5.5S5.6 18 10 18zm6-11c1.8 0 3.5 1.2 4 3m-2-5c2.2 0 4 1.5 4.5 3.5' },
  { id: 'clubhouse', name: 'Clubhouse', cat: 'Social', color: '#F2E500', path: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zm-2.5 6.5h5m-5 3h5' },
  { id: 'devto', name: 'DEV.to', cat: 'Social', color: '#F8FAFC', path: 'M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zm3 4v6h1.8c1.2 0 2-.8 2-2v-2c0-1.2-.8-2-2-2H7zm6 0v6h3m-3-3h2' },
  { id: 'hashnode', name: 'Hashnode', cat: 'Social', color: '#2962FF', path: 'M12 2l9 9-9 9-9-9 9-9zm0 6.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z' },
  { id: 'producthunt', name: 'Product Hunt', cat: 'Social', color: '#DA552F', path: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zm-2-6V8h3.5a2.5 2.5 0 0 1 0 5H10' },
  { id: 'rss', name: 'RSS Feed', cat: 'Social', color: '#F97316', path: 'M4 11a9 9 0 0 1 9 9M4 4a16 16 0 0 1 16 16M5 19a1 1 0 1 0 0-2 1 1 0 0 0 0 2z' },

  // Messaging & Comm (16)
  { id: 'whatsapp', name: 'WhatsApp', cat: 'Messaging', color: '#25D366', path: 'M21 11.5a8.5 8.5 0 0 1-12.5 7.5L4 20l1.2-4.2A8.5 8.5 0 1 1 21 11.5zm-11.5-2c.3 1.8 2.2 3.7 4 4l1.2-1 1.8.8-.6 1.5c-.9.5-2.6.2-4.7-1.6-2.1-1.8-2.9-3.6-2.5-4.7l.8-1z' },
  { id: 'telegram', name: 'Telegram', cat: 'Messaging', color: '#26A5E4', path: 'M21 4L3 11.5l6.5 2.2L19 7l-7.2 8.2.2 4.8 3.2-3 4.2 3L21 4z' },
  { id: 'discord', name: 'Discord', cat: 'Messaging', color: '#5865F2', path: 'M18.5 6.5A14 14 0 0 0 15 5.3l-.5 1a13 13 0 0 0-5 0L9 5.3a14 14 0 0 0-3.5 1.2C3.3 9.8 2.7 13 3 16.2a14 14 0 0 0 4.3 2.2l.9-1.5a9 9 0 0 1-1.4-.7l.3-.3a10 10 0 0 0 9.8 0l.3.3a9 9 0 0 1-1.4.7l.9 1.5a14 14 0 0 0 4.3-2.2c.4-3.7-.6-6.9-2.5-9.7zM9.2 14a1.3 1.3 0 1 1 0-2.6 1.3 1.3 0 0 1 0 2.6zm5.6 0a1.3 1.3 0 1 1 0-2.6 1.3 1.3 0 0 1 0 2.6z' },
  { id: 'slack', name: 'Slack', cat: 'Messaging', color: '#E01E5A', path: 'M6 15a2 2 0 1 1-2-2h2v2zm1 0a2 2 0 1 1 4 0v5a2 2 0 1 1-4 0v-5zM9 6a2 2 0 1 1 2-2v2H9zm0 1a2 2 0 1 1 0 4H4a2 2 0 1 1 0-4h5zm9 2a2 2 0 1 1 2 2h-2V9zm-1 0a2 2 0 1 1-4 0V4a2 2 0 1 1 4 0v5zm-2 9a2 2 0 1 1-2 2v-2h2zm0-1a2 2 0 1 1 0-4h5a2 2 0 1 1 0 4h-5z' },
  { id: 'signal', name: 'Signal', cat: 'Messaging', color: '#3A76F0', path: 'M12 3a9 9 0 0 0-7.7 13.7L3 21l4.5-1.2A9 9 0 1 0 12 3z' },
  { id: 'wechat', name: 'WeChat', cat: 'Messaging', color: '#07C160', path: 'M9 4C5 4 2 6.7 2 10c0 1.9 1 3.6 2.6 4.7L4 17l2.5-1.3c.8.2 1.6.3 2.5.3m6.5-5c3.3 0 6 2.2 6 5 0 1.5-.8 2.9-2.1 3.8L20 22l-2-1c-.8.2-1.6.3-2.5.3-3.3 0-6-2.2-6-5s2.7-5.3 6-5.3z' },
  { id: 'line', name: 'LINE App', cat: 'Messaging', color: '#00C300', path: 'M12 4C6.5 4 2 7.6 2 12c0 3.9 3.5 7.2 8.2 7.9.4.1.8.3.9.7l.2 1.4c0 .4.4.6.8.3 3.7-2.2 9.9-6.2 9.9-10.3C22 7.6 17.5 4 12 4z' },
  { id: 'viber', name: 'Viber', cat: 'Messaging', color: '#7360F2', path: 'M12 3c5 0 9 3.6 9 8.2 0 4.5-4 8.1-9 8.1-1 0-2-.2-3-.5L5 21l.9-3.4C4.1 16.1 3 13.8 3 11.2 3 6.6 7 3 12 3zm-2.5 5.5c.3 1.7 2 3.4 3.7 3.7' },
  { id: 'kakaotalk', name: 'KakaoTalk', cat: 'Messaging', color: '#FEE500', path: 'M12 4C6.5 4 2 7.5 2 11.8c0 2.7 1.8 5.1 4.5 6.5l-1.1 3.7 4.2-2.7c.8.1 1.6.2 2.4.2 5.5 0 10-3.5 10-7.7S17.5 4 12 4z' },
  { id: 'zoom', name: 'Zoom Video', cat: 'Messaging', color: '#2D8CFF', path: 'M4 8h9a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2zm11 3l5-3v8l-5-3v-2z' },
  { id: 'google-meet', name: 'Google Meet', cat: 'Messaging', color: '#00AC47', path: 'M4 7h10a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2zm12 3l5-3v10l-5-3v-4z' },
  { id: 'ms-teams', name: 'MS Teams', cat: 'Messaging', color: '#6264A7', path: 'M15 7a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM9 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm-5 3h10v7a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-7zm12 0h4v5a2 2 0 0 1-2 2h-2v-7z' },
  { id: 'skype', name: 'Skype', cat: 'Messaging', color: '#00AFF0', path: 'M19.5 13.5a7.5 7.5 0 1 0-9 6 4 4 0 1 0 6-6 3 3 0 0 0 3 0zm-9.5-3.5c1.5-1 3.5-.5 4 1s-1 2.5-2.5 2.5-2 1-1.5 2 2.5 1 4 .2' },
  { id: 'gmail', name: 'Gmail', cat: 'Messaging', color: '#EA4335', path: 'M4 6h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zm0 2l8 5 8-5' },
  { id: 'messenger', name: 'Messenger', cat: 'Messaging', color: '#0099FF', path: 'M12 3C6.5 3 2 7 2 12c0 2.8 1.4 5.3 3.7 7V22l3.4-1.9c.9.3 1.9.4 2.9.4 5.5 0 10-4 10-8.5S17.5 3 12 3zm-4.5 10.5l3.5-3.8 2.2 2.2 3.3-2.2-3.5 3.8-2.2-2.2-3.3 2.2z' },
  { id: 'intercom', name: 'Intercom', cat: 'Messaging', color: '#286EFA', path: 'M4 5h16a2 2 0 0 1 2 2v11l-4-3H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zm3 4v4m3-5v6m4-6v6m3-5v4' },

  // Dev & Design (24)
  { id: 'github', name: 'GitHub', cat: 'Dev & Design', color: '#FFFFFF', path: 'M9 19c-4.5 1.5-4.5-2.5-6-3m12 6v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V22' },
  { id: 'gitlab', name: 'GitLab', cat: 'Dev & Design', color: '#FC6D26', path: 'M12 21L3 13l2.5-8 3 6.5h7L18.5 5 21 13l-9 8z' },
  { id: 'bitbucket', name: 'Bitbucket', cat: 'Dev & Design', color: '#0052CC', path: 'M3 4h18l-2.5 15h-13L3 4zm6.5 6l1 5h3l1-5h-5z' },
  { id: 'stackoverflow', name: 'Stack Overflow', cat: 'Dev & Design', color: '#F48024', path: 'M6 15v5h12v-5M8 17h8M8.2 13.5l7.8 1.5M9.5 10l7 3M12 6.5l5.5 4.5M15.5 3.5l3.5 6' },
  { id: 'figma', name: 'Figma', cat: 'Dev & Design', color: '#A259FF', path: 'M9 3h6a2.5 2.5 0 0 1 0 5H9V3zm0 5h3.5a2.5 2.5 0 0 1 0 5H9V8zm0 5h3v3.5a2.5 2.5 0 1 1-3-2.5V13zm0-10H6.5a2.5 2.5 0 0 0 0 5H9V3zm0 5H6.5a2.5 2.5 0 0 0 0 5H9V8zm6 2.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z' },
  { id: 'dribbble', name: 'Dribbble', cat: 'Dev & Design', color: '#EA4C89', path: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zm6.5-14A15 15 0 0 1 4 12m4.5-9a22 22 0 0 1 6 17m4.5-6a14 14 0 0 0-12.5 4.5' },
  { id: 'behance', name: 'Behance', cat: 'Dev & Design', color: '#1769FF', path: 'M3 7h5a2.5 2.5 0 0 1 0 5H3V7zm0 5h5.5a2.5 2.5 0 0 1 0 5H3v-5zm12-3h5m-5 4a3 3 0 1 0 6 0 3 3 0 0 0-6 0z' },
  { id: 'codepen', name: 'CodePen', cat: 'Dev & Design', color: '#F8FAFC', path: 'M12 2l9 6v8l-9 6-9-6V8l9-6zm0 0v6m0 8v6M3 8l9 6 9-6M3 16l9-6 9 6' },
  { id: 'vercel', name: 'Vercel', cat: 'Dev & Design', color: '#FFFFFF', path: 'M12 4l9.5 16.5h-19L12 4z' },
  { id: 'netlify', name: 'Netlify', cat: 'Dev & Design', color: '#00C7B7', path: 'M12 2l9 9-9 9-9-9 9-9zm-3 9h6m-3-3v6' },
  { id: 'firebase', name: 'Firebase', cat: 'Dev & Design', color: '#FFCA28', path: 'M5 17L8 4l4 7 4-5 3 11-7 4-7-4z' },
  { id: 'supabase', name: 'Supabase', cat: 'Dev & Design', color: '#3ECF8E', path: 'M13 3L5 14h6l-1 7 9-11h-6l0-7z' },
  { id: 'docker', name: 'Docker', cat: 'Dev & Design', color: '#2496ED', path: 'M3 13h16c-.5 4-3.5 6.5-8 6.5-5 0-8-2.5-8-6.5zm3-3h3v3H6v-3zm4 0h3v3h-3v-3zm4 0h3v3h-3v-3zm-4-3h3v3h-3V7z' },
  { id: 'kubernetes', name: 'Kubernetes', cat: 'Dev & Design', color: '#326CE5', path: 'M12 2l8 4.5v9L12 20l-8-4.5v-9L12 2zm0 5v5m0 0l4.3 2.5M12 12l-4.3 2.5' },
  { id: 'vscode', name: 'VS Code', cat: 'Dev & Design', color: '#007ACC', path: 'M17 3l4 2v14l-4 2L5 10l-2 1.5v-5L5 8l12 11V3z' },
  { id: 'replit', name: 'Replit', cat: 'Dev & Design', color: '#F26207', path: 'M6 4h6v5H6V4zm6 5h6v5h-6V9zm-6 5h6v5H6v-5z' },
  { id: 'canva', name: 'Canva', cat: 'Dev & Design', color: '#00C4CC', path: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zm3-6c-.8 1.2-2 1.8-3.4 1.8-2.3 0-4-1.8-4-4.3 0-2.6 1.7-4.5 4.1-4.5 1.4 0 2.5.6 3.2 1.6' },
  { id: 'adobe', name: 'Adobe CC', cat: 'Dev & Design', color: '#FF0000', path: 'M4 4h6.5L4 20V4zm9.5 0H20v16L13.5 4zM12 11l2.8 7h-2.1l-.9-2.2H9.6L12 11z' },
  { id: 'framer', name: 'Framer', cat: 'Dev & Design', color: '#0055FF', path: 'M5 3h14v6H12L5 3zm0 6h7l7 6H5V9zm0 6h7v6l-7-6z' },
  { id: 'webflow', name: 'Webflow', cat: 'Dev & Design', color: '#4353FF', path: 'M3 7l3.5 10L10 9l3.5 8L18 7h3l-5 10h-3l-2.5-6.5L8 17H5L2 7h1z' },
  { id: 'react', name: 'React.js', cat: 'Dev & Design', color: '#61DAFB', path: 'M12 12a1.5 1.5 0 1 0 0 .1zM12 7c4.5 0 8 2.2 8 5s-3.5 5-8 5-8-2.2-8-5 3.5-5 8-5z' },
  { id: 'typescript', name: 'TypeScript', cat: 'Dev & Design', color: '#3178C6', path: 'M4 4h16v16H4V4zm5 8h4m-2 0v5m4-4c0-1 1-1.5 2-1.5s2 .5 2 1.5c0 1.5-4 1.2-4 3 0 1 .9 1.5 2 1.5s2-.5 2-1.5' },
  { id: 'tailwind', name: 'Tailwind CSS', cat: 'Dev & Design', color: '#38BDF8', path: 'M6 10c1-3 3.5-4 6-3 1.5.6 2.5 2 4 2.5 1.8.6 3.2 0 4-1.5-1 3-3.5 4-6 3-1.5-.6-2.5-2-4-2.5-1.8-.6-3.2 0-4 1.5zm-4 6c1-3 3.5-4 6-3 1.5.6 2.5 2 4 2.5 1.8.6 3.2 0 4-1.5-1 3-3.5 4-6 3-1.5-.6-2.5-2-4-2.5-1.8-.6-3.2 0-4 1.5z' },
  { id: 'kaggle', name: 'Kaggle', cat: 'Dev & Design', color: '#20BEFF', path: 'M7 4v16M16 9l-6 4 6 7' },

  // Media & Music (16)
  { id: 'spotify', name: 'Spotify', cat: 'Media & Music', color: '#1DB954', path: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM7.5 10c3-1 6.5-.8 9.2.6M8.2 13c2.5-.8 5.4-.6 7.6.5M9 15.8c1.9-.5 4-.4 5.8.4' },
  { id: 'apple-music', name: 'Apple Music', cat: 'Media & Music', color: '#FA243C', path: 'M9 17V6l10-2v11M9 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zm10-2a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z' },
  { id: 'soundcloud', name: 'SoundCloud', cat: 'Media & Music', color: '#FF5500', path: 'M3 14v3m3-5v5m3-7v7m3-6v6h6.5a2.5 2.5 0 0 0 0-5h-.5a4 4 0 0 0-6-3z' },
  { id: 'yt-music', name: 'YouTube Music', cat: 'Media & Music', color: '#FF0000', path: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zm-2-12.5l6 3.5-6 3.5v-7z' },
  { id: 'netflix', name: 'Netflix', cat: 'Media & Music', color: '#E50914', path: 'M6 20V4h3l6 12V4h3v16h-3L9 8v12H6z' },
  { id: 'prime-video', name: 'Prime Video', cat: 'Media & Music', color: '#00A8E1', path: 'M4 8h16v8H4V8zm5 12c2.5 1.5 5.5 1.5 8 0' },
  { id: 'disney-plus', name: 'Disney+', cat: 'Media & Music', color: '#113CCF', path: 'M4 11c4-5 12-6 16-1M7 15h6m-3-3v6' },
  { id: 'twitch', name: 'Twitch', cat: 'Media & Music', color: '#9146FF', path: 'M4 3h16v11l-4 4h-4l-3 3H7v-3H4V3zm11 5v4m-4-4v4' },
  { id: 'vimeo', name: 'Vimeo', cat: 'Media & Music', color: '#1AB7EA', path: 'M3 9c1.5-2 4-2.5 5 0l2 7c.5 1.5 1.5 1.5 3-1s3.5-5.5 3.5-7.5c0-2-2.5-2-3.5 0' },
  { id: 'dailymotion', name: 'Dailymotion', cat: 'Media & Music', color: '#00AAFF', path: 'M14 4v14h3V4h-3zM5 13a4.5 4.5 0 1 0 9 0 4.5 4.5 0 0 0-9 0z' },
  { id: 'patreon', name: 'Patreon', cat: 'Media & Music', color: '#FF424D', path: 'M4 4h3v16H4V4zm10.5 6.5a5 5 0 1 0 0-1 5 5 0 0 0 0 1z' },
  { id: 'podcast', name: 'Apple Podcasts', cat: 'Media & Music', color: '#9933CC', path: 'M12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm-2 4h4l-1 5h-2l-1-5zm-4.5-6a6.5 6.5 0 1 1 13 0' },
  { id: 'shazam', name: 'Shazam', cat: 'Media & Music', color: '#0088FF', path: 'M15.5 8.5a4 4 0 0 0-5.6 0L7.5 11m1 4.5a4 4 0 0 0 5.6 0l2.4-2.5' },
  { id: 'deezer', name: 'Deezer', cat: 'Media & Music', color: '#A238FF', path: 'M4 17h3m4 0h3m4 0h3M11 13h3m4 0h3M18 9h3' },
  { id: 'bandcamp', name: 'Bandcamp', cat: 'Media & Music', color: '#629AA9', path: 'M3 17l5-10h13l-5 10H3z' },
  { id: 'letterboxd', name: 'Letterboxd', cat: 'Media & Music', color: '#00E054', path: 'M7 12a3 3 0 1 0 0-.1zm5 0a3 3 0 1 0 0-.1zm5 0a3 3 0 1 0 0-.1z' },

  // Commerce & Pay (14)
  { id: 'amazon', name: 'Amazon', cat: 'Commerce & Pay', color: '#FF9900', path: 'M4 15c5 3.5 11 3.5 16 0m-2-2l2 2-1.5 2M8 11c0-2.5 2-4 4.5-4s3.5 1.5 3.5 4v2H8v-2z' },
  { id: 'shopify', name: 'Shopify', cat: 'Commerce & Pay', color: '#96BF48', path: 'M6 7h12l1.5 13h-15L6 7zm3 0a3 3 0 0 1 6 0' },
  { id: 'stripe', name: 'Stripe', cat: 'Commerce & Pay', color: '#635BFF', path: 'M15 8.5c-1.5-.8-4-1-4-2s1.2-1.5 3-1.5c1.5 0 3 .4 4 1V3.2A9 9 0 0 0 14 2.5C10.5 2.5 8 4.4 8 7c0 4 6 3.5 6 5.5 0 1-.9 1.6-2.5 1.6-1.8 0-3.5-.6-4.8-1.4v3c1.4.8 3.2 1.3 4.8 1.3 3.7 0 6.2-1.8 6.2-4.7 0-2.5-1.5-3.2-2.7-3.8z' },
  { id: 'paypal', name: 'PayPal', cat: 'Commerce & Pay', color: '#0070BA', path: 'M7 20l1.5-9h4a4 4 0 0 0 4-4c0-2-1.5-3-4-3H7L4 20h3z' },
  { id: 'flipkart', name: 'Flipkart', cat: 'Commerce & Pay', color: '#2874F0', path: 'M5 6h14l-1.5 13h-11L5 6zm5 4h5m-5 4h3' },
  { id: 'swiggy', name: 'Swiggy', cat: 'Commerce & Pay', color: '#FC8019', path: 'M12 3a6 6 0 0 0-6 6c0 4.5 6 12 6 12s6-7.5 6-12a6 6 0 0 0-6-6zm0 4a2 2 0 1 1 0 4 2 2 0 0 1 0-4z' },
  { id: 'zomato', name: 'Zomato', cat: 'Commerce & Pay', color: '#E23744', path: 'M5 7h14L7 17h12' },
  { id: 'airbnb', name: 'Airbnb', cat: 'Commerce & Pay', color: '#FF5A5F', path: 'M12 3c-2.5 5-6 9.5-6 13a6 6 0 0 0 12 0c0-3.5-3.5-8-6-13zm0 11a2 2 0 1 1 0-4 2 2 0 0 1 0 4z' },
  { id: 'uber', name: 'Uber', cat: 'Commerce & Pay', color: '#FFFFFF', path: 'M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16zm-4-8h4v-2h-4v2zm4-2v4' },
  { id: 'ola', name: 'Ola Mobility', cat: 'Commerce & Pay', color: '#C3E600', path: 'M12 19a7 7 0 1 0 0-14 7 7 0 0 0 0 14zm0-4a3 3 0 1 0 0-6 3 3 0 0 0 0 6z' },
  { id: 'paytm', name: 'Paytm', cat: 'Commerce & Pay', color: '#00BAF2', path: 'M4 8h4a2.5 2.5 0 0 1 0 5H4v3M14 8v8m0-4h4' },
  { id: 'phonepe', name: 'PhonePe', cat: 'Commerce & Pay', color: '#5F259F', path: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zm-2-5V8h3.5a2 2 0 0 1 0 4H10' },
  { id: 'upi', name: 'UPI Pay', cat: 'Commerce & Pay', color: '#10B981', path: 'M6 5l6 7-6 7M12 5l6 7-6 7' },
  { id: 'buymeacoffee', name: 'BuyMeACoffee', cat: 'Commerce & Pay', color: '#FFDD00', path: 'M6 8h10l-1 11H7L6 8zm10 2h2a2 2 0 0 1 0 4h-2m-7-9c0-1 1-2 1-3m4 3c0-1 1-2 1-3' },

  // Productivity & AI (14)
  { id: 'google', name: 'Google', cat: 'Productivity & AI', color: '#4285F4', path: 'M20.5 12.2c0-.7-.1-1.4-.2-2H12v3.8h4.8a4.1 4.1 0 0 1-1.8 2.7v2.2h2.9c1.7-1.6 2.6-3.9 2.6-6.7zM12 21a8.6 8.6 0 0 0 6-2.2l-2.9-2.2a5.4 5.4 0 0 1-8-2.9H4v2.3A9 9 0 0 0 12 21z' },
  { id: 'google-drive', name: 'Google Drive', cat: 'Productivity & AI', color: '#0F9D58', path: 'M9 4h6l6 10-3 5H6l-3-5L9 4zm0 0l6 10M3 14h18' },
  { id: 'google-maps', name: 'Google Maps', cat: 'Productivity & AI', color: '#34A853', path: 'M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 1 1 13 0c0 4.8-6.5 11-6.5 11zm0-8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z' },
  { id: 'notion', name: 'Notion', cat: 'Productivity & AI', color: '#FFFFFF', path: 'M5 4h11l3 3v13H5V4zm3 5v7m0-7l5 7V9' },
  { id: 'linear', name: 'Linear', cat: 'Productivity & AI', color: '#5E6AD2', path: 'M4 15l5 5M4 10l10 10M6 6l12 12' },
  { id: 'jira', name: 'Jira', cat: 'Productivity & AI', color: '#0052CC', path: 'M12 3l8 8-4 4-4-4-4 4-4-4 8-8zm0 9l4 4-4 4-4-4 4-4z' },
  { id: 'trello', name: 'Trello', cat: 'Productivity & AI', color: '#0079BF', path: 'M4 4h16v16H4V4zm3 3v9h3.5V7H7zm6.5 0v6H17V7h-3.5z' },
  { id: 'openai', name: 'OpenAI', cat: 'Productivity & AI', color: '#10A37F', path: 'M12 3a4.5 4.5 0 0 1 4 2.5A4.5 4.5 0 0 1 19 10a4.5 4.5 0 0 1-1.5 5 4.5 4.5 0 0 1-4 4 4.5 4.5 0 0 1-5-1.5A4.5 4.5 0 0 1 5 14a4.5 4.5 0 0 1 1.5-5A4.5 4.5 0 0 1 12 3zm0 5l3 2v4l-3 2-3-2v-4l3-2z' },
  { id: 'claude', name: 'Claude AI', cat: 'Productivity & AI', color: '#D97757', path: 'M12 3v18M4.5 7.5l15 9M19.5 7.5l-15 9M6.8 4.2l10.4 15.6M17.2 4.2L6.8 19.8' },
  { id: 'huggingface', name: 'HuggingFace', cat: 'Productivity & AI', color: '#FFD21E', path: 'M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16zm-3-9h1m4 0h1m-5 4a3 3 0 0 0 4 0' },
  { id: 'meta', name: 'Meta', cat: 'Productivity & AI', color: '#0081FB', path: 'M4 13c0-3 2-5.5 4-5.5s3.5 2.5 4 4.5c.5-2 2-4.5 4-4.5s4 2.5 4 5.5-2 5-4 5c-1.8 0-3-1.5-4-3.5C11 16.5 9.8 18 8 18c-2 0-4-2-4-5z' },
  { id: 'duolingo', name: 'Duolingo', cat: 'Productivity & AI', color: '#58CC02', path: 'M6 8c0-2 2-3 4-2l2 1 2-1c2-1 4 0 4 2v5a6 6 0 0 1-12 0V8zm3 3a1 1 0 1 0 0 2 1 1 0 0 0 0-2zm6 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2z' },
  { id: 'coursera', name: 'Coursera', cat: 'Productivity & AI', color: '#0056D2', path: 'M17 16a6 6 0 1 1 0-8' },
  { id: 'udemy', name: 'Udemy', cat: 'Productivity & AI', color: '#A435F0', path: 'M7 8l5-4 5 4M7 10v4a5 5 0 0 0 10 0v-4' },

  // Gaming, Browsers & OS (12)
  { id: 'steam', name: 'Steam', cat: 'Gaming & OS', color: '#66C0F4', path: 'M16 8a4 4 0 1 0 0 .1zM5 14l5 2a3 3 0 1 0 3.5-4.5L16 8' },
  { id: 'playstation', name: 'PlayStation', cat: 'Gaming & OS', color: '#0070D1', path: 'M11 4v15m0-15l5 2c2 1 2 4 0 5l-5 1.5M4 17l7-2m9 2l-5-1.5' },
  { id: 'xbox', name: 'Xbox', cat: 'Gaming & OS', color: '#107C10', path: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM7 7c2.5 2 7.5 6 10 10M17 7c-2.5 2-7.5 6-10 10' },
  { id: 'nintendo', name: 'Nintendo Switch', cat: 'Gaming & OS', color: '#E60012', path: 'M5 4h5v16H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm9 0h5a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-5V4zM7.5 9a1 1 0 1 0 0 .1zm9 5a1 1 0 1 0 0 .1z' },
  { id: 'apple', name: 'Apple', cat: 'Gaming & OS', color: '#FFFFFF', path: 'M12 6c1.5-2 3.5-2.5 4-2.5 0 2-1.5 3.5-3.5 3.5M8 9c-2 0-3.5 2-3.5 5s1.8 6 3.8 6c1 0 1.8-.6 3.2-.6s2.2.6 3.2.6c2 0 3.5-2.8 3.8-4.8-2-.8-2.8-2.8-2-4.7-1-.8-2.5-1.5-4.5-1.5z' },
  { id: 'android', name: 'Android', cat: 'Gaming & OS', color: '#3DDC84', path: 'M5 10h14v8a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-8zm2-1a5 5 0 0 1 10 0H7zm1-5l1.5 2M16 4l-1.5 2' },
  { id: 'windows', name: 'Windows', cat: 'Gaming & OS', color: '#00ADEF', path: 'M3 5l8-1.2v7.7H3V5zm9-1.3L21 2.5v9h-9V3.7zM3 12.5h8v7.7L3 19v-6.5zm9 0h9v9l-9-1.2v-7.8z' },
  { id: 'linux', name: 'Linux', cat: 'Gaming & OS', color: '#FCC624', path: 'M12 3a4 4 0 0 0-4 4v4c0 2-1.5 4-1.5 6 0 1.5 2 3 5.5 3s5.5-1.5 5.5-3c0-2-1.5-4-1.5-6V7a4 4 0 0 0-4-4z' },
  { id: 'chrome', name: 'Chrome', cat: 'Gaming & OS', color: '#4285F4', path: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zm0-6.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zm0-7h8.5m-11.5 1.7L4.7 6m6.8 9.2L7.8 20.5' },
  { id: 'safari', name: 'Safari', cat: 'Gaming & OS', color: '#006CFF', path: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zm4-14l-2.5 5.5L8 16l2.5-5.5L16 8z' },
  { id: 'brave', name: 'Brave', cat: 'Gaming & OS', color: '#FB542B', path: 'M12 3l7 3.5-1.5 8.5L12 21l-5.5-6L5 6.5 12 3zm-2.5 7l2.5 3 2.5-3' },
  { id: 'share-social', name: 'Share Network', cat: 'Gaming & OS', color: '#38BDF8', path: 'M18 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm12 7a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8.6 13.5l6.8 4M15.4 6.5l-6.8 4' },
];

export const SOCIAL_MEDIA_ICONS: SocialMediaIconEntry[] = SOCIAL_ICON_SEEDS.map((s) => ({
  id: s.id,
  name: s.name,
  category: s.cat,
  brandColor: s.color,
  viewBox: s.vb || '0 0 24 24',
  svgPath: s.path,
}));

export function buildSocialIconSvgMarkup(icon: SocialMediaIconEntry): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${icon.viewBox || '0 0 24 24'}" fill="none" stroke="${icon.brandColor}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${icon.svgPath}"/></svg>`;
}
