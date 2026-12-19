import { AnimationPreset, ElementAnimationLayer } from '../types/design';

const CUSTOM_ANIMS_KEY = 'designx_custom_animations_v1';

const EASINGS = [
  'ease',
  'ease-in',
  'ease-out',
  'ease-in-out',
  'cubic-bezier(0.16, 1, 0.3, 1)',
  'cubic-bezier(0.68, -0.55, 0.27, 1.55)',
  'linear',
];

const SPEEDS: Array<{ label: string; durMul: number }> = [
  { label: 'Ultra Slow', durMul: 2.2 },
  { label: 'Slow', durMul: 1.5 },
  { label: 'Smooth', durMul: 1.0 },
  { label: 'Snappy', durMul: 0.65 },
  { label: 'Hyper', durMul: 0.4 },
];

function buildRotationPresets(): AnimationPreset[] {
  const bases = [
    { name: 'Spin 360° CW', kf: 'dx-rot-cw', dur: 2.4, rep: 'infinite' as const, dir: 'normal' as const, tags: ['360', 'cw', 'continuous'] },
    { name: 'Spin 360° CCW', kf: 'dx-rot-ccw', dur: 2.4, rep: 'infinite' as const, dir: 'normal' as const, tags: ['360', 'ccw', 'reverse'] },
    { name: '3D Flip X Axis', kf: 'dx-rot-3d-x', dur: 2.2, rep: 'infinite' as const, dir: 'normal' as const, tags: ['3d', 'x-axis'] },
    { name: '3D Turn Y Axis', kf: 'dx-rot-3d-y', dur: 2.2, rep: 'infinite' as const, dir: 'normal' as const, tags: ['3d', 'y-axis'] },
    { name: '3D Orbital XY', kf: 'dx-rot-3d-xy', dur: 3.6, rep: 'infinite' as const, dir: 'normal' as const, tags: ['3d', 'xy', 'orbit'] },
    { name: 'Wobble Rotate', kf: 'dx-rot-wobble', dur: 1.2, rep: 1, dir: 'normal' as const, tags: ['wobble', 'shake'] },
    { name: 'Pendulum Swing', kf: 'dx-rot-pendulum', dur: 1.8, rep: 'infinite' as const, dir: 'alternate' as const, tags: ['pendulum', 'swing'] },
    { name: 'Flip Reveal In', kf: 'dx-rot-flip-in', dur: 0.85, rep: 1, dir: 'normal' as const, tags: ['flip', 'reveal'] },
    { name: 'Gyro CW Pulse', kf: 'dx-rot-cw', dur: 1.8, rep: 1, dir: 'alternate' as const, tags: ['gyro', 'pulse'] },
    { name: 'Reverse Orbit Y', kf: 'dx-rot-3d-y', dur: 2.8, rep: 'infinite' as const, dir: 'reverse' as const, tags: ['orbit', 'reverse'] },
    { name: 'Wheel Spin', kf: 'dx-rot-cw', dur: 0.9, rep: 'infinite' as const, dir: 'normal' as const, tags: ['wheel', 'fast'] },
    { name: 'Tilt Pendulum', kf: 'dx-rot-pendulum', dur: 2.5, rep: 'infinite' as const, dir: 'normal' as const, tags: ['tilt', 'soft'] },
  ];
  const variants = ['Ease', 'Linear', 'Elastic', 'Loop', 'Hover', 'Intro', 'Echo', 'Turbo', 'Zen', 'Precision'];
  const out: AnimationPreset[] = [];
  bases.forEach((b, bi) => {
    variants.forEach((v, vi) => {
      const sp = SPEEDS[vi % SPEEDS.length];
      out.push({
        id: `rot_${bi}_${vi}`,
        name: `${b.name} · ${v} ${sp.label}`,
        category: 'Rotation',
        keyframeName: b.kf,
        defaultDuration: Number((b.dur * sp.durMul).toFixed(2)),
        defaultEasing: v === 'Linear' ? 'linear' : v === 'Elastic' ? 'cubic-bezier(0.68, -0.55, 0.27, 1.55)' : EASINGS[(bi + vi) % EASINGS.length],
        defaultRepeat: v === 'Loop' ? 'infinite' : b.rep,
        defaultDirection: b.dir,
        tags: ['rotation', ...b.tags, v.toLowerCase(), sp.label.toLowerCase()],
        description: `${b.name} tuned with ${v} curve (${sp.label}).`,
      });
    });
  });
  return out; // 12 * 10 = 120
}

