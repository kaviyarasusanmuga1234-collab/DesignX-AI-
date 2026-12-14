import { DEVICE_PRESETS, uid } from '../data/presets';
import { DesignElement, DesignFrame, DesignPage, DeviceType } from '../types/design';

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function parseColorRgb(color?: string): [number, number, number] | null {
  if (!color || typeof color !== 'string') return null;
  const c = color.trim();
  if (c.startsWith('#')) {
    const hex = c.slice(1);
    if (hex.length === 3) {
      return [
        parseInt(hex[0] + hex[0], 16),
        parseInt(hex[1] + hex[1], 16),
        parseInt(hex[2] + hex[2], 16),
      ];
    }
    if (hex.length >= 6) {
      return [
        parseInt(hex.slice(0, 2), 16),
        parseInt(hex.slice(2, 4), 16),
        parseInt(hex.slice(4, 6), 16),
      ];
    }
  }
  const match = c.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (match) {
    return [Number(match[1]), Number(match[2]), Number(match[3])];
  }
  return null;
}

function getRelativeLuminance(color?: string): number | null {
  const rgb = parseColorRgb(color);
  if (!rgb) return null;
  const channel = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(rgb[0]) + 0.7152 * channel(rgb[1]) + 0.0722 * channel(rgb[2]);
}

function getContrastRatio(c1: string, c2: string): number {
  const l1 = getRelativeLuminance(c1);
  const l2 = getRelativeLuminance(c2);
  if (l1 === null || l2 === null) return 7;
  const bright = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return (bright + 0.05) / (dark + 0.05);
}

/**
 * Guarantees sharp, readable foreground contrast on any card or frame surface.
 */
export function ensureReadableContrastColor(fg: string, bg: string): string {
  const bgLum = getRelativeLuminance(bg);
  if (bgLum === null) return fg || '#F8FAFC';
  const ratio = getContrastRatio(fg || '#FFFFFF', bg);
  if (ratio >= 3.8) return fg;
  return bgLum < 0.38 ? '#F8FAFC' : '#0F172A';
}

/**
 * Normalizes text & secondary label contrast across an entire DesignFrame
 * (prevents dull or unreadable low-contrast text on mobile & desktop exports/QR views).
 */
export function polishFrameContrast(frame: DesignFrame): DesignFrame {
  const frameBg = frame.backgroundColor || '#0A0E1C';
  return {
    ...frame,
    elements: frame.elements.map((el) => {
      const surfaceBg =
        el.style.fillType === 'solid' && el.style.backgroundColor && el.style.backgroundColor !== 'transparent'
          ? el.style.backgroundColor
          : frameBg;
      const safeColor = ensureReadableContrastColor(el.style.color, surfaceBg);
      if (safeColor === el.style.color) return el;
      return {
        ...el,
        style: {
          ...el.style,
          color: safeColor,
        },
      };
    }),
  };
}

function isFullWidthType(el: DesignElement, oldFrameW: number): boolean {
  if (
    el.type === 'navbar' ||
    el.type === 'header' ||
    el.type === 'footer' ||
    el.type === 'searchbar'
  ) {
    return true;
  }
  return el.width >= oldFrameW * 0.78;
}

function isCardLikeType(el: DesignElement): boolean {
  return (
    el.type === 'card' ||
    el.type === 'product-card' ||
    el.type === 'pricing-card' ||
    el.type === 'profile-card' ||
    el.type === 'chart' ||
    el.type === 'gallery' ||
    el.type === 'image' ||
    el.type === 'video'
  );
}

/**
 * Deterministically reflows any DesignFrame to fit a target device viewport
 * (Mobile, Tablet, Laptop, Desktop, Custom) with crisp contrast normalization
 * and optional standard scrollable mobile viewport height (390x844).
 */
