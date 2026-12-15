import { ArrowRight, Clock, Ticket } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useWikiTranslator } from '../../hooks/useWikiTranslator';
import { getText } from '../../lib/i18n';
import type { WikiCode, WikiGear, WikiItem, WikiPage, WikiUnit } from '../../types/wiki';
import { SectionHeader } from '../ui/SectionHeader';

interface RecentUpdatesProps {
  units: WikiUnit[];
  gear: WikiGear[];
  items: WikiItem[];
  codes: WikiCode[];
  evolutionUnitsCount: number;
  onNavigate: (page: WikiPage) => void;
}

export function RecentUpdates({
  units,
  gear,
  items,
  codes,
  evolutionUnitsCount,
  onNavigate,
}: RecentUpdatesProps) {
  const { lang } = useLanguage();
  const { tr } = useWikiTranslator();
  const t = getText(lang);

  const activeCodes = codes.filter((c) => c.status === 'Active');
  const latestCode = activeCodes[0] ?? codes[0];

  const entries: Array<{
    id: string;
    badge: string;
    badgeTone: string;
    title: string;
    meta: string;
    page: WikiPage;
  }> = [
    ...activeCodes.slice(0, 2).map((code) => ({
      id: `code-${code.id}`,
      badge: t.navCodes,
      badgeTone: 'bg-[#8B5CF6]/15 text-[#A78BFA] border-[#8B5CF6]/30',
      title: `${code.code} — ${tr(code.rewards)}`,
      meta: tr(code.addedDate),
      page: 'codes' as WikiPage,
    })),
    {
      id: 'units-roster',
      badge: t.navUnits,
      badgeTone: 'bg-[#3B82F6]/15 text-[#60A5FA] border-[#3B82F6]/30',
      title: `${units.length} ${t.navUnits}`,
      meta: units[0] ? `${units[0].name} · Tier ${units[0].tier}` : t.catUnitsDesc,
      page: 'units',
    },
    {
      id: 'evolution-paths',
      badge: t.navEvolution,
      badgeTone: 'bg-[#8B5CF6]/15 text-[#C4B5FD] border-[#8B5CF6]/30',
      title: `${evolutionUnitsCount} ${t.navEvolution}`,
      meta: t.evolutionSystemTitle,
      page: 'evolution',
    },
    {
      id: 'gear-catalog',
      badge: t.navGear,
      badgeTone: 'bg-sky-500/15 text-sky-400 border-sky-500/30',
      title: `${gear.length} ${t.navGear}`,
      meta: gear[0] ? `${gear[0].name} (${tr(gear[0].slot)})` : t.catGearDesc,
      page: 'gear',
    },
    {
      id: 'items-catalog',
      badge: t.navMaterials,
      badgeTone: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
      title: `${items.length} ${t.navMaterials}`,
      meta: items[0] ? `${items[0].name} (${tr(items[0].category)})` : t.catMaterialsDesc,
      page: 'items',
    },
  ];

  return (
    <div className="bg-[var(--pr-card)] border border-[var(--pr-border)] rounded-2xl p-5 flex flex-col justify-between gap-5">
      <div className="space-y-4">
        <SectionHeader
          title={t.latestUpdates}
          subtitle={t.latestUpdatesDesc}
          icon={<Clock className="w-5 h-5" />}
        />

        <div className="space-y-2.5">
          {entries.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.page)}
              className="w-full p-3 rounded-xl bg-[var(--pr-bg)]/60 hover:bg-[var(--pr-secondary)] border border-[var(--pr-border)] hover:border-[#3B82F6]/50 text-left transition-all duration-150 flex items-center justify-between gap-3 group"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-block px-2 py-0.5 text-[10px] font-semibold rounded-md border ${item.badgeTone}`}
                  >
                    {item.badge}
                  </span>
                  <span className="text-[11px] text-[var(--pr-muted)] truncate">
                    {item.meta}
                  </span>
                </div>
                <p className="text-xs sm:text-sm font-semibold text-[var(--pr-text)] group-hover:text-[#3B82F6] transition-colors truncate">
                  {item.title}
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-[var(--pr-muted)] group-hover:text-[#3B82F6] group-hover:translate-x-0.5 transition-all shrink-0" />
            </button>
          ))}
        </div>
      </div>

      {/* Highlighted Codes Update Card */}
      <div className="rounded-xl bg-[#8B5CF6]/10 border border-[#8B5CF6]/35 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#8B5CF6]/20 border border-[#8B5CF6]/40 flex items-center justify-center shrink-0">
            <Ticket className="w-4 h-4 text-[#A78BFA]" />
          </div>
          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-2">
              <p className="text-xs font-bold text-[var(--pr-text)]">
                {t.codesUpdateTitle}
              </p>
              <span className="px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                {activeCodes.length} Active
              </span>
            </div>
            <p className="text-xs text-[var(--pr-muted)] truncate">
              {latestCode
                ? `${latestCode.code} · ${tr(latestCode.rewards)}`
                : t.codesUpdateDesc}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('codes')}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#8B5CF6] hover:bg-[#7C3AED] text-white rounded-xl transition-colors whitespace-nowrap shrink-0"
        >
          {t.viewAllCodes}
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
