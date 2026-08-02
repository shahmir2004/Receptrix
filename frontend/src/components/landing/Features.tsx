import { SectionHeading } from './SectionHeading';

const FEATURES = [
  {
    title: 'Never miss a call',
    body: 'Picks up on the first ring, 24/7 — after hours, at lunch, and while every line is busy.',
  },
  {
    title: 'Books into your schedule',
    body: 'Checks live availability and books cleanings, exams, and consults straight into your calendar.',
  },
  {
    title: 'Handles the everyday asks',
    body: 'Reschedules, cancellations, hours, directions, and insurance questions — answered in your words.',
  },
  {
    title: 'Routes real emergencies',
    body: 'Follows your escalation rules — transfers urgent calls to your on-call number or takes a message.',
  },
  {
    title: 'Fills no-shows & recalls',
    body: 'Sends reminders, offers open slots to your waitlist, and nudges patients due for a recall.',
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
          sub="From the first ring to the follow-up text, Receptrix runs the phones so your team can stay with the patient in the chair."
        />

        <div className="grid gap-4 sm:grid-cols-2 wide:grid-cols-3">
          {FEATURES.map((feature, index) => (
            <div
              key={feature.title}
              className="rounded-panel border border-border bg-surface p-[26px] shadow-card transition-transform duration-200 hover:-translate-y-[3px]"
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
