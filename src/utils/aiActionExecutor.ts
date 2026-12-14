import {
  createDefaultStyle,
  createElementFromType,
  DEVICE_PRESETS,
  uid,
} from '../data/presets';
import {
  AIAction,
  AnimationType,
  DesignElement,
  DesignFrame,
  DesignPage,
  DeviceType,
  ElementType,
  HoverAnimationType,
  PrototypeConnection,
  PrototypeTransition,
  PrototypeTrigger,
} from '../types/design';
import { reflowFrameToDevice, reflowPageToDevice } from './responsiveReflow';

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

export function applyAIActionsToPage(
  page: DesignPage,
  actions: AIAction[],
  selectedFrameId: string | null,
  selectedElementId: string | null
): {
  nextPage: DesignPage;
  nextSelectedFrameId: string | null;
  nextSelectedElementId: string | null;
  shouldReplayAnimation: boolean;
} {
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
      const q = nameMatch.toLowerCase();
      for (const f of frames) {
        if (typeof frameId === 'string' && frameId && f.id !== frameId) continue;
        const match = f.elements.find(
          (e) =>
            e.name.toLowerCase().includes(q) ||
            (e.props.text || '').toLowerCase().includes(q) ||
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
          // If no specific element selected, apply cornerRadius or theme updates to all elements on active frame
          const activeF = findFrame(p.frameId, p.frameName);
          const styleObj = (p.style || {}) as Record<string, unknown>;
          if (activeF && typeof styleObj.borderRadius === 'number') {
            for (const item of activeF.elements) {
              item.style.borderRadius = styleObj.borderRadius;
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
          Object.assign(element.style, st);
          if (typeof st.borderRadius === 'number') {
            element.style.corners = {
              tl: st.borderRadius,
              tr: st.borderRadius,
              bl: st.borderRadius,
              br: st.borderRadius,
            };
          }
          if (typeof st.gradient === 'string' && st.gradient.length > 4) {
            element.style.fillType = st.gradient.includes('radial')
              ? 'radial-gradient'
              : 'linear-gradient';
          } else if (typeof st.backgroundColor === 'string' && !st.fillType) {
            element.style.fillType = 'solid';
          }
        }
        if (p.props && typeof p.props === 'object') {
          Object.assign(element.props, p.props);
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

      case 'apply_theme': {
        const theme = String(p.theme || 'off-green').toLowerCase();
        const themeMap: Record<string, { frameGrad: string; btnGrad: string; accent: string }> = {
          'off-green': {
            frameGrad: 'linear-gradient(155deg, #091712 0%, #123327 52%, #0B1F18 100%)',
            btnGrad: 'linear-gradient(90deg, #1E6B52 0%, #34D399 100%)',
            accent: '#52A88B',
          },
          'off-red': {
            frameGrad: 'linear-gradient(155deg, #1B090D 0%, #42131D 52%, #19090D 100%)',
            btnGrad: 'linear-gradient(90deg, #9F2A3E 0%, #E67A84 100%)',
            accent: '#E67A84',
          },
          'midnight-blue': {
            frameGrad: 'linear-gradient(155deg, #070C1B 0%, #102047 52%, #081226 100%)',
            btnGrad: 'linear-gradient(90deg, #2563EB 0%, #22D3EE 100%)',
            accent: '#38BDF8',
          },
          'neon-cyber': {
            frameGrad: 'radial-gradient(circle at 20% 20%, #31175E 0%, #0D1224 55%, #071921 100%)',
            btnGrad: 'linear-gradient(90deg, #EC4899 0%, #7C3AED 50%, #22D3EE 100%)',
            accent: '#A78BFA',
          },
          'minimal-light': {
            frameGrad: 'linear-gradient(180deg, #F8FAFC 0%, #EEF2F6 100%)',
            btnGrad: 'linear-gradient(90deg, #0F172A 0%, #334155 100%)',
            accent: '#0F172A',
          },
          pastel: {
            frameGrad: 'linear-gradient(145deg, #1E1B2E 0%, #2D2644 55%, #1D2B38 100%)',
            btnGrad: 'linear-gradient(90deg, #A78BFA 0%, #93C5FD 100%)',
            accent: '#DDD6FE',
          },
        };
        const chosen = themeMap[theme] || themeMap['off-green'];
        const targetFrames = p.targetFrameId
          ? frames.filter((f) => f.id === p.targetFrameId)
          : frames;
        for (const f of targetFrames) {
          f.backgroundType = 'gradient';
          f.gradient = chosen.frameGrad;
          for (const el of f.elements) {
            if (el.type === 'button') {
              el.style.fillType = 'linear-gradient';
              el.style.gradient = chosen.btnGrad;
            }
            if (theme === 'minimal-light' && el.type === 'text') {
              el.style.color = '#0F172A';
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
        const typeMatch = typeof p.typeMatch === 'string' ? p.typeMatch.toLowerCase().trim() : '';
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
            if (typeof p.backgroundColor === 'string') {
              el.style.fillType = 'solid';
              el.style.backgroundColor = p.backgroundColor;
            }
            if (typeof p.fontFamily === 'string') el.style.fontFamily = p.fontFamily;
            if (typeof p.borderRadius === 'number') {
              el.style.borderRadius = p.borderRadius;
              el.style.corners = {
                tl: p.borderRadius,
                tr: p.borderRadius,
                bl: p.borderRadius,
                br: p.borderRadius,
              };
            }
          }
        }
        break;
      }

      default:
        break;
    }
  }

  return {
    nextPage: { ...page, frames, connections },
    nextSelectedFrameId: selFrameId,
    nextSelectedElementId: selElId,
    shouldReplayAnimation,
  };
}
