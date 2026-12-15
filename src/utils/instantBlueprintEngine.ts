import { DEVICE_PRESETS, uid } from '../data/presets';
import { resolveThemeFromPrompt } from '../data/themesAndCatalogs';
import { DeviceType, ThemePreset } from '../types/design';

export type BlueprintCategory =
  | 'ecommerce'
  | 'login'
  | 'dashboard'
  | 'portfolio'
  | 'fintech'
  | 'food'
  | 'booking'
  | 'social'
  | 'landing';

interface Palette {
  bg1: string;
  bg2: string;
  surface: string;
  accent1: string;
  accent2: string;
  text: string;
  muted: string;
  isLight?: boolean;
  fontFamily?: string;
  borderColor?: string;
  glassmorphism?: boolean;
  themeName?: string;
  fullGradient?: string;
  buttonGradient?: string;
}

const DOMAIN_PALETTES: Record<BlueprintCategory, Palette> = {
  ecommerce: {
    bg1: '#0B1120',
    bg2: '#131C35',
    surface: 'rgba(18, 26, 48, 0.92)',
    accent1: '#6366F1',
    accent2: '#06B6D4',
    text: '#F8FAFC',
    muted: '#94A3B8',
  },
  login: {
    bg1: '#070B18',
    bg2: '#151238',
    surface: 'rgba(17, 23, 44, 0.92)',
    accent1: '#7C3AED',
    accent2: '#22D3EE',
    text: '#F8FAFC',
    muted: '#94A3B8',
  },
  dashboard: {
    bg1: '#060A15',
    bg2: '#0E172A',
    surface: 'rgba(15, 23, 42, 0.92)',
    accent1: '#3B82F6',
    accent2: '#10B981',
    text: '#F8FAFC',
    muted: '#94A3B8',
  },
  portfolio: {
    bg1: '#0A0914',
    bg2: '#1C1333',
    surface: 'rgba(24, 18, 45, 0.9)',
    accent1: '#EC4899',
    accent2: '#8B5CF6',
    text: '#F8FAFC',
    muted: '#CBD5E1',
  },
  fintech: {
    bg1: '#04120E',
    bg2: '#0B2922',
    surface: 'rgba(10, 32, 28, 0.92)',
    accent1: '#10B981',
    accent2: '#06B6D4',
    text: '#F8FAFC',
    muted: '#A7F3D0',
  },
  food: {
    bg1: '#160B09',
    bg2: '#29150F',
    surface: 'rgba(34, 19, 15, 0.92)',
    accent1: '#F97316',
    accent2: '#EF4444',
    text: '#FFF7ED',
    muted: '#FDBA74',
  },
  booking: {
    bg1: '#081220',
    bg2: '#11253E',
    surface: 'rgba(15, 32, 56, 0.92)',
    accent1: '#0EA5E9',
    accent2: '#38BDF8',
    text: '#F8FAFC',
    muted: '#BAE6FD',
  },
  social: {
    bg1: '#0C0A1C',
    bg2: '#1D143B',
    surface: 'rgba(24, 18, 52, 0.92)',
    accent1: '#A855F7',
    accent2: '#EC4899',
    text: '#F8FAFC',
    muted: '#CBD5E1',
  },
  landing: {
    bg1: '#090D1C',
    bg2: '#151B38',
    surface: 'rgba(18, 25, 48, 0.92)',
    accent1: '#6D4AFF',
    accent2: '#22D3EE',
    text: '#F8FAFC',
    muted: '#CBD5E1',
  },
};

export function detectBlueprintCategory(prompt: string): BlueprintCategory | null {
  const lower = (prompt || '').toLowerCase();
  if (
    /(login|log in|sign\s*in|signin|sign\s*up|signup|register|auth|authentication|password|forgot|otp|லாகின்|சைன்\s*இன்)/i.test(
      lower
    )
  ) {
    return 'login';
  }
  if (
    /(e-?commerce|ecommerce|shop|store|storefront|product|cart|checkout|flipkart|amazon|myntra|fashion|shoe|sneaker|cloth|mall|market|காமர்ஸ்|ஷாப்|ஸ்டோர்|கடை)/i.test(
      lower
    )
  ) {
    return 'ecommerce';
  }
  if (
    /(dashboard|analytics|admin|saas|crm|kpi|metrics|panel|erp|inventory|report|டேஷ்போர்டு|அட்மின்)/i.test(
      lower
    )
  ) {
    return 'dashboard';
  }
  if (/(fintech|wallet|bank|banking|crypto|finance|upi|pay|payment|expense|trading)/i.test(lower)) {
    return 'fintech';
  }
  if (
    /(food|restaurant|cafe|coffee|pizza|burger|delivery|zomato|swiggy|bakery|menu|kitchen|ஹோட்டல்|உணவு)/i.test(
      lower
    )
  ) {
    return 'food';
  }
  if (
    /(portfolio|agency|resume|cv|designer|developer|studio|freelance|personal\s*site|போர்ட்ஃபோலியோ)/i.test(
      lower
    )
  ) {
    return 'portfolio';
  }
  if (
    /(book|booking|hotel|flight|travel|trip|tour|doctor|clinic|hospital|salon|fitness|gym|ticket|appointment)/i.test(
      lower
    )
  ) {
    return 'booking';
  }
  if (/(social|chat|messenger|feed|community|forum|instagram|twitter|profile)/i.test(lower)) {
    return 'social';
  }
  if (/(website|web\s*app|landing|home\s*page|project|app|site|startup|வெப்சைட்|ப்ராஜெக்ட்)/i.test(lower)) {
    return 'landing';
  }
  return null;
}

