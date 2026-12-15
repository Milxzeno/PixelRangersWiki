// Vercel Function: wiki text translation (Gemini, with Google gtx fallback).
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const MODEL = process.env.GEMINI_MODEL || 'gemini-4-hydrogen';

const ai = process.env.GEMINI_API_KEY ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }) : null;

const cache = new Map<string, string>();
const MAX_CACHE = 5000;

function setCached(key: string, value: string) {
  if (cache.size >= MAX_CACHE) {
    const first = cache.keys().next().value;
    if (first !== undefined) cache.delete(first);
  }
  cache.set(key, value);
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

function normalizeBeforeFallback(text: string, targetLang: 'th' | 'en'): string {
  if (targetLang !== 'en') return text;
  return text
    .replace(/ตู้สุ่มทั่วไป/g, ' Standard Summon Banner ')
    .replace(/ตู้สุ่มพิเศษ/g, ' Special Summon Banner ')
    .replace(/ตู้สุ่มจำกัดเวลา/g, ' Limited Summon Banner ')
    .replace(/ตู้สุ่ม/g, ' Summon Banner ')
    .replace(/อีโวจาก/g, ' Evolved from ')
    .replace(/ระดับ\s*(Secret|Mythic|Legendary|Epic|Rare)/gi, ' ($1 rarity) ')
    .replace(/ที่สามารถหาได้จาก/g, ' obtainable from ')
    .replace(/สามารถหาได้จาก/g, ' obtainable from ')
    .replace(/หาได้จาก/g, ' obtainable from ')
    .replace(/ดรอปจาก/g, ' drops from ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function translateViaGtx(text: string, targetLang: 'th' | 'en'): Promise<string | null> {
  const url = new URL('https://translate.googleapis.com/translate_a/single');
  url.searchParams.set('client', 'gtx');
  url.searchParams.set('sl', 'auto');
  url.searchParams.set('tl', targetLang);
  url.searchParams.set('dt', 't');
  url.searchParams.set('q', normalizeBeforeFallback(text, targetLang));

  const resp = await fetch(url.toString(), { headers: { 'User-Agent': 'Mozilla/5.0' } });
  if (!resp.ok) return null;
  const payload = (await resp.json()) as unknown;
  if (!Array.isArray(payload) || !Array.isArray(payload[0])) return null;

  const translated = payload[0]
    .map((chunk) => (Array.isArray(chunk) && typeof chunk[0] === 'string' ? chunk[0] : ''))
    .join('')
    .replace(/\s+/g, ' ')
    .trim();
  return translated || null;
}

export async function POST(request: Request): Promise<Response> {
  let body: { targetLang?: unknown; texts?: unknown } | undefined;
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return json({ error: 'Invalid translation request.' }, 400);
  }

  const targetLang = body?.targetLang === 'th' ? 'th' : body?.targetLang === 'en' ? 'en' : null;
  if (!targetLang || !Array.isArray(body?.texts)) {
    return json({ error: 'Invalid translation request.' }, 400);
  }

  const texts = Array.from(
    new Set(
      body.texts
        .filter((t): t is string => typeof t === 'string')
        .map((s) => s.trim())
        .filter((s) => s.length > 0 && s.length <= 600),
    ),
  ).slice(0, 40);

  if (texts.length === 0) return json({ translations: {} });

  const result: Record<string, string> = {};
  const pending: Array<{ index: number; text: string }> = [];

  texts.forEach((text, index) => {
    const hit = cache.get(`${targetLang}::${text}`);
    if (hit !== undefined) result[text] = hit;
    else pending.push({ index, text });
  });

  if (pending.length === 0) return json({ translations: result });

  if (ai) {
    try {
      const langName = targetLang === 'th' ? 'Thai' : 'English';
      const response = await ai.models.generateContent({
        model: MODEL,
        contents: JSON.stringify(pending),
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            `You are a precise bilingual translator for the "Pixel Rangers" tower defense game wiki. ` +
            `Translate each item's "text" naturally and concisely into ${langName}. ` +
            `Keep numbers, percentages, dates, proper unit names, and promo codes intact. ` +
            `If an item is already in ${langName} or is a placeholder like "Soon", keep it accurate in ${langName}. ` +
            `Return a JSON array of objects with matching "index" and "translated" string.`,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                index: { type: Type.INTEGER },
                translated: { type: Type.STRING },
              },
              required: ['index', 'translated'],
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '[]').trim()) as Array<{
        index?: unknown;
        translated?: unknown;
      }>;
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (typeof item.index === 'number' && typeof item.translated === 'string') {
            const src = pending.find((p) => p.index === item.index);
            const translated = item.translated.trim();
            if (src && translated) {
              result[src.text] = translated;
              setCached(`${targetLang}::${src.text}`, translated);
            }
          }
        }
      }
    } catch (error) {
      console.error('Gemini translation error, falling back:', error);
    }
  }

  const stillPending = pending.filter((p) => result[p.text] === undefined);
  if (stillPending.length > 0) {
    await Promise.all(
      stillPending.map(async (entry) => {
        try {
          const translated = await translateViaGtx(entry.text, targetLang);
          if (translated) {
            result[entry.text] = translated;
            setCached(`${targetLang}::${entry.text}`, translated);
          }
        } catch (err) {
          console.error('Fallback translation error:', err);
        }
      }),
    );
  }

  return json({ translations: result });
}