export function reflowFrameToDevice(
  frame: DesignFrame,
  targetDevice: DeviceType,
  options: { mobileMode?: 'standard-scroll' | 'tall-canvas' } = {}
): DesignFrame {
  const preset = DEVICE_PRESETS[targetDevice] || DEVICE_PRESETS.mobile;
  const targetW = preset.width;
  const targetH = preset.height;
  const oldW = Math.max(1, frame.width);
  const oldH = Math.max(1, frame.height);

  const isTargetMobile =
    targetDevice === 'mobile' || targetDevice === 'iphone' || targetDevice === 'android';
  const isTargetDesktop = targetDevice === 'desktop' || targetDevice === 'laptop';
  const isTargetTablet = targetDevice === 'tablet';
  const mobileMode = options.mobileMode || frame.mobileScrollMode || 'standard-scroll';

  const padX = isTargetMobile ? 20 : isTargetTablet ? 36 : 64;
  const contentW = targetW - padX * 2;
  const topInset = isTargetMobile ? 54 : 24;
  const gap = isTargetMobile ? 16 : isTargetTablet ? 20 : 24;

  // Sort top-to-bottom, left-to-right to preserve reading hierarchy
  const sorted = [...frame.elements].sort((a, b) => {
    const rowDiff = Math.round(a.y / 28) - Math.round(b.y / 28);
    if (rowDiff !== 0) return rowDiff;
    return a.x - b.x;
  });

  const navTop: DesignElement[] = [];
  const footers: DesignElement[] = [];
  const body: DesignElement[] = [];

  for (const el of sorted) {
    if (el.type === 'navbar' || el.type === 'header') {
      navTop.push(el);
    } else if (el.type === 'footer') {
      footers.push(el);
    } else {
      body.push(el);
    }
  }

  const nextElements: DesignElement[] = [];
  let cursorY = topInset;

  const fontScale = isTargetMobile
    ? oldW > 700
      ? 0.88
      : 1
    : isTargetDesktop
      ? oldW < 500
        ? 1.18
        : 1
      : 1.06;

  // 1. Place top navbars/headers cleanly full-width
  for (const nav of navTop) {
    const h = clamp(Math.round(nav.height), 52, isTargetMobile ? 64 : 76);
    nextElements.push({
      ...nav,
      x: 0,
      y: isTargetMobile ? 42 : 0,
      width: targetW,
      height: h,
      style: {
        ...nav.style,
        fontSize: clamp(Math.round(nav.style.fontSize * fontScale), 13, 24),
      },
    });
    cursorY = Math.max(cursorY, (isTargetMobile ? 42 : 0) + h + gap);
  }

  // 2. Reflow body elements intelligently into responsive rows/grids
  let idx = 0;
  while (idx < body.length) {
    const el = body[idx];

    // Group consecutive card-like items into multi-column grids on Tablet/Laptop/Desktop
    if (!isTargetMobile && isCardLikeType(el)) {
      const cardRun: DesignElement[] = [el];
      let scan = idx + 1;
      while (scan < body.length && isCardLikeType(body[scan]) && cardRun.length < 6) {
        cardRun.push(body[scan]);
        scan++;
      }

      if (cardRun.length >= 2) {
        const cols = isTargetDesktop
          ? Math.min(3, cardRun.length)
          : Math.min(2, cardRun.length);
        const colW = Math.floor((contentW - gap * (cols - 1)) / cols);

        for (let r = 0; r < cardRun.length; r += cols) {
          const slice = cardRun.slice(r, r + cols);
          let rowH = 0;
          slice.forEach((card, cIdx) => {
            const nextH = clamp(
              Math.round(card.height * (isTargetDesktop ? 1.08 : 1)),
              120,
              Math.round(targetH * 0.42)
            );
            nextElements.push({
              ...card,
              x: padX + cIdx * (colW + gap),
              y: cursorY,
              width: colW,
              height: nextH,
              style: {
                ...card.style,
                fontSize: clamp(Math.round(card.style.fontSize * fontScale), 13, 36),
              },
            });
            rowH = Math.max(rowH, nextH);
          });
          cursorY += rowH + gap;
        }
        idx = scan;
        continue;
      }
    }

    // Group 2 consecutive buttons side-by-side on Desktop/Tablet
    if (
      !isTargetMobile &&
      el.type === 'button' &&
      idx + 1 < body.length &&
      body[idx + 1].type === 'button'
    ) {
      const btnA = el;
      const btnB = body[idx + 1];
      const btnW = clamp(Math.round(contentW * 0.28), 160, 260);
      const totalPairW = btnW * 2 + 16;
      const startX = Math.round((targetW - totalPairW) / 2);
      const btnH = clamp(Math.round(Math.max(btnA.height, btnB.height)), 44, 58);

      nextElements.push({
        ...btnA,
        x: startX,
        y: cursorY,
        width: btnW,
        height: btnH,
        style: {
          ...btnA.style,
          fontSize: clamp(Math.round(btnA.style.fontSize * fontScale), 13, 20),
        },
      });
      nextElements.push({
        ...btnB,
        x: startX + btnW + 16,
        y: cursorY,
        width: btnW,
        height: btnH,
        style: {
          ...btnB.style,
          fontSize: clamp(Math.round(btnB.style.fontSize * fontScale), 13, 20),
        },
      });
      cursorY += btnH + gap;
      idx += 2;
      continue;
    }

    // Standard responsive item sizing
    const isInput = el.type === 'input' || el.type === 'password' || el.type === 'form';
    const isBtn = el.type === 'button';
    const isText = el.type === 'text';
    const isWide = isFullWidthType(el, oldW);

    let nextW: number;
    if (isTargetMobile) {
      nextW =
        isWide || isInput || isBtn || isText || isCardLikeType(el)
          ? contentW
          : clamp(Math.round((el.width / oldW) * contentW), 64, contentW);
    } else if (isInput || isBtn) {
      nextW = clamp(Math.round(contentW * 0.44), 240, 480);
    } else if (isText) {
      nextW = clamp(Math.round(contentW * 0.72), 320, contentW);
    } else if (isWide) {
      nextW = contentW;
    } else {
      const scaled = Math.round((el.width / oldW) * contentW);
      nextW = clamp(scaled, 80, contentW);
    }

    const nextH = isText
      ? clamp(Math.round(el.height * (isTargetMobile && oldW > 700 ? 1.15 : 1)), 30, 220)
      : isBtn || isInput
        ? clamp(Math.round(el.height), 44, 64)
        : clamp(Math.round((el.height / oldH) * targetH), 40, Math.round(targetH * 0.55));

    const nextX = nextW >= contentW * 0.96 ? padX : Math.round((targetW - nextW) / 2);

    nextElements.push({
      ...el,
      x: nextX,
      y: cursorY,
      width: nextW,
      height: nextH,
      style: {
        ...el.style,
        fontSize: clamp(
          Math.round(el.style.fontSize * fontScale),
          isTargetMobile ? 13 : 12,
          isTargetMobile ? 34 : 56
        ),
      },
    });

    cursorY += nextH + gap;
    idx++;
  }

  // 3. Place footers cleanly at bottom
  for (const ft of footers) {
    const h = clamp(Math.round(ft.height), 56, 96);
    const y = Math.max(cursorY + 12, targetH - h - (isTargetMobile ? 38 : 0));
    nextElements.push({
      ...ft,
      x: 0,
      y,
      width: targetW,
      height: h,
    });
    cursorY = y + h + (isTargetMobile ? 42 : 0);
  }

  const contentHeight = Math.max(targetH, cursorY + 36);
  const finalHeight = mobileMode === 'tall-canvas' ? contentHeight : targetH;
  const cleanBaseName = frame.name
    .replace(/\s*\((Mobile|Tablet|Laptop|Desktop|Custom|iPhone 16 Pro|iPhone|Android)\)$/i, '')
    .trim();

  return polishFrameContrast({
    ...frame,
    name: `${cleanBaseName} (${preset.label})`,
    device: targetDevice,
    width: targetW,
    height: finalHeight,
    clipContent: true,
    scrollContentHeight: contentHeight,
    mobileScrollMode: mobileMode,
    borderRadius: preset.borderRadius,
    autoLayout: {
      ...frame.autoLayout,
      enabled: false,
    },
    elements: nextElements,
  });
}

