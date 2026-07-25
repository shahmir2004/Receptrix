import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface StripePlaceholderProps {
  /** Describes the photo that belongs here. Omit to render bare stripes. */
  label?: string;
  size?: 'lg' | 'sm';
  children?: ReactNode;
  className?: string;
}

/**
 * Diagonal stripe stand-in for photography that has not been shot yet.
 * Replace these with real practice photos before launch.
 */
export function StripePlaceholder({
  label,
  size = 'lg',
  children,
  className,
}: StripePlaceholderProps) {
  const stripe =
    size === 'lg'
      ? 'bg-[repeating-linear-gradient(135deg,var(--stripe-a),var(--stripe-a)_13px,var(--stripe-b)_13px,var(--stripe-b)_26px)]'
      : 'bg-[repeating-linear-gradient(135deg,var(--stripe-a),var(--stripe-a)_11px,var(--stripe-b)_11px,var(--stripe-b)_22px)]';

  return (
    <div className={cn('relative overflow-hidden', stripe, className)}>
      {label && (
        <div className="absolute inset-0 flex items-center justify-center p-4">
          <span
            className={cn(
              'rounded-pill bg-surface font-mono font-semibold uppercase tracking-[0.1em] text-ink3 opacity-[0.92]',
              size === 'lg' ? 'px-[15px] py-[9px] text-[11px]' : 'px-[9px] py-[5px] text-[9.5px]'
            )}
          >
            {label}
          </span>
        </div>
      )}
      {children}
    </div>
  );
}
