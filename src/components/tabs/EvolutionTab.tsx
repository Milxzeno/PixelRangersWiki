import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Coins,
  ExternalLink,
  Filter,
  GitBranch,
  Layers,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  edgeKey,
  type EvolutionEdgeDetail,
  type EvolutionGraph,
} from '../../lib/evolutionGraph';
import {
  getTierBadgeStyle,
  RARITY_RING_COLOR,
  RARITY_TEXT_COLOR,
} from '../../lib/rarityStyles';
import {
  buildEvolutionEdgeId,
  type EvolutionMaterialRequirement,
  type Rarity,
  type TierRowConfig,
  type WikiEvolutionEdge,
  type WikiItem,
  type WikiUnit,
} from '../../types/wiki';
import { AssetArtwork } from '../AssetArtwork';
import { EvolutionTreeFlow } from '../evolution/EvolutionTreeFlow';

interface EvolutionTabProps {
  units: WikiUnit[];
  items: WikiItem[];
  tierRows: TierRowConfig[];
  graph: EvolutionGraph;
  selectedUnitId: string | null;
  liveEvolutionCount: number;
  pendingLocalDraftCount: number;
  syncingDrafts: boolean;
  syncNotice: string | null;
  syncError: string | null;
  onSelectUnitId: (unitId: string | null) => void;
  onInspectUnit: (unit: WikiUnit) => void;
  onSaveEvolutionEdge: (edge: Omit<WikiEvolutionEdge, 'id'> & { id?: string }) => Promise<void>;
  onDeleteEvolutionEdge: (edgeId: string) => Promise<void>;
  onSyncLocalDraftsToFirebase: () => Promise<void>;
  onRemoveLocalEdge: (fromUnitId: string, toUnitId: string) => void;
}

const RARITY_OPTIONS: Array<'All' | Rarity> = [
  'All',
  'Exclusive',
  'Secret',
  'Mythic',
  'Legendary',
  'Epic',
  'Rare',
  'Common',
];

