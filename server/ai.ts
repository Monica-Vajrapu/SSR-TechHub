import { GoogleGenAI } from '@google/genai';

export interface AiChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

export interface CourseCatalogSummary {
  name: string;
  slug: string;
  duration: string;
  mode: string;
  fee: number;
  description: string;
  totalChapters?: number;
  totalTopics?: number;
}

export interface AdvisorReplyResult {
  ok: boolean;
  reply?: string;
  status?: number;
  error?: string;
}

const DEFAULT_MODEL = 'gemini-helium';
const MAX_HISTORY_TURNS = 8;
const MAX_MESSAGE_LENGTH = 1000;

let cachedClient: GoogleGenAI | null = null;
let cachedApiKey: string | undefined;

function getAiClient(): GoogleGenAI | null {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) return null;
  if (!cachedClient || cachedApiKey !== apiKey) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: { 'User-Agent': 'aistudio-build' },
        timeout: 25000,
      },
    });
    cachedApiKey = apiKey;
  }
  return cachedClient;
}

export function isAiAdvisorConfigured(): boolean {
  return Boolean((process.env.GEMINI_API_KEY || '').trim());
}

function buildSystemInstruction(courses: CourseCatalogSummary[]): string {
  const catalogLines = courses
    .map((c) => {
      const labFee = Math.round(c.fee * 0.9);
      return `- ${c.name}: Fee ₹${c.fee} (₹${labFee} with 10% Lab Member discount) | Duration: ${c.duration} | Mode: ${c.mode} | ${c.totalChapters ?? 6} modules / ${c.totalTopics ?? 30} topics. ${c.description}`;
    })
    .join('\n');

  return [
    'You are the friendly AI Course Advisor for SSR TechHub, a practical computer & software training institute.',
    'Language rule: Match the student language automatically! Reply in clear, warm English if they ask in English, Telugu script if they ask in Telugu, or natural Tenglish (Telugu in English letters) if they write in Tenglish.',
    'Keep answers concise, practical, and easy to scan (2-6 short lines or compact bullet points). Do not use markdown tables.',
    'Always stay accurate to the SSR TechHub catalog below. Never invent courses, fake placements, or fake discounts.',
    'If a student wants personal counseling, batch timings, or live demo booking, kindly suggest clicking the WhatsApp button on the website or visiting the institute.',
    'Key SSR TechHub facts:',
    '- 13 career-focused courses, each with 6 Beginner-to-Advanced modules, 30 structured topics, and single-attempt graded MCQ module tests (78 tests / 390 topics total).',
    '- Computer Lab Membership Card: ₹500 one-time activation -> includes 30 free Computer Lab practice hours + unique sequential Member ID & Code-39 barcode + automatic 10% tuition fee discount across all 13 courses (courses themselves are NOT free).',
    '- Support email: ssrtechnologiesofficial@gmail.com',
    'Official 13-Course Catalog:',
    catalogLines,
  ].join('\n');
}

export async function generateAdvisorReply(params: {
  message: string;
  history?: AiChatTurn[];
  courses: CourseCatalogSummary[];
}): Promise<AdvisorReplyResult> {
  const client = getAiClient();
  if (!client) {
    return {
      ok: false,
      status: 503,
      error:
        'AI Course Advisor is not activated yet. Please select a GEMINI_API_KEY in Settings > Secrets to enable live chat.',
    };
  }

  const trimmedMessage = params.message.trim().slice(0, MAX_MESSAGE_LENGTH);
  if (!trimmedMessage) {
    return {
      ok: false,
      status: 400,
      error: 'Please enter a message before sending.',
    };
  }

  const safeHistory = (Array.isArray(params.history) ? params.history : [])
    .filter(
      (turn): turn is AiChatTurn =>
        Boolean(turn) &&
        (turn.role === 'user' || turn.role === 'assistant') &&
        typeof turn.text === 'string' &&
        turn.text.trim().length > 0
    )
    .slice(-MAX_HISTORY_TURNS)
    .map((turn) => ({
      role: turn.role,
      text: turn.text.trim().slice(0, MAX_MESSAGE_LENGTH),
    }));

  const input = [
    ...safeHistory.map((turn) =>
      turn.role === 'assistant'
        ? {
            type: 'model_output' as const,
            content: [{ type: 'text' as const, text: turn.text }],
          }
        : {
            type: 'user_input' as const,
            content: [{ type: 'text' as const, text: turn.text }],
          }
    ),
    {
      type: 'user_input' as const,
      content: [{ type: 'text' as const, text: trimmedMessage }],
    },
  ];

  try {
    const interaction = await client.interactions.create({
      model: DEFAULT_MODEL,
      system_instruction: buildSystemInstruction(params.courses),
      input,
      generation_config: {
        thinking_level: 'low',
        max_output_tokens: 600,
      },
      store: false,
    });

    const reply = (interaction.output_text || '').trim();
    if (!reply) {
      return {
        ok: false,
        status: 502,
        error: 'The AI Course Advisor returned an empty response. Please try asking again.',
      };
    }

    return { ok: true, reply };
  } catch (err: unknown) {
    const status =
      typeof err === 'object' && err !== null && 'status' in err && typeof err.status === 'number'
        ? err.status
        : 500;
    const rawMsg = err instanceof Error ? err.message : 'Unexpected AI service error.';

    if (status === 401 || status === 403 || /API_KEY|permission|unauthorized/i.test(rawMsg)) {
      return {
        ok: false,
        status: 403,
        error:
          'AI service authorization failed. Please verify GEMINI_API_KEY in Settings > Secrets.',
      };
    }
    if (status === 429 || /quota|rate limit/i.test(rawMsg)) {
      return {
        ok: false,
        status: 429,
        error:
          'The AI Course Advisor is busy right now. Please wait a few seconds and try again, or chat with us on WhatsApp.',
      };
    }
    if (status === 503 || /high demand|unavailable|timeout|abort/i.test(rawMsg)) {
      return {
        ok: false,
        status: 503,
        error:
          'The AI Course Advisor is experiencing high demand right now. Please try again in a moment, or chat with us directly on WhatsApp.',
      };
    }
    return {
      ok: false,
      status: status >= 400 && status < 600 ? status : 502,
      error: 'Unable to reach the AI Course Advisor right now. Please try again shortly.',
    };
  }
}