/**
 * Reflows ALL frames inside a page cleanly to targetDevice and repositions
 * frames horizontally with generous non-overlapping spacing.
 */
export function reflowPageToDevice(
  page: DesignPage,
  targetDevice: DeviceType,
  options: { mobileMode?: 'standard-scroll' | 'tall-canvas' } = {}
): DesignPage {
  let nextX = 80;
  const spacing = 140;
  const frames = page.frames.map((frame) => {
    const reflowed = reflowFrameToDevice(frame, targetDevice, options);
    const positioned: DesignFrame = {
      ...reflowed,
      x: nextX,
      y: 70,
    };
    nextX += positioned.width + spacing;
    return positioned;
  });

  return {
    ...page,
    frames,
  };
}

/**
 * Creates a synchronized responsive paired artboard (e.g. Desktop counterpart
 * next to a Mobile frame, or Mobile counterpart next to Desktop) so the designer
 * can compare & edit both viewports side-by-side!
 */
export function createPairedDeviceVariant(
  sourceFrame: DesignFrame,
  existingFrames: DesignFrame[]
): DesignFrame {
  const isSourceMobile =
    sourceFrame.device === 'mobile' ||
    sourceFrame.device === 'iphone' ||
    sourceFrame.device === 'android';
  const counterpartDevice: DeviceType = isSourceMobile ? 'desktop' : 'mobile';
  const maxRight = existingFrames.reduce((acc, f) => Math.max(acc, f.x + f.width), 0);
  const cloned: DesignFrame = {
    ...JSON.parse(JSON.stringify(sourceFrame)),
    id: uid('frame'),
    elements: sourceFrame.elements.map((el) => ({
      ...JSON.parse(JSON.stringify(el)),
      id: uid('el'),
    })),
  };
  const reflowed = reflowFrameToDevice(cloned, counterpartDevice, {
    mobileMode: 'standard-scroll',
  });
  return {
    ...reflowed,
    x: maxRight + 140,
    y: sourceFrame.y,
  };
}