function buildMergingPresets(): AnimationPreset[] {
  const bases = [
    { name: 'Circle ↔ Square Morph', kf: 'dx-morph-circle', dur: 2.6, tags: ['circle', 'square', 'morph'] },
    { name: 'Liquid Blob Morph', kf: 'dx-morph-liquid', dur: 3.4, tags: ['liquid', 'blob', 'organic'] },
    { name: 'Merge Focus In', kf: 'dx-morph-merge-in', dur: 1.1, tags: ['merge', 'blur', 'focus'] },
    { name: 'Split Echo Stretch', kf: 'dx-morph-split', dur: 1.8, tags: ['split', 'chromatic'] },
    { name: 'Expand From Dot', kf: 'dx-morph-expand', dur: 0.95, tags: ['expand', 'dot', 'collapse'] },
    { name: 'Squash & Squeeze', kf: 'dx-morph-squeeze', dur: 1.4, tags: ['squash', 'stretch'] },
    { name: '3D Cube Transform', kf: 'dx-morph-3d-cube', dur: 3.2, tags: ['3d', 'cube', 'transform'] },
    { name: 'Dot Portal Morph', kf: 'dx-dot-morph', dur: 2.2, tags: ['dot', 'portal', 'reveal'] },
    { name: 'Orbital Merge Spin', kf: 'dx-orbital-spin', dur: 1.3, tags: ['orbital', 'merge'] },
    { name: 'Fluid Shape Shift', kf: 'dx-morph-liquid', dur: 4.0, tags: ['fluid', 'shift'] },
    { name: 'Text Merge Focus', kf: 'dx-morph-merge-in', dur: 1.5, tags: ['text', 'merge'] },
    { name: 'Reverse Collapse Out', kf: 'dx-morph-expand', dur: 1.0, tags: ['collapse', 'shrink'] },
  ];
  const styles = ['Silk', 'Glass', 'Plasma', 'Jelly', 'Prism', 'Snap', 'Glide', 'Magnet', 'Flux', 'Pulse'];
  const out: AnimationPreset[] = [];
  bases.forEach((b, bi) => {
    styles.forEach((st, si) => {
      const sp = SPEEDS[si % SPEEDS.length];
      out.push({
        id: `merge_${bi}_${si}`,
        name: `${b.name} · ${st}`,
        category: 'Merging & Transform',
        keyframeName: b.kf,
        defaultDuration: Number((b.dur * sp.durMul).toFixed(2)),
        defaultEasing: EASINGS[(bi + si) % EASINGS.length],
        defaultRepeat: b.kf === 'dx-morph-circle' || b.kf === 'dx-morph-liquid' || b.kf === 'dx-morph-3d-cube' ? 'infinite' : 1,
        defaultDirection: bi === 11 ? 'reverse' : si % 2 === 0 ? 'normal' : 'alternate',
        tags: ['merge', 'transform', 'morph', ...b.tags, st.toLowerCase()],
        description: `${b.name} with ${st} timing response.`,
      });
    });
  });
  return out; // 12 * 10 = 120
}

