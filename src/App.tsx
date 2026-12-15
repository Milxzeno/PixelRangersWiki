import { useMemo, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import {
  AdminDashboard,
  type AdminCollectionTab,
  type AdminEditTarget,
} from './components/AdminDashboard';
import { AuthModal } from './components/AuthModal';
import { DetailModal, type DetailSelection } from './components/DetailModal';
import { Navbar } from './components/layout/Navbar';
import { Sidebar } from './components/layout/Sidebar';
import { CodesTab } from './components/tabs/CodesTab';
import { GearTab } from './components/tabs/GearTab';
import { HomeTab } from './components/tabs/HomeTab';
import { ItemsTab } from './components/tabs/ItemsTab';
import { TierlistTab } from './components/tabs/TierlistTab';
import { UnitsTab } from './components/tabs/UnitsTab';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { ThemeProvider } from './context/ThemeContext';
import { useWikiData } from './hooks/useWikiData';
import { getText } from './lib/i18n';
import { isWorldBossGear, type WikiPage, type WikiUnit } from './types/wiki';

function WikiShell() {
  const { user, isAdmin } = useAuth();
  const { lang } = useLanguage();
  const t = getText(lang);
  const {
    units,
    gear,
    items,
    codes,
    gearSlots,
    itemCategories,
    showWorldBossGear,
    tierRows,
    tierUnitOrder,
    bannerConfig,
    loading,
    isUsingLiveDb,
    isUsingLiveCodes,
    missingRosterCount,
    missingCodesCount,
    saveUnit,
    deleteUnit,
    saveGear,
    deleteGear,
    saveItem,
    deleteItem,
    saveCode,
    deleteCode,
    saveSubtabs,
    saveWorldBossGearVisibility,
    saveTierRows,
    swapTierUnits,
    moveUnitTierAndOrder,
    saveBannerConfig,
    seedExamplesToFirestore,
    syncGameDataToFirestore,
    syncRosterUnitsToFirestore,
    syncCodesToFirestore,
  } = useWikiData();

  const visibleGear = useMemo(
    () => (showWorldBossGear || isAdmin ? gear : gear.filter((g) => !isWorldBossGear(g))),
    [gear, showWorldBossGear, isAdmin],
  );

  const [viewMode, setViewMode] = useState<'wiki' | 'admin'>('wiki');
  const [activePage, setActivePage] = useState<WikiPage>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selection, setSelection] = useState<DetailSelection>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [adminInitialTab, setAdminInitialTab] = useState<AdminCollectionTab>('units');
  const [adminEditTarget, setAdminEditTarget] = useState<AdminEditTarget>(null);

  const navigateToPage = (page: WikiPage) => {
    setViewMode('wiki');
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toAdminTab = (page: WikiPage): AdminCollectionTab => {
    if (page === 'units' || page === 'gear' || page === 'items' || page === 'tierlist' || page === 'codes') {
      return page;
    }
    return 'units';
  };

  const openAdminDashboard = (tab: AdminCollectionTab, edit: AdminEditTarget = null) => {
    setAdminInitialTab(tab);
    setAdminEditTarget(edit);
    setViewMode('admin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleMoveUnitTier = async (unit: WikiUnit, nextTier: string, nextOrder: string[]) => {
    await moveUnitTierAndOrder(unit, nextTier, nextOrder);
  };

  const activeCodesCount = codes.filter((c) => c.status === 'Active').length;

  const pageLabels: Record<WikiPage, string> = {
    home: t.navHome,
    units: t.navUnits,
    gear: t.navGear,
    items: t.navMaterials,
    tierlist: t.navTierlist,
    codes: t.navCodes,
  };

  const getPageCount = (page: WikiPage): number | null => {
    switch (page) {
      case 'units':
      case 'tierlist':
        return units.length;
      case 'gear':
        return visibleGear.length;
      case 'items':
        return items.length;
      case 'codes':
        return activeCodesCount;
      default:
        return null;
    }
  };

  const activePageCount = getPageCount(activePage);

  return (
    <div className="min-h-screen bg-[var(--pr-bg)] text-[var(--pr-text)] flex">
      {/* Persistent Left Sidebar (Fixed on Desktop, Slide-over Drawer on Mobile) */}
      <Sidebar
        activePage={activePage}
        isAdminView={viewMode === 'admin'}
        counts={{
          units: units.length,
          gear: visibleGear.length,
          items: items.length,
          codes: activeCodesCount,
        }}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onNavigate={navigateToPage}
        onOpenAuth={() => setAuthModalOpen(true)}
        onOpenAdmin={() => openAdminDashboard(toAdminTab(activePage))}
      />

      {/* Right Shell Column: Top Navbar + Content + Footer */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        <Navbar
          units={units}
          gear={visibleGear}
          items={items}
          codes={codes}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onSelectDetail={setSelection}
          onNavigate={navigateToPage}
          onOpenAuth={() => setAuthModalOpen(true)}
        />

        {viewMode === 'admin' && isAdmin ? (
          <main className="flex-1">
            <AdminDashboard
              initialTab={adminInitialTab}
              initialEdit={adminEditTarget}
              onBackToWiki={() => setViewMode('wiki')}
              isUsingLiveDb={isUsingLiveDb}
              units={units}
              gear={gear}
              items={items}
              codes={codes}
              gearSlots={gearSlots}
              itemCategories={itemCategories}
              showWorldBossGear={showWorldBossGear}
              onToggleWorldBossGear={saveWorldBossGearVisibility}
              tierRows={tierRows}
              bannerConfig={bannerConfig}
              onSaveSubtabs={saveSubtabs}
              onSaveTierRows={saveTierRows}
              onSaveBannerConfig={saveBannerConfig}
              onSaveUnit={saveUnit}
              onDeleteUnit={deleteUnit}
              onSaveGear={saveGear}
              onDeleteGear={deleteGear}
              onSaveItem={saveItem}
              onDeleteItem={deleteItem}
              onSaveCode={saveCode}
              onDeleteCode={deleteCode}
              onSeedExamples={seedExamplesToFirestore}
              onSyncGameData={syncGameDataToFirestore}
              missingRosterCount={missingRosterCount}
              onSyncRosterUnits={syncRosterUnitsToFirestore}
              missingCodesCount={missingCodesCount}
              onSyncCodes={syncCodesToFirestore}
            />
          </main>
        ) : (
          <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-7 space-y-6">
            {/* Breadcrumb Bar on Wiki Subpages */}
            {activePage !== 'home' && (
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-[var(--pr-border)]">
                <nav
                  aria-label="Breadcrumb"
                  className="flex items-center gap-1.5 text-xs text-[var(--pr-muted)] min-w-0"
                >
                  <button
                    type="button"
                    onClick={() => navigateToPage('home')}
                    className="hover:text-[var(--pr-text)] transition-colors whitespace-nowrap"
                  >
                    Pixel Rangers Wiki
                  </button>
                  <ChevronRight className="w-3.5 h-3.5 text-[var(--pr-border)] shrink-0" />
                  <span className="text-[var(--pr-text)] font-semibold truncate">
                    {pageLabels[activePage]}
                  </span>
                </nav>
                {activePageCount !== null && (
                  <span className="text-xs font-mono tabular-nums text-[var(--pr-muted)] shrink-0">
                    {activePageCount}
                  </span>
                )}
              </div>
            )}

            {activePage === 'home' && (
              <HomeTab
                units={units}
                gear={visibleGear}
                items={items}
                codes={codes}
                tierRows={tierRows}
                bannerConfig={bannerConfig}
                loading={loading}
                onNavigate={navigateToPage}
                onOpenAdminBanner={() => openAdminDashboard('banner')}
                onOpenAdminDashboard={() => openAdminDashboard('units')}
              />
            )}

            {activePage === 'units' && (
              <div className="animate-page-in">
                <UnitsTab
                  units={units}
                  tierRows={tierRows}
                  loading={loading}
                  isUsingLiveDb={isUsingLiveDb}
                  onSelectUnit={(unit) => setSelection({ kind: 'unit', data: unit })}
                  onDeleteUnit={deleteUnit}
                  onAdminAdd={() => openAdminDashboard('units', null)}
                  onAdminEdit={(unit) =>
                    openAdminDashboard('units', { tab: 'units', item: unit })
                  }
                />
              </div>
            )}

            {activePage === 'gear' && (
              <div className="animate-page-in">
                <GearTab
                  gear={visibleGear}
                  gearSlots={gearSlots}
                  showWorldBossGear={showWorldBossGear}
                  loading={loading}
                  isUsingLiveDb={isUsingLiveDb}
                  onSelectGear={(item) => setSelection({ kind: 'gear', data: item })}
                  onDeleteGear={deleteGear}
                  onAdminAdd={() => openAdminDashboard('gear', null)}
                  onAdminEdit={(item) => openAdminDashboard('gear', { tab: 'gear', item })}
                  onToggleWorldBossGear={saveWorldBossGearVisibility}
                />
              </div>
            )}

            {activePage === 'items' && (
              <div className="animate-page-in">
                <ItemsTab
                  items={items}
                  itemCategories={itemCategories}
                  loading={loading}
                  isUsingLiveDb={isUsingLiveDb}
                  onSelectItem={(item) => setSelection({ kind: 'item', data: item })}
                  onDeleteItem={deleteItem}
                  onAdminAdd={() => openAdminDashboard('items', null)}
                  onAdminEdit={(item) => openAdminDashboard('items', { tab: 'items', item })}
                />
              </div>
            )}

            {activePage === 'tierlist' && (
              <div className="animate-page-in">
                <TierlistTab
                  units={units}
                  tierRows={tierRows}
                  tierUnitOrder={tierUnitOrder}
                  onSelectUnit={(unit) => setSelection({ kind: 'unit', data: unit })}
                  onSaveTierRows={saveTierRows}
                  onMoveUnitTier={handleMoveUnitTier}
                  onSwapUnits={swapTierUnits}
                  onAdminQuickRank={() => openAdminDashboard('tierlist', null)}
                />
              </div>
            )}

            {activePage === 'codes' && (
              <div className="animate-page-in">
                <CodesTab
                  codes={codes}
                  loading={loading}
                  isUsingLiveDb={isUsingLiveDb}
                  isUsingLiveCodes={isUsingLiveCodes}
                  missingCodesCount={missingCodesCount}
                  onSyncCodes={syncCodesToFirestore}
                  onRequireAuth={() => setAuthModalOpen(true)}
                  onDeleteCode={deleteCode}
                  onAdminAdd={() => openAdminDashboard('codes', null)}
                  onAdminEdit={(code) => openAdminDashboard('codes', { tab: 'codes', item: code })}
                />
              </div>
            )}
          </main>
        )}

        {/* Quiet Footer */}
        <footer className="border-t border-[var(--pr-border)] bg-[var(--pr-sidebar)]/50 py-5 mt-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[var(--pr-muted)]">
            <p>{t.footerTitle}</p>
            <div className="flex items-center gap-4">
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => openAdminDashboard(toAdminTab(activePage))}
                  className="hover:text-[var(--pr-text)] transition-colors"
                >
                  {t.adminDashboard}
                </button>
              )}
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="hover:text-[var(--pr-text)] transition-colors"
              >
                {user ? t.account : t.signIn}
              </button>
            </div>
          </div>
        </footer>
      </div>

      <DetailModal
        selection={selection}
        tierRows={tierRows}
        onClose={() => setSelection(null)}
        onRequireAuth={() => setAuthModalOpen(true)}
      />

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onOpenAdminDashboard={() => openAdminDashboard(toAdminTab(activePage))}
      />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AuthProvider>
          <WikiShell />
        </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}
