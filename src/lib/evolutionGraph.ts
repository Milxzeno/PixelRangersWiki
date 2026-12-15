import {
  buildEvolutionEdgeId,
  type EvolutionMaterialRequirement,
  type EvolutionRequirement,
  type WikiEvolutionEdge,
  type WikiUnit,
} from '../types/wiki';

export interface UnitEvolutionDraft {
  evolvesFrom?: string[];
  evolvesInto?: string[];
  evolutionRequirements?: EvolutionRequirement[];
}

export type EvolutionEdgeSource = 'data' | 'obtainment' | 'local-draft';

export interface EvolutionEdgeDetail {
  id?: string;
  fromUnitId: string;
  toUnitId: string;
  materials: EvolutionMaterialRequirement[];
  requiredUnitIds: string[];
  cost?: number;
  condition?: string;
  source: EvolutionEdgeSource;
}

export interface EvolutionNodeInfo {
  unit: WikiUnit;
  evolvesFrom: string[];
  evolvesInto: string[];
  hasEvolution: boolean;
  stage: number; // 0 = no evolution data, 1 = Base Form, 2+ = Stage N
  stageLabel: string;
  isFinalForm: boolean;
  rootIds: string[];
  chainId: string | null;
}

export interface EvolutionChain {
  id: string;
  rootIds: string[];
  unitIds: string[];
  edges: EvolutionEdgeDetail[];
  paths: string[][];
  maxStage: number;
}

export interface EvolutionGraph {
  unitMap: Map<string, WikiUnit>;
  nodes: Map<string, EvolutionNodeInfo>;
  edges: Map<string, EvolutionEdgeDetail>;
  chains: EvolutionChain[];
  unitsWithEvolution: WikiUnit[];
  stageOptions: number[];
}

export function edgeKey(fromUnitId: string, toUnitId: string): string {
  return `${fromUnitId}->${toUnitId}`;
}

export function formatStageLabel(stage: number): string {
  if (stage <= 0) return 'No Evolution Data';
  if (stage === 1) return 'Base Form';
  return `Stage ${stage}`;
}

