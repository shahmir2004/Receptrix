import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * The dashboard's grid-based table. Columns are a CSS grid template so header
 * and rows stay aligned; below md the caller collapses rows to stacked cards.
 */

export function TableHead({ columns, className }: { columns: string[]; className?: string }) {
  return (
    <div
      className={cn(
        'hidden border-b border-border2 bg-surface2 px-5 py-[11px] md:grid',
        className
      )}
    >
      {columns.map((column) => (
        <div key={column} className="text-th uppercase text-ink3">
          {column}
        </div>
      ))}
    </div>
  );
}

export function TableRow({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        'border-b border-border2 px-5 py-[13px] transition-colors last:border-b-0 hover:bg-surface2',
        // Below md the header row is hidden, so cells pair up two-across with
        // their own labels rather than stacking one per line.
        'grid grid-cols-2 gap-x-3 gap-y-2.5 md:items-center md:gap-0',
        className
      )}
    >
      {children}
    </div>
  );
}

/** Labels a cell on mobile, where the header row is hidden. */
export function Cell({
  label,
  className,
  children,
}: {
  label?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn('min-w-0', className)}>
      {label && <div className="mb-0.5 text-th uppercase text-ink3 md:hidden">{label}</div>}
      {children}
    </div>
  );
}

export function TableEmpty({ children }: { children: ReactNode }) {
  return <p className="px-5 py-12 text-center text-[13px] text-ink3">{children}</p>;
}
