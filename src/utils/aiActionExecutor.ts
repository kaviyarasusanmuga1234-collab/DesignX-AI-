import {
  createDefaultStyle,
  createElementFromType,
  DEVICE_PRESETS,
  uid,
} from '../data/presets';
import {
  applyThemePresetToFrame,
  buildDeterministicThemeFromPrompt,
  resolveThemeFromPrompt,
} from '../data/themesAndCatalogs';
import {
  AIAction,
  AnimationType,
  DesignElement,
  DesignFrame,
  DesignPage,
  DeviceType,
  ElementType,
  HoverAnimationType,
  InputValidationMode,
  PrototypeConnection,
  PrototypeTransition,
  PrototypeTrigger,
} from '../types/design';
import { reflowFrameToDevice, reflowPageToDevice } from './responsiveReflow';

function normalizeHex6(raw: string): string {
  const s = (raw || '').trim().toUpperCase();
  if (/^#[0-9A-F]{3}$/.test(s)) {
    return `#${s[1]}${s[1]}${s[2]}${s[2]}${s[3]}${s[3]}`;
  }
  return s;
}

function replaceColorToken(str: string | undefined, findNorm: string, replaceHex: string): string | undefined {
  if (!str) return str;
  const escaped = findNorm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  let next = str.replace(new RegExp(escaped, 'gi'), replaceHex);
  if (/^#[0-9A-F]{6}$/.test(findNorm) && findNorm[1] === findNorm[2] && findNorm[3] === findNorm[4] && findNorm[5] === findNorm[6]) {
    const short3 = `#${findNorm[1]}${findNorm[3]}${findNorm[5]}`;
    next = next.replace(new RegExp(short3 + '\\b', 'gi'), replaceHex);
  }
  return next;
}

const VALID_TYPES = new Set<string>([
  'rectangle', 'circle', 'triangle', 'polygon', 'star', 'line', 'arrow',
  'text', 'image', 'video', 'audio', 'icon', 'svg', 'button', 'input',
  'password', 'checkbox', 'radio', 'toggle', 'dropdown', 'searchbar',
  'navbar', 'sidebar', 'footer', 'header', 'card', 'pricing-card',
  'product-card', 'profile-card', 'modal', 'tabs', 'table', 'form',
  'chart', 'slider', 'gallery', 'lottie', 'container',
]);

function normalizeElementType(raw: unknown): ElementType {
  const s = String(raw || 'card').toLowerCase().trim();
  if (VALID_TYPES.has(s)) return s as ElementType;
  if (s.includes('btn') || s.includes('button')) return 'button';
  if (s.includes('pass')) return 'password';
  if (s.includes('input') || s.includes('field')) return 'input';
  if (s.includes('nav')) return 'navbar';
  if (s.includes('head') || s.includes('title') || s.includes('label')) return 'text';
  if (s.includes('chart') || s.includes('graph')) return 'chart';
  if (s.includes('img') || s.includes('photo')) return 'image';
  return 'card';
}

function hydrateRawElement(raw: Record<string, unknown>, idx: number): DesignElement {
  const type = normalizeElementType(raw.type);
  const x = typeof raw.x === 'number' ? raw.x : 28;
  const y = typeof raw.y === 'number' ? raw.y : 60 + idx * 72;
  const base = createElementFromType(type, x, y, idx + 2);

  const stylePatch: Partial<DesignElement['style']> = {};
  if (typeof raw.backgroundColor === 'string') stylePatch.backgroundColor = raw.backgroundColor;
  if (typeof raw.gradient === 'string' && raw.gradient.length > 4) {
    stylePatch.gradient = raw.gradient;
    stylePatch.fillType = raw.gradient.includes('radial') ? 'radial-gradient' : 'linear-gradient';
  }
  if (typeof raw.fillType === 'string') {
    stylePatch.fillType = raw.fillType as DesignElement['style']['fillType'];
  }
  if (typeof raw.borderRadius === 'number') {
    stylePatch.borderRadius = raw.borderRadius;
    stylePatch.corners = {
      tl: raw.borderRadius,
      tr: raw.borderRadius,
      bl: raw.borderRadius,
      br: raw.borderRadius,
    };
  }
  if (typeof raw.color === 'string') stylePatch.color = raw.color;
  if (typeof raw.fontSize === 'number') stylePatch.fontSize = raw.fontSize;
  if (typeof raw.fontWeight === 'number') stylePatch.fontWeight = raw.fontWeight;
  if (typeof raw.textAlign === 'string') {
    stylePatch.textAlign = raw.textAlign as 'left' | 'center' | 'right';
  }
  if (typeof raw.glassmorphism === 'boolean') {
    stylePatch.glassmorphism = raw.glassmorphism;
    if (raw.glassmorphism) stylePatch.backdropBlur = 12;
  }
  if (typeof raw.shapeColor === 'string') stylePatch.shapeColor = raw.shapeColor;
  if (typeof raw.shapeStrokeColor === 'string') stylePatch.shapeStrokeColor = raw.shapeStrokeColor;
  if (typeof raw.shapeStrokeWidth === 'number') stylePatch.shapeStrokeWidth = raw.shapeStrokeWidth;
  if (typeof raw.shapeOpacity === 'number') stylePatch.shapeOpacity = raw.shapeOpacity;
  if (typeof raw.glowColor === 'string') stylePatch.glowColor = raw.glowColor;
  if (typeof raw.glowIntensity === 'number') stylePatch.glowIntensity = raw.glowIntensity;
  if (typeof raw.outlineGlowColor === 'string') stylePatch.outlineGlowColor = raw.outlineGlowColor;
  if (typeof raw.outlineGlowIntensity === 'number') stylePatch.outlineGlowIntensity = raw.outlineGlowIntensity;
  if (typeof raw.liveRgbGlow === 'boolean') stylePatch.liveRgbGlow = raw.liveRgbGlow;
  if (typeof raw.flipX === 'boolean') stylePatch.flipX = raw.flipX;
  if (typeof raw.flipY === 'boolean') stylePatch.flipY = raw.flipY;

  const propsPatch: Partial<DesignElement['props']> = {};
  if (typeof raw.text === 'string') propsPatch.text = raw.text;
  if (typeof raw.subtitle === 'string') propsPatch.subtitle = raw.subtitle;
  if (typeof raw.placeholder === 'string') propsPatch.placeholder = raw.placeholder;
  if (typeof raw.price === 'string') propsPatch.price = raw.price;
  if (typeof raw.ctaText === 'string') propsPatch.ctaText = raw.ctaText;

  return {
    ...base,
    id: typeof raw.id === 'string' && raw.id ? raw.id : uid('el'),
    name: typeof raw.name === 'string' && raw.name ? raw.name : base.name,
    width: typeof raw.width === 'number' ? Math.max(24, raw.width) : base.width,
    height: typeof raw.height === 'number' ? Math.max(20, raw.height) : base.height,
    style: { ...base.style, ...stylePatch },
    props: { ...base.props, ...propsPatch },
  };
}

