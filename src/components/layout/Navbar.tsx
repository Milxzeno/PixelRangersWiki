import { Menu, Moon, Sun, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import { getText } from '../../lib/i18n';
import type { WikiCode, WikiGear, WikiItem, WikiPage, WikiUnit } from '../../types/wiki';
import type { DetailSelection } from '../DetailModal';
import { SearchInput } from './SearchInput';

interface NavbarProps {
  units: WikiUnit[];
  gear: WikiGear[];
  items: WikiItem[];
  codes: WikiCode[];
  onOpenMobileMenu: () => void;
  onSelectDetail: (selection: DetailSelection) => void;
  onNavigate: (page: WikiPage) => void;
  onOpenAuth: () => void;
}

export function Navbar({
  units,
  gear,
  items,
  codes,
  onOpenMobileMenu,
  onSelectDetail,
  onNavigate,
  onOpenAuth,
}: NavbarProps) {
  const { user, authReady } = useAuth();
  const { lang, toggleLang } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const t = getText(lang);

  return (
    <header className="sticky top-0 z-40 bg-[var(--pr-sidebar)]/90 backdrop-blur-xl border-b border-[var(--pr-border)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3 sm:gap-5">
        {/* Mobile Sidebar Toggle + Mobile Brand */}
        <div className="flex items-center gap-2.5 lg:hidden shrink-0">
          <button
            type="button"
            aria-label="Open navigation menu"
            onClick={onOpenMobileMenu}
            className="p-2 rounded-xl bg-[var(--pr-card)] border border-[var(--pr-border)] text-[var(--pr-text)] hover:border-[#3B82F6]/60 transition-colors"
          >
            <Menu className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="hidden sm:flex items-center text-left"
          >
            <span className="text-sm font-extrabold font-display text-[var(--pr-text)] whitespace-nowrap">
              Pixel Rangers
            </span>
          </button>
        </div>

        {/* Global Search Bar */}
        <div className="flex-1 flex items-center">
          <SearchInput
            units={units}
            gear={gear}
            items={items}
            codes={codes}
            onSelectDetail={onSelectDetail}
            onNavigate={onNavigate}
          />
        </div>

        {/* Right Controls: Language + Theme Toggle + User Profile */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleLang}
            aria-label="Switch language"
            className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-semibold rounded-xl bg-[var(--pr-card)] border border-[var(--pr-border)] text-[var(--pr-muted)] hover:border-[#3B82F6]/60 hover:text-[var(--pr-text)] transition-colors whitespace-nowrap shrink-0"
          >
            <span className={lang === 'th' ? 'text-[#3B82F6]' : 'opacity-60'}>TH</span>
            <span className="text-[var(--pr-border)]" aria-hidden="true">/</span>
            <span className={lang === 'en' ? 'text-[#3B82F6]' : 'opacity-60'}>EN</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={t.toggleTheme}
            title={t.toggleTheme}
            className="p-2 rounded-xl bg-[var(--pr-card)] border border-[var(--pr-border)] text-[var(--pr-muted)] hover:text-[var(--pr-text)] hover:border-[#3B82F6]/60 transition-colors shrink-0"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenAuth}
            className="inline-flex items-center gap-2 pl-2 pr-3 py-1.5 text-xs font-semibold rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] text-white transition-colors whitespace-nowrap shrink-0 shadow-sm"
          >
            {user?.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName || 'User'}
                referrerPolicy="no-referrer"
                className="w-5 h-5 rounded-full object-cover border border-white/30"
              />
            ) : (
              <span className="w-5 h-5 rounded-full bg-white/15 flex items-center justify-center">
                <User className="w-3 h-3" />
              </span>
            )}
            <span className="hidden sm:inline">
              {!authReady
                ? t.loading
                : user
                  ? (user.displayName || t.account).split(' ')[0]
                  : t.signIn}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
