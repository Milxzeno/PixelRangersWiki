import { useMemo, useState } from 'react';
import { Bookmark, Pencil, Plus, Search, SlidersHorizontal, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useWikiTranslator } from '../../hooks/useWikiTranslator';
import { getText } from '../../lib/i18n';
import { translateWikiTextSync } from '../../lib/wikiTranslate';
import {
  ELEMENT_TEXT_COLOR,
  getTierBadgeStyle,
  RARITY_RING_COLOR,
  RARITY_TEXT_COLOR,
} from '../../lib/rarityStyles';
import { ELEMENT_TYPES, type ElementType, type Rarity, type TierRowConfig, type WikiUnit } from '../../types/wiki';
import { AssetArtwork } from '../AssetArtwork';

interface UnitsTabProps {
  units: WikiUnit[];
  tierRows?: TierRowConfig[];
  loading: boolean;
  isUsingLiveDb: boolean;
  onSelectUnit: (unit: WikiUnit) => void;
  onDeleteUnit: (unitId: string) => Promise<void>;
  onAdminAdd: () => void;
  onAdminEdit: (unit: WikiUnit) => void;
}

const RARITIES: Array<'All' | Rarity> = [
  'All',
  'Exclusive',
  'Secret',
  'Mythic',
  'Legendary',
  'Epic',
  'Rare',
];
const ELEMENTS: Array<'All' | ElementType> = ['All', ...ELEMENT_TYPES];

const RARITY_ORDER: Record<Rarity, number> = {
  Exclusive: 0,
  Secret: 1,
  Mythic: 2,
  Legendary: 3,
  Epic: 4,
  Rare: 5,
  Common: 6,
};

