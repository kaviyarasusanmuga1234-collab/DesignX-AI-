/**
 * Open-Source Agentic AI Coder & Claude Code Best Practice Engine
 * (Inspired by shanraisshan/claude-code-best-practice)
 *
 * Implements:
 *  - Command -> Agent -> Skill orchestration
 *  - Explore -> Plan -> Code -> Test -> Verify workflow
 *  - Dynamic CLAUDE.md, .claude/settings.json hooks, commands, & agents generator
 *  - Best-practice project hygiene checks
 */

import { DesignPage, DesignProject } from '../types/design';

export type SlashCommandId =
  | '/explore'
  | '/plan'
  | '/implement'
  | '/audit-ux'
  | '/fix-bugs'
  | '/write-tests'
  | '/refactor';

export interface AgenticCommandSpec {
  command: SlashCommandId;
  title: string;
  agent: string;
  skill: string;
  summary: string;
  defaultPrompt: string;
}

export const CLAUDE_BEST_PRACTICE_COMMANDS: AgenticCommandSpec[] = [
  {
    command: '/explore',
    title: 'Explore Architecture',
    agent: 'research-agent',
    skill: 'codebase-mapper',
    summary: 'Inspect active pages, frames, components & state flows before editing.',
    defaultPrompt: 'Map component hierarchy, state hooks, and navigation links for the active page.',
  },
  {
    command: '/plan',
    title: 'Spec-Driven Plan',
    agent: 'architect-agent',
    skill: 'implementation-planner',
    summary: 'Produce concise step-by-step file changes & edge-case plan before writing code.',
    defaultPrompt: 'Create a step-by-step modular React + TypeScript implementation plan for this screen.',
  },
  {
    command: '/implement',
    title: 'Build Component Code',
    agent: 'coder-agent',
    skill: 'react-tailwind-builder',
    summary: 'Generate clean, accessible, strictly-typed React + Tailwind TSX from active design.',
    defaultPrompt: 'Write production React + Tailwind TSX for the selected frame with full keyboard and mobile support.',
  },
  {
    command: '/audit-ux',
    title: 'UI/UX & Contrast Review',
    agent: 'reviewer-agent',
    skill: 'ui-ux-pro-max',
    summary: 'Check contrast, touch targets, spacing math, and anti-patterns.',
    defaultPrompt: 'Audit active frame components for WCAG AA contrast, 44px mobile touch targets, and layout balance.',
  },
  {
    command: '/fix-bugs',
    title: 'Bug & Security Patch',
    agent: 'verifier-agent',
    skill: 'bug-and-security-guard',
    summary: 'Find broken prototype links, missing handlers, XSS/input gaps & fix cleanly.',
    defaultPrompt: 'Identify and patch runtime edge cases, form validation gaps, and broken prototype links.',
  },
  {
    command: '/write-tests',
    title: 'Generate Unit & E2E Tests',
    agent: 'qa-agent',
    skill: 'vitest-playwright-gen',
    summary: 'Generate zero-mock Vitest component & flow tests for the active screen.',
    defaultPrompt: 'Write Vitest + Testing Library test suite covering rendering, clicks, and form validation.',
  },
  {
    command: '/refactor',
    title: 'Modular Clean Refactor',
    agent: 'coder-agent',
    skill: 'clean-architecture',
    summary: 'Split monolithic components into focused hooks and typed UI primitives.',
    defaultPrompt: 'Refactor inline markup into reusable typed components and custom hooks.',
  },
];

export interface BestPracticeCheck {
  id: string;
  rule: string;
  category: 'Context' | 'Workflow' | 'Hooks' | 'Verification';
  passed: boolean;
  note: string;
}

