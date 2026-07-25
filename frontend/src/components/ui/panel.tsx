import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn('rounded-panel border border-border bg-surface shadow-card', className)}>
      {children}
    </div>
  );
}

interface PanelHeaderProps {
  title: string;
  sub?: string;
  action?: ReactNode;
  className?: string;
}

export function PanelHeader({ title, sub, action, className }: PanelHeaderProps) {
  return (
    <div
      className={cn(
        'flex items-center justify-between gap-3 border-b border-border2 px-5 py-[18px]',
        className
      )}
    >
      <div className="min-w-0">
        <h2 className="text-panel-title font-bold text-ink">{title}</h2>
        {sub && <p className="mt-0.5 text-[12.5px] text-ink3">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

/**
 * Marks a figure that belongs to a feature still to ship, so demo values are
 * never mistaken for live practice data. Remove each one as its endpoint lands.
 */
export function PreviewBadge({ note, className }: { note?: string; className?: string }) {
  return (
    <span
      title={note ? `Preview — ${note}` : 'Preview — sample values until this feature ships'}
      className={cn(
        'rounded-pill bg-surface2 px-[7px] py-[3px] text-[9.5px] font-semibold uppercase tracking-[0.08em] text-ink3',
        className
      )}
    >
      Preview
    </span>
  );
}
