import { DesignElement, DesignFrame, DesignPage, ImportedCodebaseMeta } from '../types/design';
import { VirtualSourceFile } from './reactProjectRunner';

const HTML_OVERRIDE_START = '<!-- DESIGNX_LIVE_SYNC_STYLE_START -->';
const HTML_OVERRIDE_END = '<!-- DESIGNX_LIVE_SYNC_STYLE_END -->';
const HTML_ADDED_START = '<!-- DESIGNX_LIVE_SYNC_ADDED_START -->';
const HTML_ADDED_END = '<!-- DESIGNX_LIVE_SYNC_ADDED_END -->';
const CSS_OVERRIDE_START = '/* DESIGNX_LIVE_SYNC_START */';
const CSS_OVERRIDE_END = '/* DESIGNX_LIVE_SYNC_END */';

function escapeHtmlAttr(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeHtmlText(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function buildElementCssRules(el: DesignElement): string {
  const sel = el.props.sourceSelector;
  if (!sel) return '';

  const s = el.style;
  const props: string[] = [];

  if (!el.visible) {
    props.push('display: none !important;');
    return `${sel} {\n  ${props.join('\n  ')}\n}`;
  }

  // Fill / Background
  if (s.fillType === 'linear-gradient' || s.fillType === 'radial-gradient') {
    props.push(`background: ${s.gradient} !important;`);
  } else if (s.fillType === 'solid' && s.backgroundColor && s.backgroundColor !== 'transparent') {
    props.push(`background: ${s.backgroundColor} !important;`);
    props.push(`background-color: ${s.backgroundColor} !important;`);
  } else if (
    s.fillType === 'none' &&
    el.type !== 'text' &&
    el.type !== 'checkbox' &&
    el.type !== 'radio'
  ) {
    props.push('background: transparent !important;');
  }

  // Text Color & Typography
  if (s.color && el.type !== 'image' && el.type !== 'svg' && el.type !== 'video') {
    props.push(`color: ${s.color} !important;`);
  }
  if (el.type === 'text' || el.type === 'button' || el.type === 'input' || el.type === 'password' || el.type === 'checkbox') {
    if (s.fontFamily) props.push(`font-family: '${s.fontFamily}', sans-serif !important;`);
    if (s.fontSize) props.push(`font-size: ${Math.round(s.fontSize)}px !important;`);
    if (s.fontWeight) props.push(`font-weight: ${s.fontWeight} !important;`);
    if (s.textAlign) props.push(`text-align: ${s.textAlign} !important;`);
  }

  // Border & Corners
  if (el.type !== 'text') {
    const radius = s.useIndividualRadius
      ? `${s.corners.tl}px ${s.corners.tr}px ${s.corners.br}px ${s.corners.bl}px`
      : `${Math.round(s.borderRadius)}px`;
    props.push(`border-radius: ${radius} !important;`);

    if (s.borderWidth > 0) {
      props.push(`border: ${s.borderWidth}px ${s.borderStyle} ${s.borderColor} !important;`);
    } else if (el.type === 'button' || el.type === 'input' || el.type === 'password') {
      props.push('border: none !important;');
    }
  }

  if (s.shadow && s.shadow !== 'none') {
    props.push(`box-shadow: ${s.shadow} !important;`);
  }

  if (el.opacity < 0.999) {
    props.push(`opacity: ${el.opacity} !important;`);
  }

  // Size & Position edits relative to extracted original rect
  const orig = el.props.sourceOrigRect;
  if (orig) {
    const dw = Math.abs(el.width - orig.width);
    const dh = Math.abs(el.height - orig.height);
    if (dw >= 2 || dh >= 2) {
      props.push(`width: ${Math.round(el.width)}px !important;`);
      props.push(`height: ${Math.round(el.height)}px !important;`);
      props.push(`min-height: ${Math.round(el.height)}px !important;`);
      props.push('max-width: none !important;');
      props.push('box-sizing: border-box !important;');
    }

    const dx = Math.round(el.x - orig.x);
    const dy = Math.round(el.y - orig.y);
    if (Math.abs(dx) >= 2 || Math.abs(dy) >= 2 || el.rotation) {
      const transforms: string[] = [];
      if (Math.abs(dx) >= 2 || Math.abs(dy) >= 2) {
        transforms.push(`translate(${dx}px, ${dy}px)`);
      }
      if (el.rotation) {
        transforms.push(`rotate(${el.rotation}deg)`);
      }
      props.push(`transform: ${transforms.join(' ')} !important;`);
    }
  }

  if (props.length === 0) return '';
  return `${sel} {\n  ${props.join('\n  ')}\n}`;
}

function renderAddedCanvasElementHtml(el: DesignElement): string {
  const s = el.style;
  const bg =
    s.fillType === 'linear-gradient' || s.fillType === 'radial-gradient'
      ? s.gradient
      : s.fillType === 'solid'
        ? s.backgroundColor
        : 'transparent';
  const radius = s.useIndividualRadius
    ? `${s.corners.tl}px ${s.corners.tr}px ${s.corners.br}px ${s.corners.bl}px`
    : `${Math.round(s.borderRadius)}px`;
  const border =
    s.borderWidth > 0 ? `${s.borderWidth}px ${s.borderStyle} ${s.borderColor}` : 'none';

  const baseCss = [
    'position:absolute',
    `left:${Math.round(el.x)}px`,
    `top:${Math.round(el.y)}px`,
    `width:${Math.round(el.width)}px`,
    `height:${Math.round(el.height)}px`,
    `z-index:${Math.max(50, el.zIndex)}`,
    `background:${bg}`,
    `color:${s.color}`,
    `font-family:'${s.fontFamily}',sans-serif`,
    `font-size:${Math.round(s.fontSize)}px`,
    `font-weight:${s.fontWeight}`,
    `border:${border}`,
    `border-radius:${radius}`,
    `opacity:${el.opacity}`,
    'pointer-events:auto',
    'box-sizing:border-box',
  ].join(';');

  if (el.type === 'image' && el.props.imageSrc) {
    return `<img src="${escapeHtmlAttr(el.props.imageSrc)}" alt="${escapeHtmlAttr(el.name)}" style="${baseCss};object-fit:cover;" />`;
  }
  if (el.type === 'button') {
    return `<button type="button" style="${baseCss};display:flex;align-items:center;justify-content:center;cursor:pointer;">${escapeHtmlText(el.props.text || el.name)}</button>`;
  }
  if (el.type === 'input' || el.type === 'password') {
    return `<input type="${el.type === 'password' ? 'password' : 'text'}" placeholder="${escapeHtmlAttr(el.props.placeholder || '')}" style="${baseCss};padding:${s.padding || 12}px;" />`;
  }
  if (el.type === 'text') {
    return `<div style="${baseCss};display:flex;align-items:center;justify-content:${s.textAlign === 'center' ? 'center' : s.textAlign === 'right' ? 'flex-end' : 'flex-start'};">${escapeHtmlText(el.props.text || '')}</div>`;
  }
  return `<div style="${baseCss}"></div>`;
}

function buildCssOverrideSheet(desktopFrame: DesignFrame, mobileFrame?: DesignFrame): string {
  const rules: string[] = [];
  if (desktopFrame.backgroundType === 'gradient' && desktopFrame.gradient) {
    rules.push(`body {\n  background: ${desktopFrame.gradient} !important;\n}`);
  } else if (desktopFrame.backgroundColor) {
    rules.push(`body {\n  background: ${desktopFrame.backgroundColor} !important;\n}`);
  }

  for (const el of desktopFrame.elements) {
    const rule = buildElementCssRules(el);
    if (rule) rules.push(rule);
  }

  if (mobileFrame && mobileFrame.id !== desktopFrame.id) {
    const mobileRules: string[] = [];
    for (const el of mobileFrame.elements) {
      const rule = buildElementCssRules(el);
      if (rule) mobileRules.push(rule);
    }
    if (mobileRules.length > 0) {
      rules.push(`@media (max-width: 700px) {\n  ${mobileRules.join('\n  ').replace(/\n/g, '\n  ')}\n}`);
    }
  }

  return rules.join('\n');
}

function stripBetweenMarkers(content: string, startMarker: string, endMarker: string): string {
  const escapedStart = startMarker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const escapedEnd = endMarker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`\\n?${escapedStart}[\\s\\S]*?${escapedEnd}\\n?`, 'g');
  return content.replace(re, '\n');
}

function syncHtmlEntryDocument(
  rawHtml: string,
  desktopFrame: DesignFrame,
  mobileFrame?: DesignFrame
): string {
  let html = stripBetweenMarkers(rawHtml, HTML_OVERRIDE_START, HTML_OVERRIDE_END);
  html = stripBetweenMarkers(html, HTML_ADDED_START, HTML_ADDED_END);

  // Sync changed text / placeholder / image src via DOMParser when in browser
  if (typeof DOMParser !== 'undefined') {
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, 'text/html');
      let mutated = false;

      for (const el of desktopFrame.elements) {
        const sel = el.props.sourceSelector;
        if (!sel) continue;
        let target: Element | null = null;
        try {
          target = doc.querySelector(sel);
        } catch {
          target = null;
        }
        if (!target) continue;

        if ((el.type === 'input' || el.type === 'password') && target instanceof HTMLInputElement) {
          const nextPh = el.props.placeholder || '';
          if (nextPh && target.getAttribute('placeholder') !== nextPh) {
            target.setAttribute('placeholder', nextPh);
            mutated = true;
          }
        } else if (el.type === 'image' && target instanceof HTMLImageElement) {
          const nextSrc = el.props.imageSrc || '';
          if (nextSrc && target.getAttribute('src') !== nextSrc) {
            target.setAttribute('src', nextSrc);
            mutated = true;
          }
        } else if (
          (el.type === 'button' || el.type === 'text' || el.type === 'checkbox') &&
          typeof el.props.text === 'string' &&
          el.props.sourceOrigText !== undefined &&
          el.props.text !== el.props.sourceOrigText
        ) {
          if (target.children.length === 0) {
            if ((target.textContent || '').trim() !== el.props.text.trim()) {
              target.textContent = el.props.text;
              mutated = true;
            }
          } else {
            const firstText = Array.from(target.childNodes).find(
              (n) => n.nodeType === Node.TEXT_NODE && (n.textContent || '').trim().length > 0
            );
            if (firstText && (firstText.textContent || '').trim() !== el.props.text.trim()) {
              firstText.textContent = el.props.text;
              mutated = true;
            }
          }
        }
      }

      if (mutated) {
        const hasDoctype = /<!doctype/i.test(rawHtml);
        html = (hasDoctype ? '<!DOCTYPE html>\n' : '') + doc.documentElement.outerHTML;
      }
    } catch {
      // Keep original HTML if DOMParser fails
    }
  }

  const cssRules = buildCssOverrideSheet(desktopFrame, mobileFrame);
  const styleBlock = cssRules
    ? `\n${HTML_OVERRIDE_START}\n<style id="designx-live-overrides">\n${cssRules}\n</style>\n${HTML_OVERRIDE_END}\n`
    : '';

  const addedElements = desktopFrame.elements.filter((el) => el.visible && !el.props.sourceSelector);
  const addedBlock =
    addedElements.length > 0
      ? `\n${HTML_ADDED_START}\n<div id="designx-added-layers" style="position:absolute;top:0;left:0;width:100%;height:0;pointer-events:none;z-index:9999;">\n${addedElements
          .map((el) => `  ${renderAddedCanvasElementHtml(el)}`)
          .join('\n')}\n</div>\n${HTML_ADDED_END}\n`
      : '';

  if (styleBlock) {
    if (/<\/head>/i.test(html)) {
      html = html.replace(/<\/head>/i, `${styleBlock}</head>`);
    } else {
      html = `${styleBlock}${html}`;
    }
  }

  if (addedBlock) {
    if (/<\/body>/i.test(html)) {
      html = html.replace(/<\/body>/i, `${addedBlock}</body>`);
    } else {
      html = `${html}${addedBlock}`;
    }
  }

  return html;
}