function extractBrandName(prompt: string, fallback: string): string {
  const knownBrands = [
    'Spider-Man',
    'Spiderman',
    'Iron Man',
    'Ironman',
    'Flipkart',
    'Amazon',
    'Myntra',
    'Nike',
    'Apple',
    'Zomato',
    'Swiggy',
    'Netflix',
    'Spotify',
    'Instagram',
    'Airbnb',
    'Uber',
    'Stripe',
    'Shopify',
    'Notion',
    'Figma',
    'Tesla',
  ];
  for (const b of knownBrands) {
    if (new RegExp(`\\b${b}\\b`, 'i').test(prompt)) return b;
  }

  const cleaned = prompt
    .replace(
      /\b(create|build|make|design|generate|a|an|the|for|me|my|new|modern|sleek|dark|light|website|web|app|page|screen|ui|ux|project|with|and|please|instant|fast|style|clone|like|theme|e-?commerce|ecommerce|login|sign\s*in|signup|dashboard|portfolio|landing)\b/gi,
      ' '
    )
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (cleaned.length >= 2) {
    return cleaned
      .split(' ')
      .slice(0, 2)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  }
  return fallback;
}

function paletteFromTheme(theme: ThemePreset): Palette {
  const isLight = Boolean(theme.isLight) || /^#f|^#e|^#d|^#c/i.test(theme.bg1.trim());
  return {
    bg1: theme.bg1,
    bg2: theme.bg2,
    surface: theme.surface,
    accent1: theme.primary,
    accent2: theme.accent,
    text: theme.text,
    muted: theme.muted,
    isLight,
    fontFamily: theme.fontFamily,
    borderColor: theme.border,
    glassmorphism: Boolean(theme.glassmorphism),
    themeName: theme.name,
    fullGradient: theme.frameGradient,
    buttonGradient: theme.buttonGradient,
  };
}

function pickAdjustedPalette(prompt: string, category: BlueprintCategory): Palette {
  const resolvedTheme = resolveThemeFromPrompt(prompt);
  if (resolvedTheme) {
    return paletteFromTheme(resolvedTheme);
  }
  const base = { ...DOMAIN_PALETTES[category] };
  const lower = prompt.toLowerCase();
  if (/light\s*mode|minimal\s*light|white\s*theme|clean\s*white/i.test(lower)) {
    return {
      bg1: '#F8FAFC',
      bg2: '#EEF2FF',
      surface: '#FFFFFF',
      accent1: base.accent1,
      accent2: base.accent2,
      text: '#0F172A',
      muted: '#475569',
      isLight: true,
    };
  }
  if (/flipkart/i.test(lower)) {
    return { ...base, bg1: '#0B1633', bg2: '#152B63', accent1: '#2874F0', accent2: '#FFE500' };
  }
  if (/amazon/i.test(lower)) {
    return { ...base, bg1: '#0F172A', bg2: '#1B2538', accent1: '#FF9900', accent2: '#F59E0B' };
  }
  if (/green|emerald|nature|organic|tree|forest/i.test(lower)) {
    return { ...base, bg1: '#04140B', bg2: '#0B2E1A', surface: 'rgba(8, 34, 18, 0.88)', accent1: '#22C55E', accent2: '#84CC16' };
  }
  if (/red|crimson|netflix|zomato|spider|iron/i.test(lower)) {
    return { ...base, bg1: '#140508', bg2: '#3B0A16', surface: 'rgba(26, 10, 18, 0.88)', accent1: '#EF4444', accent2: '#F97316' };
  }
  return base;
}

/**
 * Ultra-fast (<10ms) multi-screen editable blueprint generator tailored to device & user prompt.
 */