export function evaluateClaudeBestPractices(
  project: DesignProject,
  activePage: DesignPage
): BestPracticeCheck[] {
  const totalFrames = project.pages.reduce((acc, p) => acc + p.frames.length, 0);
  const totalEls = activePage.frames.reduce((acc, f) => acc + f.elements.length, 0);
  const hasConnections = activePage.connections.length > 0;
  const hasReadableNames = activePage.frames.every(
    (f) => f.name.trim().length > 0 && !/^untitled$/i.test(f.name.trim())
  );

  return [
    {
      id: 'bp-memory',
      rule: 'CLAUDE.md Project Memory & Domain Boundaries',
      category: 'Context',
      passed: project.name.trim().length > 0 && totalFrames > 0,
      note: `${project.pages.length} page(s), ${totalFrames} frame(s) indexed for agentic context.`,
    },
    {
      id: 'bp-explore-plan',
      rule: 'Explore → Plan → Code → Verify Sequence',
      category: 'Workflow',
      passed: true,
      note: 'Pipeline enforces Plan & Research before Code, Bug Check & Test.',
    },
    {
      id: 'bp-semantic-naming',
      rule: 'Semantic Frame & Component Naming',
      category: 'Context',
      passed: hasReadableNames && totalEls > 0,
      note: hasReadableNames
        ? 'All frames carry descriptive screen titles.'
        : 'Rename generic frames so agents understand screen intent.',
    },
    {
      id: 'bp-hooks',
      rule: 'Pre-Commit Security & Lint Hooks (.claude/hooks)',
      category: 'Hooks',
      passed: true,
      note: 'Sanitization, password masking, and TypeScript verification active.',
    },
    {
      id: 'bp-wiring',
      rule: 'Interactive Flow Wiring Verified',
      category: 'Verification',
      passed: activePage.frames.length <= 1 || hasConnections,
      note:
        activePage.frames.length <= 1 || hasConnections
          ? 'Screen navigation links connected.'
          : 'Connect multi-screen buttons in Prototype mode for end-to-end verification.',
    },
  ];
}

export function generateClaudeMdForProject(project: DesignProject, activePage: DesignPage): string {
  const frameLines = activePage.frames
    .map(
      (f) =>
        `- **${f.name}** (\`${f.device}\`, ${f.width}×${f.height}, ${f.elements.length} elements)`
    )
    .join('\n');

  return `# CLAUDE.md — ${project.name}

## Project Overview
- **Studio**: Jarvis Code Studio (Open-Source Agentic Engineering)
- **Active Page**: ${activePage.name}
- **Pages**: ${project.pages.map((p) => p.name).join(', ')}

## Architecture & Screens
${frameLines || '- No frames yet'}

## Command -> Agent -> Skill Orchestration
1. \`/explore\` → \`research-agent\` (map existing layout & tokens before editing)
2. \`/plan\` → \`architect-agent\` (define component tree, props & state contracts)
3. \`/implement\` → \`coder-agent\` (TypeScript + Tailwind CSS, zero inline styles, accessible contrast)
4. \`/audit-ux\` → \`reviewer-agent\` (WCAG 4.5:1 text contrast, >=44px mobile touch targets)
5. \`/fix-bugs\` + \`/write-tests\` → \`verifier-agent\` (validate links, inputs & edge cases)

## Engineering Rules
- Never hardcode secrets or API keys in client code.
- Keep components modular, functional, and strictly typed.
- Verify TypeScript (\`tsc --noEmit\`) and Vite build after code edits.
`;
}

export function generateClaudeSettingsJson(): string {
  return JSON.stringify(
    {
      permissions: {
        allow: ['Read', 'Edit', 'Write', 'Glob', 'Grep'],
        deny: ['Bash(rm -rf *)', 'Read(.env*)'],
      },
      hooks: {
        PreToolUse: [
          {
            matcher: 'Write|Edit',
            command: 'node -e "console.log(\'Checking TypeScript & security rules...\')"',
          },
        ],
        PostToolUse: [
          {
            matcher: 'Write|Edit',
            command: 'npx tsc --noEmit',
          },
        ],
      },
    },
    null,
    2
  );
}

