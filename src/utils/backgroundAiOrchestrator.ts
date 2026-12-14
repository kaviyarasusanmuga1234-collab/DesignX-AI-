/**
 * Headless Background AI Orchestrator
 *
 * Runs all 10 specialized AI engines silently in the background without exposing
 * separate UI panels, tabs, or toolbar buttons:
 *  1. AI Text Detector & Local Humanizer
 *  2. Claude AI Coder (Command -> Agent -> Skill + CLAUDE.md)
 *  3. UI/UX Pro Max Design System & Automated UX Audit
 *  4. Editable Layered SVG Generator
 *  5. AI Chat & Google Search
 *  6. Web Research Synthesis
 *  7. Document / Spec Analyzer
 *  8. Audio Transcription
 *  9. Full Screen / Website Generator
 * 10. Mozilla Llamafile + VibeVoice Silent Local Fallback
 */

import { DesignElement, DesignFrame, DesignPage, DesignProject, DeviceType } from '../types/design';
import { analyzeAIText, humanizeTextLocally } from './aiTextDetector';
import {
  evaluateClaudeBestPractices,
  runDeterministicAgenticCommand,
  type SlashCommandId,
} from './agenticCoder';
import {
  auditFrameWithProMax,
  UI_UX_PRO_MAX_STYLES,
  type ProMaxStylePack,
} from './uiUxProMax';
import {
  analyzeDocumentFile,
  generateAISite,
  generateLayeredSVG,
  runWebResearch,
  sendChatMessage,
} from './aiClient';
import { queryLocalLlamafile, speakWithVibeVoice } from './offlineAiEngine';

export type BackgroundAiSkill =
  | 'detector'
  | 'coder'
  | 'promax'
  | 'layers'
  | 'research'
  | 'chat'
  | 'document'
  | 'transcribe'
  | 'site'
  | 'offline';

export interface BackgroundAiContext {
  project: DesignProject;
  activePage: DesignPage;
  activeFrame: DesignFrame | null;
  selectedElement: DesignElement | null;
  device: DeviceType;
}

export interface BackgroundAiExecutionResult {
  handled: boolean;
  skill?: BackgroundAiSkill;
  summary: string;
  detailedOutput: string;
  applyProMax?: {
    pack: ProMaxStylePack;
    scope: 'frame' | 'page' | 'project';
    fixUx: boolean;
  };
  insertSvg?: {
    title: string;
    svg: string;
    width: number;
    height: number;
  };
  insertCard?: {
    title: string;
    body: string;
  };
  generatedSite?: unknown;
  humanizeElementUpdates?: Array<{ frameId: string; elementId: string; text: string }>;
  spokenReply?: string;
}

/**
 * Classifies a natural-language user prompt (English or Tamil/Tanglish)
 * into one of the silent background AI engines, or null if it should run
 * as a direct visual canvas edit.
 */
