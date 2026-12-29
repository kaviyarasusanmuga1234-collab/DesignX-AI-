export type WorkspaceMode = 'design' | 'prototype' | 'code' | 'assets' | 'ai';

export type LeftSidebarTab =
  | 'components'
  | 'templates'
  | 'text'
  | 'elements'
  | 'animations'
  | 'sounds'
  | 'collage'
  | 'uploads'
  | 'media'
  | 'layers'
  | 'files'
  | 'history'
  | 'projects';

export type RightInspectorTab = 'design' | 'prototype' | 'inspect';

export type DeviceType =
  | 'mobile'
  | 'iphone'
  | 'android'
  | 'tablet'
  | 'laptop'
  | 'desktop'
  | 'custom';

export type ElementCategory =
  | 'basic'
  | 'form'
  | 'navigation'
  | 'cards'
  | 'media'
  | 'charts'
  | 'layout';

export type TemplateKey =
  | 'login'
  | 'landing'
  | 'ecommerce'
  | 'glassmorphism'
  | 'neumorphism'
  | 'bento'
  | 'brutalist'
  | 'cyberpunk'
  | 'swiss'
  | 'fintech'
  | 'aichat'
  | 'music'
  | 'blank';

export type PageTransitionType = 'fade' | 'slide' | 'scale' | 'blur';

export type ElementType =
  | 'rectangle'
  | 'rounded-rect'
  | 'pill'
  | 'circle'
  | 'oval'
  | 'triangle'
  | 'diamond'
  | 'pentagon'
  | 'polygon'
  | 'octagon'
  | 'star'
  | 'starburst'
  | 'heart'
  | 'shield'
  | 'lightning'
  | 'arch'
  | 'blob'
  | 'cross'
  | 'half-circle'
  | 'wave'
  | 'line'
  | 'arrow'
  | 'arrow-left'
  | 'arrow-double'
  | 'speech-bubble'
  | 'ribbon'
  | 'text'
  | 'image'
  | 'video'
  | 'audio'
  | 'icon'
  | 'svg'
  | 'button'
  | 'input'
  | 'password'
  | 'checkbox'
  | 'radio'
  | 'toggle'
  | 'dropdown'
  | 'searchbar'
  | 'navbar'
  | 'sidebar'
  | 'footer'
  | 'header'
  | 'card'
  | 'pricing-card'
  | 'product-card'
  | 'profile-card'
  | 'modal'
  | 'tabs'
  | 'table'
  | 'form'
  | 'chart'
  | 'slider'
  | 'gallery'
  | 'lottie'
  | 'model3d'
  | 'code-element'
  | 'container';

export type AnimationType =
  | 'none'
  | 'fadeIn'
  | 'fadeOut'
  | 'slideUp'
  | 'slideLeft'
  | 'bounce'
  | 'rotate'
  | 'scale'
  | 'float'
  | 'dotMorph'
  | 'orbitalSpin'
  | 'neonPulse';

export type HoverAnimationType = 'none' | 'lift' | 'scale' | 'glow';

export type FxEffectType = 'none' | 'neon-glow' | 'shimmer' | 'hologram' | 'pulse-ring' | 'glitch';

export interface CornerRadii {
  tl: number;
  tr: number;
  bl: number;
  br: number;
}

