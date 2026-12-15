import { useCallback, useEffect, useState } from 'react';
import { useLanguage, type AppLanguage } from '../context/LanguageContext';
import { needsRemoteTranslation, translateWikiTextSync } from '../lib/wikiTranslate';

const STORAGE_KEY = 'pr_wiki_tr_v2';
const MAX_CACHE_ENTRIES = 800;

const memoryCache = new Map<string, string>();
const queuedByLang: Record<AppLanguage, Set<string>> = {
  en: new Set<string>(),
  th: new Set<string>(),
};
const inFlightKeys = new Set<string>();
const failedUntilByKey = new Map<string, number>();
const listeners = new Set<() => void>();

let cacheLoaded = false;
let flushTimer: number | null = null;

function ensureCacheLoaded() {
  if (cacheLoaded) return;
  cacheLoaded = true;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (parsed && typeof parsed === 'object') {
      for (const [k, v] of Object.entries(parsed)) {
        if (typeof v === 'string' && v.trim()) {
          memoryCache.set(k, v);
        }
      }
    }
  } catch {
    // Ignore storage read failures
  }
}

function persistCache() {
  try {
    const entries = Array.from(memoryCache.entries());
    const trimmed =
      entries.length > MAX_CACHE_ENTRIES
        ? entries.slice(entries.length - MAX_CACHE_ENTRIES)
        : entries;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(Object.fromEntries(trimmed)));
  } catch {
    // Ignore storage quota errors
  }
}

function notifyListeners() {
  for (const listener of listeners) {
    listener();
  }
}

async function flushQueueForLang(targetLang: AppLanguage) {
  const queue = queuedByLang[targetLang];
  if (queue.size === 0) return;

  const allPending = Array.from(queue);
  queue.clear();

  for (let i = 0; i < allPending.length; i += 35) {
    const batch = allPending.slice(i, i + 35);
    batch.forEach((text) => inFlightKeys.add(`${targetLang}::${text}`));

    try {
      const resp = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetLang, texts: batch }),
      });

      if (!resp.ok) {
        const retryAt = Date.now() + 10_000;
        batch.forEach((text) => failedUntilByKey.set(`${targetLang}::${text}`, retryAt));
        continue;
      }

      const data = (await resp.json()) as { translations?: Record<string, string> };
      const map = data.translations ?? {};
      let updated = false;

      for (const sourceText of batch) {
        const translated = map[sourceText];
        if (typeof translated === 'string' && translated.trim()) {
          memoryCache.set(`${targetLang}::${sourceText}`, translated.trim());
          updated = true;
        } else {
          failedUntilByKey.set(`${targetLang}::${sourceText}`, Date.now() + 10_000);
        }
      }

      if (updated) {
        persistCache();
        notifyListeners();
      }
    } catch {
      const retryAt = Date.now() + 10_000;
      batch.forEach((text) => failedUntilByKey.set(`${targetLang}::${text}`, retryAt));
    } finally {
      batch.forEach((text) => inFlightKeys.delete(`${targetLang}::${text}`));
    }
  }
}

function scheduleTranslation(text: string, targetLang: AppLanguage) {
  const trimmed = text.trim();
  if (!trimmed || trimmed.length > 600) return;

  const key = `${targetLang}::${trimmed}`;
  if (memoryCache.has(key) || inFlightKeys.has(key)) return;

  const failedUntil = failedUntilByKey.get(key);
  if (failedUntil && Date.now() < failedUntil) return;

  queuedByLang[targetLang].add(trimmed);
  if (flushTimer !== null) return;

  flushTimer = window.setTimeout(() => {
    flushTimer = null;
    void flushQueueForLang('en');
    void flushQueueForLang('th');
  }, 45);
}

export function useWikiTranslator() {
  const { lang } = useLanguage();
  const [, setVersion] = useState(0);

  ensureCacheLoaded();

  useEffect(() => {
    const bump = () => setVersion((v) => v + 1);
    listeners.add(bump);
    return () => {
      listeners.delete(bump);
    };
  }, []);

  const tr = useCallback(
    (rawText?: string): string => {
      if (!rawText) return '';
      const trimmed = rawText.trim();
      if (!trimmed) return '';

      const sync = translateWikiTextSync(trimmed, lang);
      if (sync.matched) return sync.text;

      const cacheKey = `${lang}::${trimmed}`;
      const cached = memoryCache.get(cacheKey);
      if (cached !== undefined) return cached;

      if (needsRemoteTranslation(trimmed, lang)) {
        scheduleTranslation(trimmed, lang);
      }
      return trimmed;
    },
    [lang],
  );

  return { lang, tr };
}