export function detectBackgroundSkill(prompt: string): BackgroundAiSkill | null {
  const p = prompt.trim();
  if (!p) return null;
  const lower = p.toLowerCase();

  // 1. AI Text Detector / Humanizer
  if (
    /(ai\s*text\s*detect|detect\s*ai|check\s*ai\s*text|is\s+this\s+ai|humanize|ai\s*score|burstiness|stylometric|டெக்ஸ்ட்\s*டிடெக்ட்|ஏஐ\s*டெக்ஸ்ட்)/i.test(
      lower
    )
  ) {
    return 'detector';
  }

  // 2. Claude AI Coder (slash commands, tests, refactor, CLAUDE.md, code review)
  if (
    /^\/(explore|plan|implement|audit-ux|fix-bugs|write-tests|refactor)\b/i.test(lower) ||
    /(claude\s*(ai\s*)?coder|claude\.md|write\s*unit\s*test|generate\s*tests|refactor\s*(this\s*)?(code|component)|best\s*practice\s*audit|agentic\s*code|கிளாட்\s*கோடர்)/i.test(
      lower
    )
  ) {
    return 'coder';
  }

  // 3. UI/UX Pro Max Design System & UX Audit
  if (
    /(ui[\s/]*ux\s*pro\s*max|pro\s*max\s*style|design\s*system\s*pack|audit\s*ux|ux\s*audit|60-30-10|apply\s+(bento|fintech|glassmorphism|neumorphism|brutalist|cyberpunk|luxury|swiss|minimal|saas)\s*(style|theme|pack|design)|யுஐ\s*யுஎக்ஸ்\s*ப்ரோ)/i.test(
      lower
    )
  ) {
    return 'promax';
  }

  // 4. Editable Layered SVG Artwork / Logo / Vector Illustration
  if (
    /(editable\s*layer|layered\s*svg|vector\s*(logo|art|illustration|poster|icon|graphic)|create\s*(an?\s*)?(svg|logo|vector|illustration)|generate\s*(an?\s*)?(svg|logo|vector|illustration)|வெக்டர்|லோகோ\s*கிரியேட்)/i.test(
      lower
    ) &&
    !/(bg|background)\s*(img|image|photo)/i.test(lower)
  ) {
    return 'layers';
  }

  // 5. Web Research Synthesis
  if (
    /(web\s*research|research\s+(about|on|for)|competitor\s*analysis|market\s*research|search\s*the\s*web|வெப்\s*ரிசர்ச்|ரிசர்ச்\s*பண்ணு)/i.test(
      lower
    )
  ) {
    return 'research';
  }

  // 6. Analyze Document / Spec / PRD
  if (
    /(analyze\s*(this\s*)?(doc|document|prd|spec|brief|requirements)|summarize\s*(this\s*)?(doc|document|spec)|extract\s*requirements|டாகுமெண்ட்\s*அனலைஸ்)/i.test(
      lower
    )
  ) {
    return 'document';
  }

  // 7. Audio Transcription
  if (
    /(transcribe\s*(audio|voice|speech)|audio\s*to\s*text|டிரான்ஸ்க்ரைப்)/i.test(lower)
  ) {
    return 'transcribe';
  }

  // 8. Llamafile / VibeVoice voice readback or offline local inference check
  if (
    /(vibevoice|llamafile|speak\s*this|read\s*aloud|offline\s*ai\s*status|லாமா|வைப்\s*வாய்ஸ்)/i.test(
      lower
    )
  ) {
    return 'offline';
  }

  // 9. Full Website / Multi-screen Generator
  if (
    /(generate|create|build|make)\s+(a\s+|an\s+|me\s+a\s+)?(full\s+|complete\s+|multi[\s-]?page\s+)?(website|web\s*app|landing\s*page|ecommerce|e-commerce|saas\s*app|dashboard\s*app|portfolio\s*site|mobile\s*app|screens?)\b/i.test(
      lower
    ) ||
    /(வெப்சைட்|ஸ்கிரீன்)\s*(கிரியேட்|உருவாக்கு|பண்ணு)/i.test(lower)
  ) {
    return 'site';
  }

  // 10. General AI Chat & Search Q&A (informational questions without canvas edit verbs)
  if (
    /^(what\s+is|who\s+is|how\s+do|how\s+to|why\s+does|explain\s+|compare\s+|search\s+for\s+|tell\s+me\s+about\s+|ask\s+ai\s+)/i.test(
      lower
    )
  ) {
    return 'chat';
  }

  return null;
}

function matchProMaxPack(prompt: string): ProMaxStylePack {
  const lower = prompt.toLowerCase();
  const scored = UI_UX_PRO_MAX_STYLES.map((pack) => {
    let score = 0;
    const hay = `${pack.id} ${pack.name} ${pack.industry} ${pack.styleTag} ${pack.description}`.toLowerCase();
    for (const token of lower.split(/[^a-z0-9]+/)) {
      if (token.length >= 3 && hay.includes(token)) score += 2;
    }
    return { pack, score };
  }).sort((a, b) => b.score - a.score);

  return scored[0]?.score > 0 ? scored[0].pack : UI_UX_PRO_MAX_STYLES[0];
}

function pickSlashCommand(prompt: string): SlashCommandId {
  const lower = prompt.toLowerCase();
  if (lower.includes('/explore') || /explore|claude\.md|architecture|map/.test(lower)) return '/explore';
  if (lower.includes('/plan') || /plan|roadmap|blueprint/.test(lower)) return '/plan';
  if (lower.includes('/write-tests') || /test|vitest|jest|spec/.test(lower)) return '/write-tests';
  if (lower.includes('/audit-ux') || /audit|ux|accessibility|a11y/.test(lower)) return '/audit-ux';
  if (lower.includes('/fix-bugs') || /bug|fix|error|debug/.test(lower)) return '/fix-bugs';
  if (lower.includes('/refactor') || /refactor|clean|optimize/.test(lower)) return '/refactor';
  return '/implement';
}

