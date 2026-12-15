import { useEffect } from 'react';
import { Bookmark, CheckCircle2, LayoutDashboard, LogIn, LogOut, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { getText } from '../lib/i18n';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onOpenAdminDashboard: () => void;
}

export function AuthModal({ open, onClose, onOpenAdminDashboard }: AuthModalProps) {
  const {
    user,
    isAdmin,
    tracker,
    authError,
    isSigningIn,
    signInWithGoogle,
    signOut,
    clearAuthError,
  } = useAuth();
  const { lang } = useLanguage();
  const t = getText(lang);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#060913]/80 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-in w-full max-w-md bg-[var(--pr-card)] border border-[var(--pr-border)] rounded-2xl shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-4 bg-[var(--pr-sidebar)] border-b border-[var(--pr-border)]">
          <h2 id="auth-modal-title" className="text-lg font-bold font-display text-[var(--pr-text)]">
            {user ? 'Ranger Account' : t.signIn}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 text-[var(--pr-muted)] hover:text-[var(--pr-text)] rounded-lg hover:bg-[var(--pr-secondary)] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {authError && (
            <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start justify-between gap-3">
              <span>{authError}</span>
              <button
                type="button"
                onClick={clearAuthError}
                className="text-rose-200 underline shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          {!user ? (
            <>
              <p className="text-sm text-[var(--pr-muted)] leading-relaxed">
                {t.signInPrompt}
              </p>

              <div className="bg-[var(--pr-secondary)] border border-[var(--pr-border)] rounded-xl p-4 space-y-2.5 text-xs text-[var(--pr-text)]">
                <div className="flex items-center gap-2.5">
                  <Bookmark className="w-4 h-4 text-[#3B82F6] shrink-0" />
                  <span>{t.savedEntries}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#8B5CF6] shrink-0" />
                  <span>{t.codesUsed}</span>
                </div>
              </div>

              <button
                type="button"
                disabled={isSigningIn}
                onClick={signInWithGoogle}
                className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-3 text-sm font-semibold bg-[#3B82F6] text-white rounded-xl hover:bg-[#2563EB] disabled:opacity-60 transition-colors shadow-sm"
              >
                <LogIn className="w-4 h-4" />
                {isSigningIn ? t.signingIn : t.continueGoogle}
              </button>
            </>
          ) : (
            <>
              <div className="flex items-center gap-4">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'Player'}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-xl object-cover border border-[var(--pr-border)]"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-xl bg-[#3B82F6]/15 border border-[#3B82F6]/35 flex items-center justify-center text-[#60A5FA] font-bold text-lg font-display">
                    {(user.displayName || 'R')[0].toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-base font-semibold text-[var(--pr-text)] truncate">
                    {user.displayName || 'Pixel Ranger'}
                  </p>
                  <p className="text-xs text-[var(--pr-muted)] truncate">
                    {user.email} · {isAdmin ? 'Admin' : 'Member'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-[var(--pr-secondary)] border border-[var(--pr-border)] rounded-xl p-3.5">
                  <p className="text-xs text-[var(--pr-muted)]">{t.bookmarks}</p>
                  <p className="text-xl font-bold font-mono text-[var(--pr-text)] mt-0.5">
                    {tracker?.bookmarkedIds.length ?? 0}
                  </p>
                </div>
                <div className="bg-[var(--pr-secondary)] border border-[var(--pr-border)] rounded-xl p-3.5">
                  <p className="text-xs text-[var(--pr-muted)]">{t.codesRedeemed}</p>
                  <p className="text-xl font-bold font-mono text-[var(--pr-text)] mt-0.5">
                    {tracker?.redeemedCodes.length ?? 0}
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAdminDashboard();
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold bg-[#3B82F6] text-white rounded-xl hover:bg-[#2563EB] transition-colors"
                  >
                    <LayoutDashboard className="w-4 h-4" />
                    {t.adminDashboard}
                  </button>
                )}
                <button
                  type="button"
                  onClick={signOut}
                  className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium bg-rose-500/10 border border-rose-500/25 text-rose-300 rounded-xl hover:bg-rose-500/20 transition-colors ${
                    isAdmin ? '' : 'w-full'
                  }`}
                >
                  <LogOut className="w-4 h-4" />
                  {t.signOut}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
