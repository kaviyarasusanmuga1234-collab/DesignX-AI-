import { uid } from '../data/presets';
import {
  DesignElement,
  DesignFrame,
  DeviceType,
  ElementStyle,
  ElementType,
} from '../types/design';
import { generateEditableFramesFromAnalysis } from './uiDesignAnalyzer';
import {
  buildUniversalHtmlPreviewDoc,
  buildUniversalReactPreviewDoc,
  VirtualSourceFile,
} from './reactProjectRunner';

function clampNum(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function cssColorToHex(raw: string | null | undefined, fallback = '#000000'): string {
  if (!raw) return fallback;
  const s = raw.trim();
  if (!s || s === 'transparent' || s === 'none' || s === 'rgba(0, 0, 0, 0)') {
    return 'transparent';
  }
  if (s.startsWith('#')) {
    if (s.length === 4) {
      return (
        '#' +
        s[1] +
        s[1] +
        s[2] +
        s[2] +
        s[3] +
        s[3]
      ).toUpperCase();
    }
    return s.toUpperCase();
  }
  const match = s.match(/rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)/i);
  if (!match) return fallback;
  const r = clampNum(Math.round(Number(match[1])), 0, 255);
  const g = clampNum(Math.round(Number(match[2])), 0, 255);
  const b = clampNum(Math.round(Number(match[3])), 0, 255);
  const alphaRaw = match[4];
  if (alphaRaw !== undefined) {
    const a = alphaRaw.endsWith('%') ? parseFloat(alphaRaw) / 100 : parseFloat(alphaRaw);
    if (Number.isFinite(a) && a <= 0.02) {
      return 'transparent';
    }
  }
  const hex = (n: number) => n.toString(16).padStart(2, '0').toUpperCase();
  return `#${hex(r)}${hex(g)}${hex(b)}`;
}

function isColorVisible(raw: string | null | undefined): boolean {
  if (!raw) return false;
  const norm = cssColorToHex(raw, 'transparent');
  return norm !== 'transparent';
}

