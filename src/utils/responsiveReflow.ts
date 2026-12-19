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
      // Never override explicitly styled elements inside imported/source-mapped designs unless text is truly invisible
      let surfaceBg =
        el.style.fillType === 'solid' &&
        el.style.backgroundColor &&
        el.style.backgroundColor !== 'transparent'
          ? el.style.backgroundColor
          : '';

      if (!surfaceBg) {
        // Check if this element sits inside a card/container/navbar with a solid or gradient background
        const cx = el.x + el.width / 2;
        const cy = el.y + el.height / 2;
        const enclosing = [...frame.elements]
          .filter(
            (other) =>
              other.id !== el.id &&
              other.zIndex <= el.zIndex &&
              cx >= other.x &&
              cx <= other.x + other.width &&
              cy >= other.y &&
              cy <= other.y + other.height &&
              other.style.fillType !== 'none'
          )
          .sort((a, b) => a.width * a.height - b.width * b.height)[0];

        if (enclosing) {
          if (enclosing.style.fillType === 'linear-gradient' || enclosing.style.fillType === 'radial-gradient') {
            const hexMatch = enclosing.style.gradient?.match(/#[0-9a-f]{3,8}|rgba?\([^)]+\)/i);
            if (hexMatch) surfaceBg = hexMatch[0];
          } else if (enclosing.style.backgroundColor && enclosing.style.backgroundColor !== 'transparent') {
            surfaceBg = enclosing.style.backgroundColor;
          }
        }
      }

      if (!surfaceBg) {
        surfaceBg = frameBg;
      }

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

function isBackdropContainer(el: DesignElement, all: DesignElement[]): boolean {
  if (el.type !== 'card' && el.type !== 'container' && el.type !== 'form' && el.type !== 'rectangle') {
    return false;
  }
  const hasOwnCopy = Boolean((el.props.text || '').trim() || (el.props.subtitle || '').trim());
  const enclosedCount = all.filter(
    (other) =>
      other.id !== el.id &&
      other.x >= el.x - 8 &&
      other.y >= el.y - 8 &&
      other.x + other.width <= el.x + el.width + 8 &&
      other.y + other.height <= el.y + el.height + 8
  ).length;
  return enclosedCount >= 2 || (!hasOwnCopy && el.height >= 260 && enclosedCount >= 1);
}

function isSquareOrBadgeMedia(el: DesignElement): boolean {
  if (el.type === 'svg' || el.type === 'icon' || el.type === 'circle') return true;
  if (el.type === 'image' && el.width <= 110 && el.height <= 110) return true;
  return false;
}

function isAuthLikeFrame(frame: DesignFrame, elements: DesignElement[]): boolean {
  const hasPassword = elements.some((el) => el.type === 'password' || el.type === 'form');
  const inputCount = elements.filter((el) => el.type === 'input' || el.type === 'password').length;
  const hasChartOrNav = elements.some(
    (el) => el.type === 'chart' || el.type === 'table' || el.type === 'product-card' || el.type === 'sidebar'
  );
  const authName = /(login|sign\s*in|sign\s*up|register|auth|forgot|otp|password|create\s*account)/i.test(
    `${frame.name} ${elements.map((e) => `${e.name} ${e.props.text || ''}`).join(' ')}`
  );
  return (hasPassword || (inputCount >= 1 && authName)) && !hasChartOrNav;
}

/**
 * Groups elements visually aligned on the same horizontal row so side-by-side
 * pairs (e.g. greeting + avatar, checkbox + forgot password, two quick-action cards)
 * preserve clean alignment when transitioning between viewports.
 */
function groupIntoVisualRows(elements: DesignElement[]): DesignElement[][] {
  const sorted = [...elements].sort((a, b) => a.y - b.y || a.x - b.x);
  const rows: DesignElement[][] = [];
  for (const el of sorted) {
    const lastRow = rows[rows.length - 1];
    if (lastRow) {
      const anchor = lastRow[0];
      const sameRow = Math.abs(el.y - anchor.y) <= 24;
      const nonOverlappingX = lastRow.every(
        (prev) => el.x >= prev.x + prev.width - 10 || prev.x >= el.x + el.width - 10
      );
      if (sameRow && nonOverlappingX && lastRow.length < 4) {
        lastRow.push(el);
        lastRow.sort((a, b) => a.x - b.x);
        continue;
      }
    }
    rows.push([el]);
  }
  return rows;
}

/**
 * Deterministically reflows any DesignFrame to fit a target device viewport
 * (Mobile, Tablet, Laptop, Desktop, Custom) with crisp contrast normalization,
 * centered auth/login card preservation on desktop/laptop, and aspect-safe icons.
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
  const isSourceMobile = oldW < 520;
  const mobileMode = options.mobileMode || frame.mobileScrollMode || 'standard-scroll';

  const padX = isTargetMobile ? 20 : isTargetTablet ? 36 : 64;
  const contentW = targetW - padX * 2;
  const topInset = isTargetMobile ? 54 : 28;
  const gap = isTargetMobile ? 14 : isTargetTablet ? 18 : 20;

  // Identify backdrop container cards that wrap sibling elements
  const backdropIds = new Set(
    frame.elements.filter((el) => isBackdropContainer(el, frame.elements)).map((el) => el.id)
  );
  const backdropCards = frame.elements.filter((el) => backdropIds.has(el.id));

  const navTop: DesignElement[] = [];
  const footers: DesignElement[] = [];
  const bodyRaw: DesignElement[] = [];

  for (const el of frame.elements) {
    if (backdropIds.has(el.id)) continue;
    if (el.type === 'navbar' || el.type === 'header') {
      navTop.push(el);
    } else if (el.type === 'footer') {
      footers.push(el);
    } else {
      bodyRaw.push(el);
    }
  }

  // SPECIAL HIGH-FIDELITY REFLOW: Mobile Auth / Login / Form -> Laptop or Desktop
  // Preserves clean alignment, proportions, styling, and centered proportions without stretching!
  if (isSourceMobile && isTargetDesktop && isAuthLikeFrame(frame, frame.elements)) {
    const nextElements: DesignElement[] = [];
    let navBottom = 0;

    for (const nav of navTop) {
      const h = clamp(Math.round(nav.height), 56, 72);
      nextElements.push({
        ...nav,
        x: 0,
        y: 0,
        width: targetW,
        height: h,
        style: {
          ...nav.style,
          fontSize: clamp(Math.round(nav.style.fontSize * 1.05), 13, 22),
        },
      });
      navBottom = Math.max(navBottom, h);
    }

    const shellW = 460;
    const innerPad = 32;
    const innerW = shellW - innerPad * 2;
    const shellX = Math.round((targetW - shellW) / 2);
    const rows = groupIntoVisualRows(bodyRaw);

    let localY = innerPad;
    const authPlaced: DesignElement[] = [];

    for (const row of rows) {
      if (row.length >= 2) {
        // Preserve horizontal pair cleanly inside innerW (e.g. Remember Me + Forgot Password)
        let cursorX = shellX + innerPad;
        const totalOrigW = row.reduce((s, r) => s + r.width, 0) || innerW;
        const pairGap = 12;
        const availW = innerW - pairGap * (row.length - 1);
        let rowMaxH = 0;

        row.forEach((item, rIdx) => {
          const itemW =
            rIdx === row.length - 1
              ? shellX + innerPad + innerW - cursorX
              : Math.max(84, Math.round((item.width / totalOrigW) * availW));
          const itemH = isSquareOrBadgeMedia(item)
            ? clamp(Math.round(item.height), 32, 72)
            : item.type === 'text'
              ? clamp(Math.round(item.height * 1.04), 24, 44)
              : clamp(Math.round(item.height), 28, 56);

          authPlaced.push({
            ...item,
            x: cursorX,
            y: localY,
            width: itemW,
            height: itemH,
            style: {
              ...item.style,
              fontSize: clamp(Math.round(item.style.fontSize * 1.05), 12, 26),
            },
          });
          cursorX += itemW + pairGap;
          rowMaxH = Math.max(rowMaxH, itemH);
        });
        localY += rowMaxH + 14;
        continue;
      }

      const el = row[0];
      const isBadge = isSquareOrBadgeMedia(el);
      const isText = el.type === 'text';
      const isControl =
        el.type === 'input' ||
        el.type === 'password' ||
        el.type === 'button' ||
        el.type === 'searchbar' ||
        el.type === 'dropdown';

      let nextW: number;
      let nextH: number;

      if (isBadge) {
        const size = clamp(Math.round(Math.max(el.width, el.height)), 44, 84);
        nextW = el.type === 'circle' || el.type === 'svg' || el.type === 'icon' ? size : clamp(el.width, 44, 96);
        nextH = el.type === 'circle' || el.type === 'svg' || el.type === 'icon' ? size : clamp(el.height, 44, 96);
      } else if (isControl) {
        nextW = innerW;
        nextH = clamp(Math.round(el.height), 44, 56);
      } else if (isText) {
        nextW = innerW;
        nextH = clamp(Math.round(el.height * 1.06), 24, 90);
      } else if (el.type === 'card') {
        nextW = innerW;
        nextH = clamp(Math.round(el.height), 76, 140);
      } else {
        nextW = clamp(Math.round((el.width / Math.max(320, oldW - 40)) * innerW), 140, innerW);
        nextH = clamp(Math.round(el.height), 32, 160);
      }

      const nextX =
        nextW >= innerW - 4 ? shellX + innerPad : Math.round(shellX + (shellW - nextW) / 2);

      authPlaced.push({
        ...el,
        x: nextX,
        y: localY,
        width: nextW,
        height: nextH,
        style: {
          ...el.style,
          fontSize: clamp(Math.round(el.style.fontSize * 1.06), 12, 34),
        },
      });

      const verticalGap = isText && el.style.fontSize >= 22 ? 8 : el.type === 'input' || el.type === 'password' ? 14 : 16;
      localY += nextH + verticalGap;
    }

    const totalShellH = Math.max(360, localY + innerPad - 12);
    const availableAreaH = targetH - navBottom - (footers.length > 0 ? 76 : 0);
    const shellTopY = Math.max(navBottom + 24, Math.round(navBottom + (availableAreaH - totalShellH) / 2));

    // Reuse original backdrop card if present, or synthesize a sleek translucent surface card
    const existingBackdrop = backdropCards[0];
    if (existingBackdrop) {
      nextElements.push({
        ...existingBackdrop,
        x: shellX,
        y: shellTopY,
        width: shellW,
        height: totalShellH,
        zIndex: Math.min(1, existingBackdrop.zIndex || 1),
      });
    } else {
      nextElements.push({
        id: uid('auth_shell'),
        type: 'card',
        name: 'Auth Card Surface',
        x: shellX,
        y: shellTopY,
        width: shellW,
        height: totalShellH,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        zIndex: 1,
        style: {
          fillType: 'solid',
          backgroundColor: 'rgba(15, 23, 42, 0.56)',
          gradient: '',
          borderColor: 'rgba(255, 255, 255, 0.14)',
          borderWidth: 1,
          borderStyle: 'solid',
          borderRadius: 24,
          useIndividualRadius: false,
          corners: { tl: 24, tr: 24, bl: 24, br: 24 },
          shadow: '0 24px 64px rgba(0, 0, 0, 0.45)',
          innerShadow: 'none',
          blur: 0,
          backdropBlur: 18,
          glassmorphism: true,
          neumorphism: false,
          blendMode: 'normal',
          padding: 24,
          fontFamily: frame.elements[0]?.style.fontFamily || 'Plus Jakarta Sans',
          fontSize: 15,
          fontWeight: 500,
          textAlign: 'left',
          lineHeight: 1.4,
          letterSpacing: 0,
          color: '#F8FAFC',
          textDecoration: 'none',
        },
        props: { text: '', subtitle: '' },
        animation: {
          entrance: 'none',
          hover: 'none',
          duration: 0.45,
          delay: 0,
          easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
          iterationCount: '1',
        },
      });
    }

    for (const placedEl of authPlaced) {
      nextElements.push({
        ...placedEl,
        y: placedEl.y + shellTopY,
        zIndex: Math.max(2, placedEl.zIndex || 2),
      });
    }

    let cursorY = shellTopY + totalShellH + 20;
    for (const ft of footers) {
      const h = clamp(Math.round(ft.height), 52, 84);
      const y = Math.max(cursorY, targetH - h);
      nextElements.push({
        ...ft,
        x: 0,
        y,
        width: targetW,
        height: h,
      });
      cursorY = y + h;
    }

    const contentHeight = Math.max(targetH, cursorY + 32);
    const cleanBaseName = frame.name
      .replace(/\s*\((Mobile|Tablet|Laptop|Desktop|Custom|iPhone 16 Pro|iPhone|Android)\)$/i, '')
      .trim();

    return polishFrameContrast({
      ...frame,
      name: `${cleanBaseName} (${preset.label})`,
      device: targetDevice,
      width: targetW,
      height: mobileMode === 'tall-canvas' ? contentHeight : targetH,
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

  // GENERAL RESPONSIVE REFLOW (Mobile <-> Tablet <-> Laptop <-> Desktop)
  const nextElements: DesignElement[] = [];
  let cursorY = topInset;

  const fontScale = isTargetMobile
    ? oldW > 700
      ? 0.9
      : 1
    : isTargetDesktop
      ? oldW < 500
        ? 1.1
        : 1
      : 1.04;

  // 1. Place top navbars/headers cleanly full-width
  for (const nav of navTop) {
    const h = clamp(Math.round(nav.height), 52, isTargetMobile ? 64 : 74);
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

  // 2. Group body elements into visual rows first, preserving horizontal pairs & multi-card grids
  const rows = groupIntoVisualRows(bodyRaw);
  let idx = 0;

  while (idx < rows.length) {
    const row = rows[idx];

    // Group consecutive standalone card rows into multi-column grids on Tablet/Laptop/Desktop
    if (!isTargetMobile && row.every((item) => isCardLikeType(item))) {
      const cardRun: DesignElement[] = [...row];
      let scan = idx + 1;
      while (
        scan < rows.length &&
        rows[scan].every((item) => isCardLikeType(item)) &&
        cardRun.length + rows[scan].length <= 6
      ) {
        cardRun.push(...rows[scan]);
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
            const nextH = isSquareOrBadgeMedia(card)
              ? clamp(Math.round(card.height), 56, 120)
              : clamp(
                  Math.round(card.height * (isTargetDesktop && isSourceMobile ? 1.06 : 1)),
                  110,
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
                fontSize: clamp(Math.round(card.style.fontSize * fontScale), 13, 34),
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

    // Preserve side-by-side horizontal rows cleanly (e.g., greeting + avatar, pair of buttons)
    if (row.length >= 2) {
      let rowCursorX = padX;
      const rowGap = isTargetMobile ? 12 : 16;
      const totalOrigW = row.reduce((sum, item) => sum + item.width, 0) || contentW;
      const availRowW = contentW - rowGap * (row.length - 1);
      let rowMaxH = 0;

      row.forEach((item, cIdx) => {
        let nextW: number;
        let nextH: number;

        if (isSquareOrBadgeMedia(item)) {
          nextW = clamp(Math.round(item.width * (isTargetDesktop ? 1.1 : 1)), 36, 96);
          nextH = clamp(Math.round(item.height * (isTargetDesktop ? 1.1 : 1)), 36, 96);
        } else {
          const proportion = item.width / totalOrigW;
          nextW =
            cIdx === row.length - 1 && !isSquareOrBadgeMedia(item)
              ? Math.max(100, padX + contentW - rowCursorX)
              : clamp(Math.round(availRowW * proportion), 96, availRowW);
          nextH = clamp(Math.round(item.height), 32, Math.round(targetH * 0.4));
        }

        // Right-align trailing avatar/badge to content right edge
        const placedX =
          cIdx === row.length - 1 && isSquareOrBadgeMedia(item)
            ? padX + contentW - nextW
            : rowCursorX;

        nextElements.push({
          ...item,
          x: placedX,
          y: cursorY,
          width: nextW,
          height: nextH,
          style: {
            ...item.style,
            fontSize: clamp(Math.round(item.style.fontSize * fontScale), 12, 34),
          },
        });
        rowCursorX = placedX + nextW + rowGap;
        rowMaxH = Math.max(rowMaxH, nextH);
      });

      cursorY += rowMaxH + gap;
      idx++;
      continue;
    }

    const el = row[0];
    // Group 2 consecutive single buttons side-by-side on Desktop/Tablet
    if (
      !isTargetMobile &&
      el.type === 'button' &&
      idx + 1 < rows.length &&
      rows[idx + 1].length === 1 &&
      rows[idx + 1][0].type === 'button'
    ) {
      const btnA = el;
      const btnB = rows[idx + 1][0];
      const btnW = clamp(Math.round(contentW * 0.24), 170, 260);
      const totalPairW = btnW * 2 + 16;
      const startX = Math.round((targetW - totalPairW) / 2);
      const btnH = clamp(Math.round(Math.max(btnA.height, btnB.height)), 44, 56);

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

    // Standard single-item responsive sizing with aspect protection
    const isInput = el.type === 'input' || el.type === 'password' || el.type === 'form';
    const isBtn = el.type === 'button';
    const isText = el.type === 'text';
    const isBadge = isSquareOrBadgeMedia(el);
    const isWide = isFullWidthType(el, oldW);

    let nextW: number;
    let nextH: number;

    if (isBadge) {
      const ratio = el.width > 0 ? el.height / el.width : 1;
      nextW = clamp(Math.round(el.width * (isTargetDesktop && isSourceMobile ? 1.15 : 1)), 36, 128);
      nextH = clamp(Math.round(nextW * ratio), 36, 128);
    } else if (isTargetMobile) {
      nextW =
        isWide || isInput || isBtn || isText || isCardLikeType(el)
          ? contentW
          : clamp(Math.round((el.width / oldW) * contentW), 64, contentW);
      nextH = isText
        ? clamp(Math.round(el.height * (oldW > 700 ? 1.12 : 1)), 28, 220)
        : isBtn || isInput
          ? clamp(Math.round(el.height), 44, 62)
          : clamp(Math.round(el.height), 40, Math.round(targetH * 0.45));
    } else if (isInput || isBtn) {
      nextW = clamp(Math.round(isBtn ? Math.max(el.width * 1.1, 220) : Math.max(el.width * 1.2, 380)), 220, 480);
      nextH = clamp(Math.round(el.height), 44, 58);
    } else if (isText) {
      nextW = clamp(Math.round(contentW * 0.72), 320, contentW);
      nextH = clamp(Math.round(el.height * 1.06), 28, 200);
    } else if (isWide) {
      nextW = contentW;
      nextH = clamp(Math.round(el.height * (isSourceMobile ? 1.08 : 1)), 44, Math.round(targetH * 0.42));
    } else {
      const scaled = Math.round((el.width / oldW) * contentW);
      nextW = clamp(scaled, 120, contentW);
      nextH = clamp(Math.round(el.height * (isSourceMobile ? 1.08 : 1)), 40, Math.round(targetH * 0.45));
    }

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
          isTargetMobile ? 34 : 54
        ),
      },
    });

    cursorY += nextH + gap;
    idx++;
  }

  // If a non-auth backdrop card existed, wrap placed body elements neatly inside it
  if (backdropCards.length > 0 && nextElements.length > navTop.length) {
    const bodyPlaced = nextElements.slice(navTop.length);
    const minX = Math.min(...bodyPlaced.map((e) => e.x)) - 24;
    const maxX = Math.max(...bodyPlaced.map((e) => e.x + e.width)) + 24;
    const minY = Math.min(...bodyPlaced.map((e) => e.y)) - 24;
    const maxY = Math.max(...bodyPlaced.map((e) => e.y + e.height)) + 24;
    nextElements.unshift({
      ...backdropCards[0],
      x: Math.max(padX - 12, minX),
      y: Math.max(topInset, minY),
      width: Math.min(targetW - (padX - 12) * 2, maxX - minX),
      height: maxY - minY,
      zIndex: 1,
    });
  }

  // 3. Place footers cleanly at bottom
  for (const ft of footers) {
    const h = clamp(Math.round(ft.height), 56, 92);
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
  const backdropIds = new Set(
    frame.elements.filter((el) => isBackdropContainer(el, frame.elements)).map((el) => el.id)
  );
  const sorted = [...frame.elements].sort((a, b) => a.y - b.y || a.x - b.x);
  const placed: DesignElement[] = [];

  for (const el of sorted) {
    const nextEl: DesignElement = {
      ...el,
      style: { ...el.style },
      props: { ...el.props },
    };

    if (backdropIds.has(el.id)) {
      placed.push(nextEl);
      continue;
    }

    if (nextEl.type !== 'navbar' && nextEl.type !== 'header' && nextEl.type !== 'footer') {
      nextEl.x = clamp(nextEl.x, padX, Math.max(padX, frame.width - padX - nextEl.width));
      nextEl.width = Math.min(nextEl.width, frame.width - padX * 2);
    }

    for (const prev of placed) {
      if (backdropIds.has(prev.id)) continue;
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
