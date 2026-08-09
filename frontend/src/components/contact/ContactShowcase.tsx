import { CalendarCheck, Phone, PhoneCall, Stethoscope } from 'lucide-react';
import { PulseDot } from '@/components/ui/pulse-dot';
import { SALES_PHONE_DISPLAY, SALES_PHONE_HREF } from '@/lib/contact';
import type { Answers } from './ContactFunnel';

// Product capability claims, not customer results.
const STATS = [
  { value: '1 ring', label: 'To pick up' },
  { value: '20 min', label: 'To go live' },
  { value: '3-day', label: 'Free trial' },
];

const AGENDA = [
  {
    icon: Stethoscope,
    title: 'Your practice, in ten minutes',
    body: 'Procedures, hours, and how you want emergencies routed.',
  },
  {
    icon: PhoneCall,
    title: 'Hear your own greeting',
    body: 'We set the front desk up live on the call so you hear it answer.',
  },
  {
    icon: CalendarCheck,
    title: 'Your number and your quote',
    body: 'One flat monthly rate for your plan — no per-minute billing.',
  },
];

/**
 * Right panel of the contact page. Carries the line to call, and mirrors the
 * funnel's answers back as they are made so the visitor can see the brief
 * taking shape rather than typing into a void.
 */
export default function ContactShowcase({ answers }: { answers: Answers }) {
  const summary = [
    answers.plan && { label: 'Plan', value: answers.plan },
    answers.practiceType && { label: 'Practice type', value: answers.practiceType },
    answers.missedCalls && { label: 'Missed calls', value: answers.missedCalls },
  ].filter(Boolean) as { label: string; value: string }[];

  return (
    <div className="flex flex-col justify-center border-t border-border2 bg-bg2 px-5 py-12 md:border-l md:border-t-0 md:px-8 lg:px-14">
      <div className="mx-auto w-full max-w-[440px]">
        <div className="mb-6 inline-flex items-center gap-2 rounded-pill bg-accent-soft px-[13px] py-1.5 text-[12px] font-semibold text-accent-deep">
          <PulseDot size={7} />
          Lines open now
        </div>

        <h2 className="mb-4 font-serif text-[32px] font-medium leading-[1.14] tracking-[-0.01em] text-ink lg:text-[38px]">
          Talk to us the way your patients want to talk to you.
        </h2>
        <p className="mb-7 text-[15.5px] leading-[1.65] text-ink2">
          One call, one flat monthly rate, and a front desk that answers every ring from tonight
          onward.
        </p>

        {/* The number is the point of this page — give it the loudest surface. */}
        <a
          href={SALES_PHONE_HREF}
          className="rx-press mb-4 flex items-center gap-4 rounded-feature border border-border bg-surface p-[18px] shadow-panel transition-colors hover:border-primary/40"
        >
          <span className="grad-primary flex size-12 shrink-0 items-center justify-center rounded-chip text-white shadow-btn-primary">
            <Phone className="size-[19px]" />
          </span>
          <span className="min-w-0">
            <span className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink3">
              Call us direct
            </span>
            <span className="block font-mono text-[22px] font-semibold tracking-[-0.01em] text-ink">
              {SALES_PHONE_DISPLAY}
            </span>
          </span>
        </a>

        {summary.length > 0 && (
          <div className="mb-6 overflow-hidden rounded-panel border border-accent bg-accent-soft/60 shadow-card">
            <div className="border-b border-border2 px-[16px] py-2.5 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-accent-deep">
              Your brief so far
            </div>
            {summary.map((row) => (
              <div
                key={row.label}
                className="animate-fu flex items-center justify-between gap-4 border-b border-border2 px-[16px] py-3 last:border-b-0"
              >
                <span className="text-[12px] font-semibold text-ink3">{row.label}</span>
                <span className="text-right text-[13px] font-semibold text-ink">{row.value}</span>
              </div>
            ))}
          </div>
        )}

        <div className="mb-7 flex flex-col gap-3.5">
          {AGENDA.map((item) => (
            <div key={item.title} className="flex gap-3.5">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-chip bg-accent-soft text-accent-deep">
                <item.icon className="size-[16px]" />
              </span>
              <span className="min-w-0 pt-0.5">
                <span className="block text-[13.5px] font-bold text-ink">{item.title}</span>
                <span className="block text-[12.5px] leading-[1.5] text-ink2">{item.body}</span>
              </span>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          {STATS.map((stat) => (
            <div
              key={stat.label}
              className="rounded-card border border-border bg-surface px-3 py-3.5 text-center shadow-card"
            >
              <div className="text-[18px] font-bold tracking-[-0.02em] text-ink">{stat.value}</div>
              <div className="mt-0.5 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-ink3">
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
