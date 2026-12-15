import { useCallback, useMemo, useState } from 'react';
import type { UnitEvolutionDraft } from '../lib/evolutionGraph';
import type { EvolutionMaterialRequirement } from '../types/wiki';

const STORAGE_KEY = 'pr_wiki_evo_drafts_v1';

function readStoredDrafts(): Record<string, UnitEvolutionDraft> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return parsed as Record<string, UnitEvolutionDraft>;
  } catch {
    return {};
  }
}

function writeStoredDrafts(next: Record<string, UnitEvolutionDraft>) {
  if (typeof window === 'undefined') return;
  try {
    if (Object.keys(next).length === 0) {
      window.localStorage.removeItem(STORAGE_KEY);
    } else {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignore storage quota errors in local preview mode
  }
}

function normalizeDraft(draft: UnitEvolutionDraft): UnitEvolutionDraft | null {
  const evolvesFrom = draft.evolvesFrom?.filter(Boolean) ?? [];
  const evolvesInto = draft.evolvesInto?.filter(Boolean) ?? [];
  const evolutionRequirements = draft.evolutionRequirements?.filter(Boolean) ?? [];

  if (
    evolvesFrom.length === 0 &&
    evolvesInto.length === 0 &&
    evolutionRequirements.length === 0
  ) {
    return null;
  }

  return {
    ...(evolvesFrom.length > 0 ? { evolvesFrom } : {}),
    ...(evolvesInto.length > 0 ? { evolvesInto } : {}),
    ...(evolutionRequirements.length > 0 ? { evolutionRequirements } : {}),
  };
}

export interface AddLocalEvolutionInput {
  fromUnitId: string;
  toUnitId: string;
  materials?: EvolutionMaterialRequirement[];
  requiredUnitIds?: string[];
  cost?: number;
  condition?: string;
}

/**
 * Local-only Admin sandbox store for testing Evolution chains in browser localStorage.
 * Intentionally performs zero Firebase / backend writes.
 */
export function useLocalEvolutionDrafts() {
  const [drafts, setDrafts] = useState<Record<string, UnitEvolutionDraft>>(() =>
    readStoredDrafts(),
  );

  const addLocalEvolutionEdge = useCallback((input: AddLocalEvolutionInput) => {
    const { fromUnitId, toUnitId, materials, requiredUnitIds, cost, condition } = input;
    if (!fromUnitId || !toUnitId || fromUnitId === toUnitId) return;

    setDrafts((prev) => {
      const next: Record<string, UnitEvolutionDraft> = { ...prev };
      const fromDraft: UnitEvolutionDraft = { ...(next[fromUnitId] ?? {}) };
      const toDraft: UnitEvolutionDraft = { ...(next[toUnitId] ?? {}) };

      const nextInto = new Set(fromDraft.evolvesInto ?? []);
      nextInto.add(toUnitId);
      fromDraft.evolvesInto = [...nextInto];

      const nextFrom = new Set(toDraft.evolvesFrom ?? []);
      nextFrom.add(fromUnitId);
      toDraft.evolvesFrom = [...nextFrom];

      const cleanMaterials = (materials ?? []).filter(
        (m) => m.itemId.trim().length > 0 && m.quantity > 0,
      );
      const cleanReqUnits = (requiredUnitIds ?? []).filter(
        (id) => Boolean(id) && id !== toUnitId && id !== fromUnitId,
      );
      const cleanCost =
        typeof cost === 'number' && Number.isFinite(cost) && cost > 0 ? cost : undefined;
      const cleanCondition = condition?.trim() || undefined;

      const filteredReqs = (fromDraft.evolutionRequirements ?? []).filter(
        (r) => r.targetUnitId !== toUnitId,
      );

      if (
        cleanMaterials.length > 0 ||
        cleanReqUnits.length > 0 ||
        cleanCost !== undefined ||
        cleanCondition !== undefined
      ) {
        filteredReqs.push({
          targetUnitId: toUnitId,
          ...(cleanMaterials.length > 0 ? { materials: cleanMaterials } : {}),
          ...(cleanReqUnits.length > 0 ? { requiredUnitIds: cleanReqUnits } : {}),
          ...(cleanCost !== undefined ? { cost: cleanCost } : {}),
          ...(cleanCondition !== undefined ? { condition: cleanCondition } : {}),
        });
      }

      fromDraft.evolutionRequirements = filteredReqs;

      const normalizedFrom = normalizeDraft(fromDraft);
      const normalizedTo = normalizeDraft(toDraft);

      if (normalizedFrom) next[fromUnitId] = normalizedFrom;
      else delete next[fromUnitId];

      if (normalizedTo) next[toUnitId] = normalizedTo;
      else delete next[toUnitId];

      writeStoredDrafts(next);
      return next;
    });
  }, []);

  const removeLocalEvolutionEdge = useCallback((fromUnitId: string, toUnitId: string) => {
    setDrafts((prev) => {
      const next: Record<string, UnitEvolutionDraft> = { ...prev };

      if (next[fromUnitId]) {
        const updatedFrom: UnitEvolutionDraft = {
          ...next[fromUnitId],
          evolvesInto: (next[fromUnitId].evolvesInto ?? []).filter((id) => id !== toUnitId),
          evolutionRequirements: (next[fromUnitId].evolutionRequirements ?? []).filter(
            (r) => r.targetUnitId !== toUnitId,
          ),
        };
        const normalized = normalizeDraft(updatedFrom);
        if (normalized) next[fromUnitId] = normalized;
        else delete next[fromUnitId];
      }

      if (next[toUnitId]) {
        const updatedTo: UnitEvolutionDraft = {
          ...next[toUnitId],
          evolvesFrom: (next[toUnitId].evolvesFrom ?? []).filter((id) => id !== fromUnitId),
        };
        const normalized = normalizeDraft(updatedTo);
        if (normalized) next[toUnitId] = normalized;
        else delete next[toUnitId];
      }

      writeStoredDrafts(next);
      return next;
    });
  }, []);

  const clearLocalDrafts = useCallback(() => {
    setDrafts({});
    writeStoredDrafts({});
  }, []);

  const draftEdgeCount = useMemo(() => {
    const keys = new Set<string>();
    for (const [fromId, draft] of Object.entries(drafts)) {
      for (const toId of draft.evolvesInto ?? []) {
        keys.add(`${fromId}->${toId}`);
      }
      for (const parentId of draft.evolvesFrom ?? []) {
        keys.add(`${parentId}->${fromId}`);
      }
    }
    return keys.size;
  }, [drafts]);

  return {
    drafts,
    draftEdgeCount,
    addLocalEvolutionEdge,
    removeLocalEvolutionEdge,
    clearLocalDrafts,
  };
}