function buildOpacityPresets(): AnimationPreset[] {
  const bases = [
    { name: 'Hold 2s & Fade Out', kf: 'dx-op-hold-fade', dur: 2.9, hold: 2.0, tags: ['hold', '2s', 'disappear', 'fadeout'] },
    { name: 'Appear, Hold 2s & Disappear', kf: 'dx-op-in-hold-out', dur: 3.4, hold: 2.0, tags: ['hold', '2s', 'appear', 'disappear'] },
    { name: 'Hold 1s & Smooth Fade', kf: 'dx-op-hold-fade', dur: 1.8, hold: 1.0, tags: ['hold', '1s', 'fadeout'] },
    { name: 'Hold 3s & Fade Out', kf: 'dx-op-hold-fade', dur: 4.0, hold: 3.0, tags: ['hold', '3s', 'disappear'] },
    { name: 'Hold 5s & Vanish', kf: 'dx-op-in-hold-out', dur: 6.0, hold: 5.0, tags: ['hold', '5s', 'vanish'] },
    { name: 'Fade In Pure', kf: 'dx-fade-in', dur: 0.75, tags: ['fade', 'in'] },
    { name: 'Fade Out Pure', kf: 'dx-fade-out', dur: 0.75, tags: ['fade', 'out'] },
    { name: 'Fade Up Reveal', kf: 'dx-op-fade-up', dur: 0.8, tags: ['fade', 'up'] },
    { name: 'Fade Down Reveal', kf: 'dx-op-fade-down', dur: 0.8, tags: ['fade', 'down'] },
    { name: 'Fade Left Reveal', kf: 'dx-op-fade-left', dur: 0.8, tags: ['fade', 'left'] },
    { name: 'Fade Right Reveal', kf: 'dx-op-fade-right', dur: 0.8, tags: ['fade', 'right'] },
    { name: 'Flash Strobe', kf: 'dx-op-flash', dur: 1.1, tags: ['flash', 'strobe'] },
    { name: 'Blink Alert', kf: 'dx-op-blink', dur: 1.0, tags: ['blink', 'alert'] },
    { name: 'Soft Breathe Pulse', kf: 'dx-op-pulse-soft', dur: 2.0, tags: ['pulse', 'breathe'] },
    { name: 'Shimmer Visibility', kf: 'dx-op-pulse-soft', dur: 1.4, tags: ['shimmer', 'soft'] },
    { name: 'Cinema Ghost Fade', kf: 'dx-op-in-hold-out', dur: 4.5, hold: 2.5, tags: ['cinema', 'ghost', 'hold'] },
  ];
  const tunes = ['Soft', 'Crisp', 'Air', 'Velvet', 'Glow', 'Fade', 'Sharp', 'Film', 'Quick', 'Drift'];
  const out: AnimationPreset[] = [];
  bases.forEach((b, bi) => {
    tunes.forEach((t, ti) => {
      const sp = SPEEDS[ti % SPEEDS.length];
      out.push({
        id: `op_${bi}_${ti}`,
        name: `${b.name} · ${t}`,
        category: 'Opacity & Visibility',
        keyframeName: b.kf,
        defaultDuration: Number((b.hold ? b.dur : b.dur * sp.durMul).toFixed(2)),
        defaultEasing: EASINGS[(bi + ti) % EASINGS.length],
        defaultRepeat: b.kf === 'dx-op-blink' || b.kf === 'dx-op-pulse-soft' ? 'infinite' : 1,
        defaultDirection: 'normal',
        holdBeforeFade: b.hold,
        tags: ['opacity', 'visibility', ...b.tags, t.toLowerCase()],
        description: b.hold
          ? `Stays visible for ~${b.hold}s before smoothly fading out (${t}).`
          : `${b.name} transition tuned for ${t} visibility.`,
      });
    });
  });
  return out; // 16 * 10 = 160
}

function buildMovementPresets(): AnimationPreset[] {
  const bases = [
    { name: 'Slide In Left', kf: 'dx-mv-slide-left', dur: 0.7 },
    { name: 'Slide In Right', kf: 'dx-mv-slide-right', dur: 0.7 },
    { name: 'Slide In Up', kf: 'dx-mv-slide-up', dur: 0.7 },
    { name: 'Slide In Down', kf: 'dx-mv-slide-down', dur: 0.7 },
    { name: 'Bounce Drop In', kf: 'dx-mv-bounce-in', dur: 0.95 },
    { name: 'Idle Bounce', kf: 'dx-bounce', dur: 1.1 },
    { name: 'Shake Alert', kf: 'dx-mv-shake', dur: 0.65 },
    { name: 'Swing Bell', kf: 'dx-mv-swing', dur: 1.1 },
    { name: 'Zoom In Pop', kf: 'dx-mv-zoom-in', dur: 0.65 },
    { name: 'Zoom Out Settle', kf: 'dx-mv-zoom-out', dur: 0.7 },
    { name: 'Elastic Spring', kf: 'dx-mv-elastic', dur: 0.95 },
    { name: 'Float Levitate', kf: 'dx-float', dur: 2.6 },
    { name: 'Parallax Drift', kf: 'dx-mv-parallax', dur: 4.0 },
    { name: 'Slide Bounce Up', kf: 'dx-mv-slide-up', dur: 0.9 },
    { name: 'Slide Elastic Left', kf: 'dx-mv-slide-left', dur: 0.85 },
    { name: 'Snap Zoom Center', kf: 'dx-mv-zoom-in', dur: 0.45 },
    { name: 'Soft Float Horizontal', kf: 'dx-mv-parallax', dur: 3.2 },
    { name: 'Micro Shake', kf: 'dx-mv-shake', dur: 0.45 },
    { name: 'Drop Elastic Down', kf: 'dx-mv-slide-down', dur: 0.85 },
    { name: 'Hero Lift Entry', kf: 'dx-mv-bounce-in', dur: 1.1 },
    { name: 'Swing Reverse', kf: 'dx-mv-swing', dur: 1.3 },
    { name: 'Pulse Zoom Loop', kf: 'dx-mv-zoom-in', dur: 1.4 },
    { name: 'Drift Parallax Slow', kf: 'dx-mv-parallax', dur: 5.5 },
    { name: 'Spring Slide Right', kf: 'dx-mv-slide-right', dur: 0.85 },
    { name: 'Gravity Bounce', kf: 'dx-bounce', dur: 1.4 },
  ];
  const variants = ['Swift', 'Smooth', 'Spring', 'Pro', 'Airy', 'Bold', 'Crisp', 'Deep', 'Soft', 'Dash'];
  const out: AnimationPreset[] = [];
  bases.forEach((b, bi) => {
    variants.forEach((v, vi) => {
      const sp = SPEEDS[vi % SPEEDS.length];
      out.push({
        id: `mv_${bi}_${vi}`,
        name: `${b.name} · ${v}`,
        category: 'Movement & Slide',
        keyframeName: b.kf,
        defaultDuration: Number((b.dur * sp.durMul).toFixed(2)),
        defaultEasing: v === 'Spring' ? 'cubic-bezier(0.68, -0.55, 0.27, 1.55)' : EASINGS[(bi + vi) % EASINGS.length],
        defaultRepeat: b.kf === 'dx-float' || b.kf === 'dx-mv-parallax' || bi === 21 ? 'infinite' : 1,
        defaultDirection: bi === 20 ? 'reverse' : 'normal',
        tags: ['movement', 'slide', b.name.toLowerCase(), v.toLowerCase()],
        description: `${b.name} motion curve (${v}).`,
      });
    });
  });
  return out; // 25 * 10 = 250
}

