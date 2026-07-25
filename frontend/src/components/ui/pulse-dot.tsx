import { cn } from '@/lib/utils';

interface PulseDotProps {
  size?: number;
  /** Any CSS color — defaults to the accent token. */
  color?: string;
  /** Ripple off for idle states (the call demo's grey dot, for instance). */
  pulsing?: boolean;
  className?: string;
}

/** Live indicator: a solid dot with the rxping ripple expanding behind it. */
export function PulseDot({
  size = 8,
  color = 'var(--accent)',
  pulsing = true,
  className,
}: PulseDotProps) {
  return (
    <span
      className={cn('relative inline-block shrink-0', className)}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {pulsing && (
        <span
          className="absolute inset-0 rounded-full animate-rxping"
          style={{ background: color }}
        />
      )}
      <span className="absolute inset-0 rounded-full" style={{ background: color }} />
    </span>
  );
}
