import { SectionHeading } from './SectionHeading';

const STEPS = [
  {
    title: 'Connect your line',
    body: 'Forward your existing number or get a new one. Works with any carrier — no porting.',
  },
  {
    title: 'Describe your practice',
    body: 'Set your services, hours, greeting, and how to handle emergencies — in plain English.',
  },
  {
    title: 'Go live & fill chairs',
    body: 'Turn it on and every call gets answered and booked. Watch it all from one dashboard.',
  },
];

export default function HowItWorks() {
  return (
    <section id="how" className="border-y border-border2 bg-bg2">
      <div className="mx-auto max-w-[1180px] px-5 py-16 md:px-8 wide:py-24">
        <SectionHeading className="mb-14" eyebrow="Quick setup" title="Live in under 20 minutes" />

        <div className="rx-stagger grid gap-4 wide:grid-cols-3">
          {STEPS.map((step, index) => (
            <div
              key={step.title}
              className="rounded-feature border border-border bg-surface p-[26px] shadow-card wide:p-[34px]"
            >
              <div className="mb-[18px] text-[56px] font-extrabold leading-[0.9] text-accent-soft">
                {String(index + 1).padStart(2, '0')}
              </div>
              <h3 className="mb-2 text-card-title font-bold text-ink">{step.title}</h3>
              <p className="text-body text-ink2">{step.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