export interface ElementStyle {
  fillType: 'solid' | 'linear-gradient' | 'radial-gradient' | 'none';
  backgroundColor: string;
  gradient: string;
  borderColor: string;
  borderWidth: number;
  borderTopWidth?: number;
  borderRightWidth?: number;
  borderBottomWidth?: number;
  borderLeftWidth?: number;
  borderTopColor?: string;
  borderRightColor?: string;
  borderBottomColor?: string;
  borderLeftColor?: string;
  borderStyle: 'solid' | 'dashed' | 'dotted';
  borderRadius: number;
  useIndividualRadius: boolean;
  corners: CornerRadii;
  shadow: string;
  innerShadow: string;
  blur: number;
  backdropBlur: number;
  glassmorphism: boolean;
  neumorphism: boolean;
  blendMode: 'normal' | 'multiply' | 'screen' | 'overlay';
  padding: number;
  paddingTop?: number;
  paddingRight?: number;
  paddingBottom?: number;
  paddingLeft?: number;
  whiteSpace?: 'normal' | 'nowrap' | 'pre-wrap';
  justifyContent?: 'flex-start' | 'center' | 'flex-end';
  alignItems?: 'flex-start' | 'center' | 'flex-end';
  placeholderColor?: string;
  // Typography
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  textAlign: 'left' | 'center' | 'right';
  lineHeight: number;
  letterSpacing: number;
  color: string;
  fontStyle?: 'normal' | 'italic';
  fontVariant?: 'normal' | 'small-caps';
  wordSpacing?: number;
  textIndent?: number;
  textDecoration: 'none' | 'underline' | 'line-through';
  textDecorationLine?: string;
  textDecorationStyle?: 'solid' | 'double' | 'dotted' | 'dashed' | 'wavy';
  textShadow?: string;
  textShadowColor?: string;
  textShadowBlur?: number;
  textShadowX?: number;
  textShadowY?: number;
  // Rich Text Design, Glow & Media Fill
  textFillMode?: 'solid' | 'gradient' | 'image' | 'video';
  textGradient?: string;
  textGlowColor?: string;
  textGlowIntensity?: number;
  textLiveGlow?: boolean;
  textStrokeWidth?: number;
  textStrokeColor?: string;
  textStrokeOpacity?: number;
  textStrokeDarkness?: number;
  text3dPreset?: string;
  textIsBackground?: boolean;
  textVideoOpacity?: number;
  textEffectClass?: string;
  textEffectIds?: string[];
  textScaleX?: number;
  textScaleY?: number;
  textSkewX?: number;
  soundEffectId?: string;
  textTransform?: 'none' | 'uppercase' | 'lowercase' | 'capitalize';
  // Dedicated Shape Fill, Stroke Thickness & Opacity (strictly separated from outer Background Color)
  shapeFillType?: 'solid' | 'linear-gradient' | 'radial-gradient' | 'none';
  shapeColor?: string;
  shapeGradient?: string;
  shapeStrokeColor?: string;
  shapeStrokeWidth?: number;
  shapeOpacity?: number;
  flipX?: boolean;
  flipY?: boolean;
  // Live Colors, RGB Glow, Outline Glow, Background Glow, Inner Glow & Shadow Color
  glowColor?: string;
  glowIntensity?: number;
  glowSpread?: number;
  glowOpacity?: number;
  glowPosX?: number;
  glowPosY?: number;
  glowDuration?: number;
  glowDirection?: 'normal' | 'reverse' | 'alternate';
  glowAnimated?: boolean;
  glowMode?: 'outer' | 'inner' | 'border' | 'bg' | 'neon' | 'multi' | 'gradient' | 'text';
  innerGlowColor?: string;
  innerGlowIntensity?: number;
  bgGlowColor?: string;
  bgGlowIntensity?: number;
  bgGlowBlur?: number;
  bgGlowSpread?: number;
  bgGlowOpacity?: number;
  bgGlowPosX?: number;
  bgGlowPosY?: number;
  bgGlowAnimated?: boolean;
  bgGlowSpeed?: number;
  outlineGlowColor?: string;
  outlineGlowIntensity?: number;
  shadowColor?: string;
  shadowBlur?: number;
  shadowX?: number;
  shadowY?: number;
  liveRgbGlow?: boolean;
  liveRgbSpeed?: number;
  liveEffectId?: string;
  // Layer Background pan / scale
  bgPositionX?: number;
  bgPositionY?: number;
  bgScale?: number;
  // Image Filters, Transparency, Crop & Background Removal
  imageBrightness?: number;
  imageContrast?: number;
  imageSaturate?: number;
  imageHueRotate?: number;
  imageSepia?: number;
  imageGrayscale?: number;
  imageInvert?: number;
  imageFilterPreset?: string;
  imageBgRemove?: boolean;
  imageBgRemoveTolerance?: number;
  imageBgRemoveColor?: string;
  imageObjectFit?: 'cover' | 'contain' | 'fill' | 'scale-down';
  imageMask?: 'none' | 'circle' | 'rounded' | 'diamond' | 'heart' | 'arch' | 'hex' | 'star' | 'blob';
  // Advanced Hover Scale Effect
  hoverScaleEnabled?: boolean;
  hoverScaleAmount?: number; // e.g. 1.08
  hoverScaleDuration?: number; // ms e.g. 220
  hoverScaleEasing?: 'ease' | 'ease-in' | 'ease-out' | 'ease-in-out' | 'cubic-bezier(0.16, 1, 0.3, 1)';
  hoverScaleDelay?: number; // ms e.g. 0
  // Advanced Glowing Border Effect
  glowBorderEnabled?: boolean;
  glowBorderColor?: string;
  glowBorderColor2?: string;
  glowBorderIntensity?: number; // px blur
  glowBorderWidth?: number; // px
  glowBorderSpeed?: number; // seconds
  glowBorderAnimated?: boolean;
  // Realistic Drop Shadow Effect
  dropShadowEnabled?: boolean;
  dropShadowColor?: string;
  dropShadowX?: number;
  dropShadowY?: number;
  dropShadowBlur?: number;
  dropShadowSpread?: number;
  dropShadowOpacity?: number; // 0..1
  dropShadowInset?: boolean;
}

