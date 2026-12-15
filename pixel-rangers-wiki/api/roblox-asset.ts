// Vercel Function: Roblox thumbnail resolver + image proxy.
// Routed via vercel.json:
//   /api/roblox-asset/resolve?input=...  -> /api/roblox-asset?mode=resolve
//   /api/roblox-asset/:id                -> /api/roblox-asset?id=:id

const thumbCache = new Map<string, { imageUrl: string; expiresAt: number }>();
const CACHE_TTL_MS = 30 * 60 * 1000;
const MAX_CACHE = 2000;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

function parseRobloxAssetId(raw: string): string | null {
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

  const data = (await resp.json()) as {
    data?: Array<{ state?: string; imageUrl?: string }>;
  };
  const entry = data.data?.[0];
  if (!entry || entry.state === 'Blocked' || typeof entry.imageUrl !== 'string') return null;

  let parsed: URL;
  try {
    parsed = new URL(entry.imageUrl);
  } catch {
    return null;
  }
  const host = parsed.hostname.toLowerCase();
  if (parsed.protocol !== 'https:' || (host !== 'rbxcdn.com' && !host.endsWith('.rbxcdn.com'))) {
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

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);

  if (url.searchParams.get('mode') === 'resolve') {
    const assetId = parseRobloxAssetId(url.searchParams.get('input') ?? '');
    if (!assetId) {
      return json(
        {
          error:
            'รูปแบบ Roblox Asset ID ไม่ถูกต้อง (ใส่เฉพาะตัวเลข, rbxassetid://ID หรือลิงก์ Roblox)',
        },
        400,
      );
    }
    try {
      const thumb = await resolveThumbnailUrl(assetId);
      if (!thumb) {
        return json(
          { error: 'ไม่พบรูปภาพสำหรับ Roblox Asset ID นี้ หรือ Asset ถูกจำกัดการเข้าถึง' },
          404,
        );
      }
      return json({ assetId, url: `/api/roblox-asset/${assetId}`, previewUrl: thumb });
    } catch {
      return json({ error: 'ไม่สามารถเชื่อมต่อ Roblox Thumbnail API ได้ชั่วคราว' }, 502);
    }
  }

  const id = (url.searchParams.get('id') ?? '').trim();
  if (!/^\d{4,16}$/.test(id)) return new Response('Invalid Roblox Asset ID', { status: 400 });

  try {
    const thumb = await resolveThumbnailUrl(id);
    if (!thumb) return new Response('Roblox asset thumbnail not found', { status: 404 });

    const img = await fetch(thumb, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      signal: AbortSignal.timeout(8000),
    });
    const contentType = img.headers.get('content-type') || '';
    if (!img.ok || !contentType.toLowerCase().startsWith('image/')) {
      return new Response('Failed to load Roblox asset image', { status: 502 });
    }
    return new Response(await img.arrayBuffer(), {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=3600, s-maxage=3600',
      },
    });
  } catch {
    return new Response('Failed to fetch Roblox asset', { status: 502 });
  }
}
