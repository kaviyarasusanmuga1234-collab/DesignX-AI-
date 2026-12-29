import { ElementMotionPath, MotionPathPoint } from '../types/design';

export interface SampledMotionState {
  x: number;
  y: number;
  angleDeg: number;
  visible: boolean;
  progress: number;
}

/**
 * Downsample raw pointer polyline so paths stay smooth and lightweight
 */
export function simplifyMotionPoints(
  points: MotionPathPoint[],
  minDist = 8
): MotionPathPoint[] {
  if (points.length <= 2) return points;
  const result: MotionPathPoint[] = [points[0]];
  for (let i = 1; i < points.length - 1; i += 1) {
    const prev = result[result.length - 1];
    const curr = points[i];
    if (Math.hypot(curr.x - prev.x, curr.y - prev.y) >= minDist) {
      result.push({ x: Math.round(curr.x), y: Math.round(curr.y) });
    }
  }
  const last = points[points.length - 1];
  result.push({ x: Math.round(last.x), y: Math.round(last.y) });
  return result;
}

/**
 * Convert polyline points to a smooth quadratic Bezier SVG path string
 */
export function pointsToSmoothSvgPath(points: MotionPathPoint[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  if (points.length === 2) {
    return `M ${points[0].x} ${points[0].y} L ${points[1].x} ${points[1].y}`;
  }
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length - 1; i += 1) {
    const midX = (points[i].x + points[i + 1].x) / 2;
    const midY = (points[i].y + points[i + 1].y) / 2;
    d += ` Q ${points[i].x} ${points[i].y} ${midX.toFixed(1)} ${midY.toFixed(1)}`;
  }
  const last = points[points.length - 1];
  d += ` L ${last.x} ${last.y}`;
  return d;
}

function applyEasing(t: number, easing: ElementMotionPath['easing']): number {
  const c = Math.max(0, Math.min(1, t));
  switch (easing) {
    case 'ease-in':
      return c * c;
    case 'ease-out':
      return 1 - (1 - c) * (1 - c);
    case 'ease-in-out':
    case 'ease':
      return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
    case 'linear':
    default:
      return c;
  }
}

/**
 * Evaluate exact center position along a drawn motion path at elapsed seconds
 */
export function evaluateMotionPathAtTime(
  motionPath: ElementMotionPath,
  elapsedSec: number
): SampledMotionState | null {
  const pts = motionPath.points;
  if (!motionPath.enabled || !pts || pts.length < 2) return null;

  const speedScale = Math.max(0.2, motionPath.speedScale || 1);
  const duration = Math.max(0.15, (motionPath.duration || 2.5) / speedScale);
  const delay = Math.max(0, motionPath.delay || 0);

  if (elapsedSec < delay) {
    const p0 = pts[0];
    const p1 = pts[1];
    return {
      x: p0.x,
      y: p0.y,
      angleDeg: (Math.atan2(p1.y - p0.y, p1.x - p0.x) * 180) / Math.PI,
      visible: true,
      progress: 0,
    };
  }

  const activeTime = elapsedSec - delay;
  const maxCycles = motionPath.loop
    ? motionPath.loopCount === 'infinite'
      ? Infinity
      : Math.max(1, Number(motionPath.loopCount) || 1)
    : 1;

  const rawCycles = activeTime / duration;
  const finishedAll = rawCycles >= maxCycles;

  let cycleIndex = Math.floor(rawCycles);
  let cycleProgress = rawCycles - cycleIndex;

  if (finishedAll) {
    cycleIndex = Math.max(0, maxCycles - 1);
    cycleProgress = 1;
  }

  let directed = cycleProgress;
  if (motionPath.direction === 'reverse') {
    directed = 1 - cycleProgress;
  } else if (motionPath.direction === 'alternate' && cycleIndex % 2 === 1) {
    directed = 1 - cycleProgress;
  }

  const eased = applyEasing(directed, motionPath.easing);

  // Arc-length table for constant-velocity movement
  const segLengths: number[] = [];
  let totalLen = 0;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const len = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
    segLengths.push(len);
    totalLen += len;
  }

  if (totalLen <= 0.001) {
    return {
      x: pts[0].x,
      y: pts[0].y,
      angleDeg: 0,
      visible: !(finishedAll && motionPath.hideAtEnd),
      progress: eased,
    };
  }

  const targetDist = eased * totalLen;
  let accum = 0;
  let x = pts[pts.length - 1].x;
  let y = pts[pts.length - 1].y;
  let angleDeg = 0;

  for (let i = 0; i < segLengths.length; i += 1) {
    const segLen = segLengths[i];
    if (accum + segLen >= targetDist || i === segLengths.length - 1) {
      const localT = segLen > 0 ? Math.max(0, Math.min(1, (targetDist - accum) / segLen)) : 0;
      const a = pts[i];
      const b = pts[i + 1];
      x = a.x + (b.x - a.x) * localT;
      y = a.y + (b.y - a.y) * localT;
      angleDeg = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
      break;
    }
    accum += segLen;
  }

  const hideNow = Boolean(motionPath.hideAtEnd && (finishedAll || cycleProgress >= 0.992));

  return {
    x,
    y,
    angleDeg,
    visible: !hideNow,
    progress: eased,
  };
}

export type EdgePathPreset = 'left-to-right' | 'right-to-left' | 'top-to-bottom' | 's-curve';

export function createEdgeToEdgeMotionPoints(
  frameWidth: number,
  frameHeight: number,
  elWidth: number,
  elHeight: number,
  elCenterY: number,
  elCenterX: number,
  preset: EdgePathPreset
): MotionPathPoint[] {
  const halfW = Math.max(12, Math.round(elWidth / 2));
  const halfH = Math.max(12, Math.round(elHeight / 2));
  const safeY = Math.max(halfH + 12, Math.min(frameHeight - halfH - 12, Math.round(elCenterY)));
  const safeX = Math.max(halfW + 12, Math.min(frameWidth - halfW - 12, Math.round(elCenterX)));

  switch (preset) {
    case 'left-to-right':
      return [
        { x: -halfW, y: safeY },
        { x: Math.round(frameWidth * 0.5), y: safeY },
        { x: frameWidth + halfW, y: safeY },
      ];
    case 'right-to-left':
      return [
        { x: frameWidth + halfW, y: safeY },
        { x: Math.round(frameWidth * 0.5), y: safeY },
        { x: -halfW, y: safeY },
      ];
    case 'top-to-bottom':
      return [
        { x: safeX, y: -halfH },
        { x: safeX, y: Math.round(frameHeight * 0.5) },
        { x: safeX, y: frameHeight + halfH },
      ];
    case 's-curve': {
      const steps = 16;
      const pts: MotionPathPoint[] = [];
      const padX = Math.max(36, Math.round(frameWidth * 0.18));
      const minX = padX;
      const maxX = Math.max(minX + 40, frameWidth - padX);
      const midX = (minX + maxX) / 2;
      const ampX = (maxX - minX) / 2;
      const topY = Math.max(24, halfH + 12);
      const botY = Math.max(topY + 40, frameHeight - halfH - 12);
      for (let i = 0; i <= steps; i += 1) {
        const t = i / steps;
        const y = Math.round(topY + (botY - topY) * t);
        const x = Math.round(midX + Math.sin(t * Math.PI * 2) * ampX);
        pts.push({ x, y });
      }
      return pts;
    }
  }
}

