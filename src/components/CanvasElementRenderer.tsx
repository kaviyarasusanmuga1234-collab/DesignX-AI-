import React, { useState } from 'react';
import {
  Check,
  ChevronDown,
  Code2,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Layers,
  Lock,
  Mail,
  Play,
  Search,
  Shield,
  ShoppingBag,
  Sparkles,
  Volume2,
  Wand2,
  Zap,
} from 'lucide-react';
import DOMPurify from 'dompurify';
import { DesignElement } from '../types/design';
import { evaluatePasswordStrength, hashPasswordSha256 } from '../utils/securityAuditor';
import { buildElementMultiAnimationCss } from '../data/animationsCatalog1000';
import { soundSynthEngine } from '../utils/soundSynthEngine';
import { computeOutlineStrokeRgba, loadFontSafely } from '../data/fontsCatalog500';
import { findSoundById } from '../data/soundLibrary1000';
import { buildIframeFontLink } from '../utils/socialCodeEditor';
import { Model3DRenderer } from './Model3DRenderer';

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Sparkles,
  Layers,
  Wand2,
  Code2,
  Mail,
  Lock,
  Shield,
  Zap,
  ShoppingBag,
  Search,
  Play,
};

interface CanvasElementRendererProps {
  element: DesignElement;
  isPreview?: boolean;
  isEditingText?: boolean;
  animationTick?: number;
  inputValue?: string;
  onInputValueChange?: (elementId: string, nextVal: string) => void;
  validationError?: string | null;
  onPreviewClick?: (element: DesignElement, event: React.MouseEvent) => void;
  onTextChange?: (nextText: string) => void;
  onFinishEdit?: () => void;
  onTriggerInteraction?: (trigger: 'onClick' | 'onHover') => void;
}

