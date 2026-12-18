export type WikiTab = 'units' | 'gear' | 'items' | 'tierlist' | 'codes';
export type WikiPage = 'home' | WikiTab | 'evolution';

export type Rarity =
  | 'Exclusive'
  | 'Secret'
  | 'Mythic'
  | 'Legendary'
  | 'Epic'
  | 'Rare'
  | 'Common';
export const ELEMENT_TYPES = ['Flame', 'Nature', 'Water', 'Dark', 'Light'] as const;
export type ElementType = (typeof ELEMENT_TYPES)[number];
export type UnitRole = 'DPS' | 'Support' | 'Hybrid';
export type TierRank = string;
export type GearSlot = string;
export type ItemCategory = string;
export type CodeStatus = 'Active' | 'Expired';
export type TierlistMode = 'Overall Meta' | 'Infinite Mode' | 'Boss Raids' | 'Beginner';

export type TierColorKey =
  | 'coral'
  | 'orange'
  | 'peach'
  | 'yellow'
  | 'lime'
  | 'emerald'
  | 'cyan'
  | 'sky'
  | 'purple'
  | 'pink'
  | 'silver';

export interface TierRowConfig {
  id: string;
  label: string;
  color: TierColorKey;
}

export interface WikiBannerConfig {
  imageUrl: string;
  title: string;
  subtitle?: string;
}

export const DEFAULT_TIER_ROWS: TierRowConfig[] = [
  { id: 'meta', label: 'Meta', color: 'coral' },
  { id: 's', label: 'S', color: 'yellow' },
  { id: 'a', label: 'A', color: 'orange' },
  { id: 'b', label: 'B', color: 'peach' },
  { id: 'c', label: 'C', color: 'yellow' },
  { id: 'd', label: 'D', color: 'lime' },
  { id: 'fram', label: 'Fram', color: 'yellow' },
  { id: 'support_team', label: 'Support team', color: 'yellow' },
  { id: 'collection', label: 'Collection', color: 'yellow' },
  { id: 'cheat', label: 'Cheat', color: 'silver' },
];

export const DEFAULT_GEAR_SLOTS: string[] = ['Weapon', 'Armor', 'Accessory'];
export const DEFAULT_ITEM_CATEGORIES: string[] = [
  'XP Stars',
  'Evolution',
  'Cursed Arts',
  'Grand Pirates',
  'Bizarre Stands',
  'Dragon Orbs',
  'Spirit Realm',
];

export type SvgFallbackKey =
  | 'crimson_blade'
  | 'astral_mage'
  | 'thunder_vanguard'
  | 'shadow_bow'
  | 'nature_staff'
  | 'flame_gauntlet'
  | 'sunforged_blade'
  | 'relic_astrolabe'
  | 'armor_tempest'
  | 'ring_eagle'
  | 'astral_shard'
  | 'cube_trait'
  | 'ingot_obsidian'
  | 'gem_currency'
  | 'core_citadel';

export interface UnitUpgradeLevel {
  level: number;
  cost: number;
  damage: number;
  spa: number;
  range: number;
}

export interface EvolutionMaterialRequirement {
  itemId: string;
  quantity: number;
}

export interface EvolutionRequirement {
  targetUnitId: string;
  materials?: EvolutionMaterialRequirement[];
  requiredUnitIds?: string[];
  cost?: number;
  condition?: string;
}

export interface WikiEvolutionEdge {
  id: string;
  fromUnitId: string;
  toUnitId: string;
  materials?: EvolutionMaterialRequirement[];
  requiredUnitIds?: string[];
  cost?: number;
  condition?: string;
}

export function buildEvolutionEdgeId(fromUnitId: string, toUnitId: string): string {
  const safeFrom = fromUnitId.trim().replace(/[^a-zA-Z0-9_-]+/g, '_');
  const safeTo = toUnitId.trim().replace(/[^a-zA-Z0-9_-]+/g, '_');
  const combined = `${safeFrom}__to__${safeTo}`;
  if (combined.length <= 128) return combined;
  // Deterministic compact fallback if IDs are exceptionally long
  let hash = 0;
  for (let i = 0; i < combined.length; i += 1) {
    hash = (hash * 31 + combined.charCodeAt(i)) >>> 0;
  }
  return `${safeFrom.slice(0, 50)}__${safeTo.slice(0, 50)}_${hash.toString(36)}`.slice(0, 128);
}

export interface WikiUnit {
  id: string;
  name: string;
  title: string;
  rarity: Rarity;
  element: ElementType;
  role: UnitRole;
  attackType: string;
  deployCost: number;
  maxDps: number;
  baseDmg: number;
  spa: number;
  range: number;
  tier: TierRank;
  tierByMode?: Partial<Record<TierlistMode, TierRank>>;
  tierNote?: string;
  obtainment: string;
  passiveName: string;
  passiveDesc: string;
  imageUrl?: string;
  svgKey?: SvgFallbackKey;
  upgrades?: UnitUpgradeLevel[];
  evolvesFrom?: string[];
  evolvesInto?: string[];
  evolutionRequirements?: EvolutionRequirement[];
  isExample?: boolean;
}

export interface WikiGear {
  id: string;
  name: string;
  slot: GearSlot;
  rarity: Rarity;
  primaryStat: string;
  secondaryStat: string;
  passiveEffect: string;
  source: string;
  imageUrl?: string;
  svgKey?: SvgFallbackKey;
  recipeMaterials?: string[];
  isExample?: boolean;
}

export function isWorldBossGear(
  gearItem: Pick<WikiGear, 'id' | 'source' | 'passiveEffect'>,
): boolean {
  if (gearItem.id.startsWith('wb_')) return true;
  const src = (gearItem.source || '').trim().toLowerCase();
  const passive = (gearItem.passiveEffect || '').trim().toLowerCase();
  return src.startsWith('world boss') || passive.startsWith('world boss');
}

export function clampGearSubStatPercent(
  secondaryStat: string,
  isWorldBoss = false,
  maxPercent = 8,
): string {
  const trimmed = secondaryStat.trim();
  if (!trimmed) return trimmed;
  const isExplicitSubstat = /substat/i.test(trimmed);
  if (isWorldBoss && !isExplicitSubstat) {
    return trimmed;
  }
  return trimmed.replace(/(\+?\s*)(\d+(?:\.\d+)?)(\s*%)/g, (full, prefix: string, numStr: string, suffix: string) => {
    const val = Number(numStr);
    if (!Number.isFinite(val) || val <= maxPercent) return full;
    return `${prefix}${maxPercent}${suffix}`;
  });
}

export interface WikiItem {
  id: string;
  name: string;
  category: ItemCategory;
  rarity: Rarity;
  description: string;
  dropLocation: string;
  stackCap: number;
  imageUrl?: string;
  svgKey?: SvgFallbackKey;
  usedFor?: string;
  isExample?: boolean;
}

export interface WikiCode {
  id: string;
  code: string;
  rewards: string;
  status: CodeStatus;
  requirement: string;
  addedDate: string;
  isExample?: boolean;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  photoURL?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserTracker {
  uid: string;
  redeemedCodes: string[];
  bookmarkedIds: string[];
  updatedAt?: unknown;
}

export const BLUEPRINT_LIMITS = {
  ID_MAX: 64,
  NAME_MAX: 80,
  TITLE_MAX: 100,
  DESC_MAX: 320,
  PASSIVE_DESC_MAX: 400,
  SOURCE_MAX: 160,
  IMAGE_URL_MAX: 512,
  CODE_MAX: 32,
  ARRAY_MAX: 50,
} as const;
