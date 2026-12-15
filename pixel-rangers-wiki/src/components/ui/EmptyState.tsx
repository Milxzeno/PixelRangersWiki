import type { ReactNode } from 'react';

interface EmptyStateProps {
  title: string;
  description: string;
  icon?: ReactNode;
  action?: ReactNode;
}

export function EmptyState({ title, description, icon, action }: EmptyStateProps) {
  return (
    <div className="bg-[var(--pr-card)] border border-[var(--pr-border)] rounded-2xl p-10 text-center space-y-3">
      {icon && (
        <div className="mx-auto w-11 h-11 rounded-xl bg-[var(--pr-secondary)] border border-[var(--pr-border)] flex items-center justify-center text-[var(--pr-muted)]">
          {icon}
        </div>
      )}
      <div className="space-y-1">
        <p className="text-base font-semibold text-[var(--pr-text)]">{title}</p>
        <p className="text-sm text-[var(--pr-muted)] max-w-md mx-auto">{description}</p>
      </div>
      {action && <div className="pt-1 flex justify-center">{action}</div>}
    </div>
  );
}
