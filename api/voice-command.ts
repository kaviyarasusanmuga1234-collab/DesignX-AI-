import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

interface VercelReq {
  method?: string;
  body?: unknown;
}

interface VercelRes {
  status: (code: number) => VercelRes;
  json: (data: unknown) => void;
  setHeader: (key: string, value: string) => void;
  end: (data?: string) => void;
}

function parseBody(raw: unknown): Record<string, unknown> {
  if (!raw) return {};
  if (Buffer.isBuffer(raw)) {
    try {
      return JSON.parse(raw.toString('utf8')) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  if (typeof raw === 'object') {
    return raw as Record<string, unknown>;
  }
  return {};
}

function extractJsonSafe(text: string): {
  spokenReply?: string;
  toolCalls?: Array<{ name: string; argsJson?: string; args?: Record<string, unknown> }>;
} {
  const trimmed = String(text || '').trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = (fenced ? fenced[1] : trimmed).trim();
  try {
    return JSON.parse(candidate);
  } catch {
    const firstObj = candidate.indexOf('{');
    const lastObj = candidate.lastIndexOf('}');
    if (firstObj !== -1 && lastObj > firstObj) {
      try {
        return JSON.parse(candidate.slice(firstObj, lastObj + 1));
      } catch {
        return {};
      }
    }
    return {};
  }
}

export default async function handler(req: VercelReq, res: VercelRes) {
  res.setHeader('Content-Type', 'application/json');

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const body = parseBody(req.body) as {
    transcript?: string;
    lang?: string;
    history?: Array<{ role: 'user' | 'assistant'; text: string }>;
    studioContext?: {
      activeDevice?: string;
      frameWidth?: number;
      frameHeight?: number;
      frameName?: string;
      selectedElementName?: string;
      selectedElementType?: string;
      elementsSummary?: Array<{ name: string; type: string; text?: string }>;
    };
  };

  const transcript = String(body.transcript || '').trim();
  if (!transcript) {
    res.status(400).json({ error: 'Missing voice transcript.' });
    return;
  }

  const requestedLang = String(body.lang || 'en-US').trim();
  const hasTamilScript = /[\u0B80-\u0BFF]/.test(transcript);
  const hasTanglishCue =
    /\b(vanakkam|epdi|eppadi|irukka|irukkinga|pesu|tamil|sollu|pannu|maathu|venum|podu|vaingo|kodu|enna|yaaru|nanri|nandri)\b/i.test(
      transcript
    );
  const isTamilMode = requestedLang === 'ta-IN' || hasTamilScript || hasTanglishCue;

  const apiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
  if (!apiKey) {
    res.status(200).json({
      spokenReply: '',
      toolCalls: [],
      fallback: true,
      warning: 'GEMINI_API_KEY not configured; using instant local voice engine.',
    });
    return;
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const ctx = body.studioContext || {};
    const elementsList = Array.isArray(ctx.elementsSummary) && ctx.elementsSummary.length
      ? ctx.elementsSummary
          .slice(0, 24)
          .map((e) => `- ${e.name} [${e.type}]${e.text ? ` text="${e.text}"` : ''}`)
          .join('\n')
      : '- (none listed)';

    const historyText =
      Array.isArray(body.history) && body.history.length
        ? body.history
            .slice(-6)
            .map((h) => `${h.role === 'assistant' ? 'Jarvis' : 'User'}: ${String(h.text || '').slice(0, 180)}`)
            .join('\n')
        : '';

    const languageRule = isTamilMode
      ? `LANGUAGE RULE (CRITICAL):
- The user is communicating in TAMIL (ta-IN / Tamil / Tanglish).
- You MUST ALWAYS write "spokenReply" in natural, warm, friendly, fluent TAMIL SCRIPT (தமிழ்), 1-2 short natural sentences! Never reply in English when Tamil mode is active.
- Example conversational replies: "வணக்கம்! நான் உங்கள் டிசைன் அசிஸ்டன்ட் ஜார்விஸ். இன்று என்ன டிசைன் செய்யலாம்?", "பட்டன் நிறத்தை சிவப்பாக மாற்றிவிட்டேன்."`
      : `LANGUAGE RULE:
- Write "spokenReply" in natural, warm conversational English (1-2 short sentences).`;

    const systemPrompt = `You are Jarvis, the unrestricted AI Design Architect & Conversational Voice Assistant inside DesignX Studio.
You have FULL PERMISSIONS across every tool, canvas element, frame, media background, theme engine, animation studio, JS script attachment, input validation, color replacement, security upgrade, and project runner — identical to Gemini Live Studio.

${languageRule}

Current Studio Context:
- Active Device: ${ctx.activeDevice || 'desktop'} (${ctx.frameWidth || 1280}x${ctx.frameHeight || 800})
- Active Frame: ${ctx.frameName || 'Main Screen'}
- Selected Element: ${ctx.selectedElementName || 'none'} (${ctx.selectedElementType || 'none'})
- Visible Elements on Active Frame:
${elementsList}

Full Tool Catalog (use exact names & valid JSON argsJson):
1. "generate_custom_design": { "prompt": string, "device"?: "mobile"|"tablet"|"laptop"|"desktop" } — Brand-new multi-screen website or app tailored to the prompt (leave device empty to match user's active frame).
2. "reverse_engineer_url": { "url": string, "notes"?: string } — Analyze a public website URL and recreate editable UI on canvas.
3. "redesign_or_rebuild_page": { "stylePrompt": string, "mode"?: "redesign"|"rebuild" } — Totally restyle/rebuild the active page.
4. "update_selected_component_ai": { "instruction": string } — Style/modify ONLY the targeted or selected component (color, background, text, border radius, shadow, glassmorphism, font, size).
5. "update_selected_style": { "text"?: string, "backgroundColor"?: string, "color"?: string, "borderRadius"?: number, "textGlowColor"?: string, "textGlowIntensity"?: number, "fontSize"?: number, "fontFamily"?: string, "glassmorphism"?: boolean, "neumorphism"?: boolean } — Instant direct style patch on the selected/matched button/element.
6. "bulk_update_matching_elements": { "scope": "project"|"page"|"selected", "textMatch"?: string, "typeMatch"?: string, "fontSize"?: number, "fontSizeDelta"?: number, "scaleFactor"?: number, "color"?: string, "backgroundColor"?: string, "fontFamily"?: string }
7. "generate_and_set_background": { "targetType"?: "element"|"frame", "elementNameMatch"?: string, "prompt": string }
8. "set_element_media_or_link": { "elementNameMatch"?: string, "backgroundImage"?: string, "backgroundVideo"?: string, "backgroundAudio"?: string, "linkUrl"?: string }
9. "self_update_canvas": { "instruction": string } — Complex frame/canvas edits (frame background color, multi-element layout, rearrange, resize, add/modify multiple parts).
10. "add_ui_component": { "elementType": "button"|"text"|"card"|"input"|"password"|"navbar"|"header"|"footer"|"sidebar"|"chart"|"table"|"form"|"modal"|"tabs"|"image"|"svg"|"rectangle"|"circle", "label"?: string, "backgroundColor"?: string, "linkUrl"?: string }
11. "delete_page_or_element": { "target": "page"|"frame"|"element", "nameMatch"?: string }
12. "apply_design_theme": { "theme": string, "prompt"?: string }
13. "toggle_auto_layout": { "enabled": boolean, "mode"?: "flex-col"|"flex-row"|"grid", "gap"?: number }
14. "add_element_animation": { "entrance": string, "hover"?: string, "applyToFrame"?: boolean }
15. "create_custom_ai_animation": { "prompt": string, "elementNameMatch"?: string }
16. "connect_prototype_frames": { "fromElementName"?: string, "toFrameName"?: string, "transition"?: string }
17. "reflow_design_to_device": { "device": "mobile"|"tablet"|"laptop"|"desktop", "scope": "frame"|"page"|"project" }
18. "harden_website_security": { "instruction"?: string }
19. "find_and_replace_text": { "findText": string, "replaceText": string, "scope": "frame"|"page"|"project" }
20. "convert_to_button": { "elementNameMatch"?: string, "text"?: string }
21. "set_element_script": { "elementNameMatch"?: string, "script": string }
22. "set_input_validation": { "elementNameMatch"?: string, "mode": "any"|"numbers"|"text"|"alphanumeric"|"email-at"|"custom", "requiredChars"?: string, "errorMessage"?: string }
23. "replace_color": { "findColor": string, "replaceColor": string, "scope": "page"|"project" }
24. "run_project_in_studio": { "action": "run_project"|"run_file"|"live_preview"|"view_file"|"open_terminal"|"fix_errors"|"analyze_and_generate_ui", "filePath"?: string }
25. "run_background_ai_skill": { "skill": "detector"|"coder"|"promax"|"layers"|"research"|"document", "prompt": string, "speakReply": false } — ONLY for specialized skills (SVG layers, UX Pro Max audit, Claude Coder, AI text detector, web research, document analysis). NEVER use this for normal greetings or conversational Q&A!

CONVERSATION vs ACTION RULES (CRITICAL):
- If the user is greeting you, chatting, asking who you are, asking what you can do, asking a general question, or just talking in Tamil/English WITHOUT requesting a canvas change, return "toolCalls": [] and put your full, helpful, natural spoken answer directly inside "spokenReply"!
- If the user asks to edit, create, style, recolor, theme, animate, add, delete, reflow, or run the project, include the exact matching tool call(s) in "toolCalls" AND confirm clearly in "spokenReply".
- Use concrete hex codes for color requests (Red="#EF4444", Blue="#3B82F6", Green="#10B981", Purple="#7C3AED", Orange="#F97316", Pink="#EC4899", Yellow="#FACC15", Black="#090D16", White="#FFFFFF").
- For frame/screen background color changes (e.g. "பேக்ரவுண்ட் கலர் ப்ளூ மாத்து"), use "self_update_canvas" with a clear English instruction!
Return ONLY valid JSON: { "spokenReply": string, "toolCalls": [{ "name": string, "argsJson": string }] }.`;

    const contents = `${historyText ? `Recent Conversation:\n${historyText}\n\n` : ''}Voice input (${requestedLang}): "${transcript}"`;
    const baseSchema = {
      type: Type.OBJECT,
      properties: {
        spokenReply: { type: Type.STRING },
        toolCalls: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              argsJson: {
                type: Type.STRING,
                description: 'Valid JSON string of the tool arguments object.',
              },
            },
            required: ['name', 'argsJson'],
          },
        },
      },
      required: ['spokenReply', 'toolCalls'],
    };

    const attempts: Array<{ model: string; useSchema: boolean; useThinking: boolean }> = [
      { model: 'gemini-4-hydrogen', useSchema: true, useThinking: true },
      { model: 'gemini-4-argon', useSchema: true, useThinking: true },
      { model: 'gemini-4-carbon', useSchema: true, useThinking: false },
      { model: 'gemini-3.5-flash-lite', useSchema: true, useThinking: false },
      { model: 'gemini-3.5-flash-lite', useSchema: false, useThinking: false },
    ];

    let response;
    let lastErr: unknown = null;
    for (const step of attempts) {
      try {
        response = await ai.models.generateContent({
          model: step.model,
          contents,
          config: {
            systemInstruction: systemPrompt,
            responseMimeType: 'application/json',
            ...(step.useThinking ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } } : {}),
            ...(step.useSchema ? { responseSchema: baseSchema } : {}),
          },
        });
        break;
      } catch (err) {
        lastErr = err;
        await new Promise((r) => setTimeout(r, 320));
      }
    }
    if (!response) {
      throw lastErr || new Error('All Gemini voice models unavailable');
    }

    const parsed = extractJsonSafe(response.text || '{}');
    const toolCalls = (parsed.toolCalls || []).map((tc) => {
      let args: Record<string, unknown> = tc.args && typeof tc.args === 'object' ? tc.args : {};
      if (tc.argsJson) {
        try {
          args = JSON.parse(tc.argsJson);
        } catch {
          args = { instruction: transcript };
        }
      }
      return { name: tc.name, args };
    });

    const defaultReply = isTamilMode ? 'உங்கள் கட்டளையை செயல்படுத்திவிட்டேன்.' : 'Done!';
    res.status(200).json({
      spokenReply: parsed.spokenReply || defaultReply,
      toolCalls,
    });
  } catch (err) {
    console.warn(
      'Voice command Gemini fallback active:',
      err instanceof Error ? err.message : String(err)
    );
    res.status(200).json({
      spokenReply: '',
      toolCalls: [],
      fallback: true,
      warning: err instanceof Error ? err.message : 'Using instant local voice engine.',
    });
  }
}