export function hydrateGeneratedPage(rawData: Record<string, unknown>): DesignPage {
  const rawFrames = Array.isArray(rawData.frames) ? rawData.frames : [];
  const idMap = new Map<string, string>();
  const elIdMap = new Map<string, string>();

  const frames: DesignFrame[] = rawFrames.map((rf, idx) => {
    const fObj = (rf || {}) as Record<string, unknown>;
    const dev = (String(fObj.device || 'mobile') as DeviceType) in DEVICE_PRESETS
      ? (String(fObj.device) as DeviceType)
      : 'mobile';
    const preset = DEVICE_PRESETS[dev];
    const newId = uid('frame');
    if (typeof fObj.id === 'string') idMap.set(fObj.id, newId);

    const rawEls = Array.isArray(fObj.elements) ? fObj.elements : [];
    const elements: DesignElement[] = rawEls.map((re, eIdx) => {
      const eObj = (re || {}) as Record<string, unknown>;
      const hydrated = hydrateRawElement(eObj, eIdx);
      const freshId = uid('el');
      if (typeof eObj.id === 'string') elIdMap.set(eObj.id, freshId);
      return { ...hydrated, id: freshId };
    });

    const width = dev === 'custom' && typeof fObj.width === 'number' ? fObj.width : preset.width;
    const height = dev === 'custom' && typeof fObj.height === 'number' ? fObj.height : preset.height;
    const maxElementBottom = elements.reduce(
      (acc, el) => Math.max(acc, el.y + el.height + 36),
      height
    );
    const scrollContentHeight = Math.max(
      height,
      typeof fObj.height === 'number' ? fObj.height : height,
      maxElementBottom
    );
    return {
      id: newId,
      name: typeof fObj.name === 'string' ? fObj.name : `Frame ${idx + 1}`,
      device: dev,
      x: typeof fObj.x === 'number' ? fObj.x : 70 + idx * (width + 140),
      y: typeof fObj.y === 'number' ? fObj.y : 70,
      width,
      height,
      scrollContentHeight,
      mobileScrollMode: dev === 'mobile' || dev === 'iphone' || dev === 'android' ? 'standard-scroll' : undefined,
      backgroundType:
        typeof fObj.gradient === 'string' && fObj.gradient.length > 5 ? 'gradient' : 'solid',
      backgroundColor: typeof fObj.backgroundColor === 'string' ? fObj.backgroundColor : '#0B1020',
      gradient:
        typeof fObj.gradient === 'string' && fObj.gradient.length > 5
          ? fObj.gradient
          : 'linear-gradient(160deg, #0D1226 0%, #161538 55%, #071923 100%)',
      backgroundBlur: 0,
      backgroundOpacity: 1,
      overlayColor: '#000000',
      overlayOpacity: 0,
      animatedBackground: false,
      clipContent: true,
      locked: false,
      borderRadius: preset.borderRadius,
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
    };
  });

  const rawConns = Array.isArray(rawData.connections) ? rawData.connections : [];
  const connections: PrototypeConnection[] = rawConns
    .map<PrototypeConnection | null>((rc) => {
      const c = (rc || {}) as Record<string, unknown>;
      const fromFrameId = idMap.get(String(c.fromFrameId || '')) || frames[0]?.id;
      const toFrameId = idMap.get(String(c.toFrameId || '')) || frames[1]?.id;
      const fromElementId =
        elIdMap.get(String(c.fromElementId || '')) ||
        frames.find((f) => f.id === fromFrameId)?.elements.find((e) => e.type === 'button')?.id;
      if (!fromFrameId || !toFrameId || !fromElementId || fromFrameId === toFrameId) return null;
      return {
        id: uid('conn'),
        fromFrameId,
        fromElementId,
        toFrameId,
        trigger: (c.trigger as PrototypeTrigger) || 'onClick',
        action: 'navigate',
        transition: (c.transition as PrototypeTransition) || 'smartAnimate',
        duration: 0.35,
      };
    })
    .filter((x): x is PrototypeConnection => x !== null);

  return {
    id: uid('page'),
    name: typeof rawData.pageName === 'string' && rawData.pageName ? rawData.pageName : 'AI Generated Flow',
    frames: frames.length
      ? frames
      : [
          {
            id: uid('frame'),
            name: 'AI Frame 1',
            device: 'mobile',
            x: 80,
            y: 70,
            width: 390,
            height: 844,
            backgroundType: 'solid',
            backgroundColor: '#0B1020',
            gradient: '',
            backgroundBlur: 0,
            backgroundOpacity: 1,
            overlayColor: '#000000',
            overlayOpacity: 0,
            animatedBackground: false,
            clipContent: true,
            locked: false,
            borderRadius: 36,
            autoLayout: {
              enabled: false,
              mode: 'flex-col',
              gap: 16,
              paddingX: 24,
              paddingY: 24,
              align: 'stretch',
              justify: 'start',
            },
            elements: [],
          },
        ],
    connections,
  };
}

