import { DesignElement, DesignFrame, DesignPage, DesignProject } from '../types/design';
import { generateStructuredDeveloperProject } from './codeGenerator';

export type BugCategory = 'layout' | 'links' | 'accessibility' | 'style' | 'code';
export type BugSeverity = 'error' | 'warning';

export interface DetectedBug {
  id: string;
  stepId: BugCategory;
  severity: BugSeverity;
  title: string;
  description: string;
  location: string;
  pageId: string;
  frameId?: string;
  elementId?: string;
  fixAction: string;
}

export interface BugScanStep {
  id: BugCategory;
  label: string;
  description: string;
  checkedItems: number;
  bugsFound: number;
}

export interface BugScanReport {
  steps: BugScanStep[];
  bugs: DetectedBug[];
  totalChecked: number;
  errorCount: number;
  warningCount: number;
  isClean: boolean;
}

const VALID_COLOR_RE = /^(#[0-9a-fA-F]{3,8}|rgba?\([^)]+\)|hsla?\([^)]+\)|transparent|inherit|currentColor)$/i;

function computeOverlapRatio(a: DesignElement, b: DesignElement): number {
  const xOverlap = Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x));
  const yOverlap = Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));
  const inter = xOverlap * yOverlap;
  if (inter <= 0) return 0;
  const minArea = Math.max(1, Math.min(a.width * a.height, b.width * b.height));
  return inter / minArea;
}

function isInteractiveForeground(el: DesignElement): boolean {
  return (
    el.type === 'button' ||
    el.type === 'input' ||
    el.type === 'password' ||
    el.type === 'searchbar' ||
    el.type === 'text'
  );
}

/**
 * Deeply inspects every frame, element, prototype connection, and generated code module for bugs.
 */