function syncReactFiles(
  files: VirtualSourceFile[],
  entryFile: string,
  desktopFrame: DesignFrame,
  mobileFrame?: DesignFrame
): VirtualSourceFile[] {
  const cssRules = buildCssOverrideSheet(desktopFrame, mobileFrame);
  let targetCssPath =
    files.find((f) => /designx-overrides\.css$/i.test(f.path))?.path ||
    files.find((f) => /src\/(index|App|styles\/main|styles\/app)\.css$/i.test(f.path))?.path ||
    files.find((f) => /\.css$/i.test(f.path))?.path;

  let nextFiles = files.map((f) => ({ ...f }));

  if (cssRules) {
    const wrappedCss = `\n${CSS_OVERRIDE_START}\n${cssRules}\n${CSS_OVERRIDE_END}\n`;
    if (targetCssPath) {
      nextFiles = nextFiles.map((f) => {
        if (f.path !== targetCssPath) return f;
        const cleaned = stripBetweenMarkers(f.content, CSS_OVERRIDE_START, CSS_OVERRIDE_END).trimEnd();
        return { ...f, content: `${cleaned}${wrappedCss}` };
      });
    } else {
      const folderPrefix = entryFile.includes('/') ? entryFile.slice(0, entryFile.lastIndexOf('/') + 1) : '';
      targetCssPath = `${folderPrefix}designx-overrides.css`;
      nextFiles.push({
        path: targetCssPath,
        content: wrappedCss.trimStart(),
      });
      nextFiles = nextFiles.map((f) => {
        if (f.path !== entryFile) return f;
        if (f.content.includes('designx-overrides.css')) return f;
        return {
          ...f,
          content: `import './designx-overrides.css';\n${f.content}`,
        };
      });
    }
  }

  // Sync simple literal text edits on React JSX files
  for (const el of desktopFrame.elements) {
    const origText = (el.props.sourceOrigText || '').trim();
    const curText = (el.props.text || '').trim();
    if (!origText || !curText || origText === curText || origText.length < 2) continue;
    for (let i = 0; i < nextFiles.length; i++) {
      const f = nextFiles[i];
      if (!/\.(tsx|jsx|ts|js)$/i.test(f.path)) continue;
      if (f.content.includes(`>${origText}<`)) {
        nextFiles[i] = { ...f, content: f.content.replace(`>${origText}<`, `>${curText}<`) };
        break;
      }
      if (f.content.includes(`"${origText}"`)) {
        nextFiles[i] = { ...f, content: f.content.replace(`"${origText}"`, `"${curText}"`) };
        break;
      }
    }
  }

  return nextFiles;
}

