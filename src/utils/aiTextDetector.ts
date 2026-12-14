/**
 * Open-Source AI Text Detector (Inspired by lynote-ai/ai-text-detector)
 * Two-level local stylometric analyzer:
 *  - Document-level: Human | AI | Mixed
 *  - Sentence-level: Human | AI | Paraphrased
 * 100% open-source & offline capable (no paid API required).
 */

export type DocVerdict = 'Human' | 'AI' | 'Mixed';
export type SentenceVerdict = 'Human' | 'AI' | 'Paraphrased';

export interface SentenceAnalysis {
  index: number;
  text: string;
  wordCount: number;
  aiScore: number; // 0..100
  verdict: SentenceVerdict;
  reasons: string[];
}

export interface DetectionSignal {
  name: string;
  value: string;
  impact: 'human' | 'neutral' | 'ai';
  detail: string;
}

export interface AITextDetectionReport {
  verdict: DocVerdict;
  aiProbability: number; // 0..100
  confidence: 'Low' | 'Medium' | 'High';
  wordCount: number;
  sentenceCount: number;
  shortSampleWarning: boolean;
  conclusion: string;
  signals: DetectionSignal[];
  sentences: SentenceAnalysis[];
  caveats: string[];
}

const AI_CLICHE_PHRASES = [
  'delve into',
  'delve deeper',
  'in conclusion',
  'it is worth noting',
  'it is important to note',
  'moreover',
  'furthermore',
  'additionally',
  'consequently',
  'in today’s fast-paced',
  "in today's fast-paced",
  'rapidly evolving',
  'ever-evolving',
  'game-changer',
  'testament to',
  'rich tapestry',
  'tapestry of',
  'seamlessly',
  'leverage',
  'harness the power',
  'unlock the potential',
  'foster innovation',
  'comprehensive overview',
  'pivotal role',
  'underscore the importance',
  'not only',
  'on the other hand',
  'serves as a reminder',
  'holistic approach',
  'cutting-edge',
  'robust framework',
  'streamline',
  'elevate your',
  'navigate the complexities',
];

const PARAPHRASE_MARKERS = [
  'in essence',
  'put differently',
  'simply put',
  'that is to say',
  'in other words',
  'ultimately',
  'notably',
  'interestingly',
  'significantly',
  'broadly speaking',
];

const HUMAN_MARKERS = [
  "don't",
  "can't",
  "won't",
  "i'm",
  "we're",
  "it's",
  "that's",
  "isn't",
  "didn't",
  'honestly',
  'actually',
  'literally',
  'kinda',
  'pretty much',
  'for me',
  'i noticed',
  'turns out',
  'weirdly',
];

function splitSentences(text: string): string[] {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  const raw = cleaned.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [cleaned];
  return raw.map((s) => s.trim()).filter((s) => s.length > 2);
}