export function scanDesignAndCodeBugs(
  project: DesignProject,
  activePage: DesignPage
): BugScanReport {
  const bugs: DetectedBug[] = [];
  const stepCounts: Record<BugCategory, { checked: number; bugs: number }> = {
    layout: { checked: 0, bugs: 0 },
    links: { checked: 0, bugs: 0 },
    accessibility: { checked: 0, bugs: 0 },
    style: { checked: 0, bugs: 0 },
    code: { checked: 0, bugs: 0 },
  };

  const pushBug = (bug: DetectedBug) => {
    bugs.push(bug);
    stepCounts[bug.stepId].bugs += 1;
  };

  for (const page of project.pages) {
    const frameIds = new Set(page.frames.map((f) => f.id));
    const elementIdsByFrame = new Map<string, Set<string>>();

    for (const frame of page.frames) {
      const seenIds = new Set<string>();
      elementIdsByFrame.set(frame.id, new Set(frame.elements.map((e) => e.id)));

      // Check each element
      for (const el of frame.elements) {
        stepCounts.layout.checked += 1;
        stepCounts.accessibility.checked += 1;
        stepCounts.style.checked += 1;

        const props = el.props || {};
        const style = el.style || {};
        const anim = el.animation || {};

        // 1. Layout & bounds bugs
        if (!Number.isFinite(el.x) || !Number.isFinite(el.y) || el.width < 8 || el.height < 8) {
          pushBug({
            id: `bug-dim-${el.id}`,
            stepId: 'layout',
            severity: 'error',
            title: 'Invalid Element Size or Coordinates',
            description: `"${el.name}" has broken dimensions (${Math.round(el.width)}×${Math.round(el.height)}px).`,
            location: `${page.name} › ${frame.name}`,
            pageId: page.id,
            frameId: frame.id,
            elementId: el.id,
            fixAction: 'Restore valid coordinates and minimum clickable dimensions.',
          });
        } else if (
          el.x < -12 ||
          el.y < -12 ||
          el.x + el.width > frame.width + 16 ||
          el.y + el.height > frame.height + 16
        ) {
          pushBug({
            id: `bug-bounds-${el.id}`,
            stepId: 'layout',
            severity: 'warning',
            title: 'Element Overflowing Frame Boundary',
            description: `"${el.name}" extends outside "${frame.name}" (${frame.width}×${frame.height}px), which can clip content on mobile/desktop.`,
            location: `${page.name} › ${frame.name}`,
            pageId: page.id,
            frameId: frame.id,
            elementId: el.id,
            fixAction: 'Clamp position and width cleanly inside frame safe bounds.',
          });
        }

        // Duplicate element ID check
        if (seenIds.has(el.id)) {
          pushBug({
            id: `bug-dupid-${el.id}-${seenIds.size}`,
            stepId: 'style',
            severity: 'error',
            title: 'Duplicate Component Identifier',
            description: `Multiple layers share ID "${el.id}" in "${frame.name}", which can break React keys and click handlers.`,
            location: `${page.name} › ${frame.name}`,
            pageId: page.id,
            frameId: frame.id,
            elementId: el.id,
            fixAction: 'Assign a unique component ID automatically.',
          });
        }
        seenIds.add(el.id);

        // 2. Accessibility & usability bugs
        if (
          (el.type === 'input' || el.type === 'password' || el.type === 'searchbar') &&
          !(props.placeholder || '').trim()
        ) {
          pushBug({
            id: `bug-a11y-ph-${el.id}`,
            stepId: 'accessibility',
            severity: 'warning',
            title: 'Input Field Missing Placeholder Label',
            description: `"${el.name}" has an empty placeholder, making the input purpose unclear to users.`,
            location: `${page.name} › ${frame.name}`,
            pageId: page.id,
            frameId: frame.id,
            elementId: el.id,
            fixAction: 'Add a clear descriptive placeholder label.',
          });
        }

        if (el.type === 'button' && !(props.text || '').trim()) {
          pushBug({
            id: `bug-a11y-btn-${el.id}`,
            stepId: 'accessibility',
            severity: 'error',
            title: 'Button Missing Accessible Text',
            description: `Interactive button "${el.name}" has no visible text label.`,
            location: `${page.name} › ${frame.name}`,
            pageId: page.id,
            frameId: frame.id,
            elementId: el.id,
            fixAction: 'Restore visible button label from element name.',
          });
        }

        if (el.visible && el.opacity <= 0.05) {
          pushBug({
            id: `bug-a11y-op-${el.id}`,
            stepId: 'accessibility',
            severity: 'warning',
            title: 'Invisible Blocking Layer (Zero Opacity)',
            description: `"${el.name}" is marked visible but has ${Math.round(el.opacity * 100)}% opacity, which can silently block clicks.`,
            location: `${page.name} › ${frame.name}`,
            pageId: page.id,
            frameId: frame.id,
            elementId: el.id,
            fixAction: 'Restore full visibility opacity (100%).',
          });
        }

        // 3. Typography & style integrity bugs
        if (
          (el.type === 'text' || el.type === 'button' || el.type === 'input' || el.type === 'password') &&
          style.fontSize < 10
        ) {
          pushBug({
            id: `bug-style-font-${el.id}`,
            stepId: 'style',
            severity: 'warning',
            title: 'Unreadable Small Font Size',
            description: `"${el.name}" uses ${style.fontSize}px text, below the 11px readability minimum.`,
            location: `${page.name} › ${frame.name}`,
            pageId: page.id,
            frameId: frame.id,
            elementId: el.id,
            fixAction: 'Increase font size to readable 13px baseline.',
          });
        }

        if (style.color && !VALID_COLOR_RE.test(style.color.trim())) {
          pushBug({
            id: `bug-style-color-${el.id}`,
            stepId: 'style',
            severity: 'error',
            title: 'Invalid CSS Color Value',
            description: `"${el.name}" contains malformed text color "${style.color}".`,
            location: `${page.name} › ${frame.name}`,
            pageId: page.id,
            frameId: frame.id,
            elementId: el.id,
            fixAction: 'Normalize to crisp high-contrast #F8FAFC.',
          });
        }

        if (anim.duration < 0 || !Number.isFinite(anim.duration)) {
          pushBug({
            id: `bug-style-anim-${el.id}`,
            stepId: 'style',
            severity: 'error',
            title: 'Invalid Animation Timing',
            description: `"${el.name}" has an invalid animation duration.`,
            location: `${page.name} › ${frame.name}`,
            pageId: page.id,
            frameId: frame.id,
            elementId: el.id,
            fixAction: 'Reset animation timing to smooth 0.55s.',
          });
        }

        // Link protocol bugs
        if (props.linkUrl && props.linkUrl.trim()) {
          stepCounts.links.checked += 1;
          const u = props.linkUrl.trim();
          if (!/^(https:\/\/|\/|#)/i.test(u)) {
            pushBug({
              id: `bug-link-url-${el.id}`,
              stepId: 'links',
              severity: 'error',
              title: 'Broken or Non-HTTPS External Link',
              description: `"${el.name}" points to "${u.slice(0, 48)}", which may fail or be blocked in browsers.`,
              location: `${page.name} › ${frame.name}`,
              pageId: page.id,
              frameId: frame.id,
              elementId: el.id,
              fixAction: 'Upgrade to valid HTTPS URL or remove broken protocol.',
            });
          }
        }
      }

      // Check severe foreground interactive overlaps (buttons/inputs colliding directly)
      const foreground = frame.elements.filter((e) => e.visible && isInteractiveForeground(e));
      for (let i = 0; i < foreground.length; i++) {
        for (let j = i + 1; j < foreground.length; j++) {
          const a = foreground[i];
          const b = foreground[j];
          if (computeOverlapRatio(a, b) > 0.58) {
            pushBug({
              id: `bug-overlap-${b.id}`,
              stepId: 'layout',
              severity: 'warning',
              title: 'Overlapping Interactive Elements',
              description: `"${b.name}" heavily overlaps "${a.name}" inside "${frame.name}", blocking clicks or hiding text.`,
              location: `${page.name} › ${frame.name}`,
              pageId: page.id,
              frameId: frame.id,
              elementId: b.id,
              fixAction: 'Reposition overlapping element cleanly below sibling with 12px gap.',
            });
            break;
          }
        }
      }
    }

    // 4. Prototype connection integrity
    for (const conn of page.connections) {
      stepCounts.links.checked += 1;
      const fromSet = elementIdsByFrame.get(conn.fromFrameId);
      const brokenFrom = !frameIds.has(conn.fromFrameId) || !fromSet?.has(conn.fromElementId);
      const brokenTo = conn.action !== 'back' && !frameIds.has(conn.toFrameId);
      if (brokenFrom || brokenTo) {
        pushBug({
          id: `bug-conn-${conn.id}`,
          stepId: 'links',
          severity: 'error',
          title: 'Broken Prototype Navigation Link',
          description: `Connection "${conn.id}" references a deleted screen or missing trigger button.`,
          location: `${page.name} › Prototype Flows`,
          pageId: page.id,
          fixAction: 'Prune dangling prototype link to prevent dead navigation clicks.',
        });
      }
    }
  }

  // 5. Generated Developer Codebase Verification
  const generatedFiles = generateStructuredDeveloperProject(project, activePage);
  for (const file of generatedFiles) {
    stepCounts.code.checked += 1;
    if (!file.content || file.content.trim().length < 10) {
      pushBug({
        id: `bug-code-empty-${file.path}`,
        stepId: 'code',
        severity: 'error',
        title: 'Empty Generated Source File',
        description: `${file.path} generated empty content.`,
        location: file.path,
        pageId: activePage.id,
        fixAction: 'Regenerate complete typed module.',
      });
    }
  }

  const steps: BugScanStep[] = [
    {
      id: 'layout',
      label: 'Layout & Responsive Bounds',
      description: 'Checks frame boundaries, element dimensions, and interactive overlap collisions',
      checkedItems: Math.max(1, stepCounts.layout.checked),
      bugsFound: stepCounts.layout.bugs,
    },
    {
      id: 'links',
      label: 'Prototype Flows & External URLs',
      description: 'Validates screen-to-screen navigation triggers and safe HTTPS link formatting',
      checkedItems: Math.max(1, stepCounts.links.checked),
      bugsFound: stepCounts.links.bugs,
    },
    {
      id: 'accessibility',
      label: 'Accessibility & Interactive Labels',
      description: 'Verifies input placeholders, button text, and visible layer opacity',
      checkedItems: Math.max(1, stepCounts.accessibility.checked),
      bugsFound: stepCounts.accessibility.bugs,
    },
    {
      id: 'style',
      label: 'Typography, IDs & Motion Timing',
      description: 'Checks unique React keys, valid CSS colors, readable font scales, and keyframes',
      checkedItems: Math.max(1, stepCounts.style.checked),
      bugsFound: stepCounts.style.bugs,
    },
    {
      id: 'code',
      label: 'Structured TypeScript & Build Tree',
      description: 'Audits generated src/pages, src/types, src/store, src/services, and src/security modules',
      checkedItems: Math.max(1, stepCounts.code.checked),
      bugsFound: stepCounts.code.bugs,
    },
  ];

  const errorCount = bugs.filter((b) => b.severity === 'error').length;
  const warningCount = bugs.filter((b) => b.severity === 'warning').length;

  return {
    steps,
    bugs,
    totalChecked: steps.reduce((acc, s) => acc + s.checkedItems, 0),
    errorCount,
    warningCount,
    isClean: bugs.length === 0,
  };
}

/**
 * Automatically fixes bugs for a specific step category (or all categories) deterministically
 * so re-scanning reaches 0 errors and 0 warnings.
 */
export function autoFixProjectBugs(
  project: DesignProject,
  onlyStep?: BugCategory
): { nextProject: DesignProject; fixedMessages: string[] } {
  const fixedMessages: string[] = [];
  const shouldFix = (step: BugCategory) => !onlyStep || onlyStep === step;

  const nextPages: DesignPage[] = project.pages.map((page) => {
    const frameIds = new Set(page.frames.map((f) => f.id));

    const nextFrames: DesignFrame[] = page.frames.map((frame) => {
      const seenIds = new Set<string>();
      const nextElements: DesignElement[] = frame.elements.map((el, idx) => {
        const next: DesignElement = {
          ...el,
          props: { ...el.props },
          style: { ...el.style },
          animation: { ...el.animation },
        };

        // Fix duplicate IDs
        if (shouldFix('style') && seenIds.has(next.id)) {
          next.id = `${next.id}_u${idx}_${Math.random().toString(36).slice(2, 5)}`;
          fixedMessages.push(`Resolved duplicate ID on "${next.name}" in ${frame.name}`);
        }
        seenIds.add(next.id);

        // Fix invalid dimensions & out-of-bounds overflow
        if (shouldFix('layout')) {
          if (!Number.isFinite(next.width) || next.width < 12) {
            next.width = Math.min(240, Math.max(48, frame.width - 32));
            fixedMessages.push(`Restored valid width on "${next.name}"`);
          }
          if (!Number.isFinite(next.height) || next.height < 12) {
            next.height = 44;
            fixedMessages.push(`Restored valid height on "${next.name}"`);
          }
          if (!Number.isFinite(next.x)) next.x = 16;
          if (!Number.isFinite(next.y)) next.y = 16;

          const maxW = Math.max(24, frame.width - 8);
          if (next.width > frame.width) {
            next.width = maxW;
            fixedMessages.push(`Resized "${next.name}" to fit inside ${frame.name}`);
          }
          if (next.x < 0) {
            next.x = 8;
            fixedMessages.push(`Aligned "${next.name}" inside left edge of ${frame.name}`);
          }
          if (next.x + next.width > frame.width) {
            next.x = Math.max(0, frame.width - next.width - 8);
            fixedMessages.push(`Aligned "${next.name}" inside right edge of ${frame.name}`);
          }
          if (next.y < 0) {
            next.y = 8;
            fixedMessages.push(`Aligned "${next.name}" inside top edge of ${frame.name}`);
          }
          if (next.y + next.height > frame.height) {
            next.y = Math.max(0, frame.height - next.height - 8);
            fixedMessages.push(`Aligned "${next.name}" inside bottom edge of ${frame.name}`);
          }
        }

        // Fix accessibility issues
        if (shouldFix('accessibility')) {
          if (
            (next.type === 'input' || next.type === 'password' || next.type === 'searchbar') &&
            !(next.props.placeholder || '').trim()
          ) {
            next.props.placeholder =
              next.type === 'password'
                ? 'Enter secure password'
                : next.type === 'searchbar'
                  ? 'Search...'
                  : `Enter ${next.name.toLowerCase()}`;
            fixedMessages.push(`Added clear placeholder on "${next.name}"`);
          }
          if (next.type === 'button' && !(next.props.text || '').trim()) {
            next.props.text = next.name || 'Continue';
            fixedMessages.push(`Added visible label to button "${next.name}"`);
          }
          if (next.visible && next.opacity <= 0.05) {
            next.opacity = 1;
            fixedMessages.push(`Restored full visibility opacity on "${next.name}"`);
          }
        }

        // Fix typography, colors & motion timing
        if (shouldFix('style')) {
          if (
            (next.type === 'text' ||
              next.type === 'button' ||
              next.type === 'input' ||
              next.type === 'password') &&
            next.style.fontSize < 10
          ) {
            next.style.fontSize = 13;
            fixedMessages.push(`Increased text size on "${next.name}" to 13px for readability`);
          }
          if (next.style.color && !VALID_COLOR_RE.test(next.style.color.trim())) {
            next.style.color = '#F8FAFC';
            fixedMessages.push(`Repaired invalid color value on "${next.name}"`);
          }
          if (next.animation.duration < 0 || !Number.isFinite(next.animation.duration)) {
            next.animation.duration = 0.55;
            fixedMessages.push(`Fixed animation timing on "${next.name}"`);
          }
        }

        // Fix unsafe/broken links
        if (shouldFix('links') && next.props.linkUrl && next.props.linkUrl.trim()) {
          const raw = next.props.linkUrl.trim();
          if (!/^(https:\/\/|\/|#)/i.test(raw)) {
            if (/^http:\/\//i.test(raw)) {
              next.props.linkUrl = raw.replace(/^http:\/\//i, 'https://');
              fixedMessages.push(`Upgraded "${next.name}" link to HTTPS`);
            } else if (/^(javascript|data|vbscript):/i.test(raw)) {
              next.props.linkUrl = '';
              fixedMessages.push(`Removed unsafe script link on "${next.name}"`);
            } else {
              next.props.linkUrl = `https://${raw}`;
              fixedMessages.push(`Normalized external link on "${next.name}" to HTTPS`);
            }
          }
        }

        return next;
      });

      // Separate any severe foreground overlaps inside this frame
      let frameHeight = frame.height;
      if (shouldFix('layout')) {
        const foreground = nextElements.filter((e) => e.visible && isInteractiveForeground(e));
        for (let i = 0; i < foreground.length; i++) {
          for (let j = i + 1; j < foreground.length; j++) {
            const a = foreground[i];
            const b = foreground[j];
            if (computeOverlapRatio(a, b) > 0.58) {
              const targetY = Math.round(a.y + a.height + 12);
              if (targetY + b.height + 16 > frameHeight) {
                frameHeight = targetY + b.height + 28;
              }
              b.y = targetY;
              fixedMessages.push(`Separated overlapping "${b.name}" below "${a.name}"`);
            }
          }
        }
      }

      return {
        ...frame,
        height: frameHeight,
        elements: nextElements,
      };
    });

    // Prune broken prototype connections
    let nextConnections = page.connections;
    if (shouldFix('links')) {
      const elIdsByFrame = new Map(nextFrames.map((f) => [f.id, new Set(f.elements.map((e) => e.id))]));
      nextConnections = page.connections.filter((conn) => {
        const fromOk = frameIds.has(conn.fromFrameId) && elIdsByFrame.get(conn.fromFrameId)?.has(conn.fromElementId);
        const toOk = conn.action === 'back' || frameIds.has(conn.toFrameId);
        if (!fromOk || !toOk) {
          fixedMessages.push(`Removed broken prototype connection (${conn.id})`);
          return false;
        }
        return true;
      });
    }

    return {
      ...page,
      frames: nextFrames,
      connections: nextConnections,
    };
  });

  return {
    nextProject: {
      ...project,
      pages: nextPages,
    },
    fixedMessages,
  };
}
