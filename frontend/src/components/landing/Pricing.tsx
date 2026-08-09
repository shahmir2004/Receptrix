import { Link } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';
import { SALES_PHONE_DISPLAY, SALES_PHONE_HREF } from '@/lib/contact';
import { cn } from '@/lib/utils';
import { SectionHeading } from './SectionHeading';

/**
 * Plans still map to the Lemon Squeezy variants configured in billing.py — the
 * figures are just no longer on the page. Pricing is quoted on the booking
 * call, so every card routes to /contact instead of straight to signup.
 */
const PLANS = [
  {
    name: 'Medical Clinic',
    blurb: 'For clinics launching a front desk with live scheduling.',
    featured: false,
    features: [
      'Dedicated US phone number',
      'Live appointment booking',
      'HIPAA-aware, no recordings',
      '500 voice minutes included',
      'Priority onboarding',
    ],
  },
  {
    name: 'Dental Clinic',
    blurb: 'For dental offices booking cleanings, exams, and consults.',
    featured: true,
    features: [
      'Dedicated US phone number',
      'Receptionist tuned for dental offices',
      'Live appointment booking',
      'HIPAA-aware, no recordings',
      '500 voice minutes included',
    ],
  },
  {
    name: 'General Business',
    blurb: 'For salons, clinics, and local service teams handling live calls.',
    featured: false,
    features: [
      'Dedicated US phone number',
      'Live appointment booking',
      'Services, hours & greeting controls',
      '500 voice minutes included',
      'Priority onboarding',
    ],
  },
];

export default function Pricing() {
  return (
    <section id="pricing" className="bg-bg">
      <div className="mx-auto max-w-[1180px] px-5 py-16 md:px-8 wide:py-24">
        <SectionHeading
          className="mb-14"
          eyebrow="Pricing"
          title={
            <>
              One flat monthly price. <span className="text-ink3">No per-minute surprises.</span>
            </>
          }
          sub="Every plan includes one US number and 500 voice minutes a month. Book a call and we'll quote your practice in ten minutes."
        />

        <div className="rx-stagger grid items-start gap-5 wide:grid-cols-3">
          {PLANS.map((plan) => (
            <div
              key={plan.name}
              className={cn(
                'relative rounded-feature p-8',
                plan.featured
                  ? 'grad-featured border-2 border-accent shadow-accent-card'
                  : 'bg-surface shadow-card'
              )}
            >
              {plan.featured && (
                <div className="absolute -top-[13px] left-1/2 -translate-x-1/2 rounded-pill bg-accent px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.06em] text-on-accent">
                  Most popular
                </div>
              )}

              <div
                className={cn(
                  'mb-2.5 text-[15px] font-bold',
                  plan.featured ? 'text-accent-deep' : 'text-ink'
                )}
              >
                {plan.name}
              </div>

              {/* The figure lives on the call, not the page. */}
              <div className="mb-1 text-[34px] font-bold leading-none tracking-[-0.025em] text-ink">
                Let's talk
              </div>
              <div className="mb-3.5 text-[12.5px] font-medium text-ink3">
                Flat monthly rate · no per-minute billing
              </div>

              <p className="mb-[22px] text-[13.5px] leading-[1.5] text-ink2">{plan.blurb}</p>

              <Link
                to="/contact"
                state={{ plan: plan.name }}
                className={cn(
                  'rx-press mb-[22px] flex items-center justify-center gap-2 rounded-button py-[15px] text-center text-[14.5px] font-semibold transition-opacity hover:opacity-90',
                  plan.featured
                    ? 'grad-primary text-white shadow-btn-primary'
                    : 'border border-border bg-surface2 text-ink'
                )}
              >
                Book now
                <ArrowRight className="size-[15px]" strokeWidth={2.5} />
              </Link>

              <div className="flex flex-col gap-[11px]">
                {plan.features.map((feature) => (
                  <div
                    key={feature}
                    className="flex gap-2.5 text-[13.5px] leading-[1.4] text-ink2"
                  >
                    <Check className="mt-[2px] size-[14px] shrink-0 text-accent" strokeWidth={3} />
                    {feature}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <p className="mt-8 text-center text-[13px] font-medium text-ink3">
          Prefer to just call? Reach us on{' '}
          <a href={SALES_PHONE_HREF} className="font-mono font-semibold text-primary hover:underline">
            {SALES_PHONE_DISPLAY}
          </a>
        </p>
      </div>
    </section>
  );
}