export function EvolutionTab({
  units,
  items,
  tierRows,
  graph,
  selectedUnitId,
  liveEvolutionCount,
  pendingLocalDraftCount,
  syncingDrafts,
  syncNotice,
  syncError,
  onSelectUnitId,
  onInspectUnit,
  onSaveEvolutionEdge,
  onDeleteEvolutionEdge,
  onSyncLocalDraftsToFirebase,
  onRemoveLocalEdge,
}: EvolutionTabProps) {
  const { isAdmin } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [stageFilter, setStageFilter] = useState<string>('All');
  const [rarityFilter, setRarityFilter] = useState<'All' | Rarity>('All');
  const [tierFilter, setTierFilter] = useState<string>('All');
  const [onlyWithEvolutions, setOnlyWithEvolutions] = useState(false);
  const [showAllPathsView, setShowAllPathsView] = useState(false);

  // Admin Firebase Evolution Link Editor
  const [builderOpen, setBuilderOpen] = useState(false);
  const [savingEdge, setSavingEdge] = useState(false);
  const [editorError, setEditorError] = useState<string | null>(null);
  const [fromUnitId, setFromUnitId] = useState('');
  const [toUnitId, setToUnitId] = useState('');
  const [draftCost, setDraftCost] = useState('');
  const [draftCondition, setDraftCondition] = useState('');
  const [draftReqUnitId, setDraftReqUnitId] = useState('');
  const [draftMaterials, setDraftMaterials] = useState<EvolutionMaterialRequirement[]>([]);
  const [pickerItemId, setPickerItemId] = useState('');
  const [pickerQty, setPickerQty] = useState('1');

  const itemMap = useMemo(() => new Map(items.map((item) => [item.id, item])), [items]);

  const tierOptions = useMemo(() => {
    const set = new Set<string>(tierRows.map((row) => row.label));
    for (const unit of units) {
      if (unit.tier?.trim()) set.add(unit.tier.trim());
    }
    return ['All', ...set];
  }, [tierRows, units]);

  const sortedUnits = useMemo(
    () => [...units].sort((a, b) => a.name.localeCompare(b.name)),
    [units],
  );

  // Ensure a valid initial selection if none is set
  useEffect(() => {
    if (selectedUnitId && graph.unitMap.has(selectedUnitId)) return;
    const defaultUnit = graph.unitsWithEvolution[0] ?? sortedUnits[0];
    if (defaultUnit) {
      onSelectUnitId(defaultUnit.id);
    }
  }, [selectedUnitId, graph, sortedUnits, onSelectUnitId]);

  const filteredUnits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sortedUnits.filter((unit) => {
      const node = graph.nodes.get(unit.id);
      if (!node) return false;

      if (q) {
        const hay = `${unit.name} ${unit.title} ${unit.id}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      if (onlyWithEvolutions && !node.hasEvolution) return false;
      if (rarityFilter !== 'All' && unit.rarity !== rarityFilter) return false;
      if (tierFilter !== 'All' && unit.tier.toLowerCase() !== tierFilter.toLowerCase()) {
        return false;
      }

      if (stageFilter !== 'All') {
        if (stageFilter === 'none' && node.stage !== 0) return false;
        if (stageFilter === '3+' && node.stage < 3) return false;
        if (stageFilter !== 'none' && stageFilter !== '3+') {
          const targetStage = Number(stageFilter);
          if (node.stage !== targetStage) return false;
        }
      }

      return true;
    });
  }, [sortedUnits, graph, searchQuery, onlyWithEvolutions, rarityFilter, tierFilter, stageFilter]);

  const filteredChains = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return graph.chains.filter((chain) =>
      chain.unitIds.some((uid) => {
        const unit = graph.unitMap.get(uid);
        const node = graph.nodes.get(uid);
        if (!unit || !node) return false;
        if (q && !`${unit.name} ${unit.title}`.toLowerCase().includes(q)) return false;
        if (rarityFilter !== 'All' && unit.rarity !== rarityFilter) return false;
        if (tierFilter !== 'All' && unit.tier.toLowerCase() !== tierFilter.toLowerCase()) {
          return false;
        }
        if (stageFilter === 'none') return false;
        if (stageFilter === '3+' && node.stage < 3) return false;
        if (stageFilter !== 'All' && stageFilter !== '3+') {
          if (node.stage !== Number(stageFilter)) return false;
        }
        return true;
      }),
    );
  }, [graph, searchQuery, rarityFilter, tierFilter, stageFilter]);

  const selectedNode = selectedUnitId ? graph.nodes.get(selectedUnitId) ?? null : null;
  const selectedChain = useMemo(() => {
    if (!selectedNode?.chainId) return null;
    return graph.chains.find((c) => c.id === selectedNode.chainId) ?? null;
  }, [graph.chains, selectedNode]);

  const incomingEdges: EvolutionEdgeDetail[] = useMemo(() => {
    if (!selectedNode) return [];
    return selectedNode.evolvesFrom
      .map((fromId) => graph.edges.get(edgeKey(fromId, selectedNode.unit.id)))
      .filter((edge): edge is EvolutionEdgeDetail => Boolean(edge));
  }, [selectedNode, graph.edges]);

  const outgoingEdges: EvolutionEdgeDetail[] = useMemo(() => {
    if (!selectedNode) return [];
    return selectedNode.evolvesInto
      .map((toId) => graph.edges.get(edgeKey(selectedNode.unit.id, toId)))
      .filter((edge): edge is EvolutionEdgeDetail => Boolean(edge));
  }, [selectedNode, graph.edges]);

  const handleAddMaterialRow = () => {
    if (!pickerItemId) return;
    const qty = Math.max(1, Math.floor(Number(pickerQty) || 1));
    setDraftMaterials((prev) => {
      const existing = prev.find((m) => m.itemId === pickerItemId);
      if (existing) {
        return prev.map((m) =>
          m.itemId === pickerItemId ? { ...m, quantity: m.quantity + qty } : m,
        );
      }
      return [...prev, { itemId: pickerItemId, quantity: qty }];
    });
    setPickerQty('1');
  };

  const handleSaveLinkToFirebase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || !fromUnitId || !toUnitId || fromUnitId === toUnitId) return;
    setSavingEdge(true);
    setEditorError(null);
    try {
      const parsedCost = Number(draftCost);
      await onSaveEvolutionEdge({
        id: buildEvolutionEdgeId(fromUnitId, toUnitId),
        fromUnitId,
        toUnitId,
        materials: draftMaterials,
        requiredUnitIds: draftReqUnitId ? [draftReqUnitId] : [],
        cost: Number.isFinite(parsedCost) && parsedCost > 0 ? parsedCost : undefined,
        condition: draftCondition.trim() || undefined,
      });
      onSelectUnitId(fromUnitId);
      setToUnitId('');
      setDraftCost('');
      setDraftCondition('');
      setDraftReqUnitId('');
      setDraftMaterials([]);
    } catch (error) {
      setEditorError(
        error instanceof Error
          ? error.message
          : 'Failed to save Evolution link to Firebase.',
      );
    } finally {
      setSavingEdge(false);
    }
  };

  const handleDeleteEdge = async (edge: EvolutionEdgeDetail) => {
    if (!isAdmin) return;
    setEditorError(null);
    try {
      if (edge.source === 'local-draft') {
        onRemoveLocalEdge(edge.fromUnitId, edge.toUnitId);
        return;
      }
      const targetId = edge.id ?? buildEvolutionEdgeId(edge.fromUnitId, edge.toUnitId);
      await onDeleteEvolutionEdge(targetId);
    } catch (error) {
      setEditorError(
        error instanceof Error
          ? error.message
          : 'Failed to remove Evolution link from Firebase.',
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="bg-[var(--pr-card)] border border-[var(--pr-border)] rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#A78BFA]">
              <GitBranch className="w-4 h-4 text-[#3B82F6]" />
              <span>Unit Evolution Chains &amp; Requirements</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold font-display text-[var(--pr-text)]">
              Evolution (EVO) Database
            </h1>
            <p className="text-xs sm:text-sm text-[var(--pr-muted)]">
              Explore unit evolution paths, branching evolutions, required materials, and progression trees.
            </p>
          </div>

          {isAdmin && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {pendingLocalDraftCount > 0 && (
                <button
                  type="button"
                  disabled={syncingDrafts}
                  onClick={() => void onSyncLocalDraftsToFirebase()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 disabled:opacity-50 transition-colors"
                >
                  <Upload className="w-3.5 h-3.5" />
                  {syncingDrafts
                    ? 'กำลังบันทึกลง Firebase...'
                    : `Save Local Drafts to Firebase (${pendingLocalDraftCount})`}
                </button>
              )}

              <button
                type="button"
                onClick={() => setBuilderOpen((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border transition-colors ${
                  builderOpen
                    ? 'bg-[#3B82F6] border-[#3B82F6] text-white'
                    : 'bg-[var(--pr-secondary)] border-[var(--pr-border)] text-[var(--pr-text)] hover:border-[#3B82F6]/60'
                }`}
              >
                <Plus className="w-3.5 h-3.5" />
                {builderOpen ? 'Close Evolution Editor' : 'Add Evolution Link'}
              </button>
            </div>
          )}
        </div>

        {isAdmin && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[var(--pr-secondary)]/80 border border-[var(--pr-border)] text-xs">
            <span className="text-[var(--pr-muted)]">
              สถานะ Firebase (สำหรับ User ปกติ):{' '}
              <strong className={liveEvolutionCount > 0 ? 'text-emerald-400' : 'text-amber-300'}>
                {liveEvolutionCount > 0
                  ? `บันทึกแล้ว ${liveEvolutionCount} ลิงก์ (ทุกคนเห็นได้)`
                  : 'ยังไม่มีข้อมูล Evolution บน Firebase (0 ลิงก์)'}
              </strong>
            </span>
            {liveEvolutionCount === 0 && pendingLocalDraftCount === 0 && (
              <span className="text-[11px] text-[var(--pr-muted)]">
                หากเคยเชื่อมไว้ในเบราว์เซอร์/ลิงก์อื่น ให้เปิดลิงก์นั้นด้วยบัญชีแอดมินเพื่ออัปโหลด หรือกด Add Evolution Link
              </span>
            )}
          </div>
        )}

        {syncNotice && isAdmin && (
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" />
            <span>{syncNotice}</span>
          </div>
        )}

        {(syncError || editorError) && isAdmin && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
            {syncError || editorError}
          </div>
        )}

        {/* Admin-Only Live Firebase Evolution Link Editor */}
        {isAdmin && builderOpen && (
          <form
            onSubmit={(e) => void handleSaveLinkToFirebase(e)}
            className="pt-4 border-t border-[var(--pr-border)] grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 bg-[var(--pr-sidebar)]/60 rounded-xl p-4"
          >
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-[var(--pr-muted)]">
                Base / From Unit
              </label>
              <select
                value={fromUnitId}
                onChange={(e) => setFromUnitId(e.target.value)}
                required
                className="w-full px-3 py-2 text-xs bg-[var(--pr-secondary)] border border-[var(--pr-border)] rounded-xl text-[var(--pr-text)]"
              >
                <option value="">Select source unit...</option>
                {sortedUnits.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.rarity})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-[var(--pr-muted)]">
                Evolves Into Unit
              </label>
              <select
                value={toUnitId}
                onChange={(e) => setToUnitId(e.target.value)}
                required
                className="w-full px-3 py-2 text-xs bg-[var(--pr-secondary)] border border-[var(--pr-border)] rounded-xl text-[var(--pr-text)]"
              >
                <option value="">Select target unit...</option>
                {sortedUnits
                  .filter((u) => u.id !== fromUnitId)
                  .map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.rarity})
                    </option>
                  ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-[var(--pr-muted)]">
                Co-Required Unit (Optional · Many-to-One)
              </label>
              <select
                value={draftReqUnitId}
                onChange={(e) => setDraftReqUnitId(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-[var(--pr-secondary)] border border-[var(--pr-border)] rounded-xl text-[var(--pr-text)]"
              >
                <option value="">None</option>
                {sortedUnits
                  .filter((u) => u.id !== fromUnitId && u.id !== toUnitId)
                  .map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-[var(--pr-muted)]">
                Evolution Cost (Optional)
              </label>
              <input
                type="number"
                min={0}
                value={draftCost}
                onChange={(e) => setDraftCost(e.target.value)}
                placeholder="e.g. 50000"
                className="w-full px-3 py-2 text-xs bg-[var(--pr-secondary)] border border-[var(--pr-border)] rounded-xl text-[var(--pr-text)]"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-[var(--pr-muted)]">
                Condition Note (Optional)
              </label>
              <input
                type="text"
                maxLength={160}
                value={draftCondition}
                onChange={(e) => setDraftCondition(e.target.value)}
                placeholder="e.g. Level 50 + Quest"
                className="w-full px-3 py-2 text-xs bg-[var(--pr-secondary)] border border-[var(--pr-border)] rounded-xl text-[var(--pr-text)]"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-[var(--pr-muted)]">
                Add Material (Optional)
              </label>
              <div className="flex gap-1.5">
                <select
                  value={pickerItemId}
                  onChange={(e) => setPickerItemId(e.target.value)}
                  className="flex-1 min-w-0 px-2.5 py-2 text-xs bg-[var(--pr-secondary)] border border-[var(--pr-border)] rounded-xl text-[var(--pr-text)]"
                >
                  <option value="">Select item...</option>
                  {items.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  value={pickerQty}
                  onChange={(e) => setPickerQty(e.target.value)}
                  className="w-16 px-2 py-2 text-xs bg-[var(--pr-secondary)] border border-[var(--pr-border)] rounded-xl text-[var(--pr-text)] text-center"
                />
                <button
                  type="button"
                  onClick={handleAddMaterialRow}
                  className="px-2.5 py-2 text-xs font-semibold rounded-xl bg-[var(--pr-card)] hover:bg-[#3B82F6] border border-[var(--pr-border)] text-[var(--pr-text)] hover:text-white transition-colors"
                >
                  +
                </button>
              </div>
            </div>

            {draftMaterials.length > 0 && (
              <div className="md:col-span-2 lg:col-span-3 flex flex-wrap gap-1.5">
                {draftMaterials.map((m) => (
                  <span
                    key={m.itemId}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--pr-card)] border border-[var(--pr-border)] text-xs text-[var(--pr-text)]"
                  >
                    {itemMap.get(m.itemId)?.name ?? m.itemId} x{m.quantity}
                    <button
                      type="button"
                      onClick={() =>
                        setDraftMaterials((prev) => prev.filter((x) => x.itemId !== m.itemId))
                      }
                      className="text-rose-400 hover:text-rose-300"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}

            <div className="md:col-span-2 lg:col-span-3 flex items-center justify-between gap-2 pt-1">
              <span className="text-[11px] text-[var(--pr-muted)]">
                Saves directly to Firebase Firestore for all players.
              </span>
              <button
                type="submit"
                disabled={savingEdge || !fromUnitId || !toUnitId || fromUnitId === toUnitId}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-[#8B5CF6] hover:bg-[#7C3AED] disabled:opacity-45 text-white transition-colors"
              >
                {savingEdge ? 'Saving to Firebase...' : 'Save Evolution Link'}
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Search and Filtering Bar */}
      <section className="bg-[var(--pr-card)] border border-[var(--pr-border)] rounded-2xl p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[var(--pr-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Units by name..."
              className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-[var(--pr-secondary)] border border-[var(--pr-border)] rounded-xl text-[var(--pr-text)] placeholder:text-[var(--pr-muted)] focus:outline-none focus:border-[#3B82F6]"
            />
          </div>

          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
            aria-label="Filter by evolution stage"
            className="px-3 py-2 text-xs sm:text-sm bg-[var(--pr-secondary)] border border-[var(--pr-border)] rounded-xl text-[var(--pr-text)]"
          >
            <option value="All">Stage: All</option>
            <option value="1">Stage: Base Form</option>
            <option value="2">Stage: Stage 2</option>
            <option value="3+">Stage: Stage 3+</option>
            <option value="none">No Evolution Data</option>
          </select>

          <select
            value={rarityFilter}
            onChange={(e) => setRarityFilter(e.target.value as 'All' | Rarity)}
            aria-label="Filter by rarity"
            className="px-3 py-2 text-xs sm:text-sm bg-[var(--pr-secondary)] border border-[var(--pr-border)] rounded-xl text-[var(--pr-text)]"
          >
            {RARITY_OPTIONS.map((r) => (
              <option key={r} value={r}>
                {r === 'All' ? 'Rarity: All' : r}
              </option>
            ))}
          </select>

          <select
            value={tierFilter}
            onChange={(e) => setTierFilter(e.target.value)}
            aria-label="Filter by tier"
            className="px-3 py-2 text-xs sm:text-sm bg-[var(--pr-secondary)] border border-[var(--pr-border)] rounded-xl text-[var(--pr-text)]"
          >
            {tierOptions.map((tier) => (
              <option key={tier} value={tier}>
                {tier === 'All' ? 'Tier: All' : `Tier ${tier}`}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-[var(--pr-text)] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={onlyWithEvolutions}
                onChange={(e) => setOnlyWithEvolutions(e.target.checked)}
                className="rounded border-[var(--pr-border)] accent-[#3B82F6]"
              />
              <Filter className="w-3.5 h-3.5 text-[#60A5FA]" />
              <span>Only Units with Available Evolutions</span>
            </label>
          </div>

          <div className="inline-flex rounded-xl bg-[var(--pr-secondary)] border border-[var(--pr-border)] p-1">
            <button
              type="button"
              onClick={() => setShowAllPathsView(false)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                !showAllPathsView
                  ? 'bg-[#3B82F6] text-white'
                  : 'text-[var(--pr-muted)] hover:text-[var(--pr-text)]'
              }`}
            >
              Selected Unit Explorer
            </button>
            <button
              type="button"
              onClick={() => setShowAllPathsView(true)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                showAllPathsView
                  ? 'bg-[#8B5CF6] text-white'
                  : 'text-[var(--pr-muted)] hover:text-[var(--pr-text)]'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              All Evolution Paths ({filteredChains.length})
            </button>
          </div>
        </div>
      </section>

      {showAllPathsView ? (
        <section className="space-y-4">
          {filteredChains.length === 0 ? (
            <div className="bg-[var(--pr-card)] border border-[var(--pr-border)] rounded-2xl p-10 text-center space-y-2">
              <GitBranch className="w-9 h-9 text-[var(--pr-muted)] mx-auto opacity-70" />
              <p className="text-base font-bold font-display text-[var(--pr-text)]">
                No Evolution Data Available
              </p>
              <p className="text-xs text-[var(--pr-muted)] max-w-md mx-auto">
                No evolution chains match your current filters.
              </p>
            </div>
          ) : (
            filteredChains.map((chain) => (
              <EvolutionTreeFlow
                key={chain.id}
                chain={chain}
                graph={graph}
                selectedUnitId={selectedUnitId}
                tierRows={tierRows}
                itemMap={itemMap}
                onSelectUnit={(uid) => {
                  onSelectUnitId(uid);
                  setShowAllPathsView(false);
                }}
                onInspectUnit={onInspectUnit}
              />
            ))
          )}
        </section>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Unit Directory */}
          <aside className="lg:col-span-4 bg-[var(--pr-card)] border border-[var(--pr-border)] rounded-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--pr-border)] bg-[var(--pr-sidebar)] flex items-center justify-between">
              <span className="text-xs font-bold font-display text-[var(--pr-text)]">
                Units ({filteredUnits.length})
              </span>
              <span className="text-[11px] font-mono text-[var(--pr-muted)]">
                {graph.unitsWithEvolution.length} EVO linked
              </span>
            </div>

            <div className="max-h-[620px] overflow-y-auto divide-y divide-[var(--pr-border)]/60">
              {filteredUnits.length === 0 ? (
                <div className="p-6 text-center text-xs text-[var(--pr-muted)]">
                  No Evolution Data Available
                </div>
              ) : (
                filteredUnits.map((unit) => {
                  const node = graph.nodes.get(unit.id);
                  const isActive = unit.id === selectedUnitId;
                  const tierBadge = getTierBadgeStyle(unit.tier, tierRows);
                  return (
                    <button
                      key={unit.id}
                      type="button"
                      onClick={() => onSelectUnitId(unit.id)}
                      className={`w-full px-3.5 py-2.5 flex items-center gap-3 text-left transition-colors ${
                        isActive
                          ? 'bg-[#3B82F6]/15 border-l-2 border-l-[#3B82F6]'
                          : 'hover:bg-[var(--pr-secondary)]/70'
                      }`}
                    >
                      <AssetArtwork
                        imageUrl={unit.imageUrl}
                        svgKey={unit.svgKey}
                        alt={unit.name}
                        rarity={unit.rarity}
                        className={`w-11 h-11 rounded-xl border ${RARITY_RING_COLOR[unit.rarity] ?? 'border-slate-500/45'} shrink-0`}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <p className="text-xs sm:text-sm font-bold text-[var(--pr-text)] truncate">
                            {unit.name}
                          </p>
                          <span
                            className={`px-1.5 py-0.5 rounded border text-[10px] font-mono font-semibold shrink-0 ${tierBadge.bg} ${tierBadge.text} ${tierBadge.border}`}
                          >
                            {unit.tier}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 mt-0.5 text-[11px]">
                          <span className={RARITY_TEXT_COLOR[unit.rarity] ?? 'text-slate-300'}>
                            {unit.rarity}
                          </span>
                          <span
                            className={`truncate ${
                              node?.hasEvolution ? 'text-[#60A5FA]' : 'text-[var(--pr-muted)]'
                            }`}
                          >
                            {node?.stageLabel ?? 'No Evolution Data'}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* Right Evolution Tree & Detailed Unit Evolution Info */}
          <div className="lg:col-span-8 space-y-5 min-w-0">
            <EvolutionTreeFlow
              chain={selectedChain}
              graph={graph}
              selectedUnitId={selectedUnitId}
              tierRows={tierRows}
              itemMap={itemMap}
              onSelectUnit={(uid) => onSelectUnitId(uid)}
              onInspectUnit={onInspectUnit}
            />

            {selectedNode && (
              <section className="bg-[var(--pr-card)] border border-[var(--pr-border)] rounded-2xl p-4 sm:p-5 space-y-5">
                {/* Current Unit Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--pr-border)]">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <AssetArtwork
                      imageUrl={selectedNode.unit.imageUrl}
                      svgKey={selectedNode.unit.svgKey}
                      alt={selectedNode.unit.name}
                      rarity={selectedNode.unit.rarity}
                      className={`w-16 h-16 rounded-2xl border ${RARITY_RING_COLOR[selectedNode.unit.rarity] ?? 'border-slate-500/45'} shrink-0`}
                    />
                    <div className="min-w-0 space-y-1">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#60A5FA]">
                        Current Unit · {selectedNode.stageLabel}
                      </p>
                      <h2 className="text-lg sm:text-xl font-bold font-display text-[var(--pr-text)] truncate">
                        {selectedNode.unit.name}
                      </h2>
                      <p className="text-xs text-[var(--pr-muted)]">
                        {selectedNode.unit.rarity} · {selectedNode.unit.element} · Tier {selectedNode.unit.tier}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onInspectUnit(selectedNode.unit)}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-[var(--pr-secondary)] hover:bg-[#3B82F6] text-[var(--pr-text)] hover:text-white border border-[var(--pr-border)] hover:border-transparent transition-colors shrink-0"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Open Full Unit Info
                  </button>
                </div>

                {!selectedNode.hasEvolution ? (
                  <div className="bg-[var(--pr-secondary)]/60 border border-[var(--pr-border)] rounded-xl p-5 text-center space-y-1">
                    <p className="text-sm font-semibold text-[var(--pr-text)]">
                      No Evolution Data Available
                    </p>
                    <p className="text-xs text-[var(--pr-muted)]">
                      No Previous Evolution, Available Evolutions, Required Materials, or Cost have been assigned to {selectedNode.unit.name}.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Evolved From (Previous Evolution) */}
                    <div className="bg-[var(--pr-secondary)]/65 border border-[var(--pr-border)] rounded-xl p-4 space-y-3">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[#A78BFA]">
                        Previous Evolution (Evolved From)
                      </h3>

                      {incomingEdges.length === 0 ? (
                        <p className="text-xs text-[var(--pr-muted)]">
                          Base Form — No previous evolution
                        </p>
                      ) : (
                        <div className="space-y-2.5">
                          {incomingEdges.map((edge) => {
                            const parentUnit = graph.unitMap.get(edge.fromUnitId);
                            if (!parentUnit) return null;
                            const canDelete =
                              isAdmin &&
                              (edge.source === 'local-draft' || Boolean(edge.id));
                            return (
                              <div
                                key={`from-${edge.fromUnitId}`}
                                className="bg-[var(--pr-card)] border border-[var(--pr-border)] rounded-xl p-3 space-y-2"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <button
                                    type="button"
                                    onClick={() => onSelectUnitId(parentUnit.id)}
                                    className="flex items-center gap-2.5 min-w-0 text-left group"
                                  >
                                    <AssetArtwork
                                      imageUrl={parentUnit.imageUrl}
                                      svgKey={parentUnit.svgKey}
                                      alt={parentUnit.name}
                                      rarity={parentUnit.rarity}
                                      className="w-10 h-10 rounded-lg border border-[var(--pr-border)] shrink-0"
                                    />
                                    <div className="min-w-0">
                                      <p className="text-xs font-bold text-[var(--pr-text)] group-hover:text-[#60A5FA] truncate">
                                        {parentUnit.name}
                                      </p>
                                      <p className="text-[11px] text-[var(--pr-muted)]">
                                        {parentUnit.rarity} · Tier {parentUnit.tier}
                                      </p>
                                    </div>
                                  </button>

                                  {canDelete && (
                                    <button
                                      type="button"
                                      onClick={() => void handleDeleteEdge(edge)}
                                      title="Remove evolution link"
                                      className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/15 transition-colors shrink-0"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>

                                <EdgeRequirementsBlock
                                  edge={edge}
                                  graph={graph}
                                  itemMap={itemMap}
                                  onSelectUnit={(uid) => onSelectUnitId(uid)}
                                />
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Can Evolve Into (Available Evolutions) */}
                    <div className="bg-[var(--pr-secondary)]/65 border border-[var(--pr-border)] rounded-xl p-4 space-y-3">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[#60A5FA]">
                        Available Evolutions (Can Evolve Into)
                      </h3>

                      {outgoingEdges.length === 0 ? (
                        <p className="text-xs text-[var(--pr-muted)]">
                          Final Evolution Stage — No further evolutions recorded
                        </p>
                      ) : (
                        <div className="space-y-2.5">
                          {outgoingEdges.map((edge) => {
                            const childUnit = graph.unitMap.get(edge.toUnitId);
                            if (!childUnit) return null;
                            const canDelete =
                              isAdmin &&
                              (edge.source === 'local-draft' || Boolean(edge.id));
                            return (
                              <div
                                key={`into-${edge.toUnitId}`}
                                className="bg-[var(--pr-card)] border border-[var(--pr-border)] rounded-xl p-3 space-y-2"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <button
                                    type="button"
                                    onClick={() => onSelectUnitId(childUnit.id)}
                                    className="flex items-center gap-2.5 min-w-0 text-left group"
                                  >
                                    <AssetArtwork
                                      imageUrl={childUnit.imageUrl}
                                      svgKey={childUnit.svgKey}
                                      alt={childUnit.name}
                                      rarity={childUnit.rarity}
                                      className="w-10 h-10 rounded-lg border border-[var(--pr-border)] shrink-0"
                                    />
                                    <div className="min-w-0">
                                      <p className="text-xs font-bold text-[var(--pr-text)] group-hover:text-[#60A5FA] truncate flex items-center gap-1">
                                        <span>{childUnit.name}</span>
                                        <ArrowRight className="w-3 h-3 shrink-0" />
                                      </p>
                                      <p className="text-[11px] text-[var(--pr-muted)]">
                                        {childUnit.rarity} · Tier {childUnit.tier}
                                      </p>
                                    </div>
                                  </button>

                                  {canDelete && (
                                    <button
                                      type="button"
                                      onClick={() => void handleDeleteEdge(edge)}
                                      title="Remove evolution link"
                                      className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/15 transition-colors shrink-0"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>

                                <EdgeRequirementsBlock
                                  edge={edge}
                                  graph={graph}
                                  itemMap={itemMap}
                                  onSelectUnit={(uid) => onSelectUnitId(uid)}
                                />
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </section>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function EdgeRequirementsBlock({
  edge,
  graph,
  itemMap,
  onSelectUnit,
}: {
  edge: EvolutionEdgeDetail;
  graph: EvolutionGraph;
  itemMap: Map<string, WikiItem>;
  onSelectUnit: (unitId: string) => void;
}) {
  const hasAnyRequirement =
    edge.materials.length > 0 ||
    edge.requiredUnitIds.length > 0 ||
    edge.cost !== undefined ||
    Boolean(edge.condition);

  if (!hasAnyRequirement) {
    return (
      <p className="text-[11px] text-[var(--pr-muted)]">
        Requirements: No Evolution Data Available
      </p>
    );
  }

  return (
    <div className="space-y-2 pt-1 text-[11px]">
      {edge.materials.length > 0 && (
        <div className="space-y-1">
          <p className="font-semibold text-[var(--pr-muted)]">Required Materials</p>
          <div className="flex flex-wrap gap-1.5">
            {edge.materials.map((mat) => {
              const item = itemMap.get(mat.itemId);
              return (
                <div
                  key={mat.itemId}
                  className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[var(--pr-secondary)] border border-[var(--pr-border)] text-[var(--pr-text)]"
                >
                  {item && (
                    <AssetArtwork
                      imageUrl={item.imageUrl}
                      svgKey={item.svgKey}
                      alt={item.name}
                      rarity={item.rarity}
                      className="w-5 h-5 rounded shrink-0"
                    />
                  )}
                  <span>{item?.name ?? mat.itemId}</span>
                  <span className="font-mono font-bold text-[#60A5FA]">x{mat.quantity}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {edge.requiredUnitIds.length > 0 && (
        <div className="space-y-1">
          <p className="font-semibold text-[var(--pr-muted)]">Required Units</p>
          <div className="flex flex-wrap gap-1.5">
            {edge.requiredUnitIds.map((uid) => {
              const reqUnit = graph.unitMap.get(uid);
              return (
                <button
                  key={uid}
                  type="button"
                  onClick={() => onSelectUnit(uid)}
                  className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[#8B5CF6]/15 border border-[#8B5CF6]/35 text-[#DDD6FE] hover:bg-[#8B5CF6]/25 transition-colors"
                >
                  <span>{reqUnit?.name ?? uid}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {edge.cost !== undefined && (
        <div className="flex items-center gap-1.5 text-amber-300 font-mono">
          <Coins className="w-3.5 h-3.5 shrink-0" />
          <span>Evolution Cost: {edge.cost.toLocaleString()}</span>
        </div>
      )}

      {edge.condition && (
        <p className="text-[var(--pr-muted)]">Condition: {edge.condition}</p>
      )}
    </div>
  );
}
