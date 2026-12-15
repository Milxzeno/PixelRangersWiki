import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Award,
  Check,
  CopyPlus,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Images,
  LayoutDashboard,
  Package,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Shield,
  Swords,
  Tags,
  Ticket,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { EXAMPLE_UNITS, HERO_BANNER_IMAGE } from '../data/exampleWikiData';
import {
  getTierBadgeStyle,
  RARITY_RING_COLOR,
  RARITY_TEXT_COLOR,
  TIER_COLOR_KEYS,
  TIER_COLOR_PRESETS,
} from '../lib/rarityStyles';
import { resolveAssetImageSrc } from '../lib/robloxAsset';
import {
  ELEMENT_TYPES,
  isWorldBossGear,
  type CodeStatus,
  type ElementType,
  type GearSlot,
  type ItemCategory,
  type Rarity,
  type TierColorKey,
  type TierRank,
  type TierRowConfig,
  type UnitRole,
  type WikiBannerConfig,
  type WikiCode,
  type WikiGear,
  type WikiItem,
  type WikiUnit,
} from '../types/wiki';
import { AssetArtwork } from './AssetArtwork';
import { ImageDropzone } from './ImageDropzone';

export type AdminCollectionTab =
  | 'units'
  | 'gear'
  | 'items'
  | 'tierlist'
  | 'codes'
  | 'subtabs'
  | 'banner';

export type AdminEditTarget =
  | { tab: 'units'; item: WikiUnit }
  | { tab: 'gear'; item: WikiGear }
  | { tab: 'items'; item: WikiItem }
  | { tab: 'codes'; item: WikiCode }
  | null;

interface AdminDashboardProps {
  initialTab?: AdminCollectionTab;
  initialEdit?: AdminEditTarget;
  onBackToWiki: () => void;
  isUsingLiveDb: boolean;
  units: WikiUnit[];
  gear: WikiGear[];
  items: WikiItem[];
  codes: WikiCode[];
  gearSlots: string[];
  itemCategories: string[];
  showWorldBossGear: boolean;
  onToggleWorldBossGear: (visible: boolean) => Promise<void>;
  tierRows: TierRowConfig[];
  bannerConfig: WikiBannerConfig;
  onSaveSubtabs: (next: { gearSlots?: string[]; itemCategories?: string[] }) => Promise<void>;
  onSaveTierRows: (rows: TierRowConfig[]) => Promise<void>;
  onSaveBannerConfig: (next: WikiBannerConfig) => Promise<void>;
  onSaveUnit: (
    unit: Omit<WikiUnit, 'upgrades' | 'svgKey' | 'tierByMode' | 'tierNote' | 'isExample'>,
  ) => Promise<void>;
  onDeleteUnit: (unitId: string) => Promise<void>;
  onSaveGear: (
    gearItem: Omit<WikiGear, 'svgKey' | 'recipeMaterials' | 'isExample'>,
  ) => Promise<void>;
  onDeleteGear: (gearId: string) => Promise<void>;
  onSaveItem: (
    item: Omit<WikiItem, 'svgKey' | 'usedFor' | 'isExample'>,
  ) => Promise<void>;
  onDeleteItem: (itemId: string) => Promise<void>;
  onSaveCode: (code: Omit<WikiCode, 'isExample'>) => Promise<void>;
  onDeleteCode: (codeId: string) => Promise<void>;
  onSeedExamples: () => Promise<void>;
  onSyncGameData?: () => Promise<void>;
  missingRosterCount?: number;
  onSyncRosterUnits?: () => Promise<void>;
  missingCodesCount?: number;
  onSyncCodes?: () => Promise<void>;
}

const GEAR_PRESET_IMAGE = '/src/assets/images/gear_sunforged_blade_1797103559619.jpg';
const ITEM_PRESET_IMAGE = '/src/assets/images/item_astral_shard_1797103561456.jpg';

function normalizeElement(el?: string): ElementType {
  if (el && (ELEMENT_TYPES as readonly string[]).includes(el)) {
    return el as ElementType;
  }
  if (el === 'Shadow') return 'Dark';
  if (el === 'Astral' || el === 'Volt') return 'Light';
  return 'Flame';
}

const EMPTY_UNIT = {
  id: '',
  name: '',
  title: 'Pixel Ranger',
  rarity: 'Legendary' as Rarity,
  element: 'Flame' as ElementType,
  role: 'DPS' as UnitRole,
  attackType: 'AoE',
  deployCost: 1000,
  maxDps: 0,
  baseDmg: 0,
  spa: 1,
  range: 0,
  tier: 'A' as TierRank,
  obtainment: 'TBD',
  passiveName: 'Pending Trait',
  passiveDesc: 'Soon',
  imageUrl: '',
};

const EMPTY_GEAR = {
  id: '',
  name: '',
  slot: 'Weapon' as GearSlot,
  rarity: 'Mythic' as Rarity,
  primaryStat: '+20% Unit Damage',
  secondaryStat: '+8% Crit Chance',
  passiveEffect: '',
  source: '',
  imageUrl: '',
};

const EMPTY_ITEM = {
  id: '',
  name: '',
  category: 'Crafting' as ItemCategory,
  rarity: 'Epic' as Rarity,
  description: '',
  dropLocation: '',
  stackCap: 999,
  imageUrl: '',
};

const EMPTY_CODE = {
  id: '',
  code: '',
  rewards: '',
  status: 'Active' as CodeStatus,
  requirement: 'No Level Requirement',
  addedDate: 'Dec 2026',
};