/**
 * Synchronizes live DesignX Canvas edits (resizing buttons, recoloring panels, typography,
 * text changes, added layers) back into page.importedCode.files cleanly & idempotently.
 */
export function syncCanvasPageToImportedCode(page: DesignPage): DesignPage {
  if (!page.importedCode || !page.importedCode.files.length || page.frames.length === 0) {
    return page;
  }

  // Skip if all frames are still un-converted iframe previews with zero canvas elements
  const hasAnyCanvasElements = page.frames.some((f) => f.elements.length > 0);
  if (!hasAnyCanvasElements) return page;

  const desktopFrame =
    page.frames.find((f) => f.device === 'desktop' && f.elements.length > 0) ||
    page.frames.find((f) => f.elements.length > 0) ||
    page.frames[0];
  const mobileFrame = page.frames.find(
    (f) => f.device === 'mobile' && f.id !== desktopFrame.id && f.elements.length > 0
  );

  // Check whether any element actually carries source tracking or was added manually
  const hasSourceTracked = page.frames.some((f) =>
    f.elements.some((el) => Boolean(el.props.sourceSelector))
  );
  if (!hasSourceTracked) return page;

  // Propagate visual style/text/radius/visibility edits across sibling responsive frames with matching sourceSelector
  let syncedFrames = page.frames;
  if (desktopFrame && mobileFrame) {
    const desktopBySelector = new Map<string, DesignElement>();
    for (const el of desktopFrame.elements) {
      if (el.props.sourceSelector && el.props.sourceTag) {
        desktopBySelector.set(`${el.props.sourceSelector}::${el.props.sourceTag}::${el.props.sourceOrigText || ''}`, el);
      }
    }
    const nextMobileElements = mobileFrame.elements.map((mEl) => {
      const key = `${mEl.props.sourceSelector || ''}::${mEl.props.sourceTag || ''}::${mEl.props.sourceOrigText || ''}`;
      const dEl = desktopBySelector.get(key);
      if (!dEl) return mEl;
      return {
        ...mEl,
        visible: dEl.visible,
        opacity: dEl.opacity,
        style: {
          ...mEl.style,
          fillType: dEl.style.fillType,
          backgroundColor: dEl.style.backgroundColor,
          gradient: dEl.style.gradient,
          color: dEl.style.color,
          fontFamily: dEl.style.fontFamily,
          borderColor: dEl.style.borderColor,
          borderWidth: dEl.style.borderWidth,
          borderStyle: dEl.style.borderStyle,
          borderRadius: dEl.style.borderRadius,
        },
        props: {
          ...mEl.props,
          text: dEl.props.text,
          placeholder: dEl.props.placeholder,
          imageSrc: dEl.props.imageSrc,
        },
      };
    });
    syncedFrames = page.frames.map((f) =>
      f.id === mobileFrame.id ? { ...f, elements: nextMobileElements } : f
    );
  }

  const meta: ImportedCodebaseMeta = page.importedCode;
  let nextFiles = meta.files;

  if (meta.kind === 'html') {
    const entryPath =
      meta.files.find((f) => f.path === meta.entryFile)?.path ||
      meta.files.find((f) => /\.html?$/i.test(f.path))?.path;
    if (!entryPath) return page;

    nextFiles = meta.files.map((f) =>
      f.path === entryPath
        ? { ...f, content: syncHtmlEntryDocument(f.content, desktopFrame, mobileFrame) }
        : f
    );
  } else {
    nextFiles = syncReactFiles(meta.files, meta.entryFile, desktopFrame, mobileFrame);
  }

  const changed = nextFiles.some((f, idx) => f.content !== meta.files[idx]?.content);
  if (!changed && nextFiles.length === meta.files.length) {
    return page;
  }

  return {
    ...page,
    frames: syncedFrames,
    importedCode: {
      ...meta,
      files: nextFiles,
      liveRevision: Date.now(),
    },
  };
}