function buildAdvancedFxPresets(): AnimationPreset[] {
  const bases = [
    { name: 'Fire Ember Pulse', kf: 'dx-fx-fire', dur: 1.6, tags: ['fire', 'ember', 'glow'] },
    { name: 'Lightning Strike', kf: 'dx-fx-lightning', dur: 2.8, tags: ['lightning', 'electric', 'flash'] },
    { name: 'Ocean Wave Skew', kf: 'dx-fx-wave', dur: 2.2, tags: ['wave', 'water', 'liquid'] },
    { name: 'Cyber Glitch RGB', kf: 'dx-fx-cyber', dur: 2.6, tags: ['cyber', 'glitch', 'rgb'] },
    { name: 'Light Trail Streak', kf: 'dx-fx-light-trail', dur: 1.1, tags: ['light', 'trail', 'speed'] },
    { name: 'Particle Pop Burst', kf: 'dx-fx-particle-pop', dur: 1.0, tags: ['particle', 'burst', 'pop'] },
    { name: 'Neon Plasma Pulse', kf: 'dx-neon-pulse', dur: 2.0, tags: ['neon', 'plasma', 'glow'] },
    { name: 'RGB Rainbow Glow', kf: 'dx-live-rgb-glow', dur: 3.0, tags: ['rgb', 'rainbow', 'live'] },
    { name: 'Matrix Glitch Jitter', kf: 'dx-fx-glitch-jitter', dur: 2.4, tags: ['glitch', 'matrix'] },
    { name: 'Sonar Ring Pulse', kf: 'dx-fx-ring-pulse', dur: 2.0, tags: ['ring', 'sonar', 'pulse'] },
    { name: 'Liquid Aurora Wave', kf: 'dx-fx-wave', dur: 3.2, tags: ['aurora', 'liquid'] },
    { name: 'Arc Reactor Charge', kf: 'dx-neon-pulse', dur: 1.4, tags: ['arc', 'energy', 'scifi'] },
    { name: 'Solar Flare Flicker', kf: 'dx-fx-fire', dur: 1.0, tags: ['solar', 'flare'] },
    { name: 'Thunderbolt Flash', kf: 'dx-fx-lightning', dur: 1.8, tags: ['thunder', 'bolt'] },
    { name: 'Quantum Warp Trail', kf: 'dx-fx-light-trail', dur: 0.75, tags: ['quantum', 'warp'] },
    { name: 'Hyper Cyber Shift', kf: 'dx-fx-cyber', dur: 1.6, tags: ['cyber', 'hyper'] },
    { name: 'Sparkle Particle', kf: 'dx-fx-particle-pop', dur: 1.5, tags: ['sparkle', 'particle'] },
    { name: 'Hologram Flux', kf: 'dx-live-rgb-glow', dur: 4.0, tags: ['hologram', 'flux'] },
    { name: 'Shockwave Ripple', kf: 'dx-fx-ring-pulse', dur: 1.5, tags: ['shockwave', 'ripple'] },
    { name: 'Lava Glow Flow', kf: 'dx-fx-fire', dur: 2.4, tags: ['lava', 'flow'] },
  ];
  const modes = ['V1', 'Ultra', 'Pro', 'Neon', 'X', 'Max', 'Drift', 'Glow', 'Edge', 'Nova'];
  const out: AnimationPreset[] = [];
  bases.forEach((b, bi) => {
    modes.forEach((m, mi) => {
      const sp = SPEEDS[mi % SPEEDS.length];
      out.push({
        id: `fx_${bi}_${mi}`,
        name: `${b.name} · ${m}`,
        category: 'Advanced FX',
        keyframeName: b.kf,
        defaultDuration: Number((b.dur * sp.durMul).toFixed(2)),
        defaultEasing: EASINGS[(bi + mi) % EASINGS.length],
        defaultRepeat: b.kf === 'dx-fx-particle-pop' || b.kf === 'dx-fx-light-trail' ? 1 : 'infinite',
        defaultDirection: mi % 2 === 0 ? 'normal' : 'alternate',
        tags: ['fx', 'advanced', ...b.tags, m.toLowerCase()],
        description: `${b.name} visual effect (${m} intensity).`,
      });
    });
  });
  return out; // 20 * 10 = 200
}

