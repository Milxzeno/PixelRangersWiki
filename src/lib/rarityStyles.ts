import type { ElementType, Rarity, TierColorKey, TierRowConfig } from '../types/wiki';

export const RARITY_TEXT_COLOR: Record<Rarity, string> = {
  Exclusive: 'text-pink-400',
  Secret: 'text-red-400',
  Mythic: 'rarity-mythic-text',
  Legendary: 'text-amber-400',
  Epic: 'text-purple-400',
  Rare: 'text-sky-400',
  Common: 'text-slate-300',
};

export const RARITY_RING_COLOR: Record<Rarity, string> = {
  Exclusive: 'border-pink-400/55',
  Secret: 'border-red-500/50',
  Mythic: 'rarity-mythic-ring',
  Legendary: 'border-amber-400/50',
  Epic: 'border-purple-500/45',
  Rare: 'border-sky-500/45',
  Common: 'border-slate-500/45',
};

export const RARITY_GLOW_BG: Record<Rarity, string> = {
  Exclusive: 'from-pink-950/60 via-fuchsia-950/30 to-slate-950',
  Secret: 'from-red-950/60 via-slate-900 to-slate-950',
  Mythic: 'rarity-mythic-glow',
  Legendary: 'from-amber-950/55 via-yellow-950/25 to-slate-950',
  Epic: 'from-purple-950/55 via-slate-900 to-slate-950',
  Rare: 'from-sky-950/50 via-slate-900 to-slate-950',
  Common: 'from-slate-800/60 via-slate-900 to-slate-950',
};

export const ELEMENT_TEXT_COLOR: Record<ElementType, string> = {
  Flame: 'text-orange-400',
  Nature: 'text-emerald-400',
  Water: 'text-sky-400',
  Dark: 'text-purple-400',
  Light: 'text-amber-400',
};

export const TIER_COLOR_PRESETS: Record<
  TierColorKey,
  {
    name: string;
    barBg: string;
    barText: string;
    dotBg: string;
    badgeBg: string;
    badgeText: string;
    badgeBorder: string;
  }
> = {
  coral: {
    name: 'Red',
    barBg: 'bg-[#ff7f7f]',
    barText: 'text-slate-950',
    dotBg: 'bg-[#ff7f7f]',
    badgeBg: 'bg-rose-500/15',
    badgeText: 'text-rose-300',
    badgeBorder: 'border-rose-500/35',
  },
  orange: {
    name: 'Orange',
    barBg: 'bg-[#ffbf7f]',
    barText: 'text-slate-950',
    dotBg: 'bg-[#ffbf7f]',
    badgeBg: 'bg-orange-500/15',
    badgeText: 'text-orange-300',
    badgeBorder: 'border-orange-500/35',
  },
  peach: {
    name: 'Gold',
    barBg: 'bg-[#ffdf7f]',
    barText: 'text-slate-950',
    dotBg: 'bg-[#ffdf7f]',
    badgeBg: 'bg-amber-500/15',
    badgeText: 'text-amber-300',
    badgeBorder: 'border-amber-500/35',
  },
  yellow: {
    name: 'Yellow',
    barBg: 'bg-[#ffff7f]',
    barText: 'text-slate-950',
    dotBg: 'bg-[#ffff7f]',
    badgeBg: 'bg-yellow-500/15',
    badgeText: 'text-yellow-300',
    badgeBorder: 'border-yellow-500/35',
  },
  lime: {
    name: 'Lime',
    barBg: 'bg-[#bfff7f]',
    barText: 'text-slate-950',
    dotBg: 'bg-[#bfff7f]',
    badgeBg: 'bg-lime-500/15',
    badgeText: 'text-lime-300',
    badgeBorder: 'border-lime-500/35',
  },
  emerald: {
    name: 'Green',
    barBg: 'bg-[#7fff9f]',
    barText: 'text-slate-950',
    dotBg: 'bg-[#7fff9f]',
    badgeBg: 'bg-emerald-500/15',
    badgeText: 'text-emerald-300',
    badgeBorder: 'border-emerald-500/35',
  },
  cyan: {
    name: 'Cyan',
    barBg: 'bg-[#7fffff]',
    barText: 'text-slate-950',
    dotBg: 'bg-[#7fffff]',
    badgeBg: 'bg-cyan-500/15',
    badgeText: 'text-cyan-300',
    badgeBorder: 'border-cyan-500/35',
  },
  sky: {
    name: 'Sky',
    barBg: 'bg-[#7fbfff]',
    barText: 'text-slate-950',
    dotBg: 'bg-[#7fbfff]',
    badgeBg: 'bg-sky-500/15',
    badgeText: 'text-sky-300',
    badgeBorder: 'border-sky-500/35',
  },
  purple: {
    name: 'Purple',
    barBg: 'bg-[#bf7fff]',
    barText: 'text-slate-950',
    dotBg: 'bg-[#bf7fff]',
    badgeBg: 'bg-purple-500/15',
    badgeText: 'text-purple-300',
    badgeBorder: 'border-purple-500/35',
  },
  pink: {
    name: 'Pink',
    barBg: 'bg-[#ff7fbf]',
    barText: 'text-slate-950',
    dotBg: 'bg-[#ff7fbf]',
    badgeBg: 'bg-pink-500/15',
    badgeText: 'text-pink-300',
    badgeBorder: 'border-pink-500/35',
  },
  silver: {
    name: 'Silver',
    barBg: 'bg-[#e2e8f0]',
    barText: 'text-slate-950',
    dotBg: 'bg-[#e2e8f0]',
    badgeBg: 'bg-slate-500/15',
    badgeText: 'text-slate-300',
    badgeBorder: 'border-slate-500/35',
  },
};