export type SoundTriggerType =
  | 'onClick'
  | 'onHover'
  | 'onMouseEnter'
  | 'onMouseLeave'
  | 'onPageLoad'
  | 'onNotification'
  | 'onAnimStart'
  | 'onAnimEnd';

export interface ElementSoundBinding {
  id: string;
  soundId: string;
  name: string;
  trigger: SoundTriggerType;
  volume: number; // 0..1
  playbackRate: number; // 0.5..2
  fadeIn: number; // seconds
  fadeOut: number; // seconds
  loop: boolean;
  duration?: number; // max seconds, optional
  customAudioUrl?: string;
}

export interface ElementAnimationLayer {
  id: string;
  presetId: string;
  name: string;
  category: string;
  keyframeName: string;
  keyframesCss?: string;
  duration: number; // seconds
  delay: number; // seconds
  startTime?: number; // seconds
  endTime?: number; // seconds
  speed: number; // 0.25..4
  repeatCount: number | 'infinite';
  easing: string;
  direction: 'normal' | 'reverse' | 'alternate' | 'alternate-reverse';
  fillMode?: 'none' | 'forwards' | 'backwards' | 'both';
  holdBeforeFade?: number; // e.g. 2 means hold visible 2s then fade out
  opacityFrom?: number;
  opacityTo?: number;
  rotateDeg?: number;
  scaleFrom?: number;
  scaleTo?: number;
  translateX?: number;
  translateY?: number;
  enabled: boolean;
}

export interface AnimationPreset {
  id: string;
  name: string;
  category:
    | 'Rotation'
    | 'Merging & Transform'
    | 'Opacity & Visibility'
    | 'Movement & Slide'
    | 'Advanced FX'
    | 'Hover & 3D'
    | 'Text & Reveal'
    | 'Custom';
  keyframeName: string;
  keyframesCss?: string;
  defaultDuration: number;
  defaultDelay?: number;
  defaultEasing: string;
  defaultRepeat: number | 'infinite';
  defaultDirection?: 'normal' | 'reverse' | 'alternate' | 'alternate-reverse';
  holdBeforeFade?: number;
  tags: string[];
  description: string;
  isCustom?: boolean;
  svgPreview?: string;
}

export type SoundFxArchetype =
  | 'tone'
  | 'fm-bell'
  | 'whoosh'
  | 'shutter'
  | 'glitch'
  | 'scratch'
  | 'boing'
  | 'pop'
  | 'sub-drop'
  | 'applause'
  | 'brass'
  | 'type-click'
  | 'water-drop'
  | 'heartbeat'
  | 'arp'
  | 'laser'
  | 'sparkle'
  | 'cash'
  | 'countdown'
  | 'swipe'
  | 'snap';

export interface SoundPreset {
  id: string;
  name: string;
  library: 'sfx' | 'social' | 'custom';
  category: string;
  duration: number; // seconds
  synth: {
    fxType?: SoundFxArchetype;
    wave: OscillatorType | 'noise';
    freqStart: number;
    freqEnd: number;
    freqMid?: number;
    chord?: number[];
    attack: number;
    decay: number;
    filterFreq?: number;
    filterType?: BiquadFilterType;
    qFactor?: number;
    fmRatio?: number;
    fmIndex?: number;
    noiseMix?: number;
    modRate?: number;
    modDepth?: number;
    pulses?: number;
    gain?: number;
  };
  customAudioUrl?: string;
  tags: string[];
}

export type MusicGenreCategory =
  | 'Cinematic'
  | 'Electronic'
  | 'Synthwave'
  | 'Ambient'
  | 'Futuristic'
  | 'Cyberpunk'
  | 'Orchestral'
  | 'Piano'
  | 'Acoustic'
  | 'Nature'
  | 'Atmospheric'
  | 'Gaming'
  | 'Adventure'
  | 'Technology'
  | 'Minimal'
  | 'Documentary'
  | 'Corporate'
  | 'Inspirational'
  | 'Dramatic'
  | 'Experimental';

