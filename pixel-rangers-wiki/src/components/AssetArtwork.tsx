import { useEffect, useState } from 'react';
import { RARITY_GLOW_BG } from '../lib/rarityStyles';
import { extractRobloxAssetId, resolveAssetImageSrc } from '../lib/robloxAsset';
import type { Rarity, SvgFallbackKey } from '../types/wiki';

interface AssetArtworkProps {
  imageUrl?: string;
  svgKey?: SvgFallbackKey;
  alt: string;
  rarity: Rarity;
  className?: string;
}

function PixelEmblemSvg({ svgKey }: { svgKey?: SvgFallbackKey }) {
  switch (svgKey) {
    case 'shadow_bow':
      return (
        <svg viewBox="0 0 64 64" className="w-14 h-14" aria-hidden="true">
          <path
            d="M18 12 C42 18, 42 46, 18 52"
            fill="none"
            stroke="#c084fc"
            strokeWidth="4"
            strokeLinecap="square"
          />
          <line x1="18" y1="12" x2="18" y2="52" stroke="#94a3b8" strokeWidth="2" />
          <line x1="14" y1="32" x2="50" y2="32" stroke="#e2e8f0" strokeWidth="3" />
          <polygon points="52,32 43,27 43,37" fill="#c084fc" />
        </svg>
      );
    case 'nature_staff':
      return (
        <svg viewBox="0 0 64 64" className="w-14 h-14" aria-hidden="true">
          <rect x="29" y="22" width="6" height="32" fill="#92400e" />
          <polygon points="32,8 44,20 32,28 20,20" fill="#34d399" />
          <polygon points="32,12 39,20 32,24 25,20" fill="#a7f3d0" />
        </svg>
      );
    case 'flame_gauntlet':
      return (
        <svg viewBox="0 0 64 64" className="w-14 h-14" aria-hidden="true">
          <rect x="20" y="24" width="24" height="24" rx="2" fill="#dc2626" />
          <rect x="24" y="16" width="16" height="10" fill="#fb923c" />
          <polygon points="32,10 38,20 26,20" fill="#fde047" />
        </svg>
      );
    case 'relic_astrolabe':
      return (
        <svg viewBox="0 0 64 64" className="w-14 h-14" aria-hidden="true">
          <circle cx="32" cy="32" r="18" fill="none" stroke="#fbbf24" strokeWidth="3" />
          <circle cx="32" cy="32" r="11" fill="none" stroke="#f43f5e" strokeWidth="2" />
          <circle cx="32" cy="32" r="4" fill="#fde047" />
          <line x1="32" y1="10" x2="32" y2="54" stroke="#94a3b8" strokeWidth="2" />
        </svg>
      );
    case 'armor_tempest':
      return (
        <svg viewBox="0 0 64 64" className="w-14 h-14" aria-hidden="true">
          <polygon points="16,16 48,16 52,28 44,50 20,50 12,28" fill="#334155" stroke="#38bdf8" strokeWidth="3" />
          <polygon points="34,22 26,34 33,34 29,44 39,31 32,31" fill="#fde047" />
        </svg>
      );
    case 'ring_eagle':
      return (
        <svg viewBox="0 0 64 64" className="w-14 h-14" aria-hidden="true">
          <circle cx="32" cy="36" r="14" fill="none" stroke="#38bdf8" strokeWidth="5" />
          <polygon points="32,12 40,22 32,28 24,22" fill="#7dd3fc" />
        </svg>
      );
    case 'cube_trait':
      return (
        <svg viewBox="0 0 64 64" className="w-14 h-14" aria-hidden="true">
          <polygon points="32,12 50,22 32,32 14,22" fill="#c084fc" />
          <polygon points="14,22 32,32 32,52 14,42" fill="#7c3aed" />
          <polygon points="50,22 32,32 32,52 50,42" fill="#5b21b6" />
        </svg>
      );
    case 'ingot_obsidian':
      return (
        <svg viewBox="0 0 64 64" className="w-14 h-14" aria-hidden="true">
          <polygon points="18,26 46,26 52,42 12,42" fill="#475569" stroke="#94a3b8" strokeWidth="2" />
          <polygon points="22,22 42,22 46,26 18,26" fill="#64748b" />
        </svg>
      );
    case 'gem_currency':
      return (
        <svg viewBox="0 0 64 64" className="w-14 h-14" aria-hidden="true">
          <polygon points="22,16 42,16 52,28 32,50 12,28" fill="#10b981" />
          <polygon points="22,16 42,16 32,28" fill="#6ee7b7" />
        </svg>
      );
    case 'core_citadel':
      return (
        <svg viewBox="0 0 64 64" className="w-14 h-14" aria-hidden="true">
          <polygon points="32,10 48,26 42,50 22,50 16,26" fill="#e11d48" />
          <polygon points="32,18 40,28 32,42 24,28" fill="#fda4af" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 64 64" className="w-14 h-14" aria-hidden="true">
          <polygon points="32,12 48,32 32,52 16,32" fill="#f59e0b" />
          <polygon points="32,18 42,32 32,46 22,32" fill="#fde68a" />
        </svg>
      );
  }
}

export function AssetArtwork({
  imageUrl,
  svgKey,
  alt,
  rarity,
  className = '',
}: AssetArtworkProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [imageUrl]);

  const resolvedSrc = resolveAssetImageSrc(imageUrl);

  if (resolvedSrc && !hasError) {
    const isRobloxAsset = Boolean(extractRobloxAssetId(imageUrl));
    const isPixelSprite = !isRobloxAsset && resolvedSrc.toLowerCase().endsWith('.png');
    return (
      <div
        className={`relative overflow-hidden bg-gradient-to-br ${RARITY_GLOW_BG[rarity] ?? RARITY_GLOW_BG.Rare} ${className}`}
      >
        <img
          src={resolvedSrc}
          alt={alt}
          draggable={false}
          referrerPolicy="no-referrer"
          onError={() => setHasError(true)}
          className={`w-full h-full select-none transition-transform duration-200 ${
            isPixelSprite
              ? 'object-contain p-1.5 [image-rendering:pixelated]'
              : isRobloxAsset
                ? 'object-contain p-1'
                : 'object-cover'
          }`}
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br ${RARITY_GLOW_BG[rarity] ?? RARITY_GLOW_BG.Rare} flex flex-col items-center justify-center p-2 ${className}`}
      role="img"
      aria-label={alt}
    >
      <div
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'radial-gradient(rgba(241,245,249,0.22) 1px, transparent 1px)',
          backgroundSize: '8px 8px',
        }}
      />
      <div className="relative z-10 flex flex-col items-center gap-1">
        <PixelEmblemSvg svgKey={svgKey} />
      </div>
    </div>
  );
}