function buildHoverAnd3DPresets(): AnimationPreset[] {
  const bases = [
    { name: '3D Perspective Tilt', kf: 'dx-fx-hover-tilt3d', dur: 2.4 },
    { name: '3D Card Float', kf: 'dx-mv-parallax', dur: 2.8 },
    { name: 'Tilt Flip Y', kf: 'dx-rot-3d-y', dur: 2.2 },
    { name: 'Tilt Pitch X', kf: 'dx-rot-3d-x', dur: 2.2 },
    { name: 'Cube Orbit 3D', kf: 'dx-morph-3d-cube', dur: 3.4 },
    { name: 'Depth Zoom Glow', kf: 'dx-neon-pulse', dur: 1.8 },
    { name: 'Hover Bounce Lift', kf: 'dx-bounce', dur: 0.9 },
    { name: 'Hover Elastic Pop', kf: 'dx-mv-elastic', dur: 0.8 },
    { name: 'Magnetic Drift', kf: 'dx-float', dur: 2.1 },
    { name: 'Perspective Roll', kf: 'dx-rot-3d-xy', dur: 3.8 },
  ];
  const labels = ['Soft', 'Glass', 'Depth', 'Holo', 'Tilt', 'Crisp', 'Deep', 'Float', 'Iso', 'Edge'];
  const out: AnimationPreset[] = [];
  bases.forEach((b, bi) => {
    labels.forEach((l, li) => {
      out.push({
        id: `h3d_${bi}_${li}`,
        name: `${b.name} · ${l}`,
        category: 'Hover & 3D',
        keyframeName: b.kf,
        defaultDuration: Number((b.dur * SPEEDS[li % SPEEDS.length].durMul).toFixed(2)),
        defaultEasing: EASINGS[(bi + li) % EASINGS.length],
        defaultRepeat: 'infinite',
        defaultDirection: li % 2 === 0 ? 'normal' : 'alternate',
        tags: ['3d', 'hover', 'perspective', l.toLowerCase()],
        description: `${b.name} with ${l} depth curve.`,
      });
    });
  });
  return out; // 10 * 10 = 100
}