function cleanFontFamily(fontStr: string | null | undefined): string {
  if (!fontStr) return 'Inter';
  const first = fontStr.split(',')[0]?.replace(/['"]/g, '').trim();
  return first || 'Inter';
}

function buildDefaultStyle(overrides: Partial<ElementStyle> = {}): ElementStyle {
  return {
    fillType: 'none',
    backgroundColor: 'transparent',
    gradient: 'linear-gradient(135deg, #6D4AFF 0%, #22D3EE 100%)',
    borderWidth: 0,
    borderColor: '#CBD5E1',
    borderStyle: 'solid',
    borderRadius: 0,
    useIndividualRadius: false,
    corners: { tl: 0, tr: 0, br: 0, bl: 0 },
    shadow: 'none',
    innerShadow: 'none',
    blur: 0,
    backdropBlur: 0,
    glassmorphism: false,
    neumorphism: false,
    blendMode: 'normal',
    padding: 0,
    fontFamily: 'Inter',
    fontSize: 14,
    fontWeight: 400,
    textAlign: 'left',
    lineHeight: 1.4,
    letterSpacing: 0,
    color: '#0F172A',
    textDecoration: 'none',
    textFillMode: 'solid',
    textTransform: 'none',
    ...overrides,
  };
}

function escapeCssIdent(str: string): string {
  if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') {
    return CSS.escape(str);
  }
  return str.replace(/[^a-zA-Z0-9_-]/g, (ch) => `\\${ch}`);
}

function computeCssSelector(el: Element, doc: Document): string {
  const tag = el.tagName.toLowerCase();
  if (el.id) {
    const idSel = `#${escapeCssIdent(el.id)}`;
    try {
      if (doc.querySelectorAll(idSel).length === 1) return idSel;
    } catch {
      // ignore invalid selector
    }
  }

  const classes = Array.from(el.classList || []).filter((c) => c && !/^dx-/.test(c));
  if (classes.length > 0) {
    const clsSel = '.' + classes.slice(0, 2).map((c) => escapeCssIdent(c)).join('.');
    try {
      if (doc.querySelectorAll(clsSel).length === 1) return clsSel;
    } catch {
      // ignore
    }
  }

  const parts: string[] = [];
  let cur: Element | null = el;
  while (cur && cur.tagName.toLowerCase() !== 'html') {
    const curTag = cur.tagName.toLowerCase();
    if (cur.id) {
      const idSel = `#${escapeCssIdent(cur.id)}`;
      try {
        if (doc.querySelectorAll(idSel).length === 1) {
          parts.unshift(idSel);
          break;
        }
      } catch {
        // continue
      }
    }
    const parent: Element | null = cur.parentElement;
    if (!parent) {
      parts.unshift(curTag);
      break;
    }
    const sameTagSiblings = Array.from(parent.children).filter(
      (sib) => sib.tagName.toLowerCase() === curTag
    );
    const curCls = Array.from(cur.classList || []).find((c) => c && !/^dx-/.test(c));
    if (sameTagSiblings.length === 1) {
      parts.unshift(curCls ? `${curTag}.${escapeCssIdent(curCls)}` : curTag);
    } else {
      const idx = sameTagSiblings.indexOf(cur) + 1;
      parts.unshift(`${curTag}:nth-of-type(${Math.max(1, idx)})`);
    }
    if (curTag === 'body') break;
    cur = parent;
  }
  return parts.join(' > ') || tag;
}

function makeFriendlyName(tag: string, el: Element, label: string): string {
  const cls = Array.from(el.classList || [])[0] || '';
  const idStr = el.id ? `#${el.id}` : '';
  const cleanLabel = label.replace(/\s+/g, ' ').trim().slice(0, 26);
  if (tag === 'button' || (el as HTMLInputElement).type === 'submit') {
    return cleanLabel ? `${cleanLabel} Button` : `Button${cls ? ` (${cls})` : ''}`;
  }
  if (tag === 'input' || tag === 'textarea') {
    const ph = (el as HTMLInputElement).placeholder || (el as HTMLInputElement).type || 'Input';
    return `Input · ${ph.slice(0, 24)}`;
  }
  if (tag === 'img') {
    return (el as HTMLImageElement).alt?.trim() || 'Image';
  }
  if (cleanLabel) return cleanLabel;
  if (idStr) return `${tag} ${idStr}`;
  if (cls) return `${cls.replace(/[-_]/g, ' ')}`;
  return tag.toUpperCase();
}

function mapTextAlign(val: string): 'left' | 'center' | 'right' {
  if (val === 'center') return 'center';
  if (val === 'right' || val === 'end') return 'right';
  return 'left';
}

function isGradientBg(bgImage: string | null | undefined): 'linear-gradient' | 'radial-gradient' | null {
  if (!bgImage || bgImage === 'none') return null;
  if (/linear-gradient\(/i.test(bgImage)) return 'linear-gradient';
  if (/radial-gradient\(/i.test(bgImage)) return 'radial-gradient';
  return null;
}

function hasVisibleBoxSurface(cs: CSSStyleDeclaration): boolean {
  const grad = isGradientBg(cs.backgroundImage);
  const bgVisible = isColorVisible(cs.backgroundColor);
  const borderTop = parseFloat(cs.borderTopWidth) > 0 && isColorVisible(cs.borderTopColor);
  const borderLeft = parseFloat(cs.borderLeftWidth) > 0 && isColorVisible(cs.borderLeftColor);
  const hasShadow = Boolean(cs.boxShadow && cs.boxShadow !== 'none');
  const hasBgUrl = Boolean(cs.backgroundImage && /url\(/i.test(cs.backgroundImage));
  return Boolean(grad || bgVisible || borderTop || borderLeft || hasShadow || hasBgUrl);
}

function hasOnlyInlineOrTextChildren(el: Element): boolean {
  const inlineTags = new Set([
    'SPAN',
    'STRONG',
    'B',
    'EM',
    'I',
    'SMALL',
    'MARK',
    'CODE',
    'BR',
    'SUB',
    'SUP',
  ]);
  for (const child of Array.from(el.children)) {
    if (!inlineTags.has(child.tagName)) return false;
  }
  return true;
}

function measureDirectTextNodes(
  el: Element,
  cs: CSSStyleDeclaration,
  doc: Document,
  originX: number,
  originY: number,
  zIndexRef: { val: number },
  parentSelector: string,
  out: DesignElement[]
) {
  for (const node of Array.from(el.childNodes)) {
    if (node.nodeType !== Node.TEXT_NODE) continue;
    const raw = (node.textContent || '').replace(/\s+/g, ' ').trim();
    if (!raw) continue;
    try {
      const range = doc.createRange();
      range.selectNodeContents(node);
      const r = range.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      const fontSize = Math.round(parseFloat(cs.fontSize)) || 14;
      const fontWeight = parseInt(cs.fontWeight, 10) || (cs.fontWeight === 'bold' ? 700 : 400);
      const linePx = parseFloat(cs.lineHeight);
      const lineHeight = Number.isFinite(linePx) && fontSize > 0 ? Math.round((linePx / fontSize) * 100) / 100 : 1.4;
      out.push({
        id: uid('el'),
        type: 'text',
        name: raw.slice(0, 28),
        x: Math.round(r.left - originX),
        y: Math.round(r.top - originY),
        width: Math.max(16, Math.ceil(r.width + 6)),
        height: Math.max(18, Math.ceil(r.height + 2)),
        rotation: 0,
        opacity: parseFloat(cs.opacity) || 1,
        visible: true,
        locked: false,
        zIndex: zIndexRef.val++,
        style: buildDefaultStyle({
          fillType: 'none',
          backgroundColor: 'transparent',
          color: cssColorToHex(cs.color, '#0F172A'),
          fontFamily: cleanFontFamily(cs.fontFamily),
          fontSize,
          fontWeight,
          lineHeight,
          textAlign: mapTextAlign(cs.textAlign),
          textDecoration: /underline/i.test(cs.textDecorationLine) ? 'underline' : 'none',
        }),
        props: {
          text: raw,
          sourceOrigText: raw,
          sourceSelector: parentSelector,
          sourceTag: el.tagName.toLowerCase(),
          sourceOrigRect: {
            x: Math.round(r.left - originX),
            y: Math.round(r.top - originY),
            width: Math.max(16, Math.ceil(r.width + 6)),
            height: Math.max(18, Math.ceil(r.height + 2)),
          },
        },
        animation: {
          entrance: 'none',
          hover: 'none',
          duration: 0.45,
          delay: 0,
          easing: 'ease-out',
          iterationCount: '1',
        },
      });
    } catch {
      // ignore range errors
    }
  }
}

export function extractFrameFromDomDocument(
  doc: Document,
  win: Window,
  projectName: string,
  device: DeviceType,
  targetWidth: number,
  targetHeight: number,
  frameX: number,
  frameY: number
): DesignFrame {
  const elements: DesignElement[] = [];
  const zIndexRef = { val: 2 };
  const body = doc.body;
  const htmlEl = doc.documentElement;

  const bodyCs = body ? win.getComputedStyle(body) : win.getComputedStyle(htmlEl);
  const htmlCs = win.getComputedStyle(htmlEl);

  const bodyGrad = isGradientBg(bodyCs.backgroundImage) || isGradientBg(htmlCs.backgroundImage);
  const rawBgGrad = bodyGrad
    ? isGradientBg(bodyCs.backgroundImage)
      ? bodyCs.backgroundImage
      : htmlCs.backgroundImage
    : '';
  const bodySolid = isColorVisible(bodyCs.backgroundColor)
    ? cssColorToHex(bodyCs.backgroundColor, '#FFFFFF')
    : isColorVisible(htmlCs.backgroundColor)
      ? cssColorToHex(htmlCs.backgroundColor, '#FFFFFF')
      : '#FFFFFF';

  const docHeight = Math.max(
    targetHeight,
    htmlEl?.scrollHeight || 0,
    body?.scrollHeight || 0
  );

  // Use (0, 0) viewport origin inside the iframe document
  const originX = 0;
  const originY = 0;

  interface AncestorClipInfo {
    left: number;
    top: number;
    right: number;
    bottom: number;
    radius: number;
  }

  const walk = (el: Element, clipInfo?: AncestorClipInfo) => {
    const tag = el.tagName.toLowerCase();
    if (
      tag === 'script' ||
      tag === 'style' ||
      tag === 'link' ||
      tag === 'meta' ||
      tag === 'head' ||
      tag === 'noscript' ||
      tag === 'template'
    ) {
      return;
    }

    const cs = win.getComputedStyle(el);
    if (
      cs.display === 'none' ||
      cs.visibility === 'hidden' ||
      parseFloat(cs.opacity) === 0
    ) {
      return;
    }

    const rect = el.getBoundingClientRect();
    if (rect.width < 1.5 || rect.height < 1.5) return;

    const x = Math.round(rect.left - originX);
    const y = Math.round(rect.top - originY);
    const w = Math.round(rect.width);
    const h = Math.round(rect.height);
    const selector = computeCssSelector(el, doc);
    const opacity = clampNum(parseFloat(cs.opacity) || 1, 0.05, 1);
    const fontSize = Math.round(parseFloat(cs.fontSize)) || 14;
    const fontWeight = parseInt(cs.fontWeight, 10) || (cs.fontWeight === 'bold' ? 700 : 400);
    const fontFamily = cleanFontFamily(cs.fontFamily);
    const linePx = parseFloat(cs.lineHeight);
    const lineHeight =
      Number.isFinite(linePx) && fontSize > 0
        ? Math.round((linePx / fontSize) * 100) / 100
        : 1.4;
    const borderWidth = isColorVisible(cs.borderTopColor)
      ? Math.round(parseFloat(cs.borderTopWidth) || 0)
      : 0;
    const borderColor = isColorVisible(cs.borderTopColor)
      ? cssColorToHex(cs.borderTopColor, '#CBD5E1')
      : '#CBD5E1';
    const borderRadius = Math.round(parseFloat(cs.borderTopLeftRadius) || 0);
    const padding = Math.round(
      Math.max(parseFloat(cs.paddingLeft) || 0, parseFloat(cs.paddingTop) || 0)
    );
    const shadow = cs.boxShadow && cs.boxShadow !== 'none' ? cs.boxShadow : 'none';
    const gradType = isGradientBg(cs.backgroundImage);
    const bgHex = cssColorToHex(cs.backgroundColor, 'transparent');
    const fillType: ElementStyle['fillType'] = gradType
      ? gradType
      : bgHex !== 'transparent'
        ? 'solid'
        : 'none';

    const origRect = { x, y, width: w, height: h };

    // 1. Atomic Image
    if (tag === 'img') {
      const img = el as HTMLImageElement;
      const src = img.currentSrc || img.getAttribute('src') || '';
      elements.push({
        id: uid('el'),
        type: 'image',
        name: makeFriendlyName(tag, el, ''),
        x,
        y,
        width: w,
        height: h,
        rotation: 0,
        opacity,
        visible: true,
        locked: false,
        zIndex: zIndexRef.val++,
        style: buildDefaultStyle({
          fillType: bgHex !== 'transparent' ? 'solid' : 'none',
          backgroundColor: bgHex,
          borderWidth,
          borderColor,
          borderRadius,
          shadow,
        }),
        props: {
          imageSrc: src,
          text: '',
          sourceSelector: selector,
          sourceTag: 'img',
          sourceClass: el.className?.toString?.() || undefined,
          sourceId: el.id || undefined,
          sourceOrigRect: origRect,
        },
        animation: {
          entrance: 'none',
          hover: 'none',
          duration: 0.45,
          delay: 0,
          easing: 'ease-out',
          iterationCount: '1',
        },
      });
      return;
    }

    // 2. Inline SVG
    if (tag === 'svg') {
      elements.push({
        id: uid('el'),
        type: 'svg',
        name: 'Vector Graphic',
        x,
        y,
        width: w,
        height: h,
        rotation: 0,
        opacity,
        visible: true,
        locked: false,
        zIndex: zIndexRef.val++,
        style: buildDefaultStyle({
          color: cssColorToHex(cs.color, '#64748B'),
        }),
        props: {
          svgMarkup: el.outerHTML,
          sourceSelector: selector,
          sourceTag: 'svg',
          sourceOrigRect: origRect,
        },
        animation: {
          entrance: 'none',
          hover: 'none',
          duration: 0.45,
          delay: 0,
          easing: 'ease-out',
          iterationCount: '1',
        },
      });
      return;
    }

    // 3. Video
    if (tag === 'video') {
      const vid = el as HTMLVideoElement;
      elements.push({
        id: uid('el'),
        type: 'video',
        name: 'Video Player',
        x,
        y,
        width: w,
        height: h,
        rotation: 0,
        opacity,
        visible: true,
        locked: false,
        zIndex: zIndexRef.val++,
        style: buildDefaultStyle({ borderRadius, shadow }),
        props: {
          videoSrc: vid.currentSrc || vid.getAttribute('src') || '',
          sourceSelector: selector,
          sourceTag: 'video',
          sourceOrigRect: origRect,
        },
        animation: {
          entrance: 'none',
          hover: 'none',
          duration: 0.45,
          delay: 0,
          easing: 'ease-out',
          iterationCount: '1',
        },
      });
      return;
    }

    // 4. Label wrapping a Checkbox/Radio + text (e.g., Remember me)
    if (tag === 'label') {
      const nestedCheck = el.querySelector('input[type="checkbox"], input[type="radio"]');
      if (nestedCheck) {
        const inputEl = nestedCheck as HTMLInputElement;
        const labelText = (el.textContent || '').replace(/\s+/g, ' ').trim() || 'Remember me';
        const isRadio = inputEl.type === 'radio';
        elements.push({
          id: uid('el'),
          type: isRadio ? 'radio' : 'checkbox',
          name: labelText,
          x,
          y,
          width: Math.max(w, 120),
          height: Math.max(h, 24),
          rotation: 0,
          opacity,
          visible: true,
          locked: false,
          zIndex: zIndexRef.val++,
          style: buildDefaultStyle({
            color: cssColorToHex(cs.color, '#222222'),
            fontFamily,
            fontSize,
            fontWeight,
          }),
          props: {
            text: labelText,
            checked: Boolean(inputEl.checked),
            sourceOrigText: labelText,
            sourceSelector: selector,
            sourceTag: 'label',
            sourceClass: el.className?.toString?.() || undefined,
            sourceOrigRect: origRect,
          },
          animation: {
            entrance: 'none',
            hover: 'none',
            duration: 0.45,
            delay: 0,
            easing: 'ease-out',
            iterationCount: '1',
          },
        });
        return;
      }
    }

    // 5. Standalone Input / Textarea / Select
    if (tag === 'input' || tag === 'textarea' || tag === 'select') {
      const inp = el as HTMLInputElement;
      const inpType = (inp.type || 'text').toLowerCase();
      if (inpType === 'hidden') return;

      if (inpType === 'submit' || inpType === 'button' || inpType === 'reset') {
        const btnLabel = inp.value || 'Submit';
        elements.push({
          id: uid('el'),
          type: 'button',
          name: makeFriendlyName('button', el, btnLabel),
          x,
          y,
          width: w,
          height: h,
          rotation: 0,
          opacity,
          visible: true,
          locked: false,
          zIndex: zIndexRef.val++,
          style: buildDefaultStyle({
            fillType: fillType === 'none' ? 'solid' : fillType,
            backgroundColor: bgHex === 'transparent' ? '#6250E5' : bgHex,
            gradient: gradType ? cs.backgroundImage : 'linear-gradient(135deg, #6D4AFF 0%, #22D3EE 100%)',
            borderWidth,
            borderColor,
            borderRadius,
            shadow,
            padding: Math.min(padding, 16),
            color: cssColorToHex(cs.color, '#FFFFFF'),
            fontFamily,
            fontSize,
            fontWeight,
            textAlign: 'center',
          }),
          props: {
            text: btnLabel,
            sourceOrigText: btnLabel,
            sourceSelector: selector,
            sourceTag: tag,
            sourceClass: el.className?.toString?.() || undefined,
            sourceId: el.id || undefined,
            sourceOrigRect: origRect,
          },
          animation: {
            entrance: 'none',
            hover: 'lift',
            duration: 0.35,
            delay: 0,
            easing: 'ease-out',
            iterationCount: '1',
          },
        });
        return;
      }

      if (inpType === 'checkbox' || inpType === 'radio') {
        elements.push({
          id: uid('el'),
          type: inpType === 'radio' ? 'radio' : 'checkbox',
          name: inp.name || 'Checkbox',
          x,
          y,
          width: Math.max(w, 24),
          height: Math.max(h, 24),
          rotation: 0,
          opacity,
          visible: true,
          locked: false,
          zIndex: zIndexRef.val++,
          style: buildDefaultStyle({ color: cssColorToHex(cs.color, '#222222'), fontSize }),
          props: {
            text: '',
            checked: Boolean(inp.checked),
            sourceSelector: selector,
            sourceTag: 'input',
            inputType: inpType,
            sourceOrigRect: origRect,
          },
          animation: {
            entrance: 'none',
            hover: 'none',
            duration: 0.35,
            delay: 0,
            easing: 'ease-out',
            iterationCount: '1',
          },
        });
        return;
      }

      if (tag === 'select') {
        const selEl = el as HTMLSelectElement;
        const selectedTxt = selEl.options[selEl.selectedIndex]?.text || 'Select Option';
        elements.push({
          id: uid('el'),
          type: 'dropdown',
          name: selectedTxt,
          x,
          y,
          width: w,
          height: h,
          rotation: 0,
          opacity,
          visible: true,
          locked: false,
          zIndex: zIndexRef.val++,
          style: buildDefaultStyle({
            fillType: bgHex !== 'transparent' ? 'solid' : 'none',
            backgroundColor: bgHex,
            borderWidth: borderWidth || 1,
            borderColor: borderWidth ? borderColor : '#CBD5E1',
            borderRadius,
            padding: Math.min(padding || 10, 14),
            color: cssColorToHex(cs.color, '#1E293B'),
            fontFamily,
            fontSize,
          }),
          props: {
            text: selectedTxt,
            options: Array.from(selEl.options).map((o) => o.text),
            sourceSelector: selector,
            sourceTag: 'select',
            sourceOrigRect: origRect,
          },
          animation: {
            entrance: 'none',
            hover: 'none',
            duration: 0.35,
            delay: 0,
            easing: 'ease-out',
            iterationCount: '1',
          },
        });
        return;
      }

      const elType: ElementType =
        inpType === 'password'
          ? 'password'
          : inpType === 'search'
            ? 'searchbar'
            : 'input';

      elements.push({
        id: uid('el'),
        type: elType,
        name: makeFriendlyName(tag, el, ''),
        x,
        y,
        width: w,
        height: h,
        rotation: 0,
        opacity,
        visible: true,
        locked: false,
        zIndex: zIndexRef.val++,
        style: buildDefaultStyle({
          fillType: bgHex !== 'transparent' ? 'solid' : 'solid',
          backgroundColor: bgHex === 'transparent' ? '#FFFFFF' : bgHex,
          borderWidth: borderWidth || 1,
          borderColor: borderWidth ? borderColor : '#DDDDDD',
          borderRadius,
          padding: clampNum(padding || 12, 6, 16),
          color: cssColorToHex(cs.color, '#1E293B'),
          fontFamily,
          fontSize,
          fontWeight,
        }),
        props: {
          placeholder: inp.placeholder || inp.value || 'Enter value',
          inputType: inpType,
          sourceOrigText: inp.placeholder || '',
          sourceSelector: selector,
          sourceTag: tag,
          sourceClass: el.className?.toString?.() || undefined,
          sourceId: el.id || undefined,
          sourceOrigRect: origRect,
        },
        animation: {
          entrance: 'none',
          hover: 'none',
          duration: 0.35,
          delay: 0,
          easing: 'ease-out',
          iterationCount: '1',
        },
      });
      return;
    }

    // 6. Button / [role="button"] / styled button link
    const isButtonLike =
      tag === 'button' ||
      el.getAttribute('role') === 'button' ||
      (tag === 'a' && (fillType !== 'none' || borderWidth > 0) && hasOnlyInlineOrTextChildren(el));

    if (isButtonLike) {
      const btnText = (el.textContent || '').replace(/\s+/g, ' ').trim() || 'Button';
      elements.push({
        id: uid('el'),
        type: 'button',
        name: makeFriendlyName('button', el, btnText),
        x,
        y,
        width: w,
        height: h,
        rotation: 0,
        opacity,
        visible: true,
        locked: false,
        zIndex: zIndexRef.val++,
        style: buildDefaultStyle({
          fillType: fillType === 'none' ? 'solid' : fillType,
          backgroundColor: bgHex === 'transparent' ? '#6250E5' : bgHex,
          gradient: gradType ? cs.backgroundImage : 'linear-gradient(135deg, #6D4AFF 0%, #22D3EE 100%)',
          borderWidth,
          borderColor,
          borderRadius,
          shadow,
          padding: Math.min(padding || 12, 16),
          color: cssColorToHex(cs.color, '#FFFFFF'),
          fontFamily,
          fontSize,
          fontWeight,
          textAlign: 'center',
        }),
        props: {
          text: btnText,
          sourceOrigText: btnText,
          sourceSelector: selector,
          sourceTag: tag,
          sourceClass: el.className?.toString?.() || undefined,
          sourceId: el.id || undefined,
          linkUrl: tag === 'a' ? (el as HTMLAnchorElement).getAttribute('href') || undefined : undefined,
          sourceOrigRect: origRect,
        },
        animation: {
          entrance: 'none',
          hover: 'lift',
          duration: 0.35,
          delay: 0,
          easing: 'ease-out',
          iterationCount: '1',
        },
      });
      return;
    }

    // 7. Plain text link <a>
    if (tag === 'a' && hasOnlyInlineOrTextChildren(el)) {
      const linkText = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (!linkText) return;
      elements.push({
        id: uid('el'),
        type: 'text',
        name: linkText.slice(0, 26),
        x,
        y,
        width: Math.max(w + 6, 28),
        height: Math.max(h + 2, 20),
        rotation: 0,
        opacity,
        visible: true,
        locked: false,
        zIndex: zIndexRef.val++,
        style: buildDefaultStyle({
          fillType: 'none',
          backgroundColor: 'transparent',
          color: cssColorToHex(cs.color, '#6551E8'),
          fontFamily,
          fontSize,
          fontWeight,
          lineHeight,
          textAlign: mapTextAlign(cs.textAlign),
          textDecoration: /underline/i.test(cs.textDecorationLine) ? 'underline' : 'none',
        }),
        props: {
          text: linkText,
          linkUrl: (el as HTMLAnchorElement).getAttribute('href') || '#',
          sourceOrigText: linkText,
          sourceSelector: selector,
          sourceTag: 'a',
          sourceClass: el.className?.toString?.() || undefined,
          sourceId: el.id || undefined,
          sourceOrigRect: origRect,
        },
        animation: {
          entrance: 'none',
          hover: 'none',
          duration: 0.35,
          delay: 0,
          easing: 'ease-out',
          iterationCount: '1',
        },
      });
      return;
    }

    // 8. Pure Leaf Text Node Element (h1..h6, p, span, strong, li, label without inputs)
    const textContent = (el.textContent || '').replace(/\s+/g, ' ').trim();
    const isLeafText =
      el.children.length === 0 ||
      (hasOnlyInlineOrTextChildren(el) &&
        !el.querySelector('a, img, svg, input, button, video') &&
        fillType === 'none' &&
        borderWidth === 0 &&
        shadow === 'none');

    if (isLeafText && textContent) {
      elements.push({
        id: uid('el'),
        type: 'text',
        name: makeFriendlyName(tag, el, textContent),
        x,
        y,
        width: Math.max(w + 8, 24),
        height: Math.max(h + 2, 18),
        rotation: 0,
        opacity,
        visible: true,
        locked: false,
        zIndex: zIndexRef.val++,
        style: buildDefaultStyle({
          fillType,
          backgroundColor: bgHex,
          gradient: gradType ? cs.backgroundImage : 'linear-gradient(135deg, #6D4AFF 0%, #22D3EE 100%)',
          borderWidth,
          borderColor,
          borderRadius,
          padding: fillType !== 'none' ? Math.min(padding, 12) : 0,
          color: cssColorToHex(cs.color, '#0F172A'),
          fontFamily,
          fontSize,
          fontWeight,
          lineHeight,
          textAlign: mapTextAlign(cs.textAlign),
          textDecoration: /underline/i.test(cs.textDecorationLine) ? 'underline' : 'none',
        }),
        props: {
          text: textContent,
          sourceOrigText: textContent,
          sourceSelector: selector,
          sourceTag: tag,
          sourceClass: el.className?.toString?.() || undefined,
          sourceId: el.id || undefined,
          sourceOrigRect: origRect,
        },
        animation: {
          entrance: 'none',
          hover: 'none',
          duration: 0.35,
          delay: 0,
          easing: 'ease-out',
          iterationCount: '1',
        },
      });
      return;
    }

    // 9. Visible Container / Surface Card / Gradient Panel / Navbar
    let emittedClip: AncestorClipInfo | undefined = clipInfo;
    const isBodyRoot = tag === 'body';
    if (!isBodyRoot && hasVisibleBoxSurface(cs)) {
      // Check if clipping from an overflow:hidden parent card applies to left/right corners
      let useIndividualRadius = false;
      let corners = {
        tl: borderRadius,
        tr: Math.round(parseFloat(cs.borderTopRightRadius) || borderRadius),
        br: Math.round(parseFloat(cs.borderBottomRightRadius) || borderRadius),
        bl: Math.round(parseFloat(cs.borderBottomLeftRadius) || borderRadius),
      };

      if (clipInfo && clipInfo.radius > 0 && borderRadius === 0) {
        const touchLeft = Math.abs(x - clipInfo.left) <= 3;
        const touchRight = Math.abs(x + w - clipInfo.right) <= 3;
        const touchTop = Math.abs(y - clipInfo.top) <= 3;
        const touchBottom = Math.abs(y + h - clipInfo.bottom) <= 3;
        if (touchLeft || touchRight || touchTop || touchBottom) {
          useIndividualRadius = true;
          corners = {
            tl: touchLeft && touchTop ? clipInfo.radius : 0,
            tr: touchRight && touchTop ? clipInfo.radius : 0,
            br: touchRight && touchBottom ? clipInfo.radius : 0,
            bl: touchLeft && touchBottom ? clipInfo.radius : 0,
          };
        }
      } else if (
        corners.tl !== corners.tr ||
        corners.tl !== corners.br ||
        corners.tl !== corners.bl
      ) {
        useIndividualRadius = true;
      }

      elements.push({
        id: uid('el'),
        type: borderRadius > 0 || useIndividualRadius ? 'rounded-rect' : 'rectangle',
        name: makeFriendlyName(tag, el, ''),
        x,
        y,
        width: w,
        height: h,
        rotation: 0,
        opacity,
        visible: true,
        locked: false,
        zIndex: zIndexRef.val++,
        style: buildDefaultStyle({
          fillType,
          backgroundColor: bgHex,
          gradient: gradType ? cs.backgroundImage : 'linear-gradient(135deg, #6D4AFF 0%, #22D3EE 100%)',
          borderWidth,
          borderColor,
          borderRadius,
          useIndividualRadius,
          corners,
          shadow,
          backdropBlur: /blur\(([\d.]+)px\)/i.test(cs.backdropFilter || '')
            ? parseFloat(cs.backdropFilter.match(/blur\(([\d.]+)px\)/i)![1])
            : 0,
        }),
        props: {
          sourceSelector: selector,
          sourceTag: tag,
          sourceClass: el.className?.toString?.() || undefined,
          sourceId: el.id || undefined,
          sourceOrigRect: origRect,
        },
        animation: {
          entrance: 'none',
          hover: 'none',
          duration: 0.35,
          delay: 0,
          easing: 'ease-out',
          iterationCount: '1',
        },
      });

      if (cs.overflow === 'hidden' && borderRadius > 0) {
        emittedClip = {
          left: x,
          top: y,
          right: x + w,
          bottom: y + h,
          radius: borderRadius,
        };
      }
    }

    // 10. Measure any direct text nodes sitting alongside child elements (e.g., "Don't have an account? <a>Create Account</a>")
    measureDirectTextNodes(el, cs, doc, originX, originY, zIndexRef, selector, elements);

    // 11. Recurse into element children
    for (const child of Array.from(el.children)) {
      walk(child, emittedClip);
    }
  };

  if (body) {
    walk(body);
  }

  return {
    id: uid('frame'),
    name: `${projectName} · ${device === 'mobile' ? 'Mobile 390' : 'Desktop 1440'}`,
    device,
    x: frameX,
    y: frameY,
    width: targetWidth,
    height: Math.max(targetHeight, Math.min(4800, docHeight)),
    backgroundType: bodyGrad ? 'gradient' : 'solid',
    backgroundColor: bodySolid,
    gradient: rawBgGrad || 'linear-gradient(135deg, #0A0E1C 0%, #131B36 100%)',
    backgroundBlur: 0,
    backgroundOpacity: 1,
    overlayColor: '#000000',
    overlayOpacity: 0,
    animatedBackground: false,
    clipContent: false,
    locked: false,
    borderRadius: device === 'mobile' ? 36 : 0,
    autoLayout: {
      enabled: false,
      mode: 'flex-col',
      gap: 16,
      paddingX: 24,
      paddingY: 24,
      align: 'stretch',
      justify: 'start',
    },
    elements,
    liveCodePreview: false,
    scrollContentHeight: docHeight > targetHeight ? docHeight : undefined,
  };
}

function waitMs(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

/**
 * Renders the imported HTML or React codebase in a hidden measured browser iframe,
 * waits for real DOM/React mount & CSS layout, and extracts both Desktop (1440px)
 * and Mobile (390px) frames with pixel-exact editable Canva layers & CSS source selectors.
 */
export async function extractEditableFramesFromCode(
  projectName: string,
  kind: 'react' | 'html',
  files: VirtualSourceFile[],
  entryFile: string,
  assets: Record<string, string> = {},
  preferredDevice: DeviceType = 'desktop'
): Promise<{
  frames: DesignFrame[];
  method: 'dom-measured' | 'static-fallback';
}> {
  if (typeof document === 'undefined' || !document.body) {
    const { frames } = generateEditableFramesFromAnalysis(
      projectName,
      files,
      assets,
      preferredDevice
    );
    return { frames, method: 'static-fallback' };
  }

  const htmlDoc =
    kind === 'react'
      ? buildUniversalReactPreviewDoc(files, entryFile, assets)
      : buildUniversalHtmlPreviewDoc(files, entryFile, assets);

  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin');
  iframe.style.position = 'fixed';
  iframe.style.left = '-99999px';
  iframe.style.top = '0';
  iframe.style.width = '1440px';
  iframe.style.height = '900px';
  iframe.style.border = '0';
  iframe.style.opacity = '0';
  iframe.style.pointerEvents = 'none';

  try {
    const loadPromise = new Promise<void>((resolve) => {
      const timeout = setTimeout(resolve, 3500);
      iframe.onload = () => {
        clearTimeout(timeout);
        resolve();
      };
    });

    document.body.appendChild(iframe);
    iframe.srcdoc = htmlDoc;
    await loadPromise;

    const win = iframe.contentWindow;
    const doc = iframe.contentDocument;

    if (!win || !doc || !doc.body) {
      throw new Error('Empty iframe document');
    }

    // For React projects, wait until the bundler mounts out of "Launching Live Preview..."
    if (kind === 'react') {
      const deadline = Date.now() + 3600;
      while (Date.now() < deadline) {
        const rootText = doc.getElementById('root')?.textContent || '';
        const childCount = doc.getElementById('root')?.children.length || 0;
        if (childCount > 0 && !/Launching Live Preview/i.test(rootText)) {
          break;
        }
        await waitMs(70);
      }
      await waitMs(140);
    } else {
      await waitMs(80);
    }

    // Wait briefly for inline images to resolve layout dimensions (max 450ms)
    const imgs = Array.from(doc.querySelectorAll('img'));
    if (imgs.length > 0) {
      await Promise.race([
        Promise.all(
          imgs.map(
            (img) =>
              img.complete
                ? Promise.resolve()
                : new Promise<void>((res) => {
                    img.addEventListener('load', () => res(), { once: true });
                    img.addEventListener('error', () => res(), { once: true });
                  })
          )
        ),
        waitMs(450),
      ]);
    }

    const desktopFrame = extractFrameFromDomDocument(
      doc,
      win,
      projectName,
      'desktop',
      1440,
      900,
      60,
      60
    );

    // Measure responsive mobile viewport on the same mounted DOM
    iframe.style.width = '390px';
    iframe.style.height = '844px';
    await waitMs(90);

    const mobileFrame = extractFrameFromDomDocument(
      doc,
      win,
      projectName,
      'mobile',
      390,
      844,
      1580,
      60
    );

    const frames =
      preferredDevice === 'mobile'
        ? [mobileFrame, desktopFrame]
        : [desktopFrame, mobileFrame];

    if (desktopFrame.elements.length === 0 && mobileFrame.elements.length === 0) {
      const { frames: fallbackFrames } = generateEditableFramesFromAnalysis(
        projectName,
        files,
        assets,
        preferredDevice
      );
      return { frames: fallbackFrames, method: 'static-fallback' };
    }

    return { frames, method: 'dom-measured' };
  } catch {
    const { frames } = generateEditableFramesFromAnalysis(
      projectName,
      files,
      assets,
      preferredDevice
    );
    return { frames, method: 'static-fallback' };
  } finally {
    iframe.remove();
  }
}