export function UnitsTab({
  units,
  tierRows,
  loading,
  isUsingLiveDb,
  onSelectUnit,
  onDeleteUnit,
  onAdminAdd,
  onAdminEdit,
}: UnitsTabProps) {
  const { isAdmin, tracker } = useAuth();
  const { lang } = useLanguage();
  const { tr } = useWikiTranslator();
  const t = getText(lang);
  const [search, setSearch] = useState('');
  const [rarityFilter, setRarityFilter] = useState<'All' | Rarity>('All');
  const [elementFilter, setElementFilter] = useState<'All' | ElementType>('All');
  const [sortBy, setSortBy] = useState<'rarity' | 'cost' | 'name'>('rarity');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return units
      .filter((u) => {
        if (rarityFilter !== 'All' && u.rarity !== rarityFilter) return false;
        if (elementFilter !== 'All' && u.element !== elementFilter) return false;
        if (
          q &&
          !(u.name || '').toLowerCase().includes(q) &&
          !(u.title || '').toLowerCase().includes(q) &&
          !(u.attackType || '').toLowerCase().includes(q) &&
          !(u.passiveName || '').toLowerCase().includes(q) &&
          !translateWikiTextSync(u.title, lang).text.toLowerCase().includes(q) &&
          !translateWikiTextSync(u.passiveName, lang).text.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'rarity') {
          const diff = (RARITY_ORDER[a.rarity] ?? 99) - (RARITY_ORDER[b.rarity] ?? 99);
          return diff !== 0 ? diff : (a.name || '').localeCompare(b.name || '');
        }
        if (sortBy === 'cost') return (a.deployCost ?? 0) - (b.deployCost ?? 0);
        return (a.name || '').localeCompare(b.name || '');
      });
  }, [units, search, rarityFilter, elementFilter, sortBy, lang]);

  return (
    <section className="space-y-5">
      {/* Unified Search, Filter & Admin Toolbar */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[var(--pr-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.searchUnits}
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-[var(--pr-sidebar)] border border-[var(--pr-border)] rounded-xl text-[var(--pr-text)] placeholder:text-[var(--pr-muted)]/60 focus:outline-none focus:border-[#3B82F6] transition-colors"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <SlidersHorizontal className="w-4 h-4 text-[var(--pr-muted)] shrink-0 hidden sm:block" />
            <select
              aria-label="Filter by element"
              value={elementFilter}
              onChange={(e) => setElementFilter(e.target.value as 'All' | ElementType)}
              className="flex-1 sm:flex-none px-3 py-2.5 text-xs font-medium bg-[var(--pr-sidebar)] border border-[var(--pr-border)] rounded-xl text-[var(--pr-text)] focus:outline-none focus:border-[#3B82F6]"
            >
              {ELEMENTS.map((el) => (
                <option key={el} value={el}>
                  {t.elementPrefix}: {el === 'All' ? (lang === 'th' ? 'ทั้งหมด' : 'All') : el}
                </option>
              ))}
            </select>

            <select
              aria-label="Sort units"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'rarity' | 'cost' | 'name')}
              className="flex-1 sm:flex-none px-3 py-2.5 text-xs font-medium bg-[var(--pr-sidebar)] border border-[var(--pr-border)] rounded-xl text-[var(--pr-text)] focus:outline-none focus:border-[#3B82F6]"
            >
              <option value="rarity">{t.sortRarity}</option>
              <option value="cost">{t.sortCost}</option>
              <option value="name">{t.sortName}</option>
            </select>

            {isAdmin && (
              <button
                type="button"
                onClick={onAdminAdd}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold bg-[#3B82F6] hover:bg-[#2563EB] text-white rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                {t.addUnit}
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[var(--pr-sidebar)] border border-[var(--pr-border)] rounded-xl overflow-x-auto w-full sm:w-fit">
          {RARITIES.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRarityFilter(r)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                rarityFilter === r
                  ? 'bg-[#3B82F6] text-white font-semibold shadow-sm'
                  : 'text-[var(--pr-muted)] hover:text-[var(--pr-text)] hover:bg-[var(--pr-card)]'
              }`}
            >
              {r === 'All' ? (lang === 'th' ? 'ทั้งหมด' : 'All') : r}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-2 xl:grid-cols-3 gap-3.5 sm:gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-44 bg-[var(--pr-card)] border border-[var(--pr-border)] rounded-2xl animate-pulse"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-[var(--pr-card)] border border-[var(--pr-border)] rounded-2xl p-10 text-center space-y-2">
          <p className="text-base font-semibold text-[var(--pr-text)]">{t.noUnits}</p>
          <p className="text-sm text-[var(--pr-muted)]">{t.noUnitsDesc}</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-2 xl:grid-cols-3 gap-3.5 sm:gap-4">
          {filtered.map((unit) => {
            const isBookmarked = tracker?.bookmarkedIds.includes(unit.id) ?? false;
            const tierBadge = getTierBadgeStyle(unit.tier, tierRows);
            return (
              <article
                key={unit.id}
                onClick={() => onSelectUnit(unit)}
                className="group relative cursor-pointer bg-[var(--pr-card)] hover:bg-[var(--pr-secondary)] border border-[var(--pr-border)] hover:border-[#3B82F6]/60 hover:-translate-y-0.5 rounded-2xl p-3.5 md:p-4 shadow-sm hover:shadow-lg transition-all duration-150 flex flex-col justify-between gap-3 md:gap-4"
              >
                <div className="flex flex-col md:flex-row items-center md:items-start gap-3 md:gap-4 text-center md:text-left">
                  <div className="relative shrink-0">
                    <AssetArtwork
                      imageUrl={unit.imageUrl}
                      svgKey={unit.svgKey}
                      alt={unit.name}
                      rarity={unit.rarity}
                      className={`w-20 h-20 rounded-xl border ${RARITY_RING_COLOR[unit.rarity] ?? 'border-slate-500/45'}`}
                    />
                    <span
                      className={`md:hidden absolute -top-1.5 -right-1.5 px-1.5 py-0.5 text-[10px] font-mono font-bold rounded border ${tierBadge.bg} ${tierBadge.text} ${tierBadge.border} bg-[#0B1020]`}
                    >
                      {unit.tier}
                    </span>
                  </div>

                  <div className="min-w-0 w-full flex-1 space-y-1">
                    <div className="flex items-center md:items-start justify-center md:justify-between gap-2">
                      <h3 className="text-sm md:text-base font-bold font-display text-[var(--pr-text)] group-hover:text-[#60A5FA] transition-colors truncate">
                        {unit.name}
                      </h3>
                      <span
                        className={`hidden md:inline-block px-2 py-0.5 text-xs font-mono font-semibold rounded-md border shrink-0 ${tierBadge.bg} ${tierBadge.text} ${tierBadge.border}`}
                      >
                        {unit.tier}
                      </span>
                    </div>

                    <p className="hidden md:block text-xs text-[var(--pr-muted)] truncate">
                      {tr(unit.title)}
                    </p>

                    <div className="flex items-center justify-center md:justify-start gap-1.5 text-[11px] md:text-xs pt-0.5 truncate">
                      <span className={`font-semibold ${RARITY_TEXT_COLOR[unit.rarity] ?? 'text-slate-300'}`}>
                        {unit.rarity}
                      </span>
                      <span className="text-[var(--pr-border)]" aria-hidden="true">·</span>
                      <span className={ELEMENT_TEXT_COLOR[unit.element] ?? 'text-[var(--pr-muted)]'}>
                        {unit.element}
                      </span>
                      <span className="hidden md:inline text-[var(--pr-border)]" aria-hidden="true">·</span>
                      <span className="hidden md:inline text-[var(--pr-muted)]">{tr(unit.role)}</span>
                    </div>
                  </div>
                </div>

                <div className="pt-2.5 md:pt-3 border-t border-[var(--pr-border)] flex flex-wrap items-center justify-between gap-2 text-[11px] md:text-xs">
                  <div className="flex items-center justify-between md:justify-start w-full md:w-auto gap-2 md:gap-4 font-mono tabular-nums">
                    <div className="truncate">
                      <span className="text-[var(--pr-muted)] mr-1">{t.costShort}</span>
                      <span className="text-[#60A5FA] font-semibold">
                        {(unit.deployCost ?? 0).toLocaleString()}
                      </span>
                    </div>
                    <div className="truncate text-[var(--pr-muted)] font-sans">
                      {tr(unit.attackType)}
                    </div>
                  </div>

                  {(isBookmarked || isAdmin) && (
                    <div className="flex items-center justify-end w-full md:w-auto gap-1 shrink-0">
                      {isBookmarked && (
                        <Bookmark className="w-3.5 h-3.5 text-[#8B5CF6] fill-[#8B5CF6] mr-1" />
                      )}
                      {isAdmin && (
                        <button
                          type="button"
                          aria-label={`Edit ${unit.name}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onAdminEdit(unit);
                          }}
                          className="p-1.5 text-[var(--pr-muted)] hover:text-[#60A5FA] rounded-lg hover:bg-[var(--pr-sidebar)] transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {isAdmin && isUsingLiveDb && (
                        confirmDeleteId === unit.id ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmDeleteId(null);
                              void onDeleteUnit(unit.id);
                            }}
                            className="px-2 py-1 text-[11px] font-semibold bg-rose-500 text-white rounded-md hover:bg-rose-400"
                          >
                            {t.confirmDelete}
                          </button>
                        ) : (
                          <button
                            type="button"
                            aria-label={`Delete ${unit.name}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmDeleteId(unit.id);
                            }}
                            className="p-1.5 text-[var(--pr-muted)] hover:text-rose-400 rounded-lg hover:bg-rose-500/10 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
