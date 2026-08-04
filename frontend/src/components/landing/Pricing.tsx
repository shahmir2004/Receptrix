import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { SectionHeading } from './SectionHeading';

/** Prices mirror the Lemon Squeezy variants configured in billing.py. */
const PLANS = [
  {
    name: 'Medical Clinic',
    price: '$299.99',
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
    price: '$399.99',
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
    price: '$199.99',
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
          sub="Every plan includes one US number and 500 voice minutes a month."
        />

        <div className="grid items-start gap-5 wide:grid-cols-3">
          {PLANS.map((plan) => (
            <div
              key={plan.name}
              className={cn(
                'relative rounded-[20px] bg-surface p-8',
                plan.featured
                  ? 'border-2 border-accent shadow-accent-card'
                  : 'border border-border'
              )}
            >
              {plan.featured && (
                <div className="absolute -top-[13px] left-1/2 -translate-x-1/2 rounded-full bg-accent px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.06em] text-on-accent">
                  Most popular
                </div>
              )}

              <div
                className={cn(
                  'mb-1.5 text-[15px] font-bold',
                  plan.featured ? 'text-accent-deep' : 'text-ink'
                )}
              >
                {plan.name}
              </div>
              <div className="mb-1.5 flex items-baseline gap-[5px]">
                <span className="text-[40px] font-bold tracking-[-0.02em] text-ink">
                  {plan.price}
                </span>
                <span className="text-[14px] font-medium text-ink3">/mo</span>
              </div>
              <p className="mb-[22px] text-[13.5px] leading-[1.5] text-ink2">{plan.blurb}</p>

              <Link
                to="/signup"
                className={cn(
                  'mb-[22px] block rounded-control py-[13px] text-center text-[14px] font-semibold',
                  plan.featured
                    ? 'bg-primary-strong text-white shadow-btn-primary hover:opacity-90'
                    : 'border border-border bg-surface2 text-ink hover:bg-surface'
                )}
              >
                Get started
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
      </div>
    </section>
  );
}
