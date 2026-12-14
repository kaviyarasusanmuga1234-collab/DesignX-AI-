/**
 * Open-Source UI/UX Pro Max Design System & Reasoning Engine
 * (Inspired by nextlevelbuilder/ui-ux-pro-max-skill)
 *
 * Provides curated industry UI styles, 60-30-10 color tokens, typography pairings,
 * reasoning rules, automated UX audit checks, and 1-click application onto canvas frames.
 */

import { DesignElement, DesignFrame } from '../types/design';
import { polishFrameContrast } from './responsiveReflow';

export interface ProMaxStylePack {
  id: string;
  name: string;
  industry: string;
  styleTag: 'Minimalism' | 'Glassmorphism' | 'Bento' | 'Brutalism' | 'Editorial' | 'Fintech' | 'Commerce';
  description: string;
  tokens: {
    background: string;
    surface: string;
    surfaceBorder: string;
    textPrimary: string;
    textMuted: string;
    accent: string;
    accentText: string;
    gradient: string;
    radius: number;
    glassmorphism: boolean;
  };
  typography: {
    displayFont: string;
    bodyFont: string;
    monoFont: string;
  };
  reasoningRules: string[];
  antiPatterns: string[];
}

export const UI_UX_PRO_MAX_STYLES: ProMaxStylePack[] = [
  {
    id: 'pro-spatial-glass',
    name: 'Spatial Dark Glass',
    industry: 'AI Tools & Creative SaaS',
    styleTag: 'Glassmorphism',
    description: 'Deep midnight canvas with frosted translucent cards, crisp hairline borders, and cyan-indigo focal actions.',
    tokens: {
      background: '#080C18',
      surface: '#121933',
      surfaceBorder: '#2A3866',
      textPrimary: '#F8FAFC',
      textMuted: '#94A3B8',
      accent: '#6366F1',
      accentText: '#FFFFFF',
      gradient: 'linear-gradient(135deg, #090E1E 0%, #15173B 55%, #0B2538 100%)',
      radius: 16,
      glassmorphism: true,
    },
    typography: { displayFont: 'Outfit', bodyFont: 'Plus Jakarta Sans', monoFont: 'JetBrains Mono' },
    reasoningRules: [
      '60% deep obsidian canvas, 30% translucent slate surfaces, 10% indigo/cyan CTA accent.',
      'Maintain >= 4.5:1 contrast on frosted layers with subtle border luminance.',
    ],
    antiPatterns: ['Avoid stacked blurs inside blurs', 'Never use neon magenta on every card'],
  },
  {
    id: 'pro-minimal-swiss',
    name: 'Minimal Swiss Clean',
    industry: 'B2B SaaS & Productivity',
    styleTag: 'Minimalism',
    description: 'High-clarity alabaster canvas, crisp slate ink typography, sharp hairlines, and focused cobalt CTAs.',
    tokens: {
      background: '#F8FAFC',
      surface: '#FFFFFF',
      surfaceBorder: '#E2E8F0',
      textPrimary: '#0F172A',
      textMuted: '#475569',
      accent: '#2563EB',
      accentText: '#FFFFFF',
      gradient: 'linear-gradient(180deg, #FFFFFF 0%, #F1F5F9 100%)',
      radius: 10,
      glassmorphism: false,
    },
    typography: { displayFont: 'Plus Jakarta Sans', bodyFont: 'DM Sans', monoFont: 'IBM Plex Mono' },
    reasoningRules: [
      'Separate cards with generous whitespace and 1px hairline borders instead of heavy shadows.',
      'Limit display typography to 2 font weights (400 & 700).',
    ],
    antiPatterns: ['Avoid dark text on mid-gray surfaces', 'No decorative status dots'],
  },
  {
    id: 'pro-bento-analytics',
    name: 'Bento Grid Intelligence',
    industry: 'Analytics & Executive Dashboards',
    styleTag: 'Bento',
    description: 'Structured dark charcoal modular grid with emerald positive deltas and tabular monospace numerals.',
    tokens: {
      background: '#090D16',
      surface: '#111827',
      surfaceBorder: '#1F2937',
      textPrimary: '#F9FAFB',
      textMuted: '#9CA3AF',
      accent: '#10B981',
      accentText: '#052E16',
      gradient: 'linear-gradient(155deg, #090D16 0%, #111827 70%, #06281E 100%)',
      radius: 14,
      glassmorphism: false,
    },
    typography: { displayFont: 'DM Sans', bodyFont: 'Plus Jakarta Sans', monoFont: 'JetBrains Mono' },
    reasoningRules: [
      'Use tabular-nums on all KPI cards and financial metrics.',
      'Highlight only the primary conversion or refresh action in emerald.',
    ],
    antiPatterns: ['No cards nested inside cards', 'Avoid cluttering more than 4 KPIs per row'],
  },
  {
    id: 'pro-ecommerce-vivid',
    name: 'Commerce High-Convert',
    industry: 'E-Commerce & Retail Storefront',
    styleTag: 'Commerce',
    description: 'Warm clean product stage with crisp price hierarchy, high-contrast Add-to-Cart CTAs, and trust spacing.',
    tokens: {
      background: '#FFFFFF',
      surface: '#F4F4F5',
      surfaceBorder: '#E4E4E7',
      textPrimary: '#18181B',
      textMuted: '#52525B',
      accent: '#EA580C',
      accentText: '#FFFFFF',
      gradient: 'linear-gradient(160deg, #FFFFFF 0%, #FFF7ED 100%)',
      radius: 12,
      glassmorphism: false,
    },
    typography: { displayFont: 'Montserrat', bodyFont: 'Poppins', monoFont: 'Fira Code' },
    reasoningRules: [
      'Ensure Add-to-Cart / Buy Now CTAs meet >= 44px touch height on mobile.',
      'Keep product titles concise and prices bold with clear discount contrast.',
    ],
    antiPatterns: ['Avoid competing banners above the fold', 'No low-contrast price tags'],
  },
  {
    id: 'pro-fintech-terminal',
    name: 'OpenBB FinTech Terminal',
    industry: 'Trading, Banking & Crypto',
    styleTag: 'Fintech',
    description: 'Zero-glare midnight carbon terminal palette with crisp cyan/amber data hierarchy and tight structural borders.',
    tokens: {
      background: '#050811',
      surface: '#0C1222',
      surfaceBorder: '#1E293B',
      textPrimary: '#E2E8F0',
      textMuted: '#64748B',
      accent: '#06B6D4',
      accentText: '#042F2E',
      gradient: 'linear-gradient(160deg, #050811 0%, #0C152B 100%)',
      radius: 8,
      glassmorphism: false,
    },
    typography: { displayFont: 'Space Grotesk', bodyFont: 'IBM Plex Mono', monoFont: 'IBM Plex Mono' },
    reasoningRules: [
      'Pair numeric status colors with explicit +/- signs or icons for color-blind accessibility.',
      'Prefer compact 8px border-radius for high-density data panels.',
    ],
    antiPatterns: ['Never signal losses/gains by hue alone', 'Avoid rounded pill blobs on order rows'],
  },
  {
    id: 'pro-luxury-editorial',
    name: 'Luxury Editorial Serif',
    industry: 'Fashion, Architecture & Publishing',
    styleTag: 'Editorial',
    description: 'Warm parchment gallery canvas with refined Playfair headlines, generous negative space, and espresso accents.',
    tokens: {
      background: '#FAF8F5',
      surface: '#F2EFE9',
      surfaceBorder: '#DED8CE',
      textPrimary: '#1C1917',
      textMuted: '#57534E',
      accent: '#292524',
      accentText: '#FAF8F5',
      gradient: 'linear-gradient(180deg, #FAF8F5 0%, #EFEAE1 100%)',
      radius: 4,
      glassmorphism: false,
    },
    typography: { displayFont: 'Playfair Display', bodyFont: 'Lora', monoFont: 'IBM Plex Mono' },
    reasoningRules: [
      'Maintain generous 24px–40px vertical breathing room between editorial blocks.',
      'Pair high-contrast serif display headings with restrained monochrome buttons.',
    ],
    antiPatterns: ['No neon gradients or bubbly rounded pills', 'Avoid cramped text lines (>75ch)'],
  },
  {
    id: 'pro-neo-brutal',
    name: 'Neo-Brutalist Bold',
    industry: 'Creator Portfolios & Indie Apps',
    styleTag: 'Brutalism',
    description: 'Punchy lime/amber highlights on crisp white/ink blocks with strong dark borders and unmistakable hierarchy.',
    tokens: {
      background: '#FFFDF7',
      surface: '#FACC15',
      surfaceBorder: '#0F172A',
      textPrimary: '#09090B',
      textMuted: '#27272A',
      accent: '#7C3AED',
      accentText: '#FFFFFF',
      gradient: 'linear-gradient(135deg, #FFFDF7 0%, #FEF08A 100%)',
      radius: 6,
      glassmorphism: false,
    },
    typography: { displayFont: 'Unbounded', bodyFont: 'DM Sans', monoFont: 'JetBrains Mono' },
    reasoningRules: [
      'Use crisp 2px solid ink borders and unmistakable button contrast.',
      'Balance bold accent cards with plenty of neutral cream breathing space.',
    ],
    antiPatterns: ['Avoid blurry glass shadows on hard-edged brutalist cards'],
  },
];

