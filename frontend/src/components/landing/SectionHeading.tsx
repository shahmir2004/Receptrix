import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface SectionHeadingProps {
  eyebrow: string;
  title: ReactNode;
  sub?: ReactNode;
  className?: string;
}

/** Centred eyebrow + H2 + optional lead used by Features, How it works, Demo, Pricing and FAQ. */
export function SectionHeading({ eyebrow, title, sub, className }: SectionHeadingProps) {
  return (
    <div className={cn('text-center', className)}>
      <p className="mb-3.5 text-eyebrow uppercase text-accent-deep">{eyebrow}</p>
      <h2 className="text-h2-sm font-bold text-ink wide:text-h2">{title}</h2>
      {sub && (
        <p className="mx-auto mt-3 max-w-[560px] text-[15.5px] leading-[1.6] text-ink2 wide:text-[17px]">
          {sub}
        </p>
      )}
    </div>
  );
}
