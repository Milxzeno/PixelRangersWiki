// Vercel Serverless Function — POST /api/translate
// Translates wiki text TH <-> EN with Gemini (needs GEMINI_API_KEY), falling back to Google gtx.

import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

interface Req {
  method?: string;
  body?: unknown;
}
interface Res {
  status(code: number): Res;
  json(body: unknown): void;
}

const ai = process.env.GEMINI_API_KEY ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }) : null;

const translationCache = new Map<string, string>();
const MAX_TRANSLATION_CACHE = 5000;

function setCachedTranslation(key: string, value: string) {
  if (translationCache.size >= MAX_TRANSLATION_CACHE) {
    const firstKey = translationCache.keys().next().value;
    if (firstKey !== undefined) translationCache.delete(firstKey);
  }
  translationCache.set(key, value);
}

function normalizeWikiTextBeforeFallback(text: string, targetLang: 'th' | 'en'): string {
  if (targetLang === 'en') {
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
  return text;
}

async function translateViaGtx(text: string, targetLang: 'th' | 'en'): Promise<string | null> {
  const prepared = normalizeWikiTextBeforeFallback(text, targetLang);
  const url = new URL('https://translate.googleapis.com/translate_a/single');
  url.searchParams.set('client', 'gtx');
  url.searchParams.set('sl', 'auto');
  url.searchParams.set('tl', targetLang);
  url.searchParams.set('dt', 't');
  url.searchParams.set('q', prepared);

  const resp = await fetch(url.toString(), {
    headers: { 'User-Agent': 'Mozilla/5.0' },
  });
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


export default async function handler(req: Req, res: Res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed.' });
    return;
  }
  const body = req.body as { targetLang?: unknown; texts?: unknown } | undefined;
  const targetLang = body?.targetLang === 'th' ? 'th' : body?.targetLang === 'en' ? 'en' : null;
  if (!targetLang || !Array.isArray(body?.texts)) {
    res.status(400).json({ error: 'Invalid translation request.' });
    return;
  }

  const cleanedTexts = Array.from(
    new Set(
      body.texts
        .filter((item): item is string => typeof item === 'string')
        .map((s) => s.trim())
        .filter((s) => s.length > 0 && s.length <= 600),
    ),
  ).slice(0, 40);

  if (cleanedTexts.length === 0) {
    res.json({ translations: {} });
    return;
  }

  const result: Record<string, string> = {};
  const pending: Array<{ index: number; text: string }> = [];

  cleanedTexts.forEach((text, index) => {
    const cached = translationCache.get(`${targetLang}::${text}`);
    if (cached !== undefined) {
      result[text] = cached;
    } else {
      pending.push({ index, text });
    }
  });

  if (pending.length === 0) {
    res.json({ translations: result });
    return;
  }

  if (ai) {
    try {
      const targetLanguageName = targetLang === 'th' ? 'Thai' : 'English';
      const response = await ai.models.generateContent({
        model: process.env.GEMINI_MODEL || 'gemini-4-hydrogen',
        contents: JSON.stringify(pending),
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            `You are a precise bilingual translator for the "Pixel Rangers" tower defense game wiki. ` +
            `Translate each item's "text" naturally and concisely into ${targetLanguageName}. ` +
            `Keep numbers, percentages, dates, proper unit names, and promo codes intact. ` +
            `If an item is already in ${targetLanguageName} or is a placeholder like "Soon", keep it accurate in ${targetLanguageName}. ` +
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
            const sourceEntry = pending.find((p) => p.index === item.index);
            const translated = item.translated.trim();
            if (sourceEntry && translated) {
              result[sourceEntry.text] = translated;
              setCachedTranslation(`${targetLang}::${sourceEntry.text}`, translated);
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
            setCachedTranslation(`${targetLang}::${entry.text}`, translated);
          }
        } catch (err) {
          console.error('Fallback translation error:', err);
        }
      }),
    );
  }

  res.json({ translations: result });
}