export interface UXAuditFinding {
  id: string;
  severity: 'warn' | 'fixable';
  title: string;
  detail: string;
}

export function auditFrameWithProMax(frame: DesignFrame): UXAuditFinding[] {
  const findings: UXAuditFinding[] = [];
  const isMobile =
    frame.device === 'mobile' || frame.device === 'iphone' || frame.device === 'android';

  for (const el of frame.elements) {
    if (isMobile && (el.type === 'button' || el.type === 'input' || el.type === 'password') && el.height < 44) {
      findings.push({
        id: `touch_${el.id}`,
        severity: 'fixable',
        title: `Small touch target: "${el.name}" (${el.height}px)`,
        detail: 'Mobile buttons & inputs should be >= 44px tall for comfortable thumb tapping.',
      });
    }
    if (el.type === 'text' && el.style.fontSize < 12) {
      findings.push({
        id: `font_${el.id}`,
        severity: 'fixable',
        title: `Tiny body font on "${el.name}" (${el.style.fontSize}px)`,
        detail: 'Keep readable copy at >= 12px (14px+ recommended on mobile).',
      });
    }
    if (el.x + el.width > frame.width + 2) {
      findings.push({
        id: `clip_${el.id}`,
        severity: 'fixable',
        title: `Horizontal overflow on "${el.name}"`,
        detail: `Extends past ${frame.width}px frame edge.`,
      });
    }
  }

  return findings.slice(0, 10);
}

