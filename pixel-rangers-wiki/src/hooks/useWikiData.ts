import { useCallback, useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  EXAMPLE_CODES,
  EXAMPLE_GEAR,
  EXAMPLE_ITEMS,
  EXAMPLE_UNITS,
  HERO_BANNER_IMAGE,
} from '../data/exampleWikiData';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  buildEvolutionEdgeId,
  clampGearSubStatPercent,
  DEFAULT_GEAR_SLOTS,
  DEFAULT_ITEM_CATEGORIES,
  DEFAULT_TIER_ROWS,
  isWorldBossGear,
  type TierColorKey,
  type TierRowConfig,
  type WikiBannerConfig,
  type WikiCode,
  type WikiEvolutionEdge,
  type WikiGear,
  type WikiItem,
  type WikiUnit,
} from '../types/wiki';

export const DEFAULT_BANNER_CONFIG: WikiBannerConfig = {
  imageUrl: HERO_BANNER_IMAGE,
  title: 'Pixel Rangers Wiki',
  subtitle: '',
};

export function useWikiData() {
  const [liveUnits, setLiveUnits] = useState<WikiUnit[]>([]);
  const [liveGear, setLiveGear] = useState<WikiGear[]>([]);
  const [liveItems, setLiveItems] = useState<WikiItem[]>([]);
  const [liveCodes, setLiveCodes] = useState<WikiCode[]>([]);
  const [liveEvolutions, setLiveEvolutions] = useState<WikiEvolutionEdge[]>([]);
  const [gearSlots, setGearSlots] = useState<string[]>(DEFAULT_GEAR_SLOTS);
  const [itemCategories, setItemCategories] = useState<string[]>(DEFAULT_ITEM_CATEGORIES);
  const [showWorldBossGear, setShowWorldBossGear] = useState(false);
  const [tierRows, setTierRows] = useState<TierRowConfig[]>(DEFAULT_TIER_ROWS);
  const [tierUnitOrder, setTierUnitOrder] = useState<string[]>([]);
  const [bannerConfig, setBannerConfig] = useState<WikiBannerConfig>(DEFAULT_BANNER_CONFIG);
  const [loading, setLoading] = useState(true);
  const [isUsingLiveDb, setIsUsingLiveDb] = useState(false);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [
        unitsSnap,
        gearSnap,
        itemsSnap,
        codesSnap,
        evolutionsSnap,
        subtabsSnap,
        tierConfigSnap,
        bannerSnap,
      ] = await Promise.all([
        getDocs(query(collection(db, 'wiki_units'), limit(200))).catch((e) =>
          handleFirestoreError(e, OperationType.LIST, 'wiki_units'),
        ),
        getDocs(query(collection(db, 'wiki_gear'), limit(200))).catch((e) =>
          handleFirestoreError(e, OperationType.LIST, 'wiki_gear'),
        ),
        getDocs(query(collection(db, 'wiki_items'), limit(200))).catch((e) =>
          handleFirestoreError(e, OperationType.LIST, 'wiki_items'),
        ),
        getDocs(query(collection(db, 'wiki_codes'), limit(200))).catch((e) =>
          handleFirestoreError(e, OperationType.LIST, 'wiki_codes'),
        ),
        getDocs(query(collection(db, 'wiki_evolutions'), limit(300))).catch((e) => {
          console.error('Failed to load wiki_evolutions:', e);
          return null;
        }),
        getDoc(doc(db, 'wiki_settings', 'subtabs')).catch((e) =>
          handleFirestoreError(e, OperationType.GET, 'wiki_settings/subtabs'),
        ),
        getDoc(doc(db, 'wiki_tier_config', 'default')).catch((e) =>
          handleFirestoreError(e, OperationType.GET, 'wiki_tier_config/default'),
        ),
        getDoc(doc(db, 'wiki_banner', 'default')).catch((e) =>
          handleFirestoreError(e, OperationType.GET, 'wiki_banner/default'),
        ),
      ]);

      const u = unitsSnap.docs.map((d) => {
        const raw = d.data() as WikiUnit;
        const cleanPassive =
          !raw.passiveDesc?.trim() ||
          raw.passiveDesc.trim() === 'Edit unit stats and passive details in Admin Dashboard.'
            ? 'Soon'
            : raw.passiveDesc;
        return { ...raw, passiveDesc: cleanPassive };
      });
      const g = gearSnap.docs.map((d) => {
        const raw = d.data() as WikiGear;
        return {
          ...raw,
          secondaryStat: clampGearSubStatPercent(raw.secondaryStat || '', isWorldBossGear(raw)),
        };
      });
      const it = itemsSnap.docs.map((d) => d.data() as WikiItem);
      const c = codesSnap.docs.map((d) => d.data() as WikiCode);
      const evo = evolutionsSnap ? evolutionsSnap.docs.map((d) => d.data() as WikiEvolutionEdge) : [];

      if (subtabsSnap.exists()) {
        const subData = subtabsSnap.data() as {
          gearSlots?: unknown;
          itemCategories?: unknown;
          showWorldBossGear?: unknown;
        };
        if (Array.isArray(subData.gearSlots) && subData.gearSlots.length > 0) {
          setGearSlots(subData.gearSlots.map(String));
        }
        if (Array.isArray(subData.itemCategories) && subData.itemCategories.length > 0) {
          setItemCategories(subData.itemCategories.map(String));
        }
        setShowWorldBossGear(subData.showWorldBossGear === true);
      } else {
        setShowWorldBossGear(false);
      }

      if (tierConfigSnap.exists()) {
        const tierData = tierConfigSnap.data() as { rows?: unknown; unitOrder?: unknown };
        if (Array.isArray(tierData.rows) && tierData.rows.length > 0) {
          const parsed: TierRowConfig[] = tierData.rows
            .filter(
              (r): r is { id?: unknown; label?: unknown; color?: unknown } =>
                Boolean(r) && typeof r === 'object',
            )
            .map((r, idx) => ({
              id:
                typeof r.id === 'string' && /^[a-zA-Z0-9_-]+$/.test(r.id)
                  ? r.id
                  : `tier_${idx}`,
              label: typeof r.label === 'string' && r.label.trim() ? r.label.trim() : `Tier ${idx + 1}`,
              color: (typeof r.color === 'string' && r.color ? r.color : 'silver') as TierColorKey,
            }));
          if (parsed.length > 0) {
            setTierRows(parsed);
          }
        }
        if (Array.isArray(tierData.unitOrder)) {
          const seen = new Set<string>();
          const parsedOrder: string[] = [];
          for (const rawId of tierData.unitOrder) {
            if (typeof rawId === 'string') {
              const id = rawId.trim();
              if (id.length >= 1 && id.length <= 64 && !seen.has(id)) {
                seen.add(id);
                parsedOrder.push(id);
                if (parsedOrder.length >= 300) break;
              }
            }
          }
          setTierUnitOrder(parsedOrder);
        } else {
          setTierUnitOrder([]);
        }
      }

      if (bannerSnap.exists()) {
        const bData = bannerSnap.data() as {
          imageUrl?: unknown;
          title?: unknown;
          subtitle?: unknown;
        };
        setBannerConfig({
          imageUrl:
            typeof bData.imageUrl === 'string' && bData.imageUrl.trim()
              ? bData.imageUrl.trim()
              : DEFAULT_BANNER_CONFIG.imageUrl,
          title:
            typeof bData.title === 'string' && bData.title.trim()
              ? bData.title.trim()
              : DEFAULT_BANNER_CONFIG.title,
          subtitle: typeof bData.subtitle === 'string' ? bData.subtitle.trim() : '',
        });
      }

      setLiveUnits(u);
      setLiveGear(g);
      setLiveItems(it);
      setLiveCodes(c);
      setLiveEvolutions(evo);
      setIsUsingLiveDb(
        u.length > 0 || g.length > 0 || it.length > 0 || c.length > 0 || evo.length > 0,
      );
    } catch (error) {
      console.error('Failed to fetch live wiki data, falling back to bundled data:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchAll();
  }, [fetchAll]);

  const units = liveUnits.length > 0 ? liveUnits : EXAMPLE_UNITS;
  const gear = liveGear.length > 0 ? liveGear : EXAMPLE_GEAR;
  const items = liveItems.length > 0 ? liveItems : EXAMPLE_ITEMS;
  const codes = liveCodes.length > 0 ? liveCodes : EXAMPLE_CODES;

  const missingRosterUnits = EXAMPLE_UNITS.filter(
    (eu) => !liveUnits.some((lu) => lu.id === eu.id),
  );
  const missingCodes = EXAMPLE_CODES.filter(
    (ec) =>
      !liveCodes.some(
        (lc) => lc.id === ec.id || lc.code.trim().toLowerCase() === ec.code.trim().toLowerCase(),
      ),
  );

  const serializeUnit = (
    unit: Omit<WikiUnit, 'upgrades' | 'svgKey' | 'tierByMode' | 'tierNote' | 'isExample'>,
  ) => {
    const cleanPayload: Record<string, unknown> = {
      id: unit.id,
      name: unit.name,
      title: unit.title,
      rarity: unit.rarity,
      element: unit.element,
      role: unit.role,
      attackType: unit.attackType,
      deployCost: Number(unit.deployCost),
      maxDps: Number(unit.maxDps),
      baseDmg: Number(unit.baseDmg),
      spa: Number(unit.spa),
      range: Number(unit.range),
      tier: unit.tier,
      obtainment: unit.obtainment,
      passiveName: unit.passiveName,
      passiveDesc: unit.passiveDesc,
      updatedAt: serverTimestamp(),
    };
    if (unit.imageUrl && unit.imageUrl.trim()) {
      cleanPayload.imageUrl = unit.imageUrl.trim();
    }
    return cleanPayload;
  };

  const saveUnit = useCallback(
    async (unit: Omit<WikiUnit, 'upgrades' | 'svgKey' | 'tierByMode' | 'tierNote' | 'isExample'>) => {
      try {
        if (liveUnits.length === 0) {
          const batch = writeBatch(db);
          for (const ex of EXAMPLE_UNITS) {
            if (ex.id !== unit.id) {
              batch.set(doc(db, 'wiki_units', ex.id), serializeUnit(ex));
            }
          }
          batch.set(doc(db, 'wiki_units', unit.id), serializeUnit(unit));
          await batch.commit();
        } else {
          await setDoc(doc(db, 'wiki_units', unit.id), serializeUnit(unit));
        }
        await fetchAll();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `wiki_units/${unit.id}`);
      }
    },
    [fetchAll, liveUnits.length],
  );

  const deleteUnit = useCallback(
    async (unitId: string) => {
      try {
        await deleteDoc(doc(db, 'wiki_units', unitId));
        await fetchAll();
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `wiki_units/${unitId}`);
      }
    },
    [fetchAll],
  );

  const saveGear = useCallback(
    async (gearItem: Omit<WikiGear, 'svgKey' | 'recipeMaterials' | 'isExample'>) => {
      try {
        const cleanPayload: Record<string, unknown> = {
          id: gearItem.id,
          name: gearItem.name,
          slot: gearItem.slot,
          rarity: gearItem.rarity,
          primaryStat: gearItem.primaryStat,
          secondaryStat: clampGearSubStatPercent(gearItem.secondaryStat, isWorldBossGear(gearItem)),
          passiveEffect: gearItem.passiveEffect,
          source: gearItem.source,
          updatedAt: serverTimestamp(),
        };
        if (gearItem.imageUrl && gearItem.imageUrl.trim()) {
          cleanPayload.imageUrl = gearItem.imageUrl.trim();
        }
        await setDoc(doc(db, 'wiki_gear', gearItem.id), cleanPayload);
        await fetchAll();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `wiki_gear/${gearItem.id}`);
      }
    },
    [fetchAll],
  );

  const deleteGear = useCallback(
    async (gearId: string) => {
      try {
        await deleteDoc(doc(db, 'wiki_gear', gearId));
        await fetchAll();
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `wiki_gear/${gearId}`);
      }
    },
    [fetchAll],
  );

  const saveItem = useCallback(
    async (item: Omit<WikiItem, 'svgKey' | 'usedFor' | 'isExample'>) => {
      try {
        const cleanPayload: Record<string, unknown> = {
          id: item.id,
          name: item.name,
          category: item.category,
          rarity: item.rarity,
          description: item.description,
          dropLocation: item.dropLocation,
          stackCap: Number(item.stackCap),
          updatedAt: serverTimestamp(),
        };
        if (item.imageUrl && item.imageUrl.trim()) {
          cleanPayload.imageUrl = item.imageUrl.trim();
        }
        await setDoc(doc(db, 'wiki_items', item.id), cleanPayload);
        await fetchAll();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `wiki_items/${item.id}`);
      }
    },
    [fetchAll],
  );

  const deleteItem = useCallback(
    async (itemId: string) => {
      try {
        await deleteDoc(doc(db, 'wiki_items', itemId));
        await fetchAll();
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `wiki_items/${itemId}`);
      }
    },
    [fetchAll],
  );

  const serializeCode = (code: Omit<WikiCode, 'isExample'>) => ({
    id: code.id,
    code: code.code.slice(0, 32),
    rewards: code.rewards.slice(0, 160),
    status: code.status,
    requirement: code.requirement.slice(0, 80),
    addedDate: code.addedDate.slice(0, 32),
    updatedAt: serverTimestamp(),
  });

  const saveCode = useCallback(
    async (code: Omit<WikiCode, 'isExample'>) => {
      try {
        if (liveCodes.length === 0) {
          const batch = writeBatch(db);
          for (const ex of EXAMPLE_CODES) {
            if (ex.id !== code.id) {
              batch.set(doc(db, 'wiki_codes', ex.id), serializeCode(ex));
            }
          }
          batch.set(doc(db, 'wiki_codes', code.id), serializeCode(code));
          await batch.commit();
        } else {
          await setDoc(doc(db, 'wiki_codes', code.id), serializeCode(code));
        }
        await fetchAll();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `wiki_codes/${code.id}`);
      }
    },
    [fetchAll, liveCodes.length],
  );

  const deleteCode = useCallback(
    async (codeId: string) => {
      try {
        await deleteDoc(doc(db, 'wiki_codes', codeId));
        await fetchAll();
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `wiki_codes/${codeId}`);
      }
    },
    [fetchAll],
  );

  const syncCodesToFirestore = useCallback(async () => {
    try {
      const existingIds = new Set(liveCodes.map((c) => c.id));
      const existingCodeText = new Set(liveCodes.map((c) => c.code.trim().toLowerCase()));
      const toWrite = EXAMPLE_CODES.filter(
        (c) => !existingIds.has(c.id) && !existingCodeText.has(c.code.trim().toLowerCase()),
      );
      if (toWrite.length === 0) return;
      for (let i = 0; i < toWrite.length; i += 400) {
        const batch = writeBatch(db);
        for (const c of toWrite.slice(i, i + 400)) {
          batch.set(doc(db, 'wiki_codes', c.id), serializeCode(c));
        }
        await batch.commit();
      }
      await fetchAll();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'wiki_codes_sync');
    }
  }, [fetchAll, liveCodes]);

  const syncRosterUnitsToFirestore = useCallback(async () => {
    try {
      const existingIds = new Set(liveUnits.map((u) => u.id));
      const toWrite = EXAMPLE_UNITS.filter((u) => !existingIds.has(u.id));
      for (let i = 0; i < toWrite.length; i += 400) {
        const batch = writeBatch(db);
        for (const u of toWrite.slice(i, i + 400)) {
          batch.set(doc(db, 'wiki_units', u.id), serializeUnit(u));
        }
        await batch.commit();
      }
      await fetchAll();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'wiki_units_roster_sync');
    }
  }, [fetchAll, liveUnits]);

  const seedExamplesToFirestore = useCallback(async () => {
    try {
      const ops: Array<{ ref: ReturnType<typeof doc>; data: Record<string, unknown> }> = [];
      for (const u of EXAMPLE_UNITS) {
        ops.push({ ref: doc(db, 'wiki_units', u.id), data: serializeUnit(u) });
      }
      for (const g of EXAMPLE_GEAR) {
        ops.push({
          ref: doc(db, 'wiki_gear', g.id),
          data: {
            id: g.id,
            name: g.name,
            slot: g.slot,
            rarity: g.rarity,
            primaryStat: g.primaryStat,
            secondaryStat: g.secondaryStat,
            passiveEffect: g.passiveEffect,
            source: g.source,
            ...(g.imageUrl ? { imageUrl: g.imageUrl } : {}),
            updatedAt: serverTimestamp(),
          },
        });
      }
      for (const item of EXAMPLE_ITEMS) {
        ops.push({
          ref: doc(db, 'wiki_items', item.id),
          data: {
            id: item.id,
            name: item.name,
            category: item.category,
            rarity: item.rarity,
            description: item.description,
            dropLocation: item.dropLocation,
            stackCap: item.stackCap,
            ...(item.imageUrl ? { imageUrl: item.imageUrl } : {}),
            updatedAt: serverTimestamp(),
          },
        });
      }
      for (const c of EXAMPLE_CODES) {
        ops.push({
          ref: doc(db, 'wiki_codes', c.id),
          data: serializeCode(c),
        });
      }
      ops.push({
        ref: doc(db, 'wiki_settings', 'subtabs'),
        data: {
          id: 'subtabs',
          gearSlots: DEFAULT_GEAR_SLOTS,
          itemCategories: DEFAULT_ITEM_CATEGORIES,
          showWorldBossGear,
          updatedAt: serverTimestamp(),
        },
      });
      for (let i = 0; i < ops.length; i += 400) {
        const batch = writeBatch(db);
        for (const op of ops.slice(i, i + 400)) {
          batch.set(op.ref, op.data);
        }
        await batch.commit();
      }
      await fetchAll();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'wiki_seed_batch');
    }
  }, [fetchAll, showWorldBossGear]);

  const syncGameDataToFirestore = useCallback(async () => {
    try {
      const liveUnitMap = new Map(liveUnits.map((u) => [u.id, u]));
      const liveGearMap = new Map(liveGear.map((g) => [g.id, g]));
      const liveItemMap = new Map(liveItems.map((it) => [it.id, it]));
      const existingCodeIds = new Set(liveCodes.map((c) => c.id));
      const existingCodeText = new Set(liveCodes.map((c) => c.code.trim().toLowerCase()));

      const ops: Array<{ ref: ReturnType<typeof doc>; data: Record<string, unknown> }> = [];

      for (const u of EXAMPLE_UNITS) {
        const prev = liveUnitMap.get(u.id);
        const isPlaceholderPrev =
          prev && prev.deployCost === 1000 && prev.obtainment === 'TBD' && prev.tier === 'A';
        const resolvedTier = prev?.tier && !isPlaceholderPrev ? prev.tier : u.tier;
        const resolvedImage =
          prev?.imageUrl && !prev.imageUrl.startsWith('/assets/units/')
            ? prev.imageUrl
            : u.imageUrl;
        ops.push({
          ref: doc(db, 'wiki_units', u.id),
          data: serializeUnit({ ...u, tier: resolvedTier, imageUrl: resolvedImage }),
        });
      }

      for (const g of EXAMPLE_GEAR) {
        const prev = liveGearMap.get(g.id);
        const resolvedImage =
          prev?.imageUrl &&
          !prev.imageUrl.startsWith('/assets/gear/') &&
          !prev.imageUrl.startsWith('/api/roblox-asset/')
            ? prev.imageUrl
            : g.imageUrl;
        ops.push({
          ref: doc(db, 'wiki_gear', g.id),
          data: {
            id: g.id,
            name: g.name,
            slot: g.slot,
            rarity: g.rarity,
            primaryStat: g.primaryStat,
            secondaryStat: g.secondaryStat,
            passiveEffect: g.passiveEffect,
            source: g.source,
            ...(resolvedImage ? { imageUrl: resolvedImage } : {}),
            updatedAt: serverTimestamp(),
          },
        });
      }

      for (const item of EXAMPLE_ITEMS) {
        const prev = liveItemMap.get(item.id);
        const resolvedImage =
          prev?.imageUrl &&
          !prev.imageUrl.startsWith('/assets/items/') &&
          !prev.imageUrl.startsWith('/api/roblox-asset/')
            ? prev.imageUrl
            : item.imageUrl;
        ops.push({
          ref: doc(db, 'wiki_items', item.id),
          data: {
            id: item.id,
            name: item.name,
            category: item.category,
            rarity: item.rarity,
            description: item.description,
            dropLocation: item.dropLocation,
            stackCap: item.stackCap,
            ...(resolvedImage ? { imageUrl: resolvedImage } : {}),
            updatedAt: serverTimestamp(),
          },
        });
      }

      for (const c of EXAMPLE_CODES) {
        if (!existingCodeIds.has(c.id) && !existingCodeText.has(c.code.trim().toLowerCase())) {
          ops.push({
            ref: doc(db, 'wiki_codes', c.id),
            data: serializeCode(c),
          });
        }
      }

      const mergedGearSlots = Array.from(
        new Set([...DEFAULT_GEAR_SLOTS, ...gearSlots.filter((s) => s !== 'Relic')]),
      ).slice(0, 20);
      const mergedItemCategories = Array.from(new Set(DEFAULT_ITEM_CATEGORIES)).slice(0, 20);

      ops.push({
        ref: doc(db, 'wiki_settings', 'subtabs'),
        data: {
          id: 'subtabs',
          gearSlots: mergedGearSlots,
          itemCategories: mergedItemCategories,
          showWorldBossGear,
          updatedAt: serverTimestamp(),
        },
      });

      for (let i = 0; i < ops.length; i += 400) {
        const batch = writeBatch(db);
        for (const op of ops.slice(i, i + 400)) {
          batch.set(op.ref, op.data);
        }
        await batch.commit();
      }
      await fetchAll();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'wiki_game_data_sync');
    }
  }, [fetchAll, gearSlots, liveCodes, liveGear, liveItems, liveUnits, showWorldBossGear]);

  const saveSubtabs = useCallback(
    async (next: { gearSlots?: string[]; itemCategories?: string[] }) => {
      try {
        const cleanGear = (next.gearSlots ?? gearSlots)
          .map((s) => s.trim())
          .filter((s) => s.length >= 1 && s.length <= 40)
          .slice(0, 20);
        const cleanItems = (next.itemCategories ?? itemCategories)
          .map((s) => s.trim())
          .filter((s) => s.length >= 1 && s.length <= 40)
          .slice(0, 20);

        if (cleanGear.length === 0 || cleanItems.length === 0) {
          return;
        }

        await setDoc(doc(db, 'wiki_settings', 'subtabs'), {
          id: 'subtabs',
          gearSlots: cleanGear,
          itemCategories: cleanItems,
          showWorldBossGear,
          updatedAt: serverTimestamp(),
        });
        setGearSlots(cleanGear);
        setItemCategories(cleanItems);
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'wiki_settings/subtabs');
      }
    },
    [gearSlots, itemCategories, showWorldBossGear],
  );

  const saveWorldBossGearVisibility = useCallback(
    async (visible: boolean) => {
      try {
        const cleanGear = gearSlots
          .map((s) => s.trim())
          .filter((s) => s.length >= 1 && s.length <= 40)
          .slice(0, 20);
        const cleanItems = itemCategories
          .map((s) => s.trim())
          .filter((s) => s.length >= 1 && s.length <= 40)
          .slice(0, 20);

        await setDoc(doc(db, 'wiki_settings', 'subtabs'), {
          id: 'subtabs',
          gearSlots: cleanGear.length > 0 ? cleanGear : DEFAULT_GEAR_SLOTS,
          itemCategories: cleanItems.length > 0 ? cleanItems : DEFAULT_ITEM_CATEGORIES,
          showWorldBossGear: visible,
          updatedAt: serverTimestamp(),
        });
        setShowWorldBossGear(visible);
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'wiki_settings/subtabs');
      }
    },
    [gearSlots, itemCategories],
  );

  const cleanTierRowsList = (rows: TierRowConfig[]): TierRowConfig[] =>
    rows
      .map((r, idx) => {
        const safeId = r.id.trim().replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '');
        return {
          id: (safeId || `tier_${idx + 1}`).slice(0, 40),
          label: r.label.trim().slice(0, 40),
          color: (r.color || 'silver').slice(0, 24) as TierColorKey,
        };
      })
      .filter((r) => r.label.length >= 1)
      .slice(0, 25);

  const cleanUnitOrder = (order: string[]): string[] => {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const rawId of order) {
      const id = rawId.trim();
      if (id.length >= 1 && id.length <= 64 && !seen.has(id)) {
        seen.add(id);
        out.push(id);
        if (out.length >= 300) break;
      }
    }
    return out;
  };

  const saveTierRows = useCallback(
    async (rows: TierRowConfig[]) => {
      try {
        const cleanRows = cleanTierRowsList(rows);
        if (cleanRows.length === 0) return;

        const payload: Record<string, unknown> = {
          id: 'default',
          rows: cleanRows,
          updatedAt: serverTimestamp(),
        };
        if (tierUnitOrder.length > 0) {
          payload.unitOrder = cleanUnitOrder(tierUnitOrder);
        }

        await setDoc(doc(db, 'wiki_tier_config', 'default'), payload);
        setTierRows(cleanRows);
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'wiki_tier_config/default');
      }
    },
    [tierUnitOrder],
  );

  const swapTierUnits = useCallback(
    async (
      unitA: WikiUnit,
      unitB: WikiUnit,
      nextOrder: string[],
      nextTierA: string,
      nextTierB: string,
    ) => {
      const cleanOrder = cleanUnitOrder(nextOrder);
      const cleanRows = cleanTierRowsList(tierRows);
      const tierChanged =
        unitA.tier.trim().toLowerCase() !== nextTierA.trim().toLowerCase() ||
        unitB.tier.trim().toLowerCase() !== nextTierB.trim().toLowerCase();

      try {
        const batch = writeBatch(db);
        if (tierChanged) {
          if (liveUnits.length === 0) {
            for (const ex of EXAMPLE_UNITS) {
              if (ex.id === unitA.id) {
                batch.set(doc(db, 'wiki_units', ex.id), serializeUnit({ ...ex, tier: nextTierA }));
              } else if (ex.id === unitB.id) {
                batch.set(doc(db, 'wiki_units', ex.id), serializeUnit({ ...ex, tier: nextTierB }));
              } else {
                batch.set(doc(db, 'wiki_units', ex.id), serializeUnit(ex));
              }
            }
          } else {
            batch.set(
              doc(db, 'wiki_units', unitA.id),
              serializeUnit({ ...unitA, tier: nextTierA }),
            );
            batch.set(
              doc(db, 'wiki_units', unitB.id),
              serializeUnit({ ...unitB, tier: nextTierB }),
            );
          }
        }

        const configPayload: Record<string, unknown> = {
          id: 'default',
          rows: cleanRows,
          updatedAt: serverTimestamp(),
        };
        if (cleanOrder.length > 0) {
          configPayload.unitOrder = cleanOrder;
        }
        batch.set(doc(db, 'wiki_tier_config', 'default'), configPayload);

        setTierUnitOrder(cleanOrder);
        if (tierChanged && liveUnits.length > 0) {
          setLiveUnits((prev) =>
            prev.map((u) => {
              if (u.id === unitA.id) return { ...u, tier: nextTierA };
              if (u.id === unitB.id) return { ...u, tier: nextTierB };
              return u;
            }),
          );
        }

        await batch.commit();
        if (tierChanged && liveUnits.length === 0) {
          await fetchAll();
        }
      } catch (error) {
        await fetchAll();
        handleFirestoreError(error, OperationType.WRITE, 'wiki_tier_config/swap');
      }
    },
    [fetchAll, liveUnits.length, tierRows],
  );

  const moveUnitTierAndOrder = useCallback(
    async (unit: WikiUnit, nextTier: string, nextOrder: string[]) => {
      const cleanOrder = cleanUnitOrder(nextOrder);
      const cleanRows = cleanTierRowsList(tierRows);
      const tierChanged = unit.tier.trim().toLowerCase() !== nextTier.trim().toLowerCase();

      try {
        const batch = writeBatch(db);
        if (tierChanged) {
          if (liveUnits.length === 0) {
            for (const ex of EXAMPLE_UNITS) {
              if (ex.id === unit.id) {
                batch.set(doc(db, 'wiki_units', ex.id), serializeUnit({ ...ex, tier: nextTier }));
              } else {
                batch.set(doc(db, 'wiki_units', ex.id), serializeUnit(ex));
              }
            }
          } else {
            batch.set(
              doc(db, 'wiki_units', unit.id),
              serializeUnit({ ...unit, tier: nextTier }),
            );
          }
        }

        const configPayload: Record<string, unknown> = {
          id: 'default',
          rows: cleanRows,
          updatedAt: serverTimestamp(),
        };
        if (cleanOrder.length > 0) {
          configPayload.unitOrder = cleanOrder;
        }
        batch.set(doc(db, 'wiki_tier_config', 'default'), configPayload);

        setTierUnitOrder(cleanOrder);
        if (tierChanged && liveUnits.length > 0) {
          setLiveUnits((prev) =>
            prev.map((u) => (u.id === unit.id ? { ...u, tier: nextTier } : u)),
          );
        }

        await batch.commit();
        if (tierChanged && liveUnits.length === 0) {
          await fetchAll();
        }
      } catch (error) {
        await fetchAll();
        handleFirestoreError(error, OperationType.WRITE, `wiki_units/${unit.id}`);
      }
    },
    [fetchAll, liveUnits.length, tierRows],
  );

  const saveBannerConfig = useCallback(async (next: WikiBannerConfig) => {
    try {
      const cleanImageUrl = (next.imageUrl || DEFAULT_BANNER_CONFIG.imageUrl).trim().slice(0, 512);
      const cleanTitle = (next.title || DEFAULT_BANNER_CONFIG.title).trim().slice(0, 80);
      const cleanSubtitle = (next.subtitle ?? '').trim().slice(0, 160);

      if (!cleanImageUrl || !cleanTitle) return;

      const payload: Record<string, unknown> = {
        id: 'default',
        imageUrl: cleanImageUrl,
        title: cleanTitle,
        updatedAt: serverTimestamp(),
      };
      if (cleanSubtitle) {
        payload.subtitle = cleanSubtitle;
      }

      await setDoc(doc(db, 'wiki_banner', 'default'), payload);
      setBannerConfig({
        imageUrl: cleanImageUrl,
        title: cleanTitle,
        subtitle: cleanSubtitle,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'wiki_banner/default');
    }
  }, []);

  const serializeEvolutionEdge = (edge: Omit<WikiEvolutionEdge, 'id'> & { id?: string }) => {
    const cleanFrom = edge.fromUnitId.trim().replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 64);
    const cleanTo = edge.toUnitId.trim().replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 64);
    const edgeId = (edge.id?.trim() || buildEvolutionEdgeId(cleanFrom, cleanTo))
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .slice(0, 128);

    const cleanMaterials = (edge.materials ?? [])
      .map((m) => ({
        itemId: m.itemId.trim().slice(0, 64),
        quantity: Math.max(1, Math.min(999999, Math.floor(Number(m.quantity) || 1))),
      }))
      .filter((m) => m.itemId.length >= 1)
      .slice(0, 12);

    const cleanRequiredUnits = Array.from(
      new Set(
        (edge.requiredUnitIds ?? [])
          .map((id) => id.trim().slice(0, 64))
          .filter((id) => id.length >= 1 && id !== cleanFrom && id !== cleanTo),
      ),
    ).slice(0, 10);

    const payload: Record<string, unknown> = {
      id: edgeId,
      fromUnitId: cleanFrom,
      toUnitId: cleanTo,
      updatedAt: serverTimestamp(),
    };
    if (cleanMaterials.length > 0) payload.materials = cleanMaterials;
    if (cleanRequiredUnits.length > 0) payload.requiredUnitIds = cleanRequiredUnits;
    if (typeof edge.cost === 'number' && Number.isFinite(edge.cost) && edge.cost >= 0) {
      payload.cost = Math.min(1000000000, Math.floor(edge.cost));
    }
    if (edge.condition && edge.condition.trim()) {
      payload.condition = edge.condition.trim().slice(0, 160);
    }

    return { edgeId, cleanFrom, cleanTo, payload };
  };

  const saveEvolutionEdge = useCallback(
    async (edge: Omit<WikiEvolutionEdge, 'id'> & { id?: string }) => {
      const { edgeId, cleanFrom, cleanTo, payload } = serializeEvolutionEdge(edge);
      if (!cleanFrom || !cleanTo || cleanFrom === cleanTo) return;
      try {
        await setDoc(doc(db, 'wiki_evolutions', edgeId), payload);
        await fetchAll();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `wiki_evolutions/${edgeId}`);
      }
    },
    [fetchAll],
  );

  const saveEvolutionEdgesBatch = useCallback(
    async (edges: Array<Omit<WikiEvolutionEdge, 'id'> & { id?: string }>) => {
      const valid = edges
        .map((e) => serializeEvolutionEdge(e))
        .filter((item) => item.cleanFrom && item.cleanTo && item.cleanFrom !== item.cleanTo);
      if (valid.length === 0) return;
      try {
        for (let i = 0; i < valid.length; i += 400) {
          const batch = writeBatch(db);
          for (const item of valid.slice(i, i + 400)) {
            batch.set(doc(db, 'wiki_evolutions', item.edgeId), item.payload);
          }
          await batch.commit();
        }
        await fetchAll();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'wiki_evolutions_batch');
      }
    },
    [fetchAll],
  );

  const deleteEvolutionEdge = useCallback(
    async (edgeId: string) => {
      const cleanId = edgeId.trim();
      if (!cleanId) return;
      try {
        await deleteDoc(doc(db, 'wiki_evolutions', cleanId));
        await fetchAll();
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `wiki_evolutions/${cleanId}`);
      }
    },
    [fetchAll],
  );

  return {
    units,
    gear,
    items,
    codes,
    evolutionEdges: liveEvolutions,
    gearSlots,
    itemCategories,
    showWorldBossGear,
    tierRows,
    tierUnitOrder,
    bannerConfig,
    loading,
    isUsingLiveDb,
    isUsingLiveCodes: liveCodes.length > 0,
    missingRosterCount: missingRosterUnits.length,
    missingCodesCount: missingCodes.length,
    refresh: fetchAll,
    saveUnit,
    deleteUnit,
    saveGear,
    deleteGear,
    saveItem,
    deleteItem,
    saveCode,
    deleteCode,
    saveEvolutionEdge,
    saveEvolutionEdgesBatch,
    deleteEvolutionEdge,
    saveSubtabs,
    saveWorldBossGearVisibility,
    saveTierRows,
    swapTierUnits,
    moveUnitTierAndOrder,
    saveBannerConfig,
    seedExamplesToFirestore,
    syncGameDataToFirestore,
    syncRosterUnitsToFirestore,
    syncCodesToFirestore,
  };
}