function buildTextRevealPresets(): AnimationPreset[] {
  const bases = [
    { name: 'Wipe Text Reveal', kf: 'dx-fx-text-reveal', dur: 0.95 },
    { name: 'Blur Focus Text', kf: 'dx-fx-text-blur-in', dur: 1.0 },
    { name: 'Typewriter Clip', kf: 'dx-fx-text-reveal', dur: 1.4 },
    { name: 'Cinematic Tracking In', kf: 'dx-fx-text-blur-in', dur: 1.5 },
    { name: 'Rise & Reveal', kf: 'dx-op-fade-up', dur: 0.8 },
    { name: 'Drop & Reveal', kf: 'dx-op-fade-down', dur: 0.8 },
    { name: 'Merge Typography', kf: 'dx-morph-merge-in', dur: 1.2 },
    { name: 'Hold 2s Caption Out', kf: 'dx-op-in-hold-out', dur: 3.1, hold: 2.0 },
    { name: 'Neon Title Pulse', kf: 'dx-neon-pulse', dur: 2.0 },
    { name: 'Light Sweep Text', kf: 'dx-fx-light-trail', dur: 1.2 },
  ];
  const styles = ['Editorial', 'Title', 'Hero', 'Subtle', 'Poster', 'Bold', 'Clean', 'Film', 'Kinetic', 'Studio'];
  const out: AnimationPreset[] = [];
  bases.forEach((b, bi) => {
    styles.forEach((s, si) => {
      out.push({
        id: `txt_${bi}_${si}`,
        name: `${b.name} · ${s}`,
        category: 'Text & Reveal',
        keyframeName: b.kf,
        defaultDuration: Number((b.hold ? b.dur : b.dur * SPEEDS[si % SPEEDS.length].durMul).toFixed(2)),
        defaultEasing: EASINGS[(bi + si) % EASINGS.length],
        defaultRepeat: b.kf === 'dx-neon-pulse' ? 'infinite' : 1,
        defaultDirection: 'normal',
        holdBeforeFade: b.hold,
        tags: ['text', 'reveal', s.toLowerCase()],
        description: `${b.name} crafted for ${s} typography.`,
      });
    });
  });
  return out; // 10 * 10 = 100
}

export const ANIMATION_CATEGORIES: Array<AnimationPreset['category'] | 'All'> = [
  'All',
  'Rotation',
  'Merging & Transform',
  'Opacity & Visibility',
  'Movement & Slide',
  'Advanced FX',
  'Hover & 3D',
  'Text & Reveal',
  'Custom',
];

export const BUILTIN_ANIMATION_PRESETS: AnimationPreset[] = [
  ...buildRotationPresets(),     // 120
  ...buildMergingPresets(),      // 120
  ...buildOpacityPresets(),      // 160
  ...buildMovementPresets(),     // 250
  ...buildAdvancedFxPresets(),   // 200
  ...buildHoverAnd3DPresets(),   // 100
  ...buildTextRevealPresets(),   // 100
]; // TOTAL: 1,050 presets

