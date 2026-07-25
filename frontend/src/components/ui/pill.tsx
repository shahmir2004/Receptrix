import type { ReactNode } from 'react';
import type { PillTone } from '@/lib/status-tone';
import { cn } from '@/lib/utils';

const TONES: Record<PillTone, string> = {
  ok: 'bg-accent-soft text-accent-deep',
  info: 'bg-primary-soft text-primary',
  warn: 'bg-warn-soft text-warn',
  muted: 'bg-surface2 text-ink3',
};

export function Pill({
  tone = 'muted',
  className,
  children,
}: {
  tone?: PillTone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        'inline-block shrink-0 rounded-pill px-[9px] py-1 text-pill whitespace-nowrap',
        TONES[tone],
        className
      )}
    >
      {children}
    </span>
  );
}
