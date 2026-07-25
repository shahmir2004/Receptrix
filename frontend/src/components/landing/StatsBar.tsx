import { useAnimatedCounter } from '@/hooks/use-animated-counter';

/**
 * Product capability claims, not social proof — each counts up on first view.
 */
const STATS = [
  { target: 100, suffix: '%', label: 'Calls answered' },
  { target: 1, suffix: ' ring', label: 'To pick up' },
  { target: 20, suffix: ' min', label: 'To go live' },
  { target: 3, suffix: '-day', label: 'Free trial' },
];

function Stat({ target, suffix, label }: (typeof STATS)[number]) {
  const { count, ref } = useAnimatedCounter<HTMLDivElement>(target, 1600);

  return (
    <div className="text-center">
      <div
        ref={ref}
        className="text-[30px] font-bold tracking-[-0.02em] text-ink wide:text-[38px]"
      >
        {count}
        {suffix}
      </div>
      <div className="mt-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink3">
        {label}
      </div>
    </div>
  );
}

export default function StatsBar() {
  return (
    <section className="border-b border-border2 bg-bg2">
      <div className="mx-auto grid max-w-[1000px] grid-cols-2 gap-6 px-5 py-11 md:px-8 wide:grid-cols-4">
        {STATS.map((stat) => (
          <Stat key={stat.label} {...stat} />
        ))}
      </div>
    </section>
  );
}