/**
 * 1-Click Auto-Polish Frame: fixes overlapping boxes, normalizes safe padding,
 * and boosts text readability against dark/light backgrounds.
 */
export function autoPolishFrameLayout(frame: DesignFrame): DesignFrame {
  const isMobile =
    frame.device === 'mobile' || frame.device === 'iphone' || frame.device === 'android';
  const padX = isMobile ? 20 : 40;
  const sorted = [...frame.elements].sort((a, b) => a.y - b.y || a.x - b.x);
  const placed: DesignElement[] = [];

  for (const el of sorted) {
    const nextEl: DesignElement = {
      ...el,
      style: { ...el.style },
      props: { ...el.props },
    };

    if (nextEl.type !== 'navbar' && nextEl.type !== 'header' && nextEl.type !== 'footer') {
      nextEl.x = clamp(nextEl.x, padX, Math.max(padX, frame.width - padX - nextEl.width));
      nextEl.width = Math.min(nextEl.width, frame.width - padX * 2);
    }

    for (const prev of placed) {
      const horizOverlap =
        nextEl.x < prev.x + prev.width - 4 && nextEl.x + nextEl.width > prev.x + 4;
      const vertOverlap =
        nextEl.y < prev.y + prev.height + 10 && nextEl.y + nextEl.height > prev.y;
      if (horizOverlap && vertOverlap) {
        nextEl.y = Math.round(prev.y + prev.height + 14);
      }
    }

    placed.push(nextEl);
  }

  return polishFrameContrast({
    ...frame,
    elements: placed,
  });
}
