import type { VercelRequest, VercelResponse } from '@vercel/node';

// Routed by vercel.json rewrites:
//   /api/roblox-asset/resolve?input=...  ->  /api/roblox-asset?mode=resolve&input=...
//   /api/roblox-asset/:id                ->  /api/roblox-asset?id=:id

const thumbCache = new Map<string, { imageUrl: string; expiresAt: number }>();
const CACHE_TTL_MS = 30 * 60 * 1000;
const MAX_CACHE = 2000;

function first(v: string | string[] | undefined): string {
  return Array.isArray(v) ? (v[0] ?? '') : (v ?? '');
}

function parseRobloxAssetId(raw: string): string | null {
  const trimmed = raw.trim();
  if (/^\d{4,16}$/.test(trimmed)) return trimmed;
  const rbxMatch = /^rbxassetid:\/\/(\d{4,16})(?:[/?#].*)?$/i.exec(trimmed);
  if (rbxMatch) return rbxMatch[1];
  const proxyMatch = /^\/api\/roblox-asset\/(\d{4,16})(?:[/?#].*)?$/i.exec(trimmed);
  if (proxyMatch) return proxyMatch[1];
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    if (host !== 'roblox.com' && !host.endsWith('.roblox.com')) return null;
    const idParam = parsed.searchParams.get('id') || parsed.searchParams.get('assetId');
    if (idParam && /^\d{4,16}$/.test(idParam.trim())) return idParam.trim();
    const pathMatch =
      /\/(?:library|catalog|store\/asset|assets|asset|marketplace\/asset)\/(\d{4,16})(?:\/|$)/i.exec(
        parsed.pathname,
      );
    return pathMatch ? pathMatch[1] : null;
  } catch {
    return null;
  }
}

async function resolveThumbnailUrl(assetId: string): Promise<string | null> {
  const now = Date.now();
  const cached = thumbCache.get(assetId);
  if (cached && cached.expiresAt > now) return cached.imageUrl;

  const endpoint =
    `https://thumbnails.roblox.com/v1/assets` +
    `?assetIds=${encodeURIComponent(assetId)}` +
    `&returnPolicy=PlaceHolder&size=420x420&format=Png&isCircular=false`;

  const resp = await fetch(endpoint, {
    headers: { 'User-Agent': 'Mozilla/5.0' },
    signal: AbortSignal.timeout(8000),
  });
  if (!resp.ok) return null;

  const json = (await resp.json()) as {
    data?: Array<{ state?: string; imageUrl?: string }>;
  };
  const entry = json.data?.[0];
  if (!entry || entry.state === 'Blocked' || typeof entry.imageUrl !== 'string') return null;

  let parsedThumb: URL;
  try {
    parsedThumb = new URL(entry.imageUrl);
  } catch {
    return null;
  }
  const host = parsedThumb.hostname.toLowerCase();
  if (parsedThumb.protocol !== 'https:' || (host !== 'rbxcdn.com' && !host.endsWith('.rbxcdn.com'))) {
    return null;
  }

  if (entry.state === 'Completed') {
    if (thumbCache.size >= MAX_CACHE) {
      const firstKey = thumbCache.keys().next().value;
      if (firstKey !== undefined) thumbCache.delete(firstKey);
    }
    thumbCache.set(assetId, { imageUrl: entry.imageUrl, expiresAt: now + CACHE_TTL_MS });
  }
  return entry.imageUrl;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    res.status(405).send('Method not allowed');
    return;
  }

  // ---- /api/roblox-asset/resolve?input=... ----
  if (first(req.query.mode) === 'resolve') {
    const assetId = parseRobloxAssetId(first(req.query.input));
    if (!assetId) {
      res.status(400).json({
        error: 'รูปแบบ Roblox Asset ID ไม่ถูกต้อง (ใส่เฉพาะตัวเลข, rbxassetid://ID หรือลิงก์ Roblox)',
      });
      return;
    }
    try {
      const thumbUrl = await resolveThumbnailUrl(assetId);
      if (!thumbUrl) {
        res.status(404).json({
          error: 'ไม่พบรูปภาพสำหรับ Roblox Asset ID นี้ หรือ Asset ถูกจำกัดการเข้าถึง',
        });
        return;
      }
      res.json({ assetId, url: `/api/roblox-asset/${assetId}`, previewUrl: thumbUrl });
    } catch {
      res.status(502).json({ error: 'ไม่สามารถเชื่อมต่อ Roblox Thumbnail API ได้ชั่วคราว' });
    }
    return;
  }

  // ---- /api/roblox-asset/:id (image proxy) ----
  const idParam = first(req.query.id).trim();
  if (!/^\d{4,16}$/.test(idParam)) {
    res.status(400).send('Invalid Roblox Asset ID');
    return;
  }

  try {
    const thumbUrl = await resolveThumbnailUrl(idParam);
    if (!thumbUrl) {
      res.status(404).send('Roblox asset thumbnail not found');
      return;
    }
    const imgResp = await fetch(thumbUrl, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      signal: AbortSignal.timeout(8000),
    });
    const contentType = imgResp.headers.get('content-type') || '';
    if (!imgResp.ok || !contentType.toLowerCase().startsWith('image/')) {
      res.status(502).send('Failed to load Roblox asset image');
      return;
    }
    const buf = Buffer.from(await imgResp.arrayBuffer());
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=3600');
    res.send(buf);
  } catch {
    res.status(502).send('Failed to fetch Roblox asset');
  }
}
