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
    studioContext?: {
      activeDevice?: string;
      frameWidth?: number;
      frameHeight?: number;
      frameName?: string;
      selectedElementName?: string;
      selectedElementType?: string;
    };
  };

  const transcript = String(body.transcript || '').trim();
  if (!transcript) {
    res.status(400).json({ error: 'Missing voice transcript.' });
    return;
  }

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
    const systemPrompt = `You are Jarvis, the unrestricted AI Design & Code Voice Assistant inside DesignX Studio.
You have FULL PERMISSIONS across every tool, file, button script, validation rule, theme, color replacement, and canvas component.
Convert the user's spoken request (English, Tamil, or Tanglish) into 1 or more structured tool calls and a short 1-sentence spokenReply in the SAME language the user spoke.

Current Studio Context:
- Active Device: ${ctx.activeDevice || 'desktop'} (${ctx.frameWidth || 1280}x${ctx.frameHeight || 800})
- Active Frame: ${ctx.frameName || 'Main Screen'}
- Selected Element: ${ctx.selectedElementName || 'none'} (${ctx.selectedElementType || 'none'})

Available tool names & JSON args:
1. "run_project_in_studio": { "action": "run_project"|"run_file"|"live_preview"|"view_file"|"open_terminal"|"fix_errors"|"analyze_and_generate_ui", "filePath"?: string }
2. "generate_custom_design": { "prompt": string, "device"?: "mobile"|"tablet"|"laptop"|"desktop" }
3. "update_selected_component_ai": { "instruction": string }
4. "reflow_design_to_device": { "device": "mobile"|"tablet"|"laptop"|"desktop", "scope": "frame"|"page"|"project" }
5. "redesign_or_rebuild_page": { "instruction": string, "stylePack"?: string }
6. "harden_website_security": { "instruction": string }
7. "find_and_replace_text": { "findText": string, "replaceText": string, "scope": "frame"|"page"|"project" }
8. "add_ui_component": { "elementType": "button"|"text"|"card"|"input"|"password"|"navbar"|"header"|"chart"|"table"|"image"|"svg", "label"?: string }
9. "apply_design_theme": { "theme": string, "prompt"?: string } (Supports ANY theme: Spider-Man, Iron Man, Tree/Forest, Glassmorphism, Neon, Tamil, Luxury, etc.)
10. "convert_to_button": { "elementNameMatch"?: string, "text"?: string }
11. "set_element_script": { "elementNameMatch"?: string, "script": string } (Writes executable JavaScript on any named button/component!)
12. "set_input_validation": { "elementNameMatch"?: string, "mode": "any"|"numbers"|"text"|"alphanumeric"|"email-at"|"custom", "requiredChars"?: string, "errorMessage"?: string }
13. "replace_color": { "findColor": string, "replaceColor": string, "scope": "page"|"project" }
14. "run_background_ai_skill": { "prompt": string, "speakReply": true }

Pick the single best matching tool call and return valid JSON with "toolCalls" (array of { name, argsJson }) and "spokenReply".`;

    const contents = `User said (${body.lang || 'auto'}): "${transcript}"`;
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

    let response;
    try {
      response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction: systemPrompt,
          responseMimeType: 'application/json',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseSchema: baseSchema,
        },
      });
    } catch {
      try {
        response = await ai.models.generateContent({
          model: 'gemini-3.5-flash-lite',
          contents,
          config: {
            systemInstruction: systemPrompt,
            responseMimeType: 'application/json',
            responseSchema: baseSchema,
          },
        });
      } catch {
        response = await ai.models.generateContent({
          model: 'gemini-3.5-flash-lite',
          contents,
          config: {
            systemInstruction: systemPrompt,
            responseMimeType: 'application/json',
          },
        });
      }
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

    res.status(200).json({
      spokenReply: parsed.spokenReply || 'Done!',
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