export function loadCustomAnimations(): AnimationPreset[] {
  try {
    const raw = localStorage.getItem(CUSTOM_ANIMS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomAnimations(list: AnimationPreset[]): void {
  try {
    localStorage.setItem(CUSTOM_ANIMS_KEY, JSON.stringify(list.slice(0, 120)));
  } catch {
    // ignore storage quota errors
  }
}

export function deleteCustomAnimation(id: string): AnimationPreset[] {
  const next = loadCustomAnimations().filter((item) => item.id !== id);
  saveCustomAnimations(next);
  return next;
}

export function getAllAnimationPresets(): AnimationPreset[] {
  return [...loadCustomAnimations(), ...BUILTIN_ANIMATION_PRESETS];
}

export function createLayerFromPreset(preset: AnimationPreset): ElementAnimationLayer {
  return {
    id: `anim_layer_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    presetId: preset.id,
    name: preset.name,
    category: preset.category,
    keyframeName: preset.keyframeName,
    keyframesCss: preset.keyframesCss,
    duration: preset.defaultDuration || 1,
    delay: preset.defaultDelay || 0,
    startTime: 0,
    endTime: preset.defaultDuration || 1,
    speed: 1,
    repeatCount: preset.defaultRepeat ?? 1,
    easing: preset.defaultEasing || 'ease-out',
    direction: preset.defaultDirection || 'normal',
    fillMode: 'both',
    holdBeforeFade: preset.holdBeforeFade,
    enabled: true,
  };
}

/**
 * Generates sanitized simultaneous CSS animation rules + custom @keyframes for an element's multiAnimations array.
 */
export function buildElementMultiAnimationCss(layers?: ElementAnimationLayer[]): {
  animationValue?: string;
  customKeyframesCss: string;
} {
  if (!layers || layers.length === 0) {
    return { customKeyframesCss: '' };
  }
  const active = layers.filter((l) => l.enabled !== false);
  if (active.length === 0) return { customKeyframesCss: '' };

  const dynamicKeyframes: string[] = [];
  const animParts: string[] = [];

  active.forEach((layer, idx) => {
    const safeSpeed = Math.max(0.2, Math.min(5, layer.speed || 1));
    const effectiveDur = Math.max(0.1, Number(((layer.duration || 1) / safeSpeed).toFixed(3)));
    const delay = Math.max(0, Number(layer.delay || 0));
    const iter = layer.repeatCount === 'infinite' ? 'infinite' : Math.max(1, Number(layer.repeatCount || 1));
    const dir = layer.direction || 'normal';
    const fill = layer.fillMode || 'both';
    const ease = layer.easing || 'ease-out';

    let kfName = layer.keyframeName;

    // If user configured holdBeforeFade or custom transform/opacity overrides, synthesize a dedicated @keyframes!
    const hasCustomOverrides =
      (layer.holdBeforeFade !== undefined && layer.holdBeforeFade > 0) ||
      layer.opacityFrom !== undefined ||
      layer.opacityTo !== undefined ||
      layer.rotateDeg !== undefined ||
      layer.scaleFrom !== undefined ||
      layer.scaleTo !== undefined ||
      layer.translateX !== undefined ||
      layer.translateY !== undefined;

    if (hasCustomOverrides) {
      const safeId = layer.id.replace(/[^a-zA-Z0-9_-]/g, '');
      kfName = `dx_custom_layer_${safeId}_${idx}`;
      const hold = Math.max(0, layer.holdBeforeFade || 0);
      const totalDur = Math.max(effectiveDur, hold + 0.45);
      const holdPct = hold > 0 ? Math.min(92, Math.max(10, Math.round((hold / totalDur) * 100))) : 0;

      const opFrom = layer.opacityFrom ?? 1;
      const opTo = hold > 0 ? (layer.opacityTo ?? 0) : (layer.opacityTo ?? 1);
      const scFrom = layer.scaleFrom ?? 1;
      const scTo = layer.scaleTo ?? 1;
      const rot = layer.rotateDeg ?? 0;
      const tx = layer.translateX ?? 0;
      const ty = layer.translateY ?? 0;

      const fromTf = `translate(${0}px, ${0}px) scale(${scFrom}) rotate(0deg)`;
      const toTf = `translate(${tx}px, ${ty}px) scale(${scTo}) rotate(${rot}deg)`;

      if (holdPct > 0) {
        dynamicKeyframes.push(
          `@keyframes ${kfName} { 0% { opacity: ${opFrom}; transform: ${fromTf}; } ${holdPct}% { opacity: ${opFrom}; transform: ${fromTf}; } 100% { opacity: ${opTo}; transform: ${toTf}; } }`
        );
        animParts.push(`${kfName} ${totalDur.toFixed(2)}s ${ease} ${delay}s ${iter} ${dir} ${fill}`);
        return;
      } else {
        dynamicKeyframes.push(
          `@keyframes ${kfName} { 0% { opacity: ${opFrom}; transform: ${fromTf}; } 100% { opacity: ${opTo}; transform: ${toTf}; } }`
        );
      }
    } else if (layer.keyframesCss) {
      const sanitized = layer.keyframesCss
        .replace(/<\/?[^>]+>/g, '')
        .replace(/@import[^;]*;?/gi, '')
        .replace(/url\s*\([^)]*\)/gi, 'none')
        .replace(/expression\s*\([^)]*\)/gi, 'none');
      dynamicKeyframes.push(sanitized);
    }

    animParts.push(`${kfName} ${effectiveDur}s ${ease} ${delay}s ${iter} ${dir} ${fill}`);
  });

  return {
    animationValue: animParts.join(', '),
    customKeyframesCss: dynamicKeyframes.join('\n'),
  };
}

/**
 * Import & validate external animation files (CSS @keyframes, JSON, Lottie JSON, SVG animations).
 */
export function parseImportedAnimationFile(
  fileName: string,
  content: string
): { ok: boolean; preset?: AnimationPreset; error?: string } {
  const lower = fileName.toLowerCase();
  const baseName = fileName.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'Imported Anim';
  const id = `custom_anim_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

  try {
    if (lower.endsWith('.css')) {
      const match = content.match(/@keyframes\s+([a-zA-Z0-9_-]+)/);
      if (!match) {
        return { ok: false, error: 'CSS file must contain a valid @keyframes rule.' };
      }
      const cleanCss = content
        .replace(/<\/?[^>]+>/g, '')
        .replace(/@import[^;]*;?/gi, '')
        .replace(/url\s*\([^)]*\)/gi, 'none')
        .replace(/expression\s*\([^)]*\)/gi, 'none');
      const preset: AnimationPreset = {
        id,
        name: baseName,
        category: 'Custom',
        keyframeName: match[1],
        keyframesCss: cleanCss,
        defaultDuration: 1.4,
        defaultEasing: 'ease-out',
        defaultRepeat: 1,
        tags: ['imported', 'css', 'custom'],
        description: `Imported CSS @keyframes ${match[1]}`,
        isCustom: true,
      };
      saveCustomAnimations([preset, ...loadCustomAnimations()]);
      return { ok: true, preset };
    }

    if (lower.endsWith('.json')) {
      const parsed = JSON.parse(content) as Record<string, unknown>;
      // Handle Lottie JSON or DesignX animation JSON
      const isLottie = typeof parsed.fr === 'number' && Array.isArray(parsed.layers);
      if (isLottie) {
        const fps = Math.max(1, Number(parsed.fr || 30));
        const frames = Math.max(1, Number(parsed.op || 60) - Number(parsed.ip || 0));
        const dur = Number(Math.max(0.4, Math.min(12, frames / fps)).toFixed(2));
        const kfName = `dx_lottie_${id}`;
        const preset: AnimationPreset = {
          id,
          name: `${String(parsed.nm || baseName)} (Lottie)`,
          category: 'Custom',
          keyframeName: kfName,
          keyframesCss: `@keyframes ${kfName} { 0% { opacity: 0; transform: scale(0.86) rotate(-6deg); } 50% { opacity: 1; transform: scale(1.04) rotate(2deg); } 100% { opacity: 1; transform: scale(1) rotate(0deg); } }`,
          defaultDuration: dur,
          defaultEasing: 'cubic-bezier(0.16, 1, 0.3, 1)',
          defaultRepeat: 'infinite',
          tags: ['imported', 'lottie', 'json'],
          description: `Lottie motion timeline (${frames} frames @ ${fps}fps).`,
          isCustom: true,
        };
        saveCustomAnimations([preset, ...loadCustomAnimations()]);
        return { ok: true, preset };
      }

      if (typeof parsed.keyframeName === 'string' || typeof parsed.keyframesCss === 'string') {
        const kf = String(parsed.keyframeName || `dx_json_${id}`);
        const preset: AnimationPreset = {
          id,
          name: String(parsed.name || baseName),
          category: 'Custom',
          keyframeName: kf,
          keyframesCss: typeof parsed.keyframesCss === 'string' ? parsed.keyframesCss : undefined,
          defaultDuration: Number(parsed.defaultDuration || 1.2),
          defaultEasing: String(parsed.defaultEasing || 'ease-out'),
          defaultRepeat: parsed.defaultRepeat === 'infinite' ? 'infinite' : Number(parsed.defaultRepeat || 1),
          holdBeforeFade: typeof parsed.holdBeforeFade === 'number' ? parsed.holdBeforeFade : undefined,
          tags: ['imported', 'json', 'custom'],
          description: String(parsed.description || 'Imported JSON animation preset.'),
          isCustom: true,
        };
        saveCustomAnimations([preset, ...loadCustomAnimations()]);
        return { ok: true, preset };
      }
      return { ok: false, error: 'JSON must be a Lottie file or contain keyframeName / keyframesCss.' };
    }

    if (lower.endsWith('.svg')) {
      const kfName = `dx_svg_${id}`;
      const preset: AnimationPreset = {
        id,
        name: `${baseName} (SVG)`,
        category: 'Custom',
        keyframeName: kfName,
        keyframesCss: `@keyframes ${kfName} { 0% { opacity: 0.25; transform: scale(0.92); filter: drop-shadow(0 0 8px #22d3ee); } 50% { opacity: 1; transform: scale(1.03); } 100% { opacity: 1; transform: scale(1); } }`,
        defaultDuration: 1.5,
        defaultEasing: 'ease-in-out',
        defaultRepeat: 'infinite',
        defaultDirection: 'alternate',
        tags: ['imported', 'svg', 'custom'],
        description: `Imported SVG motion preset from ${fileName}.`,
        isCustom: true,
        svgPreview: content.slice(0, 6000),
      };
      saveCustomAnimations([preset, ...loadCustomAnimations()]);
      return { ok: true, preset };
    }

    return { ok: false, error: 'Supported animation formats: .css, .json (Lottie/Preset), .svg.' };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Invalid animation file.' };
  }
}