/**
 * Executes a background AI engine automatically on demand without displaying any UI modal.
 */
export async function runBackgroundAiSkill(
  prompt: string,
  ctx: BackgroundAiContext,
  explicitSkill?: BackgroundAiSkill
): Promise<BackgroundAiExecutionResult> {
  const skill = explicitSkill || detectBackgroundSkill(prompt);
  if (!skill) {
    return { handled: false, summary: '', detailedOutput: '' };
  }

  // 1. AI TEXT DETECTOR & HUMANIZER
  if (skill === 'detector') {
    const quoted = prompt.match(/["“]([^"”]{10,})["”]/)?.[1];
    const shouldHumanize = /humanize|rewrite|natural|fix\s*ai|மனித/i.test(prompt);
    const frame = ctx.activeFrame || ctx.activePage.frames[0] || null;

    let targetText = quoted || '';
    const candidateElements: DesignElement[] = [];

    if (!targetText && ctx.selectedElement) {
      const t = [ctx.selectedElement.props.text, ctx.selectedElement.props.subtitle]
        .filter(Boolean)
        .join('. ');
      if (t.trim()) {
        targetText = t;
        candidateElements.push(ctx.selectedElement);
      }
    }

    if (!targetText && frame) {
      for (const el of frame.elements) {
        const t = [el.props.text, el.props.subtitle].filter(Boolean).join('. ').trim();
        if (t.length >= 12) {
          candidateElements.push(el);
        }
      }
      targetText = candidateElements
        .map((e) => [e.props.text, e.props.subtitle].filter(Boolean).join('. '))
        .join('\n');
    }

    if (!targetText.trim()) {
      const cleanedPrompt = prompt
        .replace(/^(detect|check|humanize|scan)\s*(ai\s*text)?[:\s]*/i, '')
        .trim();
      targetText = cleanedPrompt || 'No text found on the active screen to analyze.';
    }

    const report = analyzeAIText(targetText);
    const humanizeUpdates: Array<{ frameId: string; elementId: string; text: string }> = [];

    if (shouldHumanize && frame && candidateElements.length > 0) {
      for (const el of candidateElements) {
        if (el.props.text && el.props.text.trim().length > 8) {
          const rewritten = humanizeTextLocally(el.props.text);
          if (rewritten !== el.props.text) {
            humanizeUpdates.push({ frameId: frame.id, elementId: el.id, text: rewritten });
          }
        }
      }
    }

    const humanProb = Math.max(0, 100 - report.aiProbability);
    const humanizedSample = shouldHumanize ? humanizeTextLocally(targetText) : '';
    const summary = shouldHumanize
      ? `AI Text Detector: ${report.verdict} (${report.aiProbability}% AI / ${humanProb}% Human) — humanized ${humanizeUpdates.length || 1} text block(s).`
      : `AI Text Detector: ${report.verdict} — ${humanProb}% Human, ${report.aiProbability}% AI (${report.wordCount} words).`;

    const detailedOutput = [
      `[Background AI Text Detector]`,
      `Verdict: ${report.verdict} | Human: ${humanProb}% | AI: ${report.aiProbability}%`,
      `Words: ${report.wordCount} | Sentences: ${report.sentences.length}`,
      report.signals.length > 0
        ? `Top Signals: ${report.signals.slice(0, 3).map((s) => `${s.name}: ${s.value}`).join(', ')}`
        : '',
      shouldHumanize && humanizedSample ? `\nHumanized Output:\n${humanizedSample}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    return {
      handled: true,
      skill: 'detector',
      summary,
      detailedOutput,
      humanizeElementUpdates: humanizeUpdates.length > 0 ? humanizeUpdates : undefined,
      spokenReply: summary,
    };
  }

  // 2. CLAUDE AI CODER (Command -> Agent -> Skill + Llamafile local boost)
  if (skill === 'coder') {
    const slashCmd = pickSlashCommand(prompt);
    const base = runDeterministicAgenticCommand(slashCmd, prompt, ctx.project, ctx.activePage);
    const checks = evaluateClaudeBestPractices(ctx.project, ctx.activePage);
    const passed = checks.filter((c) => c.passed).length;

    let finalCode = base.code;
    let engineNote = 'Deterministic Agentic Engine';

    try {
      const localReply = await queryLocalLlamafile(
        `You are an open-source Claude Code agent running ${slashCmd}. Return clean TypeScript/React code.`,
        `${prompt}\nActive screen: ${ctx.activeFrame?.name || ctx.activePage.name}`
      );
      if (localReply && localReply.trim().length > 40) {
        finalCode = localReply.trim();
        engineNote = 'Local Llamafile + Claude Best-Practice Hooks';
      }
    } catch {
      // silent fallback to deterministic engine
    }

    const summary = `Claude Coder (${slashCmd}): Generated ${base.codeFilename} (${passed}/${checks.length} best-practice checks passed).`;
    const detailedOutput = [
      `[Background Claude AI Coder · ${slashCmd} · ${engineNote}]`,
      `File: ${base.codeFilename}`,
      `Plan:\n${base.planSteps.map((s, i) => `  ${i + 1}. ${s}`).join('\n')}`,
      `Verification: ${base.verificationSummary} (${passed}/${checks.length} checks passing)`,
      `\n--- ${base.codeFilename} ---\n${finalCode}`,
    ].join('\n');

    return {
      handled: true,
      skill: 'coder',
      summary,
      detailedOutput,
      spokenReply: `Claude AI Coder finished ${slashCmd} and generated ${base.codeFilename}.`,
    };
  }

  // 3. UI/UX PRO MAX DESIGN SYSTEM & UX AUDIT
  if (skill === 'promax') {
    const pack = matchProMaxPack(prompt);
    const scope: 'frame' | 'page' | 'project' = /entire\s*project|all\s*pages|full\s*project/i.test(prompt)
      ? 'project'
      : /page|all\s*frames/i.test(prompt)
        ? 'page'
        : 'frame';
    const findings = ctx.activeFrame ? auditFrameWithProMax(ctx.activeFrame) : [];
    const summary = `UI/UX Pro Max: Applied "${pack.name}" (${pack.styleTag}) to ${scope} & auto-fixed ${findings.length} UX issue(s).`;
    const detailedOutput = [
      `[Background UI/UX Pro Max]`,
      `Style Pack: ${pack.name} (${pack.industry} · ${pack.styleTag})`,
      `Palette: BG ${pack.tokens.background} | Surface ${pack.tokens.surface} | Accent ${pack.tokens.accent}`,
      `Typography: ${pack.typography.displayFont} / ${pack.typography.bodyFont}`,
      findings.length > 0
        ? `UX Audit Findings Fixed (${findings.length}):\n${findings.map((f) => `  - ${f.title}: ${f.detail}`).join('\n')}`
        : 'UX Audit: All touch targets, typography scales, and frame margins verified clean.',
    ].join('\n');

    return {
      handled: true,
      skill: 'promax',
      summary,
      detailedOutput,
      applyProMax: { pack, scope, fixUx: true },
      spokenReply: `Applied UI UX Pro Max ${pack.name} style to your ${scope}.`,
    };
  }

  // 4. EDITABLE LAYERED SVG GENERATOR
  if (skill === 'layers') {
    const aspect: '4:3' | '1:1' | '16:9' = /16:9|wide|banner|landscape/i.test(prompt)
      ? '16:9'
      : /1:1|square|icon|logo/i.test(prompt)
        ? '1:1'
        : '4:3';
    const res = await generateLayeredSVG(prompt, 'modern crisp editable vector artwork', aspect);
    const title = res.title || 'Editable Vector Layer';
    const summary = `Editable Layers: Generated "${title}" and placed it on the canvas.`;
    return {
      handled: true,
      skill: 'layers',
      summary,
      detailedOutput: `[Background Editable Layered SVG]\nCreated "${title}" (${res.width}x${res.height}px) and inserted directly onto your active frame.`,
      insertSvg: {
        title,
        svg: res.svg,
        width: res.width || 360,
        height: res.height || 260,
      },
      spokenReply: `Generated editable layered SVG "${title}" and placed it on the canvas.`,
    };
  }

  // 5. WEB RESEARCH SYNTHESIS
  if (skill === 'research') {
    const topic = prompt
      .replace(/^(do\s+|run\s+)?(web\s*research|research|search\s*the\s*web)\s*(on|about|for)?\s*/i, '')
      .trim() || prompt;
    try {
      const res = await runWebResearch(topic);
      const sourcesLine = res.sources?.length
        ? `\nSources:\n${res.sources.slice(0, 4).map((s) => `  - ${s.title}: ${s.uri}`).join('\n')}`
        : '';
      const shortSnippet = res.report.slice(0, 260).replace(/\s+/g, ' ');
      const shouldInsertCard = /(add|put|place|insert|card|canvas|on screen)/i.test(prompt);
      return {
        handled: true,
        skill: 'research',
        summary: `Web Research ready for "${topic}" (${res.sources?.length || 0} sources).`,
        detailedOutput: `[Background Web Research: ${topic}]\n${res.report}${sourcesLine}`,
        insertCard: shouldInsertCard ? { title: `Research: ${topic.slice(0, 36)}`, body: shortSnippet } : undefined,
        spokenReply: `Web research complete for ${topic}. ${shortSnippet.slice(0, 140)}`,
      };
    } catch {
      const fallback = await sendChatMessage({
        messages: [{ role: 'user', text: `Provide concise structured research notes on: ${topic}` }],
        model: 'gemini-3.5-flash-lite',
        useSearch: true,
      });
      return {
        handled: true,
        skill: 'research',
        summary: `Research synthesis ready for "${topic}".`,
        detailedOutput: `[Background Web Research: ${topic}]\n${fallback.text}`,
        spokenReply: `Research complete for ${topic}.`,
      };
    }
  }

  // 6. ANALYZE DOCUMENT / SPEC
  if (skill === 'document') {
    const cleaned = prompt
      .replace(/^(analyze|summarize|extract)\s*(this\s*)?(doc|document|prd|spec|brief)?[:\s]*/i, '')
      .trim();
    const contentToAnalyze =
      cleaned.length > 20
        ? cleaned
        : `Project: ${ctx.project.name}\nActive Page: ${ctx.activePage.name}\nFrames: ${ctx.activePage.frames
            .map((f) => `${f.name} (${f.elements.length} layers)`)
            .join(', ')}`;

    try {
      const base64 = btoa(unescape(encodeURIComponent(contentToAnalyze)));
      const res = await analyzeDocumentFile({
        fileBase64: base64,
        mimeType: 'text/plain',
        fileName: 'prompt-spec.txt',
        question: 'Summarize key product requirements, user flows, and actionable UI screens.',
        mode: /wireframe|screen/i.test(prompt) ? 'wireframe' : 'summarize',
      });
      const shouldInsertCard = /(card|canvas|add|place|screen)/i.test(prompt);
      return {
        handled: true,
        skill: 'document',
        summary: 'Document analysis completed in background.',
        detailedOutput: `[Background Document Analyzer]\n${res.analysis}`,
        insertCard: shouldInsertCard
          ? { title: 'Document Summary', body: res.analysis.slice(0, 260) }
          : undefined,
        spokenReply: 'Finished analyzing the document requirements.',
      };
    } catch {
      const fallback = await sendChatMessage({
        messages: [{ role: 'user', text: `Analyze and summarize this spec:\n${contentToAnalyze}` }],
        model: 'gemini-3.5-flash-lite',
        useSearch: false,
      });
      return {
        handled: true,
        skill: 'document',
        summary: 'Document summary ready.',
        detailedOutput: `[Background Document Analyzer]\n${fallback.text}`,
        spokenReply: 'Document analysis completed.',
      };
    }
  }

  // 7. TRANSCRIBE AUDIO
  if (skill === 'transcribe') {
    const msg =
      'Audio Transcription runs automatically via the floating Jarvis Voice Mic — tap the mic orb to speak in Tamil or English and transcribe live directly into commands.';
    return {
      handled: true,
      skill: 'transcribe',
      summary: msg,
      detailedOutput: `[Background Audio Transcription]\n${msg}`,
      spokenReply: 'Live audio transcription is always active through the Jarvis voice microphone.',
    };
  }

  // 8. LLAMAFILE + VIBEVOICE BACKGROUND ENGINE
  if (skill === 'offline') {
    const cleanText = prompt
      .replace(/^(speak\s*this|read\s*aloud|vibevoice|llamafile)[:\s]*/i, '')
      .trim();
    if (/speak|read\s*aloud|vibevoice|வாய்ஸ்/i.test(prompt) && cleanText) {
      speakWithVibeVoice(cleanText);
      return {
        handled: true,
        skill: 'offline',
        summary: `VibeVoice speaking in background.`,
        detailedOutput: `[Background VibeVoice]\nSpeaking: "${cleanText}"`,
      };
    }
    const localReply = await queryLocalLlamafile(
      'You are Jarvis Code Studio silent local assistant. Reply concisely.',
      cleanText || 'Confirm local Llamafile status.'
    );
    const out =
      localReply ||
      'Llamafile + VibeVoice background fallback is active silently (deterministic local engine + Web Speech ready with zero paid API keys).';
    return {
      handled: true,
      skill: 'offline',
      summary: localReply ? 'Local Llamafile responded in background.' : 'Offline local AI fallback is ready.',
      detailedOutput: `[Background Llamafile + VibeVoice]\n${out}`,
      spokenReply: out.slice(0, 140),
    };
  }

  // 9. FULL SCREEN / WEBSITE GENERATOR
  if (skill === 'site') {
    const targetDevice: DeviceType = /mobile|phone|ios|android|மொபைல்|போன்/i.test(prompt)
      ? 'mobile'
      : /tablet|ipad/i.test(prompt)
        ? 'tablet'
        : /desktop|laptop|web|டெஸ்க்டாப்|லேப்டாப்/i.test(prompt)
          ? 'desktop'
          : ctx.device;
    const rawSite = await generateAISite(prompt, targetDevice);
    return {
      handled: true,
      skill: 'site',
      summary: `Screen Generator created "${String((rawSite as { pageName?: string })?.pageName || 'New Screen')}" (${targetDevice}).`,
      detailedOutput: `[Background Screen Generator]\nBuilt editable ${targetDevice} screen layout for: "${prompt}" with automatic UI/UX Pro Max polish.`,
      generatedSite: rawSite,
      spokenReply: `Created your ${targetDevice} screens on the canvas.`,
    };
  }

  // 10. AI CHAT & GOOGLE SEARCH
  if (skill === 'chat') {
    const res = await sendChatMessage({
      messages: [{ role: 'user', text: prompt }],
      model: 'gemini-3.5-flash-lite',
      useSearch: true,
      systemPrompt:
        'You are Jarvis Code Studio background assistant. Give concise, accurate answers using search grounding when relevant.',
    });
    const sourcesLine = res.sources?.length
      ? `\nSources: ${res.sources.slice(0, 3).map((s) => s.title).join(' · ')}`
      : '';
    return {
      handled: true,
      skill: 'chat',
      summary: res.text.slice(0, 140) + (res.text.length > 140 ? '…' : ''),
      detailedOutput: `[Background AI Chat & Search]\n${res.text}${sourcesLine}`,
      spokenReply: res.text.slice(0, 180),
    };
  }

  return { handled: false, summary: '', detailedOutput: '' };
}

/**
 * Silent, non-destructive background quality pass that automatically applies
 * AI Text Detector humanization + UI/UX Pro Max micro-fixes on newly generated pages.
 */
export function applySilentBackgroundPolish(page: DesignPage): DesignPage {
  return {
    ...page,
    frames: page.frames.map((frame) => {
      const elements = frame.elements.map((el) => {
        let nextStyle = el.style;
        let nextProps = el.props;

        // UI/UX Pro Max background hygiene: guarantee readable typography & tap targets
        if (
          (el.type === 'text' || el.type === 'button' || el.type === 'input') &&
          nextStyle &&
          typeof nextStyle.fontSize === 'number' &&
          nextStyle.fontSize < 12
        ) {
          nextStyle = { ...nextStyle, fontSize: 13 };
        }

        // AI Text Detector background hygiene: humanize robotic long copy automatically
        if (nextProps?.subtitle && nextProps.subtitle.length >= 60) {
          const check = analyzeAIText(nextProps.subtitle);
          if (check.aiProbability >= 65) {
            nextProps = {
              ...nextProps,
              subtitle: humanizeTextLocally(nextProps.subtitle),
            };
          }
        }

        return {
          ...el,
          style: nextStyle,
          props: nextProps,
        };
      });

      return { ...frame, elements };
    }),
  };
}
