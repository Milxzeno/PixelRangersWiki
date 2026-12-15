import type { ReactNode } from 'react';

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  action?: ReactNode;
}

export function SectionHeader({ title, subtitle, icon, action }: SectionHeaderProps) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div className="flex items-start gap-2.5 min-w-0">
        {icon && (
          <span className="mt-0.5 text-[#3B82F6] shrink-0" aria-hidden="true">
            {icon}
          </span>
        )}
        <div className="min-w-0">
          <h2 className="text-base sm:text-lg font-bold font-display text-[var(--pr-text)] tracking-tight truncate">
            {title}
          </h2>
          {subtitle && (
            <p className="text-xs text-[var(--pr-muted)] mt-0.5 line-clamp-1">{subtitle}</p>
          )}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
