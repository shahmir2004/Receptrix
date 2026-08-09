import { Check } from 'lucide-react';
import { CountUp } from '@/components/ui/count-up';
import { PulseDot } from '@/components/ui/pulse-dot';
import { HERO_PHOTO } from '@/lib/practice-photos';
import { StripePlaceholder } from './StripePlaceholder';

/** Annual revenue a practice loses to voicemail — the figure the hero counts up to. */
const LOST_REVENUE = 47600;

export default function Hero() {
  return (
    <section className="border-b border-border2 bg-surface">
      <div className="mx-auto grid max-w-[1180px] wide:grid-cols-[1.05fr_0.95fr]">
        <div className="flex flex-col justify-center px-5 py-14 md:px-8 wide:py-[76px] wide:pr-[30px]">
          {/* v2 hero sequence: badge → headline .06 → body .12 → CTA .18 →
              secondary .22 → trust .26 → photo .3 */}
          <div className="animate-fu mb-[26px] self-start rounded-pill bg-accent-soft px-[13px] py-1.5 text-[12.5px] font-semibold text-accent-deep shadow-hair">
            The always-on front desk for dental practices
          </div>

          <h1
            className="animate-fu mb-[22px] max-w-[520px] font-serif text-h1-sm font-medium text-ink wide:text-h1"
            style={{ animationDelay: '0.06s' }}
          >
            Every missed call is a patient someone else books.
          </h1>

          <p
            className="animate-fu mb-[34px] max-w-[460px] text-[16px] leading-[1.65] text-ink2 wide:text-lead"
            style={{ animationDelay: '0.12s' }}
          >
            Receptrix answers every call and books the appointment straight into your calendar —
            recovering the{' '}
            <CountUp
              to={LOST_REVENUE}
              format={(value) => `$${value.toLocaleString('en-US')}`}
              className="font-semibold text-accent-deep"
            />{' '}
            a year most practices lose to voicemail.
          </p>

          <div className="flex flex-col gap-3 wide:flex-row wide:items-center wide:gap-6">
            <a
              href="#pricing"
              style={{ animationDelay: '0.18s' }}
              className="rx-press animate-fu grad-primary flex min-h-[56px] items-center justify-center rounded-button px-[26px] text-center text-[15px] font-semibold text-white shadow-btn-primary hover:opacity-90"
            >
              Calculate my lost revenue
            </a>
            <a
              href="#demo"
              style={{ animationDelay: '0.22s' }}
              className="rx-press animate-fu flex min-h-[50px] items-center justify-center rounded-button border border-border bg-surface2 px-[26px] text-center text-[15px] font-semibold text-primary shadow-card wide:min-h-0 wide:border-0 wide:bg-transparent wide:p-0 wide:shadow-none wide:hover:opacity-80"
            >
              Hear a call →
            </a>
          </div>

          <div
            className="animate-fu mt-8 flex flex-wrap items-center gap-2.5 text-[13px] font-medium text-ink3"
            style={{ animationDelay: '0.26s' }}
          >
            <span>Answered in 1 ring</span>
            <span className="size-[3px] rounded-full bg-current" />
            <span>HIPAA-aware</span>
            <span className="size-[3px] rounded-full bg-current" />
            <span>Live in 20 min</span>
          </div>
        </div>

        <div className="animate-pop px-5 pb-14 md:px-8 wide:py-[34px] wide:pl-6" style={{ animationDelay: '0.3s' }}>
          <StripePlaceholder
            label="warm practice / front-desk photo"
            photo={HERO_PHOTO}
            className="h-full min-h-[300px] rounded-hero border border-border shadow-panel wide:min-h-[440px]"
          >
            {/* Bobs gently so the "live" claim reads as live. */}
            <div className="animate-bob absolute right-[22px] top-[22px] inline-flex items-center gap-2 rounded-pill bg-surface px-3.5 py-2.5 text-[12.5px] font-semibold text-ink shadow-card">
              <PulseDot />
              Answered in 1 ring
            </div>

            <div className="absolute inset-x-[22px] bottom-[22px] flex items-center gap-3.5 rounded-card bg-glass px-[18px] py-4 shadow-float backdrop-blur-[18px]">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-chip bg-accent-soft text-accent-deep">
                <Check className="size-[19px]" strokeWidth={3} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[14px] font-bold text-ink">New patient booked</div>
                <div className="truncate text-[12.5px] font-medium text-ink2">
                  Tue 9:30 AM · New Patient Cleaning
                </div>
              </div>
              <div className="hidden shrink-0 rounded-pill bg-accent-soft px-2.5 py-[5px] text-[11px] font-semibold text-accent-deep shadow-hair sm:block">
                by Receptrix
              </div>
            </div>
          </StripePlaceholder>
        </div>
      </div>
    </section>
  );
}
