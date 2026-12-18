import type { ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';

type AccentTone = 'blue' | 'purple' | 'cyan' | 'amber';

interface CategoryCardProps {
  title: string;
  description: string;
  countLabel: string;
  icon: ReactNode;
  accent: AccentTone;
  onClick: () => void;
}

const ACCENT_MAP: Record<AccentTone, { iconBg: string; borderHover: string; badge: string }> = {
  blue: {
    iconBg: 'bg-[#3B82F6]/15 border-[#3B82F6]/30',
    borderHover: 'hover:border-[#3B82F6]/65',
    badge: 'text-[#60A5FA]',
  },
  purple: {
    iconBg: 'bg-[#8B5CF6]/15 border-[#8B5CF6]/30',
    borderHover: 'hover:border-[#8B5CF6]/65',
    badge: 'text-[#A78BFA]',
  },
  cyan: {
    iconBg: 'bg-sky-500/15 border-sky-500/30',
    borderHover: 'hover:border-sky-400/65',
    badge: 'text-sky-400',
  },
  amber: {
    iconBg: 'bg-amber-500/15 border-amber-500/30',
    borderHover: 'hover:border-amber-400/65',
    badge: 'text-amber-400',
  },
};

export function CategoryCard({
  title,
  description,
  countLabel,
  icon,
  accent,
  onClick,
}: CategoryCardProps) {
  const style = ACCENT_MAP[accent];
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group text-left w-full bg-[var(--pr-card)] hover:bg-[var(--pr-secondary)] border border-[var(--pr-border)] ${style.borderHover} hover:-translate-y-0.5 rounded-2xl p-4 sm:p-5 shadow-sm hover:shadow-lg transition-all duration-150 flex flex-col justify-between gap-4`}
    >
      <div className="flex items-start justify-between gap-3">
        <div
          className={`w-14 h-14 rounded-xl border p-1 flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105 ${style.iconBg}`}
        >
          {icon}
        </div>
        <span className={`text-xs font-mono tabular-nums font-semibold ${style.badge}`}>
          {countLabel}
        </span>
      </div>

      <div className="space-y-1">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-bold font-display text-[var(--pr-text)] group-hover:text-[#3B82F6] transition-colors">
            {title}
          </h3>
          <ChevronRight className="w-4 h-4 text-[var(--pr-muted)] group-hover:text-[#3B82F6] group-hover:translate-x-0.5 transition-all shrink-0" />
        </div>
        <p className="text-xs text-[var(--pr-muted)] leading-relaxed line-clamp-2">
          {description}
        </p>
      </div>
    </button>
  );
}
