import { createDefaultStyle } from '../data/presets';
import { DesignElement, ElementType, ImportedLibraryItem } from '../types/design';

const STORAGE_KEY = 'designx_custom_component_library_v1';

export function loadCustomLibrary(): ImportedLibraryItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getStarterLibraryItems();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
    return getStarterLibraryItems();
  } catch {
    return getStarterLibraryItems();
  }
}

export function saveCustomLibrary(items: ImportedLibraryItem[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore storage quota errors
  }
}

function getStarterLibraryItems(): ImportedLibraryItem[] {
  return [
    {
      id: 'lib_vn_glow_badge',
      name: 'VN Rec Live Badge',
      sourceApp: 'VN',
      kind: 'sticker',
      category: 'Overlays',
      svgMarkup: `<svg viewBox="0 0 180 56" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="2" y="2" width="176" height="52" rx="26" fill="rgba(15,23,42,0.85)" stroke="#EF4444" stroke-width="2.5"/><circle cx="30" cy="28" r="9" fill="#EF4444"/><text x="52" y="34" fill="#FFFFFF" font-family="Inter,sans-serif" font-size="18" font-weight="800" letter-spacing="2">REC LIVE</text></svg>`,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'lib_capcut_neon_frame',
      name: 'CapCut Neon Title Frame',
      sourceApp: 'CapCut',
      kind: 'sticker',
      category: 'Titles',
      svgMarkup: `<svg viewBox="0 0 260 90" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 32V12H36M224 12H248V32M248 58V78H224M36 78H12V58" stroke="#22D3EE" stroke-width="5" stroke-linecap="round"/><text x="130" y="53" text-anchor="middle" fill="#FFFFFF" font-family="Outfit,sans-serif" font-size="24" font-weight="800">YOUR TITLE</text></svg>`,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'lib_capcut_subscribe',
      name: 'CapCut Subscribe Sticker',
      sourceApp: 'CapCut',
      kind: 'component',
      category: 'CTA',
      svgMarkup: `<svg viewBox="0 0 220 60" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="2" y="2" width="216" height="56" rx="14" fill="#EF4444"/><polygon points="28,20 48,30 28,40" fill="#FFFFFF"/><text x="64" y="36" fill="#FFFFFF" font-family="Inter,sans-serif" font-size="18" font-weight="800" letter-spacing="1">SUBSCRIBE</text></svg>`,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'lib_vn_cine_bar',
      name: 'VN Cinema Focus Frame',
      sourceApp: 'VN',
      kind: 'sticker',
      category: 'FX',
      svgMarkup: `<svg viewBox="0 0 240 120" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="6" y="6" width="228" height="108" rx="6" stroke="#FACC15" stroke-width="2" stroke-dasharray="10 6"/><line x1="120" y1="44" x2="120" y2="76" stroke="#FACC15" stroke-width="2"/><line x1="104" y1="60" x2="136" y2="60" stroke="#FACC15" stroke-width="2"/></svg>`,
      createdAt: new Date().toISOString(),
    },
  ];
}

