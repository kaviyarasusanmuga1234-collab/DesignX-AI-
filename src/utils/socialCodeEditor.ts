export interface EditableCodeTextSlot {
  index: number;
  label: string;
  tag: string;
  value: string;
}

export interface CodeComponentOverrides {
  bgColor?: string;
  borderColor?: string;
  accentColor?: string;
  btnTextColor?: string;
  textColor?: string;
  subColor?: string;
  pillBg?: string;
  pillText?: string;
  fontFamily?: string;
  textAlign?: 'left' | 'center' | 'right';
}

const OVERRIDE_START = '/* __DX_OVERRIDES_START__ */';
const OVERRIDE_END = '/* __DX_OVERRIDES_END__ */';

/** Guess a helpful human-readable label for a text node inside a social/code HTML component */
function inferSlotLabel(el: Element, text: string, idx: number): string {
  const cls = (el.className || '').toString().toLowerCase();
  const tag = el.tagName.toLowerCase();
  const lower = text.toLowerCase();

  if (tag === 'button' || cls.includes('btn')) return 'Button Text';
  if (lower.includes('post')) return 'Posts Count';
  if (lower.includes('follower')) return 'Followers';
  if (lower.includes('following')) return 'Following';
  if (lower.includes('like') || text.includes('♥')) return 'Likes Count';
  if (lower.includes('subscriber')) return 'Subscribers';
  if (text.startsWith('@')) return 'Handle (@user)';
  if (cls.includes('pill') || cls.includes('badge')) return 'Badge / Stat';
  if (cls.includes('ttl') || tag === 'h1' || tag === 'h2' || tag === 'h3') {
    if (/^[\d.,]+[KMBkmb+]?$/.test(text.trim())) return `Count #${idx + 1}`;
    return 'Heading / Name';
  }
  if (cls.includes('sub') || tag === 'p') return 'Subtitle / Bio';
  if (cls.includes('av')) return 'Avatar Initials';
  return `Text #${idx + 1}`;
}

/** Collect leaf-ish editable elements that contain direct visible text */
function collectEditableNodes(root: Element): Element[] {
  const results: Element[] = [];
  const walk = (node: Element) => {
    const tag = node.tagName.toLowerCase();
    if (tag === 'script' || tag === 'style' || tag === 'svg' || tag === 'path' || tag === 'img') return;

    const childElements = Array.from(node.children);
    const hasOnlyInlineOrNoKids =
      childElements.length === 0 ||
      childElements.every((c) => {
        const ct = c.tagName.toLowerCase();
        return ct === 'span' || ct === 'br' || ct === 'b' || ct === 'strong' || ct === 'em';
      });

    // If element itself has direct non-empty text nodes (not just nested containers)
    const directText = Array.from(node.childNodes)
      .filter((n) => n.nodeType === 3)
      .map((n) => n.textContent || '')
      .join('')
      .trim();

    if (directText && (childElements.length === 0 || hasOnlyInlineOrNoKids)) {
      results.push(node);
      return;
    }
    childElements.forEach(walk);
  };
  walk(root);
  return results;
}

/** Extract editable text slots from a code-element's HTML string */
export function extractCodeTextSlots(codeHtml: string): EditableCodeTextSlot[] {
  if (!codeHtml || typeof DOMParser === 'undefined') return [];
  const doc = new DOMParser().parseFromString(`<body>${codeHtml}</body>`, 'text/html');
  const nodes = collectEditableNodes(doc.body);
  return nodes.map((el, index) => {
    const value = (el.textContent || '').replace(/\s+/g, ' ').trim();
    return {
      index,
      label: inferSlotLabel(el, value, index),
      tag: el.tagName.toLowerCase(),
      value,
    };
  });
}

/** Update a single text slot inside a code-element's HTML string */
export function updateCodeTextSlot(codeHtml: string, slotIndex: number, nextValue: string): string {
  if (!codeHtml || typeof DOMParser === 'undefined') return codeHtml;
  const doc = new DOMParser().parseFromString(`<body>${codeHtml}</body>`, 'text/html');
  const nodes = collectEditableNodes(doc.body);
  const target = nodes[slotIndex];
  if (!target) return codeHtml;
  target.textContent = nextValue;
  return doc.body.innerHTML;
}

/** Replace or restore the avatar image inside a social media code-element */
export function setCodeAvatarImage(codeHtml: string, dataUrl: string | null): string {
  if (!codeHtml || typeof DOMParser === 'undefined') return codeHtml;
  const doc = new DOMParser().parseFromString(`<body>${codeHtml}</body>`, 'text/html');
  const av = doc.body.querySelector('.av') || doc.body.querySelector('[class*="avatar"]') || doc.body.querySelector('img');
  if (!av) {
    // No explicit .av container — inject a crisp round avatar at the top if setting an image
    if (!dataUrl) return codeHtml;
    const wrap = doc.body.querySelector('.wrap') || doc.body.firstElementChild;
    if (!wrap) return codeHtml;
    const img = doc.createElement('img');
    img.src = dataUrl;
    img.setAttribute('data-dx-avatar', '1');
    img.style.cssText = 'width:40px;height:40px;border-radius:999px;object-fit:cover;border:2px solid rgba(255,255,255,0.25);flex-shrink:0;';
    wrap.insertBefore(img, wrap.firstChild);
    return doc.body.innerHTML;
  }

  if (av.tagName.toLowerCase() === 'img') {
    if (dataUrl) {
      av.setAttribute('src', dataUrl);
      (av as HTMLElement).style.objectFit = 'cover';
    } else if (av.getAttribute('data-dx-avatar')) {
      av.remove();
    }
    return doc.body.innerHTML;
  }

  if (dataUrl) {
    if (!av.getAttribute('data-dx-orig-html')) {
      av.setAttribute('data-dx-orig-html', av.innerHTML);
    }
    (av as HTMLElement).style.overflow = 'hidden';
    (av as HTMLElement).style.padding = '0';
    av.innerHTML = `<img src="${dataUrl}" alt="avatar" style="width:100%;height:100%;object-fit:cover;border-radius:999px;display:block;" />`;
  } else {
    const orig = av.getAttribute('data-dx-orig-html');
    av.innerHTML = orig !== null ? orig : 'DX';
    av.removeAttribute('data-dx-orig-html');
  }
  return doc.body.innerHTML;
}

