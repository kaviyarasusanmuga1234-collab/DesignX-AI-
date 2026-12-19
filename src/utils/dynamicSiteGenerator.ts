export interface GeneratedSiteResult {
  projectName: string;
  themeLabel: string;
  summary: string;
  html: string;
  palette: {
    bg: string;
    surface: string;
    primary: string;
    accent: string;
    text: string;
    muted: string;
  };
  files: Array<{ path: string; content: string }>;
}

interface ThemeSpec {
  id: string;
  label: string;
  bg: string;
  bg2: string;
  surface: string;
  border: string;
  primary: string;
  accent: string;
  text: string;
  muted: string;
  font: string;
  isLight?: boolean;
  heroTitle: string;
  heroSub: string;
  badge: string;
  ctaPrimary: string;
  ctaSecondary: string;
  brand: string;
  svgDecor: string;
  products: Array<{
    name: string;
    price: number;
    tag: string;
    desc: string;
    accent: string;
    icon: string;
  }>;
  layoutStyle: 'grid' | 'split' | 'editorial' | 'bento';
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function buildThemeSpec(prompt: string): ThemeSpec {
  const lower = prompt.toLowerCase();
  const seed = hashSeed(lower);
  const isEcommerce = /e-?commerce|shop|store|buy|cart|product|market|mall|கடை|ஷாப்/i.test(prompt);
  const isPortfolio = /portfolio|agency|studio|resume|designer/i.test(prompt);
  const isDashboard = /dashboard|analytics|admin|saas|finance|crm/i.test(prompt);
  const isLogin = /login|sign\s*in|auth/i.test(prompt);

  // 1. Spider-Man
  if (/spider[\s-]?man|spidey|peter\s*parker|web\s*sling|ஸ்பைடர்/i.test(lower)) {
    return {
      id: 'spiderman',
      label: 'Spider-Verse Crimson Web',
      bg: '#090910',
      bg2: '#1a060e',
      surface: 'rgba(18, 14, 28, 0.88)',
      border: 'rgba(239, 68, 68, 0.38)',
      primary: '#EF4444',
      accent: '#2563EB',
      text: '#F8FAFC',
      muted: '#A1A1AA',
      font: 'Plus Jakarta Sans',
      brand: 'SPIDER·STORE',
      badge: '🕸 NEW SPIDER-VERSE DROP',
      heroTitle: isEcommerce ? 'Swing Into Next-Gen Hero Gear' : 'Friendly Neighborhood Web Studio',
      heroSub: 'Limited-edition web-tech jackets, kinetic sneakers, symbiote collectibles, and comic art forged with crimson glow.',
      ctaPrimary: isEcommerce ? 'Shop Hero Drops' : 'Explore Multiverse',
      ctaSecondary: 'Member Login',
      layoutStyle: 'split',
      svgDecor: `<svg viewBox="0 0 420 420" class="decor-svg" aria-hidden="true">
        <defs><radialGradient id="spg" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#ef4444" stop-opacity="0.48"/><stop offset="60%" stop-color="#2563eb" stop-opacity="0.18"/><stop offset="100%" stop-color="transparent"/></radialGradient></defs>
        <circle cx="210" cy="210" r="195" fill="url(#spg)"/>
        <g stroke="#ef4444" stroke-opacity="0.55" stroke-width="1.4" fill="none">
          <circle cx="210" cy="210" r="42"/><circle cx="210" cy="210" r="88"/><circle cx="210" cy="210" r="138"/><circle cx="210" cy="210" r="185"/>
          <line x1="210" y1="10" x2="210" y2="410"/><line x1="10" y1="210" x2="410" y2="210"/>
          <line x1="65" y1="65" x2="355" y2="355"/><line x1="355" y1="65" x2="65" y2="355"/>
        </g>
        <path d="M210 148c-16 0-26 14-26 28 0 18 10 26 26 56 16-30 26-38 26-56 0-14-10-28-26-28zm-24 22c-22-18-48-10-66-30m72 42c-30-2-50 18-76 14m74 12c-24 14-36 40-54 58m84-86c22-18 48-10 66-30m-72 42c30-2 50 18 76 14m-74 12c24 14 36 40 54 58" stroke="#f8fafc" stroke-width="3.5" fill="none" stroke-linecap="round"/>
      </svg>`,
      products: [
        { name: 'Iron-Spider Tech Hoodie', price: 119, tag: 'LIMITED', desc: 'Breathable crimson weave with reflective web seams.', accent: '#ef4444', icon: '🕸' },
        { name: 'Web-Shooter Pro Watch', price: 249, tag: 'HOT', desc: 'Dual-tone cobalt bezel with kinetic pulse LED ring.', accent: '#2563eb', icon: '⌚' },
        { name: 'Miles High-Top Kicks', price: 159, tag: 'NEW', desc: 'Ultra-light stealth sole with glowing red heel trim.', accent: '#f43f5e', icon: '👟' },
        { name: 'Symbiote Matte Backpack', price: 89, tag: 'DROP', desc: 'Waterproof armor shell built for city commutes.', accent: '#6366f1', icon: '🎒' },
        { name: 'Daily Bugle Vintage Tee', price: 45, tag: 'CLASSIC', desc: 'Heavyweight cotton comic print with distressed wash.', accent: '#ef4444', icon: '👕' },
        { name: 'Multiverse Collector Lamp', price: 79, tag: 'FX GLOW', desc: '3D etched web sphere with live RGB ambient base.', accent: '#3b82f6', icon: '💡' },
      ],
    };
  }

  // 2. Iron Man
  if (/iron[\s-]?man|tony\s*stark|stark|jarvis|arc\s*reactor|அயன்/i.test(lower)) {
    return {
      id: 'ironman',
      label: 'Stark Arc Reactor Gold',
      bg: '#080507',
      bg2: '#1f0b0b',
      surface: 'rgba(26, 12, 12, 0.88)',
      border: 'rgba(245, 158, 11, 0.42)',
      primary: '#F59E0B',
      accent: '#22D3EE',
      text: '#FEFCE8',
      muted: '#D6B88C',
      font: 'Space Grotesk',
      brand: 'STARK·TECH',
      badge: '⚡ MARK LXXXV · ARC ONLINE',
      heroTitle: isEcommerce ? 'Engineered For Tomorrow. Built In Gold.' : 'Stark Industries Precision Lab',
      heroSub: 'High-performance titanium wearables, arc-powered desk gear, holographic audio, and bespoke crimson-gold editions.',
      ctaPrimary: isEcommerce ? 'Acquire Gear' : 'Initialize HUD',
      ctaSecondary: 'Stark ID Login',
      layoutStyle: 'bento',
      svgDecor: `<svg viewBox="0 0 420 420" class="decor-svg" aria-hidden="true">
        <defs><radialGradient id="arcg" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#22d3ee" stop-opacity="0.9"/><stop offset="35%" stop-color="#0ea5e9" stop-opacity="0.35"/><stop offset="70%" stop-color="#f59e0b" stop-opacity="0.12"/><stop offset="100%" stop-color="transparent"/></radialGradient></defs>
        <circle cx="210" cy="210" r="185" fill="url(#arcg)"/>
        <circle cx="210" cy="210" r="142" stroke="#f59e0b" stroke-width="3" stroke-dasharray="22 10" fill="none" class="spin-slow"/>
        <circle cx="210" cy="210" r="108" stroke="#22d3ee" stroke-width="6" fill="none" stroke-opacity="0.85"/>
        <circle cx="210" cy="210" r="78" stroke="#f59e0b" stroke-width="2" fill="none"/>
        <polygon points="210,145 268,245 152,245" fill="none" stroke="#e0f2fe" stroke-width="4.5"/>
        <circle cx="210" cy="210" r="24" fill="#cffafe"/>
      </svg>`,
      products: [
        { name: 'Mark 85 Arc Desk Reactor', price: 299, tag: 'SIGNATURE', desc: 'Machined alloy ring with pulsing cyan core LED.', accent: '#22d3ee', icon: '💠' },
        { name: 'Crimson-Gold Chrono Watch', price: 389, tag: 'LUXURY', desc: 'Sapphire crystal HUD dial with luminous gold hands.', accent: '#f59e0b', icon: '⌚' },
        { name: 'Repulsor Wireless Headset', price: 199, tag: 'AUDIO', desc: 'Spatial ANC sound with brushed titanium earcups.', accent: '#ef4444', icon: '🎧' },
        { name: 'HUD Smart Visor Glasses', price: 259, tag: 'TECH', desc: 'Ultra-thin polarized amber lenses with UV armor.', accent: '#fbbf24', icon: '🕶' },
        { name: 'Nano-Case Phone Shield', price: 69, tag: 'ARMOR', desc: 'Carbon-gold magnetic shell with raised camera bezel.', accent: '#f59e0b', icon: '📱' },
        { name: 'Stark Power Core Battery', price: 129, tag: 'FAST', desc: '140W GaN charging brick with glowing status arc.', accent: '#22d3ee', icon: '🔋' },
      ],
    };
  }

  // 3. Natural / Forest / Organic / Eco
  if (/natur|forest|tree|green|eco|plant|leaf|garden|organic|botanic|இயற்கை|மரம்/i.test(lower)) {
    return {
      id: 'natural',
      label: 'Botanical Forest Emerald',
      bg: '#F4FAF5',
      bg2: '#E3F2E6',
      surface: 'rgba(255, 255, 255, 0.92)',
      border: 'rgba(22, 163, 74, 0.22)',
      primary: '#15803D',
      accent: '#65A30D',
      text: '#102A18',
      muted: '#4B6B54',
      font: 'Plus Jakarta Sans',
      isLight: true,
      brand: 'VERDANT·CO',
      badge: '🌿 100% ORGANIC & SUSTAINABLE',
      heroTitle: isEcommerce ? 'Bring Calm Nature Into Daily Living' : 'Rooted In Calm, Crafted Sustainably',
      heroSub: 'Small-batch herbal skincare, hand-thrown ceramics, bamboo home essentials, and indoor botanicals delivered zero-plastic.',
      ctaPrimary: isEcommerce ? 'Explore Harvest' : 'Discover Story',
      ctaSecondary: 'Sign In',
      layoutStyle: 'editorial',
      svgDecor: `<svg viewBox="0 0 420 420" class="decor-svg" aria-hidden="true">
        <defs><linearGradient id="lfg" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#22c55e" stop-opacity="0.32"/><stop offset="100%" stop-color="#65a30d" stop-opacity="0.14"/></linearGradient></defs>
        <circle cx="210" cy="210" r="175" fill="url(#lfg)"/>
        <path d="M210 340 C120 270 110 155 210 70 C310 155 300 270 210 340Z" fill="#16a34a" fill-opacity="0.22" stroke="#15803d" stroke-width="2.5"/>
        <path d="M210 340 L210 92 M210 265 L155 225 M210 265 L265 225 M210 205 L160 170 M210 205 L260 170 M210 150 L178 126 M210 150 L242 126" stroke="#15803d" stroke-width="2.2" stroke-linecap="round"/>
      </svg>`,
      products: [
        { name: 'Matcha Clay Facial Mask', price: 34, tag: 'ORGANIC', desc: 'Mineral-rich green tea clay for radiant hydrated skin.', accent: '#16a34a', icon: '🍵' },
        { name: 'Ceramic Planter Duo', price: 58, tag: 'HANDMADE', desc: 'Matte stoneware pots with bamboo drainage trays.', accent: '#65a30d', icon: '🪴' },
        { name: 'Cedar & Moss Candle', price: 29, tag: 'SOY WAX', desc: 'Clean-burning forest botanicals in amber glass.', accent: '#0f766e', icon: '🕯' },
        { name: 'Raw Wildflower Honey', price: 22, tag: 'LOCAL', desc: 'Unfiltered mountain nectar harvested ethically.', accent: '#ca8a04', icon: '🍯' },
        { name: 'Linen Market Tote', price: 26, tag: 'ZERO WASTE', desc: 'Reinforced organic flax tote built for everyday errands.', accent: '#15803d', icon: '👜' },
        { name: 'Herbal Sleep Tea Tin', price: 19, tag: 'CALM', desc: 'Chamomile, tulsi, and lavender loose-leaf blend.', accent: '#059669', icon: '🌿' },
      ],
    };
  }

  // 4. Cyberpunk / Neon / Synth
  if (/cyber|neon|synth|vapor|matrix|hacker|future|futuristic/i.test(lower)) {
    return {
      id: 'cyberpunk',
      label: 'Cyberpunk Neon Synth',
      bg: '#05030D',
      bg2: '#130728',
      surface: 'rgba(13, 8, 34, 0.88)',
      border: 'rgba(0, 245, 212, 0.4)',
      primary: '#00F5D4',
      accent: '#FF007F',
      text: '#F5F3FF',
      muted: '#A5B4FC',
      font: 'JetBrains Mono',
      brand: 'NEON//GRID',
      badge: '◆ SYSTEM 2099 · LIVE',
      heroTitle: 'Future-Ready Streetwear & Cyber Gear',
      heroSub: 'Optical-grade visors, glowing modular packs, mechanical peripherals, and high-voltage synth accessories.',
      ctaPrimary: 'Launch Store',
      ctaSecondary: 'Terminal Login',
      layoutStyle: 'grid',
      svgDecor: `<svg viewBox="0 0 420 420" class="decor-svg" aria-hidden="true">
        <defs><linearGradient id="cyg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#00f5d4"/><stop offset="100%" stop-color="#ff007f"/></linearGradient></defs>
        <polygon points="210,30 370,120 370,300 210,390 50,300 50,120" fill="none" stroke="url(#cyg)" stroke-width="3"/>
        <polygon points="210,80 325,145 325,275 210,340 95,275 95,145" fill="none" stroke="#00f5d4" stroke-opacity="0.45" stroke-width="1.6" class="spin-slow"/>
        <circle cx="210" cy="210" r="48" fill="url(#cyg)" fill-opacity="0.28"/>
      </svg>`,
      products: [
        { name: 'Holo-Matrix Keyboard', price: 189, tag: 'RGB', desc: 'Hot-swap tactile switches with per-key cyan underglow.', accent: '#00f5d4', icon: '⌨' },
        { name: 'Synthwave Bomber Jacket', price: 149, tag: 'CYBER', desc: 'Reflective seam windbreaker with neon zipper pulls.', accent: '#ff007f', icon: '🧥' },
        { name: 'Plasma Desk Lightbar', price: 79, tag: 'SYNC', desc: 'Sound-reactive LED bar with zero-glare diffuser.', accent: '#8b5cf6', icon: '⚡' },
        { name: 'Pulse Gaming Mouse', price: 99, tag: 'PRO', desc: '49g wireless chassis with 8KHz optical sensor.', accent: '#00f5d4', icon: '🖱' },
        { name: 'Neon Acrylic Frame', price: 65, tag: 'DECOR', desc: 'Edge-lit laser geometry panel for studio desks.', accent: '#f43f5e', icon: '✨' },
        { name: 'Ghost Shell Earbuds', price: 139, tag: 'LOW LAT', desc: 'Transparent shell buds with spatial cyber EQ.', accent: '#22d3ee', icon: '🎧' },
      ],
    };
  }

  // 5. Space / Galaxy / Ocean / Sunset / Luxury / Minimal / Glassmorphism / Dynamic fallback
  const palettes: ThemeSpec[] = [
    {
      id: 'space',
      label: 'Deep Galaxy Nebula',
      bg: '#040614',
      bg2: '#110D2F',
      surface: 'rgba(15, 20, 48, 0.86)',
      border: 'rgba(129, 140, 248, 0.35)',
      primary: '#818CF8',
      accent: '#38BDF8',
      text: '#F8FAFC',
      muted: '#94A3B8',
      font: 'Plus Jakarta Sans',
      brand: 'ORBIT·LAB',
      badge: '✦ COSMIC COLLECTION',
      heroTitle: 'Design Beyond The Horizon',
      heroSub: 'Nebula-inspired lifestyle products, smart desk lighting, and ultra-minimal accessories crafted for dreamers.',
      ctaPrimary: 'Explore Collection',
      ctaSecondary: 'Member Access',
      layoutStyle: 'bento',
      svgDecor: `<svg viewBox="0 0 420 420" class="decor-svg" aria-hidden="true">
        <circle cx="210" cy="210" r="95" fill="#4f46e5" fill-opacity="0.35"/>
        <ellipse cx="210" cy="210" rx="175" ry="52" transform="rotate(-18 210 210)" fill="none" stroke="#38bdf8" stroke-width="3" stroke-opacity="0.7"/>
        <circle cx="110" cy="110" r="4" fill="#fff"/><circle cx="315" cy="95" r="3" fill="#38bdf8"/><circle cx="330" cy="310" r="4" fill="#a78bfa"/>
      </svg>`,
      products: [
        { name: 'Orbital Moon Lamp', price: 68, tag: 'GLOW', desc: 'Magnetic levitating sphere with soft cosmic light.', accent: '#818cf8', icon: '🌙' },
        { name: 'Nebula Acoustic Mat', price: 42, tag: 'DESK', desc: 'Stitched wool desk mat with subtle star grid.', accent: '#38bdf8', icon: '✦' },
        { name: 'Starlight Glass Tumbler', price: 34, tag: 'NEW', desc: 'Double-walled iridescent glass for cold brews.', accent: '#a855f7', icon: '🥤' },
        { name: 'Cosmos Travel Pack', price: 129, tag: 'PRO', desc: 'Weatherproof cabin pack with padded tech vault.', accent: '#6366f1', icon: '🧳' },
        { name: 'Aurora Ambient Strip', price: 54, tag: 'RGB', desc: 'Smart addressable strip for seamless studio glow.', accent: '#22d3ee', icon: '🌈' },
        { name: 'Galaxy Ceramic Mug', price: 24, tag: 'CRAFT', desc: 'Speckled midnight glaze fired in small batches.', accent: '#818cf8', icon: '☕' },
      ],
    },
    {
      id: 'luxury',
      label: 'Obsidian Gold Luxury',
      bg: '#09090B',
      bg2: '#171310',
      surface: 'rgba(24, 21, 18, 0.9)',
      border: 'rgba(217, 178, 95, 0.36)',
      primary: '#D9B25F',
      accent: '#F5E6C4',
      text: '#FAF8F5',
      muted: '#A8A29E',
      font: 'Plus Jakarta Sans',
      brand: 'ATELIER·NOIR',
      badge: '◆ PRIVATE EDITION',
      heroTitle: 'Timeless Craft. Quiet Confidence.',
      heroSub: 'Architectural objects, hand-finished leather goods, and refined daily essentials curated for modern connoisseurs.',
      ctaPrimary: 'Shop Archive',
      ctaSecondary: 'VIP Sign In',
      layoutStyle: 'editorial',
      svgDecor: `<svg viewBox="0 0 420 420" class="decor-svg" aria-hidden="true">
        <rect x="95" y="95" width="230" height="230" transform="rotate(45 210 210)" fill="none" stroke="#d9b25f" stroke-width="2.5" stroke-opacity="0.7"/>
        <circle cx="210" cy="210" r="95" fill="none" stroke="#f5e6c4" stroke-opacity="0.4" stroke-width="1.5"/>
      </svg>`,
      products: [
        { name: 'Noir Leather Weekender', price: 420, tag: 'ATELIER', desc: 'Full-grain Italian calfskin with brushed brass zips.', accent: '#d9b25f', icon: '👜' },
        { name: 'Brushed Brass Pen', price: 95, tag: 'CRAFT', desc: 'Precision-weighted fountain pen with velvet box.', accent: '#eab308', icon: '✒' },
        { name: 'Oud & Amber Perfume', price: 165, tag: 'RESERVE', desc: 'Aged cedarwood notes in heavy smoked glass.', accent: '#f59e0b', icon: '✨' },
        { name: 'Obsidian Watch Case', price: 140, tag: 'LIMITED', desc: 'Suede-lined 3-slot travel roll for fine timepieces.', accent: '#d9b25f', icon: '⌚' },
        { name: 'Cashmere Throw Blanket', price: 240, tag: 'SOFT', desc: 'Hand-loomed Mongolian wool in warm charcoal.', accent: '#a8a29e', icon: '🧣' },
        { name: 'Marble Espresso Set', price: 88, tag: 'HOME', desc: 'Carved stone tray with dual matte porcelain cups.', accent: '#f5e6c4', icon: '☕' },
      ],
    },
    {
      id: 'ocean',
      label: 'Deep Ocean Breeze',
      bg: '#04121B',
      bg2: '#06263A',
      surface: 'rgba(8, 32, 48, 0.85)',
      border: 'rgba(56, 189, 248, 0.34)',
      primary: '#0EA5E9',
      accent: '#2DD4BF',
      text: '#F0F9FF',
      muted: '#7DD3FC',
      font: 'Plus Jakarta Sans',
      brand: 'TIDAL·WAVE',
      badge: '〰 COASTAL DROP',
      heroTitle: 'Clean Lines Shaped By The Tide',
      heroSub: 'Salt-resistant gear, breathable resort wear, and calm oceanic interiors engineered for endless clarity.',
      ctaPrimary: 'Browse Drop',
      ctaSecondary: 'Sign In',
      layoutStyle: 'split',
      svgDecor: `<svg viewBox="0 0 420 420" class="decor-svg" aria-hidden="true">
        <circle cx="210" cy="210" r="150" fill="#0ea5e9" fill-opacity="0.16"/>
        <path d="M50 220 Q130 150 210 220 T370 220" stroke="#2dd4bf" stroke-width="4" fill="none"/>
        <path d="M50 258 Q130 188 210 258 T370 258" stroke="#38bdf8" stroke-width="3" fill="none" stroke-opacity="0.65"/>
      </svg>`,
      products: [
        { name: 'Tide Insulated Bottle', price: 38, tag: 'ECO', desc: '36-hour ice retention with powder-coat grip.', accent: '#0ea5e9', icon: '💧' },
        { name: 'Coral Reef Linen Shirt', price: 78, tag: 'SUMMER', desc: 'Airy breathable weave dyed in mineral teal.', accent: '#2dd4bf', icon: '👕' },
        { name: 'Wave Polarized Shades', price: 112, tag: 'UV400', desc: 'Floating frame design built for open water.', accent: '#38bdf8', icon: '🕶' },
        { name: 'DryShell Daypack', price: 94, tag: 'SEALED', desc: 'Roll-top waterproof pack with welded seams.', accent: '#06b6d4', icon: '🎒' },
        { name: 'Sea Salt Room Mist', price: 28, tag: 'FRESH', desc: 'Crisp bergamot and coastal eucalyptus blend.', accent: '#2dd4bf', icon: '🌊' },
        { name: 'Harbor Knit Beanie', price: 32, tag: 'SOFT', desc: 'Recycled ocean yarn ribbed fisherman cap.', accent: '#0ea5e9', icon: '🧢' },
      ],
    },
  ];

  // Match explicit keywords or pick deterministically
  let chosen = palettes[seed % palettes.length];
  if (/luxury|gold|watch|royal|elegant|fashion/i.test(lower)) chosen = palettes[1];
  else if (/ocean|sea|water|blue|wave|beach|aqua/i.test(lower)) chosen = palettes[2];
  else if (/space|galaxy|star|moon|orbit|cosmos/i.test(lower)) chosen = palettes[0];

  // Adapt hero/title to the actual prompt!
  const cleanedSubject = prompt
    .replace(/\b(create|build|make|generate|design|a|an|the|website|web\s*app|site|page|theme|styled?|for\s+me|please|with)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (cleanedSubject.length > 2) {
    const cap = cleanedSubject.charAt(0).toUpperCase() + cleanedSubject.slice(1, 46);
    chosen = {
      ...chosen,
      heroTitle: isDashboard
        ? `${cap} Command Center`
        : isPortfolio
          ? `${cap} Creative Studio`
          : isLogin
            ? `Welcome To ${cap}`
            : `${cap} Experience`,
      brand: cleanedSubject.split(' ').slice(0, 2).join('·').toUpperCase().slice(0, 14) || chosen.brand,
    };
  }

  return chosen;
}

export function generateDynamicWebsite(prompt: string): GeneratedSiteResult {
  const spec = buildThemeSpec(prompt);
  const safeTitle = escapeHtml(spec.heroTitle);
  const safeSub = escapeHtml(spec.heroSub);
  const safeBrand = escapeHtml(spec.brand);
  const safeBadge = escapeHtml(spec.badge);
  const safePrompt = escapeHtml(prompt.slice(0, 120));
  const productsJson = JSON.stringify(spec.products);

  const css = `
    :root {
      --bg: ${spec.bg};
      --bg2: ${spec.bg2};
      --surface: ${spec.surface};
      --border: ${spec.border};
      --primary: ${spec.primary};
      --accent: ${spec.accent};
      --text: ${spec.text};
      --muted: ${spec.muted};
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html { scroll-behavior: smooth; }
    body {
      font-family: '${spec.font}', system-ui, -apple-system, sans-serif;
      background: radial-gradient(1200px 680px at 85% -10%, color-mix(in srgb, var(--primary) 26%, transparent), transparent 60%),
                  radial-gradient(900px 520px at -5% 30%, color-mix(in srgb, var(--accent) 18%, transparent), transparent 60%),
                  linear-gradient(160deg, var(--bg), var(--bg2));
      color: var(--text);
      min-height: 100vh;
      overflow-x: hidden;
    }
    .nav {
      position: sticky; top: 0; z-index: 40;
      display: flex; align-items: center; justify-content: space-between;
      padding: 16px 6vw;
      background: color-mix(in srgb, var(--bg) 78%, transparent);
      backdrop-filter: blur(18px);
      border-bottom: 1px solid var(--border);
    }
    .brand { font-weight: 800; letter-spacing: 0.14em; font-size: 16px; display: flex; align-items: center; gap: 10px; }
    .brand-dot { width: 10px; height: 10px; border-radius: 999px; background: linear-gradient(135deg, var(--primary), var(--accent)); box-shadow: 0 0 16px var(--primary); }
    .nav-links { display: flex; gap: 22px; font-size: 13px; font-weight: 600; color: var(--muted); }
    .nav-links a { color: inherit; text-decoration: none; transition: color 0.2s; }
    .nav-links a:hover { color: var(--text); }
    .nav-actions { display: flex; align-items: center; gap: 10px; }
    .btn {
      border: 1px solid var(--border); background: var(--surface); color: var(--text);
      padding: 10px 18px; border-radius: 12px; font-weight: 700; font-size: 13px;
      cursor: pointer; transition: transform 0.18s ease, box-shadow 0.2s ease, border-color 0.2s;
    }
    .btn:hover { transform: translateY(-2px); border-color: var(--primary); box-shadow: 0 8px 24px color-mix(in srgb, var(--primary) 28%, transparent); }
    .btn-primary {
      background: linear-gradient(135deg, var(--primary), var(--accent));
      color: ${spec.isLight ? '#ffffff' : '#06070c'};
      border-color: transparent;
      box-shadow: 0 0 26px color-mix(in srgb, var(--primary) 42%, transparent);
    }
    .hero {
      padding: 72px 6vw 52px;
      display: grid; grid-template-columns: ${spec.layoutStyle === 'editorial' ? '1fr' : '1.15fr 0.85fr'};
      align-items: center; gap: 40px; max-width: 1320px; margin: 0 auto;
      ${spec.layoutStyle === 'editorial' ? 'text-align: center; justify-items: center;' : ''}
    }
    .badge {
      display: inline-flex; align-items: center; gap: 8px;
      padding: 6px 14px; border-radius: 999px; font-size: 11px; font-weight: 800; letter-spacing: 0.08em;
      background: color-mix(in srgb, var(--primary) 16%, transparent);
      border: 1px solid var(--border); color: var(--primary);
      margin-bottom: 18px;
    }
    h1 { font-size: clamp(34px, 5.2vw, 62px); line-height: 1.04; font-weight: 900; letter-spacing: -0.02em; margin-bottom: 18px; }
    .hero p { font-size: 16px; line-height: 1.65; color: var(--muted); max-width: 560px; margin-bottom: 28px; }
    .cta-row { display: flex; flex-wrap: wrap; gap: 12px; ${spec.layoutStyle === 'editorial' ? 'justify-content: center;' : ''} }
    .decor-wrap { display: flex; align-items: center; justify-content: center; position: relative; }
    .decor-svg { width: min(360px, 80vw); height: auto; filter: drop-shadow(0 0 42px color-mix(in srgb, var(--primary) 38%, transparent)); animation: floatY 5.5s ease-in-out infinite; }
    .spin-slow { transform-origin: 210px 210px; animation: spin360 18s linear infinite; }
    @keyframes floatY { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-14px); } }
    @keyframes spin360 { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
    .section { max-width: 1320px; margin: 0 auto; padding: 32px 6vw 80px; }
    .toolbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 14px; margin-bottom: 24px; }
    .search-input {
      background: var(--surface); border: 1px solid var(--border); color: var(--text);
      padding: 10px 14px; border-radius: 12px; min-width: 240px; outline: none; font-size: 13px;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
      gap: 20px;
    }
    .card {
      background: var(--surface); border: 1px solid var(--border); border-radius: 20px;
      padding: 20px; display: flex; flex-direction: column; gap: 12px;
      transition: transform 0.22s ease, box-shadow 0.24s ease, border-color 0.22s;
      position: relative; overflow: hidden;
    }
    .card:hover { transform: translateY(-6px); border-color: var(--primary); box-shadow: 0 20px 44px -12px color-mix(in srgb, var(--primary) 36%, transparent); }
    .card-art {
      height: 148px; border-radius: 14px; display: flex; align-items: center; justify-content: center;
      font-size: 56px; position: relative;
      border: 1px solid rgba(255,255,255,0.08);
    }
    .card-tag {
      position: absolute; top: 10px; left: 10px; font-size: 10px; font-weight: 800;
      padding: 4px 8px; border-radius: 999px; background: rgba(0,0,0,0.45); color: #fff; letter-spacing: 0.06em;
    }
    .card-title { font-size: 16px; font-weight: 800; }
    .card-desc { font-size: 13px; color: var(--muted); line-height: 1.5; flex: 1; }
    .card-foot { display: flex; align-items: center; justify-content: space-between; margin-top: 6px; }
    .price { font-size: 18px; font-weight: 900; color: var(--primary); }
    .drawer, .modal-backdrop {
      position: fixed; inset: 0; background: rgba(0,0,0,0.64); backdrop-filter: blur(8px);
      display: none; z-index: 80;
    }
    .drawer.open { display: flex; justify-content: flex-end; }
    .drawer-panel {
      width: min(390px, 100vw); height: 100%; background: var(--bg2);
      border-left: 1px solid var(--border); padding: 24px; display: flex; flex-direction: column; gap: 16px;
    }
    .modal-backdrop.open { display: flex; align-items: center; justify-content: center; padding: 20px; }
    .modal-box {
      width: min(400px, 100%); background: var(--bg2); border: 1px solid var(--border);
      border-radius: 22px; padding: 28px; display: flex; flex-direction: column; gap: 14px;
      box-shadow: 0 24px 64px rgba(0,0,0,0.55);
    }
    .field {
      width: 100%; background: var(--surface); border: 1px solid var(--border); color: var(--text);
      padding: 11px 14px; border-radius: 12px; font-size: 13px; outline: none;
    }
    .cart-items { flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: 10px; }
    .cart-row { display: flex; justify-content: space-between; align-items: center; padding: 12px; border-radius: 12px; background: var(--surface); border: 1px solid var(--border); font-size: 13px; }
    .footer { border-top: 1px solid var(--border); padding: 26px 6vw; text-align: center; color: var(--muted); font-size: 12px; }
    @media (max-width: 820px) {
      .hero { grid-template-columns: 1fr; text-align: center; padding-top: 40px; }
      .cta-row { justify-content: center; }
      .nav-links { display: none; }
    }
  `.trim();

  const js = `
    const PRODUCTS = ${productsJson};
    let cart = [];
    let query = '';
    function renderProducts() {
      const grid = document.getElementById('productGrid');
      const filtered = PRODUCTS.filter(p => (p.name + ' ' + p.desc + ' ' + p.tag).toLowerCase().includes(query.toLowerCase()));
      grid.innerHTML = filtered.map((p, idx) => \`
        <article class="card">
          <div class="card-art" style="background: radial-gradient(circle at 30% 25%, \${p.accent}55, transparent 70%), linear-gradient(135deg, \${p.accent}22, rgba(0,0,0,0.18));">
            <span class="card-tag">\${p.tag}</span>
            <span>\${p.icon}</span>
          </div>
          <div class="card-title">\${p.name}</div>
          <div class="card-desc">\${p.desc}</div>
          <div class="card-foot">
            <span class="price">$\${p.price}</span>
            <button class="btn btn-primary" onclick="addToCart(\${idx})">Add +</button>
          </div>
        </article>
      \`).join('');
    }
    function addToCart(idx) {
      const item = PRODUCTS[idx];
      if (!item) return;
      cart.push(item);
      updateCartUI();
      openCart();
    }
    function removeFromCart(i) { cart.splice(i, 1); updateCartUI(); }
    function updateCartUI() {
      document.getElementById('cartCount').textContent = cart.length;
      const list = document.getElementById('cartItems');
      const total = cart.reduce((s, it) => s + it.price, 0);
      document.getElementById('cartTotal').textContent = '$' + total.toFixed(2);
      list.innerHTML = cart.length === 0
        ? '<p style="color:var(--muted);font-size:13px;">Your bag is empty. Add items from the collection.</p>'
        : cart.map((it, i) => \`<div class="cart-row"><div><strong>\${it.icon} \${it.name}</strong><div style="color:var(--muted)">$\${it.price}</div></div><button class="btn" onclick="removeFromCart(\${i})">✕</button></div>\`).join('');
    }
    function openCart() { document.getElementById('cartDrawer').classList.add('open'); }
    function closeCart() { document.getElementById('cartDrawer').classList.remove('open'); }
    function openLogin() { document.getElementById('loginModal').classList.add('open'); }
    function closeLogin() { document.getElementById('loginModal').classList.remove('open'); }
    function submitLogin(e) {
      e.preventDefault();
      document.getElementById('loginStatus').textContent = '✓ Signed in successfully!';
      setTimeout(closeLogin, 900);
    }
    function checkout() {
      if (!cart.length) return;
      document.getElementById('checkoutMsg').textContent = '✓ Order confirmed for ' + cart.length + ' item(s)!';
      cart = [];
      updateCartUI();
    }
    document.getElementById('searchInput').addEventListener('input', (e) => { query = e.target.value; renderProducts(); });
    renderProducts();
    updateCartUI();
  `.trim();

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle} · ${safeBrand}</title>
  <style>${css}</style>
</head>
<body>
  <header class="nav">
    <div class="brand"><span class="brand-dot"></span><span>${safeBrand}</span></div>
    <nav class="nav-links">
      <a href="#featured">Collection</a>
      <a href="#featured">New Drops</a>
      <a href="#about">About</a>
    </nav>
    <div class="nav-actions">
      <button class="btn" onclick="openLogin()">Login</button>
      <button class="btn btn-primary" onclick="openCart()">Bag (<span id="cartCount">0</span>)</button>
    </div>
  </header>

  <section class="hero">
    <div>
      <div class="badge">${safeBadge}</div>
      <h1>${safeTitle}</h1>
      <p>${safeSub}</p>
      <div class="cta-row">
        <a href="#featured" class="btn btn-primary" style="text-decoration:none;">${escapeHtml(spec.ctaPrimary)}</a>
        <button class="btn" onclick="openLogin()">${escapeHtml(spec.ctaSecondary)}</button>
      </div>
    </div>
    <div class="decor-wrap">${spec.svgDecor}</div>
  </section>

  <section id="featured" class="section">
    <div class="toolbar">
      <div>
        <h2 style="font-size:24px;font-weight:800;">Curated Collection</h2>
        <p style="font-size:13px;color:var(--muted);">Theme generated for: "${safePrompt}"</p>
      </div>
      <input id="searchInput" class="search-input" type="search" placeholder="Search products..." />
    </div>
    <div id="productGrid" class="grid"></div>
  </section>

  <footer id="about" class="footer">
    © ${new Date().getFullYear()} ${safeBrand} · Custom ${escapeHtml(spec.label)} Experience
  </footer>

  <!-- Cart Drawer -->
  <div id="cartDrawer" class="drawer" onclick="if(event.target===this)closeCart()">
    <aside class="drawer-panel">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <h3 style="font-size:18px;font-weight:800;">Shopping Bag</h3>
        <button class="btn" onclick="closeCart()">Close</button>
      </div>
      <div id="cartItems" class="cart-items"></div>
      <div style="border-top:1px solid var(--border);padding-top:14px;display:flex;flex-direction:column;gap:10px;">
        <div style="display:flex;justify-content:space-between;font-weight:800;">
          <span>Total</span><span id="cartTotal">$0.00</span>
        </div>
        <div id="checkoutMsg" style="font-size:12px;color:#22c55e;"></div>
        <button class="btn btn-primary" onclick="checkout()">Complete Checkout</button>
      </div>
    </aside>
  </div>

  <!-- Login Modal -->
  <div id="loginModal" class="modal-backdrop" onclick="if(event.target===this)closeLogin()">
    <form class="modal-box" onsubmit="submitLogin(event)">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <h3 style="font-size:18px;font-weight:800;">${safeBrand} Login</h3>
        <button type="button" class="btn" onclick="closeLogin()">✕</button>
      </div>
      <input class="field" type="email" required placeholder="you@example.com" />
      <input class="field" type="password" required placeholder="Password" />
      <div id="loginStatus" style="font-size:12px;color:#22c55e;"></div>
      <button type="submit" class="btn btn-primary">Sign In</button>
    </form>
  </div>

  <script>${js}</script>
</body>
</html>`;

  return {
    projectName: spec.brand.replace('·', ' '),
    themeLabel: spec.label,
    summary: `Generated a custom ${spec.label} website with original SVG artwork, responsive layout, product search, interactive cart drawer, login modal, and checkout flow.`,
    html,
    palette: {
      bg: spec.bg,
      surface: spec.surface,
      primary: spec.primary,
      accent: spec.accent,
      text: spec.text,
      muted: spec.muted,
    },
    files: [
      { path: 'index.html', content: html },
      { path: 'styles.css', content: css },
      { path: 'app.js', content: js },
    ],
  };
}

export function shouldUseDynamicSiteGenerator(prompt: string): boolean {
  const lower = prompt.toLowerCase();
  return (
    /(create|build|make|generate|design|உருவாக்கு|கிரியேட்)/i.test(lower) &&
    /(website|web\s*app|e-?commerce|store|shop|landing\s*page|portfolio|theme\s+website|spider[\s-]?man|iron[\s-]?man|natural\s+theme|cyberpunk|galaxy|luxury|ocean|வெப்சைட்|ஷாப்|கடை)/i.test(
      lower
    )
  );
}
