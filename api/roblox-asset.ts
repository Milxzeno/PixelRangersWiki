// Vercel Serverless Function — Roblox thumbnail proxy.
//   GET /api/roblox-asset/resolve?input=<id|rbxassetid://id|roblox url>  → JSON { assetId, url, previewUrl }
//   GET /api/roblox-asset/<id>                                           → image bytes
// (the two URLs are rewritten to this file by vercel.json)

interface Req {
  query: Record<string, string | string[] | undefined>;
}
interface Res {
  status(code: number): Res;
  json(body: unknown): void;
  send(body: unknown): void;
  setHeader(name: string, value: string): void;
}

const cache = new Map<string, { imageUrl: string; expiresAt: number }>();
const TTL_MS = 30 * 60 * 1000;
const MAX_CACHE = 2000;

const one = (v: string | string[] | undefined): string => (Array.isArray(v) ? v[0] ?? '' : v ?? '');

function parseAssetId(raw: string): string | null {
  const trimmed = raw.trim();
  if (/^\d{4,16}$/.test(trimmed)) return trimmed;
  const rbx = /^rbxassetid:\/\/(\d{4,16})(?:[/?#].*)?$/i.exec(trimmed);
  if (rbx) return rbx[1];
  const proxy = /^\/api\/roblox-asset\/(\d{4,16})(?:[/?#].*)?$/i.exec(trimmed);
  if (proxy) return proxy[1];
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    if (host !== 'roblox.com' && !host.endsWith('.roblox.com')) return null;
    const idParam = parsed.searchParams.get('id') || parsed.searchParams.get('assetId');
    if (idParam && /^\d{4,16}$/.test(idParam.trim())) return idParam.trim();
    const m =
      /\/(?:library|catalog|store\/asset|assets|asset|marketplace\/asset)\/(\d{4,16})(?:\/|$)/i.exec(
        parsed.pathname,
      );
    return m ? m[1] : null;
  } catch {
    return null;
  }
}

async function resolveThumbnailUrl(assetId: string): Promise<string | null> {
  const now = Date.now();
  const hit = cache.get(assetId);
  if (hit && hit.expiresAt > now) return hit.imageUrl;

  const endpoint =
    `https://thumbnails.roblox.com/v1/assets?assetIds=${encodeURIComponent(assetId)}` +
    `&returnPolicy=PlaceHolder&size=420x420&format=Png&isCircular=false`;
  const resp = await fetch(endpoint, {
    headers: { 'User-Agent': 'Mozilla/5.0' },
    signal: AbortSignal.timeout(8000),
  });
  if (!resp.ok) return null;

  const json = (await resp.json()) as { data?: Array<{ state?: string; imageUrl?: string }> };
  const entry = json.data?.[0];
  if (!entry || entry.state === 'Blocked' || typeof entry.imageUrl !== 'string') return null;

  let thumb: URL;
  try {
    thumb = new URL(entry.imageUrl);
  } catch {
    return null;
  }
  const host = thumb.hostname.toLowerCase();
  if (thumb.protocol !== 'https:' || (host !== 'rbxcdn.com' && !host.endsWith('.rbxcdn.com'))) {
    return null;
  }

  if (entry.state === 'Completed') {
    if (cache.size >= MAX_CACHE) {
      const first = cache.keys().next().value;
      if (first !== undefined) cache.delete(first);
    }
    cache.set(assetId, { imageUrl: entry.imageUrl, expiresAt: now + TTL_MS });
  }
  return entry.imageUrl;
}

export default async function handler(req: Req, res: Res) {
  const action = one(req.query.action);

  if (action === 'resolve') {
    const assetId = parseAssetId(one(req.query.input));
    if (!assetId) {
      res.status(400).json({
        error: 'รูปแบบ Roblox Asset ID ไม่ถูกต้อง (ใส่เฉพาะตัวเลข, rbxassetid://ID หรือลิงก์ Roblox)',
      });
      return;
    }
    try {
      const previewUrl = await resolveThumbnailUrl(assetId);
      if (!previewUrl) {
        res.status(404).json({
          error: 'ไม่พบรูปภาพสำหรับ Roblox Asset ID นี้ หรือ Asset ถูกจำกัดการเข้าถึง',
        });
        return;
      }
      res.json({ assetId, url: `/api/roblox-asset/${assetId}`, previewUrl });
    } catch {
      res.status(502).json({ error: 'ไม่สามารถเชื่อมต่อ Roblox Thumbnail API ได้ชั่วคราว' });
    }
    return;
  }

  const id = one(req.query.id).trim();
  if (!/^\d{4,16}$/.test(id)) {
    res.status(400).send('Invalid Roblox Asset ID');
    return;
  }
  try {
    const thumbUrl = await resolveThumbnailUrl(id);
    if (!thumbUrl) {
      res.status(404).send('Roblox asset thumbnail not found');
      return;
    }
    const img = await fetch(thumbUrl, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      signal: AbortSignal.timeout(8000),
    });
    const contentType = img.headers.get('content-type') || '';
    if (!img.ok || !contentType.toLowerCase().startsWith('image/')) {
      res.status(502).send('Failed to load Roblox asset image');
      return;
    }
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, s-maxage=3600, max-age=3600');
    res.send(Buffer.from(await img.arrayBuffer()));
  } catch {
    res.status(502).send('Failed to fetch Roblox asset');
  }
}
