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

  const borderRadius = s.useIndividualRadius
    ? `${s.corners.tl}px ${s.corners.tr}px ${s.corners.br}px ${s.corners.bl}px`
    : `${s.borderRadius}px`;

  const background =
    s.fillType === 'none'
      ? 'transparent'
      : s.fillType === 'linear-gradient' || s.fillType === 'radial-gradient'
        ? s.gradient
        : s.backgroundColor;

  const shadows: string[] = [];
  if (s.neumorphism) {
    shadows.push('8px 8px 18px rgba(2, 6, 23, 0.72), -6px -6px 14px rgba(148, 163, 184, 0.08)');
  } else if (s.shadow && s.shadow !== 'none') {
    shadows.push(s.shadow);
  }
  if (s.innerShadow && s.innerShadow !== 'none') {
    shadows.push(s.innerShadow);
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

  const customAnimStyle: React.CSSProperties = hasCustomAnim
    ? {
        animationName: element.animation.customAnimationName,
        animationDuration: `${element.animation.duration || 2.2}s`,
        animationTimingFunction: element.animation.easing || 'cubic-bezier(0.16, 1, 0.3, 1)',
        animationDelay: `${element.animation.delay || 0}s`,
        animationIterationCount: element.animation.iterationCount || '1',
        animationFillMode: 'both',
      }
    : {};

  const effectiveBorder =
    isPreview && validationError
      ? '1.5px solid #FB7185'
      : s.borderWidth > 0
        ? `${s.borderWidth}px ${s.borderStyle} ${s.borderColor}`
        : 'none';

  const baseStyle: React.CSSProperties = {
    width: '100%',
    height: '100%',
    background,
    border: effectiveBorder,
    borderRadius,
    boxShadow: shadows.length ? shadows.join(', ') : undefined,
    filter: s.blur > 0 ? `blur(${s.blur}px)` : undefined,
    backdropFilter:
      s.glassmorphism || s.backdropBlur > 0 ? `blur(${s.backdropBlur || 12}px)` : undefined,
    mixBlendMode: s.blendMode,
    padding: `${s.padding}px`,
    fontFamily: `'${s.fontFamily}', sans-serif`,
    fontSize: `${s.fontSize}px`,
    fontWeight: s.fontWeight,
    textAlign: s.textAlign,
    lineHeight: s.lineHeight,
    letterSpacing: `${s.letterSpacing}px`,
    color: s.color,
    textDecoration: s.textDecoration,
    textTransform: s.textTransform || 'none',
    textShadow: isClippedTextFill ? undefined : combinedTextShadow,
    WebkitTextStroke:
      (s.textStrokeWidth ?? 0) > 0
        ? `${s.textStrokeWidth}px ${s.textStrokeColor || '#0F172A'}`
        : undefined,
    overflow: 'hidden',
    ['--dx-dur' as string]: `${element.animation.duration}s`,
    ['--dx-delay' as string]: `${element.animation.delay}s`,
    ['--dx-ease' as string]: element.animation.easing,
    ['--dx-iter' as string]: element.animation.iterationCount,
    ['--dx-fx-color' as string]: element.animation.fxColor || '#8B5CF6',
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
    if (isPreview && onTriggerInteraction) {
      onTriggerInteraction('onHover');
    }
  };

  const renderContent = () => {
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
          <svg viewBox="0 0 100 100" className="w-full h-full">
            <polygon points="50,6 96,94 4,94" fill={s.backgroundColor} />
          </svg>
        );

      case 'diamond':
        return (
          <svg viewBox="0 0 100 100" className="w-full h-full">
            <polygon points="50,4 96,50 50,96 4,50" fill={s.backgroundColor} />
          </svg>
        );

      case 'pentagon':
        return (
          <svg viewBox="0 0 100 100" className="w-full h-full">
            <polygon points="50,5 95,38 78,94 22,94 5,38" fill={s.backgroundColor} />
          </svg>
        );

      case 'polygon':
        return (
          <svg viewBox="0 0 100 100" className="w-full h-full">
            <polygon points="50,4 94,28 94,72 50,96 6,72 6,28" fill={s.backgroundColor} />
          </svg>
        );

      case 'octagon':
        return (
          <svg viewBox="0 0 100 100" className="w-full h-full">
            <polygon points="30,5 70,5 95,30 95,70 70,95 30,95 5,70 5,30" fill={s.backgroundColor} />
          </svg>
        );

      case 'star':
        return (
          <svg viewBox="0 0 100 100" className="w-full h-full">
            <polygon
              points="50,5 63,36 96,38 71,60 79,93 50,75 21,93 29,60 4,38 37,36"
              fill={s.backgroundColor}
            />
          </svg>
        );

      case 'starburst':
        return (
          <svg viewBox="0 0 100 100" className="w-full h-full">
            <polygon
              points="50,2 60,18 78,10 78,28 96,32 84,48 96,64 78,68 78,86 60,78 50,96 40,78 22,86 22,68 4,64 16,48 4,32 22,28 22,10 40,18"
              fill={s.backgroundColor}
            />
          </svg>
        );

      case 'heart':
        return (
          <svg viewBox="0 0 100 100" className="w-full h-full">
            <path
              d="M50 88 C50 88 10 62 10 34 C10 18 22 8 35 8 C43 8 48 13 50 18 C52 13 57 8 65 8 C78 8 90 18 90 34 C90 62 50 88 50 88 Z"
              fill={s.backgroundColor}
            />
          </svg>
        );

      case 'shield':
        return (
          <svg viewBox="0 0 100 100" className="w-full h-full">
            <path
              d="M50 6 L88 20 V50 C88 72 70 87 50 95 C30 87 12 72 12 50 V20 L50 6 Z"
              fill={s.backgroundColor}
            />
          </svg>
        );

      case 'lightning':
        return (
          <svg viewBox="0 0 100 100" className="w-full h-full">
            <polygon points="56,4 16,56 46,56 40,96 84,42 54,42" fill={s.backgroundColor} />
          </svg>
        );

      case 'arch':
        return (
          <svg viewBox="0 0 100 100" className="w-full h-full" preserveAspectRatio="none">
            <path d="M10,96 V46 A40,40 0 0 1 90,46 V96 Z" fill={s.backgroundColor} />
          </svg>
        );

      case 'blob':
        return (
          <svg viewBox="0 0 100 100" className="w-full h-full">
            <path
              d="M64,12 C82,18 94,38 89,58 C84,78 65,92 44,91 C23,90 6,74 8,52 C10,30 24,14 42,10 C50,8 57,10 64,12 Z"
              fill={s.backgroundColor}
            />
          </svg>
        );

      case 'cross':
        return (
          <svg viewBox="0 0 100 100" className="w-full h-full">
            <polygon
              points="36,8 64,8 64,36 92,36 92,64 64,64 64,92 36,92 36,64 8,64 8,36 36,36"
              fill={s.backgroundColor}
            />
          </svg>
        );

      case 'half-circle':
        return (
          <svg viewBox="0 0 100 100" className="w-full h-full">
            <path d="M6,75 A44,44 0 0 1 94,75 Z" fill={s.backgroundColor} />
          </svg>
        );

      case 'wave':
        return (
          <svg viewBox="0 0 320 90" className="w-full h-full" preserveAspectRatio="none">
            <path
              d="M0,44 C64,8 128,80 192,44 C244,16 286,62 320,38 L320,90 L0,90 Z"
              fill={s.backgroundColor}
            />
          </svg>
        );

      case 'arrow':
        return (
          <svg viewBox="0 0 180 28" className="w-full h-full">
            <line x1="4" y1="14" x2="162" y2="14" stroke={s.color} strokeWidth="3" strokeLinecap="round" />
            <polyline points="152,5 166,14 152,23" fill="none" stroke={s.color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        );

      case 'arrow-left':
        return (
          <svg viewBox="0 0 180 28" className="w-full h-full">
            <line x1="18" y1="14" x2="176" y2="14" stroke={s.color} strokeWidth="3" strokeLinecap="round" />
            <polyline points="28,5 14,14 28,23" fill="none" stroke={s.color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        );

      case 'arrow-double':
        return (
          <svg viewBox="0 0 180 28" className="w-full h-full">
            <line x1="18" y1="14" x2="162" y2="14" stroke={s.color} strokeWidth="3" strokeLinecap="round" />
            <polyline points="28,5 14,14 28,23" fill="none" stroke={s.color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <polyline points="152,5 166,14 152,23" fill="none" stroke={s.color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        );

      case 'speech-bubble':
        return (
          <div className="relative w-full h-full flex items-center justify-center">
            <svg viewBox="0 0 210 106" className="absolute inset-0 w-full h-full" preserveAspectRatio="none">
              <path
                d="M16,6 H194 A12,12 0 0 1 206,18 V70 A12,12 0 0 1 194,82 H54 L24,102 V82 H16 A12,12 0 0 1 4,70 V18 A12,12 0 0 1 16,6 Z"
                fill={s.backgroundColor}
                stroke="rgba(255,255,255,0.18)"
                strokeWidth="2"
              />
            </svg>
            <span className="relative z-10 px-4 pb-4 text-center">{p.text || 'Callout'}</span>
          </div>
        );

      case 'ribbon':
        return (
          <div className="relative w-full h-full flex items-center justify-center">
            <svg viewBox="0 0 230 46" className="absolute inset-0 w-full h-full" preserveAspectRatio="none">
              <polygon points="0,4 230,4 216,23 230,42 0,42 14,23" fill={s.backgroundColor} />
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
            className="w-full h-full flex items-center"
            style={{
              justifyContent:
                s.textAlign === 'center' ? 'center' : s.textAlign === 'right' ? 'flex-end' : 'flex-start',
            }}
          >
            {renderRichTextLabel(p.text || 'Heading Text', 'w-full break-words')}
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

      case 'image':
        return p.imageSrc ? (
          <div className="relative w-full h-full">
            <img
              src={p.imageSrc}
              alt={p.text || element.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover select-none pointer-events-none"
            />
            {p.text && element.height > 120 && (
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-3">
                <span className="text-xs font-semibold text-white">{p.text}</span>
              </div>
            )}
          </div>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 bg-slate-900/70 text-slate-400">
            <ImageIcon className="w-6 h-6" />
            <span className="text-xs">{p.text || 'Image'}</span>
          </div>
        );

      case 'video':
        return p.videoSrc ? (
          <video
            src={p.videoSrc}
            controls={isPreview}
            muted
            loop
            autoPlay
            playsInline
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="relative w-full h-full bg-slate-950 flex items-center justify-center">
            {p.imageSrc && (
              <img
                src={p.imageSrc}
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
          <div className="w-full h-full flex items-center justify-center gap-2 select-none">
            {renderRichTextLabel(p.text || 'Button', 'truncate w-full text-center')}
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
        return (
          <div className="w-full h-full flex flex-col justify-center px-1">
            <div className="w-full flex items-center gap-2.5">
              {element.type === 'searchbar' ? (
                <Search className="w-4 h-4 text-slate-400 shrink-0" />
              ) : isPass ? (
                <Lock className={`w-4 h-4 shrink-0 ${p.passwordHashed || hashedReady ? 'text-emerald-400' : 'text-slate-400'}`} />
              ) : (
                <Mail className="w-4 h-4 text-slate-400 shrink-0" />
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
                  className="w-full bg-transparent outline-none text-sm placeholder:text-slate-400"
                  style={{ color: s.color || '#F8FAFC' }}
                />
              ) : (
                <span className="text-sm text-slate-400 truncate flex-1">
                  {p.placeholder || 'Input field'}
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
              {isPass && (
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
            {isPreview && !validationError && strength && strength.level !== 'empty' && (
              <div className="mt-1 flex items-center gap-1.5">
                <div className="flex-1 h-1 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    style={{
                      width: `${strength.percent}%`,
                      backgroundColor:
                        strength.level === 'strong'
                          ? '#10B981'
                          : strength.level === 'fair'
                            ? '#F59E0B'
                            : '#F43F5E',
                    }}
                    className="h-full transition-all duration-200"
                  />
                </div>
                <span
                  style={{
                    color:
                      strength.level === 'strong'
                        ? '#34D399'
                        : strength.level === 'fair'
                          ? '#FBBF24'
                          : '#FB7185',
                  }}
                  className="text-[9px] font-semibold truncate max-w-[140px]"
                >
                  {strength.level === 'strong' ? 'Strong' : strength.level === 'fair' ? 'Fair' : 'Weak'}
                </span>
              </div>
            )}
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
            className="w-full h-full flex items-center gap-2.5 cursor-pointer select-none"
          >
            <div
              className={`w-4.5 h-4.5 rounded flex items-center justify-center border transition-colors ${
                (isPreview ? localChecked : p.checked)
                  ? 'bg-violet-600 border-violet-500 text-white'
                  : 'border-slate-500 bg-slate-900'
              }`}
            >
              {(isPreview ? localChecked : p.checked) && <Check className="w-3 h-3" />}
            </div>
            <span className="text-sm text-slate-200 truncate">{p.text || 'Checkbox'}</span>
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

  return (
    <div
      key={`${element.id}_${animationTick}`}
      style={baseStyle}
      className={`relative ${animClass} ${fxClass} ${hoverClass} ${isPreview || p.backgroundAudio ? 'cursor-pointer' : ''}`}
      onClick={handleClick}
      onMouseEnter={handleMouseEnter}
    >
      {/* Custom AI-generated Keyframes */}
      {hasCustomAnim && safeCustomKeyframes && <style>{safeCustomKeyframes}</style>}

      {/* Element Background Image Layer */}
      {p.backgroundImage && (
        <div
          style={{
            backgroundImage: `url("${p.backgroundImage}")`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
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
