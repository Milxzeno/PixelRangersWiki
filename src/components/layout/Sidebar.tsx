import {
  Bookmark,
  CheckCircle2,
  GitBranch,
  Home,
  LayoutDashboard,
  Ticket,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { getText } from '../../lib/i18n';
import type { WikiPage } from '../../types/wiki';
import {
  PixelChestIllustration,
  PixelCrystalIcon,
  PixelRangerIcon,
  PixelSwordsIcon,
  PixelTrophyIcon,
} from '../ui/PixelIcons';

interface SidebarProps {
  activePage: WikiPage;
  isAdminView: boolean;
  counts: {
    units: number;
    gear: number;
    items: number;
    codes: number;
    evolution?: number;
  };
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onNavigate: (page: WikiPage) => void;
  onOpenAuth: () => void;
  onOpenAdmin: () => void;
}

export function Sidebar({
  activePage,
  isAdminView,
  counts,
  mobileOpen,
  onCloseMobile,
  onNavigate,
  onOpenAuth,
  onOpenAdmin,
}: SidebarProps) {
  const { user, isAdmin, tracker } = useAuth();
  const { lang } = useLanguage();
  const t = getText(lang);

  const navItems: Array<{
    id: WikiPage;
    label: string;
    renderIcon: (active: boolean) => React.ReactNode;
    badge?: number;
  }> = [
    {
      id: 'home',
      label: t.navHome,
      renderIcon: (active) => (
        <Home
          className={`w-4 h-4 shrink-0 transition-colors ${
            active ? 'text-[#3B82F6]' : 'text-[var(--pr-muted)]'
          }`}
        />
      ),
    },
    {
      id: 'units',
      label: t.navUnits,
      renderIcon: () => <PixelRangerIcon className="w-5 h-5 shrink-0" />,
      badge: counts.units,
    },
    {
      id: 'gear',
      label: t.navGear,
      renderIcon: () => <PixelSwordsIcon className="w-5 h-5 shrink-0" />,
      badge: counts.gear,
    },
    {
      id: 'items',
      label: t.navMaterials,
      renderIcon: () => <PixelCrystalIcon className="w-5 h-5 shrink-0" />,
      badge: counts.items,
    },
    {
      id: 'tierlist',
      label: t.navTierlist,
      renderIcon: () => <PixelTrophyIcon className="w-5 h-5 shrink-0" />,
    },
    {
      id: 'codes',
      label: t.navCodes,
      renderIcon: (active) => (
        <Ticket
          className={`w-4 h-4 shrink-0 transition-colors ${
            active ? 'text-[#3B82F6]' : 'text-[var(--pr-muted)]'
          }`}
        />
      ),
      badge: counts.codes,
    },
    {
      id: 'evolution',
      label: t.navEvolution,
      renderIcon: (active) => (
        <GitBranch
          className={`w-4 h-4 shrink-0 transition-colors ${
            active ? 'text-[#8B5CF6]' : 'text-[#A78BFA]/80'
          }`}
        />
      ),
      badge: counts.evolution,
    },
  ];

  const handleSelect = (page: WikiPage) => {
    onNavigate(page);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="h-full flex flex-col justify-between gap-4 p-4 overflow-y-auto">
      <div className="space-y-5">
        {/* Brand Logo */}
        <div className="flex items-center justify-between gap-2 px-1.5 pt-1">
          <button
            type="button"
            onClick={() => handleSelect('home')}
            className="flex items-center text-left group"
          >
            <div className="min-w-0">
              <p className="text-sm font-extrabold font-display text-[var(--pr-text)] leading-tight group-hover:text-[#3B82F6] transition-colors">
                Pixel Rangers
              </p>
              <p className="text-[11px] font-medium text-[var(--pr-muted)] leading-tight">
                Game Wiki
              </p>
            </div>
          </button>

          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 text-[var(--pr-muted)] hover:text-[var(--pr-text)] rounded-lg hover:bg-[var(--pr-secondary)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav aria-label="Sidebar wiki navigation" className="space-y-1">
          {navItems.map((item) => {
            const active = !isAdminView && activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`relative w-full flex items-center justify-between px-3 py-2.5 text-sm rounded-xl transition-all duration-150 ${
                  active
                    ? 'bg-[#3B82F6]/15 text-[var(--pr-text)] font-semibold border border-[#3B82F6]/35 shadow-sm'
                    : 'text-[var(--pr-muted)] hover:bg-[var(--pr-card)] hover:text-[var(--pr-text)] border border-transparent'
                }`}
              >
                {active && (
                  <span
                    className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[#3B82F6]"
                    aria-hidden="true"
                  />
                )}
                <span className="flex items-center gap-2.5 min-w-0 pl-1">
                  {item.renderIcon(active)}
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.badge === 'number' && (
                  <span
                    className={`text-[11px] font-mono tabular-nums px-1.5 py-0.5 rounded-md ${
                      active
                        ? 'bg-[#3B82F6]/20 text-[#60A5FA]'
                        : 'text-[var(--pr-muted)]/80'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Player Tracker Snapshot */}
        {user && (
          <div className="bg-[var(--pr-card)] border border-[var(--pr-border)] rounded-2xl p-3.5 space-y-2">
            <p className="text-[11px] font-semibold text-[var(--pr-muted)]">
              {t.playerTracker}
            </p>
            <div className="flex items-center justify-between text-xs text-[var(--pr-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <Bookmark className="w-3.5 h-3.5 text-[#3B82F6]" />
                {t.savedEntries}
              </span>
              <span className="font-mono tabular-nums font-semibold text-[var(--pr-text)]">
                {tracker?.bookmarkedIds.length ?? 0}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs text-[var(--pr-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#8B5CF6]" />
                {t.codesUsed}
              </span>
              <span className="font-mono tabular-nums font-semibold text-[var(--pr-text)]">
                {tracker?.redeemedCodes.length ?? 0}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Community / Admin Card with Pixel-Art Treasure Chest */}
      <div className="space-y-3 pt-2">
        {isAdmin && (
          <button
            type="button"
            onClick={() => {
              onOpenAdmin();
              onCloseMobile();
            }}
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-semibold bg-[#8B5CF6] hover:bg-[#7C3AED] text-white rounded-xl transition-colors shadow-sm"
          >
            <LayoutDashboard className="w-4 h-4 shrink-0" />
            {t.openAdminDashboard}
          </button>
        )}

        <div className="bg-[var(--pr-card)] border border-[var(--pr-border)] rounded-2xl p-3.5 space-y-2.5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[var(--pr-bg)] border border-[var(--pr-border)] flex items-center justify-center shrink-0">
              <PixelChestIllustration className="w-9 h-9" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold font-display text-[var(--pr-text)] truncate">
                {t.communityCardTitle}
              </p>
              <p className="text-[11px] text-[var(--pr-muted)] leading-snug line-clamp-2">
                {t.communityCardDesc}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              onOpenAuth();
              onCloseMobile();
            }}
            className="w-full px-3 py-1.5 text-xs font-semibold bg-[var(--pr-secondary)] hover:bg-[#3B82F6] text-[var(--pr-text)] hover:text-white border border-[var(--pr-border)] hover:border-transparent rounded-lg transition-colors"
          >
            {user ? t.accountSettings : t.signInGoogle}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Left Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 bg-[var(--pr-sidebar)] border-r border-[var(--pr-border)] sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile / Tablet Slide-over Sidebar */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Wiki navigation drawer"
        >
          <div
            className="fixed inset-0 bg-[#060913]/75 backdrop-blur-sm"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full bg-[var(--pr-sidebar)] border-r border-[var(--pr-border)] shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
