import { CALL_TYPE_PHOTOS } from '@/lib/practice-photos';
import { StripePlaceholder } from './StripePlaceholder';

const CALL_TYPES = [
  {
    badge: 'New patients',
    title: 'New-patient intake',
    desc: 'Captures name, insurance, and reason for the visit, then books the first appointment.',
    img: 'reception desk',
  },
  {
    badge: 'Scheduling',
    title: 'Reschedules & cancels',
    desc: 'Moves and cancels appointments and instantly offers the freed slot to your waitlist.',
    img: 'calendar view',
  },
  {
    badge: 'Front desk',
    title: 'Insurance & pre-visit',
    desc: "Answers coverage, forms, and what-to-bring questions in your practice's words.",
    img: 'insurance card',
  },
  {
    badge: 'Always on',
    title: 'After-hours & weekends',
    desc: 'Picks up nights, weekends, holidays, and the lunch rush — never a voicemail.',
    img: 'office at night',
  },
  {
    badge: 'Urgent',
    title: 'Emergency triage',
    desc: 'Recognizes urgent calls and routes them to your on-call number per your rules.',
    img: 'phone handoff',
  },
];

const CORE_FEATURES = [
  {
    badge: 'Answer',
    title: 'Answers on the first ring',
    desc: 'A warm, natural voice picks up instantly — no hold music, no missed calls.',
  },
  {
    badge: 'Book',
    title: 'Books into your schedule',
    desc: 'Reads live availability and writes cleanings, exams, and consults straight to your calendar.',
  },
  {
    badge: 'Follow up',
    title: 'Follows up & fills gaps',
    desc: 'Sends reminders, recalls patients who are due, and back-fills no-shows automatically.',
  },
];

const OUTCOMES = [
  {
    badge: 'Availability',
    title: '100% answer rate',
    desc: 'Every call answered, every time — no voicemail, no lost patient.',
    stat: '100%',
  },
  {
    badge: 'Retention',
    title: 'Fewer no-shows',
    desc: 'Automatic reminders and confirmations keep your chairs full.',
    stat: '↓',
  },
  {
    badge: 'Growth',
    title: 'More new patients',
    desc: 'The calls you used to miss become booked first appointments.',
    stat: '+',
  },
  {
    badge: 'Time back',
    title: 'Front desk freed up',
    desc: 'Your team stays with the patient in the chair instead of on the phone.',
    stat: '★',
  },
  {
    badge: 'Records',
    title: 'Every call logged',
    desc: 'A clean record of outcomes and bookings — without storing PHI.',
    stat: '✓',
  },
];

const columnHeading = 'text-nav-heading uppercase';

function CardBody({ badge, title, desc }: { badge: string; title: string; desc: string }) {
  return (
    <div className="px-[18px] pb-5 pt-[18px]">
      <span className="mb-[11px] inline-block rounded-pill bg-accent-soft px-[9px] py-1 text-pill text-accent-deep">
        {badge}
      </span>
      <h3 className="mb-1.5 text-[16px] font-bold text-ink">{title}</h3>
      <p className="text-[13px] leading-[1.55] text-ink2">{desc}</p>
    </div>
  );
}

export default function StickyScroll() {
  return (
    <section className="bg-bg">
      <div className="mx-auto max-w-[820px] px-5 pb-14 pt-20 text-center md:px-8 wide:pb-[70px] wide:pt-[120px]">
        <h2 className="font-serif text-h2-sm font-medium text-ink wide:text-h2-serif">
          Built for the way a dental office actually runs.
        </h2>
        <p className="mt-[18px] text-[14px] font-semibold tracking-[0.02em] text-accent-deep">
          Scroll to explore ↓
        </p>
      </div>

      <div className="mx-auto grid max-w-[1180px] items-start gap-4 px-5 pb-[90px] md:px-8 wide:grid-cols-3">
        <div className="flex flex-col gap-4">
          <p className={`${columnHeading} text-ink3`}>Every kind of call</p>
          {CALL_TYPES.map((card) => (
            <div
              key={card.title}
              className="overflow-hidden rounded-panel border border-border bg-surface shadow-card transition-transform duration-200 hover:-translate-y-[3px]"
            >
              <StripePlaceholder
                label={card.img}
                photo={CALL_TYPE_PHOTOS[card.img]}
                size="sm"
                className="h-[104px]"
              />
              <CardBody {...card} />
            </div>
          ))}
        </div>

        {/* The point of the section: this column holds while the outer two scroll past. */}
        <div className="flex flex-col gap-4 wide:sticky wide:top-[84px]">
          <p className={`${columnHeading} text-accent`}>What Receptrix does</p>
          {CORE_FEATURES.map((card) => (
            <div
              key={card.title}
              className="rounded-panel border border-accent bg-surface p-[22px] shadow-accent-card"
            >
              <span className="mb-3 inline-block rounded-pill bg-accent px-[9px] py-1 text-pill text-on-accent">
                {card.badge}
              </span>
              <h3 className="mb-[7px] text-[17px] font-bold text-ink">{card.title}</h3>
              <p className="text-[13.5px] leading-[1.55] text-ink2">{card.desc}</p>
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-4">
          <p className={`${columnHeading} text-ink3`}>What you get</p>
          {OUTCOMES.map((card) => (
            <div
              key={card.title}
              className="overflow-hidden rounded-panel border border-border bg-surface shadow-card transition-transform duration-200 hover:-translate-y-[3px]"
            >
              <StripePlaceholder size="sm" className="h-[104px]">
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-[34px] font-bold text-accent opacity-85" aria-hidden="true">
                    {card.stat}
                  </span>
                </div>
              </StripePlaceholder>
              <CardBody {...card} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