export const TIER_COLOR_KEYS = Object.keys(TIER_COLOR_PRESETS) as TierColorKey[];

export const TIER_STYLE: Record<string, { bg: string; text: string; border: string }> = {
  Meta: {
    bg: TIER_COLOR_PRESETS.coral.badgeBg,
    text: TIER_COLOR_PRESETS.coral.badgeText,
    border: TIER_COLOR_PRESETS.coral.badgeBorder,
  },
  'S+': {
    bg: TIER_COLOR_PRESETS.coral.badgeBg,
    text: TIER_COLOR_PRESETS.coral.badgeText,
    border: TIER_COLOR_PRESETS.coral.badgeBorder,
  },
  S: {
    bg: TIER_COLOR_PRESETS.yellow.badgeBg,
    text: TIER_COLOR_PRESETS.yellow.badgeText,
    border: TIER_COLOR_PRESETS.yellow.badgeBorder,
  },
  A: {
    bg: TIER_COLOR_PRESETS.orange.badgeBg,
    text: TIER_COLOR_PRESETS.orange.badgeText,
    border: TIER_COLOR_PRESETS.orange.badgeBorder,
  },
  B: {
    bg: TIER_COLOR_PRESETS.peach.badgeBg,
    text: TIER_COLOR_PRESETS.peach.badgeText,
    border: TIER_COLOR_PRESETS.peach.badgeBorder,
  },
  C: {
    bg: TIER_COLOR_PRESETS.yellow.badgeBg,
    text: TIER_COLOR_PRESETS.yellow.badgeText,
    border: TIER_COLOR_PRESETS.yellow.badgeBorder,
  },
  D: {
    bg: TIER_COLOR_PRESETS.lime.badgeBg,
    text: TIER_COLOR_PRESETS.lime.badgeText,
    border: TIER_COLOR_PRESETS.lime.badgeBorder,
  },
};

export function getTierColorPreset(color?: string) {
  if (color && color in TIER_COLOR_PRESETS) {
    return TIER_COLOR_PRESETS[color as TierColorKey];
  }
  return TIER_COLOR_PRESETS.silver;
}

export function getTierBadgeStyle(
  tier: string,
  tierRows?: TierRowConfig[],
): { bg: string; text: string; border: string } {
  if (tierRows) {
    const matched = tierRows.find(
      (r) => r.id === tier || r.label.toLowerCase() === tier.toLowerCase(),
    );
    if (matched) {
      const preset = getTierColorPreset(matched.color);
      return {
        bg: preset.badgeBg,
        text: preset.badgeText,
        border: preset.badgeBorder,
      };
    }
  }
  return (
    TIER_STYLE[tier] ??
    TIER_STYLE[tier.toUpperCase()] ?? {
      bg: 'bg-slate-500/15',
      text: 'text-slate-300',
      border: 'border-slate-500/35',
    }
  );
}
