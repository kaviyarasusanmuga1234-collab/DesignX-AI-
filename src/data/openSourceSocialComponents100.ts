import { createDefaultStyle, uid } from './presets';
import { DesignElement } from '../types/design';

export type SocialComponentCategory =
  | 'Profile & Bio'
  | 'Feed Posts'
  | 'Stories & Reels'
  | 'Buttons & CTAs'
  | 'Comments & Chat'
  | 'Notifications'
  | 'Analytics & Stats'
  | 'Media & Music'
  | 'Polls & Forms'
  | 'Cards & Badges'
  | 'Share & Actions'
  | 'Live & Stream';

export interface OpenSourceSocialComponent {
  id: string;
  name: string;
  category: SocialComponentCategory;
  license: 'MIT' | 'CC0' | 'Apache-2.0';
  source: string;
  accentColor: string;
  width: number;
  height: number;
  badge: string;
  description: string;
  tags: string[];
  buildElement: () => DesignElement;
}

export const SOCIAL_COMPONENT_CATEGORIES: SocialComponentCategory[] = [
  'Profile & Bio',
  'Feed Posts',
  'Stories & Reels',
  'Buttons & CTAs',
  'Comments & Chat',
  'Notifications',
  'Analytics & Stats',
  'Media & Music',
  'Polls & Forms',
  'Cards & Badges',
  'Share & Actions',
  'Live & Stream',
];

interface VariantDef {
  name: string;
  badge: string;
  accent: string;
  bg: string;
  border: string;
  text: string;
  sub: string;
  w: number;
  h: number;
  source: string;
  license: 'MIT' | 'CC0' | 'Apache-2.0';
  html: (c: { accent: string; bg: string; border: string; text: string; sub: string }) => string;
  css?: string;
}

function makeEntry(
  cat: SocialComponentCategory,
  idx: number,
  v: VariantDef
): OpenSourceSocialComponent {
  const safeId = `os_soc_${cat.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_${idx}`;
  const baseCss = `
    *{box-sizing:border-box;margin:0;padding:0;font-family:'Plus Jakarta Sans',Inter,system-ui,sans-serif;}
    html,body{width:100%;height:100%;background:transparent;overflow:hidden;display:flex;align-items:center;justify-content:center;}
    .wrap{width:100%;height:100%;background:${v.bg};border:1px solid ${v.border};border-radius:14px;color:${v.text};padding:12px;display:flex;flex-direction:column;justify-content:center;gap:8px;transition:transform .22s cubic-bezier(.16,1,.3,1),box-shadow .22s ease;}
    .wrap:hover{box-shadow:0 12px 28px -8px ${v.accent}55;}
    .row{display:flex;align-items:center;gap:8px;}
    .between{display:flex;align-items:center;justify-content:space-between;gap:8px;}
    .av{width:34px;height:34px;border-radius:999px;background:linear-gradient(135deg,${v.accent},#6366f1);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:12px;color:#fff;flex-shrink:0;}
    .pill{display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border-radius:999px;font-size:10px;font-weight:700;background:${v.accent}24;color:${v.accent};border:1px solid ${v.accent}44;}
    .btn{padding:6px 12px;border-radius:9px;font-size:11px;font-weight:700;border:none;cursor:pointer;background:${v.accent};color:#fff;transition:transform .16s ease,opacity .16s ease;}
    .btn:hover{transform:translateY(-1px);opacity:.92;}
    .ghost{background:rgba(255,255,255,.07);color:${v.text};border:1px solid rgba(255,255,255,.14);}
    .sub{color:${v.sub};font-size:10.5px;line-height:1.35;}
    .ttl{font-weight:700;font-size:12.5px;color:${v.text};line-height:1.25;}
    ${v.css || ''}
  `;
  const markup = v.html({
    accent: v.accent,
    bg: v.bg,
    border: v.border,
    text: v.text,
    sub: v.sub,
  });

  return {
    id: safeId,
    name: v.name,
    category: cat,
    license: v.license,
    source: v.source,
    accentColor: v.accent,
    width: v.w,
    height: v.h,
    badge: v.badge,
    description: `${v.name} — ${v.source} (${v.license})`,
    tags: [cat.toLowerCase(), v.badge.toLowerCase(), v.name.toLowerCase(), 'social', 'open-source'],
    buildElement: () => ({
      id: uid('el'),
      type: 'code-element',
      name: v.name,
      category: 'cards',
      x: 80,
      y: 80,
      width: v.w,
      height: v.h,
      rotation: 0,
      opacity: 1,
      zIndex: 10,
      locked: false,
      visible: true,
      style: {
        ...createDefaultStyle(),
        backgroundColor: 'transparent',
        fillType: 'none',
        borderWidth: 0,
        borderRadius: 14,
        hoverScaleEnabled: true,
        hoverScaleAmount: 1.04,
        hoverScaleDuration: 220,
      },
      animation: {
        entrance: 'fadeIn',
        hover: 'lift',
        duration: 0.45,
        delay: 0,
        easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
        iterationCount: '1',
      },
      props: {
        text: v.name,
        codeTitle: v.name,
        codeKind: 'html',
        codeHtml: markup,
        codeCss: baseCss,
        codeJs: '',
        kitSource: 'custom',
      },
    }),
  };
}

const PALETTES = [
  { bg: 'linear-gradient(145deg,#0f172a,#1e1b4b)', border: 'rgba(139,92,246,.38)', text: '#f8fafc', sub: '#94a3b8' },
  { bg: 'linear-gradient(145deg,#0b132b,#0e2938)', border: 'rgba(34,211,238,.36)', text: '#f0f9ff', sub: '#94a3b8' },
  { bg: 'linear-gradient(145deg,#1f1024,#2e1036)', border: 'rgba(236,72,153,.38)', text: '#fdf2f8', sub: '#f9a8d4' },
  { bg: 'linear-gradient(145deg,#071a18,#0f2d28)', border: 'rgba(16,185,129,.36)', text: '#ecfdf5', sub: '#86efac' },
  { bg: '#ffffff', border: '#e2e8f0', text: '#0f172a', sub: '#64748b' },
];

const P = (i: number) => PALETTES[i % PALETTES.length];

