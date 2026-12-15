import { ArrowRight, ExternalLink, GitBranch, Layers } from 'lucide-react';
import {
  edgeKey,
  type EvolutionChain,
  type EvolutionGraph,
} from '../../lib/evolutionGraph';
import {
  getTierBadgeStyle,
  RARITY_RING_COLOR,
  RARITY_TEXT_COLOR,
} from '../../lib/rarityStyles';
import type { TierRowConfig, WikiItem, WikiUnit } from '../../types/wiki';
import { AssetArtwork } from '../AssetArtwork';

interface EvolutionTreeFlowProps {
  chain: EvolutionChain | null;
  graph: EvolutionGraph;
  selectedUnitId: string | null;
  tierRows?: TierRowConfig[];
  itemMap: Map<string, WikiItem>;
  onSelectUnit: (unitId: string) => void;
  onInspectUnit: (unit: WikiUnit) => void;
}

interface TreeBranchProps {
  unitId: string;
  parentId: string | null;
  graph: EvolutionGraph;
  selectedUnitId: string | null;
  tierRows?: TierRowConfig[];
  itemMap: Map<string, WikiItem>;
  ancestors: Set<string>;
  onSelectUnit: (unitId: string) => void;
  onInspectUnit: (unit: WikiUnit) => void;
}

