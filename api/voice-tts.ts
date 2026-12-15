import { GoogleGenAI } from '@google/genai';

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

  const body = parseBody(req.body);
  const text = String(body.text || '').trim();
  const langRaw = String(body.lang || '').trim();
  const isTamil = langRaw === 'ta-IN' || /[\u0B80-\u0BFF]/.test(text);
  const voice = String(body.voice || 'Zephyr').trim();

  if (!text) {
    res.status(400).json({ error: 'Missing text to synthesize.' });
    return;
  }

  const apiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
  if (!apiKey) {
    res.status(200).json({ fallback: true });
    return;
  }

  try {
    const audioAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.8-flash-lite-tts',
      input: [
        {
          type: 'text',
          text: text.slice(0, 600),
          annotations: [
            {
              type: 'speech_metadata',
              style: isTamil
                ? 'Warm, natural, crystal-clear conversational Tamil studio assistant'
                : 'Warm, concise, helpful AI studio assistant',
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            language: isTamil ? 'ta-IN' : 'en-US',
            voice: ['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'].includes(voice) ? voice : 'Zephyr',
          },
        ],
      },
      store: false,
    });

    const audioData = interaction.output_audio?.data;
    if (!audioData) {
      res.status(200).json({ fallback: true });
      return;
    }

    res.status(200).json({
      audioBase64: audioData,
      mimeType: interaction.output_audio?.mime_type || 'audio/wav',
    });
  } catch (err) {
    console.warn('Voice TTS fallback active:', err instanceof Error ? err.message : String(err));
    res.status(200).json({ fallback: true });
  }
}