export const CanvasElementRenderer: React.FC<CanvasElementRendererProps> = ({
  element,
  isPreview = false,
  isEditingText = false,
  animationTick = 0,
  inputValue,
  onInputValueChange,
  validationError,
  onPreviewClick,
  onTextChange,
  onFinishEdit,
  onTriggerInteraction,
}) => {
  const [localChecked, setLocalChecked] = useState(Boolean(element.props.checked));
  const [localSlider, setLocalSlider] = useState(element.props.sliderValue ?? 65);
  const [localTab, setLocalTab] = useState(element.props.activeTab ?? 0);
  const [showPass, setShowPass] = useState(false);
  const [localPassValue, setLocalPassValue] = useState('');
  const [localTextValue, setLocalTextValue] = useState('');
  const [hashedReady, setHashedReady] = useState(false);

  const s = element.style;
  const p = element.props;

  React.useEffect(() => {
    if (s.fontFamily) loadFontSafely(s.fontFamily);
  }, [s.fontFamily]);

  const borderRadius = s.useIndividualRadius
    ? `${s.corners.tl}px ${s.corners.tr}px ${s.corners.br}px ${s.corners.bl}px`
    : `${s.borderRadius}px`;

  const VECTOR_SHAPE_TYPES = new Set([
    'triangle',
    'diamond',
    'pentagon',
    'polygon',
    'octagon',
    'star',
    'starburst',
    'heart',
    'shield',
    'lightning',
    'arch',
    'blob',
    'cross',
    'half-circle',
    'wave',
    'arrow',
    'arrow-left',
    'arrow-double',
    'speech-bubble',
    'ribbon',
  ]);
  const isVectorShape = Boolean(p.customShapePath) || VECTOR_SHAPE_TYPES.has(element.type);

  // Strictly separate shape color vs container box background color
  const background = isVectorShape
    ? s.fillType === 'linear-gradient' || s.fillType === 'radial-gradient'
      ? s.gradient
      : s.fillType === 'solid' && s.backgroundColor && s.backgroundColor !== 'transparent'
        ? s.backgroundColor
        : 'transparent'
    : s.fillType === 'none'
      ? 'transparent'
      : s.fillType === 'linear-gradient' || s.fillType === 'radial-gradient'
        ? s.gradient
        : s.backgroundColor;

  const resolvedShapeColor =
    s.shapeColor ||
    (s.backgroundColor && s.backgroundColor !== 'transparent'
      ? s.backgroundColor
      : element.type.startsWith('arrow')
        ? s.color || '#22D3EE'
        : '#7C3AED');
  const shapeFill = s.shapeFillType === 'none' ? 'none' : resolvedShapeColor;
  const shapeStroke = s.shapeStrokeColor || s.color || '#FFFFFF';
  const shapeStrokeW = Math.max(0, Number(s.shapeStrokeWidth ?? 0));
  const shapeOpac = Math.max(0, Math.min(1, Number(s.shapeOpacity ?? 1)));

  const shadows: string[] = [];
  if (s.neumorphism) {
    shadows.push('8px 8px 18px rgba(2, 6, 23, 0.72), -6px -6px 14px rgba(148, 163, 184, 0.08)');
  } else if (s.shadow && s.shadow !== 'none') {
    shadows.push(s.shadow);
  }
  if (s.shadowColor && ((s.shadowBlur ?? 0) > 0 || (s.shadowX ?? 0) !== 0 || (s.shadowY ?? 0) !== 0)) {
    shadows.push(`${s.shadowX ?? 0}px ${s.shadowY ?? 4}px ${s.shadowBlur ?? 14}px ${s.shadowColor}`);
  }
  if ((s.outlineGlowIntensity ?? 0) > 0 && s.outlineGlowColor) {
    const og = Math.max(2, s.outlineGlowIntensity ?? 0);
    shadows.push(`0 0 0 1px ${s.outlineGlowColor}, 0 0 ${Math.round(og * 0.6)}px ${s.outlineGlowColor}, 0 0 ${og}px ${s.outlineGlowColor}`);
  }
  if ((s.innerGlowIntensity ?? 0) > 0 && s.innerGlowColor) {
    const ig = Math.max(2, s.innerGlowIntensity ?? 0);
    shadows.push(`inset 0 0 ${Math.round(ig * 0.55)}px ${s.innerGlowColor}, inset 0 0 ${ig}px ${s.innerGlowColor}`);
  }
  if (!isVectorShape && (s.glowIntensity ?? 0) > 0 && s.glowColor) {
    const gl = Math.max(2, s.glowIntensity ?? 0);
    const gx = s.glowPosX ?? 0;
    const gy = s.glowPosY ?? 0;
    const gs = s.glowSpread ?? 0;
    shadows.push(`${gx}px ${gy}px ${Math.round(gl * 0.45)}px ${gs}px ${s.glowColor}, ${gx}px ${gy}px ${gl}px ${Math.round(gs * 1.4)}px ${s.glowColor}`);
  }
  if (s.innerShadow && s.innerShadow !== 'none') {
    shadows.push(s.innerShadow);
  }
  // Realistic Drop Shadow (supports Opacity, Spread & Inset)
  if (s.dropShadowEnabled) {
    const rawHex = (s.dropShadowColor || '#000000').replace('#', '');
    const r = parseInt(rawHex.slice(0, 2) || '00', 16) || 0;
    const g = parseInt(rawHex.slice(2, 4) || '00', 16) || 0;
    const b = parseInt(rawHex.slice(4, 6) || '00', 16) || 0;
    const op = Math.max(0, Math.min(1, s.dropShadowOpacity ?? 0.52));
    const dx = s.dropShadowX ?? 0;
    const dy = s.dropShadowY ?? 14;
    const db = s.dropShadowBlur ?? 28;
    const ds = s.dropShadowSpread ?? -2;
    shadows.push(`${s.dropShadowInset ? 'inset ' : ''}${dx}px ${dy}px ${db}px ${ds}px rgba(${r}, ${g}, ${b}, ${op})`);
  }
  // Static Glowing Border shadow when enabled and not animated
  if (s.glowBorderEnabled && !s.glowBorderAnimated) {
    const gbc = s.glowBorderColor || '#22D3EE';
    const gbi = Math.max(4, s.glowBorderIntensity ?? 16);
    shadows.push(`0 0 ${gbi}px ${gbc}, inset 0 0 ${Math.round(gbi * 0.45)}px ${gbc}`);
  }

  const hasCustomAnim = Boolean(
    element.animation.customAnimationName && element.animation.customKeyframesCss
  );
  const safeCustomKeyframes = hasCustomAnim
    ? String(element.animation.customKeyframesCss)
        .replace(/<\/?[^>]+>/g, '')
        .replace(/@import[^;]*;?/gi, '')
        .replace(/url\s*\([^)]*\)/gi, 'none')
        .replace(/expression\s*\([^)]*\)/gi, 'none')
    : '';

  const animClass =
    !hasCustomAnim && element.animation.entrance !== 'none'
      ? `dx-anim-${element.animation.entrance}`
      : '';
  const hoverClass =
    element.animation.hover !== 'none' ? `dx-hover-${element.animation.hover}` : '';
  const fxEffect = element.animation.fxEffect || 'none';
  const fxClass =
    fxEffect === 'neon-glow'
      ? 'dx-fx-neon-glow'
      : fxEffect === 'hologram'
        ? 'dx-fx-hologram'
        : fxEffect === 'pulse-ring' && !hasCustomAnim && !animClass
          ? 'dx-fx-pulse-ring'
          : fxEffect === 'glitch' && !hasCustomAnim && !animClass
            ? 'dx-fx-glitch'
            : '';

  const computedTextShadow =
    s.textShadow && s.textShadow !== 'none'
      ? s.textShadow
      : s.textShadowColor && ((s.textShadowBlur ?? 0) > 0 || (s.textShadowX ?? 0) !== 0 || (s.textShadowY ?? 0) !== 0)
        ? `${s.textShadowX ?? 0}px ${s.textShadowY ?? 2}px ${s.textShadowBlur ?? 8}px ${s.textShadowColor}`
        : undefined;

  const glowIntensity = s.textGlowIntensity ?? 0;
  const glowColor = s.textGlowColor || '#22D3EE';
  const glowShadow =
    glowIntensity > 0
      ? `0 0 ${Math.max(2, Math.round(glowIntensity * 0.35))}px ${glowColor}, 0 0 ${glowIntensity}px ${glowColor}, 0 0 ${Math.round(glowIntensity * 1.9)}px ${glowColor}`
      : undefined;

  const combinedTextShadow =
    [glowShadow, computedTextShadow].filter(Boolean).join(', ') || undefined;

  const textFillMode = s.textFillMode || 'solid';
  const isClippedTextFill =
    textFillMode === 'gradient' ||
    (textFillMode === 'image' && Boolean(p.textImageSrc)) ||
    (textFillMode === 'video' && Boolean(p.textVideoSrc));

  const multiAnimResult = buildElementMultiAnimationCss(element.animation.multiAnimations);
  const hasMultiAnim = Boolean(multiAnimResult.animationValue);

  const customAnimStyle: React.CSSProperties = hasMultiAnim
    ? {
        animation: multiAnimResult.animationValue,
      }
    : hasCustomAnim
      ? {
          animationName: element.animation.customAnimationName,
          animationDuration: `${element.animation.duration || 2.2}s`,
          animationTimingFunction: element.animation.easing || 'cubic-bezier(0.16, 1, 0.3, 1)',
          animationDelay: `${element.animation.delay || 0}s`,
          animationIterationCount: element.animation.iterationCount || '1',
          animationFillMode: 'both',
        }
      : {};

  const hasSideBorders =
    s.borderTopWidth !== undefined ||
    s.borderRightWidth !== undefined ||
    s.borderBottomWidth !== undefined ||
    s.borderLeftWidth !== undefined;
  const effectiveBorder =
    isPreview && validationError
      ? '1.5px solid #FB7185'
      : s.glowBorderEnabled
        ? `${Math.max(1, s.glowBorderWidth ?? 2)}px solid ${s.glowBorderColor || '#22D3EE'}`
        : hasSideBorders
          ? undefined
          : s.borderWidth > 0
            ? `${s.borderWidth}px ${s.borderStyle} ${s.borderColor}`
            : 'none';

  const sideBorderStyle: React.CSSProperties =
    !s.glowBorderEnabled && !(isPreview && validationError) && hasSideBorders
      ? {
          borderTop: (s.borderTopWidth ?? 0) > 0 ? `${s.borderTopWidth}px ${s.borderStyle} ${s.borderTopColor || s.borderColor}` : 'none',
          borderRight: (s.borderRightWidth ?? 0) > 0 ? `${s.borderRightWidth}px ${s.borderStyle} ${s.borderRightColor || s.borderColor}` : 'none',
          borderBottom: (s.borderBottomWidth ?? 0) > 0 ? `${s.borderBottomWidth}px ${s.borderStyle} ${s.borderBottomColor || s.borderColor}` : 'none',
          borderLeft: (s.borderLeftWidth ?? 0) > 0 ? `${s.borderLeftWidth}px ${s.borderStyle} ${s.borderLeftColor || s.borderColor}` : 'none',
        }
      : {};

  const hasSidePadding =
    s.paddingTop !== undefined ||
    s.paddingRight !== undefined ||
    s.paddingBottom !== undefined ||
    s.paddingLeft !== undefined;
  const effectivePadding = hasSidePadding
    ? `${s.paddingTop ?? s.padding}px ${s.paddingRight ?? s.padding}px ${s.paddingBottom ?? s.padding}px ${s.paddingLeft ?? s.padding}px`
    : `${s.padding}px`;

  const filterParts: string[] = [];
  if (s.blur > 0) filterParts.push(`blur(${s.blur}px)`);
  if (isVectorShape && (s.glowIntensity ?? 0) > 0 && s.glowColor && !s.liveRgbGlow) {
    const gAmt = Math.max(2, s.glowIntensity ?? 0);
    filterParts.push(`drop-shadow(0 0 ${Math.round(gAmt * 0.4)}px ${s.glowColor}) drop-shadow(0 0 ${gAmt}px ${s.glowColor})`);
  }
  const flipTransform =
    s.flipX || s.flipY ? `scale(${s.flipX ? -1 : 1}, ${s.flipY ? -1 : 1})` : undefined;
  const textTransformExtra = [
    s.textScaleX !== undefined || s.textScaleY !== undefined
      ? `scale(${s.textScaleX ?? 1}, ${s.textScaleY ?? 1})`
      : '',
    s.textSkewX ? `skewX(${s.textSkewX}deg)` : '',
  ]
    .filter(Boolean)
    .join(' ');
  const combinedTransform = [flipTransform, textTransformExtra].filter(Boolean).join(' ') || undefined;

  const baseStyle: React.CSSProperties = {
    width: '100%',
    height: '100%',
    boxSizing: 'border-box',
    background,
    border: effectiveBorder,
    ...sideBorderStyle,
    borderRadius,
    boxShadow: shadows.length ? shadows.join(', ') : undefined,
    filter: filterParts.length ? filterParts.join(' ') : undefined,
    transform: combinedTransform,
    backdropFilter:
      s.glassmorphism || s.backdropBlur > 0 ? `blur(${s.backdropBlur || 12}px)` : undefined,
    mixBlendMode: s.blendMode,
    padding: effectivePadding,
    fontFamily: `'${s.fontFamily}', sans-serif`,
    fontSize: `${s.fontSize}px`,
    fontWeight: s.fontWeight,
    fontStyle: s.fontStyle || 'normal',
    fontVariant: s.fontVariant || 'normal',
    textAlign: s.textAlign,
    lineHeight: s.lineHeight,
    letterSpacing: `${s.letterSpacing}px`,
    wordSpacing: s.wordSpacing ? `${s.wordSpacing}px` : undefined,
    textIndent: s.textIndent ? `${s.textIndent}px` : undefined,
    color: s.color,
    textDecoration: s.textDecorationLine ? undefined : s.textDecoration,
    textDecorationLine: s.textDecorationLine || undefined,
    textDecorationStyle: s.textDecorationStyle || undefined,
    textTransform: s.textTransform || 'none',
    textShadow: isClippedTextFill ? undefined : combinedTextShadow,
    WebkitTextStroke:
      (s.textStrokeWidth ?? 0) > 0
        ? `${s.textStrokeWidth}px ${computeOutlineStrokeRgba(
            s.textStrokeColor || '#0F172A',
            s.textStrokeDarkness ?? 0,
            s.textStrokeOpacity ?? 1
          )}`
        : undefined,
    overflow:
      (isVectorShape && ((s.glowIntensity ?? 0) > 0 || s.liveRgbGlow)) ||
      (s.bgGlowIntensity ?? 0) > 0 ||
      (s.textLiveGlow && (s.textGlowIntensity ?? 0) > 0)
        ? 'visible'
        : p.sourceSelector && element.type === 'text'
          ? 'visible'
          : 'hidden',
    ['--dx-dur' as string]: `${element.animation.duration}s`,
    ['--dx-delay' as string]: `${element.animation.delay}s`,
    ['--dx-ease' as string]: element.animation.easing,
    ['--dx-iter' as string]: element.animation.iterationCount,
    ['--dx-fx-color' as string]: s.glowColor || element.animation.fxColor || '#8B5CF6',
    ['--dx-text-glow-c' as string]: s.textGlowColor || '#22D3EE',
    ['--dx-text-glow-sz' as string]: `${Math.max(8, s.textGlowIntensity || 16)}px`,
    ['--dx-rgb-speed' as string]: `${Math.max(0.8, s.liveRgbSpeed ?? 3.5)}s`,
    ['--dx-glow-sz' as string]: `${Math.max(8, s.glowIntensity || 18)}px`,
    ['--dx-hs-amt' as string]: String(s.hoverScaleAmount ?? 1.08),
    ['--dx-hs-dur' as string]: `${s.hoverScaleDuration ?? 220}ms`,
    ['--dx-hs-ease' as string]: s.hoverScaleEasing || 'cubic-bezier(0.16, 1, 0.3, 1)',
    ['--dx-hs-delay' as string]: `${s.hoverScaleDelay ?? 0}ms`,
    ['--dx-gb-c1' as string]: s.glowBorderColor || '#22D3EE',
    ['--dx-gb-c2' as string]: s.glowBorderColor2 || '#A855F7',
    ['--dx-gb-int' as string]: `${Math.max(4, s.glowBorderIntensity ?? 16)}px`,
    ['--dx-gb-w' as string]: `${Math.max(1, s.glowBorderWidth ?? 2)}px`,
    ['--dx-gb-spd' as string]: `${Math.max(0.6, s.glowBorderSpeed ?? 2.4)}s`,
    ...customAnimStyle,
  };

  const renderRichTextLabel = (rawText: string, spanClassName = '') => {
    const displayText =
      s.textTransform === 'uppercase'
        ? rawText.toUpperCase()
        : s.textTransform === 'lowercase'
          ? rawText.toLowerCase()
          : s.textTransform === 'capitalize'
            ? rawText.replace(/\b\w/g, (c) => c.toUpperCase())
            : rawText;

    // 1. Video playing inside the text letters via SVG alpha mask
    if (textFillMode === 'video' && p.textVideoSrc) {
      const boxW = Math.max(80, Math.round(element.width - s.padding * 2));
      const boxH = Math.max(28, Math.round(element.height - s.padding * 2));
      const lines = displayText.split(/\r?\n/).filter((l, i, arr) => l.length > 0 || arr.length === 1);
      const anchor = s.textAlign === 'center' ? 'middle' : s.textAlign === 'right' ? 'end' : 'start';
      const anchorX = s.textAlign === 'center' ? '50%' : s.textAlign === 'right' ? '96%' : '4%';
      const lineStep = Math.round(s.fontSize * (s.lineHeight || 1.25));
      const startY = Math.round(boxH / 2 - ((lines.length - 1) * lineStep) / 2);
      const safeEscape = (str: string) =>
        str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
      const tspans = lines
        .map(
          (line, idx) =>
            `<tspan x="${anchorX}" y="${startY + idx * lineStep}">${safeEscape(line || ' ')}</tspan>`
        )
        .join('');
      const maskSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${boxW}" height="${boxH}" viewBox="0 0 ${boxW} ${boxH}"><text font-family="${safeEscape(s.fontFamily)}, sans-serif" font-size="${s.fontSize}" font-weight="${s.fontWeight}" letter-spacing="${s.letterSpacing}" text-anchor="${anchor}" dominant-baseline="central" fill="white">${tspans}</text></svg>`;
      const maskUrl = `url("data:image/svg+xml;utf8,${encodeURIComponent(maskSvg)}")`;

      return (
        <span className={`relative inline-flex items-center justify-center w-full h-full ${spanClassName}`}>
          {combinedTextShadow && (
            <span
              aria-hidden="true"
              className="pointer-events-none select-none w-full"
              style={{
                color: 'transparent',
                textShadow: combinedTextShadow,
                textAlign: s.textAlign,
              }}
            >
              {displayText}
            </span>
          )}
          <span
            className="absolute inset-0 overflow-hidden pointer-events-none"
            style={{
              WebkitMaskImage: maskUrl,
              maskImage: maskUrl,
              WebkitMaskSize: '100% 100%',
              maskSize: '100% 100%',
              WebkitMaskRepeat: 'no-repeat',
              maskRepeat: 'no-repeat',
            }}
          >
            <video
              src={p.textVideoSrc}
              autoPlay
              muted
              loop
              playsInline
              style={{ opacity: s.textVideoOpacity ?? 1 }}
              className="w-full h-full object-cover"
            />
          </span>
        </span>
      );
    }

    // 2. Image or Gradient clipped inside the text letters
    if ((textFillMode === 'image' && p.textImageSrc) || textFillMode === 'gradient') {
      const bgFill =
        textFillMode === 'image' && p.textImageSrc
          ? `url("${p.textImageSrc}")`
          : s.textGradient || 'linear-gradient(90deg, #22D3EE 0%, #8B5CF6 50%, #EC4899 100%)';

      return (
        <span className={`relative inline-block ${spanClassName}`}>
          {combinedTextShadow && (
            <span
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none select-none"
              style={{
                color: 'transparent',
                textShadow: combinedTextShadow,
              }}
            >
              {displayText}
            </span>
          )}
          <span
            className="relative"
            style={{
              backgroundImage: bgFill,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              color: 'transparent',
            }}
          >
            {displayText}
          </span>
        </span>
      );
    }

    // 3. Solid text with optional Glow / Shadow / Stroke
    return <span className={spanClassName}>{displayText}</span>;
  };

  const IconComp = ICON_MAP[p.iconName || 'Sparkles'] || Sparkles;

  const [audioPlaying, setAudioPlaying] = useState(false);
  const audioRef = React.useRef<HTMLAudioElement | null>(null);

  const fireBoundSounds = (trigger: 'onClick' | 'onHover' | 'onMouseEnter' | 'onMouseLeave' | 'onPageLoad' | 'onAnimStart' | 'onAnimEnd') => {
    const bindings = element.animation.soundBindings;
    if (!bindings || bindings.length === 0) return;
    bindings
      .filter((b) => b.trigger === trigger || (trigger === 'onMouseEnter' && b.trigger === 'onHover'))
      .forEach((b) => soundSynthEngine.playBinding(b));
  };

  React.useEffect(() => {
    if (!isPreview) return;
    fireBoundSounds('onPageLoad');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPreview, element.id]);

  const handleClick = (e: React.MouseEvent) => {
    if (p.backgroundAudio && audioRef.current) {
      if (audioPlaying) {
        audioRef.current.pause();
        setAudioPlaying(false);
      } else {
        audioRef.current.play().catch(() => {});
        setAudioPlaying(true);
      }
    }
    if (isPreview) {
      fireBoundSounds('onClick');
      if (s.soundEffectId) {
        const preset = findSoundById(s.soundEffectId);
        if (preset) soundSynthEngine.playPreset(preset);
      }
      if (onPreviewClick) {
        e.stopPropagation();
        onPreviewClick(element, e);
        return;
      }
      if (p.linkUrl && /^https?:\/\//i.test(p.linkUrl)) {
        e.stopPropagation();
        const a = document.createElement('a');
        a.href = p.linkUrl;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.click();
        return;
      }
      if (onTriggerInteraction) {
        e.stopPropagation();
        onTriggerInteraction('onClick');
      }
    }
  };

  const handleMouseEnter = () => {
    if (isPreview) {
      fireBoundSounds('onMouseEnter');
      if (onTriggerInteraction) {
        onTriggerInteraction('onHover');
      }
    }
  };

  const handleMouseLeave = () => {
    if (isPreview) {
      fireBoundSounds('onMouseLeave');
    }
  };

  const renderContent = () => {
    // Generic custom vector path support for 100+ shapes, arrows, counts & creativity library
    if (p.customShapePath) {
      const vb = p.customShapeViewBox || '0 0 100 100';
      const strokeOnly = Boolean(p.customShapeStrokeOnly);
      const effectiveStrokeW = strokeOnly ? Math.max(2, shapeStrokeW || 4) : shapeStrokeW;
      const effectiveFill = strokeOnly ? 'none' : shapeFill;
      const effectiveStroke = strokeOnly
        ? shapeStrokeW > 0
          ? s.shapeStrokeColor || resolvedShapeColor
          : resolvedShapeColor
        : shapeStrokeW > 0
          ? shapeStroke
          : 'none';
      const isStretchShape =
        element.type === 'wave' ||
        element.type === 'rectangle' ||
        element.type === 'rounded-rect' ||
        element.type === 'pill' ||
        element.type === 'line' ||
        /outline|line|frame|dash/i.test(element.name);
      const isDashedShape = /dash/i.test(element.name) || s.borderStyle === 'dashed';
      return (
        <div className="relative w-full h-full flex items-center justify-center" style={{ opacity: shapeOpac }}>
          <svg
            viewBox={vb}
            className="w-full h-full overflow-visible"
            preserveAspectRatio={isStretchShape ? 'none' : 'xMidYMid meet'}
          >
            <path
              d={p.customShapePath}
              fill={effectiveFill}
              stroke={effectiveStroke}
              strokeWidth={effectiveStrokeW}
              strokeDasharray={isDashedShape ? '4 2.5' : undefined}
              vectorEffect="non-scaling-stroke"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          {p.badgeCount && (
            <span
              className="absolute inset-0 flex items-center justify-center font-extrabold pointer-events-none select-none"
              style={{
                color: s.color || '#FFFFFF',
                fontSize: `${Math.max(12, Math.round(Math.min(element.width, element.height) * 0.36))}px`,
              }}
            >
              {p.badgeCount}
            </span>
          )}
        </div>
      );
    }

    switch (element.type) {
      case 'rectangle':
      case 'rounded-rect':
      case 'pill':
      case 'circle':
      case 'oval':
      case 'line':
        return null;

      case 'triangle':
        return (
          <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible" style={{ opacity: shapeOpac }}>
            <polygon points="50,6 96,94 4,94" fill={shapeFill} stroke={shapeStrokeW > 0 ? shapeStroke : 'none'} strokeWidth={shapeStrokeW} strokeLinejoin="round" />
          </svg>
        );

      case 'diamond':
        return (
          <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible" style={{ opacity: shapeOpac }}>
            <polygon points="50,4 96,50 50,96 4,50" fill={shapeFill} stroke={shapeStrokeW > 0 ? shapeStroke : 'none'} strokeWidth={shapeStrokeW} strokeLinejoin="round" />
          </svg>
        );

      case 'pentagon':
        return (
          <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible" style={{ opacity: shapeOpac }}>
            <polygon points="50,5 95,38 78,94 22,94 5,38" fill={shapeFill} stroke={shapeStrokeW > 0 ? shapeStroke : 'none'} strokeWidth={shapeStrokeW} strokeLinejoin="round" />
          </svg>
        );

      case 'polygon':
        return (
          <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible" style={{ opacity: shapeOpac }}>
            <polygon points="50,4 94,28 94,72 50,96 6,72 6,28" fill={shapeFill} stroke={shapeStrokeW > 0 ? shapeStroke : 'none'} strokeWidth={shapeStrokeW} strokeLinejoin="round" />
          </svg>
        );

      case 'octagon':
        return (
          <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible" style={{ opacity: shapeOpac }}>
            <polygon points="30,5 70,5 95,30 95,70 70,95 30,95 5,70 5,30" fill={shapeFill} stroke={shapeStrokeW > 0 ? shapeStroke : 'none'} strokeWidth={shapeStrokeW} strokeLinejoin="round" />
          </svg>
        );

      case 'star':
        return (
          <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible" style={{ opacity: shapeOpac }}>
            <polygon
              points="50,5 63,36 96,38 71,60 79,93 50,75 21,93 29,60 4,38 37,36"
              fill={shapeFill}
              stroke={shapeStrokeW > 0 ? shapeStroke : 'none'}
              strokeWidth={shapeStrokeW}
              strokeLinejoin="round"
            />
          </svg>
        );

      case 'starburst':
        return (
          <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible" style={{ opacity: shapeOpac }}>
            <polygon
              points="50,2 60,18 78,10 78,28 96,32 84,48 96,64 78,68 78,86 60,78 50,96 40,78 22,86 22,68 4,64 16,48 4,32 22,28 22,10 40,18"
              fill={shapeFill}
              stroke={shapeStrokeW > 0 ? shapeStroke : 'none'}
              strokeWidth={shapeStrokeW}
              strokeLinejoin="round"
            />
          </svg>
        );

      case 'heart':
        return (
          <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible" style={{ opacity: shapeOpac }}>
            <path
              d="M50 88 C50 88 10 62 10 34 C10 18 22 8 35 8 C43 8 48 13 50 18 C52 13 57 8 65 8 C78 8 90 18 90 34 C90 62 50 88 50 88 Z"
              fill={shapeFill}
              stroke={shapeStrokeW > 0 ? shapeStroke : 'none'}
              strokeWidth={shapeStrokeW}
              strokeLinejoin="round"
            />
          </svg>
        );

      case 'shield':
        return (
          <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible" style={{ opacity: shapeOpac }}>
            <path
              d="M50 6 L88 20 V50 C88 72 70 87 50 95 C30 87 12 72 12 50 V20 L50 6 Z"
              fill={shapeFill}
              stroke={shapeStrokeW > 0 ? shapeStroke : 'none'}
              strokeWidth={shapeStrokeW}
              strokeLinejoin="round"
            />
          </svg>
        );

      case 'lightning':
        return (
          <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible" style={{ opacity: shapeOpac }}>
            <polygon points="56,4 16,56 46,56 40,96 84,42 54,42" fill={shapeFill} stroke={shapeStrokeW > 0 ? shapeStroke : 'none'} strokeWidth={shapeStrokeW} strokeLinejoin="round" />
          </svg>
        );

      case 'arch':
        return (
          <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible" preserveAspectRatio="none" style={{ opacity: shapeOpac }}>
            <path d="M10,96 V46 A40,40 0 0 1 90,46 V96 Z" fill={shapeFill} stroke={shapeStrokeW > 0 ? shapeStroke : 'none'} strokeWidth={shapeStrokeW} strokeLinejoin="round" />
          </svg>
        );

      case 'blob':
        return (
          <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible" style={{ opacity: shapeOpac }}>
            <path
              d="M64,12 C82,18 94,38 89,58 C84,78 65,92 44,91 C23,90 6,74 8,52 C10,30 24,14 42,10 C50,8 57,10 64,12 Z"
              fill={shapeFill}
              stroke={shapeStrokeW > 0 ? shapeStroke : 'none'}
              strokeWidth={shapeStrokeW}
              strokeLinejoin="round"
            />
          </svg>
        );

      case 'cross':
        return (
          <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible" style={{ opacity: shapeOpac }}>
            <polygon
              points="36,8 64,8 64,36 92,36 92,64 64,64 64,92 36,92 36,64 8,64 8,36 36,36"
              fill={shapeFill}
              stroke={shapeStrokeW > 0 ? shapeStroke : 'none'}
              strokeWidth={shapeStrokeW}
              strokeLinejoin="round"
            />
          </svg>
        );

      case 'half-circle':
        return (
          <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible" style={{ opacity: shapeOpac }}>
            <path d="M6,75 A44,44 0 0 1 94,75 Z" fill={shapeFill} stroke={shapeStrokeW > 0 ? shapeStroke : 'none'} strokeWidth={shapeStrokeW} strokeLinejoin="round" />
          </svg>
        );

      case 'wave':
        return (
          <svg viewBox="0 0 320 90" className="w-full h-full overflow-visible" preserveAspectRatio="none" style={{ opacity: shapeOpac }}>
            <path
              d="M0,44 C64,8 128,80 192,44 C244,16 286,62 320,38 L320,90 L0,90 Z"
              fill={shapeFill}
              stroke={shapeStrokeW > 0 ? shapeStroke : 'none'}
              strokeWidth={shapeStrokeW}
            />
          </svg>
        );

      case 'arrow': {
        const aw = Math.max(1.5, shapeStrokeW || 3);
        const ac = s.shapeColor || s.color || '#22D3EE';
        return (
          <svg viewBox="0 0 180 28" className="w-full h-full overflow-visible" style={{ opacity: shapeOpac }}>
            <line x1="4" y1="14" x2="162" y2="14" stroke={ac} strokeWidth={aw} strokeLinecap="round" />
            <polyline points="152,5 166,14 152,23" fill="none" stroke={ac} strokeWidth={aw} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        );
      }

      case 'arrow-left': {
        const aw = Math.max(1.5, shapeStrokeW || 3);
        const ac = s.shapeColor || s.color || '#22D3EE';
        return (
          <svg viewBox="0 0 180 28" className="w-full h-full overflow-visible" style={{ opacity: shapeOpac }}>
            <line x1="18" y1="14" x2="176" y2="14" stroke={ac} strokeWidth={aw} strokeLinecap="round" />
            <polyline points="28,5 14,14 28,23" fill="none" stroke={ac} strokeWidth={aw} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        );
      }

      case 'arrow-double': {
        const aw = Math.max(1.5, shapeStrokeW || 3);
        const ac = s.shapeColor || s.color || '#22D3EE';
        return (
          <svg viewBox="0 0 180 28" className="w-full h-full overflow-visible" style={{ opacity: shapeOpac }}>
            <line x1="18" y1="14" x2="162" y2="14" stroke={ac} strokeWidth={aw} strokeLinecap="round" />
            <polyline points="28,5 14,14 28,23" fill="none" stroke={ac} strokeWidth={aw} strokeLinecap="round" strokeLinejoin="round" />
            <polyline points="152,5 166,14 152,23" fill="none" stroke={ac} strokeWidth={aw} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        );
      }

      case 'speech-bubble':
        return (
          <div className="relative w-full h-full flex items-center justify-center">
            <svg viewBox="0 0 210 106" className="absolute inset-0 w-full h-full overflow-visible" preserveAspectRatio="none" style={{ opacity: shapeOpac }}>
              <path
                d="M16,6 H194 A12,12 0 0 1 206,18 V70 A12,12 0 0 1 194,82 H54 L24,102 V82 H16 A12,12 0 0 1 4,70 V18 A12,12 0 0 1 16,6 Z"
                fill={shapeFill}
                stroke={shapeStrokeW > 0 ? shapeStroke : 'rgba(255,255,255,0.18)'}
                strokeWidth={shapeStrokeW > 0 ? shapeStrokeW : 2}
              />
            </svg>
            <span className="relative z-10 px-4 pb-4 text-center">{p.text || 'Callout'}</span>
          </div>
        );

      case 'ribbon':
        return (
          <div className="relative w-full h-full flex items-center justify-center">
            <svg viewBox="0 0 230 46" className="absolute inset-0 w-full h-full overflow-visible" preserveAspectRatio="none" style={{ opacity: shapeOpac }}>
              <polygon points="0,4 230,4 216,23 230,42 0,42 14,23" fill={shapeFill} stroke={shapeStrokeW > 0 ? shapeStroke : 'none'} strokeWidth={shapeStrokeW} />
            </svg>
            <span className="relative z-10 px-6 tracking-wider">{p.text || 'FEATURED'}</span>
          </div>
        );

      case 'text':
        if (isEditingText && !isPreview) {
          return (
            <textarea
              autoFocus
              value={p.text || ''}
              onChange={(e) => onTextChange?.(e.target.value)}
              onBlur={onFinishEdit}
              onKeyDown={(e) => {
                if (e.key === 'Escape') onFinishEdit?.();
              }}
              className="w-full h-full bg-transparent outline-none resize-none text-inherit font-inherit leading-inherit"
              style={{ textAlign: s.textAlign }}
            />
          );
        }
        return (
          <div
            className="w-full h-full flex"
            style={{
              alignItems: s.alignItems || (p.sourceSelector ? 'flex-start' : 'center'),
              justifyContent:
                s.justifyContent ||
                (s.textAlign === 'center' ? 'center' : s.textAlign === 'right' ? 'flex-end' : 'flex-start'),
              whiteSpace: s.whiteSpace,
            }}
          >
            {renderRichTextLabel(
              p.text || 'Heading Text',
              s.whiteSpace === 'nowrap' ? 'whitespace-nowrap' : 'w-full break-words'
            )}
          </div>
        );

      case 'icon':
        return (
          <div className="w-full h-full flex items-center justify-center">
            <IconComp className="w-1/2 h-1/2" />
          </div>
        );

      case 'svg':
        return (
          <div
            className="w-full h-full flex items-center justify-center [&>svg]:w-full [&>svg]:h-full"
            dangerouslySetInnerHTML={{
              __html: DOMPurify.sanitize(p.svgMarkup || '', { USE_PROFILES: { svg: true } }),
            }}
          />
        );

      case 'image': {
        const imgFilters: string[] = [];
        if (s.imageBrightness !== undefined && s.imageBrightness !== 100) imgFilters.push(`brightness(${s.imageBrightness}%)`);
        if (s.imageContrast !== undefined && s.imageContrast !== 100) imgFilters.push(`contrast(${s.imageContrast}%)`);
        if (s.imageSaturate !== undefined && s.imageSaturate !== 100) imgFilters.push(`saturate(${s.imageSaturate}%)`);
        if (s.imageHueRotate) imgFilters.push(`hue-rotate(${s.imageHueRotate}deg)`);
        if (s.imageSepia) imgFilters.push(`sepia(${s.imageSepia}%)`);
        if (s.imageGrayscale) imgFilters.push(`grayscale(${s.imageGrayscale}%)`);
        if (s.imageInvert) imgFilters.push(`invert(${s.imageInvert}%)`);
        if (s.imageBgRemove) {
          imgFilters.push('contrast(118%) brightness(106%)');
        }
        const maskClipMap: Record<string, string | undefined> = {
          none: undefined,
          circle: 'circle(48% at 50% 50%)',
          rounded: 'inset(0 round 22px)',
          diamond: 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)',
          heart: 'polygon(50% 92%, 10% 52%, 4% 28%, 22% 8%, 40% 12%, 50% 28%, 60% 12%, 78% 8%, 96% 28%, 90% 52%)',
          arch: 'polygon(0% 100%, 0% 45%, 8% 22%, 25% 8%, 50% 2%, 75% 8%, 92% 22%, 100% 45%, 100% 100%)',
          hex: 'polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)',
          star: 'polygon(50% 2%, 61% 35%, 96% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 4% 35%, 39% 35%)',
          blob: 'polygon(18% 12%, 48% 4%, 82% 14%, 95% 44%, 84% 78%, 54% 94%, 20% 84%, 6% 52%)',
        };
        const clipPath = s.imageMask ? maskClipMap[s.imageMask] : undefined;
        return p.imageSrc ? (
          <div className="relative w-full h-full" style={{ clipPath }}>
            <img
              src={p.imageSrc}
              alt={p.text || element.name}
              referrerPolicy="no-referrer"
              style={{
                objectFit: s.imageObjectFit || 'cover',
                filter: imgFilters.length ? imgFilters.join(' ') : undefined,
                mixBlendMode: s.imageBgRemove ? 'multiply' : undefined,
              }}
              className="w-full h-full select-none pointer-events-none"
            />
            {p.text && element.height > 120 && (
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-3">
                <span className="text-xs font-semibold text-white">{p.text}</span>
              </div>
            )}
          </div>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 bg-slate-900/70 text-slate-400" style={{ clipPath }}>
            <ImageIcon className="w-6 h-6" />
            <span className="text-xs">{p.text || 'Image'}</span>
          </div>
        );
      }

      case 'video':
        return p.videoSrc ? (
          <video
            src={p.videoSrc}
            poster={p.videoPoster || p.imageSrc || undefined}
            controls={p.videoControls ?? isPreview}
            muted={p.videoMuted ?? true}
            loop={p.videoLoop ?? true}
            autoPlay={p.videoAutoPlay ?? true}
            playsInline
            ref={(node) => {
              if (node && p.videoPlaybackRate) node.playbackRate = p.videoPlaybackRate;
            }}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="relative w-full h-full bg-slate-950 flex items-center justify-center">
            {(p.videoPoster || p.imageSrc) && (
              <img
                src={p.videoPoster || p.imageSrc}
                alt="Video poster"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover opacity-55"
              />
            )}
            <div className="relative z-10 flex flex-col items-center gap-2">
              <div className="w-11 h-11 rounded-full bg-violet-600/90 text-white flex items-center justify-center shadow-lg">
                <Play className="w-5 h-5 fill-current ml-0.5" />
              </div>
              <span className="text-xs font-medium text-white drop-shadow">{p.text || 'Video Clip'}</span>
            </div>
          </div>
        );

      case 'code-element': {
        const fontLink = buildIframeFontLink(p.codeCss || '');
        const htmlDoc = `<!doctype html><html><head>${fontLink}<style>${p.codeCss || ''}</style></head><body>${p.codeHtml || ''}${p.codeJs ? `<script>${p.codeJs}</script>` : ''}</body></html>`;
        return (
          <div className="relative w-full h-full overflow-hidden rounded-[inherit]">
            <iframe
              title={p.codeTitle || element.name}
              sandbox="allow-scripts"
              srcDoc={htmlDoc}
              className={`w-full h-full border-0 bg-transparent ${isPreview ? 'pointer-events-auto' : 'pointer-events-none'}`}
            />
          </div>
        );
      }

      case 'audio':
        return (
          <div className="w-full h-full flex items-center gap-3 px-2">
            <div className="w-10 h-10 rounded-xl bg-violet-600/25 border border-violet-500/40 flex items-center justify-center shrink-0 text-violet-300">
              <Volume2 className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-slate-100 truncate">{p.text || 'Audio Track'}</div>
              <div className="mt-1.5 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                <div className="h-full w-2/3 rounded-full bg-gradient-to-r from-violet-500 to-cyan-400" />
              </div>
            </div>
            <span className="text-[11px] font-mono tabular-nums text-slate-400">{p.subtitle || '02:48'}</span>
          </div>
        );

      case 'button':
        if (isEditingText && !isPreview) {
          return (
            <input
              autoFocus
              value={p.text || ''}
              onChange={(e) => onTextChange?.(e.target.value)}
              onBlur={onFinishEdit}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === 'Escape') onFinishEdit?.();
              }}
              className="w-full h-full bg-transparent outline-none text-center text-inherit font-inherit"
            />
          );
        }
        return (
          <div
            className="w-full h-full flex items-center gap-2 select-none"
            style={{
              justifyContent:
                s.justifyContent ||
                (s.textAlign === 'left' ? 'flex-start' : s.textAlign === 'right' ? 'flex-end' : 'center'),
              whiteSpace: s.whiteSpace,
            }}
          >
            {renderRichTextLabel(
              p.text || 'Button',
              s.whiteSpace === 'nowrap' ? 'whitespace-nowrap' : 'truncate w-full'
            )}
          </div>
        );

      case 'input':
      case 'password':
      case 'searchbar': {
        const isPass = element.type === 'password';
        const effectiveValue =
          inputValue !== undefined
            ? inputValue
            : isPass
              ? localPassValue
              : localTextValue;
        const strength = isPass && effectiveValue ? evaluatePasswordStrength(effectiveValue) : null;
        const isImportedInput = Boolean(p.sourceSelector);
        return (
          <div className={`w-full h-full flex flex-col justify-center ${isImportedInput ? '' : 'px-1'}`}>
            <div className={`w-full flex items-center ${isImportedInput ? '' : 'gap-2.5'}`}>
              {!isImportedInput && (
                element.type === 'searchbar' ? (
                  <Search className="w-4 h-4 text-slate-400 shrink-0" />
                ) : isPass ? (
                  <Lock className={`w-4 h-4 shrink-0 ${p.passwordHashed || hashedReady ? 'text-emerald-400' : 'text-slate-400'}`} />
                ) : (
                  <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                )
              )}
              {isPreview ? (
                <input
                  type={isPass && !showPass ? 'password' : 'text'}
                  autoComplete={isPass ? 'current-password' : undefined}
                  spellCheck={isPass ? false : undefined}
                  value={effectiveValue}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (onInputValueChange) {
                      onInputValueChange(element.id, val);
                    } else if (isPass) {
                      setLocalPassValue(val);
                    } else {
                      setLocalTextValue(val);
                    }
                    if (isPass) {
                      if (val.length >= 6) {
                        hashPasswordSha256(val)
                          .then(() => setHashedReady(true))
                          .catch(() => {});
                      } else {
                        setHashedReady(false);
                      }
                    }
                  }}
                  placeholder={p.placeholder || 'Enter value...'}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full bg-transparent outline-none placeholder:text-slate-400"
                  style={{ color: s.color || '#F8FAFC', fontSize: `${s.fontSize || 14}px` }}
                />
              ) : (
                <span
                  className="truncate flex-1"
                  style={{
                    color: s.placeholderColor || (isImportedInput ? '#9CA3AF' : s.color || '#64748B'),
                    fontSize: `${s.fontSize || 14}px`,
                    opacity: isImportedInput ? 1 : 0.55,
                  }}
                >
                  {p.placeholder || (isImportedInput ? '' : 'Input field')}
                </span>
              )}
              {isPass && (p.passwordHashed || hashedReady) && (
                <span
                  title="Salted password hashing protection active"
                  className="shrink-0 flex items-center gap-0.5 text-[9px] font-semibold text-emerald-300 bg-emerald-500/15 border border-emerald-400/35 px-1.5 py-0.5 rounded"
                >
                  <Shield className="w-2.5 h-2.5" />
                  <span>Protected</span>
                </span>
              )}
              {isPass && !isImportedInput && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowPass((v) => !v);
                  }}
                  className="text-slate-400 hover:text-slate-200 shrink-0"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              )}
            </div>
            {isPreview && validationError && (
              <div className="mt-0.5 text-[10px] font-medium text-rose-400 truncate" title={validationError}>
                {validationError}
              </div>
            )}
            {isPass && !isImportedInput && (isPreview || element.id === 'el_login_pass') && (() => {
              const pwd = effectiveValue || '';
              const checks = [
                { key: 'len', label: '8+ chars', ok: pwd.length >= 8 },
                { key: 'up', label: 'A-Z', ok: /[A-Z]/.test(pwd) },
                { key: 'low', label: 'a-z', ok: /[a-z]/.test(pwd) },
                { key: 'num', label: '0-9', ok: /[0-9]/.test(pwd) },
                { key: 'sym', label: '!@#', ok: /[^A-Za-z0-9]/.test(pwd) },
              ];
              const passed = checks.filter((c) => c.ok).length;
              const pct = strength ? strength.percent : Math.round((passed / checks.length) * 100);
              const lvl =
                pwd.length === 0
                  ? 'empty'
                  : strength
                    ? strength.level
                    : passed >= 4
                      ? 'strong'
                      : passed >= 2
                        ? 'fair'
                        : 'weak';
              const barColor =
                lvl === 'strong' ? '#10B981' : lvl === 'fair' ? '#F59E0B' : lvl === 'weak' ? '#F43F5E' : '#334155';
              return (
                <div className="mt-1.5 space-y-1">
                  <div className="flex items-center gap-1.5">
                    <div className="flex-1 h-1 rounded-full bg-slate-800/90 overflow-hidden">
                      <div
                        style={{ width: `${lvl === 'empty' ? 0 : Math.max(12, pct)}%`, backgroundColor: barColor }}
                        className="h-full transition-all duration-200 rounded-full"
                      />
                    </div>
                    <span
                      style={{ color: lvl === 'empty' ? '#94A3B8' : barColor }}
                      className="text-[9px] font-bold uppercase tracking-wide shrink-0"
                    >
                      {lvl === 'empty'
                        ? 'Strength'
                        : lvl === 'strong'
                          ? 'Strong'
                          : lvl === 'fair'
                            ? 'Fair'
                            : 'Weak'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    {checks.map((chk) => (
                      <span
                        key={chk.key}
                        className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[8px] font-semibold border transition-colors ${
                          chk.ok
                            ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                            : 'bg-white/5 border-white/10 text-slate-400'
                        }`}
                      >
                        <Check className={`w-2 h-2 ${chk.ok ? 'opacity-100' : 'opacity-30'}`} />
                        <span>{chk.label}</span>
                      </span>
                    ))}
                  </div>
                </div>
              );
            })()}
          </div>
        );
      }

      case 'checkbox':
        return (
          <div
            onClick={(e) => {
              if (isPreview) {
                e.stopPropagation();
                setLocalChecked((v) => !v);
              }
            }}
            className="w-full h-full flex items-center gap-2 cursor-pointer select-none"
          >
            <div
              className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 transition-colors ${
                (isPreview ? localChecked : p.checked)
                  ? 'bg-violet-600 border-violet-500 text-white'
                  : 'border-slate-400 bg-white/90'
              }`}
            >
              {(isPreview ? localChecked : p.checked) && <Check className="w-3 h-3" />}
            </div>
            {p.text ? (
              <span
                className="whitespace-nowrap"
                style={{
                  color: s.color || '#E2E8F0',
                  fontSize: `${s.fontSize || 13}px`,
                  fontWeight: s.fontWeight || 500,
                }}
              >
                {p.text}
              </span>
            ) : !p.sourceSelector ? (
              <span
                className="truncate"
                style={{
                  color: s.color || '#E2E8F0',
                  fontSize: `${s.fontSize || 13}px`,
                  fontWeight: s.fontWeight || 500,
                }}
              >
                Checkbox
              </span>
            ) : null}
          </div>
        );

      case 'radio':
        return (
          <div
            onClick={(e) => {
              if (isPreview) {
                e.stopPropagation();
                setLocalChecked((v) => !v);
              }
            }}
            className="w-full h-full flex items-center gap-2.5 cursor-pointer select-none"
          >
            <div className="w-4.5 h-4.5 rounded-full border-2 border-violet-500 flex items-center justify-center">
              {(isPreview ? localChecked : p.checked) && <div className="w-2 h-2 rounded-full bg-cyan-400" />}
            </div>
            <span className="text-sm text-slate-200 truncate">{p.text || 'Option'}</span>
          </div>
        );

      case 'toggle': {
        const isOn = isPreview ? localChecked : Boolean(p.checked);
        return (
          <div
            onClick={(e) => {
              if (isPreview) {
                e.stopPropagation();
                setLocalChecked((v) => !v);
              }
            }}
            className="w-full h-full flex items-center justify-between gap-3 cursor-pointer select-none"
          >
            <span className="text-sm text-slate-200 truncate">{p.text || 'Toggle'}</span>
            <div
              className={`w-10 h-5.5 rounded-full p-0.5 transition-colors flex items-center ${
                isOn ? 'bg-violet-600 justify-end' : 'bg-slate-700 justify-start'
              }`}
            >
              <div className="w-4.5 h-4.5 rounded-full bg-white shadow" />
            </div>
          </div>
        );
      }

      case 'dropdown':
        return (
          <div className="w-full h-full flex items-center justify-between px-2 text-sm text-slate-200">
            <span className="truncate">{p.text || 'Select Option'}</span>
            <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
          </div>
        );

      case 'navbar':
        return (
          <div className="w-full h-full flex items-center justify-between gap-4 px-2">
            <div className="flex items-center gap-2 shrink-0">
              <div className="w-6 h-6 rounded-md bg-gradient-to-br from-violet-500 to-cyan-400" />
              <span className="font-bold text-sm text-white whitespace-nowrap">{p.text || 'DesignX'}</span>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-300 overflow-hidden">
              {(p.navLinks || ['Home', 'Features', 'Pricing']).map((link) => (
                <span key={link} className="whitespace-nowrap hover:text-white">
                  {link}
                </span>
              ))}
            </div>
            <span className="px-3 py-1.5 rounded-lg bg-violet-600 text-white text-xs font-semibold whitespace-nowrap shrink-0">
              {p.ctaText || 'Start'}
            </span>
          </div>
        );

      case 'sidebar':
        return (
          <div className="w-full h-full flex flex-col gap-2">
            <div className="text-xs font-semibold text-slate-400 px-2 py-1">{p.text || 'Workspace'}</div>
            {(p.navLinks || ['Overview', 'Analytics', 'Projects', 'Settings']).map((item, i) => (
              <div
                key={item}
                className={`px-3 py-2 rounded-lg text-xs font-medium ${
                  i === 0 ? 'bg-violet-600/25 text-violet-200 border border-violet-500/30' : 'text-slate-400'
                }`}
              >
                {item}
              </div>
            ))}
          </div>
        );

      case 'header':
        return (
          <div className="w-full h-full flex flex-col justify-center gap-2">
            <h3 className="text-2xl font-bold text-white leading-tight">{p.text || 'Build Faster'}</h3>
            <p className="text-xs text-slate-300 leading-relaxed">{p.subtitle}</p>
            {p.ctaText && (
              <div className="mt-1">
                <span className="inline-block px-4 py-2 rounded-lg bg-violet-600 text-white text-xs font-semibold">
                  {p.ctaText}
                </span>
              </div>
            )}
          </div>
        );

      case 'footer':
        return (
          <div className="w-full h-full flex items-center justify-between gap-3 px-2">
            <div>
              <div className="text-xs font-bold text-white">{p.text || 'DesignX'}</div>
              <div className="text-[11px] text-slate-400 mt-0.5">{p.subtitle}</div>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-slate-400">
              {(p.navLinks || ['Privacy', 'Terms']).map((l) => (
                <span key={l}>{l}</span>
              ))}
            </div>
          </div>
        );

      case 'card':
        return (
          <div className="w-full h-full flex flex-col justify-between gap-2">
            <div className="w-8 h-8 rounded-lg bg-violet-500/20 border border-violet-400/30 flex items-center justify-center text-cyan-300 shrink-0">
              <IconComp className="w-4 h-4" />
            </div>
            <div>
              <div className="text-sm font-semibold text-white leading-snug">{p.text || 'Card Title'}</div>
              {p.subtitle && <div className="text-xs text-slate-400 mt-1 leading-relaxed line-clamp-2">{p.subtitle}</div>}
            </div>
          </div>
        );

      case 'pricing-card':
        return (
          <div className="w-full h-full flex flex-col justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-violet-300">{p.text || 'Pro Studio'}</div>
              <div className="mt-1.5 flex items-baseline gap-1">
                <span className="text-3xl font-extrabold text-white tabular-nums">{p.price || '$29'}</span>
                <span className="text-xs text-slate-400">{p.period || '/month'}</span>
              </div>
              <div className="text-xs text-slate-400 mt-1">{p.subtitle}</div>
              <div className="mt-4 space-y-2">
                {(p.features || []).map((feat) => (
                  <div key={feat} className="flex items-center gap-2 text-xs text-slate-200">
                    <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span className="truncate">{feat}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="w-full py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 text-center text-xs font-semibold text-white">
              {p.ctaText || 'Choose Plan'}
            </div>
          </div>
        );

      case 'product-card':
        return (
          <div className="w-full h-full flex flex-col justify-between gap-2.5">
            <div className="w-full flex-1 min-h-0 rounded-xl overflow-hidden bg-slate-900">
              {p.imageSrc && (
                <img
                  src={p.imageSrc}
                  alt={p.text || 'Product'}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover select-none pointer-events-none"
                />
              )}
            </div>
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-white truncate">{p.text || 'Product'}</span>
                <span className="text-sm font-bold text-cyan-300 tabular-nums shrink-0">{p.price || '$199'}</span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5 truncate">{p.subtitle}</p>
            </div>
            <div className="w-full py-2 rounded-lg bg-violet-600/90 text-center text-xs font-semibold text-white">
              {p.ctaText || 'Add to Cart'}
            </div>
          </div>
        );

      case 'profile-card':
        return (
          <div className="w-full h-full flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-cyan-400/60 shrink-0 bg-slate-800">
              {p.avatarSrc && (
                <img
                  src={p.avatarSrc}
                  alt={p.text || 'Profile'}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-bold text-white truncate">{p.text || 'Designer'}</div>
              <div className="text-xs text-slate-400 truncate mt-0.5">{p.subtitle}</div>
            </div>
          </div>
        );

      case 'modal':
        return (
          <div className="w-full h-full flex flex-col justify-between">
            <div>
              <div className="text-base font-bold text-white">{p.text || 'Dialog Title'}</div>
              <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{p.subtitle}</p>
            </div>
            <div className="flex items-center justify-end gap-2">
              <span className="px-3 py-1.5 rounded-lg bg-white/5 text-xs text-slate-300">Cancel</span>
              <span className="px-3.5 py-1.5 rounded-lg bg-violet-600 text-xs font-semibold text-white">
                {p.ctaText || 'Confirm'}
              </span>
            </div>
          </div>
        );

      case 'tabs': {
        const tabs = p.tabs || ['Overview', 'Activity', 'Settings'];
        const active = isPreview ? localTab : p.activeTab ?? 0;
        return (
          <div className="w-full h-full grid gap-1" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}>
            {tabs.map((tab, idx) => (
              <button
                key={tab}
                type="button"
                onClick={(e) => {
                  if (isPreview) {
                    e.stopPropagation();
                    setLocalTab(idx);
                  }
                }}
                className={`rounded-lg text-xs font-medium truncate transition-colors ${
                  idx === active ? 'bg-violet-600 text-white shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        );
      }

      case 'table':
        return (
          <div className="w-full h-full flex flex-col text-xs">
            <div className="grid grid-cols-3 gap-2 pb-2 border-b border-white/10 text-slate-400 font-semibold">
              {(p.tableHeaders || ['Name', 'Status', 'Count']).map((h) => (
                <span key={h} className="truncate">{h}</span>
              ))}
            </div>
            <div className="flex-1 divide-y divide-white/5">
              {(p.tableRows || []).map((row, idx) => (
                <div key={idx} className="grid grid-cols-3 gap-2 py-2 text-slate-200 tabular-nums">
                  {row.map((cell, cIdx) => (
                    <span key={cIdx} className="truncate">{cell}</span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        );

      case 'form':
        return (
          <div className="w-full h-full flex flex-col justify-between gap-2.5">
            <div>
              <div className="text-base font-bold text-white">{p.text || 'Sign Up'}</div>
              <div className="text-xs text-slate-400">{p.subtitle}</div>
            </div>
            <div className="space-y-2">
              <div className="px-3 py-2 rounded-lg bg-slate-900/80 border border-white/10 text-xs text-slate-400">
                Email address
              </div>
              <div className="px-3 py-2 rounded-lg bg-slate-900/80 border border-white/10 text-xs text-slate-400">
                Password
              </div>
            </div>
            <div className="w-full py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 text-center text-xs font-semibold text-white">
              {p.ctaText || 'Continue'}
            </div>
          </div>
        );

      case 'chart': {
        const data = p.chartData || [24, 38, 32, 56, 48, 78, 92];
        const max = Math.max(...data, 1);
        const pts = data
          .map((v, idx) => {
            const px = (idx / Math.max(data.length - 1, 1)) * 280;
            const py = 64 - (v / max) * 54;
            return `${px.toFixed(1)},${py.toFixed(1)}`;
          })
          .join(' ');
        const areaPts = `0,68 ${pts} 280,68`;
        const gradId = `dxChartGrad_${element.id}`;

        return (
          <div className="w-full h-full flex flex-col justify-between">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-xs text-slate-400">{p.text || 'Total Projects'}</div>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-3xl font-extrabold text-white tabular-nums">{p.metricValue || '24'}</span>
                  <span className="text-xs font-semibold text-emerald-400 tabular-nums">{p.metricDelta || '+12%'}</span>
                </div>
              </div>
              <span className="text-[11px] font-mono text-cyan-300/80">7d</span>
            </div>
            <svg viewBox="0 0 280 70" className="w-full h-16 overflow-visible">
              <defs>
                <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10B981" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#06B6D4" stopOpacity="0" />
                </linearGradient>
              </defs>
              <polygon points={areaPts} fill={`url(#${gradId})`} />
              <polyline
                points={pts}
                fill="none"
                stroke="#10B981"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        );
      }

      case 'slider': {
        const val = isPreview ? localSlider : p.sliderValue ?? 65;
        return (
          <div className="w-full h-full flex flex-col justify-center gap-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-300">{p.text || 'Slider'}</span>
              <span className="font-mono text-cyan-300 tabular-nums">{val}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={val}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => isPreview && setLocalSlider(Number(e.target.value))}
              className="w-full accent-violet-500 cursor-pointer"
            />
          </div>
        );
      }

      case 'gallery':
        return (
          <div className="w-full h-full grid grid-cols-3 gap-2">
            {(p.galleryImages || []).slice(0, 3).map((src, i) => (
              <div key={i} className="rounded-lg overflow-hidden bg-slate-900">
                <img
                  src={src}
                  alt={`Gallery ${i + 1}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            ))}
          </div>
        );

      case 'lottie':
        return (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2">
            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-violet-600 to-cyan-400 animate-spin" style={{ animationDuration: '5s' }} />
            <span className="text-xs font-semibold text-violet-200">{p.text || 'Motion Layer'}</span>
          </div>
        );

      case 'model3d':
        return <Model3DRenderer element={element} isPreview={isPreview} />;

      case 'container':
        return (
          <div className="w-full h-full flex items-center justify-center text-xs text-slate-500">
            {p.text || 'Auto Layout Container'}
          </div>
        );

      default:
        return <div className="text-xs text-slate-300">{p.text || element.name}</div>;
    }
  };

  const hasBgMedia = Boolean(p.backgroundImage || p.backgroundVideo);
  const overlayOpacity = p.backgroundOverlayOpacity ?? (hasBgMedia ? 0.35 : 0);

  const liveRgbClass = s.liveRgbGlow
    ? isVectorShape
      ? 'dx-live-rgb-shape'
      : 'dx-live-rgb-box'
    : '';
  const hasBgGlow = (s.bgGlowIntensity ?? 0) > 0 && Boolean(s.bgGlowColor);
  const bgGlowSpreadPx = Math.max(8, s.bgGlowSpread ?? 18);
  const bgGlowBlurPx = Math.max(6, s.bgGlowBlur ?? s.bgGlowIntensity ?? 22);
  const bgGlowOpacity = Math.max(0.05, Math.min(1, s.bgGlowOpacity ?? 0.78));
  const bgGlowPosX = s.bgGlowPosX ?? 50;
  const bgGlowPosY = s.bgGlowPosY ?? 50;
  const bgPosX = s.bgPositionX ?? 50;
  const bgPosY = s.bgPositionY ?? 50;
  const bgScale = s.bgScale ?? 100;

  return (
    <div
      key={`${element.id}_${animationTick}`}
      style={baseStyle}
      className={`relative ${hasMultiAnim ? '' : animClass} ${fxClass} ${liveRgbClass} ${s.textLiveGlow ? 'dx-text-live-glow' : ''} ${s.textEffectClass || ''} ${element.id === 'el_login_card' ? 'dx-login-card-entrance' : ''} ${s.glowBorderEnabled && s.glowBorderAnimated ? 'dx-glow-border-animated' : ''} ${element.animation.hover === 'lift' && s.hoverScaleEnabled ? 'dx-hover-lift-scale' : s.hoverScaleEnabled ? 'dx-hover-scale-custom' : hoverClass} ${isPreview || p.backgroundAudio || s.soundEffectId || (element.animation.soundBindings?.length ?? 0) > 0 ? 'cursor-pointer' : ''}`}
      onClick={handleClick}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onAnimationStart={() => isPreview && fireBoundSounds('onAnimStart')}
      onAnimationEnd={() => isPreview && fireBoundSounds('onAnimEnd')}
    >
      {/* Ambient Background Glow Layer behind element */}
      {hasBgGlow && (
        <div
          aria-hidden="true"
          style={{
            inset: `-${bgGlowSpreadPx}px`,
            background: `radial-gradient(circle at ${bgGlowPosX}% ${bgGlowPosY}%, ${s.bgGlowColor} 0%, transparent 72%)`,
            filter: `blur(${bgGlowBlurPx}px)`,
            opacity: bgGlowOpacity,
            borderRadius,
            animation: s.bgGlowAnimated
              ? `dx-fx-bg-glow-pulse ${Math.max(0.8, s.bgGlowSpeed ?? 2.4)}s ease-in-out infinite`
              : undefined,
            ['--dx-bg-glow-op' as string]: String(bgGlowOpacity),
          }}
          className="absolute pointer-events-none -z-10"
        />
      )}

      {/* Custom AI-generated Keyframes & Multi-Animation Dynamic Keyframes */}
      {(hasCustomAnim && safeCustomKeyframes) && <style>{safeCustomKeyframes}</style>}
      {multiAnimResult.customKeyframesCss && <style>{multiAnimResult.customKeyframesCss}</style>}

      {/* Element Background Image Layer (supports X/Y pan & zoom) */}
      {p.backgroundImage && (
        <div
          style={{
            backgroundImage: `url("${p.backgroundImage}")`,
            backgroundSize: bgScale === 100 ? 'cover' : `${bgScale}%`,
            backgroundPosition: `${bgPosX}% ${bgPosY}%`,
            backgroundRepeat: 'no-repeat',
          }}
          className="absolute inset-0 pointer-events-none z-0"
        />
      )}

      {/* Element Background Video Layer */}
      {p.backgroundVideo && (
        <video
          src={p.backgroundVideo}
          autoPlay
          muted
          loop
          playsInline
          style={{
            objectPosition: `${bgPosX}% ${bgPosY}%`,
            transform: bgScale !== 100 ? `scale(${bgScale / 100})` : undefined,
          }}
          className="absolute inset-0 w-full h-full object-cover pointer-events-none z-0"
        />
      )}

      {/* Readability Scrim over Background Media */}
      {hasBgMedia && overlayOpacity > 0 && (
        <div
          style={{ backgroundColor: `rgba(5, 8, 20, ${overlayOpacity})` }}
          className="absolute inset-0 pointer-events-none z-[1]"
        />
      )}

      {/* Shimmer / Hologram FX Light Sweep Overlay */}
      {(fxEffect === 'shimmer' || fxEffect === 'hologram') && (
        <div className="absolute inset-0 pointer-events-none z-[15] overflow-hidden">
          <div
            style={{
              background:
                fxEffect === 'hologram'
                  ? 'linear-gradient(110deg, transparent 20%, rgba(34,211,238,0.32) 45%, rgba(168,85,247,0.32) 55%, transparent 80%)'
                  : 'linear-gradient(110deg, transparent 25%, rgba(255,255,255,0.35) 50%, transparent 75%)',
              animationName: 'dx-fx-shimmer-sweep',
              animationDuration: fxEffect === 'hologram' ? '3.4s' : '2.4s',
              animationTimingFunction: 'ease-in-out',
              animationIterationCount: 'infinite',
            }}
            className="w-1/2 h-full"
          />
        </div>
      )}

      {/* Hidden Background Audio attached to Element */}
      {p.backgroundAudio && (
        <audio
          ref={audioRef}
          src={p.backgroundAudio}
          loop
          onEnded={() => setAudioPlaying(false)}
          className="hidden"
        />
      )}

      {/* Main Content above background media */}
      <div className="relative z-10 w-full h-full">{renderContent()}</div>

      {/* Subtle Media / Link / FX / JS / Rule Indicators in Editor Mode */}
      {!isPreview && (p.linkUrl || p.backgroundAudio || hasCustomAnim || p.customScript || (p.inputValidation && p.inputValidation.mode !== 'any')) && (
        <div className="absolute top-1 right-1 z-20 flex items-center gap-1 pointer-events-none">
          {p.customScript && (
            <span className="px-1.5 py-0.5 rounded bg-amber-500/85 border border-amber-300/60 text-[8px] font-bold text-slate-950 uppercase tracking-wider">
              JS
            </span>
          )}
          {p.inputValidation && p.inputValidation.mode !== 'any' && (
            <span className="px-1.5 py-0.5 rounded bg-emerald-500/85 border border-emerald-300/60 text-[8px] font-bold text-slate-950 uppercase tracking-wider">
              {p.inputValidation.mode === 'numbers'
                ? '0-9'
                : p.inputValidation.mode === 'text'
                  ? 'Aa'
                  : p.inputValidation.mode === 'email-at'
                    ? '@'
                    : 'Rule'}
            </span>
          )}
          {hasCustomAnim && (
            <span className="px-1.5 py-0.5 rounded bg-violet-600/85 border border-violet-300/50 text-[8px] font-bold text-white uppercase tracking-wider">
              FX
            </span>
          )}
          {p.backgroundAudio && (
            <span
              className={`px-1.5 py-0.5 rounded bg-black/70 border border-cyan-400/50 text-[9px] font-semibold flex items-center gap-0.5 ${
                audioPlaying ? 'text-emerald-300' : 'text-cyan-300'
              }`}
            >
              <Volume2 className="w-2.5 h-2.5" />
            </span>
          )}
          {p.linkUrl && (
            <span className="px-1.5 py-0.5 rounded bg-black/70 border border-violet-400/50 text-[9px] font-semibold text-violet-200">
              ↗
            </span>
          )}
        </div>
      )}
    </div>
  );
};