function normalizeName(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function flattenLocalDraftsToEdges(
  drafts: Record<string, UnitEvolutionDraft>,
): WikiEvolutionEdge[] {
  const edgeMap = new Map<string, WikiEvolutionEdge>();

  const upsert = (
    fromUnitId: string,
    toUnitId: string,
    req?: Partial<Omit<EvolutionRequirement, 'targetUnitId'>>,
  ) => {
    const cleanFrom = fromUnitId.trim();
    const cleanTo = toUnitId.trim();
    if (!cleanFrom || !cleanTo || cleanFrom === cleanTo) return;
    const key = edgeKey(cleanFrom, cleanTo);
    const existing = edgeMap.get(key);
    const cleanMaterials = (req?.materials ?? []).filter(
      (m) => m.itemId.trim().length > 0 && m.quantity > 0,
    );
    const cleanReqUnits = (req?.requiredUnitIds ?? []).filter(
      (id) => Boolean(id) && id !== cleanTo && id !== cleanFrom,
    );
    const cleanCost =
      typeof req?.cost === 'number' && Number.isFinite(req.cost) && req.cost > 0
        ? req.cost
        : undefined;
    const cleanCondition = req?.condition?.trim() || undefined;

    if (!existing) {
      edgeMap.set(key, {
        id: buildEvolutionEdgeId(cleanFrom, cleanTo),
        fromUnitId: cleanFrom,
        toUnitId: cleanTo,
        ...(cleanMaterials.length > 0 ? { materials: cleanMaterials } : {}),
        ...(cleanReqUnits.length > 0 ? { requiredUnitIds: cleanReqUnits } : {}),
        ...(cleanCost !== undefined ? { cost: cleanCost } : {}),
        ...(cleanCondition !== undefined ? { condition: cleanCondition } : {}),
      });
      return;
    }

    edgeMap.set(key, {
      ...existing,
      ...(cleanMaterials.length > 0
        ? { materials: cleanMaterials }
        : existing.materials
          ? { materials: existing.materials }
          : {}),
      ...(cleanReqUnits.length > 0
        ? { requiredUnitIds: cleanReqUnits }
        : existing.requiredUnitIds
          ? { requiredUnitIds: existing.requiredUnitIds }
          : {}),
      ...(cleanCost !== undefined
        ? { cost: cleanCost }
        : existing.cost !== undefined
          ? { cost: existing.cost }
          : {}),
      ...(cleanCondition !== undefined
        ? { condition: cleanCondition }
        : existing.condition !== undefined
          ? { condition: existing.condition }
          : {}),
    });
  };

  for (const [unitId, draft] of Object.entries(drafts)) {
    for (const parentId of draft.evolvesFrom ?? []) {
      upsert(parentId, unitId);
    }
    for (const childId of draft.evolvesInto ?? []) {
      upsert(unitId, childId);
    }
    for (const req of draft.evolutionRequirements ?? []) {
      upsert(unitId, req.targetUnitId, req);
    }
  }

  return [...edgeMap.values()];
}

/**
 * Extracts an explicit parent unit reference ONLY when `obtainment` explicitly states
 * "อีโวจาก <Unit>" or "Evolved from <Unit>" / "Evolves from <Unit>" matching a real unit.
 */
function parseExplicitObtainmentParent(
  obtainment: string | undefined,
  sortedUnitsByNameLen: Array<{ unit: WikiUnit; normalized: string }>,
): string | null {
  if (!obtainment) return null;
  const trimmed = obtainment.trim();
  if (!trimmed) return null;

  const thaiMatch = trimmed.match(/อีโวจาก\s+(.+)/i);
  const enMatch = trimmed.match(/evolv(?:e|ed|es)\s+from\s+(.+)/i);
  const candidateRaw = (thaiMatch?.[1] ?? enMatch?.[1])?.trim();
  if (!candidateRaw) return null;

  const candidateNorm = normalizeName(candidateRaw);
  for (const entry of sortedUnitsByNameLen) {
    if (
      candidateNorm === entry.normalized ||
      candidateNorm.startsWith(`${entry.normalized} `) ||
      candidateNorm.startsWith(`${entry.normalized}(`) ||
      candidateNorm.startsWith(`${entry.normalized},`) ||
      candidateNorm.startsWith(`${entry.normalized}/`) ||
      candidateNorm.startsWith(`${entry.normalized}+`)
    ) {
      return entry.unit.id;
    }
  }
  return null;
}

export function buildEvolutionGraph(
  units: WikiUnit[],
  liveEvolutions: WikiEvolutionEdge[] = [],
  drafts: Record<string, UnitEvolutionDraft> = {},
): EvolutionGraph {
  const unitMap = new Map<string, WikiUnit>();
  const unitByNormalizedName = new Map<string, WikiUnit>();

  for (const unit of units) {
    unitMap.set(unit.id, unit);
    const norm = normalizeName(unit.name);
    if (norm && !unitByNormalizedName.has(norm)) {
      unitByNormalizedName.set(norm, unit);
    }
  }

  const sortedUnitsByNameLen = [...units]
    .map((unit) => ({ unit, normalized: normalizeName(unit.name) }))
    .filter((entry) => entry.normalized.length > 0)
    .sort((a, b) => b.normalized.length - a.normalized.length);

  const resolveUnitId = (rawRef: string): string | null => {
    const trimmed = rawRef.trim();
    if (!trimmed) return null;
    if (unitMap.has(trimmed)) return trimmed;
    const byName = unitByNormalizedName.get(normalizeName(trimmed));
    return byName ? byName.id : null;
  };

  const fromMap = new Map<string, Set<string>>();
  const intoMap = new Map<string, Set<string>>();
  const edges = new Map<string, EvolutionEdgeDetail>();

  for (const unit of units) {
    fromMap.set(unit.id, new Set());
    intoMap.set(unit.id, new Set());
  }

  const linkBidirectional = (
    fromRef: string,
    toRef: string,
    source: EvolutionEdgeSource,
    req?: Partial<Omit<EvolutionRequirement, 'targetUnitId'>> & { id?: string },
  ) => {
    const fromId = resolveUnitId(fromRef);
    const toId = resolveUnitId(toRef);
    if (!fromId || !toId || fromId === toId) return;

    intoMap.get(fromId)?.add(toId);
    fromMap.get(toId)?.add(fromId);

    const key = edgeKey(fromId, toId);
    const existing = edges.get(key);
    const cleanMaterials = (req?.materials ?? []).filter(
      (m) => m.itemId.trim().length > 0 && m.quantity > 0,
    );
    const cleanRequiredUnits = (req?.requiredUnitIds ?? [])
      .map(resolveUnitId)
      .filter((id): id is string => Boolean(id) && id !== toId);
    const cleanCost =
      typeof req?.cost === 'number' && Number.isFinite(req.cost) && req.cost > 0
        ? req.cost
        : undefined;
    const cleanCondition = req?.condition?.trim() || undefined;

    if (!existing) {
      edges.set(key, {
        ...(req?.id ? { id: req.id } : {}),
        fromUnitId: fromId,
        toUnitId: toId,
        materials: cleanMaterials,
        requiredUnitIds: cleanRequiredUnits,
        cost: cleanCost,
        condition: cleanCondition,
        source,
      });
      return;
    }

    const preferIncoming = source === 'local-draft' && existing.source !== 'local-draft';
    edges.set(key, {
      id: req?.id ?? existing.id,
      fromUnitId: fromId,
      toUnitId: toId,
      materials:
        cleanMaterials.length > 0 && (preferIncoming || existing.materials.length === 0)
          ? cleanMaterials
          : existing.materials,
      requiredUnitIds:
        cleanRequiredUnits.length > 0 &&
        (preferIncoming || existing.requiredUnitIds.length === 0)
          ? cleanRequiredUnits
          : existing.requiredUnitIds,
      cost:
        cleanCost !== undefined && (preferIncoming || existing.cost === undefined)
          ? cleanCost
          : existing.cost,
      condition:
        cleanCondition !== undefined &&
        (preferIncoming || existing.condition === undefined)
          ? cleanCondition
          : existing.condition,
      source:
        existing.source === 'local-draft' || source === 'local-draft'
          ? 'local-draft'
          : existing.source,
    });
  };

  // 1. Live Firestore wiki_evolutions records
  for (const evo of liveEvolutions) {
    linkBidirectional(evo.fromUnitId, evo.toUnitId, 'data', {
      id: evo.id,
      materials: evo.materials,
      requiredUnitIds: evo.requiredUnitIds,
      cost: evo.cost,
      condition: evo.condition,
    });
  }

  // 2. Unit document fields + explicit obtainment links
  for (const unit of units) {
    if (Array.isArray(unit.evolvesFrom)) {
      for (const parentRef of unit.evolvesFrom) {
        linkBidirectional(parentRef, unit.id, 'data');
      }
    }

    if (Array.isArray(unit.evolvesInto)) {
      for (const childRef of unit.evolvesInto) {
        linkBidirectional(unit.id, childRef, 'data');
      }
    }

    if (Array.isArray(unit.evolutionRequirements)) {
      for (const req of unit.evolutionRequirements) {
        linkBidirectional(unit.id, req.targetUnitId, 'data', req);
      }
    }

    const parsedParentId = parseExplicitObtainmentParent(
      unit.obtainment,
      sortedUnitsByNameLen,
    );
    if (parsedParentId && parsedParentId !== unit.id) {
      linkBidirectional(parsedParentId, unit.id, 'obtainment');
    }
  }

  // 3. Any pending local drafts (auto-synced when Admin signs in)
  for (const [unitId, draft] of Object.entries(drafts)) {
    if (!unitMap.has(unitId)) continue;
    if (Array.isArray(draft.evolvesFrom)) {
      for (const parentRef of draft.evolvesFrom) {
        linkBidirectional(parentRef, unitId, 'local-draft');
      }
    }
    if (Array.isArray(draft.evolvesInto)) {
      for (const childRef of draft.evolvesInto) {
        linkBidirectional(unitId, childRef, 'local-draft');
      }
    }
    if (Array.isArray(draft.evolutionRequirements)) {
      for (const req of draft.evolutionRequirements) {
        linkBidirectional(unitId, req.targetUnitId, 'local-draft', req);
      }
    }
  }

  // 4. Connected Components (Evolution Chains) & Cycle-safe Stage Calculation
  const visitedComponent = new Set<string>();
  const chains: EvolutionChain[] = [];
  const unitStageMap = new Map<string, number>();
  const unitRootsMap = new Map<string, string[]>();
  const unitChainIdMap = new Map<string, string>();

  const sortIdsByUnitName = (ids: Iterable<string>): string[] =>
    [...ids].sort((a, b) =>
      (unitMap.get(a)?.name ?? a).localeCompare(unitMap.get(b)?.name ?? b),
    );

  for (const unit of units) {
    const hasLinks =
      (fromMap.get(unit.id)?.size ?? 0) > 0 || (intoMap.get(unit.id)?.size ?? 0) > 0;
    if (!hasLinks || visitedComponent.has(unit.id)) continue;

    const componentSet = new Set<string>();
    const queue = [unit.id];
    visitedComponent.add(unit.id);

    while (queue.length > 0) {
      const current = queue.shift()!;
      componentSet.add(current);
      const neighbors = [
        ...(fromMap.get(current) ?? []),
        ...(intoMap.get(current) ?? []),
      ];
      for (const n of neighbors) {
        if (!visitedComponent.has(n)) {
          visitedComponent.add(n);
          queue.push(n);
        }
      }
    }

    const componentIds = sortIdsByUnitName(componentSet);
    let rootIds = componentIds.filter((id) => (fromMap.get(id)?.size ?? 0) === 0);
    if (rootIds.length === 0) {
      rootIds = [componentIds[0]];
    }

    const stageById = new Map<string, number>();
    const bfsQueue: Array<{ id: string; stage: number; pathSet: Set<string> }> = rootIds.map(
      (id) => ({
        id,
        stage: 1,
        pathSet: new Set([id]),
      }),
    );

    for (const rootId of rootIds) {
      stageById.set(rootId, 1);
    }

    while (bfsQueue.length > 0) {
      const curr = bfsQueue.shift()!;
      const children = sortIdsByUnitName(intoMap.get(curr.id) ?? []);
      for (const childId of children) {
        if (curr.pathSet.has(childId)) continue;
        const nextStage = curr.stage + 1;
        const prevStage = stageById.get(childId) ?? 0;
        if (nextStage > prevStage && nextStage <= componentIds.length) {
          stageById.set(childId, nextStage);
          const nextPathSet = new Set(curr.pathSet);
          nextPathSet.add(childId);
          bfsQueue.push({ id: childId, stage: nextStage, pathSet: nextPathSet });
        }
      }
    }

    for (const id of componentIds) {
      if (!stageById.has(id)) stageById.set(id, 1);
    }

    const paths: string[][] = [];
    const MAX_PATHS = 120;
    const walkPaths = (currentId: string, currentPath: string[]) => {
      if (paths.length >= MAX_PATHS) return;
      const children = sortIdsByUnitName(intoMap.get(currentId) ?? []).filter(
        (cid) => !currentPath.includes(cid),
      );
      if (children.length === 0) {
        paths.push(currentPath);
        return;
      }
      for (const childId of children) {
        walkPaths(childId, [...currentPath, childId]);
      }
    };

    for (const rootId of rootIds) {
      walkPaths(rootId, [rootId]);
    }

    const chainEdges: EvolutionEdgeDetail[] = [];
    for (const fromId of componentIds) {
      for (const toId of sortIdsByUnitName(intoMap.get(fromId) ?? [])) {
        const detail = edges.get(edgeKey(fromId, toId));
        if (detail) chainEdges.push(detail);
      }
    }

    const chainId = `chain_${rootIds.join('__')}`;
    const maxStage = Math.max(1, ...componentIds.map((id) => stageById.get(id) ?? 1));

    for (const id of componentIds) {
      unitStageMap.set(id, stageById.get(id) ?? 1);
      unitRootsMap.set(id, rootIds);
      unitChainIdMap.set(id, chainId);
    }

    chains.push({
      id: chainId,
      rootIds,
      unitIds: componentIds,
      edges: chainEdges,
      paths,
      maxStage,
    });
  }

  chains.sort((a, b) => {
    const nameA = unitMap.get(a.rootIds[0])?.name ?? a.id;
    const nameB = unitMap.get(b.rootIds[0])?.name ?? b.id;
    return nameA.localeCompare(nameB);
  });

  const nodes = new Map<string, EvolutionNodeInfo>();
  const unitsWithEvolution: WikiUnit[] = [];
  const stageSet = new Set<number>();

  for (const unit of units) {
    const evolvesFrom = sortIdsByUnitName(fromMap.get(unit.id) ?? []);
    const evolvesInto = sortIdsByUnitName(intoMap.get(unit.id) ?? []);
    const hasEvolution = evolvesFrom.length > 0 || evolvesInto.length > 0;
    const stage = hasEvolution ? unitStageMap.get(unit.id) ?? 1 : 0;
    if (stage > 0) stageSet.add(stage);

    if (hasEvolution) {
      unitsWithEvolution.push(unit);
    }

    nodes.set(unit.id, {
      unit,
      evolvesFrom,
      evolvesInto,
      hasEvolution,
      stage,
      stageLabel: formatStageLabel(stage),
      isFinalForm: hasEvolution && evolvesInto.length === 0,
      rootIds: unitRootsMap.get(unit.id) ?? [],
      chainId: unitChainIdMap.get(unit.id) ?? null,
    });
  }

  return {
    unitMap,
    nodes,
    edges,
    chains,
    unitsWithEvolution,
    stageOptions: [...stageSet].sort((a, b) => a - b),
  };
}
