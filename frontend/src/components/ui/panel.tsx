import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn('rounded-panel border border-border bg-surface shadow-card', className)}>
      {children}
    </div>
  );
}

/**
 * v2 grouped inset list: one bordered container, rows separated by a hairline,
 * nothing under the last row. Replaces stacks of individually bordered rows.
 */
export function GroupedList({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        'overflow-hidden rounded-panel border border-border bg-surface shadow-card',
        '[&>*]:border-b [&>*]:border-border2 [&>*:last-child]:border-b-0',
        className
      )}
    >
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