function tokenizeWords(text: string): string[] {
  return (text.toLowerCase().match(/[a-z0-9'’-]+/g) || []).filter(Boolean);
}

function stdDev(nums: number[]): number {
  if (nums.length <= 1) return 0;
  const mean = nums.reduce((a, b) => a + b, 0) / nums.length;
  const variance = nums.reduce((acc, n) => acc + (n - mean) ** 2, 0) / nums.length;
  return Math.sqrt(variance);
}

export function analyzeAIText(rawText: string): AITextDetectionReport {
  const text = rawText.trim();
  const sentencesRaw = splitSentences(text);
  const words = tokenizeWords(text);
  const wordCount = words.length;
  const shortSampleWarning = wordCount < 80;

  if (!text || wordCount === 0) {
    return {
      verdict: 'Human',
      aiProbability: 0,
      confidence: 'Low',
      wordCount: 0,
      sentenceCount: 0,
      shortSampleWarning: true,
      conclusion: 'Paste or load text to inspect AI-like writing signals.',
      signals: [],
      sentences: [],
      caveats: ['No text provided yet.'],
    };
  }

  // Unique lexical diversity (Type-Token Ratio)
  const uniqueWords = new Set(words);
  const ttr = uniqueWords.size / Math.max(1, wordCount);

  // Sentence length burstiness
  const sentLengths = sentencesRaw.map((s) => tokenizeWords(s).length);
  const avgSentLen = sentLengths.reduce((a, b) => a + b, 0) / Math.max(1, sentLengths.length);
  const burstiness = stdDev(sentLengths);

  // Contraction & human marker rate
  const lowerFull = text.toLowerCase();
  const humanHits = HUMAN_MARKERS.filter((m) => lowerFull.includes(m)).length;
  const clicheHits = AI_CLICHE_PHRASES.filter((p) => lowerFull.includes(p));

  // Analyze each sentence independently
  const sentences: SentenceAnalysis[] = sentencesRaw.map((sent, idx) => {
    const sLower = sent.toLowerCase();
    const sWords = tokenizeWords(sent);
    const sLen = sWords.length;
    let score = 36;
    const reasons: string[] = [];

    const matchedCliches = AI_CLICHE_PHRASES.filter((p) => sLower.includes(p));
    if (matchedCliches.length > 0) {
      score += Math.min(34, matchedCliches.length * 18);
      reasons.push(`Formulaic transition/cliché ("${matchedCliches[0]}")`);
    }

    const matchedPara = PARAPHRASE_MARKERS.filter((p) => sLower.includes(p));
    if (matchedPara.length > 0) {
      score += 14;
      reasons.push(`Paraphrase connector ("${matchedPara[0]}")`);
    }

    if (sLen >= 16 && sLen <= 28 && !/[!?]/.test(sent)) {
      score += 11;
      reasons.push('Uniform medium-long academic sentence cadence');
    }

    if (/\b(is|are|was|were)\s+(widely|increasingly|commonly|often)\s+\w+ed\b/i.test(sent)) {
      score += 12;
      reasons.push('Passive generalizing construction');
    }

    const sHumanHits = HUMAN_MARKERS.filter((m) => sLower.includes(m));
    if (sHumanHits.length > 0 || /[!?]{2,}|—/.test(sent)) {
      score -= 20;
      reasons.push('Conversational contraction or personal voice');
    }

    if (sLen > 0 && sLen <= 6) {
      score -= 10;
      reasons.push('Short bursty sentence variation');
    }

    const clamped = Math.max(4, Math.min(96, Math.round(score)));
    const verdict: SentenceVerdict =
      clamped >= 64 ? 'AI' : clamped >= 44 ? 'Paraphrased' : 'Human';

    if (reasons.length === 0) {
      reasons.push(
        verdict === 'Human'
          ? 'Natural phrasing without synthetic markers'
          : 'Balanced clause symmetry'
      );
    }

    return {
      index: idx,
      text: sent,
      wordCount: sLen,
      aiScore: clamped,
      verdict,
      reasons,
    };
  });

  // Document-level aggregation
  const avgSentAi =
    sentences.reduce((acc, s) => acc + s.aiScore, 0) / Math.max(1, sentences.length);
  let docScore = avgSentAi;

  // Low burstiness across 3+ sentences indicates uniform AI pacing
  if (sentences.length >= 3) {
    if (burstiness < 4.2) docScore += 12;
    else if (burstiness > 8.5) docScore -= 10;
  }

  // Overly polished repetition vs natural diversity
  if (wordCount >= 60 && ttr < 0.48) docScore += 7;
  if (humanHits >= 2) docScore -= Math.min(18, humanHits * 6);
  if (clicheHits.length >= 2) docScore += Math.min(16, clicheHits.length * 5);

  const aiProbability = Math.max(3, Math.min(97, Math.round(docScore)));
  const aiCount = sentences.filter((s) => s.verdict === 'AI').length;
  const humanCount = sentences.filter((s) => s.verdict === 'Human').length;

  let verdict: DocVerdict = 'Mixed';
  if (aiProbability >= 64 && humanCount <= Math.floor(sentences.length * 0.25)) {
    verdict = 'AI';
  } else if (aiProbability <= 40 && aiCount <= Math.floor(sentences.length * 0.2)) {
    verdict = 'Human';
  }

  const confidence: 'Low' | 'Medium' | 'High' = shortSampleWarning
    ? 'Low'
    : sentences.length >= 5 && (aiProbability >= 72 || aiProbability <= 28)
      ? 'High'
      : 'Medium';

  const signals: DetectionSignal[] = [
    {
      name: 'Sentence Burstiness (σ)',
      value: `${burstiness.toFixed(1)} words`,
      impact: sentences.length < 3 ? 'neutral' : burstiness < 4.5 ? 'ai' : burstiness > 7.5 ? 'human' : 'neutral',
      detail:
        burstiness < 4.5
          ? 'Low variation in sentence lengths (typical of LLM generation).'
          : 'Healthy variance between short and long sentences.',
    },
    {
      name: 'AI Cliché & Transition Density',
      value: `${clicheHits.length} matched`,
      impact: clicheHits.length >= 2 ? 'ai' : clicheHits.length === 0 ? 'human' : 'neutral',
      detail:
        clicheHits.length > 0
          ? `Detected: ${clicheHits.slice(0, 4).join(', ')}`
          : 'No common LLM transitional clichés detected.',
    },
    {
      name: 'Lexical Diversity (TTR)',
      value: `${Math.round(ttr * 100)}%`,
      impact: ttr < 0.48 && wordCount > 50 ? 'ai' : ttr > 0.62 ? 'human' : 'neutral',
      detail: `Average sentence length is ${avgSentLen.toFixed(1)} words across ${sentences.length} sentences.`,
    },
    {
      name: 'Conversational Voice Markers',
      value: `${humanHits} natural cues`,
      impact: humanHits >= 2 ? 'human' : 'neutral',
      detail:
        humanHits >= 2
          ? 'Contains natural contractions and informal phrasing.'
          : 'Formal or neutral tone with few contractions.',
    },
  ];

  const conclusion =
    verdict === 'AI'
      ? 'Strong AI-like writing signals are present across sentence pacing and phrasing.'
      : verdict === 'Mixed'
        ? 'Mixed signals detected: portions read human-edited alongside AI-like transitions.'
        : 'Writing shows natural human variation with low AI-like signal density.';

  const caveats: string[] = [
    'Returns a probabilistic risk estimate, never definitive proof of authorship.',
    ...(shortSampleWarning
      ? ['Sample is under 80 words — shorter passages produce noisier stylometric estimates.']
      : []),
    'Technical documentation and edited ESL prose can exhibit lower burstiness without AI.',
  ];

  return {
    verdict,
    aiProbability,
    confidence,
    wordCount,
    sentenceCount: sentences.length,
    shortSampleWarning,
    conclusion,
    signals,
    sentences,
    caveats,
  };
}

/**
 * Deterministic open-source copy humanizer (replaces stiff AI clichés locally when offline)
 */
export function humanizeTextLocally(rawText: string): string {
  const replacements: [RegExp, string][] = [
    [/\bdelve into\b/gi, 'explore'],
    [/\bin conclusion,?\s*/gi, 'To wrap up, '],
    [/\bit is worth noting that\b/gi, 'Note that'],
    [/\bmoreover,?\s*/gi, 'Plus, '],
    [/\bfurthermore,?\s*/gi, 'Also, '],
    [/\butilize\b/gi, 'use'],
    [/\bleverage\b/gi, 'use'],
    [/\bseamlessly\b/gi, 'smoothly'],
    [/\bcomprehensive overview\b/gi, 'clear summary'],
    [/\brobust framework\b/gi, 'reliable setup'],
    [/\bgame-changer\b/gi, 'major upgrade'],
    [/\bcutting-edge\b/gi, 'modern'],
    [/\bdo not\b/gi, "don't"],
    [/\bcannot\b/gi, "can't"],
    [/\bit is\b/gi, "it's"],
  ];

  let out = rawText;
  for (const [pattern, rep] of replacements) {
    out = out.replace(pattern, rep);
  }
  return out;
}