export type SocialAudioCategory =
  | 'Short Intro'
  | 'Logo Reveal'
  | 'Transition'
  | 'Background Music'
  | 'Notification'
  | 'Cinematic Intro'
  | 'Product Showcase'
  | 'Video Presentation'
  | 'Gaming Intro'
  | 'Outro';

export interface MusicTrackPreset {
  id: string;
  name: string;
  library: 'music' | 'social-audio' | 'open-license';
  category: MusicGenreCategory | SocialAudioCategory;
  bpm: number;
  keyRoot: number; // MIDI root note e.g. 48 (C3)
  scale: number[]; // semitone offsets
  chordProgression: number[][]; // array of chord degree offsets
  leadPattern: number[]; // 16-step melody degrees (-1 = rest)
  bassPattern: number[]; // 16-step bass degrees (-1 = rest)
  kickPattern: number[]; // 16-step 0/1
  snarePattern: number[]; // 16-step 0/1
  hatPattern: number[]; // 16-step 0/1
  padWave: OscillatorType;
  leadWave: OscillatorType;
  bassWave: OscillatorType;
  reverbMix: number; // 0..0.8
  filterCutoff: number; // Hz
  duration: number; // seconds
  swing?: number; // 0..0.3
  license: 'Original Procedural (CC0)' | 'CC0 1.0' | 'CC-BY 4.0' | 'Public Domain';
  attribution?: string;
  sourceUrl?: string;
  description: string;
  tags: string[];
}

export interface MotionPathPoint {
  x: number;
  y: number;
}

export interface ElementMotionPath {
  enabled: boolean;
  points: MotionPathPoint[];
  duration: number; // seconds
  delay: number; // seconds
  loop: boolean;
  loopCount: number | 'infinite';
  direction: 'normal' | 'reverse' | 'alternate';
  easing: 'linear' | 'ease' | 'ease-in' | 'ease-out' | 'ease-in-out';
  rotateAlongPath?: boolean;
  orientAlongPath?: boolean;
  speedScale?: number;
  hideAtEnd?: boolean;
  clipToBoxId?: string;
}

export type ActivityHistoryActionType =
  | 'add'
  | 'delete'
  | 'font'
  | 'effect'
  | 'style'
  | 'animation'
  | 'frame';

export interface DesignActivityHistoryEntry {
  id: string;
  timestamp: string;
  actionType: ActivityHistoryActionType;
  summary: string;
  pageId: string;
  frameId: string;
  frameName: string;
  elementId?: string;
  elementName?: string;
  elementType?: ElementType;
  elementSnapshot?: DesignElement;
  prevElementSnapshot?: DesignElement;
  meta?: {
    fontFamily?: string;
    effectName?: string;
    coords?: { x: number; y: number };
  };
}

export interface ElementAnimation {
  entrance: AnimationType;
  hover: HoverAnimationType;
  duration: number; // seconds
  delay: number; // seconds
  easing: 'ease' | 'ease-in' | 'ease-out' | 'ease-in-out' | 'cubic-bezier(0.16, 1, 0.3, 1)';
  iterationCount: '1' | 'infinite';
  scrollTrigger?: boolean;
  customName?: string;
  customAnimationName?: string;
  customKeyframesCss?: string;
  fxEffect?: FxEffectType;
  fxColor?: string;
  multiAnimations?: ElementAnimationLayer[];
  soundBindings?: ElementSoundBinding[];
  motionPath?: ElementMotionPath;
}

