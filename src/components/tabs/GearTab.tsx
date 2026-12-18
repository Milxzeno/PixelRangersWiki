import { useEffect, useMemo, useState } from 'react';
import { Bookmark, Eye, EyeOff, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useWikiTranslator } from '../../hooks/useWikiTranslator';
import { getText } from '../../lib/i18n';
import { translateWikiTextSync } from '../../lib/wikiTranslate';
import { RARITY_RING_COLOR, RARITY_TEXT_COLOR } from '../../lib/rarityStyles';
import { isWorldBossGear, type GearSlot, type Rarity, type WikiGear } from '../../types/wiki';
import { AssetArtwork } from '../AssetArtwork';

interface GearTabProps {
  gear: WikiGear[];
  gearSlots: string[];
  showWorldBossGear?: boolean;
  loading: boolean;
  isUsingLiveDb: boolean;
  onSelectGear: (item: WikiGear) => void;
  onDeleteGear: (gearId: string) => Promise<void>;
  onAdminAdd: () => void;
  onAdminEdit: (item: WikiGear) => void;
  onToggleWorldBossGear?: (visible: boolean) => Promise<void>;
}

const GEAR_RARITY_ORDER: Record<Rarity, number> = {
  Exclusive: 0,
  Secret: 1,
  Mythic: 2,
  Legendary: 3,
  Epic: 4,
  Rare: 5,
  Common: 6,
};