export function applyProMaxStyleToFrame(
  frame: DesignFrame,
  pack: ProMaxStylePack,
  fixUxIssues = true
): DesignFrame {
  const t = pack.tokens;
  const isMobile =
    frame.device === 'mobile' || frame.device === 'iphone' || frame.device === 'android';

  const nextElements: DesignElement[] = frame.elements.map((el) => {
    const isCta = el.type === 'button';
    const isCard =
      el.type === 'card' ||
      el.type === 'product-card' ||
      el.type === 'pricing-card' ||
      el.type === 'profile-card' ||
      el.type === 'modal' ||
      el.type === 'form';
    const isBar = el.type === 'navbar' || el.type === 'header' || el.type === 'footer';
    const isInput = el.type === 'input' || el.type === 'password' || el.type === 'searchbar';

    const nextHeight =
      fixUxIssues && isMobile && (isCta || isInput)
        ? Math.max(44, el.height)
        : el.height;
    const nextWidth = fixUxIssues ? Math.min(el.width, Math.max(80, frame.width - 24)) : el.width;
    const nextX =
      fixUxIssues && !isBar && el.x + nextWidth > frame.width - 12
        ? Math.max(16, frame.width - nextWidth - 16)
        : el.x;
    const nextFontSize =
      fixUxIssues && el.type === 'text' && el.style.fontSize < 13
        ? 14
        : el.style.fontSize;

    return {
      ...el,
      x: nextX,
      width: nextWidth,
      height: nextHeight,
      style: {
        ...el.style,
        fontFamily:
          el.style.fontSize >= 20 ? pack.typography.displayFont : pack.typography.bodyFont,
        fontSize: nextFontSize,
        borderRadius:
          isBar ? 0 : Math.min(t.radius, el.style.borderRadius || t.radius),
        backgroundColor: isCta
          ? t.accent
          : isCard || isBar || isInput
            ? t.surface
            : el.style.backgroundColor,
        color: isCta ? t.accentText : t.textPrimary,
        borderColor: t.surfaceBorder,
        borderWidth: isCard || isInput ? 1 : el.style.borderWidth,
        glassmorphism: isCard ? t.glassmorphism : el.style.glassmorphism,
        fillType: isCta || isCard || isBar || isInput ? 'solid' : el.style.fillType,
      },
    };
  });

  return polishFrameContrast({
    ...frame,
    backgroundType: 'solid',
    backgroundColor: t.background,
    gradient: t.gradient,
    elements: nextElements,
  });
}
