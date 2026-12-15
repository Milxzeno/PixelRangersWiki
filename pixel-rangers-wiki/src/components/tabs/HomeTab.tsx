import { GitBranch } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { getText } from '../../lib/i18n';
import type {
  TierRowConfig,
  WikiBannerConfig,
  WikiCode,
  WikiGear,
  WikiItem,
  WikiPage,
  WikiUnit,
} from '../../types/wiki';
import { CategoryCard } from '../home/CategoryCard';
import { HeroBanner } from '../home/HeroBanner';
import { RecentUpdates } from '../home/RecentUpdates';
import {
  PixelCrystalIcon,
  PixelRangerIcon,
  PixelSwordsIcon,
  PixelTrophyIcon,
} from '../ui/PixelIcons';
import { SectionHeader } from '../ui/SectionHeader';
import { HomeSectionSkeleton } from '../ui/Skeleton';

interface HomeTabProps {
  units: WikiUnit[];
  gear: WikiGear[];
  items: WikiItem[];
  codes: WikiCode[];
  evolutionUnitsCount: number;
  tierRows: TierRowConfig[];
  bannerConfig: WikiBannerConfig;
  loading: boolean;
  onNavigate: (page: WikiPage) => void;
  onOpenAdminBanner: () => void;
  onOpenAdminDashboard: () => void;
}

export function HomeTab({
  units,
  gear,
  items,
  codes,
  evolutionUnitsCount,
  tierRows,
  bannerConfig,
  loading,
  onNavigate,
  onOpenAdminBanner,
  onOpenAdminDashboard,
}: HomeTabProps) {
  const { lang } = useLanguage();
  const t = getText(lang);
  const activeCodesCount = codes.filter((c) => c.status === 'Active').length;

  if (loading && units.length === 0) {
    return <HomeSectionSkeleton />;
  }

  return (
    <div className="space-y-7 animate-page-in">
      <HeroBanner
        bannerConfig={bannerConfig}
        counts={{
          units: units.length,
          gear: gear.length,
          items: items.length,
          activeCodes: activeCodesCount,
          evolution: evolutionUnitsCount,
        }}
        onNavigate={onNavigate}
        onOpenAdminBanner={onOpenAdminBanner}
        onOpenAdminDashboard={onOpenAdminDashboard}
      />

      {/* Main Category Cards */}
      <section className="space-y-4">
        <SectionHeader title={t.categoriesHeading} />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          <CategoryCard
            title={t.navUnits}
            description={t.catUnitsDesc}
            countLabel={`${units.length}`}
            accent="purple"
            icon={<PixelRangerIcon className="w-11 h-11" />}
            onClick={() => onNavigate('units')}
          />
          <CategoryCard
            title={t.navGear}
            description={t.catGearDesc}
            countLabel={`${gear.length}`}
            accent="blue"
            icon={<PixelSwordsIcon className="w-11 h-11" />}
            onClick={() => onNavigate('gear')}
          />
          <CategoryCard
            title={t.navMaterials}
            description={t.catMaterialsDesc}
            countLabel={`${items.length}`}
            accent="purple"
            icon={<PixelCrystalIcon className="w-11 h-11" />}
            onClick={() => onNavigate('items')}
          />
          <CategoryCard
            title={t.navTierlist}
            description={t.catTierlistDesc}
            countLabel={`${tierRows.length} Tiers`}
            accent="amber"
            icon={<PixelTrophyIcon className="w-11 h-11" />}
            onClick={() => onNavigate('tierlist')}
          />
          <CategoryCard
            title={t.navEvolution}
            description={t.evolutionSystemTitle}
            countLabel={`${evolutionUnitsCount} EVO`}
            accent="cyan"
            icon={<GitBranch className="w-8 h-8 text-[#60A5FA]" />}
            onClick={() => onNavigate('evolution')}
          />
        </div>
      </section>

      {/* Latest Updates */}
      <section>
        <RecentUpdates
          units={units}
          gear={gear}
          items={items}
          codes={codes}
          evolutionUnitsCount={evolutionUnitsCount}
          onNavigate={onNavigate}
        />
      </section>
    </div>
  );
}
