import { Phone } from 'lucide-react';
import { PulseDot } from '@/components/ui/pulse-dot';
import type { AuthMode } from './AuthForm';

const COPY = {
  signin: {
    badge: 'Your front desk never sleeps',
    title: 'While you were closed, Receptrix booked 6 patients.',
    body: 'Every call answered on the first ring, every appointment written to your schedule, every follow-up sent — without anyone at the desk.',
  },
  signup: {
    badge: 'Live in under 20 minutes',
    title: 'Your phone stops costing you patients today.',
    body: 'Forward your existing number, describe your practice, and every call gets answered and booked — nights, weekends, and the lunch rush included.',
  },
};

// Illustrative figures for the demo practice, not measured customer results.
const PROOF_STATS = [
  { value: '100%', label: 'Calls answered' },
  { value: '1 ring', label: 'To pick up' },
  { value: '$8.4k', label: 'Recovered / mo' },
];

export default function AuthShowcase({ mode }: { mode: AuthMode }) {
  const copy = COPY[mode];

  return (
    <div className="hidden flex-col justify-center border-l border-border2 bg-bg2 px-8 py-12 md:flex lg:px-14 lg:py-[52px]">
      <div className="max-w-[440px]">
        <div className="mb-6 inline-flex items-center gap-2 rounded-pill bg-accent-soft px-[13px] py-1.5 text-[12px] font-semibold text-accent-deep shadow-hair">
          <PulseDot size={7} />
          {copy.badge}
        </div>

        <h2 className="mb-4 font-serif text-[38px] font-medium leading-[1.14] tracking-[-0.01em] text-ink">
          {copy.title}
        </h2>
        <p className="mb-8 text-[15.5px] leading-[1.65] text-ink2">{copy.body}</p>

        <div className="animate-pop mb-4 rounded-feature border border-border bg-surface p-[18px] shadow-panel">
          <div className="flex items-center gap-3 border-b border-border2 pb-3.5">
            <div className="flex size-9 items-center justify-center rounded-chip bg-accent-soft text-accent-deep">
              <Phone className="size-[15px]" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-bold text-ink">Missed call recovered</div>
              <div className="text-[11.5px] font-medium text-ink3">
                Answered 11:48 PM · booked in 1:24
              </div>
            </div>
            <span className="rounded-pill bg-accent-soft px-[9px] py-1 text-pill text-accent-deep">
              Booked
            </span>
          </div>

          <div className="flex flex-col gap-2 pt-3.5">
            <div className="max-w-[86%] self-start rounded-[18px_18px_18px_6px] border border-border2 bg-surface2 px-3 py-2.5 text-[12.5px] font-medium leading-[1.45] text-ink2">
              &ldquo;Are you open tomorrow? I need a cleaning.&rdquo;
            </div>
            <div className="max-w-[86%] self-end rounded-[18px_18px_6px_18px] bg-accent-soft px-3 py-2.5 text-[12.5px] font-medium leading-[1.45] text-accent-deep">
              &ldquo;We are — 9 AM or 2 PM works. Shall I hold the 9?&rdquo;
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {PROOF_STATS.map((stat) => (
            <div key={stat.label} className="rounded-card border border-border bg-surface p-[15px] shadow-card">
              <div className="text-[22px] font-bold tracking-[-0.02em] text-ink">{stat.value}</div>
              <div className="mt-[3px] text-[11px] font-medium leading-[1.35] text-ink3">
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
