import { useMemo, useState } from 'react';
import { Check, CheckCircle2, Copy, Pencil, Plus, Search, Trash2, Upload } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useWikiTranslator } from '../../hooks/useWikiTranslator';
import { getText } from '../../lib/i18n';
import { translateWikiTextSync } from '../../lib/wikiTranslate';
import type { CodeStatus, WikiCode } from '../../types/wiki';

interface CodesTabProps {
  codes: WikiCode[];
  loading: boolean;
  isUsingLiveDb: boolean;
  isUsingLiveCodes?: boolean;
  missingCodesCount?: number;
  onSyncCodes?: () => Promise<void>;
  onRequireAuth: () => void;
  onDeleteCode: (codeId: string) => Promise<void>;
  onAdminAdd: () => void;
  onAdminEdit: (code: WikiCode) => void;
}

export function CodesTab({
  codes,
  loading,
  isUsingLiveDb,
  isUsingLiveCodes = false,
  missingCodesCount = 0,
  onSyncCodes,
  onRequireAuth,
  onDeleteCode,
  onAdminAdd,
  onAdminEdit,
}: CodesTabProps) {
  const { user, isAdmin, tracker, toggleRedeemedCode } = useAuth();
  const { lang } = useLanguage();
  const { tr } = useWikiTranslator();
  const t = getText(lang);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | CodeStatus>('All');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return codes.filter((c) => {
      if (statusFilter !== 'All' && c.status !== statusFilter) return false;
      if (
        q &&
        !(c.code || '').toLowerCase().includes(q) &&
        !(c.rewards || '').toLowerCase().includes(q) &&
        !(c.requirement || '').toLowerCase().includes(q) &&
        !translateWikiTextSync(c.rewards, lang).text.toLowerCase().includes(q) &&
        !translateWikiTextSync(c.requirement, lang).text.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [codes, search, statusFilter, lang]);

  const handleCopy = async (codeObj: WikiCode) => {
    try {
      await navigator.clipboard.writeText(codeObj.code);
      setCopiedId(codeObj.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Fallback ignored if clipboard denied
    }
  };

  const handleToggleRedeemed = (codeId: string) => {
    if (!user) {
      onRequireAuth();
      return;
    }
    void toggleRedeemedCode(codeId);
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[var(--pr-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchCodes}
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-[var(--pr-sidebar)] border border-[var(--pr-border)] rounded-xl text-[var(--pr-text)] placeholder:text-[var(--pr-muted)]/60 focus:outline-none focus:border-[#3B82F6] transition-colors"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1 p-1 bg-[var(--pr-sidebar)] border border-[var(--pr-border)] rounded-xl w-fit">
            {(['All', 'Active', 'Expired'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === status
                    ? 'bg-[#3B82F6] text-white font-semibold shadow-sm'
                    : 'text-[var(--pr-muted)] hover:text-[var(--pr-text)] hover:bg-[var(--pr-card)]'
                }`}
              >
                {status === 'All' ? (lang === 'th' ? 'ทั้งหมด' : 'All') : tr(status)}
              </button>
            ))}
          </div>

          {isAdmin && isUsingLiveCodes && missingCodesCount > 0 && onSyncCodes && (
            <button
              type="button"
              disabled={syncing}
              onClick={async () => {
                setSyncing(true);
                try {
                  await onSyncCodes();
                } finally {
                  setSyncing(false);
                }
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-xl disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Upload className="w-3.5 h-3.5" />
              เพิ่มโค้ดใหม่ ({missingCodesCount})
            </button>
          )}

          {isAdmin && (
            <button
              type="button"
              onClick={onAdminAdd}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold bg-[#3B82F6] hover:bg-[#2563EB] text-white rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              {t.addCode}
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-24 bg-[var(--pr-card)] border border-[var(--pr-border)] rounded-2xl animate-pulse"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-[var(--pr-card)] border border-[var(--pr-border)] rounded-2xl p-10 text-center space-y-2">
          <p className="text-base font-semibold text-[var(--pr-text)]">{t.noCodes}</p>
          <p className="text-sm text-[var(--pr-muted)]">{t.noCodesDesc}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => {
            const isRedeemed = tracker?.redeemedCodes.includes(item.id) ?? false;
            const isCopied = copiedId === item.id;
            const isActive = item.status === 'Active';

            return (
              <article
                key={item.id}
                className={`bg-[var(--pr-card)] border rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all duration-150 ${
                  isRedeemed
                    ? 'border-[#8B5CF6]/40 opacity-80'
                    : 'border-[var(--pr-border)] hover:border-[#3B82F6]/50 hover:bg-[var(--pr-secondary)]'
                }`}
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-3">
                    <code className="px-2.5 py-1 rounded-lg bg-[var(--pr-sidebar)] border border-[var(--pr-border)] text-base sm:text-lg font-bold font-mono tracking-wide text-[#60A5FA]">
                      {item.code}
                    </code>
                    <span
                      className={`text-xs font-semibold ${
                        isActive ? 'text-emerald-400' : 'text-[var(--pr-muted)]'
                      }`}
                    >
                      {tr(item.status)}
                    </span>
                    <span className="text-[var(--pr-border)] text-xs" aria-hidden="true">·</span>
                    <span className="text-xs text-[var(--pr-muted)]">{tr(item.addedDate)}</span>
                  </div>

                  <p className="text-sm font-medium text-[var(--pr-text)] pt-0.5">{tr(item.rewards)}</p>
                  <p className="text-xs text-[var(--pr-muted)]">
                    {t.requirement}: {tr(item.requirement)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleCopy(item)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#3B82F6] hover:bg-[#2563EB] text-white rounded-xl transition-colors whitespace-nowrap"
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        {t.copied}
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        {t.copyCode}
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleToggleRedeemed(item.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-xl border transition-colors whitespace-nowrap ${
                      isRedeemed
                        ? 'bg-[#8B5CF6]/20 border-[#8B5CF6]/50 text-[#DDD6FE]'
                        : 'bg-[var(--pr-sidebar)] border-[var(--pr-border)] text-[var(--pr-muted)] hover:text-[var(--pr-text)] hover:border-[#3B82F6]/40'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {isRedeemed ? t.redeemed : t.markRedeemed}
                  </button>

                  {isAdmin && (
                    <button
                      type="button"
                      aria-label={`Edit ${item.code}`}
                      onClick={() => onAdminEdit(item)}
                      className="p-2 text-[var(--pr-muted)] hover:text-[#60A5FA] rounded-lg hover:bg-[var(--pr-sidebar)] transition-colors"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                  )}

                  {isAdmin && isUsingLiveDb && !item.isExample && (
                    confirmDeleteId === item.id ? (
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmDeleteId(null);
                          void onDeleteCode(item.id);
                        }}
                        className="px-2.5 py-1.5 text-xs font-semibold bg-rose-500 text-white rounded-lg hover:bg-rose-400"
                      >
                        {t.confirmDelete}
                      </button>
                    ) : (
                      <button
                        type="button"
                        aria-label={`Delete ${item.code}`}
                        onClick={() => setConfirmDeleteId(item.id)}
                        className="p-2 text-[var(--pr-muted)] hover:text-rose-400 rounded-lg hover:bg-rose-500/10 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
