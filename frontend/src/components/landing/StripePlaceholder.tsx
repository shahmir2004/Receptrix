import type { ReactNode } from 'react';
import type { PracticePhoto } from '@/lib/practice-photos';
import { cn } from '@/lib/utils';

interface StripePlaceholderProps {
  /** Describes the photo that belongs here. Omit to render bare stripes. */
  label?: string;
  /** Real photography. When set, it replaces the stripes entirely. */
  photo?: PracticePhoto | null;
  size?: 'lg' | 'sm';
  children?: ReactNode;
  className?: string;
}

/**
 * Diagonal stripe stand-in for photography that has not been shot yet.
 * Slots are declared in lib/practice-photos.ts — fill one in and the stripes
 * are replaced automatically.
 */
export function StripePlaceholder({
  label,
  photo,
  size = 'lg',
  children,
  className,
}: StripePlaceholderProps) {
  const stripe =
    size === 'lg'
      ? 'bg-[repeating-linear-gradient(135deg,var(--stripe-a),var(--stripe-a)_13px,var(--stripe-b)_13px,var(--stripe-b)_26px)]'
      : 'bg-[repeating-linear-gradient(135deg,var(--stripe-a),var(--stripe-a)_11px,var(--stripe-b)_11px,var(--stripe-b)_22px)]';

  return (
    <div className={cn('relative overflow-hidden', !photo && stripe, className)}>
      {photo ? (
        <picture>
          {/* Every photo is exported as a .jpg and a .webp sibling. */}
          <source srcSet={photo.src.replace(/\.jpg$/, '.webp')} type="image/webp" />
          <img
            src={photo.src}
            alt={photo.alt}
            loading={photo.eager ? 'eager' : 'lazy'}
            fetchPriority={photo.eager ? 'high' : undefined}
            // Photos graded for the light theme read as hot spots against the
            // dark surfaces, so knock them back a touch there.
            className="size-full object-cover dark:brightness-[0.85] dark:saturate-[0.92]"
          />
        </picture>
      ) : (
        label && (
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
        )
      )}
      {children}
    </div>
  );
}