export function GearTab({
  gear,
  gearSlots,
  showWorldBossGear = false,
  loading,
  isUsingLiveDb,
  onSelectGear,
  onDeleteGear,
  onAdminAdd,
  onAdminEdit,
  onToggleWorldBossGear,
}: GearTabProps) {
  const { isAdmin, tracker } = useAuth();
  const { lang } = useLanguage();
  const { tr } = useWikiTranslator();
  const t = getText(lang);
  const [search, setSearch] = useState('');
  const [slotFilter, setSlotFilter] = useState<'All' | GearSlot>('All');
  const [rarityFilter, setRarityFilter] = useState<'All' | Rarity>('All');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [togglingVisibility, setTogglingVisibility] = useState(false);

  const slots = useMemo(() => {
    const ordered = Array.from(new Set([...gearSlots, ...gear.map((g) => g.slot)]));
    const active = ordered.filter((s) => gear.some((g) => g.slot === s));
    return ['All', ...(active.length > 0 ? active : ordered)];
  }, [gearSlots, gear]);

  const availableRarities = useMemo(() => {
    const present = Array.from(new Set(gear.map((g) => g.rarity))).sort(
      (a, b) => (GEAR_RARITY_ORDER[a] ?? 99) - (GEAR_RARITY_ORDER[b] ?? 99),
    );
    return ['All', ...present] as Array<'All' | Rarity>;
  }, [gear]);

  useEffect(() => {
    if (slotFilter !== 'All' && !slots.includes(slotFilter)) {
      setSlotFilter('All');
    }
  }, [slots, slotFilter]);

  useEffect(() => {
    if (rarityFilter !== 'All' && !availableRarities.includes(rarityFilter)) {
      setRarityFilter('All');
    }
  }, [availableRarities, rarityFilter]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return gear.filter((g) => {
      if (slotFilter !== 'All' && g.slot !== slotFilter) return false;
      if (rarityFilter !== 'All' && g.rarity !== rarityFilter) return false;
      if (
        q &&
        !(g.name || '').toLowerCase().includes(q) &&
        !(g.passiveEffect || '').toLowerCase().includes(q) &&
        !(g.primaryStat || '').toLowerCase().includes(q) &&
        !(g.secondaryStat || '').toLowerCase().includes(q) &&
        !(g.source || '').toLowerCase().includes(q) &&
        !translateWikiTextSync(g.passiveEffect, lang).text.toLowerCase().includes(q) &&
        !translateWikiTextSync(g.primaryStat, lang).text.toLowerCase().includes(q) &&
        !translateWikiTextSync(g.source, lang).text.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [gear, search, slotFilter, rarityFilter, lang]);

  return (
    <section className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[var(--pr-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchGear}
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-[var(--pr-sidebar)] border border-[var(--pr-border)] rounded-xl text-[var(--pr-text)] placeholder:text-[var(--pr-muted)]/60 focus:outline-none focus:border-[#3B82F6] transition-colors"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {availableRarities.length > 2 && (
            <select
              aria-label="Filter gear by rarity"
              value={rarityFilter}
              onChange={(e) => setRarityFilter(e.target.value as 'All' | Rarity)}
              className="px-3 py-2 text-xs font-medium bg-[var(--pr-sidebar)] border border-[var(--pr-border)] rounded-xl text-[var(--pr-text)] focus:outline-none focus:border-[#3B82F6]"
            >
              {availableRarities.map((r) => (
                <option key={r} value={r}>
                  {r === 'All' ? (lang === 'th' ? 'ความหายาก: ทั้งหมด' : 'Rarity: All') : r}
                </option>
              ))}
            </select>
          )}

          <div className="flex items-center gap-1 p-1 bg-[var(--pr-sidebar)] border border-[var(--pr-border)] rounded-xl overflow-x-auto max-w-full">
            {slots.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSlotFilter(s)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  slotFilter === s
                    ? 'bg-[#3B82F6] text-white font-semibold shadow-sm'
                    : 'text-[var(--pr-muted)] hover:text-[var(--pr-text)] hover:bg-[var(--pr-card)]'
                }`}
              >
                {s === 'All' ? (lang === 'th' ? 'ทั้งหมด' : 'All') : tr(s)}
              </button>
            ))}
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={onAdminAdd}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold bg-[#3B82F6] hover:bg-[#2563EB] text-white rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              {t.addGear}
            </button>
          )}
        </div>
      </div>

      {isAdmin && !showWorldBossGear && (
        <div className="bg-[#17233D] border border-amber-500/35 rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-amber-200">
            <EyeOff className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              {lang === 'th'
                ? 'Gear ของ World Boss กำลังถูกซ่อนจากผู้ใช้ทั่วไปอยู่ (แสดงเฉพาะแอดมิน)'
                : 'World Boss gear is currently hidden from regular users (Admin preview only).'}
            </span>
          </div>
          {onToggleWorldBossGear && (
            <button
              type="button"
              disabled={togglingVisibility}
              onClick={async () => {
                setTogglingVisibility(true);
                try {
                  await onToggleWorldBossGear(true);
                } finally {
                  setTogglingVisibility(false);
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-xl disabled:opacity-50 transition-colors whitespace-nowrap self-start sm:self-auto"
            >
              <Eye className="w-3.5 h-3.5" />
              {lang === 'th' ? 'เปิดเผยให้ทุกคนเห็น' : 'Reveal World Boss Gear'}
            </button>
          )}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-44 bg-[var(--pr-card)] border border-[var(--pr-border)] rounded-2xl animate-pulse"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-[var(--pr-card)] border border-[var(--pr-border)] rounded-2xl p-10 text-center space-y-2">
          <p className="text-base font-semibold text-[var(--pr-text)]">{t.noGear}</p>
          <p className="text-sm text-[var(--pr-muted)]">{t.noGearDesc}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((item) => {
            const isBookmarked = tracker?.bookmarkedIds.includes(item.id) ?? false;
            return (
              <article
                key={item.id}
                onClick={() => onSelectGear(item)}
                className="group cursor-pointer bg-[var(--pr-card)] hover:bg-[var(--pr-secondary)] border border-[var(--pr-border)] hover:border-[#3B82F6]/60 hover:-translate-y-0.5 rounded-2xl p-5 shadow-sm hover:shadow-lg transition-all duration-150 space-y-4"
              >
                <div className="flex items-start gap-4">
                  <AssetArtwork
                    imageUrl={item.imageUrl}
                    svgKey={item.svgKey}
                    alt={item.name}
                    rarity={item.rarity}
                    className={`w-20 h-20 rounded-xl border ${RARITY_RING_COLOR[item.rarity] ?? 'border-slate-500/45'} shrink-0`}
                  />

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-base font-bold font-display text-[var(--pr-text)] group-hover:text-[#60A5FA] transition-colors truncate">
                        {item.name}
                      </h3>
                      <div className="flex items-center gap-1 shrink-0">
                        {isBookmarked && (
                          <Bookmark className="w-3.5 h-3.5 text-[#8B5CF6] fill-[#8B5CF6] mr-1" />
                        )}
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
                                void onDeleteGear(item.id);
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

                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <span className={`font-semibold ${RARITY_TEXT_COLOR[item.rarity] ?? 'text-slate-300'}`}>
                        {item.rarity}
                      </span>
                      <span className="text-[var(--pr-border)]" aria-hidden="true">·</span>
                      <span className="text-[var(--pr-muted)]">{tr(item.slot)}</span>
                      {isAdmin && !showWorldBossGear && isWorldBossGear(item) && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/30 rounded">
                          <EyeOff className="w-2.5 h-2.5" />
                          {lang === 'th' ? 'ซ่อนจากผู้ใช้ทั่วไป' : 'Hidden'}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono tabular-nums pt-1">
                      <span className="text-[#60A5FA] font-semibold">{tr(item.primaryStat)}</span>
                      <span className="text-[var(--pr-muted)]">{tr(item.secondaryStat)}</span>
                    </div>
                  </div>
                </div>

                <p className="text-xs sm:text-[13px] text-[var(--pr-text)]/85 leading-relaxed line-clamp-2">
                  {tr(item.passiveEffect)}
                </p>

                <div className="pt-3 border-t border-[var(--pr-border)] text-xs text-[var(--pr-muted)] truncate">
                  {t.source}: <span className="text-[var(--pr-text)]">{tr(item.source)}</span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