export function buildInstantSiteBlueprint(prompt: string, device: DeviceType) {
  const category: BlueprintCategory = detectBlueprintCategory(prompt) || 'landing';
  const preset = DEVICE_PRESETS[device] || DEVICE_PRESETS.mobile;
  const w = preset.width;
  const h = preset.height;
  const isWide = w >= 768;
  const padX = isWide ? 48 : 20;
  const contentW = w - padX * 2;
  const pal = pickAdjustedPalette(prompt, category);
  const gradBg = pal.fullGradient || `linear-gradient(155deg, ${pal.bg1} 0%, ${pal.bg2} 62%, ${pal.bg1} 100%)`;
  const btnGrad = pal.buttonGradient || `linear-gradient(90deg, ${pal.accent1} 0%, ${pal.accent2} 100%)`;

  const f1Id = uid('inst_f1');
  const f2Id = uid('inst_f2');
  const navCtaId = uid('inst_cta');

  // ---------------- 1. LOGIN & AUTHENTICATION FLOW ----------------
  if (category === 'login') {
    const brand = extractBrandName(prompt, 'DesignX Auth');
    const cardW = isWide ? Math.min(440, contentW) : contentW;
    const cardX = Math.round((w - cardW) / 2);
    const cardY = isWide ? Math.max(88, Math.round((h - 540) / 2)) : 96;
    const innerPad = 24;
    const fieldW = cardW - innerPad * 2;

    return {
      pageName: `${brand} Login Flow`,
      summary: `Instant ${device} Login & Sign-Up screens for ${brand}`,
      instant: true,
      frames: [
        {
          id: f1Id,
          name: `${brand} — Sign In`,
          device,
          x: 70,
          y: 70,
          width: w,
          height: h,
          backgroundType: 'gradient',
          backgroundColor: pal.bg1,
          gradient: gradBg,
          elements: [
            {
              id: uid('el'),
              type: 'card',
              name: 'Login Container',
              x: cardX,
              y: cardY,
              width: cardW,
              height: 520,
              text: '',
              subtitle: '',
              backgroundColor: pal.surface,
              color: pal.text,
              borderRadius: 24,
              glassmorphism: !pal.isLight,
            },
            {
              id: uid('el'),
              type: 'text',
              name: 'Brand Title',
              x: cardX + innerPad,
              y: cardY + 28,
              width: fieldW,
              height: 40,
              text: `Welcome to ${brand}`,
              fontSize: isWide ? 26 : 22,
              fontWeight: 800,
              color: pal.text,
              fillType: 'none',
            },
            {
              id: uid('el'),
              type: 'text',
              name: 'Login Subtitle',
              x: cardX + innerPad,
              y: cardY + 72,
              width: fieldW,
              height: 28,
              text: 'Sign in to continue to your workspace',
              fontSize: 13,
              color: pal.muted,
              fillType: 'none',
            },
            {
              id: uid('el'),
              type: 'input',
              name: 'Email Address Input',
              x: cardX + innerPad,
              y: cardY + 120,
              width: fieldW,
              height: 48,
              text: '',
              placeholder: 'name@company.com',
              backgroundColor: pal.isLight ? '#F1F5F9' : 'rgba(9, 14, 28, 0.9)',
              color: pal.text,
              borderRadius: 12,
            },
            {
              id: uid('el'),
              type: 'password',
              name: 'Password Input',
              x: cardX + innerPad,
              y: cardY + 184,
              width: fieldW,
              height: 48,
              text: '',
              placeholder: 'Enter your password',
              backgroundColor: pal.isLight ? '#F1F5F9' : 'rgba(9, 14, 28, 0.9)',
              color: pal.text,
              borderRadius: 12,
            },
            {
              id: uid('el'),
              type: 'checkbox',
              name: 'Remember Me',
              x: cardX + innerPad,
              y: cardY + 248,
              width: Math.floor(fieldW * 0.55),
              height: 28,
              text: 'Remember me',
              color: pal.muted,
            },
            {
              id: uid('el'),
              type: 'text',
              name: 'Forgot Password',
              x: cardX + innerPad + Math.floor(fieldW * 0.55),
              y: cardY + 250,
              width: Math.floor(fieldW * 0.45),
              height: 24,
              text: 'Forgot password?',
              fontSize: 12,
              fontWeight: 600,
              textAlign: 'right',
              color: pal.accent2,
              fillType: 'none',
            },
            {
              id: navCtaId,
              type: 'button',
              name: 'Sign In Button',
              x: cardX + innerPad,
              y: cardY + 296,
              width: fieldW,
              height: 48,
              text: 'Sign In →',
              fillType: 'linear-gradient',
              gradient: btnGrad,
              color: '#FFFFFF',
              borderRadius: 12,
            },
            {
              id: uid('el'),
              type: 'button',
              name: 'Continue with Google',
              x: cardX + innerPad,
              y: cardY + 360,
              width: fieldW,
              height: 46,
              text: 'G  Continue with Google',
              backgroundColor: '#FFFFFF',
              color: '#0F172A',
              borderRadius: 12,
            },
            {
              id: uid('el'),
              type: 'text',
              name: 'Sign Up Prompt',
              x: cardX + innerPad,
              y: cardY + 432,
              width: fieldW,
              height: 28,
              text: "Don't have an account? Create one →",
              fontSize: 12,
              textAlign: 'center',
              color: pal.muted,
              fillType: 'none',
            },
          ],
        },
        {
          id: f2Id,
          name: `${brand} — Create Account`,
          device,
          x: 70 + w + 140,
          y: 70,
          width: w,
          height: h,
          backgroundType: 'gradient',
          backgroundColor: pal.bg1,
          gradient: gradBg,
          elements: [
            {
              id: uid('el'),
              type: 'card',
              name: 'Signup Card',
              x: cardX,
              y: cardY,
              width: cardW,
              height: 500,
              text: '',
              backgroundColor: pal.surface,
              color: pal.text,
              borderRadius: 24,
              glassmorphism: !pal.isLight,
            },
            {
              id: uid('el'),
              type: 'text',
              name: 'Signup Heading',
              x: cardX + innerPad,
              y: cardY + 28,
              width: fieldW,
              height: 38,
              text: `Create ${brand} Account`,
              fontSize: isWide ? 24 : 21,
              fontWeight: 800,
              color: pal.text,
              fillType: 'none',
            },
            {
              id: uid('el'),
              type: 'input',
              name: 'Full Name Input',
              x: cardX + innerPad,
              y: cardY + 90,
              width: fieldW,
              height: 46,
              placeholder: 'Full Name',
              backgroundColor: pal.isLight ? '#F1F5F9' : 'rgba(9, 14, 28, 0.9)',
              color: pal.text,
              borderRadius: 12,
            },
            {
              id: uid('el'),
              type: 'input',
              name: 'Work Email Input',
              x: cardX + innerPad,
              y: cardY + 152,
              width: fieldW,
              height: 46,
              placeholder: 'Email Address',
              backgroundColor: pal.isLight ? '#F1F5F9' : 'rgba(9, 14, 28, 0.9)',
              color: pal.text,
              borderRadius: 12,
            },
            {
              id: uid('el'),
              type: 'password',
              name: 'Create Password Input',
              x: cardX + innerPad,
              y: cardY + 214,
              width: fieldW,
              height: 46,
              placeholder: 'Create a strong password',
              backgroundColor: pal.isLight ? '#F1F5F9' : 'rgba(9, 14, 28, 0.9)',
              color: pal.text,
              borderRadius: 12,
            },
            {
              id: uid('el'),
              type: 'button',
              name: 'Create Account Button',
              x: cardX + innerPad,
              y: cardY + 286,
              width: fieldW,
              height: 48,
              text: 'Create Account →',
              fillType: 'linear-gradient',
              gradient: btnGrad,
              color: '#FFFFFF',
              borderRadius: 12,
            },
            {
              id: uid('el'),
              type: 'text',
              name: 'Terms Text',
              x: cardX + innerPad,
              y: cardY + 356,
              width: fieldW,
              height: 36,
              text: 'Protected by end-to-end encryption & OAuth 2.0',
              fontSize: 11,
              textAlign: 'center',
              color: pal.muted,
              fillType: 'none',
            },
          ],
        },
      ],
      connections: [
        {
          fromFrameId: f1Id,
          fromElementId: navCtaId,
          toFrameId: f2Id,
          trigger: 'onClick',
          action: 'navigate',
          transition: 'smartAnimate',
        },
      ],
    };
  }

  // ---------------- 2. E-COMMERCE STOREFRONT & CHECKOUT ----------------
  if (category === 'ecommerce') {
    const brand = extractBrandName(prompt, 'NovaMart');
    const products = [
      { name: 'Aero Pro Wireless Headphones', sub: 'Active Noise Cancelling · 40h', price: '$149' },
      { name: 'Minimalist Smart Watch X2', sub: 'AMOLED Display · GPS + ECG', price: '$199' },
      { name: 'Urban Runner Sneakers', sub: 'Ultralight Foam · Limited Drop', price: '$119' },
    ];
    const colCount = isWide ? 3 : 1;
    const gap = isWide ? 20 : 14;
    const cardW = isWide ? Math.floor((contentW - gap * (colCount - 1)) / colCount) : contentW;

    return {
      pageName: `${brand} E-Commerce`,
      summary: `Instant ${device} E-Commerce Storefront & Express Checkout for ${brand}`,
      instant: true,
      frames: [
        {
          id: f1Id,
          name: `${brand} — Storefront`,
          device,
          x: 70,
          y: 70,
          width: w,
          height: h,
          backgroundType: 'gradient',
          backgroundColor: pal.bg1,
          gradient: gradBg,
          elements: [
            {
              id: uid('el'),
              type: 'navbar',
              name: 'Store Header',
              x: 0,
              y: isWide ? 0 : 28,
              width: w,
              height: 60,
              text: brand,
              navLinks: ['Shop', 'Deals', 'Categories', 'Cart (2)'],
              ctaText: 'Sign In',
              backgroundColor: pal.isLight ? '#FFFFFF' : 'rgba(12, 18, 36, 0.94)',
              color: pal.text,
            },
            {
              id: uid('el'),
              type: 'searchbar',
              name: 'Product Search',
              x: padX,
              y: isWide ? 82 : 102,
              width: contentW,
              height: 46,
              placeholder: `Search products, brands & deals on ${brand}...`,
              backgroundColor: pal.surface,
              color: pal.text,
              borderRadius: 12,
            },
            {
              id: uid('el'),
              type: 'card',
              name: 'Flash Deal Banner',
              x: padX,
              y: isWide ? 148 : 164,
              width: contentW,
              height: isWide ? 148 : 132,
              text: `${brand} Mega Sale — Up to 50% Off`,
              subtitle: 'Free express shipping on orders above $49 · Shop curated bestsellers today.',
              fillType: 'linear-gradient',
              gradient: btnGrad,
              color: '#FFFFFF',
              borderRadius: 20,
            },
            {
              id: uid('el'),
              type: 'tabs',
              name: 'Category Tabs',
              x: padX,
              y: isWide ? 316 : 312,
              width: contentW,
              height: 40,
              text: 'All | Electronics | Fashion | Trending',
              backgroundColor: pal.surface,
              color: pal.text,
              borderRadius: 10,
            },
            ...products.slice(0, isWide ? 3 : 2).map((prod, idx) => ({
              id: idx === 0 ? navCtaId : uid('el'),
              type: 'product-card',
              name: prod.name,
              x: isWide ? padX + idx * (cardW + gap) : padX,
              y: isWide ? 378 : 368 + idx * 184,
              width: cardW,
              height: isWide ? 240 : 168,
              text: prod.name,
              subtitle: prod.sub,
              price: prod.price,
              ctaText: 'Add to Cart',
              backgroundColor: pal.surface,
              color: pal.text,
              borderRadius: 18,
            })),
          ],
        },
        {
          id: f2Id,
          name: `${brand} — Cart & Checkout`,
          device,
          x: 70 + w + 140,
          y: 70,
          width: w,
          height: h,
          backgroundType: 'gradient',
          backgroundColor: pal.bg1,
          gradient: gradBg,
          elements: [
            {
              id: uid('el'),
              type: 'navbar',
              name: 'Checkout Header',
              x: 0,
              y: isWide ? 0 : 28,
              width: w,
              height: 60,
              text: `${brand} Checkout`,
              navLinks: ['Cart', 'Shipping', 'Payment'],
              ctaText: 'Secure',
              backgroundColor: pal.isLight ? '#FFFFFF' : 'rgba(12, 18, 36, 0.94)',
              color: pal.text,
            },
            {
              id: uid('el'),
              type: 'text',
              name: 'Cart Heading',
              x: padX,
              y: isWide ? 90 : 106,
              width: contentW,
              height: 40,
              text: 'Your Shopping Bag (2 Items)',
              fontSize: isWide ? 28 : 22,
              fontWeight: 800,
              color: pal.text,
              fillType: 'none',
            },
            {
              id: uid('el'),
              type: 'product-card',
              name: 'Cart Item 1',
              x: padX,
              y: isWide ? 148 : 160,
              width: isWide ? Math.floor(contentW * 0.58) : contentW,
              height: 150,
              text: 'Aero Pro Wireless Headphones',
              subtitle: 'Qty: 1 · Matte Midnight · Express Delivery',
              price: '$149',
              ctaText: 'In Bag',
              backgroundColor: pal.surface,
              color: pal.text,
              borderRadius: 16,
            },
            {
              id: uid('el'),
              type: 'pricing-card',
              name: 'Order Summary',
              x: isWide ? padX + Math.floor(contentW * 0.62) : padX,
              y: isWide ? 148 : 330,
              width: isWide ? Math.floor(contentW * 0.38) : contentW,
              height: 220,
              text: 'Order Total',
              subtitle: 'Subtotal $149 · Shipping Free · Instant Discount -$15',
              price: '$134',
              ctaText: 'Pay $134 Now →',
              backgroundColor: pal.surface,
              color: pal.text,
              borderRadius: 18,
            },
            {
              id: uid('el'),
              type: 'button',
              name: 'Express Checkout CTA',
              x: padX,
              y: isWide ? 396 : 574,
              width: isWide ? 280 : contentW,
              height: 52,
              text: 'Place Order Securely →',
              fillType: 'linear-gradient',
              gradient: btnGrad,
              color: '#FFFFFF',
              borderRadius: 14,
            },
          ],
        },
      ],
      connections: [
        {
          fromFrameId: f1Id,
          fromElementId: navCtaId,
          toFrameId: f2Id,
          trigger: 'onClick',
          action: 'navigate',
          transition: 'smartAnimate',
        },
      ],
    };
  }

  // ---------------- 3. SAAS / ANALYTICS DASHBOARD ----------------
  if (category === 'dashboard') {
    const brand = extractBrandName(prompt, 'PulseHQ');
    const kpiW = isWide ? Math.floor((contentW - 40) / 3) : contentW;
    const kpis = [
      { title: 'Monthly Revenue', sub: '+24.8% vs last month', price: '$84,920' },
      { title: 'Active Users', sub: '+1,420 this week', price: '18,640' },
      { title: 'Conversion Rate', sub: 'Top 5% benchmark', price: '6.42%' },
    ];

    return {
      pageName: `${brand} Dashboard`,
      summary: `Instant ${device} Analytics Dashboard & Activity screens for ${brand}`,
      instant: true,
      frames: [
        {
          id: f1Id,
          name: `${brand} — Overview`,
          device,
          x: 70,
          y: 70,
          width: w,
          height: h,
          backgroundType: 'gradient',
          backgroundColor: pal.bg1,
          gradient: gradBg,
          elements: [
            {
              id: uid('el'),
              type: 'navbar',
              name: 'Dashboard Nav',
              x: 0,
              y: isWide ? 0 : 28,
              width: w,
              height: 60,
              text: brand,
              navLinks: ['Overview', 'Analytics', 'Customers', 'Settings'],
              ctaText: '+ New Report',
              backgroundColor: 'rgba(10, 15, 30, 0.94)',
              color: pal.text,
            },
            ...kpis.slice(0, isWide ? 3 : 2).map((k, idx) => ({
              id: idx === 0 ? navCtaId : uid('el'),
              type: 'card',
              name: k.title,
              x: isWide ? padX + idx * (kpiW + 20) : padX,
              y: isWide ? 88 : 104 + idx * 116,
              width: kpiW,
              height: 102,
              text: `${k.title} · ${k.price}`,
              subtitle: k.sub,
              backgroundColor: pal.surface,
              color: pal.text,
              borderRadius: 16,
            })),
            {
              id: uid('el'),
              type: 'chart',
              name: 'Revenue Growth Chart',
              x: padX,
              y: isWide ? 214 : 344,
              width: contentW,
              height: isWide ? 240 : 210,
              text: 'Revenue & User Growth',
              metricValue: '$84.9K',
              metricDelta: '+24.8%',
            },
            {
              id: uid('el'),
              type: 'table',
              name: 'Recent Transactions',
              x: padX,
              y: isWide ? 474 : 574,
              width: contentW,
              height: isWide ? 220 : 190,
              text: 'Recent Activity',
              backgroundColor: pal.surface,
              color: pal.text,
              borderRadius: 16,
            },
          ],
        },
        {
          id: f2Id,
          name: `${brand} — Team & Settings`,
          device,
          x: 70 + w + 140,
          y: 70,
          width: w,
          height: h,
          backgroundType: 'gradient',
          backgroundColor: pal.bg1,
          gradient: gradBg,
          elements: [
            {
              id: uid('el'),
              type: 'text',
              name: 'Settings Heading',
              x: padX,
              y: 64,
              width: contentW,
              height: 42,
              text: `${brand} Workspace Settings`,
              fontSize: 26,
              fontWeight: 800,
              color: pal.text,
              fillType: 'none',
            },
            {
              id: uid('el'),
              type: 'profile-card',
              name: 'Admin Profile',
              x: padX,
              y: 126,
              width: contentW,
              height: 140,
              text: 'Workspace Owner',
              subtitle: 'Enterprise Plan · Real-time Sync Enabled',
              backgroundColor: pal.surface,
              color: pal.text,
              borderRadius: 18,
            },
            {
              id: uid('el'),
              type: 'toggle',
              name: 'Auto Alerts',
              x: padX,
              y: 290,
              width: contentW,
              height: 44,
              text: 'Enable Real-Time Anomaly Alerts',
              color: pal.text,
            },
          ],
        },
      ],
      connections: [
        {
          fromFrameId: f1Id,
          fromElementId: navCtaId,
          toFrameId: f2Id,
          trigger: 'onClick',
          action: 'navigate',
          transition: 'smartAnimate',
        },
      ],
    };
  }

  // ---------------- 4. FOOD, FINTECH, PORTFOLIO, BOOKING, SOCIAL, LANDING ----------------
  const domainDefaults: Record<
    Exclude<BlueprintCategory, 'login' | 'ecommerce' | 'dashboard'>,
    {
      fallbackBrand: string;
      heroTitle: string;
      heroSub: string;
      cta: string;
      nav: string[];
      cards: Array<{ title: string; sub: string; price?: string }>;
      screen2Title: string;
    }
  > = {
    fintech: {
      fallbackBrand: 'FinVault',
      heroTitle: 'Smart Banking & Instant Transfers',
      heroSub: 'Track balances, automate savings, and send money globally with zero hidden fees.',
      cta: 'Send Money →',
      nav: ['Wallet', 'Cards', 'Invest', 'Activity'],
      cards: [
        { title: 'Total Balance', sub: 'Primary Vault · +4.8% APY', price: '$24,850.00' },
        { title: 'Virtual Metal Card', sub: '•••• 4829 · Freeze or set limits', price: 'Active' },
      ],
      screen2Title: 'Quick Transfer',
    },
    food: {
      fallbackBrand: 'SpiceCraft',
      heroTitle: 'Fresh Chef Meals Delivered Fast',
      heroSub: 'Order handcrafted signature bowls, wood-fired pizzas, and artisanal desserts in 20 minutes.',
      cta: 'Order Now →',
      nav: ['Menu', 'Offers', 'Track', 'Cart'],
      cards: [
        { title: 'Signature Truffle Burger', sub: 'Brioche bun · Caramelized onions', price: '$14' },
        { title: 'Spicy Paneer Tikka Bowl', sub: 'Smoked spices · Mint chutney', price: '$12' },
      ],
      screen2Title: 'Order Summary',
    },
    portfolio: {
      fallbackBrand: 'Studio Kavi',
      heroTitle: 'Crafting High-Impact Digital Products',
      heroSub: 'Product designer & full-stack engineer building bold interfaces, design systems, and web apps.',
      cta: 'View Case Studies →',
      nav: ['Work', 'About', 'Services', 'Contact'],
      cards: [
        { title: 'Fintech Mobile App Redesign', sub: '+62% retention · iOS & Android', price: '2026' },
        { title: 'AI Design System & Web Studio', sub: 'React + Tailwind · 120+ tokens', price: 'Featured' },
      ],
      screen2Title: 'Start a Project',
    },
    booking: {
      fallbackBrand: 'StayFlow',
      heroTitle: 'Book Curated Experiences Effortlessly',
      heroSub: 'Instant availability, verified hosts, and transparent pricing with zero booking surprises.',
      cta: 'Explore Availability →',
      nav: ['Discover', 'Trips', 'Saved', 'Profile'],
      cards: [
        { title: 'Oceanview Cliff Villa', sub: '4.9★ · Instant confirmation', price: '$210/night' },
        { title: 'Kyoto Zen Boutique Suite', sub: '4.95★ · Free cancellation', price: '$175/night' },
      ],
      screen2Title: 'Confirm Booking',
    },
    social: {
      fallbackBrand: 'PulseNet',
      heroTitle: 'Connect, Share & Build Communities',
      heroSub: 'Real-time feeds, creator spaces, and instant messaging designed for meaningful conversations.',
      cta: 'Join Community →',
      nav: ['Feed', 'Explore', 'Messages', 'Profile'],
      cards: [
        { title: 'Design Creators Hub', sub: '14.2K active members online now', price: 'Live' },
        { title: 'Weekly UI Challenge', sub: '380 submissions · Vote now', price: 'Open' },
      ],
      screen2Title: 'Creator Profile',
    },
    landing: {
      fallbackBrand: 'DesignX Studio',
      heroTitle: 'Launch Faster With Next-Gen Workflows',
      heroSub: 'Everything you need to design, collaborate, and ship production experiences in minutes.',
      cta: 'Get Started Free →',
      nav: ['Features', 'Pricing', 'Showcase', 'Login'],
      cards: [
        { title: 'Lightning-Fast Performance', sub: 'Zero-lag cloud architecture built for scale', price: '99.9%' },
        { title: 'Smart Automation', sub: 'Streamline repetitive tasks with 1-click actions', price: 'Pro' },
      ],
      screen2Title: 'Interactive Overview',
    },
  };

  const spec = domainDefaults[category];
  const brand = extractBrandName(prompt, spec.fallbackBrand);
  const cardW = isWide ? Math.floor((contentW - 20) / 2) : contentW;

  return {
    pageName: `${brand} ${category.charAt(0).toUpperCase() + category.slice(1)}`,
    summary: `Instant ${device} design for ${brand}`,
    instant: true,
    frames: [
      {
        id: f1Id,
        name: `${brand} — Home`,
        device,
        x: 70,
        y: 70,
        width: w,
        height: h,
        backgroundType: 'gradient',
        backgroundColor: pal.bg1,
        gradient: gradBg,
        elements: [
          {
            id: uid('el'),
            type: 'navbar',
            name: 'Top Navigation',
            x: 0,
            y: isWide ? 0 : 28,
            width: w,
            height: 60,
            text: brand,
            navLinks: spec.nav,
            ctaText: 'Start',
            backgroundColor: pal.isLight ? '#FFFFFF' : 'rgba(12, 18, 36, 0.92)',
            color: pal.text,
          },
          {
            id: uid('el'),
            type: 'text',
            name: 'Hero Headline',
            x: padX,
            y: isWide ? 108 : 112,
            width: contentW,
            height: isWide ? 76 : 64,
            text: spec.heroTitle,
            fontSize: isWide ? 40 : 26,
            fontWeight: 800,
            color: pal.text,
            fillType: 'none',
          },
          {
            id: uid('el'),
            type: 'text',
            name: 'Hero Subtitle',
            x: padX,
            y: isWide ? 196 : 186,
            width: contentW,
            height: 56,
            text: spec.heroSub,
            fontSize: isWide ? 16 : 13,
            color: pal.muted,
            fillType: 'none',
          },
          {
            id: navCtaId,
            type: 'button',
            name: 'Primary CTA',
            x: padX,
            y: isWide ? 270 : 258,
            width: isWide ? 230 : contentW,
            height: 50,
            text: spec.cta,
            fillType: 'linear-gradient',
            gradient: btnGrad,
            color: '#FFFFFF',
            borderRadius: 14,
          },
          ...spec.cards.map((c, idx) => ({
            id: uid('el'),
            type: category === 'food' ? 'product-card' : 'card',
            name: c.title,
            x: isWide ? padX + idx * (cardW + 20) : padX,
            y: isWide ? 356 : 332 + idx * 168,
            width: cardW,
            height: 150,
            text: c.title,
            subtitle: c.sub,
            price: c.price,
            ctaText: 'Open',
            backgroundColor: pal.surface,
            color: pal.text,
            borderRadius: 18,
          })),
        ],
      },
      {
        id: f2Id,
        name: `${brand} — ${spec.screen2Title}`,
        device,
        x: 70 + w + 140,
        y: 70,
        width: w,
        height: h,
        backgroundType: 'gradient',
        backgroundColor: pal.bg1,
        gradient: gradBg,
        elements: [
          {
            id: uid('el'),
            type: 'text',
            name: 'Screen 2 Heading',
            x: padX,
            y: 64,
            width: contentW,
            height: 44,
            text: `${brand} · ${spec.screen2Title}`,
            fontSize: 26,
            fontWeight: 800,
            color: pal.text,
            fillType: 'none',
          },
          {
            id: uid('el'),
            type: 'input',
            name: 'Action Input',
            x: padX,
            y: 132,
            width: contentW,
            height: 48,
            placeholder: 'Enter details or email...',
            backgroundColor: pal.surface,
            color: pal.text,
            borderRadius: 12,
          },
          {
            id: uid('el'),
            type: 'chart',
            name: 'Live Insights',
            x: padX,
            y: 204,
            width: contentW,
            height: 220,
            text: 'Performance Overview',
            metricValue: '98.6%',
            metricDelta: '+18%',
          },
          {
            id: uid('el'),
            type: 'button',
            name: 'Confirm Action',
            x: padX,
            y: 452,
            width: isWide ? 240 : contentW,
            height: 50,
            text: 'Continue →',
            fillType: 'linear-gradient',
            gradient: btnGrad,
            color: '#FFFFFF',
            borderRadius: 14,
          },
        ],
      },
    ],
    connections: [
      {
        fromFrameId: f1Id,
        fromElementId: navCtaId,
        toFrameId: f2Id,
        trigger: 'onClick',
        action: 'navigate',
        transition: 'smartAnimate',
      },
    ],
  };
}
