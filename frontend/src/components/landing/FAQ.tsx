import { SectionHeading } from './SectionHeading';

const QUESTIONS = [
  [
    {
      q: 'Can I keep my current phone number?',
      a: 'Yes. Forward calls from your existing number to your Receptrix line — works with any carrier, no porting required.',
    },
    {
      q: 'What kinds of calls can it handle?',
      a: 'New-customer intake and booking, your services and prices, opening hours, and what is actually available on a given day — and it transfers to your team when a caller needs a person.',
    },
    {
      q: 'How is customer information kept private?',
      a: 'Clinic lines run in a HIPAA-aware mode with recordings and transcripts disabled. Calls are logged without storing PHI, and BAAs are in place with our voice, data, and hosting providers.',
    },
    {
      q: 'Can I change a booking myself?',
      a: 'Yes. The dashboard calendar lets you add, edit, cancel, or delete any appointment by hand — including the ones Receptrix booked over the phone.',
    },
  ],
  [
    {
      q: "How long until we're live?",
      a: 'Most businesses are live in under 20 minutes — describe your services, hours, and greeting, request a number, and turn it on.',
    },
    {
      q: 'What happens when a caller needs a person?',
      a: 'It transfers the call to the number you set in Front desk setup, and says the handoff message you wrote.',
    },
    {
      q: 'Does it work after hours and weekends?',
      a: 'Yes — 24/7, including nights, weekends, holidays, and the lunch rush when your front desk can’t get to the phone.',
    },
    {
      q: "Will callers know it's automated?",
      a: "It sounds natural and conversational, and you set the greeting and tone so it speaks in your business's voice.",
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
        <SectionHeading className="mb-11" eyebrow="FAQ" title="Questions we get asked" />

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