/** Check if codeHtml currently has an uploaded avatar image */
export function hasCodeAvatarImage(codeHtml: string): boolean {
  if (!codeHtml) return false;
  return /<img[^>]+src="data:image/i.test(codeHtml) || /data-dx-avatar="1"/i.test(codeHtml);
}

/** Read previously saved overrides from the CSS block */
export function readCodeOverrides(codeCss: string): CodeComponentOverrides {
  if (!codeCss) return {};
  const match = codeCss.match(/\/\* __DX_OVERRIDES_JSON:([^_]+|[\s\S]*?)__ \*\//);
  if (!match) return {};
  try {
    return JSON.parse(match[1]) as CodeComponentOverrides;
  } catch {
    return {};
  }
}

/** Apply color/font/alignment overrides safely into a code-element's CSS */
export function applyCodeOverrides(codeCss: string, patch: Partial<CodeComponentOverrides>): string {
  const prev = readCodeOverrides(codeCss);
  const merged: CodeComponentOverrides = { ...prev, ...patch };
  // Clean undefined / empty values
  (Object.keys(merged) as Array<keyof CodeComponentOverrides>).forEach((k) => {
    if (!merged[k]) delete merged[k];
  });

  // Strip old override block
  const cleaned = (codeCss || '').replace(
    new RegExp(`\\s*${OVERRIDE_START.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[\\s\\S]*?${OVERRIDE_END.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*`, 'g'),
    '\n'
  );

  if (Object.keys(merged).length === 0) return cleaned.trim();

  const rules: string[] = [];
  if (merged.bgColor) {
    rules.push(`.wrap, body > div:first-child { background: ${merged.bgColor} !important; }`);
  }
  if (merged.borderColor) {
    rules.push(`.wrap, body > div:first-child { border-color: ${merged.borderColor} !important; }`);
  }
  if (merged.accentColor) {
    rules.push(`.btn, button, .av { background: ${merged.accentColor} !important; }`);
    rules.push(`.pill { border-color: ${merged.accentColor} !important; color: ${merged.pillText || merged.accentColor} !important; }`);
  }
  if (merged.btnTextColor) {
    rules.push(`.btn, button { color: ${merged.btnTextColor} !important; }`);
  }
  if (merged.textColor) {
    rules.push(`.wrap, .ttl, h1, h2, h3, h4, span, div { color: ${merged.textColor}; }`);
    rules.push(`.ttl, h1, h2, h3 { color: ${merged.textColor} !important; }`);
  }
  if (merged.subColor) {
    rules.push(`.sub, p { color: ${merged.subColor} !important; }`);
  }
  if (merged.pillBg) {
    rules.push(`.pill, .badge { background: ${merged.pillBg} !important; }`);
  }
  if (merged.pillText) {
    rules.push(`.pill, .badge { color: ${merged.pillText} !important; }`);
  }
  if (merged.fontFamily) {
    rules.push(`* { font-family: '${merged.fontFamily}', 'Plus Jakarta Sans', sans-serif !important; }`);
  }
  if (merged.textAlign) {
    const alignItems = merged.textAlign === 'center' ? 'center' : merged.textAlign === 'right' ? 'flex-end' : 'flex-start';
    const justify = alignItems;
    rules.push(`.wrap { text-align: ${merged.textAlign} !important; }`);
    rules.push(`.ttl, .sub, p, h1, h2, h3 { text-align: ${merged.textAlign} !important; }`);
    rules.push(`.between, .row { justify-content: ${merged.textAlign === 'left' ? 'flex-start' : merged.textAlign === 'center' ? 'center' : 'flex-end'} !important; }`);
    rules.push(`.wrap > * { align-self: ${merged.textAlign === 'left' ? 'stretch' : alignItems}; }`);
    rules.push(`[style*="text-align"] { text-align: ${merged.textAlign} !important; }`);
    rules.push(`.dx-align-force { justify-content: ${justify} !important; }`);
  }

  const block = [
    '',
    OVERRIDE_START,
    `/* __DX_OVERRIDES_JSON:${JSON.stringify(merged)}__ */`,
    ...rules,
    OVERRIDE_END,
  ].join('\n');

  return `${cleaned.trim()}\n${block}`;
}

/** Build a Google Fonts <link> tag for custom fonts inside a code-element iframe */
export function buildIframeFontLink(codeCss: string): string {
  const ov = readCodeOverrides(codeCss);
  if (!ov.fontFamily) return '';
  const encoded = encodeURIComponent(ov.fontFamily).replace(/%20/g, '+');
  return `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=${encoded}:wght@300;400;500;600;700;800&display=swap" />`;
}