export interface ElementProps {
  text?: string;
  subtitle?: string;
  placeholder?: string;
  iconName?: string;
  imageSrc?: string;
  videoSrc?: string;
  audioSrc?: string;
  svgMarkup?: string;
  checked?: boolean;
  options?: string[];
  navLinks?: string[];
  ctaText?: string;
  price?: string;
  period?: string;
  features?: string[];
  chartType?: 'area' | 'bar' | 'donut' | 'line';
  chartData?: number[];
  chartLabels?: string[];
  metricValue?: string;
  metricDelta?: string;
  sliderValue?: number;
  tableHeaders?: string[];
  tableRows?: string[][];
  tabs?: string[];
  activeTab?: number;
  galleryImages?: string[];
  avatarSrc?: string;
  // Element-level background media (behind text) & on-text masked media (inside letters)
  backgroundImage?: string;
  backgroundVideo?: string;
  backgroundAudio?: string;
  backgroundOverlayOpacity?: number;
  textImageSrc?: string;
  textVideoSrc?: string;
  linkUrl?: string;
  linkTarget?: '_blank' | '_self';
  // Security hardening flags
  passwordHashed?: boolean;
  securityValidated?: boolean;
  // Custom Multi-Language Script Behavior & Input Validation Rules
  customScript?: string;
  customScriptLanguage?: 'javascript' | 'python' | 'java' | 'react';
  clipChildren?: boolean;
  inputValidation?: InputValidationRule;
  // Imported HTML / React DOM Source Tracking for bidirectional sync
  sourceSelector?: string;
  sourceTag?: string;
  sourceClass?: string;
  sourceId?: string;
  inputType?: string;
  sourceOrigText?: string;
  sourceOrigRect?: { x: number; y: number; width: number; height: number };
  // Extended Vector Shapes, Arrows, Counts, Stickers & Canva/Figma Layer Flags
  customShapePath?: string;
  customShapeViewBox?: string;
  customShapeStrokeOnly?: boolean;
  badgeCount?: string;
  isLayerBackground?: boolean;
  lockedAspect?: boolean;
  note?: string;
  kitSource?: 'canva' | 'figma' | 'openbb' | 'custom' | 'creative-studio' | 'dev-pro' | 'animation-pro';
  // Code Element / Custom Component Markup (sandboxed iframe preview)
  codeHtml?: string;
  codeCss?: string;
  codeJs?: string;
  codeKind?: 'html' | 'css' | 'js' | 'jsx' | 'tsx' | 'svg' | 'json';
  codeTitle?: string;
  // Video Controls & Poster Thumbnail
  videoPoster?: string;
  videoPlaybackRate?: number;
  videoLoop?: boolean;
  videoMuted?: boolean;
  videoControls?: boolean;
  videoAutoPlay?: boolean;
  // Collage Metadata
  collageId?: string;
  collageSlotIndex?: number;
  collageBg?: string;
  // Audio Binding Metadata
  musicTrackId?: string;
  audioTrimStart?: number;
  audioTrimEnd?: number;
  // Interactive 3D Component Studio (Three.js / WebGL)
  model3dShape?: 'torus-knot' | 'cube' | 'sphere' | 'pyramid' | 'cylinder' | 'ring' | 'icosahedron' | 'laptop' | 'phone';
  model3dColor?: string;
  model3dEmissive?: string;
  model3dMetalness?: number;
  model3dRoughness?: number;
  model3dWireframe?: boolean;
  model3dAutoRotate?: boolean;
  model3dSpeed?: number;
  model3dLightPreset?: 'studio' | 'neon' | 'sunset' | 'rim';
  model3dRotX?: number;
  model3dRotY?: number;
  model3dRotZ?: number;
  model3dScale?: number;
  model3dFileName?: string;
}

export interface ImportedLibraryItem {
  id: string;
  name: string;
  sourceApp: 'VN' | 'CapCut' | 'Custom' | 'Figma' | 'Canva';
  kind: 'component' | 'sticker' | 'image' | 'video' | 'audio' | 'svg' | 'effect';
  category: string;
  dataUrl?: string;
  svgMarkup?: string;
  htmlSnippet?: string;
  elementTemplate?: Partial<DesignElement>;
  createdAt: string;
}

export type InputValidationMode =
  | 'any'
  | 'numbers'
  | 'text'
  | 'alphanumeric'
  | 'email-at'
  | 'custom';

export interface InputValidationRule {
  mode: InputValidationMode;
  requiredChars?: string;
  customRegex?: string;
  minLength?: number;
  errorMessage?: string;
}

export interface ThemePreset {
  id: string;
  name: string;
  category:
    | 'Superhero & Action'
    | 'Nature & Organic'
    | 'Glassmorphism'
    | 'Cyber & Neon'
    | 'Luxury & Gold'
    | 'Tamil & Cultural'
    | 'Minimal & Editorial'
    | 'Gaming & Sci-Fi'
    | 'Pastel & Soft'
    | 'Custom';
  description: string;
  bg1: string;
  bg2: string;
  surface: string;
  primary: string;
  accent: string;
  text: string;
  muted: string;
  border: string;
  borderRadius: number;
  fontFamily: string;
  glassmorphism?: boolean;
  neumorphism?: boolean;
  glowColor?: string;
  isLight?: boolean;
  frameGradient?: string;
  buttonGradient?: string;
  keywords?: string[];
}

export interface ColorFamily {
  id: string;
  name: string;
  badge: string;
  colors: string[];
}

