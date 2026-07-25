import { SectionHeading } from './SectionHeading';

const QUESTIONS = [
  [
    {
      q: 'Can I keep my current phone number?',
      a: 'Yes. Forward calls from your existing number to your Receptrix line — works with any carrier, no porting required.',
    },
    {
      q: 'What kinds of calls can it handle?',
      a: 'New-patient intake, reschedules and cancellations, hours and directions, insurance questions — and it routes real emergencies to your team per your rules.',
    },
    {
      q: 'How is patient information kept private?',
      a: 'Clinic lines run in a HIPAA-aware mode with recordings and transcripts disabled. Calls are logged without storing PHI, and BAAs are in place with our voice, data, and hosting providers.',
    },
    {
      q: 'Is there a free trial?',
      a: 'Every plan includes a 3-day free trial so you can hear it handle live calls before committing.',
    },
  ],
  [
    {
      q: "How long until we're live?",
      a: 'Most practices are live in under 20 minutes — describe your services, hours, and greeting, request a number, and turn it on.',
    },
    {
      q: 'What happens with an emergency call?',
      a: 'It follows your escalation rules — transferring urgent calls to your on-call number or taking a detailed message exactly as you instruct.',
    },
    {
      q: 'Does it work after hours and weekends?',
      a: 'Yes — 24/7, including nights, weekends, holidays, and the lunch rush when your front desk can’t get to the phone.',
    },
    {
      q: "Will callers know it's automated?",
      a: "It sounds natural and conversational, and you set the greeting and tone so it speaks in your practice's voice.",
    },
  ],
];

function FaqItem({ q, a }: { q: string; a: string }) {
  return (
    <details className="group border-b border-border">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-[18px] text-[15px] font-semibold text-ink [&::-webkit-details-marker]:hidden">
        <span>{q}</span>
        <span className="text-[22px] font-light leading-none text-accent transition-transform duration-200 group-open:rotate-45">
          +
        </span>
      </summary>
      <p className="mb-[18px] pr-4 text-[14px] leading-[1.6] text-ink2">{a}</p>
    </details>
  );
}

export default function FAQ() {
  return (
    <section id="faq" className="border-y border-border2 bg-bg2">
      <div className="mx-auto max-w-[1000px] px-5 py-16 md:px-8 wide:py-24">
        <SectionHeading className="mb-11" eyebrow="FAQ" title="Questions dentists ask" />

        <div className="grid gap-x-12 wide:grid-cols-2">
          {QUESTIONS.map((column, index) => (
            <div key={index}>
              {column.map((item) => (
                <FaqItem key={item.q} {...item} />
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
