import { useAnimatedCounter } from '@/hooks/use-animated-counter';
import { cn } from '@/lib/utils';

interface CountUpProps {
  /** Value to count up to on first view. */
  to: number;
  /** Renders the number, including any prefix or suffix. */
  format?: (value: number) => string;
  durationMs?: number;
  className?: string;
}

/**
 * Counts up without moving anything around it.
 *
 * A hidden copy of the final value reserves the box, and the animating number
 * is absolutely positioned inside it — otherwise "$0" growing to "$47,600"
 * re-wraps the paragraph it sits in. Text alignment is inherited, so the number
 * sits left in a sentence and stays centred in a stat cell.
 */
export function CountUp({
  to,
  format = (value) => value.toLocaleString('en-US'),
  durationMs = 1600,
  className,
}: CountUpProps) {
  const { count, ref } = useAnimatedCounter(to, durationMs);

  return (
    <span ref={ref} className={cn('relative inline-block tabular-nums', className)}>
      <span aria-hidden="true" className="invisible">
        {format(to)}
      </span>
      <span aria-hidden="true" className="absolute inset-0">
        {format(count)}
      </span>
      {/* Assistive tech gets the final figure rather than the animation. */}
      <span className="sr-only">{format(to)}</span>
    </span>
  );
}