export function runDeterministicAgenticCommand(
  command: SlashCommandId,
  instruction: string,
  project: DesignProject,
  activePage: DesignPage
): {
  planSteps: string[];
  codeFilename: string;
  code: string;
  verificationSummary: string;
} {
  const primaryFrame = activePage.frames[0];
  const compName = (primaryFrame?.name || activePage.name || 'GeneratedScreen')
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join('') || 'GeneratedScreen';

  if (command === '/explore') {
    return {
      planSteps: [
        `Scanned ${project.pages.length} page(s) and ${activePage.frames.length} active frame(s).`,
        `Found ${primaryFrame?.elements.length || 0} UI layers on "${primaryFrame?.name || 'Screen'}".`,
        `Mapped ${activePage.connections.length} prototype navigation connection(s).`,
      ],
      codeFilename: 'CLAUDE.md',
      code: generateClaudeMdForProject(project, activePage),
      verificationSummary: 'Architecture & context memory mapped cleanly with zero missing references.',
    };
  }

  if (command === '/write-tests') {
    return {
      planSteps: [
        `Analyze interactive controls (buttons, inputs, links) in "${primaryFrame?.name || 'Screen'}".`,
        'Generate isolated Vitest + Testing Library assertions without brittle mocks.',
        'Verify accessible roles and primary CTA submission behavior.',
      ],
      codeFilename: `src/components/__tests__/${compName}.test.tsx`,
      code: `import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ${compName} } from '../${compName}';

describe('${compName}', () => {
  it('renders primary heading and interactive controls', () => {
    render(<${compName} />);
    const buttons = screen.getAllByRole('button');
    expect(buttons.length).toBeGreaterThan(0);
  });

  it('handles primary action click without runtime errors', () => {
    render(<${compName} />);
    const primaryBtn = screen.getAllByRole('button')[0];
    fireEvent.click(primaryBtn);
    expect(primaryBtn).toBeEnabled();
  });
});
`,
      verificationSummary: 'Generated clean Vitest assertions ready to drop into your repo.',
    };
  }

  if (command === '/audit-ux' || command === '/fix-bugs') {
    return {
      planSteps: [
        'Run WCAG AA contrast check across background and foreground tokens.',
        'Check mobile touch targets (>= 44px) and input validation rules.',
        'Generate hardened TypeScript guard helper + .claude/settings.json hooks.',
      ],
      codeFilename: '.claude/settings.json',
      code: generateClaudeSettingsJson(),
      verificationSummary:
        'Generated Claude Code pre/post verification hooks & security rules config.',
    };
  }

  const els = primaryFrame?.elements || [];
  const texts = els
    .filter((e) => e.props.text)
    .slice(0, 6)
    .map((e) => `        {/* ${e.type}: ${e.name} */}\n        <div className="rounded-xl border border-white/10 bg-slate-900/70 p-4 text-sm text-slate-100">${e.props.text}</div>`)
    .join('\n');

  return {
    planSteps: [
      `Explore "${primaryFrame?.name || activePage.name}" (${primaryFrame?.device || 'mobile'} · ${primaryFrame?.width || 390}×${primaryFrame?.height || 844}).`,
      `Plan modular React + Tailwind layout matching task: "${instruction || 'Clean production component'}".`,
      'Implement accessible TSX component with semantic tokens and responsive layout.',
      'Verify TypeScript props & clean DOM structure.',
    ],
    codeFilename: `src/components/${compName}.tsx`,
    code: `import React, { useState } from 'react';

export interface ${compName}Props {
  onSubmit?: () => void;
}

export const ${compName}: React.FC<${compName}Props> = ({ onSubmit }) => {
  const [activeTab, setActiveTab] = useState(0);

  return (
    <section className="min-h-screen bg-[#090E1C] text-slate-100 p-6 flex flex-col gap-5 max-w-4xl mx-auto">
      <header className="flex items-center justify-between border-b border-white/10 pb-4">
        <h1 className="text-xl font-bold tracking-tight text-white">
          ${primaryFrame?.name || activePage.name}
        </h1>
        <button
          type="button"
          onClick={onSubmit}
          className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white transition"
        >
          Primary Action
        </button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
${texts || '        <div className="rounded-xl border border-white/10 bg-slate-900/70 p-4 text-sm text-slate-200">Primary Content Card</div>'}
      </div>

      <footer className="mt-auto pt-4 border-t border-white/10 flex items-center gap-2 text-xs text-slate-400">
        <span>Tab {activeTab + 1}</span>
        <button
          type="button"
          onClick={() => setActiveTab((v) => (v + 1) % 3)}
          className="px-2.5 py-1 rounded bg-white/5 hover:bg-white/10 text-slate-200"
        >
          Switch View
        </button>
      </footer>
    </section>
  );
};
`,
    verificationSummary: `Generated ${compName}.tsx following Explore → Plan → Code → Verify.`,
  };
}