export interface AppliedAIActionsResult {
  nextPage: DesignPage;
  nextSelectedFrameId: string | null;
  nextSelectedElementId: string | null;
  shouldReplayAnimation: boolean;
  verified: boolean;
  appliedCount: number;
  mutatedElementIds: string[];
  mutatedFrameIds: string[];
  changes: string[];
}

function normalizeGenericMatchToken(q: string): string {
  const s = q.toLowerCase().trim();
  if (/^(btn|button|buttons|பட்டன்)$/.test(s)) return 'button';
  if (/^(txt|text|label|heading|title|டெக்ஸ்ட்|எழுத்து)$/.test(s)) return 'text';
  if (/^(card|cards|கார்டு)$/.test(s)) return 'card';
  if (/^(input|field|textbox|இன்புட்)$/.test(s)) return 'input';
  if (/^(nav|navbar|header|நேவ்)$/.test(s)) return 'navbar';
  if (/^(img|image|photo|படம்|இமேஜ்)$/.test(s)) return 'image';
  return s;
}

export function applyAIActionsToPage(
  page: DesignPage,
  actions: AIAction[],
  selectedFrameId: string | null,
  selectedElementId: string | null
): AppliedAIActionsResult {
  const beforeFrameSnapshots = new Map<string, string>();
  const beforeElementSnapshots = new Map<string, string>();
  for (const f of page.frames) {
    beforeFrameSnapshots.set(
      f.id,
      JSON.stringify({
        name: f.name,
        device: f.device,
        width: f.width,
        height: f.height,
        backgroundType: f.backgroundType,
        backgroundColor: f.backgroundColor,
        gradient: f.gradient,
        animatedBackground: f.animatedBackground,
        backgroundBlur: f.backgroundBlur,
        borderRadius: f.borderRadius,
        autoLayout: f.autoLayout,
      })
    );
    for (const e of f.elements) {
      beforeElementSnapshots.set(e.id, JSON.stringify(e));
    }
  }
  const beforeFrameIds = new Set(page.frames.map((f) => f.id));
  const beforeConnectionCount = page.connections.length;

  let frames = page.frames.map((f) => ({
    ...f,
    autoLayout: { ...f.autoLayout },
    elements: f.elements.map((e) => ({
      ...e,
      style: { ...e.style, corners: { ...e.style.corners } },
      props: { ...e.props },
      animation: { ...e.animation },
    })),
  }));
  let connections = [...page.connections];
  let selFrameId = selectedFrameId || frames[0]?.id || null;
  let selElId = selectedElementId;
  let shouldReplayAnimation = false;

  const findFrame = (id?: unknown, nameMatch?: unknown) => {
    if (typeof id === 'string' && id) {
      const byId = frames.find((f) => f.id === id);
      if (byId) return byId;
    }
    if (typeof nameMatch === 'string' && nameMatch) {
      const q = nameMatch.toLowerCase();
      const byName = frames.find((f) => f.name.toLowerCase().includes(q));
      if (byName) return byName;
    }
    return frames.find((f) => f.id === selFrameId) || frames[0];
  };

  const findElement = (elId?: unknown, nameMatch?: unknown, frameId?: unknown) => {
    if (typeof elId === 'string' && elId) {
      for (const f of frames) {
        const match = f.elements.find((e) => e.id === elId);
        if (match) return { frame: f, element: match };
      }
    }
    if (typeof nameMatch === 'string' && nameMatch) {
      const q = nameMatch.toLowerCase().trim();
      const normType = normalizeGenericMatchToken(q);
      const activeFrameFirst = [
        ...frames.filter((f) => (typeof frameId === 'string' && frameId ? f.id === frameId : f.id === selFrameId)),
        ...frames.filter((f) => (typeof frameId === 'string' && frameId ? f.id !== frameId : f.id !== selFrameId)),
      ];
      for (const f of activeFrameFirst) {
        if (typeof frameId === 'string' && frameId && f.id !== frameId) continue;
        // Prefer currently selected element if it matches
        if (selElId) {
          const selEl = f.elements.find((e) => e.id === selElId);
          if (
            selEl &&
            (selEl.name.toLowerCase().includes(q) ||
              (selEl.props.text || '').toLowerCase().includes(q) ||
              selEl.type.toLowerCase() === normType ||
              selEl.type.toLowerCase().includes(q))
          ) {
            return { frame: f, element: selEl };
          }
        }
        const match = f.elements.find(
          (e) =>
            e.name.toLowerCase().includes(q) ||
            (e.props.text || '').toLowerCase().includes(q) ||
            e.type.toLowerCase() === normType ||
            e.type.toLowerCase().includes(q)
        );
        if (match) return { frame: f, element: match };
      }
    }
    if (selElId) {
      for (const f of frames) {
        const match = f.elements.find((e) => e.id === selElId);
        if (match) return { frame: f, element: match };
      }
    }
    return null;
  };

  for (const action of actions) {
    const p = action.payload || {};

    switch (action.type) {
      case 'create_frame': {
        const dev = (String(p.device || 'mobile') as DeviceType) in DEVICE_PRESETS
          ? (String(p.device) as DeviceType)
          : 'mobile';
        const preset = DEVICE_PRESETS[dev];
        const maxRight = frames.reduce((acc, f) => Math.max(acc, f.x + f.width), 0);
        const newFrameId = uid('frame');
        const rawEls = Array.isArray(p.elements) ? p.elements : [];
        const newElements = rawEls.map((re, idx) =>
          hydrateRawElement((re || {}) as Record<string, unknown>, idx)
        );
        const newFrame: DesignFrame = {
          id: newFrameId,
          name: typeof p.name === 'string' && p.name ? p.name : `Frame ${frames.length + 1}`,
          device: dev,
          x: frames.length ? maxRight + 130 : 80,
          y: 70,
          width: preset.width,
          height: preset.height,
          backgroundType:
            typeof p.gradient === 'string' && p.gradient.length > 4 ? 'gradient' : 'solid',
          backgroundColor: typeof p.backgroundColor === 'string' ? p.backgroundColor : '#0B1020',
          gradient:
            typeof p.gradient === 'string' && p.gradient.length > 4
              ? p.gradient
              : 'linear-gradient(160deg, #0D1226 0%, #17143A 55%, #071923 100%)',
          backgroundBlur: 0,
          backgroundOpacity: 1,
          overlayColor: '#000000',
          overlayOpacity: 0,
          animatedBackground: false,
          clipContent: true,
          locked: false,
          borderRadius: preset.borderRadius,
          autoLayout: {
            enabled: false,
            mode: 'flex-col',
            gap: 16,
            paddingX: 24,
            paddingY: 24,
            align: 'stretch',
            justify: 'start',
          },
          elements: newElements,
        };
        frames.push(newFrame);
        selFrameId = newFrameId;
        selElId = null;
        break;
      }

      case 'update_frame': {
        const target = findFrame(p.frameId, p.frameName);
        if (!target) break;
        if (typeof p.device === 'string' && p.device in DEVICE_PRESETS) {
          const pr = DEVICE_PRESETS[p.device as DeviceType];
          target.device = p.device as DeviceType;
          target.width = pr.width;
          target.height = pr.height;
          target.borderRadius = pr.borderRadius;
        }
        if (typeof p.backgroundType === 'string') {
          target.backgroundType = p.backgroundType as DesignFrame['backgroundType'];
        }
        if (typeof p.backgroundColor === 'string') {
          target.backgroundColor = p.backgroundColor;
          if (!p.gradient) target.backgroundType = 'solid';
        }
        if (typeof p.gradient === 'string' && p.gradient.length > 4) {
          target.gradient = p.gradient;
          target.backgroundType = 'gradient';
        }
        if (typeof p.animatedBackground === 'boolean') {
          target.animatedBackground = p.animatedBackground;
        }
        if (typeof p.backgroundBlur === 'number') target.backgroundBlur = p.backgroundBlur;
        if (typeof p.borderRadius === 'number') target.borderRadius = p.borderRadius;
        break;
      }

      case 'delete_frame': {
        const target = findFrame(p.frameId, p.frameName);
        if (!target || frames.length <= 1) break;
        frames = frames.filter((f) => f.id !== target.id);
        connections = connections.filter(
          (c) => c.fromFrameId !== target.id && c.toFrameId !== target.id
        );
        selFrameId = frames[0]?.id || null;
        selElId = null;
        break;
      }

      case 'add_element': {
        const target = findFrame(p.frameId, p.frameName);
        if (!target) break;
        const el = hydrateRawElement(p, target.elements.length);
        target.elements.push(el);
        selFrameId = target.id;
        selElId = el.id;
        break;
      }

      case 'update_element': {
        const found = findElement(p.elementId, p.elementNameMatch, p.frameId);
        if (!found) {
          const activeF = findFrame(p.frameId, p.frameName);
          const styleObj = (p.style || {}) as Record<string, unknown>;
          if (activeF && typeof styleObj.borderRadius === 'number') {
            for (const item of activeF.elements) {
              item.style.borderRadius = styleObj.borderRadius;
              item.style.useIndividualRadius = false;
              item.style.corners = {
                tl: styleObj.borderRadius,
                tr: styleObj.borderRadius,
                bl: styleObj.borderRadius,
                br: styleObj.borderRadius,
              };
            }
          }
          break;
        }
        const { element } = found;
        if (typeof p.x === 'number') element.x = p.x;
        if (typeof p.y === 'number') element.y = p.y;
        if (typeof p.width === 'number') element.width = Math.max(24, p.width);
        if (typeof p.height === 'number') element.height = Math.max(20, p.height);
        if (typeof p.widthDelta === 'number') element.width = Math.max(24, element.width + p.widthDelta);
        if (typeof p.heightDelta === 'number') element.height = Math.max(20, element.height + p.heightDelta);
        if (typeof p.rotation === 'number') element.rotation = p.rotation;
        if (typeof p.opacity === 'number') element.opacity = p.opacity;

        if (p.style && typeof p.style === 'object') {
          const st = p.style as Record<string, unknown>;
          const prevGradient = element.style.gradient;
          const prevBackgroundColor = element.style.backgroundColor || '';
          const hasNewGradient =
            typeof st.gradient === 'string' &&
            st.gradient.trim().length > 4 &&
            st.gradient.trim() !== prevGradient;
          const bgColorChanged =
            typeof st.backgroundColor === 'string' &&
            st.backgroundColor.trim() !== '' &&
            st.backgroundColor.trim().toLowerCase() !== prevBackgroundColor.trim().toLowerCase();

          Object.assign(element.style, st);

          if (st.corners && typeof st.corners === 'object') {
            element.style.corners = {
              ...element.style.corners,
              ...(st.corners as Partial<DesignElement['style']['corners']>),
            };
            if (st.useIndividualRadius === undefined) {
              element.style.useIndividualRadius = true;
            }
          } else if (typeof st.borderRadius === 'number') {
            element.style.corners = {
              tl: st.borderRadius,
              tr: st.borderRadius,
              bl: st.borderRadius,
              br: st.borderRadius,
            };
            if (st.useIndividualRadius === undefined) {
              element.style.useIndividualRadius = false;
            }
          }

          if (hasNewGradient) {
            element.style.fillType = String(st.gradient).includes('radial')
              ? 'radial-gradient'
              : 'linear-gradient';
          } else if (
            typeof st.backgroundColor === 'string' &&
            st.backgroundColor.trim() &&
            st.fillType !== 'none' &&
            (bgColorChanged || st.fillType === 'solid' || !st.fillType)
          ) {
            // Setting a new backgroundColor overrides default linear-gradient unless a new gradient was explicitly provided
            element.style.fillType = 'solid';
          }
        }
        if (p.props && typeof p.props === 'object') {
          const pr = p.props as Record<string, unknown>;
          Object.assign(element.props, pr);
          if (typeof pr.textImageSrc === 'string' && pr.textImageSrc && !element.style.textFillMode) {
            element.style.textFillMode = 'image';
          }
          if (typeof pr.textVideoSrc === 'string' && pr.textVideoSrc && !element.style.textFillMode) {
            element.style.textFillMode = 'video';
          }
        }
        selFrameId = found.frame.id;
        selElId = element.id;
        break;
      }

      case 'delete_element': {
        const found = findElement(p.elementId, p.elementNameMatch, p.frameId);
        if (!found) break;
        found.frame.elements = found.frame.elements.filter((e) => e.id !== found.element.id);
        connections = connections.filter((c) => c.fromElementId !== found.element.id);
        if (selElId === found.element.id) selElId = null;
        break;
      }

      case 'connect_frames': {
        const source = findElement(p.fromElementId, p.fromElementNameMatch, p.fromFrameId);
        const destFrame = findFrame(p.toFrameId, p.toFrameNameMatch);
        if (!source || !destFrame || source.frame.id === destFrame.id) break;
        const exists = connections.some(
          (c) => c.fromElementId === source.element.id && c.toFrameId === destFrame.id
        );
        if (!exists) {
          connections.push({
            id: uid('conn'),
            fromFrameId: source.frame.id,
            fromElementId: source.element.id,
            toFrameId: destFrame.id,
            trigger: (p.trigger as PrototypeTrigger) || 'onClick',
            action: 'navigate',
            transition: (p.transition as PrototypeTransition) || 'smartAnimate',
            duration: 0.35,
          });
        }
        break;
      }

      case 'apply_theme':
      case 'generate_theme': {
        const themeQuery = String(p.prompt || p.theme || 'off-green');
        const matchedTheme =
          resolveThemeFromPrompt(themeQuery) ||
          (action.type === 'generate_theme'
            ? buildDeterministicThemeFromPrompt(themeQuery)
            : buildDeterministicThemeFromPrompt(themeQuery));
        const targetIds = new Set(
          p.targetFrameId ? [String(p.targetFrameId)] : frames.map((f) => f.id)
        );
        frames = frames.map((f) => (targetIds.has(f.id) ? applyThemePresetToFrame(f, matchedTheme) : f));
        break;
      }

      case 'convert_to_button': {
        const found = findElement(p.elementId, p.elementNameMatch, p.frameId);
        if (!found) break;
        const { element } = found;
        element.type = 'button';
        if (!element.props.text) {
          element.props.text = element.name || 'Button';
        }
        if (typeof p.text === 'string' && p.text.trim()) {
          element.props.text = p.text;
        }
        selFrameId = found.frame.id;
        selElId = element.id;
        break;
      }

      case 'set_element_script': {
        const found = findElement(p.elementId, p.elementNameMatch, p.frameId);
        const fallbackBtn =
          !found && frames[0]
            ? frames[0].elements.find((e) => e.type === 'button') || frames[0].elements[0]
            : null;
        const target = found?.element || fallbackBtn;
        const targetFrame = found?.frame || frames[0];
        if (!target || !targetFrame) break;
        target.props.customScript = String(p.script || '');
        selFrameId = targetFrame.id;
        selElId = target.id;
        break;
      }

      case 'set_input_validation': {
        const found = findElement(p.elementId, p.elementNameMatch, p.frameId);
        const fallbackInp =
          !found && frames[0]
            ? frames[0].elements.find((e) => e.type === 'input' || e.type === 'password' || e.type === 'button') ||
              frames[0].elements[0]
            : null;
        const target = found?.element || fallbackInp;
        const targetFrame = found?.frame || frames[0];
        if (!target || !targetFrame) break;
        target.props.inputValidation = {
          mode: (String(p.mode || 'any') as InputValidationMode),
          requiredChars: typeof p.requiredChars === 'string' ? p.requiredChars : target.props.inputValidation?.requiredChars,
          customRegex: typeof p.customRegex === 'string' ? p.customRegex : target.props.inputValidation?.customRegex,
          minLength: typeof p.minLength === 'number' ? p.minLength : target.props.inputValidation?.minLength,
          errorMessage: typeof p.errorMessage === 'string' ? p.errorMessage : target.props.inputValidation?.errorMessage,
        };
        selFrameId = targetFrame.id;
        selElId = target.id;
        break;
      }

      case 'replace_color': {
        const findHex = normalizeHex6(String(p.findColor || ''));
        const replaceHex = normalizeHex6(String(p.replaceColor || ''));
        if (!findHex || !replaceHex) break;
        for (const f of frames) {
          if (normalizeHex6(f.backgroundColor) === findHex) f.backgroundColor = replaceHex;
          if (f.gradient) f.gradient = replaceColorToken(f.gradient, findHex, replaceHex) || f.gradient;
          for (const el of f.elements) {
            if (normalizeHex6(el.style.backgroundColor) === findHex) el.style.backgroundColor = replaceHex;
            if (normalizeHex6(el.style.color) === findHex) el.style.color = replaceHex;
            if (normalizeHex6(el.style.borderColor) === findHex) el.style.borderColor = replaceHex;
            if (el.style.textGlowColor && normalizeHex6(el.style.textGlowColor) === findHex) {
              el.style.textGlowColor = replaceHex;
            }
            if (el.style.textShadowColor && normalizeHex6(el.style.textShadowColor) === findHex) {
              el.style.textShadowColor = replaceHex;
            }
            if (el.style.gradient) {
              el.style.gradient = replaceColorToken(el.style.gradient, findHex, replaceHex) || el.style.gradient;
            }
            if (el.style.textGradient) {
              el.style.textGradient = replaceColorToken(el.style.textGradient, findHex, replaceHex);
            }
          }
        }
        break;
      }

      case 'make_responsive': {
        const target = findFrame(p.frameId, p.frameName);
        if (!target) break;
        target.autoLayout = {
          ...target.autoLayout,
          enabled: p.enableAutoLayout !== false,
          mode: (p.mode as 'flex-col' | 'flex-row' | 'grid') || 'flex-col',
          gap: typeof p.gap === 'number' ? p.gap : 16,
          paddingX: 24,
          paddingY: 48,
        };
        break;
      }

      case 'reflow_device': {
        const rawDev = String(p.device || 'desktop').toLowerCase();
        const targetDevice: DeviceType =
          rawDev === 'phone' || rawDev === 'mobile'
            ? 'mobile'
            : rawDev === 'tablet' || rawDev === 'ipad' || rawDev === 'tab'
              ? 'tablet'
              : rawDev === 'laptop'
                ? 'laptop'
                : rawDev === 'desktop' || rawDev === 'pc' || rawDev === 'web'
                  ? 'desktop'
                  : (rawDev as DeviceType) in DEVICE_PRESETS
                    ? (rawDev as DeviceType)
                    : 'desktop';
        const scope = String(p.scope || 'page').toLowerCase();
        if (scope === 'frame') {
          const target = findFrame(p.frameId, p.frameName);
          if (target) {
            const idx = frames.findIndex((f) => f.id === target.id);
            if (idx >= 0) {
              frames[idx] = reflowFrameToDevice(frames[idx], targetDevice);
              selFrameId = frames[idx].id;
            }
          }
        } else {
          const reflowed = reflowPageToDevice({ ...page, frames, connections }, targetDevice);
          frames = reflowed.frames;
          selFrameId = frames[0]?.id || selFrameId;
        }
        break;
      }

      case 'add_animation': {
        const found = findElement(p.elementId, p.elementNameMatch, p.frameId);
        const targets = found
          ? [found.element]
          : findFrame(p.frameId)?.elements.slice(0, 4) || [];
        for (const el of targets) {
          if (typeof p.entrance === 'string') {
            el.animation.entrance = p.entrance as AnimationType;
          }
          if (typeof p.hover === 'string') {
            el.animation.hover = p.hover as HoverAnimationType;
          }
          if (typeof p.duration === 'number') {
            el.animation.duration = p.duration;
          }
        }
        shouldReplayAnimation = true;
        break;
      }

      case 'bulk_update_elements': {
        const textMatch = typeof p.textMatch === 'string' ? p.textMatch.toLowerCase().trim() : '';
        const typeMatchRaw = typeof p.typeMatch === 'string' ? p.typeMatch.toLowerCase().trim() : '';
        const typeMatch = typeMatchRaw ? normalizeGenericMatchToken(typeMatchRaw) : '';
        const onlySelected = Boolean(p.onlySelected);
        for (const f of frames) {
          for (const el of f.elements) {
            if (onlySelected && el.id !== selElId) continue;
            const matchesText =
              !textMatch ||
              el.name.toLowerCase().includes(textMatch) ||
              (el.props.text || '').toLowerCase().includes(textMatch) ||
              (el.props.subtitle || '').toLowerCase().includes(textMatch);
            const matchesType =
              !typeMatch ||
              el.type.toLowerCase() === typeMatch ||
              (typeMatch === 'title' && el.type === 'text' && el.style.fontSize >= 18);
            if (!matchesText || !matchesType) continue;

            if (typeof p.fontSize === 'number') el.style.fontSize = Math.max(8, p.fontSize);
            if (typeof p.fontSizeDelta === 'number') {
              el.style.fontSize = Math.max(8, el.style.fontSize + p.fontSizeDelta);
            }
            if (typeof p.scaleFactor === 'number' && p.scaleFactor > 0.2 && p.scaleFactor < 3) {
              el.width = Math.max(24, Math.round(el.width * p.scaleFactor));
              el.height = Math.max(20, Math.round(el.height * p.scaleFactor));
              el.style.fontSize = Math.max(9, Math.round(el.style.fontSize * p.scaleFactor));
            }
            if (typeof p.widthDelta === 'number') el.width = Math.max(24, el.width + p.widthDelta);
            if (typeof p.heightDelta === 'number') el.height = Math.max(20, el.height + p.heightDelta);
            if (typeof p.color === 'string') el.style.color = p.color;
            if (typeof p.gradient === 'string' && p.gradient.length > 4) {
              el.style.gradient = p.gradient;
              el.style.fillType = p.gradient.includes('radial') ? 'radial-gradient' : 'linear-gradient';
            } else if (typeof p.backgroundColor === 'string') {
              el.style.fillType = 'solid';
              el.style.backgroundColor = p.backgroundColor;
            }
            if (typeof p.fontFamily === 'string') el.style.fontFamily = p.fontFamily;
            if (p.corners && typeof p.corners === 'object') {
              el.style.useIndividualRadius = true;
              el.style.corners = {
                ...el.style.corners,
                ...(p.corners as Partial<DesignElement['style']['corners']>),
              };
            } else if (typeof p.borderRadius === 'number') {
              el.style.useIndividualRadius = false;
              el.style.borderRadius = p.borderRadius;
              el.style.corners = {
                tl: p.borderRadius,
                tr: p.borderRadius,
                bl: p.borderRadius,
                br: p.borderRadius,
              };
            }
            if (typeof p.textGlowColor === 'string') el.style.textGlowColor = p.textGlowColor;
            if (typeof p.textGlowIntensity === 'number') {
              el.style.textGlowIntensity = p.textGlowIntensity;
            }
            if (typeof p.textFillMode === 'string') {
              el.style.textFillMode = p.textFillMode as DesignElement['style']['textFillMode'];
            }
            if (typeof p.textGradient === 'string') el.style.textGradient = p.textGradient;
            if (typeof p.textStrokeWidth === 'number') el.style.textStrokeWidth = p.textStrokeWidth;
            if (typeof p.textStrokeColor === 'string') el.style.textStrokeColor = p.textStrokeColor;
            if (typeof p.textTransform === 'string') {
              el.style.textTransform = p.textTransform as DesignElement['style']['textTransform'];
            }
          }
        }
        break;
      }

      default:
        break;
    }
  }

  // Output Verification Diff: Confirm real mutations happened before reporting success
  const mutatedElementIds: string[] = [];
  const mutatedFrameIds: string[] = [];
  const changes: string[] = [];

  const afterFrameIds = new Set(frames.map((f) => f.id));
  for (const f of frames) {
    if (!beforeFrameIds.has(f.id)) {
      mutatedFrameIds.push(f.id);
      changes.push(`Created frame "${f.name}" (${f.elements.length} elements)`);
      continue;
    }
    const prevFrameJson = beforeFrameSnapshots.get(f.id);
    const nextFrameJson = JSON.stringify({
      name: f.name,
      device: f.device,
      width: f.width,
      height: f.height,
      backgroundType: f.backgroundType,
      backgroundColor: f.backgroundColor,
      gradient: f.gradient,
      animatedBackground: f.animatedBackground,
      backgroundBlur: f.backgroundBlur,
      borderRadius: f.borderRadius,
      autoLayout: f.autoLayout,
    });
    if (prevFrameJson !== nextFrameJson) {
      mutatedFrameIds.push(f.id);
      changes.push(`Frame "${f.name}": ${f.backgroundType} ${f.backgroundType === 'solid' ? f.backgroundColor : ''}`.trim());
    }

    for (const el of f.elements) {
      const prevElJson = beforeElementSnapshots.get(el.id);
      if (!prevElJson) {
        mutatedElementIds.push(el.id);
        changes.push(`Added "${el.name}" (${el.type})`);
        continue;
      }
      if (prevElJson !== JSON.stringify(el)) {
        mutatedElementIds.push(el.id);
        const prevEl = JSON.parse(prevElJson) as DesignElement;
        const diffs: string[] = [];
        if (prevEl.style.backgroundColor !== el.style.backgroundColor || prevEl.style.fillType !== el.style.fillType) {
          diffs.push(`bg=${el.style.fillType === 'solid' ? el.style.backgroundColor : el.style.fillType}`);
        }
        if (prevEl.style.color !== el.style.color) diffs.push(`textColor=${el.style.color}`);
        if (JSON.stringify(prevEl.style.corners) !== JSON.stringify(el.style.corners) || prevEl.style.borderRadius !== el.style.borderRadius) {
          diffs.push(
            el.style.useIndividualRadius
              ? `corners=${el.style.corners.tl}/${el.style.corners.tr}/${el.style.corners.bl}/${el.style.corners.br}px`
              : `radius=${el.style.borderRadius}px`
          );
        }
        if (prevEl.style.textGlowIntensity !== el.style.textGlowIntensity || prevEl.style.textGlowColor !== el.style.textGlowColor) {
          diffs.push(`textGlow=${el.style.textGlowIntensity ?? 0}px`);
        }
        if (prevEl.type !== el.type) diffs.push(`type=${el.type}`);
        if (prevEl.props.customScript !== el.props.customScript) diffs.push('customScript updated');
        if (JSON.stringify(prevEl.props.inputValidation) !== JSON.stringify(el.props.inputValidation)) {
          diffs.push(`validation=${el.props.inputValidation?.mode || 'any'}`);
        }
        if (prevEl.props.text !== el.props.text) diffs.push(`text="${el.props.text}"`);
        if (prevEl.style.fontSize !== el.style.fontSize) diffs.push(`fontSize=${el.style.fontSize}px`);
        changes.push(`${el.name}${diffs.length ? ` (${diffs.join(', ')})` : ' updated'}`);
      }
    }
  }

  for (const prevId of beforeFrameIds) {
    if (!afterFrameIds.has(prevId)) {
      mutatedFrameIds.push(prevId);
      changes.push('Deleted frame');
    }
  }
  const afterElIds = new Set(frames.flatMap((f) => f.elements.map((e) => e.id)));
  for (const prevElId of beforeElementSnapshots.keys()) {
    if (!afterElIds.has(prevElId)) {
      mutatedElementIds.push(prevElId);
      changes.push('Removed element');
    }
  }
  if (connections.length !== beforeConnectionCount) {
    changes.push('Updated prototype connections');
  }

  const appliedCount = changes.length;
  const verified = appliedCount > 0;

  return {
    nextPage: { ...page, frames, connections },
    nextSelectedFrameId: selFrameId,
    nextSelectedElementId: selElId,
    shouldReplayAnimation,
    verified,
    appliedCount,
    mutatedElementIds,
    mutatedFrameIds,
    changes,
  };
}