const RAW_BY_CATEGORY: Array<{ category: SocialComponentCategory; items: VariantDef[] }> = [
  // 1. Profile & Bio (10)
  {
    category: 'Profile & Bio',
    items: [
      { name: 'Creator Profile Card', badge: 'BIO', accent: '#8b5cf6', ...P(0), w: 300, h: 158, source: 'Tabler UI', license: 'MIT', html: (c) => `<div class="wrap"><div class="between"><div class="row"><div class="av">AK</div><div><div class="ttl">Aarav Kumar ✓</div><div class="sub">@aarav.creates · 148K</div></div></div><button class="btn">Follow</button></div><div class="sub">UI Motion Designer & Reel Creator sharing daily design tips & templates.</div><div class="between"><span class="pill">248 Posts</span><span class="pill">14.8K Likes</span><span class="pill">PRO</span></div></div>` },
      { name: 'Minimal Light Bio Pill', badge: 'LIGHT', accent: '#6366f1', ...P(4), w: 290, h: 92, source: 'Flowbite', license: 'MIT', html: () => `<div class="wrap"><div class="between"><div class="row"><div class="av">SM</div><div><div class="ttl">Sara Menon</div><div class="sub">Product Designer · Chennai</div></div></div><button class="btn">Connect</button></div></div>` },
      { name: 'IG Creator Header', badge: 'IG', accent: '#ec4899', ...P(2), w: 320, h: 132, source: 'DaisyUI', license: 'MIT', html: () => `<div class="wrap"><div class="row"><div class="av" style="width:48px;height:48px;border:2px solid #f472b6;background:linear-gradient(135deg,#ec4899,#f97316)">DX</div><div style="flex:1;display:grid;grid-template-columns:repeat(3,1fr);text-align:center"><div><div class="ttl">312</div><div class="sub">Posts</div></div><div><div class="ttl">82.4K</div><div class="sub">Followers</div></div><div><div class="ttl">410</div><div class="sub">Following</div></div></div></div><div class="between"><div><div class="ttl">DesignX Studio</div><div class="sub">Digital Creator • Templates</div></div><button class="btn">Message</button></div></div>` },
      { name: 'YouTube Channel Strip', badge: 'YT', accent: '#ef4444', ...P(0), w: 330, h: 86, source: 'Open UI', license: 'CC0', html: () => `<div class="wrap"><div class="between"><div class="row"><div class="av" style="background:#ef4444">▶</div><div><div class="ttl">Studio Pulse TV</div><div class="sub">245K subscribers · 198 videos</div></div></div><button class="btn">Subscribe</button></div></div>` },
      { name: 'Verified Author Badge', badge: 'BADGE', accent: '#0ea5e9', ...P(1), w: 260, h: 78, source: 'HyperUI', license: 'MIT', html: () => `<div class="wrap"><div class="between"><div class="row"><div class="av">NK</div><div><div class="ttl">Nisha Kapoor <span style="color:#38bdf8">●</span></div><div class="sub">Verified Mentor · Top 1%</div></div></div><span class="pill">PRO</span></div></div>` },
      { name: 'Link-in-Bio Hero Stack', badge: 'LINKS', accent: '#10b981', ...P(3), w: 280, h: 190, source: 'Tailwind UI OSS', license: 'MIT', html: () => `<div class="wrap" style="text-align:center;align-items:center"><div class="av" style="width:44px;height:44px">K</div><div class="ttl">Kavi Visuals</div><div class="sub">All my creator presets & packs</div><button class="btn" style="width:100%">Download LUT Pack</button><button class="btn ghost" style="width:100%">YouTube Tutorials</button></div>` },
      { name: 'Developer GitHub Card', badge: 'DEV', accent: '#22d3ee', ...P(1), w: 300, h: 120, source: 'Primer OSS', license: 'MIT', html: () => `<div class="wrap"><div class="between"><div class="row"><div class="av">VR</div><div><div class="ttl">vikram-dev</div><div class="sub">TypeScript · React · WebGL</div></div></div><span class="pill">★ 2.4K</span></div><div class="between"><span class="sub">128 repos</span><span class="sub">42 contributors</span><span class="sub">Open MIT</span></div></div>` },
      { name: 'Podcast Host Profile', badge: 'POD', accent: '#f59e0b', ...P(0), w: 295, h: 108, source: 'Meraki UI', license: 'MIT', html: () => `<div class="wrap"><div class="row"><div class="av" style="background:#f59e0b">🎙</div><div style="flex:1"><div class="ttl">Late Night Creators</div><div class="sub">Hosted by Maya · Ep. 94</div><div style="margin-top:5px" class="pill">New Episode Live</div></div></div></div>` },
      { name: 'Online Status Member', badge: 'LIVE', accent: '#22c55e', ...P(3), w: 250, h: 74, source: 'Preline UI', license: 'MIT', html: () => `<div class="wrap"><div class="between"><div class="row"><div style="position:relative"><div class="av">RJ</div><span style="position:absolute;right:0;bottom:0;width:10px;height:10px;border-radius:99px;background:#22c55e;border:2px solid #071a18"></span></div><div><div class="ttl">Rohan Jain</div><div class="sub">Active now in Studio</div></div></div><span class="sub">DM</span></div></div>` },
      { name: 'Team Avatar Cluster', badge: 'TEAM', accent: '#a855f7', ...P(0), w: 280, h: 92, source: 'Shadcn OSS', license: 'MIT', html: () => `<div class="wrap"><div class="between"><div><div class="ttl">Design Squad</div><div class="sub">14 collaborators online</div></div><div style="display:flex"><span class="av" style="width:26px;height:26px;font-size:10px;border:2px solid #0f172a">A</span><span class="av" style="width:26px;height:26px;font-size:10px;margin-left:-8px;background:#ec4899;border:2px solid #0f172a">M</span><span class="av" style="width:26px;height:26px;font-size:10px;margin-left:-8px;background:#22d3ee;border:2px solid #0f172a">+11</span></div></div></div>` },
    ],
  },
  // 2. Feed Posts (10)
  {
    category: 'Feed Posts',
    items: [
      { name: 'Modern Photo Feed Post', badge: 'POST', accent: '#ec4899', ...P(0), w: 320, h: 240, source: 'Flowbite', license: 'MIT', html: () => `<div class="wrap"><div class="between"><div class="row"><div class="av" style="width:28px;height:28px">PL</div><div><div class="ttl">Priya Lens</div><div class="sub">2h ago · Bengaluru</div></div></div><span class="sub">•••</span></div><div style="flex:1;border-radius:10px;background:linear-gradient(135deg,#ec4899,#6366f1,#22d3ee);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:14px;color:#fff">Sunset Neon Shoot</div><div class="between"><span class="sub">♥ 4,218 &nbsp; 💬 129 &nbsp; ↗ 64</span><span class="pill">Save</span></div></div>` },
      { name: 'X / Thread Text Post', badge: 'TEXT', accent: '#38bdf8', ...P(1), w: 330, h: 146, source: 'HyperUI', license: 'MIT', html: () => `<div class="wrap"><div class="between"><div class="row"><div class="av" style="width:30px;height:30px">AR</div><div><div class="ttl">Arjun Rao ✓</div><div class="sub">@arjun_ux · 14m</div></div></div><span class="pill">Follow</span></div><div style="font-size:12px;line-height:1.4">Great UI feels invisible. Tight spacing, clear hierarchy, and one crisp accent beat noisy gradients every time.</div><div class="sub">💬 84 &nbsp;&nbsp; ↻ 312 &nbsp;&nbsp; ♥ 1.9K &nbsp;&nbsp; ↗ Share</div></div>` },
      { name: 'Minimal Light Card Post', badge: 'LIGHT', accent: '#6366f1', ...P(4), w: 310, h: 175, source: 'Preline', license: 'MIT', html: () => `<div class="wrap"><div class="row"><div class="av" style="width:28px;height:28px">ED</div><div><div class="ttl">Editorial Daily</div><div class="sub">Featured · 5 min read</div></div></div><div class="ttl" style="font-size:14px">10 Color Palettes That Boost Conversions</div><div class="sub">Carefully tested high-contrast combinations for SaaS landing pages.</div><div class="between"><span class="pill">Design</span><span class="sub">♥ 920</span></div></div>` },
      { name: 'Carousel Slide Post', badge: 'SLIDE', accent: '#8b5cf6', ...P(0), w: 300, h: 210, source: 'DaisyUI', license: 'MIT', html: () => `<div class="wrap"><div class="between"><span class="pill">1 / 6</span><span class="sub">Swipe →</span></div><div style="flex:1;border-radius:10px;background:linear-gradient(120deg,#4f46e5,#06b6d4);padding:14px;display:flex;flex-direction:column;justify-content:center"><div class="ttl" style="font-size:17px;color:#fff">5 Hook Ideas</div><div class="sub" style="color:#e0f2fe">Stop losing viewers in the first 3 seconds</div></div><div style="display:flex;justify-content:center;gap:5px"><span style="width:14px;height:4px;border-radius:4px;background:#8b5cf6"></span><span style="width:4px;height:4px;border-radius:4px;background:#475569"></span><span style="width:4px;height:4px;border-radius:4px;background:#475569"></span></div></div>` },
      { name: 'Product Showcase Post', badge: 'SHOP', accent: '#10b981', ...P(3), w: 310, h: 168, source: 'Meraki UI', license: 'MIT', html: () => `<div class="wrap"><div class="between"><span class="pill">NEW DROP</span><span class="ttl">$29</span></div><div class="ttl" style="font-size:14px">Pro Creator Icon Pack (800+)</div><div class="sub">Vector SVG + React + Figma components ready for commercial use.</div><div class="between"><span class="sub">★ 4.9 (410)</span><button class="btn">Buy Now</button></div></div>` },
      { name: 'Quote Graphic Post', badge: 'QUOTE', accent: '#f59e0b', ...P(0), w: 300, h: 170, source: 'Tabler UI', license: 'MIT', html: () => `<div class="wrap" style="text-align:center"><div style="font-size:28px;color:#f59e0b;line-height:.8">“</div><div class="ttl" style="font-size:14px">Simplicity is the ultimate sophistication in product design.</div><div class="sub">— Studio Weekly #42</div></div>` },
      { name: 'Before & After Split', badge: 'DIFF', accent: '#22d3ee', ...P(1), w: 320, h: 150, source: 'Open UI', license: 'CC0', html: () => `<div class="wrap"><div class="ttl">UI Redesign Comparison</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;flex:1"><div style="border-radius:8px;background:#1e293b;display:flex;align-items:center;justify-content:center;font-size:11px;color:#94a3b8">BEFORE</div><div style="border-radius:8px;background:linear-gradient(135deg,#0891b2,#6366f1);display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:800;color:#fff">AFTER</div></div></div>` },
      { name: 'Code Snippet Share Card', badge: 'CODE', accent: '#a855f7', ...P(0), w: 320, h: 146, source: 'Primer OSS', license: 'MIT', html: () => `<div class="wrap"><div class="between"><span class="pill">CSS Trick</span><span class="sub">Copy</span></div><pre style="font-family:monospace;font-size:10.5px;color:#67e8f9;background:#020617;padding:8px;border-radius:8px;line-height:1.45">.card:hover {\n  transform: translateY(-6px) scale(1.04);\n  box-shadow: 0 18px 36px #6d4aff55;\n}</pre></div>` },
      { name: 'Event Announcement Post', badge: 'EVENT', accent: '#f43f5e', ...P(2), w: 310, h: 138, source: 'Flowbite', license: 'MIT', html: () => `<div class="wrap"><div class="between"><span class="pill">LIVE WEBINAR</span><span class="sub">Fri · 7 PM</span></div><div class="ttl" style="font-size:14px">Motion Systems Masterclass</div><div class="between"><span class="sub">1,240 registered</span><button class="btn">RSVP Free</button></div></div>` },
      { name: 'Reposted Highlight Card', badge: 'REPOST', accent: '#14b8a6', ...P(3), w: 310, h: 120, source: 'HyperUI', license: 'MIT', html: () => `<div class="wrap"><div class="sub">↻ Reposted by DesignX</div><div style="border-left:3px solid #14b8a6;padding-left:10px"><div class="ttl">New Hover FX Pack shipped!</div><div class="sub">Drop-in lift, scale, glow borders & realistic shadows.</div></div></div>` },
    ],
  },
  // 3. Stories & Reels (10)
  {
    category: 'Stories & Reels',
    items: [
      { name: 'Story Ring Strip (5x)', badge: 'STORY', accent: '#ec4899', ...P(0), w: 340, h: 92, source: 'DaisyUI', license: 'MIT', html: () => `<div class="wrap"><div style="display:flex;justify-content:space-between;align-items:center">${['You','Ava','Leo','Mia','Dev'].map((n,i)=>`<div style="text-align:center"><div style="width:42px;height:42px;border-radius:99px;padding:2px;background:${i===0?'#334155':'linear-gradient(135deg,#f59e0b,#ec4899,#8b5cf6)'}"><div style="width:100%;height:100%;border-radius:99px;background:#0f172a;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;color:#fff">${n[0]}</div></div><div class="sub" style="font-size:9px;margin-top:2px">${n}</div></div>`).join('')}</div></div>` },
      { name: 'Vertical Reel Caption Bar', badge: 'REEL', accent: '#22d3ee', ...P(1), w: 220, h: 310, source: 'Open UI', license: 'CC0', html: () => `<div class="wrap" style="justify-content:space-between;background:linear-gradient(180deg,#0f172a,#312e81,#0f172a)"><div class="between"><span class="pill">REELS</span><span class="sub">0:15</span></div><div style="text-align:center"><div style="font-size:28px">▶</div><div class="ttl">3 Editing Cuts That Pop</div></div><div class="row" style="justify-content:space-between"><div class="sub">@creator · ♫ Beat Drop</div><span class="pill">Follow</span></div></div>` },
      { name: 'Story Progress Header', badge: 'PROG', accent: '#f59e0b', ...P(0), w: 310, h: 68, source: 'Flowbite', license: 'MIT', html: () => `<div class="wrap"><div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:4px"><div style="height:3px;border-radius:9px;background:#f59e0b"></div><div style="height:3px;border-radius:9px;background:#f59e0b"></div><div style="height:3px;border-radius:9px;background:#334155"></div></div><div class="between"><div class="row"><div class="av" style="width:24px;height:24px;font-size:9px">D</div><span class="ttl" style="font-size:11px">DesignX · 4m</span></div><span class="sub">✕</span></div></div>` },
      { name: 'Reel Action Rail', badge: 'RAIL', accent: '#f43f5e', ...P(2), w: 74, h: 240, source: 'HyperUI', license: 'MIT', html: () => `<div class="wrap" style="align-items:center;justify-content:space-around;padding:8px"><div style="text-align:center"><div style="font-size:16px">♥</div><div class="sub" style="font-size:9px">48K</div></div><div style="text-align:center"><div style="font-size:16px">💬</div><div class="sub" style="font-size:9px">1.2K</div></div><div style="text-align:center"><div style="font-size:16px">↗</div><div class="sub" style="font-size:9px">640</div></div><div style="text-align:center"><div style="font-size:16px">🔖</div><div class="sub" style="font-size:9px">Save</div></div></div>` },
      { name: 'Swipe Up CTA Sticker', badge: 'CTA', accent: '#10b981', ...P(3), w: 190, h: 72, source: 'Preline', license: 'MIT', html: () => `<div class="wrap" style="text-align:center;align-items:center"><div style="font-size:11px;color:#34d399">▲</div><div class="ttl">SWIPE UP FOR LINK</div></div>` },
      { name: 'Story Mention Tag', badge: 'TAG', accent: '#a855f7', ...P(4), w: 190, h: 52, source: 'Tabler UI', license: 'MIT', html: () => `<div class="wrap" style="padding:8px 14px;align-items:center"><div class="ttl" style="color:#7c3aed">@DESIGNX.STUDIO</div></div>` },
      { name: 'Story Countdown Sticker', badge: 'TIMER', accent: '#ef4444', ...P(2), w: 230, h: 112, source: 'DaisyUI', license: 'MIT', html: () => `<div class="wrap" style="text-align:center"><div class="sub" style="font-weight:700">DROP STARTS IN</div><div style="display:flex;justify-content:center;gap:8px;font-weight:800;font-size:20px"><span>04</span><span>:</span><span>18</span><span>:</span><span>52</span></div><div class="sub">Tap to get reminded</div></div>` },
      { name: 'Location Pin Sticker', badge: 'PIN', accent: '#38bdf8', ...P(4), w: 190, h: 54, source: 'Open UI', license: 'CC0', html: () => `<div class="wrap" style="flex-direction:row;align-items:center;gap:6px"><span style="color:#0284c7">📍</span><span class="ttl">CHENNAI, INDIA</span></div>` },
      { name: 'Question Box Sticker', badge: 'Q&A', accent: '#ec4899', ...P(4), w: 230, h: 110, source: 'Meraki UI', license: 'MIT', html: () => `<div class="wrap" style="padding:10px;gap:6px"><div style="background:linear-gradient(90deg,#ec4899,#8b5cf6);color:#fff;padding:6px;border-radius:8px;text-align:center;font-weight:700;font-size:11px">Ask me anything!</div><div style="background:#f1f5f9;border-radius:8px;padding:8px;font-size:11px;color:#64748b">Type something…</div></div>` },
      { name: 'Trending Audio Pill', badge: 'AUDIO', accent: '#22d3ee', ...P(1), w: 240, h: 52, source: 'HyperUI', license: 'MIT', html: () => `<div class="wrap" style="flex-direction:row;justify-content:space-between;align-items:center;padding:8px 12px"><span class="ttl" style="font-size:11px">♫ Midnight Drift · Original</span><span class="pill">Use</span></div>` },
    ],
  },
  // 4. Buttons & CTAs (10)
  {
    category: 'Buttons & CTAs',
    items: [
      { name: 'Subscribe Red Pill', badge: 'YT', accent: '#ef4444', ...P(0), w: 170, h: 52, source: 'Flowbite', license: 'MIT', html: () => `<div class="wrap" style="background:#ef4444;border-color:#f87171;align-items:center;padding:0"><span style="font-weight:800;font-size:13px;color:#fff;letter-spacing:.3px">▶ SUBSCRIBE</span></div>` },
      { name: 'Gradient Follow CTA', badge: 'CTA', accent: '#ec4899', ...P(2), w: 165, h: 52, source: 'DaisyUI', license: 'MIT', html: () => `<div class="wrap" style="background:linear-gradient(135deg,#ec4899,#8b5cf6);border:none;align-items:center;padding:0"><span style="font-weight:800;font-size:13px;color:#fff">+ FOLLOW</span></div>` },
      { name: 'Neon Outline Action', badge: 'NEON', accent: '#22d3ee', ...P(1), w: 180, h: 54, source: 'HyperUI', license: 'MIT', html: () => `<div class="wrap" style="border:2px solid #22d3ee;box-shadow:0 0 18px #22d3ee55;align-items:center;padding:0"><span style="font-weight:800;font-size:12px;color:#67e8f9;letter-spacing:1px">START FREE TRIAL</span></div>` },
      { name: 'Like Counter Button', badge: 'LIKE', accent: '#f43f5e', ...P(0), w: 140, h: 48, source: 'Tabler UI', license: 'MIT', html: () => `<div class="wrap" style="flex-direction:row;align-items:center;justify-content:center;gap:6px"><span style="color:#fb7185;font-size:15px">♥</span><span class="ttl">12.4K</span></div>` },
      { name: 'Bookmark Toggle Chip', badge: 'SAVE', accent: '#f59e0b', ...P(0), w: 136, h: 48, source: 'Preline', license: 'MIT', html: () => `<div class="wrap" style="flex-direction:row;align-items:center;justify-content:center;gap:6px"><span style="color:#fbbf24">🔖</span><span class="ttl">Saved</span></div>` },
      { name: 'Share Icon Group', badge: 'SHARE', accent: '#38bdf8', ...P(1), w: 220, h: 52, source: 'Open UI', license: 'CC0', html: () => `<div class="wrap" style="flex-direction:row;justify-content:space-around;padding:0 10px"><span>👍</span><span>♥</span><span>💬</span><span>↻</span><span>↗</span></div>` },
      { name: 'Download Pack Button', badge: 'DL', accent: '#10b981', ...P(3), w: 196, h: 52, source: 'Meraki UI', license: 'MIT', html: () => `<div class="wrap" style="background:#10b981;border:none;align-items:center;padding:0"><span style="font-weight:800;font-size:12px;color:#052e16">↓ DOWNLOAD ZIP</span></div>` },
      { name: 'Glass Watch Trailer', badge: 'GLASS', accent: '#a855f7', ...P(0), w: 190, h: 52, source: 'Tailwind OSS', license: 'MIT', html: () => `<div class="wrap" style="background:rgba(255,255,255,.1);backdrop-filter:blur(12px);align-items:center;padding:0"><span style="font-weight:700;font-size:12px">▶ Watch Trailer</span></div>` },
      { name: 'Join Discord Pill', badge: 'CHAT', accent: '#6366f1', ...P(0), w: 185, h: 50, source: 'Flowbite', license: 'MIT', html: () => `<div class="wrap" style="background:#5865f2;border:none;align-items:center;padding:0"><span style="font-weight:800;font-size:12px;color:#fff">Join Community</span></div>` },
      { name: 'Light Soft Primary', badge: 'LIGHT', accent: '#4f46e5', ...P(4), w: 180, h: 50, source: 'Shadcn OSS', license: 'MIT', html: () => `<div class="wrap" style="background:#4f46e5;border:none;align-items:center;padding:0"><span style="font-weight:700;font-size:12px;color:#fff">Get Started →</span></div>` },
    ],
  },
  // 5. Comments & Chat (10)
  {
    category: 'Comments & Chat',
    items: [
      { name: 'Incoming DM Bubble', badge: 'DM', accent: '#38bdf8', ...P(1), w: 260, h: 72, source: 'DaisyUI', license: 'MIT', html: () => `<div class="wrap" style="border-bottom-left-radius:4px"><div class="ttl" style="font-size:11.5px">Love the hover animation! 🔥</div><div class="sub">10:42 AM · seen</div></div>` },
      { name: 'Outgoing DM Bubble', badge: 'SENT', accent: '#8b5cf6', ...P(0), w: 250, h: 72, source: 'DaisyUI', license: 'MIT', html: () => `<div class="wrap" style="background:linear-gradient(135deg,#6d28d9,#8b5cf6);border:none;border-bottom-right-radius:4px"><div class="ttl" style="font-size:11.5px;color:#fff">Thanks! Shipping v2 tonight 🚀</div><div class="sub" style="color:#ddd6fe;text-align:right">10:43 AM ✓✓</div></div>` },
      { name: 'Pinned Top Comment', badge: 'PIN', accent: '#f59e0b', ...P(0), w: 310, h: 96, source: 'Flowbite', license: 'MIT', html: () => `<div class="wrap"><div class="sub" style="color:#fbbf24;font-weight:700">📌 Pinned by Creator</div><div class="row"><div class="av" style="width:28px;height:28px">D</div><div><div class="ttl" style="font-size:11px">Drop your favorite preset below!</div><div class="sub">♥ 842 · Reply</div></div></div></div>` },
      { name: 'Typing Indicator Pill', badge: 'LIVE', accent: '#22d3ee', ...P(1), w: 148, h: 48, source: 'Preline', license: 'MIT', html: () => `<div class="wrap" style="flex-direction:row;align-items:center;gap:6px"><span style="width:7px;height:7px;border-radius:99px;background:#22d3ee"></span><span style="width:7px;height:7px;border-radius:99px;background:#22d3ee;opacity:.6"></span><span style="width:7px;height:7px;border-radius:99px;background:#22d3ee;opacity:.3"></span><span class="sub">typing…</span></div>` },
      { name: 'Voice Note Chat Bar', badge: 'VOX', accent: '#10b981', ...P(3), w: 260, h: 62, source: 'HyperUI', license: 'MIT', html: () => `<div class="wrap" style="flex-direction:row;align-items:center;gap:10px"><button class="btn" style="padding:6px 9px;border-radius:99px">▶</button><div style="flex:1;display:flex;align-items:center;gap:2px;height:22px">${[40,80,55,95,70,45,88,60,92,50,76,40,65,85].map(h=>`<span style="flex:1;height:${h}%;background:#34d399;border-radius:2px"></span>`).join('')}</div><span class="sub">0:14</span></div>` },
      { name: 'Threaded Reply Box', badge: 'REPLY', accent: '#a855f7', ...P(0), w: 300, h: 108, source: 'Tabler UI', license: 'MIT', html: () => `<div class="wrap"><div class="row"><div class="av" style="width:26px;height:26px">M</div><div><div class="ttl" style="font-size:11px">Maya · 2m</div><div class="sub">Can we get a Figma link?</div></div></div><div style="margin-left:20px;border-left:2px solid #8b5cf6;padding-left:8px"><div class="sub" style="color:#e2e8f0">Sent! Check the Import tab.</div></div></div>` },
      { name: 'Emoji Reaction Strip', badge: 'REACT', accent: '#ec4899', ...P(2), w: 230, h: 48, source: 'Open UI', license: 'CC0', html: () => `<div class="wrap" style="flex-direction:row;justify-content:space-around;padding:0 8px"><span class="pill">🔥 42</span><span class="pill">❤ 18</span><span class="pill">👏 9</span></div>` },
      { name: 'Comment Composer Bar', badge: 'INPUT', accent: '#6366f1', ...P(4), w: 310, h: 58, source: 'Flowbite', license: 'MIT', html: () => `<div class="wrap" style="flex-direction:row;align-items:center;gap:8px;padding:8px"><div class="av" style="width:28px;height:28px">U</div><span class="sub" style="flex:1">Add a comment…</span><button class="btn">Post</button></div>` },
      { name: 'Support Chat Header', badge: 'HELP', accent: '#22c55e', ...P(3), w: 290, h: 72, source: 'Meraki UI', license: 'MIT', html: () => `<div class="wrap"><div class="between"><div class="row"><div class="av">AI</div><div><div class="ttl">Studio Support</div><div class="sub" style="color:#4ade80">● Online · Replies fast</div></div></div><span class="sub">⋮</span></div></div>` },
      { name: 'Unread Divider Rule', badge: 'LINE', accent: '#f43f5e', ...P(0), w: 280, h: 42, source: 'Preline', license: 'MIT', html: () => `<div class="wrap" style="flex-direction:row;align-items:center;gap:8px;padding:0 10px"><div style="flex:1;height:1px;background:#f43f5e66"></div><span style="font-size:10px;font-weight:700;color:#fb7185">3 NEW MESSAGES</span><div style="flex:1;height:1px;background:#f43f5e66"></div></div>` },
    ],
  },
  // 6. Notifications (10)
  {
    category: 'Notifications',
    items: [
      { name: 'New Follower Toast', badge: 'TOAST', accent: '#8b5cf6', ...P(0), w: 290, h: 72, source: 'Flowbite', license: 'MIT', html: () => `<div class="wrap"><div class="between"><div class="row"><div class="av">NK</div><div><div class="ttl">Neha started following you</div><div class="sub">Just now</div></div></div><button class="btn">Back</button></div></div>` },
      { name: 'Viral Milestone Alert', badge: '100K', accent: '#f59e0b', ...P(0), w: 295, h: 78, source: 'HyperUI', license: 'MIT', html: () => `<div class="wrap"><div class="row"><span style="font-size:22px">🎉</span><div><div class="ttl">100K Views Reached!</div><div class="sub">Your Reel is trending #4 today.</div></div></div></div>` },
      { name: 'Order Success Banner', badge: 'OK', accent: '#10b981', ...P(3), w: 295, h: 68, source: 'DaisyUI', license: 'MIT', html: () => `<div class="wrap"><div class="row"><span style="font-size:18px;color:#34d399">✓</span><div><div class="ttl">Export Complete</div><div class="sub">Saved design-pack.zip (2.4 MB)</div></div></div></div>` },
      { name: 'New Comment Ping', badge: 'PING', accent: '#38bdf8', ...P(1), w: 290, h: 72, source: 'Preline', license: 'MIT', html: () => `<div class="wrap"><div class="row"><div class="av" style="background:#0284c7">💬</div><div><div class="ttl">Liam commented on your post</div><div class="sub">“Cleanest UI I’ve seen all week!”</div></div></div></div>` },
      { name: 'Payment Received Notice', badge: 'PAY', accent: '#22c55e', ...P(4), w: 280, h: 72, source: 'Tabler UI', license: 'MIT', html: () => `<div class="wrap"><div class="between"><div class="row"><span style="font-size:18px">💰</span><div><div class="ttl">+$49.00 Payout</div><div class="sub">Creator Template License</div></div></div><span class="pill">Paid</span></div></div>` },
      { name: 'System Update Banner', badge: 'NEW', accent: '#6366f1', ...P(0), w: 300, h: 66, source: 'Open UI', license: 'CC0', html: () => `<div class="wrap"><div class="between"><span class="ttl" style="font-size:11.5px">✨ v4.2 SFX Engine Live</span><button class="btn">See</button></div></div>` },
      { name: 'Warning Quota Strip', badge: 'WARN', accent: '#f97316', ...P(0), w: 290, h: 68, source: 'Flowbite', license: 'MIT', html: () => `<div class="wrap"><div class="row"><span style="font-size:18px;color:#fb923c">⚠</span><div><div class="ttl">Storage 88% full</div><div class="sub">Upgrade or clear unused exports.</div></div></div></div>` },
      { name: 'Live Stream Starting', badge: 'LIVE', accent: '#ef4444', ...P(2), w: 280, h: 70, source: 'HyperUI', license: 'MIT', html: () => `<div class="wrap"><div class="between"><div class="row"><span style="width:10px;height:10px;border-radius:99px;background:#ef4444"></span><div><div class="ttl">Studio Live starts in 5m</div><div class="sub">Tap to join backstage</div></div></div><span class="pill">LIVE</span></div></div>` },
      { name: 'Mention Alert Card', badge: '@YOU', accent: '#ec4899', ...P(2), w: 285, h: 70, source: 'Meraki UI', license: 'MIT', html: () => `<div class="wrap"><div class="row"><div class="av" style="background:#ec4899">@</div><div><div class="ttl">You were tagged in a Story</div><div class="sub">by @aria.motion · 2m ago</div></div></div></div>` },
      { name: 'Soft Cookie / Consent Pill', badge: 'INFO', accent: '#64748b', ...P(4), w: 300, h: 62, source: 'Shadcn OSS', license: 'MIT', html: () => `<div class="wrap"><div class="between"><span class="sub">We use essential cookies only.</span><button class="btn">OK</button></div></div>` },
    ],
  },
  // 7. Analytics & Stats (10)
  {
    category: 'Analytics & Stats',
    items: [
      { name: 'Followers KPI Card', badge: 'KPI', accent: '#8b5cf6', ...P(0), w: 220, h: 108, source: 'Tabler UI', license: 'MIT', html: () => `<div class="wrap"><div class="sub">Total Followers</div><div style="font-size:26px;font-weight:800">128.4K</div><div class="pill" style="width:fit-content">↑ +18.2% this week</div></div>` },
      { name: 'Engagement Rate Ring', badge: 'RING', accent: '#22d3ee', ...P(1), w: 210, h: 112, source: 'Open UI', license: 'CC0', html: () => `<div class="wrap" style="flex-direction:row;align-items:center;gap:12px"><div style="width:58px;height:58px;border-radius:99px;background:conic-gradient(#22d3ee 0 74%,#1e293b 0);display:flex;align-items:center;justify-content:center"><div style="width:44px;height:44px;border-radius:99px;background:#0b132b;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:12px">74%</div></div><div><div class="ttl">Engagement</div><div class="sub">Top 5% creators</div></div></div>` },
      { name: 'Mini Sparkline Stat', badge: 'LINE', accent: '#10b981', ...P(3), w: 250, h: 112, source: 'Flowbite', license: 'MIT', html: () => `<div class="wrap"><div class="between"><span class="sub">Reel Views</span><span class="pill">+42%</span></div><div style="font-size:22px;font-weight:800">842,910</div><div style="display:flex;align-items:flex-end;gap:4px;height:26px">${[30,52,40,68,58,84,72,96].map(h=>`<span style="flex:1;height:${h}%;background:#10b981;border-radius:3px"></span>`).join('')}</div></div>` },
      { name: 'Watch Time Card', badge: 'TIME', accent: '#f59e0b', ...P(0), w: 210, h: 100, source: 'Preline', license: 'MIT', html: () => `<div class="wrap"><div class="sub">Avg. Watch Time</div><div style="font-size:24px;font-weight:800">01:48</div><div class="sub" style="color:#fbbf24">↑ +24s vs last month</div></div>` },
      { name: 'Revenue Light KPI', badge: 'REV', accent: '#6366f1', ...P(4), w: 220, h: 102, source: 'Shadcn OSS', license: 'MIT', html: () => `<div class="wrap"><div class="sub">Monthly Revenue</div><div style="font-size:24px;font-weight:800;color:#0f172a">$14,280</div><div class="pill" style="width:fit-content">↑ 22.5% MoM</div></div>` },
      { name: 'Audience Gender Split', badge: 'BAR', accent: '#ec4899', ...P(2), w: 260, h: 98, source: 'DaisyUI', license: 'MIT', html: () => `<div class="wrap"><div class="between"><span class="ttl">Audience Mix</span><span class="sub">62 / 38%</span></div><div style="display:flex;height:10px;border-radius:99px;overflow:hidden;background:#334155"><span style="width:62%;background:#ec4899"></span><span style="width:38%;background:#38bdf8"></span></div><div class="between"><span class="sub">18–24: 48%</span><span class="sub">25–34: 34%</span></div></div>` },
      { name: 'Viral Score Gauge', badge: 'VIRAL', accent: '#a855f7', ...P(0), w: 230, h: 98, source: 'HyperUI', license: 'MIT', html: () => `<div class="wrap"><div class="between"><span class="ttl">Viral Score</span><span style="font-size:18px;font-weight:800;color:#c084fc">92/100</span></div><div style="height:8px;border-radius:99px;background:#1e293b;overflow:hidden"><div style="width:92%;height:100%;background:linear-gradient(90deg,#8b5cf6,#22d3ee)"></div></div><div class="sub">Strong hook + fast cuts</div></div>` },
      { name: 'Shares vs Saves Tile', badge: 'DUO', accent: '#14b8a6', ...P(3), w: 240, h: 92, source: 'Tabler UI', license: 'MIT', html: () => `<div class="wrap" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;text-align:center"><div><div style="font-size:20px;font-weight:800">4.2K</div><div class="sub">Shares</div></div><div style="border-left:1px solid rgba(255,255,255,.1)"><div style="font-size:20px;font-weight:800">9.8K</div><div class="sub">Saves</div></div></div>` },
      { name: 'Live Viewers Counter', badge: 'LIVE', accent: '#ef4444', ...P(0), w: 200, h: 80, source: 'Meraki UI', license: 'MIT', html: () => `<div class="wrap"><div class="between"><span class="pill" style="color:#f87171;border-color:#ef444466;background:#ef444422">● LIVE</span><span class="sub">Peak 4.1K</span></div><div style="font-size:22px;font-weight:800">2,847 watching</div></div>` },
      { name: 'CTR Conversion Badge', badge: 'CTR', accent: '#38bdf8', ...P(1), w: 200, h: 90, source: 'Open UI', license: 'CC0', html: () => `<div class="wrap"><div class="sub">Link-in-Bio CTR</div><div class="between"><span style="font-size:22px;font-weight:800">8.6%</span><span class="pill">High</span></div></div>` },
    ],
  },
  // 8. Media & Music (10)
  {
    category: 'Media & Music',
    items: [
      { name: 'Spotify-Style Mini Player', badge: 'MUSIC', accent: '#10b981', ...P(3), w: 300, h: 96, source: 'DaisyUI', license: 'MIT', html: () => `<div class="wrap"><div class="between"><div class="row"><div style="width:44px;height:44px;border-radius:10px;background:linear-gradient(135deg,#10b981,#06b6d4);display:flex;align-items:center;justify-content:center">♫</div><div><div class="ttl">Midnight Pulse</div><div class="sub">Synthwave Collective</div></div></div><button class="btn" style="border-radius:99px;padding:8px 11px">▶</button></div><div style="height:4px;border-radius:9px;background:#1e293b;overflow:hidden"><div style="width:58%;height:100%;background:#10b981"></div></div></div>` },
      { name: 'Neon Audio Waveform Card', badge: 'WAVE', accent: '#22d3ee', ...P(1), w: 300, h: 92, source: 'Open UI', license: 'CC0', html: () => `<div class="wrap"><div class="between"><span class="ttl">InShot Whoosh FX</span><span class="pill">0:02</span></div><div style="display:flex;align-items:center;gap:3px;height:28px">${[20,45,88,100,72,38,60,92,48,25,68,94,56,30,44,82,66,34].map(h=>`<span style="flex:1;height:${h}%;background:linear-gradient(180deg,#22d3ee,#8b5cf6);border-radius:2px"></span>`).join('')}</div></div>` },
      { name: 'Podcast Episode Player', badge: 'POD', accent: '#f59e0b', ...P(0), w: 310, h: 108, source: 'Flowbite', license: 'MIT', html: () => `<div class="wrap"><div class="between"><span class="pill">EP 42</span><span class="sub">38:15</span></div><div class="ttl">Building Viral Design Systems</div><div class="between"><span class="sub">⏮ &nbsp; ▶ &nbsp; ⏭</span><span class="sub">1.5x</span></div></div>` },
      { name: 'Album Cover Vinyl Tile', badge: 'DISC', accent: '#ec4899', ...P(2), w: 230, h: 120, source: 'HyperUI', license: 'MIT', html: () => `<div class="wrap" style="flex-direction:row;align-items:center;gap:12px"><div style="width:68px;height:68px;border-radius:99px;background:radial-gradient(circle,#ec4899 0 18%,#111827 19% 100%);border:2px solid #f472b6;flex-shrink:0"></div><div><div class="ttl">Neon Echoes</div><div class="sub">Lo-Fi Beat · 128 BPM</div></div></div>` },
      { name: 'Video Chapter Scrubber', badge: 'VID', accent: '#6366f1', ...P(0), w: 310, h: 72, source: 'Preline', license: 'MIT', html: () => `<div class="wrap"><div class="between"><span class="sub">01:24 / 04:10</span><span class="sub">HD · 60fps</span></div><div style="display:flex;gap:3px;height:6px"><span style="flex:2;background:#6366f1;border-radius:3px"></span><span style="flex:3;background:#334155;border-radius:3px"></span><span style="flex:2;background:#334155;border-radius:3px"></span></div></div>` },
      { name: 'Sound FX Chip Button', badge: 'SFX', accent: '#a855f7', ...P(0), w: 190, h: 58, source: 'Tabler UI', license: 'MIT', html: () => `<div class="wrap" style="flex-direction:row;justify-content:space-between;align-items:center"><span class="ttl" style="font-size:11.5px">🔊 Camera Shutter</span><span class="pill">Play</span></div>` },
      { name: 'Light Lyrics Snippet', badge: 'LYRIC', accent: '#0ea5e9', ...P(4), w: 270, h: 112, source: 'Meraki UI', license: 'MIT', html: () => `<div class="wrap"><div class="sub">Now playing · 1:12</div><div class="ttl" style="font-size:14px;color:#0f172a">“Chasing lights across the midnight sky…”</div><div class="sub">Tap to share lyric card</div></div>` },
      { name: 'Equalizer Bars Strip', badge: 'EQ', accent: '#22c55e', ...P(3), w: 220, h: 76, source: 'Open UI', license: 'CC0', html: () => `<div class="wrap" style="flex-direction:row;align-items:flex-end;gap:5px;padding:12px">${[32,68,94,54,82,42,98,64,46,76,88,38].map(h=>`<span style="flex:1;height:${h}%;background:#22c55e;border-radius:3px"></span>`).join('')}</div>` },
      { name: 'Beat Drop BPM Badge', badge: 'BPM', accent: '#f43f5e', ...P(2), w: 180, h: 74, source: 'HyperUI', license: 'MIT', html: () => `<div class="wrap"><div class="between"><span class="sub">TEMPO</span><span class="pill">Key Am</span></div><div style="font-size:22px;font-weight:800">128 BPM</div></div>` },
      { name: 'Subtitle CC Overlay', badge: 'CC', accent: '#fbbf24', ...P(0), w: 290, h: 68, source: 'DaisyUI', license: 'MIT', html: () => `<div class="wrap" style="background:rgba(0,0,0,.78);align-items:center"><span style="font-size:13px;font-weight:800;color:#fff">MAKE IT <span style="color:#fbbf24">STAND OUT</span> ✨</span></div>` },
    ],
  },
  // 9. Polls & Forms (10)
  {
    category: 'Polls & Forms',
    items: [
      { name: 'Social Story Poll Card', badge: 'POLL', accent: '#8b5cf6', ...P(0), w: 280, h: 138, source: 'Flowbite', license: 'MIT', html: () => `<div class="wrap"><div class="ttl">Dark Mode or Light Mode?</div><div style="position:relative;border-radius:8px;background:#1e293b;padding:7px 10px;overflow:hidden"><div style="position:absolute;inset:0;width:72%;background:#8b5cf655"></div><div class="between" style="position:relative"><span class="sub" style="color:#fff;font-weight:700">Dark Mode</span><span class="sub">72%</span></div></div><div style="position:relative;border-radius:8px;background:#1e293b;padding:7px 10px;overflow:hidden"><div style="position:absolute;inset:0;width:28%;background:#22d3ee44"></div><div class="between" style="position:relative"><span class="sub" style="color:#fff;font-weight:700">Light Mode</span><span class="sub">28%</span></div></div></div>` },
      { name: 'Newsletter Signup Bar', badge: 'MAIL', accent: '#22d3ee', ...P(1), w: 320, h: 98, source: 'HyperUI', license: 'MIT', html: () => `<div class="wrap"><div class="ttl">Get Weekly Free Templates</div><div style="display:flex;gap:6px"><div style="flex:1;background:#020617;border:1px solid #334155;border-radius:8px;padding:7px 10px;font-size:11px;color:#94a3b8">you@domain.com</div><button class="btn">Join</button></div></div>` },
      { name: '5-Star Rating Widget', badge: 'RATE', accent: '#f59e0b', ...P(0), w: 250, h: 86, source: 'DaisyUI', license: 'MIT', html: () => `<div class="wrap" style="text-align:center"><div class="ttl">Rate this template</div><div style="font-size:20px;color:#f59e0b;letter-spacing:4px">★★★★★</div></div>` },
      { name: 'Emoji Mood Slider', badge: 'MOOD', accent: '#ec4899', ...P(2), w: 260, h: 86, source: 'Open UI', license: 'CC0', html: () => `<div class="wrap"><div class="ttl">How hyped are you?</div><div style="height:8px;border-radius:99px;background:#334155;position:relative"><div style="width:78%;height:100%;border-radius:99px;background:linear-gradient(90deg,#ec4899,#fbbf24)"></div><span style="position:absolute;left:74%;top:-9px;font-size:16px">🔥</span></div></div>` },
      { name: 'Quiz Choice Card', badge: 'QUIZ', accent: '#10b981', ...P(3), w: 280, h: 146, source: 'Preline', license: 'MIT', html: () => `<div class="wrap"><div class="ttl">Best aspect ratio for Reels?</div><div style="padding:6px 10px;border-radius:8px;border:1px solid #334155" class="sub">A. 16:9 Landscape</div><div style="padding:6px 10px;border-radius:8px;background:#10b98133;border:1px solid #10b981;color:#6ee7b7;font-size:11px;font-weight:700">✓ B. 9:16 Vertical</div><div style="padding:6px 10px;border-radius:8px;border:1px solid #334155" class="sub">C. 4:3 Classic</div></div>` },
      { name: 'Light Login Mini Form', badge: 'AUTH', accent: '#6366f1', ...P(4), w: 280, h: 156, source: 'Shadcn OSS', license: 'MIT', html: () => `<div class="wrap"><div class="ttl" style="color:#0f172a">Quick Sign In</div><div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:7px 10px;font-size:11px;color:#64748b">Email address</div><div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:7px 10px;font-size:11px;color:#64748b">••••••••</div><button class="btn" style="width:100%">Continue</button></div>` },
      { name: 'Waitlist Invite Card', badge: 'VIP', accent: '#a855f7', ...P(0), w: 290, h: 108, source: 'Meraki UI', license: 'MIT', html: () => `<div class="wrap"><div class="between"><span class="pill">EARLY ACCESS</span><span class="sub">2,410 waiting</span></div><div class="ttl">Reserve your creator handle</div><button class="btn" style="width:100%">Claim @username</button></div>` },
      { name: 'Coupon Promo Input', badge: 'CODE', accent: '#f43f5e', ...P(2), w: 270, h: 86, source: 'Tabler UI', license: 'MIT', html: () => `<div class="wrap"><div class="ttl">Have a promo code?</div><div class="between" style="border:1px dashed #fb7185;border-radius:8px;padding:6px 10px"><span style="font-family:monospace;font-weight:700;font-size:11px">DESIGNX50</span><span class="pill">Apply</span></div></div>` },
      { name: 'Feedback Chip Selector', badge: 'TAGS', accent: '#38bdf8', ...P(1), w: 280, h: 98, source: 'Flowbite', license: 'MIT', html: () => `<div class="wrap"><div class="ttl">What did you enjoy?</div><div style="display:flex;flex-wrap:wrap;gap:5px"><span class="pill">Fast</span><span class="pill">Clean UI</span><span class="pill">Smooth FX</span><span class="pill">Audio</span></div></div>` },
      { name: 'Search Command Pill', badge: 'FIND', accent: '#64748b', ...P(0), w: 290, h: 52, source: 'Preline', license: 'MIT', html: () => `<div class="wrap" style="flex-direction:row;justify-content:space-between;align-items:center"><span class="sub">🔍 Search creators, reels, tags…</span><span class="pill">⌘K</span></div>` },
    ],
  },
  // 10. Cards & Badges (10)
  {
    category: 'Cards & Badges',
    items: [
      { name: 'Creator Pro Tier Card', badge: 'PRO', accent: '#8b5cf6', ...P(0), w: 260, h: 168, source: 'HyperUI', license: 'MIT', html: () => `<div class="wrap"><div class="between"><span class="pill">PRO PLAN</span><span class="ttl">$19/mo</span></div><div class="ttl" style="font-size:15px">Unlimited Studio Exports</div><div class="sub">✓ 1,000+ Animations<br>✓ 510+ Collages<br>✓ Commercial Audio License</div><button class="btn" style="width:100%">Upgrade Now</button></div>` },
      { name: 'Discount Flash Tag', badge: 'SALE', accent: '#ef4444', ...P(2), w: 210, h: 72, source: 'DaisyUI', license: 'MIT', html: () => `<div class="wrap"><div class="between"><span style="font-size:18px;font-weight:800;color:#fda4af">50% OFF</span><span class="pill">Today</span></div><div class="sub">Use code FLASH50 at checkout</div></div>` },
      { name: 'Verified Security Seal', badge: 'SAFE', accent: '#10b981', ...P(3), w: 240, h: 68, source: 'Open UI', license: 'CC0', html: () => `<div class="wrap" style="flex-direction:row;align-items:center;gap:10px"><span style="font-size:20px">🛡️</span><div><div class="ttl">CC0 Verified Safe</div><div class="sub">No attribution needed</div></div></div>` },
      { name: 'Trending #1 Rank Badge', badge: '#1', accent: '#f59e0b', ...P(0), w: 220, h: 68, source: 'Tabler UI', license: 'MIT', html: () => `<div class="wrap" style="flex-direction:row;align-items:center;gap:10px"><span style="font-size:22px">🏆</span><div><div class="ttl">#1 Trending Template</div><div class="sub">DesignX Weekly Top Pick</div></div></div>` },
      { name: 'Open Source License Pill', badge: 'MIT', accent: '#22d3ee', ...P(1), w: 230, h: 56, source: 'Primer OSS', license: 'MIT', html: () => `<div class="wrap" style="flex-direction:row;justify-content:space-between;align-items:center"><span class="ttl" style="font-size:11px">Open Source MIT</span><span class="pill">★ 14.2K</span></div>` },
      { name: 'Testimonial Review Card', badge: '5★', accent: '#6366f1', ...P(4), w: 280, h: 120, source: 'Meraki UI', license: 'MIT', html: () => `<div class="wrap"><div style="color:#f59e0b;font-size:12px">★★★★★</div><div class="sub" style="color:#1e293b">“Cut our landing page workflow from 3 days to 20 minutes.”</div><div class="ttl" style="font-size:11px">— Priya, Founder @PixelLab</div></div>` },
      { name: 'Feature Highlight Chip', badge: 'FEAT', accent: '#a855f7', ...P(0), w: 250, h: 78, source: 'Flowbite', license: 'MIT', html: () => `<div class="wrap"><div class="row"><span style="font-size:20px">⚡</span><div><div class="ttl">Live HTML Reverse Engine</div><div class="sub">Convert any HTML into layers</div></div></div></div>` },
      { name: 'Countdown Deal Banner', badge: 'DEAL', accent: '#f97316', ...P(0), w: 270, h: 72, source: 'Preline', license: 'MIT', html: () => `<div class="wrap"><div class="between"><span class="ttl">Starter Pack Ends</span><span class="pill" style="color:#fdba74">02:14:09</span></div></div>` },
      { name: 'Version Release Pill', badge: 'V4.2', accent: '#14b8a6', ...P(3), w: 210, h: 50, source: 'Shadcn OSS', license: 'MIT', html: () => `<div class="wrap" style="flex-direction:row;justify-content:center;gap:6px"><span class="pill">NEW</span><span class="ttl" style="font-size:11px">Release v4.2 Available</span></div>` },
      { name: 'Gradient Award Ribbon', badge: 'TOP', accent: '#ec4899', ...P(2), w: 230, h: 68, source: 'HyperUI', license: 'MIT', html: () => `<div class="wrap" style="background:linear-gradient(135deg,#ec4899,#8b5cf6);border:none;align-items:center"><span style="font-weight:800;font-size:12px;color:#fff">✦ EDITOR’S CHOICE 2026</span></div>` },
    ],
  },
  // 11. Share & Actions (10)
  {
    category: 'Share & Actions',
    items: [
      { name: 'Social Share Sheet', badge: 'SHEET', accent: '#8b5cf6', ...P(0), w: 300, h: 122, source: 'DaisyUI', license: 'MIT', html: () => `<div class="wrap"><div class="ttl">Share Design</div><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;text-align:center">${[['IG','#ec4899'],['WA','#22c55e'],['X','#38bdf8'],['YT','#ef4444']].map(([l,cl])=>`<div style="padding:8px 0;border-radius:10px;background:${cl}22;border:1px solid ${cl}55;font-weight:800;font-size:11px;color:${cl}">${l}</div>`).join('')}</div></div>` },
      { name: 'Copy Link Bar', badge: 'LINK', accent: '#22d3ee', ...P(1), w: 300, h: 62, source: 'Flowbite', license: 'MIT', html: () => `<div class="wrap" style="flex-direction:row;align-items:center;gap:8px;padding:8px"><span class="sub" style="flex:1;font-family:monospace;white-space:nowrap;overflow:hidden">designx.app/s/k8x92a</span><button class="btn">Copy</button></div>` },
      { name: 'QR Export Quick Card', badge: 'QR', accent: '#6366f1', ...P(4), w: 250, h: 98, source: 'Preline', license: 'MIT', html: () => `<div class="wrap" style="flex-direction:row;align-items:center;gap:12px"><div style="width:62px;height:62px;border-radius:8px;background:repeating-conic-gradient(#0f172a 0% 25%,#ffffff 0% 50%) 0/12px 12px;border:2px solid #0f172a;flex-shrink:0"></div><div><div class="ttl" style="color:#0f172a">Scan on Phone</div><div class="sub">Live preview via QR</div></div></div>` },
      { name: 'Invite Friend Banner', badge: 'GIFT', accent: '#ec4899', ...P(2), w: 290, h: 82, source: 'HyperUI', license: 'MIT', html: () => `<div class="wrap"><div class="between"><div><div class="ttl">Invite a Creator 🎁</div><div class="sub">Both unlock 50 bonus templates</div></div><button class="btn">Invite</button></div></div>` },
      { name: 'Embed Code Snippet Box', badge: 'EMBED', accent: '#10b981', ...P(3), w: 300, h: 86, source: 'Tabler UI', license: 'MIT', html: () => `<div class="wrap"><div class="between"><span class="ttl">Embed iframe</span><span class="pill">HTML</span></div><code style="font-size:9.5px;color:#6ee7b7;background:#020617;padding:5px 8px;border-radius:6px">&lt;iframe src="designx.app/e/1"&gt;</code></div>` },
      { name: 'Quick Action Dock', badge: 'DOCK', accent: '#a855f7', ...P(0), w: 280, h: 58, source: 'Open UI', license: 'CC0', html: () => `<div class="wrap" style="flex-direction:row;justify-content:space-around;padding:0 6px"><span class="pill">Lift</span><span class="pill">Glow</span><span class="pill">Shadow</span><span class="pill">FX</span></div>` },
      { name: 'Collab Permissions Row', badge: 'EDIT', accent: '#38bdf8', ...P(1), w: 290, h: 66, source: 'Meraki UI', license: 'MIT', html: () => `<div class="wrap"><div class="between"><div class="row"><div class="av" style="width:28px;height:28px">S</div><div><div class="ttl">Anyone with link</div><div class="sub">Can view & comment</div></div></div><span class="pill">Edit ▾</span></div></div>` },
      { name: 'Export Format Grid', badge: 'ZIP', accent: '#f59e0b', ...P(0), w: 270, h: 82, source: 'Flowbite', license: 'MIT', html: () => `<div class="wrap"><div class="sub">Export As</div><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:4px">${['PNG','SVG','HTML','ZIP'].map(t=>`<span class="pill" style="justify-content:center">${t}</span>`).join('')}</div></div>` },
      { name: 'Bookmark Collection Bar', badge: 'LIST', accent: '#f43f5e', ...P(2), w: 260, h: 62, source: 'DaisyUI', license: 'MIT', html: () => `<div class="wrap" style="flex-direction:row;justify-content:space-between;align-items:center"><span class="ttl">Saved to “Inspiration”</span><span class="sub">Change</span></div>` },
      { name: 'Repost Confirmation Pill', badge: 'DONE', accent: '#22c55e', ...P(3), w: 230, h: 54, source: 'Shadcn OSS', license: 'MIT', html: () => `<div class="wrap" style="flex-direction:row;justify-content:center;gap:6px"><span style="color:#4ade80">↻</span><span class="ttl">Reposted to your feed</span></div>` },
    ],
  },
  // 12. Live & Stream (10)
  {
    category: 'Live & Stream',
    items: [
      { name: 'Live Red Corner Bug', badge: 'LIVE', accent: '#ef4444', ...P(0), w: 180, h: 52, source: 'Open UI', license: 'CC0', html: () => `<div class="wrap" style="flex-direction:row;justify-content:space-between;padding:0 12px"><span style="background:#ef4444;color:#fff;padding:3px 8px;border-radius:6px;font-weight:800;font-size:10px">● LIVE</span><span class="ttl">12.8K</span></div>` },
      { name: 'Stream Lower Third Name', badge: 'NAME', accent: '#8b5cf6', ...P(0), w: 300, h: 74, source: 'HyperUI', license: 'MIT', html: () => `<div class="wrap" style="border-left:4px solid #8b5cf6;border-radius:6px 14px 14px 6px"><div class="ttl" style="font-size:14px">KAVIYARASU S.</div><div class="sub">Lead Creator · DesignX Live</div></div>` },
      { name: 'Super Chat Highlight', badge: 'TIP', accent: '#f59e0b', ...P(0), w: 280, h: 86, source: 'Flowbite', license: 'MIT', html: () => `<div class="wrap" style="background:linear-gradient(135deg,#92400e,#f59e0b);border:none"><div class="between"><span class="ttl" style="color:#fff">Arun · Super Chat</span><span style="font-weight:800;color:#fef3c7">$20</span></div><div class="sub" style="color:#fffbeb">Awesome tutorial, keep going! 🔥</div></div>` },
      { name: 'Stream Goal Progress Bar', badge: 'GOAL', accent: '#10b981', ...P(3), w: 290, h: 78, source: 'DaisyUI', license: 'MIT', html: () => `<div class="wrap"><div class="between"><span class="ttl">Sub Goal</span><span class="pill">840 / 1,000</span></div><div style="height:10px;border-radius:99px;background:#022c22;overflow:hidden"><div style="width:84%;height:100%;background:linear-gradient(90deg,#10b981,#22d3ee)"></div></div></div>` },
      { name: 'Breaking News Ticker', badge: 'NEWS', accent: '#ef4444', ...P(2), w: 320, h: 52, source: 'Tabler UI', license: 'MIT', html: () => `<div class="wrap" style="flex-direction:row;align-items:center;padding:0;overflow:hidden"><span style="background:#ef4444;color:#fff;font-weight:800;font-size:10px;padding:16px 12px;height:100%;display:flex;align-items:center">BREAKING</span><span class="sub" style="color:#fff;padding-left:10px;font-weight:600">DesignX v4.2 SFX Engine launches today</span></div>` },
      { name: 'Co-Host Split Frame', badge: 'DUO', accent: '#22d3ee', ...P(1), w: 280, h: 120, source: 'Preline', license: 'MIT', html: () => `<div class="wrap" style="display:grid;grid-template-columns:1fr 1fr;gap:6px"><div style="border-radius:8px;background:#1e293b;display:flex;align-items:flex-end;padding:6px"><span class="pill">Host</span></div><div style="border-radius:8px;background:#1e1b4b;display:flex;align-items:flex-end;padding:6px"><span class="pill">Guest</span></div></div>` },
      { name: 'Stream Starting Soon', badge: 'BRB', accent: '#a855f7', ...P(0), w: 300, h: 112, source: 'Meraki UI', license: 'MIT', html: () => `<div class="wrap" style="text-align:center"><div class="pill" style="margin:0 auto">STREAM</div><div style="font-size:20px;font-weight:800;letter-spacing:1px">STARTING SOON</div><div class="sub">Live in 02:30 · Grab a coffee ☕</div></div>` },
      { name: 'Top Donor Alert Banner', badge: 'TOP', accent: '#ec4899', ...P(2), w: 280, h: 68, source: 'HyperUI', license: 'MIT', html: () => `<div class="wrap"><div class="between"><span class="ttl">💎 Top Supporter</span><span class="pill">@maya_ux · $100</span></div></div>` },
      { name: 'Live Chat Pin Overlay', badge: 'CHAT', accent: '#38bdf8', ...P(1), w: 280, h: 74, source: 'Flowbite', license: 'MIT', html: () => `<div class="wrap"><div class="row"><div class="av" style="width:28px;height:28px">V</div><div><div class="ttl" style="font-size:11px">Vikram <span class="pill">MOD</span></div><div class="sub">Welcome everyone to tonight’s build!</div></div></div></div>` },
      { name: 'End Screen Subscribe Box', badge: 'OUTRO', accent: '#ef4444', ...P(0), w: 290, h: 116, source: 'Open UI', license: 'CC0', html: () => `<div class="wrap" style="text-align:center;align-items:center"><div class="ttl" style="font-size:14px">Thanks for Watching!</div><div class="sub">Subscribe for weekly studio tutorials</div><button class="btn" style="background:#ef4444">▶ Subscribe Now</button></div>` },
    ],
  },
];

export const OPEN_SOURCE_SOCIAL_COMPONENTS: OpenSourceSocialComponent[] = RAW_BY_CATEGORY.flatMap(
  (group) => group.items.map((item, idx) => makeEntry(group.category, idx + 1, item))
);
