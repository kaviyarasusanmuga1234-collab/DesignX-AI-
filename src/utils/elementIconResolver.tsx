import React from 'react';
import {
  Activity,
  AlignLeft,
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  BarChart3,
  Bell,
  Box,
  Calendar,
  CandlestickChart,
  CheckSquare,
  ChevronDown,
  Circle,
  CircleDot,
  Clock,
  Code2,
  Compass,
  Cpu,
  CreditCard,
  Diamond,
  Film,
  Folder,
  FormInput,
  GalleryHorizontalEnd,
  GitBranch,
  Globe,
  Hash,
  Heading,
  Heart,
  Hexagon,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  LayoutList,
  LayoutPanelTop,
  LineChart,
  ListChecks,
  Lock,
  Menu,
  MessageSquare,
  Minus,
  MousePointerClick,
  Music,
  Navigation,
  Octagon,
  PanelBottom,
  PanelLeft,
  PanelTop,
  Pentagon,
  PieChart,
  Pin,
  Play,
  RectangleHorizontal,
  Search,
  Settings,
  Shield,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Square,
  Star,
  Sticker,
  Table2,
  Tag,
  TrendingUp,
  Triangle,
  Type,
  User,
  Users,
  Video,
  Waves,
  Zap,
  Award,
  Bookmark,
  Flag,
} from 'lucide-react';
import { ElementType } from '../types/design';

const TYPE_ICON_MAP: Partial<Record<ElementType, React.ComponentType<{ className?: string }>>> = {
  rectangle: Square,
  'rounded-rect': RectangleHorizontal,
  pill: Tag,
  circle: Circle,
  oval: Circle,
  triangle: Triangle,
  diamond: Diamond,
  pentagon: Pentagon,
  polygon: Hexagon,
  octagon: Octagon,
  star: Star,
  starburst: Sparkles,
  heart: Heart,
  shield: Shield,
  lightning: Zap,
  arch: Flag,
  blob: Waves,
  cross: Hash,
  'half-circle': CircleDot,
  wave: Waves,
  line: Minus,
  arrow: ArrowRight,
  'arrow-left': ArrowLeft,
  'arrow-double': ArrowLeftRight,
  'speech-bubble': MessageSquare,
  ribbon: Award,
  text: Type,
  image: ImageIcon,
  video: Film,
  audio: Music,
  icon: Sparkles,
  svg: Code2,
  button: MousePointerClick,
  input: FormInput,
  password: Lock,
  checkbox: CheckSquare,
  radio: CircleDot,
  toggle: SlidersHorizontal,
  dropdown: ChevronDown,
  searchbar: Search,
  navbar: Navigation,
  sidebar: PanelLeft,
  footer: PanelBottom,
  header: PanelTop,
  card: CreditCard,
  'pricing-card': Tag,
  'product-card': ShoppingBag,
  'profile-card': User,
  modal: LayoutPanelTop,
  tabs: LayoutList,
  table: Table2,
  form: ListChecks,
  chart: BarChart3,
  slider: SlidersHorizontal,
  gallery: GalleryHorizontalEnd,
  lottie: Play,
  container: LayoutGrid,
};

export function resolveUniqueIcon(
  type: ElementType,
  label = ''
): React.ComponentType<{ className?: string }> {
  const l = label.toLowerCase();

  // Specific label-driven icons so Box, Line, Sticker, Pipeline, Chart, etc. NEVER share the same icon!
  if (/pipeline|flow|branch|node|wire|connector|route/.test(l)) return GitBranch;
  if (/sticker|stamp|badge|seal|promo|drop/.test(l)) return Sticker;
  if (/line|divider|rule|separator/.test(l)) return Minus;
  if (/double\s*arrow|swap|sync/.test(l)) return ArrowLeftRight;
  if (/arrow|next|prev|back/.test(l)) return /left|prev|back/.test(l) ? ArrowLeft : ArrowRight;
  if (/candle|ohlc|stock|market/.test(l)) return CandlestickChart;
  if (/trend|equity|yield|growth/.test(l)) return TrendingUp;
  if (/pie|donut|alloc|sector/.test(l)) return PieChart;
  if (/line\s*chart|sparkline|series|curve/.test(l)) return LineChart;
  if (/heatmap|matrix|activity|pulse|volume/.test(l)) return Activity;
  if (/count|number|num\b|step|dot|counter|metric/.test(l)) return Hash;
  if (/heading|title|display|hero\s*text|h1|h2/.test(l)) return Heading;
  if (/paragraph|copy|body|caption|quote|bio/.test(l)) return AlignLeft;
  if (/calendar|date|schedule/.test(l)) return Calendar;
  if (/clock|timer|time|watch/.test(l)) return Clock;
  if (/bell|alert|notif/.test(l)) return Bell;
  if (/bookmark|save/.test(l)) return Bookmark;
  if (/pin|location|map/.test(l)) return Pin;
  if (/compass|explore|discover/.test(l)) return Compass;
  if (/globe|world|web|domain/.test(l)) return Globe;
  if (/menu|hamburger|drawer/.test(l)) return Menu;
  if (/cpu|chip|ai|processor|terminal/.test(l)) return Cpu;
  if (/setting|gear|config|pref/.test(l)) return Settings;
  if (/team|users|members|group|people/.test(l)) return Users;
  if (/profile|avatar|account|user/.test(l)) return User;
  if (/folder|directory|pack/.test(l)) return Folder;
  if (/layer|stack|deck/.test(l)) return Layers;
  if (/video|reel|clip|movie|stream/.test(l)) return Video;
  if (/audio|music|sound|podcast|sfx/.test(l)) return Music;
  if (/password|auth|secure|key/.test(l)) return Lock;
  if (/search|filter|query/.test(l)) return Search;
  if (/modal|dialog|sheet|popup/.test(l)) return LayoutPanelTop;
  if (/table|order\s*book|grid\s*data|ledger/.test(l)) return Table2;
  if (/sidebar|rail/.test(l)) return PanelLeft;
  if (/footer|bottom/.test(l)) return PanelBottom;
  if (/navbar|topbar|header/.test(l)) return PanelTop;
  if (/bento|layout|grid/.test(l)) return LayoutGrid;
  if (/ribbon|award|trophy|medal|crown/.test(l)) return Award;
  if (/comment|chat|bubble|message|note/.test(l)) return MessageSquare;
  if (/shop|store|cart|product|checkout/.test(l)) return ShoppingBag;
  if (/price|plan|billing|invoice|card/.test(l)) return CreditCard;
  if (/star|rating|favorite/.test(l)) return Star;
  if (/heart|like|love/.test(l)) return Heart;
  if (/shield|guard|protect|trust/.test(l)) return Shield;
  if (/bolt|flash|lightning|power|spark/.test(l)) return Zap;
  if (/box|frame|container/.test(l)) return Box;

  return TYPE_ICON_MAP[type] || Layers;
}

export function renderComponentIcon(
  type: ElementType,
  label: string,
  customShapePath?: string,
  className = 'w-4 h-4',
  strokeOnly = false
): React.ReactNode {
  if (customShapePath) {
    return (
      <svg
        viewBox="0 0 24 24"
        className={className}
        fill={strokeOnly ? 'none' : 'currentColor'}
        fillOpacity={strokeOnly ? 0 : 0.25}
        stroke="currentColor"
        strokeWidth={strokeOnly ? '2' : '1.6'}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={customShapePath} />
      </svg>
    );
  }
  const Icon = resolveUniqueIcon(type, label);
  return <Icon className={className} />;
}