export function AdminDashboard({
  initialTab = 'units',
  initialEdit = null,
  onBackToWiki,
  isUsingLiveDb,
  units,
  gear,
  items,
  codes,
  gearSlots,
  itemCategories,
  showWorldBossGear,
  onToggleWorldBossGear,
  tierRows,
  bannerConfig,
  onSaveSubtabs,
  onSaveTierRows,
  onSaveBannerConfig,
  onSaveUnit,
  onDeleteUnit,
  onSaveGear,
  onDeleteGear,
  onSaveItem,
  onDeleteItem,
  onSaveCode,
  onDeleteCode,
  onSeedExamples,
  onSyncGameData,
  missingRosterCount = 0,
  onSyncRosterUnits,
  missingCodesCount = 0,
  onSyncCodes,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminCollectionTab>(initialTab);
  const [search, setSearch] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [newGearSlot, setNewGearSlot] = useState('');
  const [newItemCategory, setNewItemCategory] = useState('');
  const [newTierLabel, setNewTierLabel] = useState('');
  const [newTierColor, setNewTierColor] = useState<TierColorKey>('coral');
  const [tierSearch, setTierSearch] = useState('');

  const [unitForm, setUnitForm] = useState(EMPTY_UNIT);
  const [gearForm, setGearForm] = useState(EMPTY_GEAR);
  const [itemForm, setItemForm] = useState(EMPTY_ITEM);
  const [codeForm, setCodeForm] = useState(EMPTY_CODE);
  const [bannerForm, setBannerForm] = useState<WikiBannerConfig>(bannerConfig);
  const [imagePickerOpen, setImagePickerOpen] = useState(false);
  const [imagePickerSearch, setImagePickerSearch] = useState('');

  useEffect(() => {
    setBannerForm(bannerConfig);
  }, [bannerConfig]);

  const availableUnitPortraits = useMemo(() => {
    const map = new Map<string, { label: string; url: string }>();
    for (const u of EXAMPLE_UNITS) {
      if (u.imageUrl && !map.has(u.imageUrl)) {
        map.set(u.imageUrl, { label: u.name, url: u.imageUrl });
      }
    }
    for (const u of units) {
      if (u.imageUrl && !map.has(u.imageUrl)) {
        map.set(u.imageUrl, { label: u.name, url: u.imageUrl });
      }
    }
    return Array.from(map.values());
  }, [units]);

  useEffect(() => {
    if (!imagePickerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setImagePickerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [imagePickerOpen]);

  useEffect(() => {
    setActiveTab(initialTab);
    setConfirmDeleteId(null);
    setFeedback(null);

    if (initialEdit) {
      if (initialEdit.tab === 'units') {
        const u = initialEdit.item;
        setEditingId(u.id);
        setUnitForm({
          id: u.id,
          name: u.name,
          title: u.title,
          rarity: u.rarity,
          element: normalizeElement(u.element),
          role: u.role,
          attackType: u.attackType,
          deployCost: u.deployCost,
          maxDps: u.maxDps,
          baseDmg: u.baseDmg,
          spa: u.spa,
          range: u.range,
          tier: u.tier,
          obtainment: u.obtainment,
          passiveName: u.passiveName,
          passiveDesc: u.passiveDesc,
          imageUrl: u.imageUrl || '',
        });
      } else if (initialEdit.tab === 'gear') {
        const g = initialEdit.item;
        setEditingId(g.id);
        setGearForm({
          id: g.id,
          name: g.name,
          slot: g.slot,
          rarity: g.rarity,
          primaryStat: g.primaryStat,
          secondaryStat: g.secondaryStat,
          passiveEffect: g.passiveEffect,
          source: g.source,
          imageUrl: g.imageUrl || '',
        });
      } else if (initialEdit.tab === 'items') {
        const it = initialEdit.item;
        setEditingId(it.id);
        setItemForm({
          id: it.id,
          name: it.name,
          category: it.category,
          rarity: it.rarity,
          description: it.description,
          dropLocation: it.dropLocation,
          stackCap: it.stackCap,
          imageUrl: it.imageUrl || '',
        });
      } else if (initialEdit.tab === 'codes') {
        const c = initialEdit.item;
        setEditingId(c.id);
        setCodeForm({
          id: c.id,
          code: c.code,
          rewards: c.rewards,
          status: c.status,
          requirement: c.requirement,
          addedDate: c.addedDate,
        });
      }
    } else {
      setEditingId(null);
      setUnitForm(EMPTY_UNIT);
      setGearForm({ ...EMPTY_GEAR, slot: gearSlots[0] || EMPTY_GEAR.slot });
      setItemForm({ ...EMPTY_ITEM, category: itemCategories[0] || EMPTY_ITEM.category });
      setCodeForm(EMPTY_CODE);
    }
  }, [initialTab, initialEdit, gearSlots, itemCategories]);

  useEffect(() => {
    if (!editingId && gearSlots.length > 0 && !gearSlots.includes(gearForm.slot)) {
      setGearForm((prev) => ({ ...prev, slot: gearSlots[0] }));
    }
  }, [editingId, gearSlots, gearForm.slot]);

  useEffect(() => {
    if (!editingId && itemCategories.length > 0 && !itemCategories.includes(itemForm.category)) {
      setItemForm((prev) => ({ ...prev, category: itemCategories[0] }));
    }
  }, [editingId, itemCategories, itemForm.category]);

  const sanitizeId = (raw: string, fallbackPrefix: string) => {
    const cleaned = raw
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '');
    return cleaned || `${fallbackPrefix}_${Date.now()}`;
  };

  const resetForms = () => {
    setEditingId(null);
    setUnitForm({
      ...EMPTY_UNIT,
      tier: tierRows[0]?.label || EMPTY_UNIT.tier,
    });
    setGearForm({ ...EMPTY_GEAR, slot: gearSlots[0] || EMPTY_GEAR.slot });
    setItemForm({ ...EMPTY_ITEM, category: itemCategories[0] || EMPTY_ITEM.category });
    setCodeForm(EMPTY_CODE);
  };

  const handleAddTierRow = async () => {
    const trimmed = newTierLabel.trim();
    if (!trimmed) return;
    if (trimmed.length > 40) {
      setFeedback('ชื่อแท่ง Tier ต้องไม่เกิน 40 ตัวอักษร');
      return;
    }
    if (tierRows.length >= 25) {
      setFeedback('เพิ่มแท่ง Tier ได้สูงสุด 25 แท่ง');
      return;
    }
    if (tierRows.some((r) => r.label.toLowerCase() === trimmed.toLowerCase())) {
      setFeedback(`มีแท่ง Tier "${trimmed}" อยู่แล้ว`);
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      const slug = trimmed
        .toLowerCase()
        .replace(/[^a-z0-9_-]+/g, '_')
        .replace(/^_+|_+$/g, '');
      const idBase = slug || 'tier';
      const id = tierRows.some((r) => r.id === idBase)
        ? `${idBase}_${Date.now().toString(36)}`
        : idBase;
      await onSaveTierRows([
        ...tierRows,
        { id, label: trimmed, color: newTierColor },
      ]);
      setNewTierLabel('');
      setFeedback(`เพิ่มแท่ง Tier "${trimmed}" เรียบร้อยแล้ว`);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteTierRow = async (row: TierRowConfig) => {
    if (tierRows.length <= 1) {
      setFeedback('ต้องมีแท่ง Tier เหลืออยู่อย่างน้อย 1 แท่ง');
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      await onSaveTierRows(tierRows.filter((r) => r.id !== row.id));
      setFeedback(`ลบแท่ง Tier "${row.label}" เรียบร้อยแล้ว`);
    } finally {
      setBusy(false);
    }
  };

  const handleMoveTierRow = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= tierRows.length) return;
    setBusy(true);
    setFeedback(null);
    try {
      const next = [...tierRows];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      await onSaveTierRows(next);
    } finally {
      setBusy(false);
    }
  };

  const handleAddSubtab = async (kind: 'gear' | 'items') => {
    const raw = kind === 'gear' ? newGearSlot : newItemCategory;
    const trimmed = raw.trim();
    if (!trimmed) return;
    if (trimmed.length > 40) {
      setFeedback('ชื่อแท็บย่อยต้องไม่เกิน 40 ตัวอักษร');
      return;
    }
    const current = kind === 'gear' ? gearSlots : itemCategories;
    if (current.length >= 20) {
      setFeedback('เพิ่มแท็บย่อยได้สูงสุด 20 แท็บ');
      return;
    }
    if (current.some((item) => item.toLowerCase() === trimmed.toLowerCase())) {
      setFeedback(`มีแท็บย่อย "${trimmed}" อยู่แล้ว`);
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      const updated = [...current, trimmed];
      await onSaveSubtabs(
        kind === 'gear' ? { gearSlots: updated } : { itemCategories: updated },
      );
      if (kind === 'gear') {
        setNewGearSlot('');
      } else {
        setNewItemCategory('');
      }
      setFeedback(`เพิ่มแท็บย่อย "${trimmed}" เรียบร้อยแล้ว`);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteSubtab = async (kind: 'gear' | 'items', target: string) => {
    const current = kind === 'gear' ? gearSlots : itemCategories;
    if (current.length <= 1) {
      setFeedback('ต้องมีแท็บย่อยเหลืออยู่อย่างน้อย 1 แท็บ');
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      const updated = current.filter((item) => item !== target);
      await onSaveSubtabs(
        kind === 'gear' ? { gearSlots: updated } : { itemCategories: updated },
      );
      setFeedback(`ลบแท็บย่อย "${target}" เรียบร้อยแล้ว`);
    } finally {
      setBusy(false);
    }
  };

  const handleSeed = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      await onSeedExamples();
      setFeedback('นำเข้าข้อมูลทั้งหมดลง Firestore เรียบร้อยแล้ว');
    } finally {
      setBusy(false);
    }
  };

  const handleSyncUnits = async () => {
    if (!onSyncRosterUnits) return;
    setBusy(true);
    setFeedback(null);
    try {
      await onSyncRosterUnits();
      setFeedback(`นำเข้า Units ที่ยังขาด (${missingRosterCount} ตัว) ลง Firestore เรียบร้อยแล้ว`);
    } finally {
      setBusy(false);
    }
  };

  const handleSyncCodes = async () => {
    if (!onSyncCodes) return;
    setBusy(true);
    setFeedback(null);
    try {
      await onSyncCodes();
      setFeedback(`นำเข้า Code ใหม่ (${missingCodesCount} โค้ด) ลง Firestore เรียบร้อยแล้ว`);
    } finally {
      setBusy(false);
    }
  };

  const worldBossGearCount = useMemo(() => gear.filter((g) => isWorldBossGear(g)).length, [gear]);

  const handleToggleWorldBossGear = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      const nextVisible = !showWorldBossGear;
      await onToggleWorldBossGear(nextVisible);
      setFeedback(
        nextVisible
          ? `เปิดเผย Gear ของ World Boss (${worldBossGearCount} ชิ้น) ให้ผู้ใช้ทั่วไปเห็นแล้ว`
          : `ซ่อน Gear ของ World Boss (${worldBossGearCount} ชิ้น) จากผู้ใช้ทั่วไปแล้ว`,
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSyncGameData = async () => {
    if (!onSyncGameData) return;
    setBusy(true);
    setFeedback(null);
    try {
      await onSyncGameData();
      setFeedback('อัปเดตข้อมูล Units (99), Gear (105) และ Materials (66) ลง Firestore เรียบร้อยแล้ว');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      if (activeTab === 'units') {
        const targetId = editingId || sanitizeId(unitForm.id || unitForm.name, 'unit');
        await onSaveUnit({ ...unitForm, id: targetId });
        setFeedback(`${editingId ? 'อัปเดต' : 'เพิ่ม'} Unit "${unitForm.name}" สำเร็จ`);
        resetForms();
      } else if (activeTab === 'gear') {
        const targetId = editingId || sanitizeId(gearForm.id || gearForm.name, 'gear');
        await onSaveGear({ ...gearForm, id: targetId });
        setFeedback(`${editingId ? 'อัปเดต' : 'เพิ่ม'} Gear "${gearForm.name}" สำเร็จ`);
        resetForms();
      } else if (activeTab === 'items') {
        const targetId = editingId || sanitizeId(itemForm.id || itemForm.name, 'item');
        await onSaveItem({ ...itemForm, id: targetId });
        setFeedback(`${editingId ? 'อัปเดต' : 'เพิ่ม'} Material "${itemForm.name}" สำเร็จ`);
        resetForms();
      } else if (activeTab === 'codes') {
        const targetId = editingId || sanitizeId(codeForm.id || codeForm.code, 'code');
        await onSaveCode({ ...codeForm, id: targetId });
        setFeedback(`${editingId ? 'อัปเดต' : 'เพิ่ม'} Code "${codeForm.code}" สำเร็จ`);
        resetForms();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteRecord = async (tab: AdminCollectionTab, id: string, label: string) => {
    setBusy(true);
    setFeedback(null);
    try {
      if (tab === 'units') await onDeleteUnit(id);
      if (tab === 'gear') await onDeleteGear(id);
      if (tab === 'items') await onDeleteItem(id);
      if (tab === 'codes') await onDeleteCode(id);
      setConfirmDeleteId(null);
      if (editingId === id) resetForms();
      setFeedback(`ลบ "${label}" เรียบร้อยแล้ว`);
    } finally {
      setBusy(false);
    }
  };

  const handleQuickTierChange = async (unit: WikiUnit, nextTier: TierRank) => {
    setBusy(true);
    setFeedback(null);
    try {
      await onSaveUnit({
        id: unit.id,
        name: unit.name,
        title: unit.title,
        rarity: unit.rarity,
        element: unit.element,
        role: unit.role,
        attackType: unit.attackType,
        deployCost: unit.deployCost,
        maxDps: unit.maxDps,
        baseDmg: unit.baseDmg,
        spa: unit.spa,
        range: unit.range,
        tier: nextTier,
        obtainment: unit.obtainment,
        passiveName: unit.passiveName,
        passiveDesc: unit.passiveDesc,
        imageUrl: unit.imageUrl,
      });
      setFeedback(`อัปเดต Tier ของ ${unit.name} เป็น ${nextTier} แล้ว`);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveBanner = async (e: FormEvent) => {
    e.preventDefault();
    if (!bannerForm.title.trim()) {
      setFeedback('กรุณากรอกหัวข้อป้าย Banner');
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      await onSaveBannerConfig({
        imageUrl: bannerForm.imageUrl.trim() || HERO_BANNER_IMAGE,
        title: bannerForm.title.trim(),
        subtitle: bannerForm.subtitle?.trim() || '',
      });
      setFeedback('อัปเดตป้าย Banner หน้าเว็บเรียบร้อยแล้ว');
    } finally {
      setBusy(false);
    }
  };

  const handleResetBanner = async () => {
    setBusy(true);
    setFeedback(null);
    const defaultBanner: WikiBannerConfig = {
      imageUrl: HERO_BANNER_IMAGE,
      title: 'Pixel Rangers Wiki',
      subtitle: '',
    };
    try {
      setBannerForm(defaultBanner);
      await onSaveBannerConfig(defaultBanner);
      setFeedback('รีเซ็ตป้าย Banner กลับเป็นค่าเริ่มต้นแล้ว');
    } finally {
      setBusy(false);
    }
  };

  const q = search.trim().toLowerCase();
  const activeCodesCount = codes.filter((c) => c.status === 'Active').length;

  const navItems: Array<{
    id: AdminCollectionTab;
    label: string;
    count?: number;
    icon: typeof Swords;
  }> = [
    { id: 'units', label: 'Units', count: units.length, icon: Swords },
    { id: 'gear', label: 'Gear', count: gear.length, icon: Shield },
    { id: 'items', label: 'Item / Materials', count: items.length, icon: Package },
    {
      id: 'subtabs',
      label: 'Sub-tabs',
      count: gearSlots.length + itemCategories.length,
      icon: Tags,
    },
    { id: 'tierlist', label: 'Tierlist Ranker', count: units.length, icon: Award },
    { id: 'codes', label: 'Promo Codes', count: codes.length, icon: Ticket },
    { id: 'banner', label: 'Banner ป้ายหน้าเว็บ', icon: ImageIcon },
  ];

  const gearSlotOptions =
    gearForm.slot && !gearSlots.includes(gearForm.slot)
      ? [gearForm.slot, ...gearSlots]
      : gearSlots;

  const unitTierOptions = useMemo(() => {
    const labels = tierRows.map((r) => r.label);
    if (
      unitForm.tier &&
      !labels.some((l) => l.toLowerCase() === unitForm.tier.toLowerCase())
    ) {
      return [unitForm.tier, ...labels];
    }
    return labels;
  }, [tierRows, unitForm.tier]);

  const itemCategoryOptions =
    itemForm.category && !itemCategories.includes(itemForm.category)
      ? [itemForm.category, ...itemCategories]
      : itemCategories;

  const renderSubtabCard = (kind: 'gear' | 'items') => {
    const list = kind === 'gear' ? gearSlots : itemCategories;
    const inputValue = kind === 'gear' ? newGearSlot : newItemCategory;
    const setInputValue = kind === 'gear' ? setNewGearSlot : setNewItemCategory;
    const title = kind === 'gear' ? 'แท็บย่อยของ Gear (Gear Slots)' : 'แท็บย่อยของ Item / Materials';
    const placeholder =
      kind === 'gear' ? 'เพิ่มแท็บย่อย เช่น Rune, Emblem...' : 'เพิ่มแท็บย่อย เช่น Token, Quest...';

    return (
      <div className="bg-[#17233D] border border-[#293957] rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#F1F5F9] flex items-center gap-2">
              <Tags className="w-4 h-4 text-[#3B82F6]" />
              {title}
            </h3>
            <p className="text-xs text-[#94A3B8]">
              กดปุ่มกากบาท (×) เพื่อลบแท็บย่อย หรือพิมพ์ชื่อเพื่อเพิ่มแท็บย่อยใหม่ (เหลืออย่างน้อย 1 แท็บ)
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-[#94A3B8] shrink-0">
            {list.length} / 20 แท็บ
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {list.map((sub) => (
            <span
              key={sub}
              className="inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1.5 text-xs font-medium bg-[#111A30] border border-[#293957] rounded-lg text-[#F1F5F9]"
            >
              <span>{sub}</span>
              <button
                type="button"
                disabled={busy || list.length <= 1}
                title={list.length <= 1 ? 'ต้องมีอย่างน้อย 1 แท็บ' : `ลบแท็บย่อย ${sub}`}
                aria-label={`ลบแท็บย่อย ${sub}`}
                onClick={() => void handleDeleteSubtab(kind, sub)}
                className="p-1 rounded hover:bg-rose-500/20 text-[#94A3B8] hover:text-rose-400 disabled:opacity-30 disabled:pointer-events-none transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-2 pt-1">
          <input
            type="text"
            value={inputValue}
            maxLength={40}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void handleAddSubtab(kind);
              }
            }}
            placeholder={placeholder}
            className="flex-1 px-3 py-2 text-xs bg-[#0B1020] border border-[#293957] rounded-xl text-[#F1F5F9] placeholder:text-[#94A3B8]/60 focus:outline-none focus:border-[#3B82F6]"
          />
          <button
            type="button"
            disabled={busy || !inputValue.trim()}
            onClick={() => void handleAddSubtab(kind)}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#3B82F6] hover:bg-[#2563EB] text-white rounded-xl disabled:opacity-40 transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            เพิ่มแท็บย่อย
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Dashboard Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#293957]">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-[#60A5FA] font-medium">
            <LayoutDashboard className="w-4 h-4" />
            <span>Admin Console</span>
            <span className="text-[#293957]" aria-hidden="true">·</span>
            <span className="text-[#94A3B8]">
              {isUsingLiveDb ? 'Firestore Live' : 'Sample Preview'}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-display text-[#F1F5F9]">
            Pixel Rangers Management Dashboard
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleToggleWorldBossGear()}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl disabled:opacity-50 transition-colors whitespace-nowrap ${
              showWorldBossGear
                ? 'bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/40'
                : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
            }`}
          >
            {showWorldBossGear ? (
              <EyeOff className="w-3.5 h-3.5" />
            ) : (
              <Eye className="w-3.5 h-3.5" />
            )}
            {showWorldBossGear
              ? `ซ่อน World Boss Gear (${worldBossGearCount})`
              : `เปิดเผย World Boss Gear (${worldBossGearCount})`}
          </button>
          {!isUsingLiveDb ? (
            <button
              type="button"
              disabled={busy}
              onClick={handleSeed}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#3B82F6] hover:bg-[#2563EB] text-white rounded-xl disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              นำเข้าข้อมูลทั้งหมดลง Firestore
            </button>
          ) : (
            <>
              {onSyncGameData && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSyncGameData}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#8B5CF6] hover:bg-[#7C3AED] text-white rounded-xl disabled:opacity-50 transition-colors whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" />
                  อัปเดตข้อมูลเกมล่าสุดลง Firestore
                </button>
              )}
              {missingRosterCount > 0 && onSyncRosterUnits && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSyncUnits}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#3B82F6] hover:bg-[#2563EB] text-white rounded-xl disabled:opacity-50 transition-colors whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" />
                  นำเข้า Units เพิ่มเติม ({missingRosterCount} ตัว)
                </button>
              )}
              {missingCodesCount > 0 && onSyncCodes && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSyncCodes}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-xl disabled:opacity-50 transition-colors whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" />
                  นำเข้า Code ใหม่ ({missingCodesCount} โค้ด)
                </button>
              )}
            </>
          )}
          <button
            type="button"
            onClick={onBackToWiki}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#17233D] hover:bg-[#1C2947] text-[#F1F5F9] border border-[#293957] rounded-xl transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            กลับไปหน้า Wiki
          </button>
        </div>
      </div>

      {/* 4-Column KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-[#17233D] border border-[#293957] rounded-2xl p-4">
          <p className="text-xs text-[#94A3B8]">Total Units</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#F1F5F9] mt-1">{units.length}</p>
        </div>
        <div className="bg-[#17233D] border border-[#293957] rounded-2xl p-4">
          <p className="text-xs text-[#94A3B8]">Total Gear</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#F1F5F9] mt-1">{gear.length}</p>
        </div>
        <div className="bg-[#17233D] border border-[#293957] rounded-2xl p-4">
          <p className="text-xs text-[#94A3B8]">Materials &amp; Items</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#F1F5F9] mt-1">{items.length}</p>
        </div>
        <div className="bg-[#17233D] border border-[#293957] rounded-2xl p-4">
          <p className="text-xs text-[#94A3B8]">Active Promo Codes</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-emerald-400 mt-1">
            {activeCodesCount} / {codes.length}
          </p>
        </div>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Dashboard Body: Left Category Nav + Main Workspace */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        <aside className="w-full lg:w-60 shrink-0 bg-[#111A30] border border-[#293957] rounded-2xl p-2.5 flex lg:flex-col gap-1 overflow-x-auto">
          {navItems.map((nav) => {
            const Icon = nav.icon;
            const active = activeTab === nav.id;
            return (
              <button
                key={nav.id}
                type="button"
                onClick={() => {
                  setActiveTab(nav.id);
                  setConfirmDeleteId(null);
                  resetForms();
                }}
                className={`flex items-center justify-between gap-3 px-3 py-2.5 text-xs sm:text-sm rounded-xl transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#3B82F6] text-white font-semibold'
                    : 'text-[#94A3B8] hover:bg-[#17233D] hover:text-[#F1F5F9]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  {nav.label}
                </span>
                {typeof nav.count === 'number' && (
                  <span
                    className={`text-xs font-mono tabular-nums ${
                      active ? 'text-white/90' : 'text-[#94A3B8]/70'
                    }`}
                  >
                    {nav.count}
                  </span>
                )}
              </button>
            );
          })}
        </aside>

        {/* Main Panel */}
        <div className="flex-1 min-w-0 w-full space-y-6">
          {activeTab === 'banner' ? (
            <form
              onSubmit={handleSaveBanner}
              className="bg-[#17233D] border border-[#293957] rounded-2xl p-5 sm:p-6 space-y-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#293957] pb-4">
                <div>
                  <h2 className="text-base font-bold font-display text-[#F1F5F9] flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-[#3B82F6]" />
                    จัดการป้าย Banner หน้าแรก
                  </h2>
                  <p className="text-xs text-[#94A3B8] mt-0.5">
                    อัปโหลดรูป ลากวาง หรือวางลิงก์รูป Banner พร้อมแก้หัวข้อและคำโปรยที่แสดงด้านบนหน้า Wiki
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleResetBanner()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#111A30] hover:bg-[#1C2947] text-[#94A3B8] hover:text-[#F1F5F9] border border-[#293957] rounded-xl disabled:opacity-40 transition-colors whitespace-nowrap self-start sm:self-auto"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  รีเซ็ตเป็นรูปเริ่มต้น
                </button>
              </div>

              {/* Live Preview */}
              <div className="space-y-2">
                <p className="text-xs font-medium text-[#94A3B8]">ตัวอย่างการแสดงผลจริง (Live Preview)</p>
                <div className="relative rounded-2xl overflow-hidden border border-[#293957] bg-[#0B1020] min-h-[200px] sm:min-h-[230px] flex items-end">
                  <img
                    src={resolveAssetImageSrc(bannerForm.imageUrl) || HERO_BANNER_IMAGE}
                    alt={bannerForm.title || 'Banner preview'}
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover object-center"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B1020] via-[#0B1020]/60 to-[#0B1020]/20" />
                  <div className="relative p-5 space-y-1 max-w-xl">
                    <p className="text-xl sm:text-2xl font-extrabold font-display tracking-tight text-[#F1F5F9] drop-shadow">
                      {bannerForm.title || 'Pixel Rangers Wiki'}
                    </p>
                    {bannerForm.subtitle && (
                      <p className="text-xs sm:text-sm text-[#F1F5F9]/90 drop-shadow-sm">
                        {bannerForm.subtitle}
                      </p>
                    )}
                    <p className="text-[11px] font-mono text-[#94A3B8] pt-0.5">
                      {units.length} Units / {gear.length} Gear / {items.length} Materials
                    </p>
                  </div>
                </div>
              </div>

              <ImageDropzone
                label="รูปภาพป้าย Banner (แนะนำแนวนอนสัดส่วนกว้าง 16:5 หรือ 16:9)"
                imageUrl={bannerForm.imageUrl}
                alt={bannerForm.title || 'Banner'}
                rarity="Mythic"
                onChange={(nextUrl) => setBannerForm((prev) => ({ ...prev, imageUrl: nextUrl }))}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <label className="space-y-1.5">
                  <span className="text-[#F1F5F9] font-medium">หัวข้อบนป้าย Banner *</span>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={bannerForm.title}
                    onChange={(e) =>
                      setBannerForm((prev) => ({ ...prev, title: e.target.value }))
                    }
                    placeholder="เช่น Pixel Rangers Wiki"
                    className="w-full px-3 py-2.5 bg-[#0B1020] border border-[#293957] rounded-xl text-[#F1F5F9] placeholder:text-[#94A3B8]/60 focus:outline-none focus:border-[#3B82F6]"
                  />
                </label>

                <label className="space-y-1.5">
                  <span className="text-[#F1F5F9] font-medium">ข้อความย่อยบนป้าย (ไม่บังคับ)</span>
                  <input
                    type="text"
                    maxLength={160}
                    value={bannerForm.subtitle ?? ''}
                    onChange={(e) =>
                      setBannerForm((prev) => ({ ...prev, subtitle: e.target.value }))
                    }
                    placeholder="เช่น Update ใหม่, แนะนำตัวละคร Meta ล่าสุด..."
                    className="w-full px-3 py-2.5 bg-[#0B1020] border border-[#293957] rounded-xl text-[#F1F5F9] placeholder:text-[#94A3B8]/60 focus:outline-none focus:border-[#3B82F6]"
                  />
                </label>
              </div>

              <div className="pt-3 border-t border-[#293957] flex justify-end">
                <button
                  type="submit"
                  disabled={busy || !bannerForm.title.trim()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-[#3B82F6] hover:bg-[#2563EB] text-white rounded-xl disabled:opacity-50 transition-colors"
                >
                  <Check className="w-4 h-4" />
                  {busy ? 'กำลังบันทึก...' : 'บันทึกป้าย Banner'}
                </button>
              </div>
            </form>
          ) : activeTab === 'subtabs' ? (
            <div className="space-y-4">
              {renderSubtabCard('gear')}
              {renderSubtabCard('items')}
            </div>
          ) : activeTab === 'tierlist' ? (
            <div className="space-y-5">
              {/* Manage Tier Bars */}
              <div className="bg-[#17233D] border border-[#293957] rounded-2xl p-4 sm:p-5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-[#F1F5F9] flex items-center gap-2">
                      <Award className="w-4 h-4 text-[#3B82F6]" />
                      จัดการแท่ง Tierlist (เพิ่ม / ลบ / ย้ายลำดับ)
                    </h2>
                    <p className="text-xs text-[#94A3B8]">
                      กด × เพื่อลบแท่ง Tier หรือพิมพ์ชื่อแล้วเลือกสีเพื่อเพิ่มแท่งใหม่ได้ทันที
                    </p>
                  </div>
                  <span className="text-xs font-mono text-[#94A3B8] shrink-0">
                    {tierRows.length} / 25 แท่ง
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {tierRows.map((row, idx) => {
                    const preset = TIER_COLOR_PRESETS[row.color] ?? TIER_COLOR_PRESETS.silver;
                    return (
                      <div
                        key={row.id}
                        className="inline-flex items-center gap-1 pl-2 pr-1 py-1 text-xs font-semibold bg-[#111A30] border border-[#293957] rounded-lg text-[#F1F5F9]"
                      >
                        <span
                          className={`w-3 h-3 rounded-sm shrink-0 ${preset.dotBg}`}
                          aria-hidden="true"
                        />
                        <span className="px-1">{row.label}</span>
                        <button
                          type="button"
                          disabled={busy || idx === 0}
                          onClick={() => void handleMoveTierRow(idx, -1)}
                          title="เลื่อนขึ้น"
                          className="p-0.5 rounded hover:bg-[#1C2947] text-[#94A3B8] hover:text-[#F1F5F9] disabled:opacity-25"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={busy || idx === tierRows.length - 1}
                          onClick={() => void handleMoveTierRow(idx, 1)}
                          title="เลื่อนลง"
                          className="p-0.5 rounded hover:bg-[#1C2947] text-[#94A3B8] hover:text-[#F1F5F9] disabled:opacity-25"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={busy || tierRows.length <= 1}
                          onClick={() => void handleDeleteTierRow(row)}
                          title={tierRows.length <= 1 ? 'ต้องมีอย่างน้อย 1 แท่ง' : `ลบแท่ง ${row.label}`}
                          aria-label={`ลบแท่ง ${row.label}`}
                          className="p-0.5 rounded hover:bg-rose-500/20 text-[#94A3B8] hover:text-rose-400 disabled:opacity-25"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-col md:flex-row md:items-center gap-2.5 pt-1">
                  <input
                    type="text"
                    value={newTierLabel}
                    maxLength={40}
                    onChange={(e) => setNewTierLabel(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        void handleAddTierRow();
                      }
                    }}
                    placeholder="เพิ่มแท่ง Tier ใหม่ เช่น Meta, Fram, Support team, Cheat..."
                    className="flex-1 px-3 py-2 text-xs bg-[#0B1020] border border-[#293957] rounded-xl text-[#F1F5F9] placeholder:text-[#94A3B8]/60 focus:outline-none focus:border-[#3B82F6]"
                  />
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {TIER_COLOR_KEYS.map((key) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setNewTierColor(key)}
                        aria-label={`เลือกสี ${TIER_COLOR_PRESETS[key].name}`}
                        className={`w-5 h-5 rounded-full ${TIER_COLOR_PRESETS[key].dotBg} ${
                          newTierColor === key
                            ? 'ring-2 ring-[#F1F5F9] ring-offset-2 ring-offset-[#17233D] scale-110'
                            : 'opacity-70 hover:opacity-100'
                        }`}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    disabled={busy || !newTierLabel.trim()}
                    onClick={() => void handleAddTierRow()}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#3B82F6] hover:bg-[#2563EB] text-white rounded-xl disabled:opacity-40 transition-colors whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    เพิ่มแท่ง Tier
                  </button>
                </div>
              </div>

              {/* Quick Rank Units */}
              <div className="bg-[#17233D] border border-[#293957] rounded-2xl overflow-hidden">
                <div className="px-5 py-4 border-b border-[#293957] bg-[#111A30] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold font-display text-[#F1F5F9]">
                      Tierlist Quick Ranker
                    </h2>
                    <p className="text-xs text-[#94A3B8]">
                      กดเลือก Tier ที่ต้องการเพื่ออัปเดตอันดับของแต่ละ Unit ลงฐานข้อมูลทันที
                    </p>
                  </div>
                  <div className="relative w-full sm:w-64">
                    <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={tierSearch}
                      onChange={(e) => setTierSearch(e.target.value)}
                      placeholder="ค้นหาชื่อตัวละคร..."
                      className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#0B1020] border border-[#293957] rounded-xl text-[#F1F5F9] placeholder:text-[#94A3B8]/60 focus:outline-none focus:border-[#3B82F6]"
                    />
                  </div>
                </div>
                <div className="divide-y divide-[#293957]/60 max-h-[600px] overflow-y-auto">
                  {units
                    .filter(
                      (u) =>
                        !tierSearch.trim() ||
                        u.name.toLowerCase().includes(tierSearch.trim().toLowerCase()),
                    )
                    .map((u) => (
                      <div
                        key={u.id}
                        className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 hover:bg-[#1C2947]/60 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <AssetArtwork
                            imageUrl={u.imageUrl}
                            svgKey={u.svgKey}
                            alt={u.name}
                            rarity={u.rarity}
                            className={`w-11 h-11 rounded-lg border ${RARITY_RING_COLOR[u.rarity]} shrink-0`}
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#F1F5F9] truncate">{u.name}</p>
                            <p className="text-xs text-[#94A3B8] truncate">
                              {u.rarity} · {u.element} · Cost {u.deployCost.toLocaleString()}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center flex-wrap gap-1.5">
                          {tierRows.map((row) => {
                            const active =
                              u.tier.toLowerCase() === row.label.toLowerCase() ||
                              u.tier.toLowerCase() === row.id.toLowerCase();
                            const st = getTierBadgeStyle(row.label, tierRows);
                            return (
                              <button
                                key={row.id}
                                type="button"
                                disabled={busy}
                                onClick={() => void handleQuickTierChange(u, row.label)}
                                className={`px-2.5 py-1 text-xs font-mono font-bold rounded-md border transition-colors ${
                                  active
                                    ? `${st.bg} ${st.text} ${st.border}`
                                    : 'bg-[#111A30] border-[#293957] text-[#94A3B8] hover:text-[#F1F5F9]'
                                }`}
                              >
                                {row.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          ) : (
            <>
              {activeTab === 'gear' && (
                <div className="bg-[#17233D] border border-[#293957] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <h3 className="text-sm font-bold text-[#F1F5F9] flex items-center gap-2">
                      {showWorldBossGear ? (
                        <Eye className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <EyeOff className="w-4 h-4 text-amber-400" />
                      )}
                      การแสดงผล Gear ของ World Boss ({worldBossGearCount} ชิ้น)
                    </h3>
                    <p className="text-xs text-[#94A3B8]">
                      {showWorldBossGear
                        ? 'สถานะปัจจุบัน: เปิดเผยให้ผู้ใช้ทั่วไปมองเห็นในหน้า Wiki และช่องค้นหาแล้ว'
                        : 'สถานะปัจจุบัน: กำลังซ่อนจากผู้ใช้ทั่วไป (ผู้ใช้ปกติจะไม่เห็นในหน้า Gear, หน้าแรก และช่องค้นหา)'}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleToggleWorldBossGear()}
                    className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 ${
                      showWorldBossGear
                        ? 'bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/40'
                        : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                    }`}
                  >
                    {showWorldBossGear ? (
                      <EyeOff className="w-3.5 h-3.5" />
                    ) : (
                      <Eye className="w-3.5 h-3.5" />
                    )}
                    {showWorldBossGear ? 'ซ่อน Gear ของ World Boss' : 'เปิดเผย Gear ของ World Boss'}
                  </button>
                </div>
              )}
              {activeTab === 'gear' && renderSubtabCard('gear')}
              {activeTab === 'items' && renderSubtabCard('items')}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              {/* Left: Data Table / List (7/12) */}
              <div className="xl:col-span-7 bg-[#17233D] border border-[#293957] rounded-2xl overflow-hidden">
                <div className="p-4 border-b border-[#293957] bg-[#111A30] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="ค้นหารายการในตาราง..."
                      className="w-full pl-9 pr-3 py-2 text-xs bg-[#0B1020] border border-[#293957] rounded-xl text-[#F1F5F9] placeholder:text-[#94A3B8]/60 focus:outline-none focus:border-[#3B82F6]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={resetForms}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#3B82F6] hover:bg-[#2563EB] text-white rounded-xl transition-colors whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    เพิ่มรายการใหม่
                  </button>
                </div>

                <div className="divide-y divide-[#293957]/60 max-h-[600px] overflow-y-auto">
                  {activeTab === 'units' &&
                    units
                      .filter((u) => !q || u.name.toLowerCase().includes(q))
                      .map((u) => (
                        <div
                          key={u.id}
                          className={`p-3.5 flex items-center justify-between gap-3 transition-colors ${
                            editingId === u.id ? 'bg-[#3B82F6]/15' : 'hover:bg-[#1C2947]/70'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <AssetArtwork
                              imageUrl={u.imageUrl}
                              svgKey={u.svgKey}
                              alt={u.name}
                              rarity={u.rarity}
                              className="w-11 h-11 rounded-xl border border-[#293957] shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[#F1F5F9] truncate">{u.name}</p>
                              <p className="text-xs text-[#94A3B8] truncate">
                                <span className={RARITY_TEXT_COLOR[u.rarity]}>{u.rarity}</span>
                                {' · '}Tier {u.tier}
                                {' · '}
                                <span className="font-mono tabular-nums">Cost {u.deployCost.toLocaleString()}</span>
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              title="แก้ไข"
                              onClick={() => {
                                setEditingId(u.id);
                                setUnitForm({
                                  id: u.id,
                                  name: u.name,
                                  title: u.title,
                                  rarity: u.rarity,
                                  element: normalizeElement(u.element),
                                  role: u.role,
                                  attackType: u.attackType,
                                  deployCost: u.deployCost,
                                  maxDps: u.maxDps,
                                  baseDmg: u.baseDmg,
                                  spa: u.spa,
                                  range: u.range,
                                  tier: u.tier,
                                  obtainment: u.obtainment,
                                  passiveName: u.passiveName,
                                  passiveDesc: u.passiveDesc,
                                  imageUrl: u.imageUrl || '',
                                });
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-[#F1F5F9] hover:text-[#60A5FA] bg-[#111A30] hover:bg-[#1C2947] border border-[#293957] rounded-lg transition-colors"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              แก้ไข
                            </button>
                            <button
                              type="button"
                              title="ทำสำเนา"
                              onClick={() => {
                                setEditingId(null);
                                setUnitForm({
                                  id: '',
                                  name: `${u.name} Copy`,
                                  title: u.title,
                                  rarity: u.rarity,
                                  element: normalizeElement(u.element),
                                  role: u.role,
                                  attackType: u.attackType,
                                  deployCost: u.deployCost,
                                  maxDps: u.maxDps,
                                  baseDmg: u.baseDmg,
                                  spa: u.spa,
                                  range: u.range,
                                  tier: u.tier,
                                  obtainment: u.obtainment,
                                  passiveName: u.passiveName,
                                  passiveDesc: u.passiveDesc,
                                  imageUrl: u.imageUrl || '',
                                });
                              }}
                              className="p-1.5 text-[#94A3B8] hover:text-[#60A5FA] rounded-lg hover:bg-[#1C2947] transition-colors"
                            >
                              <CopyPlus className="w-3.5 h-3.5" />
                            </button>
                            {isUsingLiveDb &&
                              (confirmDeleteId === u.id ? (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => void handleDeleteRecord('units', u.id, u.name)}
                                  className="px-2.5 py-1.5 text-xs font-semibold bg-rose-500 text-white rounded-lg hover:bg-rose-400"
                                >
                                  ยืนยันลบ
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  title="ลบ"
                                  onClick={() => setConfirmDeleteId(u.id)}
                                  className="p-1.5 text-[#94A3B8] hover:text-rose-400 rounded-lg hover:bg-rose-500/10 transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              ))}
                          </div>
                        </div>
                      ))}

                  {activeTab === 'gear' &&
                    gear
                      .filter((g) => !q || g.name.toLowerCase().includes(q))
                      .map((g) => (
                        <div
                          key={g.id}
                          className={`p-3.5 flex items-center justify-between gap-3 transition-colors ${
                            editingId === g.id ? 'bg-[#3B82F6]/15' : 'hover:bg-[#1C2947]/70'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <AssetArtwork
                              imageUrl={g.imageUrl}
                              svgKey={g.svgKey}
                              alt={g.name}
                              rarity={g.rarity}
                              className="w-11 h-11 rounded-xl border border-[#293957] shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <p className="text-sm font-semibold text-[#F1F5F9] truncate">{g.name}</p>
                                {!showWorldBossGear && isWorldBossGear(g) && (
                                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/30 rounded shrink-0">
                                    <EyeOff className="w-2.5 h-2.5" />
                                    ซ่อนอยู่
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-[#94A3B8] truncate">
                                <span className={RARITY_TEXT_COLOR[g.rarity]}>{g.rarity}</span>
                                {' · '}
                                {g.slot}
                                {' · '}
                                {g.primaryStat}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(g.id);
                                setGearForm({
                                  id: g.id,
                                  name: g.name,
                                  slot: g.slot,
                                  rarity: g.rarity,
                                  primaryStat: g.primaryStat,
                                  secondaryStat: g.secondaryStat,
                                  passiveEffect: g.passiveEffect,
                                  source: g.source,
                                  imageUrl: g.imageUrl || '',
                                });
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-[#F1F5F9] hover:text-[#60A5FA] bg-[#111A30] hover:bg-[#1C2947] border border-[#293957] rounded-lg transition-colors"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              แก้ไข
                            </button>
                            {isUsingLiveDb &&
                              (confirmDeleteId === g.id ? (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => void handleDeleteRecord('gear', g.id, g.name)}
                                  className="px-2.5 py-1.5 text-xs font-semibold bg-rose-500 text-white rounded-lg hover:bg-rose-400"
                                >
                                  ยืนยันลบ
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  title="ลบ"
                                  onClick={() => setConfirmDeleteId(g.id)}
                                  className="p-1.5 text-[#94A3B8] hover:text-rose-400 rounded-lg hover:bg-rose-500/10 transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              ))}
                          </div>
                        </div>
                      ))}

                  {activeTab === 'items' &&
                    items
                      .filter((it) => !q || it.name.toLowerCase().includes(q))
                      .map((it) => (
                        <div
                          key={it.id}
                          className={`p-3.5 flex items-center justify-between gap-3 transition-colors ${
                            editingId === it.id ? 'bg-[#3B82F6]/15' : 'hover:bg-[#1C2947]/70'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <AssetArtwork
                              imageUrl={it.imageUrl}
                              svgKey={it.svgKey}
                              alt={it.name}
                              rarity={it.rarity}
                              className="w-11 h-11 rounded-xl border border-[#293957] shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[#F1F5F9] truncate">{it.name}</p>
                              <p className="text-xs text-[#94A3B8] truncate">
                                <span className={RARITY_TEXT_COLOR[it.rarity]}>{it.rarity}</span>
                                {' · '}
                                {it.category}
                                {' · '}Cap {it.stackCap.toLocaleString()}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(it.id);
                                setItemForm({
                                  id: it.id,
                                  name: it.name,
                                  category: it.category,
                                  rarity: it.rarity,
                                  description: it.description,
                                  dropLocation: it.dropLocation,
                                  stackCap: it.stackCap,
                                  imageUrl: it.imageUrl || '',
                                });
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-[#F1F5F9] hover:text-[#60A5FA] bg-[#111A30] hover:bg-[#1C2947] border border-[#293957] rounded-lg transition-colors"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              แก้ไข
                            </button>
                            {isUsingLiveDb &&
                              (confirmDeleteId === it.id ? (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => void handleDeleteRecord('items', it.id, it.name)}
                                  className="px-2.5 py-1.5 text-xs font-semibold bg-rose-500 text-white rounded-lg hover:bg-rose-400"
                                >
                                  ยืนยันลบ
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  title="ลบ"
                                  onClick={() => setConfirmDeleteId(it.id)}
                                  className="p-1.5 text-[#94A3B8] hover:text-rose-400 rounded-lg hover:bg-rose-500/10 transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              ))}
                          </div>
                        </div>
                      ))}

                  {activeTab === 'codes' &&
                    codes
                      .filter((c) => !q || c.code.toLowerCase().includes(q))
                      .map((c) => (
                        <div
                          key={c.id}
                          className={`p-3.5 flex items-center justify-between gap-3 transition-colors ${
                            editingId === c.id ? 'bg-[#3B82F6]/15' : 'hover:bg-[#1C2947]/70'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <code className="text-sm font-mono font-bold text-[#60A5FA]">
                                {c.code}
                              </code>
                              <span
                                className={`text-xs font-semibold ${
                                  c.status === 'Active' ? 'text-emerald-400' : 'text-[#94A3B8]'
                                }`}
                              >
                                {c.status}
                              </span>
                            </div>
                            <p className="text-xs text-[#94A3B8] truncate mt-0.5">{c.rewards}</p>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(c.id);
                                setCodeForm({
                                  id: c.id,
                                  code: c.code,
                                  rewards: c.rewards,
                                  status: c.status,
                                  requirement: c.requirement,
                                  addedDate: c.addedDate,
                                });
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-[#F1F5F9] hover:text-[#60A5FA] bg-[#111A30] hover:bg-[#1C2947] border border-[#293957] rounded-lg transition-colors"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              แก้ไข
                            </button>
                            {isUsingLiveDb &&
                              (confirmDeleteId === c.id ? (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => void handleDeleteRecord('codes', c.id, c.code)}
                                  className="px-2.5 py-1.5 text-xs font-semibold bg-rose-500 text-white rounded-lg hover:bg-rose-400"
                                >
                                  ยืนยันลบ
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  title="ลบ"
                                  onClick={() => setConfirmDeleteId(c.id)}
                                  className="p-1.5 text-[#94A3B8] hover:text-rose-400 rounded-lg hover:bg-rose-500/10 transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              ))}
                          </div>
                        </div>
                      ))}
                </div>
              </div>

              {/* Right: Clean Add / Edit Form (5/12) */}
              <form
                onSubmit={handleSubmit}
                className="xl:col-span-5 bg-[#17233D] border border-[#293957] rounded-2xl p-5 space-y-4"
              >
                <div className="flex items-center justify-between border-b border-[#293957] pb-3">
                  <h2 className="text-sm font-bold text-[#F1F5F9]">
                    {editingId ? `กำลังแก้ไข: ${editingId}` : `เพิ่มข้อมูลใหม่ (${activeTab})`}
                  </h2>
                  {editingId && (
                    <button
                      type="button"
                      onClick={resetForms}
                      className="text-xs text-[#94A3B8] hover:text-[#F1F5F9] underline"
                    >
                      สร้างรายการใหม่
                    </button>
                  )}
                </div>

                {activeTab === 'units' && (
                  <div className="space-y-3 text-xs">
                    <ImageDropzone
                      label="รูปภาพ Unit"
                      imageUrl={unitForm.imageUrl}
                      alt={unitForm.name || 'Unit Preview'}
                      rarity={unitForm.rarity}
                      onChange={(nextUrl) => setUnitForm({ ...unitForm, imageUrl: nextUrl })}
                      extraActions={
                        <button
                          type="button"
                          onClick={() => {
                            setImagePickerSearch('');
                            setImagePickerOpen(true);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#8B5CF6]/15 hover:bg-[#8B5CF6]/25 text-[#DDD6FE] border border-[#8B5CF6]/40 rounded-lg transition-colors"
                        >
                          <Images className="w-3.5 h-3.5" />
                          เลือกรูปตัวละคร ({availableUnitPortraits.length})
                        </button>
                      }
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="space-y-1">
                        <span className="text-[#94A3B8]">ชื่อ Unit *</span>
                        <input
                          required
                          value={unitForm.name}
                          onChange={(e) => setUnitForm({ ...unitForm, name: e.target.value })}
                          className="w-full px-3 py-2 bg-[#0B1020] border border-[#293957] rounded-lg text-[#F1F5F9] focus:outline-none focus:border-[#3B82F6]"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[#94A3B8]">ฉายา *</span>
                        <input
                          required
                          value={unitForm.title}
                          onChange={(e) => setUnitForm({ ...unitForm, title: e.target.value })}
                          className="w-full px-3 py-2 bg-[#0B1020] border border-[#293957] rounded-lg text-[#F1F5F9] focus:outline-none focus:border-[#3B82F6]"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[#94A3B8]">ความหายาก</span>
                        <select
                          value={unitForm.rarity}
                          onChange={(e) =>
                            setUnitForm({ ...unitForm, rarity: e.target.value as Rarity })
                          }
                          className="w-full px-3 py-2 bg-[#0B1020] border border-[#293957] rounded-lg text-[#F1F5F9] focus:outline-none focus:border-[#3B82F6]"
                        >
                          <option>Exclusive</option>
                          <option>Secret</option>
                          <option>Mythic</option>
                          <option>Legendary</option>
                          <option>Epic</option>
                          <option>Rare</option>
                          <option>Common</option>
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="text-[#94A3B8]">ธาตุ</span>
                        <select
                          value={unitForm.element}
                          onChange={(e) =>
                            setUnitForm({
                              ...unitForm,
                              element: e.target.value as ElementType,
                            })
                          }
                          className="w-full px-3 py-2 bg-[#0B1020] border border-[#293957] rounded-lg text-[#F1F5F9] focus:outline-none focus:border-[#3B82F6]"
                        >
                          {ELEMENT_TYPES.map((el) => (
                            <option key={el} value={el}>
                              {el}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="text-[#94A3B8]">ตำแหน่ง</span>
                        <select
                          value={unitForm.role}
                          onChange={(e) =>
                            setUnitForm({ ...unitForm, role: e.target.value as UnitRole })
                          }
                          className="w-full px-3 py-2 bg-[#0B1020] border border-[#293957] rounded-lg text-[#F1F5F9] focus:outline-none focus:border-[#3B82F6]"
                        >
                          <option>DPS</option>
                          <option>Support</option>
                          <option>Hybrid</option>
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="text-[#94A3B8]">ระดับ Tier</span>
                        <select
                          value={unitForm.tier}
                          onChange={(e) =>
                            setUnitForm({ ...unitForm, tier: e.target.value as TierRank })
                          }
                          className="w-full px-3 py-2 bg-[#0B1020] border border-[#293957] rounded-lg text-[#F1F5F9] focus:outline-none focus:border-[#3B82F6]"
                        >
                          {unitTierOptions.map((tierLabel) => (
                            <option key={tierLabel} value={tierLabel}>
                              {tierLabel}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="text-[#94A3B8]">ค่าวาง (Cost)</span>
                        <input
                          type="number"
                          required
                          min={0}
                          value={unitForm.deployCost}
                          onChange={(e) =>
                            setUnitForm({ ...unitForm, deployCost: Number(e.target.value) })
                          }
                          className="w-full px-3 py-2 bg-[#0B1020] border border-[#293957] rounded-lg text-[#F1F5F9] font-mono tabular-nums focus:outline-none focus:border-[#3B82F6]"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[#94A3B8]">รูปแบบโจมตี *</span>
                        <input
                          required
                          value={unitForm.attackType}
                          onChange={(e) =>
                            setUnitForm({ ...unitForm, attackType: e.target.value })
                          }
                          className="w-full px-3 py-2 bg-[#0B1020] border border-[#293957] rounded-lg text-[#F1F5F9] focus:outline-none focus:border-[#3B82F6]"
                        />
                      </label>
                      <label className="space-y-1 sm:col-span-2">
                        <span className="text-[#94A3B8]">วิธีหา (Obtainment) *</span>
                        <input
                          required
                          value={unitForm.obtainment}
                          onChange={(e) =>
                            setUnitForm({ ...unitForm, obtainment: e.target.value })
                          }
                          className="w-full px-3 py-2 bg-[#0B1020] border border-[#293957] rounded-lg text-[#F1F5F9] focus:outline-none focus:border-[#3B82F6]"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[#94A3B8]">ชื่อสกิลติดตัว *</span>
                        <input
                          required
                          value={unitForm.passiveName}
                          onChange={(e) =>
                            setUnitForm({ ...unitForm, passiveName: e.target.value })
                          }
                          className="w-full px-3 py-2 bg-[#0B1020] border border-[#293957] rounded-lg text-[#F1F5F9] focus:outline-none focus:border-[#3B82F6]"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[#94A3B8]">คำอธิบายสกิล *</span>
                        <input
                          required
                          value={unitForm.passiveDesc}
                          onChange={(e) =>
                            setUnitForm({ ...unitForm, passiveDesc: e.target.value })
                          }
                          className="w-full px-3 py-2 bg-[#0B1020] border border-[#293957] rounded-lg text-[#F1F5F9] focus:outline-none focus:border-[#3B82F6]"
                        />
                      </label>
                    </div>
                  </div>
                )}

                {activeTab === 'gear' && (
                  <div className="space-y-3 text-xs">
                    <ImageDropzone
                      label="รูปภาพ Gear"
                      imageUrl={gearForm.imageUrl}
                      alt={gearForm.name || 'Gear Preview'}
                      rarity={gearForm.rarity}
                      onChange={(nextUrl) => setGearForm({ ...gearForm, imageUrl: nextUrl })}
                      extraActions={
                        <button
                          type="button"
                          onClick={() =>
                            setGearForm({ ...gearForm, imageUrl: GEAR_PRESET_IMAGE })
                          }
                          className="px-2.5 py-1.5 text-[11px] bg-[#111A30] hover:bg-[#1C2947] border border-[#293957] rounded-lg text-[#F1F5F9] transition-colors"
                        >
                          ใช้รูป Sunforged Blade
                        </button>
                      }
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="space-y-1">
                        <span className="text-[#94A3B8]">ชื่อ Gear *</span>
                        <input
                          required
                          value={gearForm.name}
                          onChange={(e) => setGearForm({ ...gearForm, name: e.target.value })}
                          className="w-full px-3 py-2 bg-[#0B1020] border border-[#293957] rounded-lg text-[#F1F5F9] focus:outline-none focus:border-[#3B82F6]"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[#94A3B8]">ช่องสวมใส่</span>
                        <select
                          value={gearForm.slot}
                          onChange={(e) =>
                            setGearForm({ ...gearForm, slot: e.target.value as GearSlot })
                          }
                          className="w-full px-3 py-2 bg-[#0B1020] border border-[#293957] rounded-lg text-[#F1F5F9] focus:outline-none focus:border-[#3B82F6]"
                        >
                          {gearSlotOptions.map((slot) => (
                            <option key={slot} value={slot}>
                              {slot}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="text-[#94A3B8]">ความหายาก</span>
                        <select
                          value={gearForm.rarity}
                          onChange={(e) =>
                            setGearForm({ ...gearForm, rarity: e.target.value as Rarity })
                          }
                          className="w-full px-3 py-2 bg-[#0B1020] border border-[#293957] rounded-lg text-[#F1F5F9] focus:outline-none focus:border-[#3B82F6]"
                        >
                          <option>Exclusive</option>
                          <option>Secret</option>
                          <option>Mythic</option>
                          <option>Legendary</option>
                          <option>Epic</option>
                          <option>Rare</option>
                          <option>Common</option>
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="text-[#94A3B8]">Primary Stat *</span>
                        <input
                          required
                          value={gearForm.primaryStat}
                          onChange={(e) =>
                            setGearForm({ ...gearForm, primaryStat: e.target.value })
                          }
                          className="w-full px-3 py-2 bg-[#0B1020] border border-[#293957] rounded-lg text-[#F1F5F9] focus:outline-none focus:border-[#3B82F6]"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[#94A3B8]">Secondary Stat (Sub Stat สูงสุด 8%) *</span>
                        <input
                          required
                          value={gearForm.secondaryStat}
                          onChange={(e) =>
                            setGearForm({ ...gearForm, secondaryStat: e.target.value })
                          }
                          className="w-full px-3 py-2 bg-[#0B1020] border border-[#293957] rounded-lg text-[#F1F5F9] focus:outline-none focus:border-[#3B82F6]"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[#94A3B8]">แหล่งดรอป / คราฟ *</span>
                        <input
                          required
                          value={gearForm.source}
                          onChange={(e) => setGearForm({ ...gearForm, source: e.target.value })}
                          className="w-full px-3 py-2 bg-[#0B1020] border border-[#293957] rounded-lg text-[#F1F5F9] focus:outline-none focus:border-[#3B82F6]"
                        />
                      </label>
                      <label className="space-y-1 sm:col-span-2">
                        <span className="text-[#94A3B8]">ความสามารถติดตัว *</span>
                        <input
                          required
                          value={gearForm.passiveEffect}
                          onChange={(e) =>
                            setGearForm({ ...gearForm, passiveEffect: e.target.value })
                          }
                          className="w-full px-3 py-2 bg-[#0B1020] border border-[#293957] rounded-lg text-[#F1F5F9] focus:outline-none focus:border-[#3B82F6]"
                        />
                      </label>
                    </div>
                  </div>
                )}

                {activeTab === 'items' && (
                  <div className="space-y-3 text-xs">
                    <ImageDropzone
                      label="รูปภาพ Item / Material"
                      imageUrl={itemForm.imageUrl}
                      alt={itemForm.name || 'Item Preview'}
                      rarity={itemForm.rarity}
                      onChange={(nextUrl) => setItemForm({ ...itemForm, imageUrl: nextUrl })}
                      extraActions={
                        <button
                          type="button"
                          onClick={() =>
                            setItemForm({ ...itemForm, imageUrl: ITEM_PRESET_IMAGE })
                          }
                          className="px-2.5 py-1.5 text-[11px] bg-[#111A30] hover:bg-[#1C2947] border border-[#293957] rounded-lg text-[#F1F5F9] transition-colors"
                        >
                          ใช้รูป Astral Shard
                        </button>
                      }
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="space-y-1">
                        <span className="text-[#94A3B8]">ชื่อ Item / Material *</span>
                        <input
                          required
                          value={itemForm.name}
                          onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })}
                          className="w-full px-3 py-2 bg-[#0B1020] border border-[#293957] rounded-lg text-[#F1F5F9] focus:outline-none focus:border-[#3B82F6]"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[#94A3B8]">หมวดหมู่</span>
                        <select
                          value={itemForm.category}
                          onChange={(e) =>
                            setItemForm({
                              ...itemForm,
                              category: e.target.value as ItemCategory,
                            })
                          }
                          className="w-full px-3 py-2 bg-[#0B1020] border border-[#293957] rounded-lg text-[#F1F5F9] focus:outline-none focus:border-[#3B82F6]"
                        >
                          {itemCategoryOptions.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="text-[#94A3B8]">ความหายาก</span>
                        <select
                          value={itemForm.rarity}
                          onChange={(e) =>
                            setItemForm({ ...itemForm, rarity: e.target.value as Rarity })
                          }
                          className="w-full px-3 py-2 bg-[#0B1020] border border-[#293957] rounded-lg text-[#F1F5F9] focus:outline-none focus:border-[#3B82F6]"
                        >
                          <option>Exclusive</option>
                          <option>Secret</option>
                          <option>Mythic</option>
                          <option>Legendary</option>
                          <option>Epic</option>
                          <option>Rare</option>
                          <option>Common</option>
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="text-[#94A3B8]">Stack Cap</span>
                        <input
                          type="number"
                          min={1}
                          required
                          value={itemForm.stackCap}
                          onChange={(e) =>
                            setItemForm({ ...itemForm, stackCap: Number(e.target.value) })
                          }
                          className="w-full px-3 py-2 bg-[#0B1020] border border-[#293957] rounded-lg text-[#F1F5F9] font-mono tabular-nums focus:outline-none focus:border-[#3B82F6]"
                        />
                      </label>
                      <label className="space-y-1 sm:col-span-2">
                        <span className="text-[#94A3B8]">คำอธิบาย *</span>
                        <input
                          required
                          value={itemForm.description}
                          onChange={(e) =>
                            setItemForm({ ...itemForm, description: e.target.value })
                          }
                          className="w-full px-3 py-2 bg-[#0B1020] border border-[#293957] rounded-lg text-[#F1F5F9] focus:outline-none focus:border-[#3B82F6]"
                        />
                      </label>
                      <label className="space-y-1 sm:col-span-2">
                        <span className="text-[#94A3B8]">จุดดรอป *</span>
                        <input
                          required
                          value={itemForm.dropLocation}
                          onChange={(e) =>
                            setItemForm({ ...itemForm, dropLocation: e.target.value })
                          }
                          className="w-full px-3 py-2 bg-[#0B1020] border border-[#293957] rounded-lg text-[#F1F5F9] focus:outline-none focus:border-[#3B82F6]"
                        />
                      </label>
                    </div>
                  </div>
                )}

                {activeTab === 'codes' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <label className="space-y-1">
                      <span className="text-[#94A3B8]">Promo Code *</span>
                      <input
                        required
                        value={codeForm.code}
                        onChange={(e) =>
                          setCodeForm({ ...codeForm, code: e.target.value.toUpperCase() })
                        }
                        className="w-full px-3 py-2 bg-[#0B1020] border border-[#293957] rounded-lg text-[#60A5FA] font-mono focus:outline-none focus:border-[#3B82F6]"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[#94A3B8]">สถานะ</span>
                      <select
                        value={codeForm.status}
                        onChange={(e) =>
                          setCodeForm({ ...codeForm, status: e.target.value as CodeStatus })
                        }
                        className="w-full px-3 py-2 bg-[#0B1020] border border-[#293957] rounded-lg text-[#F1F5F9] focus:outline-none focus:border-[#3B82F6]"
                      >
                        <option>Active</option>
                        <option>Expired</option>
                      </select>
                    </label>
                    <label className="space-y-1 sm:col-span-2">
                      <span className="text-[#94A3B8]">ของรางวัล *</span>
                      <input
                        required
                        value={codeForm.rewards}
                        onChange={(e) => setCodeForm({ ...codeForm, rewards: e.target.value })}
                        className="w-full px-3 py-2 bg-[#0B1020] border border-[#293957] rounded-lg text-[#F1F5F9] focus:outline-none focus:border-[#3B82F6]"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[#94A3B8]">เงื่อนไข *</span>
                      <input
                        required
                        value={codeForm.requirement}
                        onChange={(e) =>
                          setCodeForm({ ...codeForm, requirement: e.target.value })
                        }
                        className="w-full px-3 py-2 bg-[#0B1020] border border-[#293957] rounded-lg text-[#F1F5F9] focus:outline-none focus:border-[#3B82F6]"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[#94A3B8]">วันที่เพิ่ม *</span>
                      <input
                        required
                        value={codeForm.addedDate}
                        onChange={(e) =>
                          setCodeForm({ ...codeForm, addedDate: e.target.value })
                        }
                        className="w-full px-3 py-2 bg-[#0B1020] border border-[#293957] rounded-lg text-[#F1F5F9] focus:outline-none focus:border-[#3B82F6]"
                      />
                    </label>
                  </div>
                )}

                <div className="pt-3 border-t border-[#293957] flex justify-end">
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold bg-[#3B82F6] text-white rounded-xl hover:bg-[#2563EB] disabled:opacity-50 transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    {busy ? 'กำลังบันทึก...' : editingId ? 'บันทึกการแก้ไข' : 'เพิ่มลงฐานข้อมูล'}
                  </button>
                </div>
              </form>
            </div>
            </>
          )}
        </div>
      </div>

      {imagePickerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#060913]/80 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label="เลือกรูปตัวละคร"
          onClick={() => setImagePickerOpen(false)}
        >
          <div
            className="animate-modal-in w-full max-w-4xl bg-[#17233D] border border-[#293957] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-[#111A30] border-b border-[#293957] flex items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold font-display text-[#F1F5F9]">
                  เลือกรูปตัวละคร ({availableUnitPortraits.length} รูป)
                </h3>
                <p className="text-xs text-[#94A3B8]">
                  คลิกที่รูปตัวละครที่ต้องการเพื่อใส่ลงในฟอร์มทันที
                </p>
              </div>
              <button
                type="button"
                aria-label="ปิดหน้าต่างเลือกรูป"
                onClick={() => setImagePickerOpen(false)}
                className="p-2 text-[#94A3B8] hover:text-[#F1F5F9] rounded-xl hover:bg-[#1C2947] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 border-b border-[#293957] bg-[#111A30]/70">
              <div className="relative">
                <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  autoFocus
                  value={imagePickerSearch}
                  onChange={(e) => setImagePickerSearch(e.target.value)}
                  placeholder="ค้นหาชื่อตัวละคร เช่น Gokun, Ichiga, Zolo..."
                  className="w-full pl-9 pr-3 py-2 text-xs bg-[#0B1020] border border-[#293957] rounded-xl text-[#F1F5F9] placeholder:text-[#94A3B8]/60 focus:outline-none focus:border-[#3B82F6]"
                />
              </div>
            </div>

            <div className="p-4 overflow-y-auto grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
              {availableUnitPortraits
                .filter(
                  (p) =>
                    !imagePickerSearch.trim() ||
                    p.label.toLowerCase().includes(imagePickerSearch.trim().toLowerCase()),
                )
                .map((p) => {
                  const selected = unitForm.imageUrl === p.url;
                  return (
                    <button
                      key={p.url}
                      type="button"
                      onClick={() => {
                        setUnitForm({ ...unitForm, imageUrl: p.url });
                        setImagePickerOpen(false);
                      }}
                      className={`group flex flex-col items-center gap-2 p-2.5 rounded-xl border text-center transition-all ${
                        selected
                          ? 'bg-[#3B82F6]/20 border-[#3B82F6] ring-1 ring-[#3B82F6]/50'
                          : 'bg-[#111A30] border-[#293957] hover:border-[#3B82F6]/60 hover:bg-[#1C2947]'
                      }`}
                    >
                      <AssetArtwork
                        imageUrl={p.url}
                        alt={p.label}
                        rarity={unitForm.rarity}
                        className="w-16 h-16 rounded-lg border border-[#293957] shrink-0"
                      />
                      <span
                        className={`text-[11px] font-medium leading-tight line-clamp-2 ${
                          selected ? 'text-[#60A5FA]' : 'text-[#F1F5F9] group-hover:text-[#60A5FA]'
                        }`}
                      >
                        {p.label}
                      </span>
                    </button>
                  );
                })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
