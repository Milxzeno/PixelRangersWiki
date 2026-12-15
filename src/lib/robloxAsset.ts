const PURE_DIGITS_RE = /^\d{4,16}$/;
const RBXASSET_RE = /^rbxassetid:\/\/(\d{4,16})(?:[/?#].*)?$/i;
const PROXY_PATH_RE = /^\/api\/roblox-asset\/(\d{4,16})(?:[/?#].*)?$/i;

export function extractRobloxAssetId(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (PURE_DIGITS_RE.test(trimmed)) {
    return trimmed;
  }

  const rbxMatch = RBXASSET_RE.exec(trimmed);
  if (rbxMatch) {
    return rbxMatch[1];
  }

  const proxyMatch = PROXY_PATH_RE.exec(trimmed);
  if (proxyMatch) {
    return proxyMatch[1];
  }

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    if (host !== 'roblox.com' && !host.endsWith('.roblox.com')) {
      return null;
    }

    const idParam = parsed.searchParams.get('id') || parsed.searchParams.get('assetId');
    if (idParam && PURE_DIGITS_RE.test(idParam.trim())) {
      return idParam.trim();
    }

    const pathMatch =
      /\/(?:library|catalog|store\/asset|assets|asset|marketplace\/asset)\/(\d{4,16})(?:\/|$)/i.exec(
        parsed.pathname,
      );
    if (pathMatch) {
      return pathMatch[1];
    }
  } catch {
    return null;
  }

  return null;
}

export function toRobloxAssetProxyUrl(assetId: string): string {
  return `/api/roblox-asset/${assetId}`;
}

export function resolveAssetImageSrc(rawUrl?: string): string | undefined {
  if (!rawUrl) return undefined;
  const trimmed = rawUrl.trim();
  if (!trimmed) return undefined;

  const assetId = extractRobloxAssetId(trimmed);
  if (assetId) {
    return toRobloxAssetProxyUrl(assetId);
  }
  return trimmed;
}
