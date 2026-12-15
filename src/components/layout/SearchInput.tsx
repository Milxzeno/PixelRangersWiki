import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, Ticket, X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { getText } from '../../lib/i18n';
import { RARITY_TEXT_COLOR } from '../../lib/rarityStyles';
import { translateWikiTextSync } from '../../lib/wikiTranslate';
import type { WikiCode, WikiGear, WikiItem, WikiPage, WikiUnit } from '../../types/wiki';
import { AssetArtwork } from '../AssetArtwork';
import type { DetailSelection } from '../DetailModal';

interface SearchInputProps {
  units: WikiUnit[];
  gear: WikiGear[];
  items: WikiItem[];
  codes: WikiCode[];
  onSelectDetail: (selection: DetailSelection) => void;
  onNavigate: (page: WikiPage) => void;
}

export function SearchInput({
  units,
  gear,
  items,
  codes,
  onSelectDetail,
  onNavigate,
}: SearchInputProps) {
  const { lang } = useLanguage();
  const t = getText(lang);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return null;

    const unitMatches = units
      .filter(
        (u) =>
          (u.name || '').toLowerCase().includes(q) ||
          (u.title || '').toLowerCase().includes(q) ||
          (u.passiveName || '').toLowerCase().includes(q) ||
          translateWikiTextSync(u.obtainment, lang).text.toLowerCase().includes(q),
      )
      .slice(0, 5);

    const gearMatches = gear
      .filter(
        (g) =>
          (g.name || '').toLowerCase().includes(q) ||
          (g.slot || '').toLowerCase().includes(q) ||
          (g.primaryStat || '').toLowerCase().includes(q),
      )
      .slice(0, 3);

    const itemMatches = items
      .filter(
        (it) =>
          (it.name || '').toLowerCase().includes(q) ||
          (it.category || '').toLowerCase().includes(q) ||
          (it.description || '').toLowerCase().includes(q),
      )
      .slice(0, 3);

    const codeMatches = codes
      .filter(
        (c) =>
          (c.code || '').toLowerCase().includes(q) ||
          (c.rewards || '').toLowerCase().includes(q),
      )
      .slice(0, 2);

    const total =
      unitMatches.length + gearMatches.length + itemMatches.length + codeMatches.length;

    return { unitMatches, gearMatches, itemMatches, codeMatches, total };
  }, [query, units, gear, items, codes, lang]);

  return (
    <div ref={containerRef} className="relative w-full max-w-md">
      <div className="relative">
        <Search className="w-4 h-4 text-[var(--pr-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          placeholder={t.globalSearchPlaceholder}
          aria-label={t.globalSearchPlaceholder}
          className="w-full pl-10 pr-9 py-2 text-xs sm:text-sm bg-[var(--pr-bg)] border border-[var(--pr-border)] rounded-xl text-[var(--pr-text)] placeholder:text-[var(--pr-muted)]/70 focus:outline-none focus:border-[#3B82F6] transition-colors"
        />
        {query && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setQuery('');
              setOpen(false);
            }}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--pr-muted)] hover:text-[var(--pr-text)] rounded-md transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {open && results && (
        <div className="absolute left-0 right-0 mt-2 bg-[var(--pr-card)] border border-[var(--pr-border)] rounded-2xl shadow-2xl overflow-hidden z-50 max-h-[70vh] overflow-y-auto animate-modal-in">
          {results.total === 0 ? (
            <div className="p-5 text-center text-xs text-[var(--pr-muted)]">
              {t.noSearchMatches}
            </div>
          ) : (
            <div className="divide-y divide-[var(--pr-border)]">
              {results.unitMatches.length > 0 && (
                <div className="p-2">
                  <p className="px-2.5 py-1 text-[11px] font-semibold text-[var(--pr-muted)]">
                    {t.navUnits}
                  </p>
                  {results.unitMatches.map((unit) => (
                    <button
                      key={unit.id}
                      type="button"
                      onClick={() => {
                        onSelectDetail({ kind: 'unit', data: unit });
                        setOpen(false);
                      }}
                      className="w-full flex items-center gap-3 px-2.5 py-2 rounded-xl hover:bg-[var(--pr-secondary)] text-left transition-colors"
                    >
                      <AssetArtwork
                        imageUrl={unit.imageUrl}
                        svgKey={unit.svgKey}
                        alt={unit.name}
                        rarity={unit.rarity}
                        className="w-9 h-9 rounded-lg border border-[var(--pr-border)] shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-[var(--pr-text)] truncate">
                          {unit.name}
                        </p>
                        <p className="text-[11px] text-[var(--pr-muted)] truncate">
                          <span className={RARITY_TEXT_COLOR[unit.rarity]}>{unit.rarity}</span>
                          {' · '}Tier {unit.tier}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {results.gearMatches.length > 0 && (
                <div className="p-2">
                  <p className="px-2.5 py-1 text-[11px] font-semibold text-[var(--pr-muted)]">
                    {t.navGear}
                  </p>
                  {results.gearMatches.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => {
                        onSelectDetail({ kind: 'gear', data: g });
                        setOpen(false);
                      }}
                      className="w-full flex items-center gap-3 px-2.5 py-2 rounded-xl hover:bg-[var(--pr-secondary)] text-left transition-colors"
                    >
                      <AssetArtwork
                        imageUrl={g.imageUrl}
                        svgKey={g.svgKey}
                        alt={g.name}
                        rarity={g.rarity}
                        className="w-9 h-9 rounded-lg border border-[var(--pr-border)] shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-[var(--pr-text)] truncate">
                          {g.name}
                        </p>
                        <p className="text-[11px] text-[var(--pr-muted)] truncate">
                          {g.slot} · {g.primaryStat}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {results.itemMatches.length > 0 && (
                <div className="p-2">
                  <p className="px-2.5 py-1 text-[11px] font-semibold text-[var(--pr-muted)]">
                    {t.navMaterials}
                  </p>
                  {results.itemMatches.map((it) => (
                    <button
                      key={it.id}
                      type="button"
                      onClick={() => {
                        onSelectDetail({ kind: 'item', data: it });
                        setOpen(false);
                      }}
                      className="w-full flex items-center gap-3 px-2.5 py-2 rounded-xl hover:bg-[var(--pr-secondary)] text-left transition-colors"
                    >
                      <AssetArtwork
                        imageUrl={it.imageUrl}
                        svgKey={it.svgKey}
                        alt={it.name}
                        rarity={it.rarity}
                        className="w-9 h-9 rounded-lg border border-[var(--pr-border)] shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-[var(--pr-text)] truncate">
                          {it.name}
                        </p>
                        <p className="text-[11px] text-[var(--pr-muted)] truncate">
                          {it.category}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {results.codeMatches.length > 0 && (
                <div className="p-2">
                  <p className="px-2.5 py-1 text-[11px] font-semibold text-[var(--pr-muted)]">
                    {t.navCodes}
                  </p>
                  {results.codeMatches.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        onNavigate('codes');
                        setOpen(false);
                      }}
                      className="w-full flex items-center gap-3 px-2.5 py-2 rounded-xl hover:bg-[var(--pr-secondary)] text-left transition-colors"
                    >
                      <div className="w-9 h-9 rounded-lg bg-[var(--pr-secondary)] border border-[var(--pr-border)] flex items-center justify-center shrink-0">
                        <Ticket className="w-4 h-4 text-[#3B82F6]" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-mono font-bold text-[#60A5FA] truncate">
                          {c.code}
                        </p>
                        <p className="text-[11px] text-[var(--pr-muted)] truncate">
                          {c.rewards}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
