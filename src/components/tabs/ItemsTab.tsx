import { useEffect, useMemo, useState } from 'react';
import { LayoutGrid, List, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useWikiTranslator } from '../../hooks/useWikiTranslator';
import { getText } from '../../lib/i18n';
import { translateWikiTextSync } from '../../lib/wikiTranslate';
import { RARITY_RING_COLOR, RARITY_TEXT_COLOR } from '../../lib/rarityStyles';
import type { ItemCategory, WikiItem } from '../../types/wiki';
import { AssetArtwork } from '../AssetArtwork';

interface ItemsTabProps {
  items: WikiItem[];
  itemCategories: string[];
  loading: boolean;
  isUsingLiveDb: boolean;
  onSelectItem: (item: WikiItem) => void;
  onDeleteItem: (itemId: string) => Promise<void>;
  onAdminAdd: () => void;
  onAdminEdit: (item: WikiItem) => void;
}

export function ItemsTab({
  items,
  itemCategories,
  loading,
  isUsingLiveDb,
  onSelectItem,
  onDeleteItem,
  onAdminAdd,
  onAdminEdit,
}: ItemsTabProps) {
  const { isAdmin } = useAuth();
  const { lang } = useLanguage();
  const { tr } = useWikiTranslator();
  const t = getText(lang);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | ItemCategory>('All');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const categories = useMemo(() => {
    const ordered = Array.from(new Set([...itemCategories, ...items.map((it) => it.category)]));
    const active = ordered.filter((c) => items.some((it) => it.category === c));
    return ['All', ...(active.length > 0 ? active : ordered)];
  }, [itemCategories, items]);

  useEffect(() => {
    if (categoryFilter !== 'All' && !categories.includes(categoryFilter)) {
      setCategoryFilter('All');
    }
  }, [categories, categoryFilter]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((it) => {
      if (categoryFilter !== 'All' && it.category !== categoryFilter) return false;
      if (
        q &&
        !(it.name || '').toLowerCase().includes(q) &&
        !(it.category || '').toLowerCase().includes(q) &&
        !(it.description || '').toLowerCase().includes(q) &&
        !(it.dropLocation || '').toLowerCase().includes(q) &&
        !translateWikiTextSync(it.description, lang).text.toLowerCase().includes(q) &&
        !translateWikiTextSync(it.dropLocation, lang).text.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [items, search, categoryFilter, lang]);

  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[var(--pr-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.searchItems}
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-[var(--pr-sidebar)] border border-[var(--pr-border)] rounded-xl text-[var(--pr-text)] placeholder:text-[var(--pr-muted)]/60 focus:outline-none focus:border-[#3B82F6] transition-colors"
            />
          </div>

          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1 p-1 bg-[var(--pr-sidebar)] border border-[var(--pr-border)] rounded-xl">
              <button
                type="button"
                aria-label="Grid view"
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-lg transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-[#3B82F6] text-white'
                    : 'text-[var(--pr-muted)] hover:text-[var(--pr-text)]'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Table view"
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded-lg transition-colors ${
                  viewMode === 'table'
                    ? 'bg-[#3B82F6] text-white'
                    : 'text-[var(--pr-muted)] hover:text-[var(--pr-text)]'
                }`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>

            {isAdmin && (
              <button
                type="button"
                onClick={onAdminAdd}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold bg-[#3B82F6] hover:bg-[#2563EB] text-white rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                {t.addMaterial}
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[var(--pr-sidebar)] border border-[var(--pr-border)] rounded-xl overflow-x-auto w-full sm:w-fit">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategoryFilter(c)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                categoryFilter === c
                  ? 'bg-[#3B82F6] text-white font-semibold shadow-sm'
                  : 'text-[var(--pr-muted)] hover:text-[var(--pr-text)] hover:bg-[var(--pr-card)]'
              }`}
            >
              {c === 'All' ? (lang === 'th' ? 'ทั้งหมด' : 'All') : tr(c)}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-36 bg-[var(--pr-card)] border border-[var(--pr-border)] rounded-2xl animate-pulse"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-[var(--pr-card)] border border-[var(--pr-border)] rounded-2xl p-10 text-center space-y-2">
          <p className="text-base font-semibold text-[var(--pr-text)]">{t.noItems}</p>
          <p className="text-sm text-[var(--pr-muted)]">{t.noItemsDesc}</p>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((item) => (
            <article
              key={item.id}
              onClick={() => onSelectItem(item)}
              className="group cursor-pointer bg-[var(--pr-card)] hover:bg-[var(--pr-secondary)] border border-[var(--pr-border)] hover:border-[#3B82F6]/60 hover:-translate-y-0.5 rounded-2xl p-4 shadow-sm hover:shadow-lg transition-all duration-150 flex flex-col justify-between gap-3"
            >
              <div className="flex items-start gap-4">
                <AssetArtwork
                  imageUrl={item.imageUrl}
                  svgKey={item.svgKey}
                  alt={item.name}
                  rarity={item.rarity}
                  className={`w-16 h-16 rounded-xl border ${RARITY_RING_COLOR[item.rarity] ?? 'border-slate-500/45'} shrink-0`}
                />

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-bold font-display text-[var(--pr-text)] group-hover:text-[#60A5FA] transition-colors truncate">
                      {item.name}
                    </h3>
                    <div className="flex items-center gap-1 shrink-0">
                      {isAdmin && (
                        <button
                          type="button"
                          aria-label={`Edit ${item.name}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onAdminEdit(item);
                          }}
                          className="p-1 text-[var(--pr-muted)] hover:text-[#60A5FA] rounded-lg hover:bg-[var(--pr-sidebar)]"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {isAdmin && isUsingLiveDb && (
                        confirmDeleteId === item.id ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmDeleteId(null);
                              void onDeleteItem(item.id);
                            }}
                            className="px-2 py-1 text-[11px] font-semibold bg-rose-500 text-white rounded-md hover:bg-rose-400"
                          >
                            {t.confirmDelete}
                          </button>
                        ) : (
                          <button
                            type="button"
                            aria-label={`Delete ${item.name}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmDeleteId(item.id);
                            }}
                            className="p-1 text-[var(--pr-muted)] hover:text-rose-400 rounded-lg hover:bg-rose-500/10"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs">
                    <span className={`font-semibold ${RARITY_TEXT_COLOR[item.rarity] ?? 'text-slate-300'}`}>
                      {item.rarity}
                    </span>
                    <span className="text-[var(--pr-border)]" aria-hidden="true">·</span>
                    <span className="text-[var(--pr-muted)]">{tr(item.category)}</span>
                  </div>

                  <p className="text-xs text-[var(--pr-muted)] line-clamp-2 pt-0.5 leading-relaxed">
                    {tr(item.description)}
                  </p>
                </div>
              </div>

              <div className="pt-2.5 border-t border-[var(--pr-border)] flex items-center justify-between gap-3 text-xs">
                <span className="text-[var(--pr-muted)] truncate">{tr(item.dropLocation)}</span>
                <span className="font-mono tabular-nums text-[var(--pr-text)] shrink-0">
                  {t.stackCap} {(item.stackCap ?? 0).toLocaleString()}
                </span>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="overflow-x-auto bg-[var(--pr-card)] border border-[var(--pr-border)] rounded-2xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--pr-sidebar)] text-[var(--pr-muted)] border-b border-[var(--pr-border)]">
              <tr>
                <th className="py-3.5 px-4 font-semibold">{lang === 'th' ? 'ไอเทม' : 'Item'}</th>
                <th className="py-3.5 px-4 font-semibold">{lang === 'th' ? 'หมวดหมู่' : 'Category'}</th>
                <th className="py-3.5 px-4 font-semibold">{lang === 'th' ? 'ความหายาก' : 'Rarity'}</th>
                <th className="py-3.5 px-4 font-semibold">{t.whereToObtain}</th>
                <th className="py-3.5 px-4 font-semibold text-right">{t.stackCap}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--pr-border)]/70">
              {filtered.map((item) => (
                <tr
                  key={item.id}
                  onClick={() => onSelectItem(item)}
                  className="cursor-pointer hover:bg-[var(--pr-secondary)] transition-colors"
                >
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <AssetArtwork
                        imageUrl={item.imageUrl}
                        svgKey={item.svgKey}
                        alt={item.name}
                        rarity={item.rarity}
                        className="w-9 h-9 rounded-lg border border-[var(--pr-border)] shrink-0"
                      />
                      <span className="font-semibold text-[var(--pr-text)]">{item.name}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-[var(--pr-muted)]">{tr(item.category)}</td>
                  <td className="py-3 px-4 font-semibold">
                    <span className={RARITY_TEXT_COLOR[item.rarity] ?? 'text-slate-300'}>{item.rarity}</span>
                  </td>
                  <td className="py-3 px-4 text-[var(--pr-muted)]">{tr(item.dropLocation)}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-[var(--pr-text)]">
                    {(item.stackCap ?? 0).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