export async function importFilesToCustomLibrary(
  files: FileList | File[],
  sourceApp: ImportedLibraryItem['sourceApp'] = 'Custom'
): Promise<ImportedLibraryItem[]> {
  const existing = loadCustomLibrary();
  const added: ImportedLibraryItem[] = [];

  for (const file of Array.from(files)) {
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    const baseName = file.name.replace(/\.[^.]+$/, '');
    const id = `lib_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

    try {
      if (ext === 'json') {
        const text = await file.text();
        const parsed = JSON.parse(text);
        if (Array.isArray(parsed)) {
          parsed.forEach((entry, idx) => {
            added.push({
              id: `${id}_${idx}`,
              name: entry.name || `${baseName} #${idx + 1}`,
              sourceApp: entry.sourceApp || sourceApp,
              kind: entry.kind || 'component',
              category: entry.category || 'Imported Pack',
              dataUrl: entry.dataUrl,
              svgMarkup: entry.svgMarkup,
              elementTemplate: entry.elementTemplate,
              createdAt: new Date().toISOString(),
            });
          });
        } else if (parsed && typeof parsed === 'object') {
          added.push({
            id,
            name: parsed.name || baseName,
            sourceApp: parsed.sourceApp || sourceApp,
            kind: parsed.kind || 'component',
            category: parsed.category || 'JSON Pack',
            dataUrl: parsed.dataUrl,
            svgMarkup: parsed.svgMarkup,
            elementTemplate: parsed.elementTemplate || (parsed.type ? parsed : undefined),
            createdAt: new Date().toISOString(),
          });
        }
      } else if (ext === 'svg') {
        const svgText = await file.text();
        added.push({
          id,
          name: baseName,
          sourceApp,
          kind: 'svg',
          category: 'Stickers & SVG',
          svgMarkup: svgText,
          createdAt: new Date().toISOString(),
        });
      } else if (/^(png|jpe?g|webp|gif|avif)$/i.test(ext)) {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
        added.push({
          id,
          name: baseName,
          sourceApp,
          kind: 'image',
          category: 'Overlays & Images',
          dataUrl,
          createdAt: new Date().toISOString(),
        });
      } else if (/^(mp4|webm|mov)$/i.test(ext)) {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
        added.push({
          id,
          name: baseName,
          sourceApp,
          kind: 'video',
          category: 'Video Effects',
          dataUrl,
          createdAt: new Date().toISOString(),
        });
      } else if (/^(mp3|wav|ogg|m4a)$/i.test(ext)) {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
        added.push({
          id,
          name: baseName,
          sourceApp,
          kind: 'audio',
          category: 'SFX & Audio',
          dataUrl,
          createdAt: new Date().toISOString(),
        });
      } else if (/^(html|htm|jsx|tsx)$/i.test(ext)) {
        const codeText = await file.text();
        added.push({
          id,
          name: baseName,
          sourceApp,
          kind: 'component',
          category: 'Code Components',
          htmlSnippet: codeText,
          createdAt: new Date().toISOString(),
        });
      }
    } catch {
      // skip unreadable item
    }
  }

  const next = [...added, ...existing];
  saveCustomLibrary(next);
  return next;
}

export function deleteCustomLibraryItem(id: string): ImportedLibraryItem[] {
  const next = loadCustomLibrary().filter((item) => item.id !== id);
  saveCustomLibrary(next);
  return next;
}

export function renameCustomLibraryItem(id: string, name: string): ImportedLibraryItem[] {
  const next = loadCustomLibrary().map((item) =>
    item.id === id ? { ...item, name: name.trim() || item.name } : item
  );
  saveCustomLibrary(next);
  return next;
}

export function libraryItemToCanvasElement(
  item: ImportedLibraryItem
): { type: ElementType; overrides: Partial<DesignElement> } {
  if (item.elementTemplate && item.elementTemplate.type) {
    return {
      type: item.elementTemplate.type,
      overrides: { ...item.elementTemplate, name: item.name },
    };
  }
  if (item.kind === 'svg' || (item.kind === 'sticker' && item.svgMarkup) || (item.kind === 'component' && item.svgMarkup)) {
    return {
      type: 'svg',
      overrides: {
        name: item.name,
        width: 220,
        height: 110,
        style: createDefaultStyle({
          fillType: 'none',
          backgroundColor: 'transparent',
          borderWidth: 0,
        }),
        props: {
          svgMarkup: item.svgMarkup || '',
          kitSource: 'custom',
        },
      },
    };
  }
  if (item.kind === 'image' && item.dataUrl) {
    return {
      type: 'image',
      overrides: {
        name: item.name,
        width: 240,
        height: 180,
        style: createDefaultStyle({
          fillType: 'none',
          backgroundColor: 'transparent',
          borderWidth: 0,
          borderRadius: 12,
        }),
        props: {
          imageSrc: item.dataUrl,
          text: '',
          kitSource: 'custom',
        },
      },
    };
  }
  if (item.kind === 'video' && item.dataUrl) {
    return {
      type: 'video',
      overrides: {
        name: item.name,
        width: 280,
        height: 170,
        props: {
          videoSrc: item.dataUrl,
          text: item.name,
          kitSource: 'custom',
        },
      },
    };
  }
  if (item.kind === 'audio' && item.dataUrl) {
    return {
      type: 'audio',
      overrides: {
        name: item.name,
        width: 260,
        height: 70,
        props: {
          audioSrc: item.dataUrl,
          text: item.name,
          kitSource: 'custom',
        },
      },
    };
  }
  // Code snippet fallback as styled card component
  const plainText = (item.htmlSnippet || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
  return {
    type: 'card',
    overrides: {
      name: item.name,
      width: 260,
      height: 120,
      style: createDefaultStyle({
        fillType: 'solid',
        backgroundColor: '#111827',
        borderWidth: 1,
        borderColor: '#38BDF8',
        borderRadius: 14,
        color: '#F8FAFC',
      }),
      props: {
        text: item.name,
        subtitle: plainText || `Imported from ${item.sourceApp}`,
        kitSource: 'custom',
      },
    },
  };
}
