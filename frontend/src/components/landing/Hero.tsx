import { Check } from 'lucide-react';
import { useAnimatedCounter } from '@/hooks/use-animated-counter';
import { PulseDot } from '@/components/ui/pulse-dot';
import { HERO_PHOTO } from '@/lib/practice-photos';
import { StripePlaceholder } from './StripePlaceholder';

/** Annual revenue a practice loses to voicemail — the figure the hero counts up to. */
const LOST_REVENUE = 47600;

export default function Hero() {
  const { count, ref } = useAnimatedCounter<HTMLElement>(LOST_REVENUE, 1600);

  return (
    <section className="border-b border-border2 bg-surface">
      <div className="mx-auto grid max-w-[1180px] wide:grid-cols-[1.05fr_0.95fr]">
        <div className="flex flex-col justify-center px-5 py-14 md:px-8 wide:py-[76px] wide:pr-[30px]">
          <div className="mb-[26px] self-start rounded-full bg-accent-soft px-[13px] py-1.5 text-[12.5px] font-semibold text-accent-deep">
            The always-on front desk for dental practices
          </div>

          <h1 className="mb-[22px] max-w-[520px] font-serif text-h1-sm font-medium text-ink wide:text-h1">
            Every missed call is a patient someone else books.
          </h1>

          <p className="mb-[34px] max-w-[460px] text-[16px] leading-[1.65] text-ink2 wide:text-lead">
            Receptrix answers every call, books the appointment, and follows up automatically —
            recovering the{' '}
            <strong ref={ref} className="font-semibold text-accent-deep">
              ${count.toLocaleString('en-US')}
            </strong>{' '}
            a year most practices lose to voicemail.
          </p>

          <div className="flex flex-col gap-3 wide:flex-row wide:items-center wide:gap-6">
            <a
              href="#pricing"
              className="rounded-control bg-primary-strong px-[26px] py-[15px] text-center text-[15px] font-semibold text-white shadow-btn-primary hover:opacity-90"
            >
              Calculate my lost revenue
            </a>
            <a
              href="#demo"
              className="rounded-control border border-border bg-surface2 px-[26px] py-[15px] text-center text-[15px] font-semibold text-primary wide:border-0 wide:bg-transparent wide:p-0 wide:hover:opacity-80"
            >
              Hear a call →
            </a>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-2.5 text-[13px] font-medium text-ink3">
            <span>Answered in 1 ring</span>
            <span className="size-[3px] rounded-full bg-current" />
            <span>HIPAA-aware</span>
            <span className="size-[3px] rounded-full bg-current" />
            <span>Live in 20 min</span>
          </div>
        </div>

        <div className="px-5 pb-14 md:px-8 wide:py-[34px] wide:pl-6">
          <StripePlaceholder
            label="warm practice / front-desk photo"
            photo={HERO_PHOTO}
            className="h-full min-h-[300px] rounded-feature border border-border wide:min-h-[440px]"
          >
            <div className="absolute right-[22px] top-[22px] inline-flex items-center gap-2 rounded-full bg-surface px-3.5 py-2.5 text-[12.5px] font-semibold text-ink shadow-card">
              <PulseDot />
              Answered in 1 ring
            </div>

            <div className="absolute inset-x-[22px] bottom-[22px] flex items-center gap-3.5 rounded-card bg-surface px-[18px] py-4 shadow-card">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-control bg-accent-soft text-accent-deep">
                <Check className="size-[19px]" strokeWidth={3} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[14px] font-bold text-ink">New patient booked</div>
                <div className="truncate text-[12.5px] font-medium text-ink2">
                  Tue 9:30 AM · New Patient Cleaning
                </div>
              </div>
              <div className="hidden shrink-0 rounded-[7px] bg-accent-soft px-2.5 py-[5px] text-[11px] font-semibold text-accent-deep sm:block">
                by Receptrix
              </div>
            </div>
          </StripePlaceholder>
        </div>
      </div>
    </section>
  );
}