function TreeBranchNode({
  unitId,
  parentId,
  graph,
  selectedUnitId,
  tierRows,
  itemMap,
  ancestors,
  onSelectUnit,
  onInspectUnit,
}: TreeBranchProps) {
  const node = graph.nodes.get(unitId);
  if (!node) return null;

  const { unit, evolvesInto, evolvesFrom, stageLabel } = node;
  const isSelected = selectedUnitId === unitId;
  const tierBadge = getTierBadgeStyle(unit.tier, tierRows);
  const edgeDetail = parentId ? graph.edges.get(edgeKey(parentId, unitId)) : undefined;

  const nextAncestors = new Set(ancestors);
  nextAncestors.add(unitId);
  const childIds = evolvesInto.filter((cid) => !nextAncestors.has(cid));
  const otherParents = parentId
    ? evolvesFrom.filter((pid) => pid !== parentId)
    : [];

  return (
    <div className="flex flex-col sm:flex-row items-start gap-3 sm:gap-0">
      {/* Incoming edge summary badge + Node Card */}
      <div className="flex items-center shrink-0">
        {parentId && (
          <div className="hidden sm:flex items-center px-2">
            <div className="w-6 h-px bg-[#3B82F6]/60" />
            <ArrowRight className="w-3.5 h-3.5 text-[#60A5FA] -ml-1 shrink-0" />
          </div>
        )}

        <div
          className={`group relative w-64 rounded-2xl border p-3 transition-all duration-150 ${
            isSelected
              ? 'bg-[#3B82F6]/15 border-[#3B82F6] shadow-[0_0_24px_rgba(59,130,246,0.22)]'
              : 'bg-[var(--pr-secondary)]/90 border-[var(--pr-border)] hover:border-[#8B5CF6]/60 hover:bg-[var(--pr-secondary)]'
          }`}
        >
          <button
            type="button"
            onClick={() => onSelectUnit(unitId)}
            className="w-full text-left flex items-center gap-3"
          >
            <AssetArtwork
              imageUrl={unit.imageUrl}
              svgKey={unit.svgKey}
              alt={unit.name}
              rarity={unit.rarity}
              className={`w-14 h-14 rounded-xl border ${RARITY_RING_COLOR[unit.rarity] ?? 'border-slate-500/45'} shrink-0`}
            />

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#A78BFA]">
                  {stageLabel}
                </span>
                <span
                  className={`px-1.5 py-0.5 rounded border text-[10px] font-mono font-semibold ${tierBadge.bg} ${tierBadge.text} ${tierBadge.border}`}
                >
                  {unit.tier}
                </span>
              </div>

              <p className="text-sm font-bold font-display text-[var(--pr-text)] truncate">
                {unit.name}
              </p>

              <p className={`text-[11px] font-semibold ${RARITY_TEXT_COLOR[unit.rarity] ?? 'text-slate-300'}`}>
                {unit.rarity}
              </p>
            </div>
          </button>

          {/* Edge requirement strip & Quick Detail Modal trigger */}
          <div className="mt-2.5 pt-2 border-t border-[var(--pr-border)]/70 flex items-center justify-between gap-2 text-[11px]">
            <div className="min-w-0 flex-1 text-[var(--pr-muted)] truncate">
              {edgeDetail ? (
                edgeDetail.materials.length > 0 ? (
                  <span className="text-[#93C5FD]">
                    {edgeDetail.materials
                      .map((m) => `${itemMap.get(m.itemId)?.name ?? m.itemId} x${m.quantity}`)
                      .join(', ')}
                  </span>
                ) : edgeDetail.cost ? (
                  <span className="text-amber-300 font-mono">
                    Cost {edgeDetail.cost.toLocaleString()}
                  </span>
                ) : edgeDetail.condition ? (
                  <span className="text-[var(--pr-muted)]">{edgeDetail.condition}</span>
                ) : (
                  <span>No Evolution Data Available</span>
                )
              ) : (
                <span className="text-[var(--pr-muted)]">
                  {evolvesInto.length > 0
                    ? `${evolvesInto.length} Evolution${evolvesInto.length > 1 ? 's' : ''}`
                    : 'Final Form'}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => onInspectUnit(unit)}
              title="Open full unit details"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[var(--pr-card)] hover:bg-[#3B82F6] text-[var(--pr-muted)] hover:text-white border border-[var(--pr-border)] hover:border-transparent transition-colors shrink-0"
            >
              <ExternalLink className="w-3 h-3" />
              <span>Info</span>
            </button>
          </div>

          {otherParents.length > 0 && (
            <div className="mt-1.5 text-[10px] text-[#C4B5FD] bg-[#8B5CF6]/10 border border-[#8B5CF6]/30 rounded-lg px-2 py-1 truncate">
              + Also evolves from:{' '}
              {otherParents
                .map((pid) => graph.unitMap.get(pid)?.name ?? pid)
                .join(', ')}
            </div>
          )}
        </div>
      </div>

      {/* Recursive Branching Children */}
      {childIds.length > 0 && (
        <div className="relative flex flex-col gap-3 pl-5 sm:pl-3 mt-1 sm:mt-0 border-l-2 sm:border-l border-[#3B82F6]/35 sm:ml-2">
          {childIds.map((childId) => (
            <div key={`${unitId}->${childId}`} className="relative">
              <TreeBranchNode
                unitId={childId}
                parentId={unitId}
                graph={graph}
                selectedUnitId={selectedUnitId}
                tierRows={tierRows}
                itemMap={itemMap}
                ancestors={nextAncestors}
                onSelectUnit={onSelectUnit}
                onInspectUnit={onInspectUnit}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function EvolutionTreeFlow({
  chain,
  graph,
  selectedUnitId,
  tierRows,
  itemMap,
  onSelectUnit,
  onInspectUnit,
}: EvolutionTreeFlowProps) {
  if (!chain || chain.rootIds.length === 0) {
    return (
      <div className="bg-[var(--pr-card)] border border-[var(--pr-border)] rounded-2xl p-8 text-center space-y-2">
        <GitBranch className="w-8 h-8 text-[var(--pr-muted)] mx-auto opacity-70" />
        <p className="text-sm font-semibold text-[var(--pr-text)]">
          No Evolution Data Available
        </p>
        <p className="text-xs text-[var(--pr-muted)] max-w-md mx-auto">
          This unit currently has no recorded evolution links or material requirements in the database.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-[var(--pr-card)] border border-[var(--pr-border)] rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--pr-border)]">
        <div className="flex items-center gap-2">
          <GitBranch className="w-4 h-4 text-[#60A5FA]" />
          <h3 className="text-sm font-bold font-display text-[var(--pr-text)]">
            Evolution Flowchart
          </h3>
          <span className="text-xs font-mono text-[var(--pr-muted)]">
            {chain.unitIds.length} Units · {chain.maxStage} Stage{chain.maxStage > 1 ? 's' : ''}
          </span>
        </div>
        <span className="text-[11px] text-[var(--pr-muted)]">
          Click any unit card to inspect its evolution details
        </span>
      </div>

      {/* Horizontal-scrollable Interactive Flowchart */}
      <div className="overflow-x-auto pb-2">
        <div className="inline-flex flex-col gap-5 min-w-full">
          {chain.rootIds.map((rootId) => (
            <TreeBranchNode
              key={rootId}
              unitId={rootId}
              parentId={null}
              graph={graph}
              selectedUnitId={selectedUnitId}
              tierRows={tierRows}
              itemMap={itemMap}
              ancestors={new Set()}
              onSelectUnit={onSelectUnit}
              onInspectUnit={onInspectUnit}
            />
          ))}
        </div>
      </div>

      {/* Complete Path Breakdown */}
      {chain.paths.length > 0 && (
        <div className="pt-3 border-t border-[var(--pr-border)] space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--pr-muted)]">
            <Layers className="w-3.5 h-3.5 text-[#A78BFA]" />
            <span>Complete Evolution Paths ({chain.paths.length})</span>
          </div>
          <div className="space-y-1.5">
            {chain.paths.map((path, idx) => (
              <div
                key={`${chain.id}-path-${idx}`}
                className="flex flex-wrap items-center gap-1.5 bg-[var(--pr-secondary)]/70 border border-[var(--pr-border)] rounded-xl px-3 py-2 text-xs"
              >
                {path.map((unitId, stepIdx) => {
                  const unit = graph.unitMap.get(unitId);
                  const isCurrent = unitId === selectedUnitId;
                  return (
                    <span key={`${unitId}-${stepIdx}`} className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onSelectUnit(unitId)}
                        className={`px-2 py-0.5 rounded-lg font-medium transition-colors ${
                          isCurrent
                            ? 'bg-[#3B82F6] text-white'
                            : 'bg-[var(--pr-card)] text-[var(--pr-text)] hover:text-[#60A5FA] border border-[var(--pr-border)]'
                        }`}
                      >
                        {unit?.name ?? unitId}
                      </button>
                      {stepIdx < path.length - 1 && (
                        <ArrowRight className="w-3 h-3 text-[var(--pr-muted)] shrink-0" />
                      )}
                    </span>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