export interface SavedCustomColor {
  id: string;
  name: string;
  value: string;
  isGradient?: boolean;
  createdAt: string;
}

export interface SocialMediaIconEntry {
  id: string;
  name: string;
  category: 'Social' | 'Messaging' | 'Dev & Design' | 'Media & Music' | 'Commerce & Pay' | 'Productivity & AI' | 'Gaming & OS';
  brandColor: string;
  viewBox?: string;
  svgPath: string;
}

export interface DesignElement {
  id: string;
  type: ElementType;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity: number;
  visible: boolean;
  locked: boolean;
  groupId?: string;
  zIndex: number;
  style: ElementStyle;
  props: ElementProps;
  animation: ElementAnimation;
}

export interface FrameAutoLayout {
  enabled: boolean;
  mode: 'flex-col' | 'flex-row' | 'grid';
  gap: number;
  paddingX: number;
  paddingY: number;
  align: 'start' | 'center' | 'end' | 'stretch';
  justify: 'start' | 'center' | 'between' | 'end';
  gridColumns?: number;
}

export interface DesignFrame {
  id: string;
  name: string;
  device: DeviceType;
  x: number;
  y: number;
  width: number;
  height: number;
  backgroundType: 'solid' | 'gradient' | 'image' | 'video';
  backgroundColor: string;
  gradient: string;
  backgroundImage?: string;
  backgroundVideo?: string;
  backgroundBlur: number;
  backgroundOpacity: number;
  overlayColor: string;
  overlayOpacity: number;
  animatedBackground: boolean;
  clipContent: boolean;
  locked: boolean;
  borderRadius: number;
  autoLayout: FrameAutoLayout;
  elements: DesignElement[];
  siteMode?: 'single-page' | 'multi-page';
  mobileScrollMode?: 'standard-scroll' | 'tall-canvas';
  scrollContentHeight?: number;
  liveCodePreview?: boolean;
}

export type PrototypeTrigger = 'onClick' | 'onHover' | 'whilePressing' | 'onDrag';
export type PrototypeAction = 'navigate' | 'openOverlay' | 'closeOverlay' | 'back' | 'scrollTo';
export type PrototypeTransition =
  | 'instant'
  | 'dissolve'
  | 'moveIn'
  | 'moveOut'
  | 'slide'
  | 'push'
  | 'smartAnimate';

export interface PrototypeConnection {
  id: string;
  fromFrameId: string;
  fromElementId: string;
  toFrameId: string;
  trigger: PrototypeTrigger;
  action: PrototypeAction;
  transition: PrototypeTransition;
  duration: number;
}

export interface ImportedCodebaseMeta {
  kind: 'react' | 'html';
  projectName: string;
  entryFile: string;
  viewingFile?: string | null;
  files: { path: string; content: string }[];
  assets?: Record<string, string>;
  liveRevision?: number;
  idxSessionId?: string;
  idxPreviewUrl?: string;
  previewSource?: 'idx-server' | 'local-server' | 'browser-runtime';
  localServerUrl?: string;
}

export interface DesignPage {
  id: string;
  name: string;
  frames: DesignFrame[];
  connections: PrototypeConnection[];
  importedCode?: ImportedCodebaseMeta;
  filesCleared?: boolean;
}

export interface UploadedAsset {
  id: string;
  name: string;
  type: 'image' | 'video' | 'audio' | 'svg';
  url: string;
  createdAt: string;
}

export interface DesignProject {
  id: string;
  name: string;
  sectionTitle?: string;
  navSubtitle?: string;
  updatedAt: string;
  activePageId: string;
  pages: DesignPage[];
  assets: UploadedAsset[];
  securityHardened?: boolean;
  securityUpdatedAt?: string;
  securityCheckupState?: Record<string, boolean>;
  redTeamVerifiedAt?: string;
}

export interface AIAction {
  type:
    | 'create_frame'
    | 'update_frame'
    | 'delete_frame'
    | 'add_element'
    | 'update_element'
    | 'delete_element'
    | 'connect_frames'
    | 'apply_theme'
    | 'make_responsive'
    | 'reflow_device'
    | 'add_animation'
    | 'bulk_update_elements'
    | 'generate_template_page'
    | 'convert_to_button'
    | 'set_element_script'
    | 'set_input_validation'
    | 'replace_color'
    | 'generate_theme';
  payload: Record<string, unknown>;
}

export interface AICommandResponse {
  summary: string;
  spokenReply: string;
  requiresConfirmation?: boolean;
  confirmationPrompt?: string;
  actions: AIAction[];
}
