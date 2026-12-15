import { ArrowRight, Award, GitBranch, LayoutDashboard, Palette } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { HERO_BANNER_IMAGE } from '../../data/exampleWikiData';
import { useWikiTranslator } from '../../hooks/useWikiTranslator';
import { getText } from '../../lib/i18n';
import { resolveAssetImageSrc } from '../../lib/robloxAsset';
import type { WikiBannerConfig, WikiPage } from '../../types/wiki';
import { Button } from '../ui/Button';

interface HeroBannerProps {
  bannerConfig: WikiBannerConfig;
  counts: {
    units: number;
    gear: number;
    items: number;
    activeCodes: number;
    evolution: number;
  };
  onNavigate: (page: WikiPage) => void;
  onOpenAdminBanner: () => void;
  onOpenAdminDashboard: () => void;
}

export function HeroBanner({
  bannerConfig,
  counts,
  onNavigate,
  onOpenAdminBanner,
  onOpenAdminDashboard,
}: HeroBannerProps) {
  const { isAdmin } = useAuth();
  const { lang } = useLanguage();
  const { tr } = useWikiTranslator();
  const t = getText(lang);

  const subtitle = bannerConfig.subtitle?.trim()
    ? tr(bannerConfig.subtitle)
    : t.heroSubtitleDefault;

  return (
    <section className="relative rounded-2xl border border-[var(--pr-border)] overflow-hidden bg-[#111A30] min-h-[240px] sm:min-h-[290px] lg:min-h-[320px] flex items-end shadow-xl">
      <img
        src={resolveAssetImageSrc(bannerConfig.imageUrl) || HERO_BANNER_IMAGE}
        alt={bannerConfig.title || 'Pixel Rangers Wiki'}
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center"
      />
      <div
        className="absolute inset-0 bg-gradient-to-r from-[#0B1020]/95 via-[#0B1020]/70 to-[#0B1020]/20"
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 bg-gradient-to-t from-[#0B1020]/95 via-transparent to-[#0B1020]/25"
        aria-hidden="true"
      />

      <div className="relative w-full p-5 sm:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-3 max-w-xl">
          <div className="space-y-1">
            <p className="text-xs font-semibold tracking-wide text-[#60A5FA]">
              {bannerConfig.title || 'Pixel Rangers Wiki'}
            </p>
            <p className="text-xs text-[#94A3B8]">{subtitle}</p>
          </div>

          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold font-display tracking-tight text-[#F1F5F9] [text-wrap:balance] drop-shadow">
            {t.heroHeading}
          </h1>

          <p className="text-xs sm:text-sm text-[#F1F5F9]/85 leading-relaxed max-w-lg">
            {t.heroDescription}
          </p>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <Button
              variant="primary"
              size="md"
              onClick={() => onNavigate('units')}
            >
              {t.browseUnits}
              <ArrowRight className="w-4 h-4" />
            </Button>

            <Button
              variant="secondary"
              size="md"
              className="!bg-[#17233D]/90 !border-[#293957] !text-[#F1F5F9] hover:!bg-[#1C2947]"
              onClick={() => onNavigate('tierlist')}
            >
              <Award className="w-4 h-4 text-[#8B5CF6]" />
              {t.viewTierlist}
            </Button>

            <Button
              variant="secondary"
              size="md"
              className="!bg-[#17233D]/90 !border-[#8B5CF6]/45 !text-[#F1F5F9] hover:!bg-[#1C2947]"
              onClick={() => onNavigate('evolution')}
            >
              <GitBranch className="w-4 h-4 text-[#A78BFA]" />
              {t.navEvolution}
            </Button>
          </div>
        </div>

        <div className="flex flex-col sm:items-end gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono tabular-nums text-[#94A3B8] bg-[#0B1020]/75 backdrop-blur-md border border-[#293957] rounded-xl px-3.5 py-2">
            <span className="text-[#F1F5F9]">{counts.units} Units</span>
            <span className="text-[#293957]" aria-hidden="true">/</span>
            <span className="text-[#F1F5F9]">{counts.gear} Gear</span>
            <span className="text-[#293957]" aria-hidden="true">/</span>
            <span className="text-[#F1F5F9]">
              {counts.items} {t.materials}
            </span>
            <span className="text-[#293957]" aria-hidden="true">/</span>
            <span className="text-[#C4B5FD]">
              {counts.evolution} EVO
            </span>
            <span className="text-[#293957]" aria-hidden="true">/</span>
            <span className="text-emerald-400">
              {counts.activeCodes} {t.activeCodes}
            </span>
          </div>

          {isAdmin && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onOpenAdminBanner}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#17233D]/95 hover:bg-[#1C2947] text-[#F1F5F9] border border-[#293957] rounded-xl backdrop-blur-md transition-colors whitespace-nowrap"
              >
                <Palette className="w-3.5 h-3.5 text-[#3B82F6]" />
                เปลี่ยนป้าย Banner
              </button>
              <button
                type="button"
                onClick={onOpenAdminDashboard}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#8B5CF6] hover:bg-[#7C3AED] text-white rounded-xl shadow-md transition-colors whitespace-nowrap"
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                {t.adminDashboard}
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
