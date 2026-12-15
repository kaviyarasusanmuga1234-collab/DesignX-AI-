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

  const apiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
  if (!apiKey) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is not configured in Vercel Environment Variables.',
      fallback: true,
    });
    return;
  }

  try {
    const body = (typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {}) as {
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

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const ctx = body.studioContext || {};
    const systemPrompt = `You are Jarvis, the AI Design & Build Voice Assistant inside DesignX Studio.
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
8. "add_ui_component": { "type": "button"|"heading"|"text"|"card"|"input"|"navbar"|"hero"|"stats"|"chart"|"pricing"|"badge"|"image", "text"?: string }
9. "apply_design_theme": { "theme": "dark-neon"|"minimal-light"|"off-green"|"off-red"|"cyber-glass"|"pastel-bloom" }
10. "run_background_ai_skill": { "prompt": string, "speakReply": true }

Pick the single best matching tool call and return valid JSON with "toolCalls" (array of { name, argsJson }) and "spokenReply".`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `User said (${body.lang || 'auto'}): "${transcript}"`,
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: 'application/json',
        thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        responseSchema: {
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
        },
      },
    });

    const parsed = JSON.parse((response.text || '{}').trim()) as {
      spokenReply?: string;
      toolCalls?: Array<{ name: string; argsJson: string }>;
    };

    const toolCalls = (parsed.toolCalls || []).map((tc) => {
      let args: Record<string, unknown> = {};
      try {
        args = JSON.parse(tc.argsJson || '{}');
      } catch {
        args = { instruction: transcript };
      }
      return { name: tc.name, args };
    });

    res.status(200).json({
      spokenReply: parsed.spokenReply || 'Done!',
      toolCalls,
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Voice command processing failed',
      fallback: true,
    });
  }
}
