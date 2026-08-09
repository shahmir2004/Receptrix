import { SectionHeading } from './SectionHeading';

const FEATURES = [
  {
    title: 'Never miss a call',
    body: 'Picks up on the first ring, 24/7 — after hours, at lunch, and while every line is busy.',
  },
  {
    title: 'Books into your schedule',
    body: 'Checks live availability against your hours and writes the booking straight to your calendar.',
  },
  {
    title: 'Answers the everyday asks',
    body: 'Your services, prices, opening hours, and what is free this week — answered in your words.',
  },
  {
    title: 'Routes urgent calls',
    body: 'Transfers to the number you set when a caller needs a person, and says what you tell it to say.',
  },
  {
    title: 'Every call and booking logged',
    body: 'One dashboard for the call log and the calendar — add, edit, or cancel any booking by hand.',
  },
  {
    title: 'HIPAA-aware by default',
    body: 'Recordings and transcripts are disabled for clinic lines; every call is logged without storing PHI.',
  },
];

export default function Features() {
  return (
    <section id="features" className="bg-bg">
      <div className="mx-auto max-w-[1180px] px-5 py-16 md:px-8 wide:py-24">
        <SectionHeading
          className="mb-14"
          eyebrow="What it handles"
          title={
            <>
              Everything your front desk does —{' '}
              <span className="text-accent">without the front desk</span>
            </>
          }
          sub="From the first ring to the booked appointment, Receptrix runs the phones so your team can stay with the customer in front of them."
        />

        <div className="rx-stagger grid gap-4 sm:grid-cols-2 wide:grid-cols-3">
          {FEATURES.map((feature, index) => (
            <div
              key={feature.title}
              className="rounded-feature border border-border bg-surface p-[26px] shadow-card transition-transform duration-200 hover:-translate-y-[3px]"
            >
              <div className="mb-4 font-mono text-[12px] font-semibold text-accent">
                {String(index + 1).padStart(2, '0')}
              </div>
              <h3 className="mb-2 text-card-title font-bold text-ink">{feature.title}</h3>
              <p className="text-body text-ink2">{feature.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
