import { useEffect } from 'react';
import { Bookmark, GitBranch, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useWikiTranslator } from '../hooks/useWikiTranslator';
import type { EvolutionNodeInfo } from '../lib/evolutionGraph';
import { getText } from '../lib/i18n';
import {
  ELEMENT_TEXT_COLOR,
  getTierBadgeStyle,
  RARITY_RING_COLOR,
  RARITY_TEXT_COLOR,
} from '../lib/rarityStyles';
import type { TierRowConfig, WikiGear, WikiItem, WikiUnit } from '../types/wiki';
import { AssetArtwork } from './AssetArtwork';

export type DetailSelection =
  | { kind: 'unit'; data: WikiUnit }
  | { kind: 'gear'; data: WikiGear }
  | { kind: 'item'; data: WikiItem }
  | null;

interface DetailModalProps {
  selection: DetailSelection;
  tierRows?: TierRowConfig[];
  evolutionNode?: EvolutionNodeInfo | null;
  unitMap?: Map<string, WikiUnit>;
  onOpenEvolutionForUnit?: (unitId: string) => void;
  onClose: () => void;
  onRequireAuth: () => void;
}

export function DetailModal({
  selection,
  tierRows,
  evolutionNode,
  unitMap,
  onOpenEvolutionForUnit,
  onClose,
  onRequireAuth,
}: DetailModalProps) {
  const { user, tracker, toggleBookmark } = useAuth();
  const { lang } = useLanguage();
  const { tr } = useWikiTranslator();
  const t = getText(lang);

  useEffect(() => {
    if (!selection) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selection, onClose]);

  if (!selection) return null;

  const isBookmarked = tracker?.bookmarkedIds.includes(selection.data.id) ?? false;

  const handleBookmarkClick = () => {
    if (!user) {
      onRequireAuth();
      return;
    }
    void toggleBookmark(selection.data.id);
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#060913]/80 backdrop-blur-sm p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-in w-full max-w-3xl bg-[var(--pr-card)] border border-[var(--pr-border)] rounded-2xl shadow-2xl overflow-hidden my-auto"
      >
        {/* Article Modal Header */}
        <div className="flex items-center justify-between gap-4 px-5 sm:px-7 py-4 bg-[var(--pr-sidebar)] border-b border-[var(--pr-border)]">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[var(--pr-muted)]">
              {selection.kind === 'unit' && t.unitDetails}
              {selection.kind === 'gear' && t.gearDetails}
              {selection.kind === 'item' && t.itemDetails}
            </p>
            <h2 className="text-lg sm:text-xl font-bold font-display text-[var(--pr-text)] truncate mt-0.5">
              {selection.data.name}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleBookmarkClick}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border transition-colors ${
                isBookmarked
                  ? 'bg-[#8B5CF6]/20 border-[#8B5CF6]/50 text-[#DDD6FE]'
                  : 'bg-[var(--pr-secondary)] border-[var(--pr-border)] text-[var(--pr-muted)] hover:text-[var(--pr-text)] hover:border-[#3B82F6]/50'
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-current' : ''}`} />
              {isBookmarked ? t.saved : t.save}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close detail"
              className="p-2 text-[var(--pr-muted)] hover:text-[var(--pr-text)] rounded-xl hover:bg-[var(--pr-secondary)] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Article Content Body */}
        <div className="p-5 sm:p-7 space-y-6 max-h-[80vh] overflow-y-auto">
          {selection.kind === 'unit' && (
            <>
              {/* Hero Summary Split */}
              <div className="flex flex-col sm:flex-row gap-5 sm:gap-6 items-start">
                <AssetArtwork
                  imageUrl={selection.data.imageUrl}
                  svgKey={selection.data.svgKey}
                  alt={selection.data.name}
                  rarity={selection.data.rarity}
                  className={`w-28 h-28 sm:w-36 sm:h-36 rounded-2xl border ${RARITY_RING_COLOR[selection.data.rarity] ?? 'border-slate-500/45'} shrink-0 shadow-lg`}
                />
                <div className="flex-1 min-w-0 w-full space-y-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className={`font-semibold ${RARITY_TEXT_COLOR[selection.data.rarity] ?? 'text-slate-300'}`}>
                        {selection.data.rarity}
                      </span>
                      <span className="text-[var(--pr-border)]" aria-hidden="true">·</span>
                      <span className={`font-medium ${ELEMENT_TEXT_COLOR[selection.data.element] ?? 'text-[var(--pr-muted)]'}`}>
                        {selection.data.element}
                      </span>
                      <span className="text-[var(--pr-border)]" aria-hidden="true">·</span>
                      <span className="text-[var(--pr-text)]/85">{tr(selection.data.role)}</span>
                      <span className="text-[var(--pr-border)]" aria-hidden="true">·</span>
                      {(() => {
                        const tierBadge = getTierBadgeStyle(selection.data.tier, tierRows);
                        return (
                          <span
                            className={`px-2 py-0.5 rounded-md border text-xs font-mono font-semibold ${tierBadge.bg} ${tierBadge.text} ${tierBadge.border}`}
                          >
                            Tier {selection.data.tier}
                          </span>
                        );
                      })()}
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold font-display text-[var(--pr-text)] mt-1.5 leading-snug [text-wrap:balance]">
                      {selection.data.name} — {tr(selection.data.title)}
                    </h3>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-[var(--pr-secondary)] border border-[var(--pr-border)] rounded-xl px-4 py-3">
                      <p className="text-xs text-[var(--pr-muted)]">{t.cost}</p>
                      <p className="text-base font-mono font-bold text-[#60A5FA] mt-0.5 tabular-nums">
                        {selection.data.deployCost.toLocaleString()}
                      </p>
                    </div>
                    <div className="bg-[var(--pr-secondary)] border border-[var(--pr-border)] rounded-xl px-4 py-3">
                      <p className="text-xs text-[var(--pr-muted)]">{t.attackType}</p>
                      <p className="text-base font-semibold text-[var(--pr-text)] mt-0.5 truncate">
                        {tr(selection.data.attackType)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Information Sections */}
              <div className="grid grid-cols-1 gap-4">
                <section className="bg-[var(--pr-secondary)] border border-[var(--pr-border)] rounded-xl p-4 sm:p-5 space-y-2">
                  <h4 className="text-xs font-semibold text-[#A78BFA]">
                    {t.passiveAbility} · {tr(selection.data.passiveName)}
                  </h4>
                  <p className="text-sm sm:text-[15px] text-[var(--pr-text)] leading-relaxed whitespace-pre-line">
                    {tr(
                      !selection.data.passiveDesc?.trim() ||
                        selection.data.passiveDesc.trim() ===
                          'Edit unit stats and passive details in Admin Dashboard.'
                        ? 'Soon'
                        : selection.data.passiveDesc,
                    )}
                  </p>
                </section>

                <section className="bg-[var(--pr-secondary)] border border-[var(--pr-border)] rounded-xl p-4 sm:p-5 space-y-2">
                  <h4 className="text-xs font-semibold text-[#60A5FA]">{t.obtainment}</h4>
                  <p className="text-sm sm:text-[15px] text-[var(--pr-text)] leading-relaxed whitespace-pre-line">
                    {tr(selection.data.obtainment?.trim() || 'Soon')}
                  </p>
                </section>

                {onOpenEvolutionForUnit && (
                  <section className="bg-[var(--pr-secondary)] border border-[#8B5CF6]/40 rounded-xl p-4 sm:p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-xs font-semibold text-[#C4B5FD] inline-flex items-center gap-1.5">
                        <GitBranch className="w-3.5 h-3.5" />
                        <span>{t.evolutionSystemTitle}</span>
                      </h4>
                      <button
                        type="button"
                        onClick={() => {
                          onOpenEvolutionForUnit(selection.data.id);
                          onClose();
                        }}
                        className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#8B5CF6] hover:bg-[#7C3AED] text-white transition-colors"
                      >
                        Open in Evolution Tree
                      </button>
                    </div>

                    {!evolutionNode?.hasEvolution ? (
                      <p className="text-xs text-[var(--pr-muted)]">{t.noEvolutionData}</p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div>
                          <span className="text-[var(--pr-muted)]">Evolved From: </span>
                          <span className="text-[var(--pr-text)] font-medium">
                            {evolutionNode.evolvesFrom.length > 0
                              ? evolutionNode.evolvesFrom
                                  .map((id) => unitMap?.get(id)?.name ?? id)
                                  .join(', ')
                              : 'Base Form'}
                          </span>
                        </div>
                        <div>
                          <span className="text-[var(--pr-muted)]">Can Evolve Into: </span>
                          <span className="text-[#60A5FA] font-medium">
                            {evolutionNode.evolvesInto.length > 0
                              ? evolutionNode.evolvesInto
                                  .map((id) => unitMap?.get(id)?.name ?? id)
                                  .join(', ')
                              : 'Final Stage'}
                          </span>
                        </div>
                      </div>
                    )}
                  </section>
                )}
              </div>

              {selection.data.upgrades && selection.data.upgrades.length > 0 && (
                <section className="space-y-3">
                  <h4 className="text-sm font-semibold font-display text-[var(--pr-text)]">
                    {t.upgradePath}
                  </h4>
                  <div className="overflow-x-auto bg-[var(--pr-sidebar)] border border-[var(--pr-border)] rounded-xl">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#0B1020]/70 text-[var(--pr-muted)] border-b border-[var(--pr-border)]">
                        <tr>
                          <th className="py-3 px-3.5 font-semibold">{t.upgrade}</th>
                          <th className="py-3 px-3.5 font-semibold text-right">{t.cost}</th>
                          <th className="py-3 px-3.5 font-semibold text-right">{t.damage}</th>
                          <th className="py-3 px-3.5 font-semibold text-right">SPA</th>
                          <th className="py-3 px-3.5 font-semibold text-right">{t.range}</th>
                          <th className="py-3 px-3.5 font-semibold text-right">{t.estDps}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--pr-border)]/60 font-mono">
                        {selection.data.upgrades.map((u) => (
                          <tr key={u.level} className="hover:bg-[var(--pr-secondary)]/60 transition-colors">
                            <td className="py-2.5 px-3.5 text-[var(--pr-text)]">Lv. {u.level}</td>
                            <td className="py-2.5 px-3.5 text-right text-[#60A5FA]">
                              {u.cost.toLocaleString()}
                            </td>
                            <td className="py-2.5 px-3.5 text-right text-[var(--pr-text)]">
                              {u.damage.toLocaleString()}
                            </td>
                            <td className="py-2.5 px-3.5 text-right text-[var(--pr-muted)]">{u.spa}s</td>
                            <td className="py-2.5 px-3.5 text-right text-[var(--pr-muted)]">{u.range}</td>
                            <td className="py-2.5 px-3.5 text-right text-emerald-400">
                              {Math.round(u.damage / u.spa).toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}
            </>
          )}

          {selection.kind === 'gear' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row gap-5 sm:gap-6 items-start">
                <AssetArtwork
                  imageUrl={selection.data.imageUrl}
                  svgKey={selection.data.svgKey}
                  alt={selection.data.name}
                  rarity={selection.data.rarity}
                  className={`w-28 h-28 sm:w-32 sm:h-32 rounded-2xl border ${RARITY_RING_COLOR[selection.data.rarity] ?? 'border-slate-500/45'} shrink-0 shadow-lg`}
                />
                <div className="flex-1 min-w-0 w-full space-y-3">
                  <div className="flex items-center gap-2 text-xs">
                    <span className={`font-semibold ${RARITY_TEXT_COLOR[selection.data.rarity] ?? 'text-slate-300'}`}>
                      {selection.data.rarity}
                    </span>
                    <span className="text-[var(--pr-border)]" aria-hidden="true">·</span>
                    <span className="text-[var(--pr-muted)]">
                      {lang === 'th'
                        ? `ช่อง${tr(selection.data.slot)}`
                        : `${tr(selection.data.slot)} Slot`}
                    </span>
                  </div>
                  <h3 className="text-xl sm:text-2xl font-bold font-display text-[var(--pr-text)]">
                    {selection.data.name}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div className="bg-[var(--pr-secondary)] border border-[var(--pr-border)] rounded-xl px-4 py-3">
                      <p className="text-xs text-[var(--pr-muted)]">{t.primaryStat}</p>
                      <p className="text-sm font-mono font-semibold text-[#60A5FA] mt-0.5">
                        {tr(selection.data.primaryStat)}
                      </p>
                    </div>
                    <div className="bg-[var(--pr-secondary)] border border-[var(--pr-border)] rounded-xl px-4 py-3">
                      <p className="text-xs text-[var(--pr-muted)]">{t.secondaryStat}</p>
                      <p className="text-sm font-mono font-semibold text-[var(--pr-text)] mt-0.5">
                        {tr(selection.data.secondaryStat)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <section className="bg-[var(--pr-secondary)] border border-[var(--pr-border)] rounded-xl p-4 sm:p-5 space-y-2">
                <h4 className="text-xs font-semibold text-[#A78BFA]">{t.passiveEffect}</h4>
                <p className="text-sm sm:text-[15px] text-[var(--pr-text)] leading-relaxed whitespace-pre-line">
                  {tr(selection.data.passiveEffect)}
                </p>
              </section>

              <section className="bg-[var(--pr-sidebar)] border border-[var(--pr-border)] rounded-xl p-4 sm:p-5 text-sm text-[var(--pr-muted)] space-y-2">
                <p>
                  {t.dropSource}:{' '}
                  <span className="text-[var(--pr-text)] font-medium">{tr(selection.data.source)}</span>
                </p>
                {selection.data.recipeMaterials && (
                  <p>
                    {t.materials}:{' '}
                    <span className="text-[#DDD6FE] font-mono text-xs">
                      {selection.data.recipeMaterials.map((m) => tr(m)).join(' + ')}
                    </span>
                  </p>
                )}
              </section>
            </div>
          )}

          {selection.kind === 'item' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row gap-5 sm:gap-6 items-start">
                <AssetArtwork
                  imageUrl={selection.data.imageUrl}
                  svgKey={selection.data.svgKey}
                  alt={selection.data.name}
                  rarity={selection.data.rarity}
                  className={`w-28 h-28 sm:w-32 sm:h-32 rounded-2xl border ${RARITY_RING_COLOR[selection.data.rarity] ?? 'border-slate-500/45'} shrink-0 shadow-lg`}
                />
                <div className="flex-1 min-w-0 w-full space-y-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className={`font-semibold ${RARITY_TEXT_COLOR[selection.data.rarity] ?? 'text-slate-300'}`}>
                      {selection.data.rarity}
                    </span>
                    <span className="text-[var(--pr-border)]" aria-hidden="true">·</span>
                    <span className="text-[var(--pr-muted)]">{tr(selection.data.category)}</span>
                    <span className="text-[var(--pr-border)]" aria-hidden="true">·</span>
                    <span className="text-[var(--pr-muted)] font-mono">
                      {t.stackCap} {selection.data.stackCap.toLocaleString()}
                    </span>
                  </div>
                  <h3 className="text-xl sm:text-2xl font-bold font-display text-[var(--pr-text)]">
                    {selection.data.name}
                  </h3>
                  <p className="text-sm sm:text-[15px] text-[var(--pr-text)]/90 leading-relaxed whitespace-pre-line">
                    {tr(selection.data.description)}
                  </p>
                </div>
              </div>

              <section className="bg-[var(--pr-secondary)] border border-[var(--pr-border)] rounded-xl p-4 sm:p-5 space-y-2.5 text-sm">
                <div>
                  <span className="text-[var(--pr-muted)]">{t.whereToObtain}: </span>
                  <span className="text-[var(--pr-text)] font-medium">{tr(selection.data.dropLocation)}</span>
                </div>
                {selection.data.usedFor && (
                  <div>
                    <span className="text-[var(--pr-muted)]">{t.usedFor}: </span>
                    <span className="text-[#60A5FA] font-medium">{tr(selection.data.usedFor)}</span>
                  </div>
                )}
              </section>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
