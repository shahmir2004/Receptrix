import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Phone } from 'lucide-react';
import { Field, FieldLabel, SelectInput, TextInput } from '@/components/ui/field';
import { SALES_PHONE_DISPLAY, SALES_PHONE_HREF } from '@/lib/contact';
import { cn } from '@/lib/utils';

export interface Answers {
  plan: string;
  practiceType: string;
  missedCalls: string;
  name: string;
  practice: string;
  phone: string;
  email: string;
  bestTime: string;
}

const PRACTICE_TYPES = [
  'Dental practice',
  'Medical clinic',
  'Urgent care',
  'Specialist practice',
  'Mental health practice',
  'Other business',
];

const MISSED_CALLS = ['Not sure yet', 'Under 10 a week', '10–30 a week', '30+ a week'];

const BEST_TIMES = [
  'Morning (8–11)',
  'Midday (11–2)',
  'Afternoon (2–5)',
  'After hours / evenings',
];

const STEP_COUNT = 3;

interface ContactFunnelProps {
  /** Plan the visitor clicked "Book now" on, if they came from pricing. */
  plan?: string;
  /** Fires on every answer so the showcase panel can build the brief live. */
  onAnswersChange?: (answers: Answers) => void;
}

/**
 * Three-step booking funnel. Two one-tap questions first so the visitor is
 * already moving before they are asked to type anything.
 *
 * Nothing is transmitted: there is no leads endpoint on the API yet, so the
 * funnel qualifies the visitor and hands them a brief plus the line to call.
 * Wire the submit handler up when a `/leads` endpoint exists.
 */
export default function ContactFunnel({ plan, onAnswersChange }: ContactFunnelProps) {
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Answers>({
    plan: plan ?? '',
    practiceType: '',
    missedCalls: '',
    name: '',
    practice: '',
    phone: '',
    email: '',
    bestTime: BEST_TIMES[0],
  });
  const advanceTimer = useRef<number | null>(null);

  // Held in a ref so an inline callback from the page does not retrigger the
  // effect on every parent render — which, since the parent re-renders on each
  // answer, would loop.
  const onChangeRef = useRef(onAnswersChange);
  useEffect(() => {
    onChangeRef.current = onAnswersChange;
  });
  useEffect(() => {
    onChangeRef.current?.(answers);
  }, [answers]);

  useEffect(() => () => {
    if (advanceTimer.current) window.clearTimeout(advanceTimer.current);
  }, []);

  // The 180ms pause lets the tapped option register as selected before the
  // step advances; without it the choice reads as if it never landed.
  function choose(key: 'practiceType' | 'missedCalls', value: string) {
    setAnswers((prev) => ({ ...prev, [key]: value }));
    if (advanceTimer.current) window.clearTimeout(advanceTimer.current);
    advanceTimer.current = window.setTimeout(() => setStep((prev) => prev + 1), 180);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!answers.name.trim() || !answers.phone.trim()) {
      setError('We need a name and a number to put on the brief.');
      return;
    }
    setError(null);
    setStep(STEP_COUNT);
  }

  if (step === STEP_COUNT) {
    return <Brief answers={answers} />;
  }

  return (
    <div>
      <Progress step={step} />

      {step === 0 && (
        <Question
          title="What kind of practice are you running?"
          sub="It sets the greeting, the procedures, and how emergencies get routed."
        >
          <div className="rx-stagger grid gap-2.5 sm:grid-cols-2">
            {PRACTICE_TYPES.map((option) => (
              <Option
                key={option}
                label={option}
                selected={answers.practiceType === option}
                onSelect={() => choose('practiceType', option)}
              />
            ))}
          </div>
        </Question>
      )}

      {step === 1 && (
        <Question
          title="How many calls go to voicemail in a week?"
          sub="A rough number is fine — it's the fastest way to size what you're losing."
          onBack={() => setStep(0)}
        >
          <div className="rx-stagger grid gap-2.5">
            {MISSED_CALLS.map((option) => (
              <Option
                key={option}
                label={option}
                selected={answers.missedCalls === option}
                onSelect={() => choose('missedCalls', option)}
              />
            ))}
          </div>
        </Question>
      )}

      {step === 2 && (
        <Question
          title="Where should we reach you?"
          sub="Ten minutes on the phone and you'll have your number, your quote, and a go-live date."
          onBack={() => setStep(1)}
        >
          <form onSubmit={submit} className="flex flex-col gap-3.5" noValidate>
            <Field>
              <FieldLabel htmlFor="contact-name">Your name</FieldLabel>
              <TextInput
                id="contact-name"
                autoComplete="name"
                placeholder="Jane Smith"
                value={answers.name}
                onChange={(e) => setAnswers({ ...answers, name: e.target.value })}
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="contact-practice">Practice name</FieldLabel>
              <TextInput
                id="contact-practice"
                autoComplete="organization"
                placeholder="Green Valley Dental"
                value={answers.practice}
                onChange={(e) => setAnswers({ ...answers, practice: e.target.value })}
              />
            </Field>

            <div className="grid gap-3.5 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="contact-phone">Phone</FieldLabel>
                <TextInput
                  id="contact-phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="(415) 555-0142"
                  value={answers.phone}
                  onChange={(e) => setAnswers({ ...answers, phone: e.target.value })}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="contact-email">Email</FieldLabel>
                <TextInput
                  id="contact-email"
                  type="email"
                  autoComplete="email"
                  placeholder="jane@greenvalley.com"
                  value={answers.email}
                  onChange={(e) => setAnswers({ ...answers, email: e.target.value })}
                />
              </Field>
            </div>

            <Field>
              <FieldLabel htmlFor="contact-time">Best time to talk</FieldLabel>
              <SelectInput
                id="contact-time"
                value={answers.bestTime}
                onChange={(e) => setAnswers({ ...answers, bestTime: e.target.value })}
              >
                {BEST_TIMES.map((time) => (
                  <option key={time} value={time}>
                    {time}
                  </option>
                ))}
              </SelectInput>
            </Field>

            {error && (
              <p className="rounded-control border border-warn-border bg-warn-soft px-3.5 py-3 text-[12.5px] font-medium text-warn">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="grad-primary mt-1 flex h-[56px] items-center justify-center gap-2 rounded-button text-[15px] font-semibold text-white shadow-cta transition-opacity hover:opacity-90"
            >
              Get my call brief
              <ArrowRight className="size-[16px]" strokeWidth={2.5} />
            </button>

            <p className="text-center text-[11.5px] leading-[1.5] text-ink3">
              No card, no contract. We only use these details to prepare your call.
            </p>
          </form>
        </Question>
      )}
    </div>
  );
}

function Progress({ step }: { step: number }) {
  return (
    <div className="mb-7">
      <div className="mb-2.5 flex items-center justify-between text-[11.5px] font-semibold uppercase tracking-[0.12em] text-ink3">
        <span>
          Step {step + 1} of {STEP_COUNT}
        </span>
        <span className="hidden sm:block">Takes about a minute</span>
      </div>
      <div className="h-2 overflow-hidden rounded-pill bg-surface2">
        <div
          className="h-full rounded-pill bg-accent transition-[width] duration-500 ease-[cubic-bezier(.16,1,.3,1)]"
          style={{ width: `${Math.max(8, (step / STEP_COUNT) * 100)}%` }}
        />
      </div>
    </div>
  );
}

function Question({
  title,
  sub,
  onBack,
  children,
}: {
  title: string;
  sub: string;
  onBack?: () => void;
  children: ReactNode;
}) {
  return (
    <div className="animate-pop">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="mb-4 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-ink3 transition-colors hover:text-ink"
        >
          <ArrowLeft className="size-[14px]" />
          Back
        </button>
      )}
      <h1 className="mb-2 font-serif text-[30px] font-medium leading-[1.14] tracking-[-0.01em] text-ink md:text-[34px]">
        {title}
      </h1>
      <p className="mb-6 text-[14.5px] leading-[1.6] text-ink2">{sub}</p>
      {children}
    </div>
  );
}

function Option({
  label,
  selected,
  onSelect,
}: {
  label: string;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={cn(
        'flex min-h-[54px] items-center justify-between gap-3 rounded-control border px-[17px] text-left text-[14px] font-semibold transition-colors duration-150',
        selected
          ? 'border-primary bg-primary-soft text-primary'
          : 'border-border bg-surface2 text-ink hover:border-primary/40 hover:bg-surface'
      )}
    >
      {label}
      <span
        className={cn(
          'flex size-[22px] shrink-0 items-center justify-center rounded-pill border transition-colors',
          selected ? 'border-primary bg-primary text-white' : 'border-border'
        )}
      >
        {selected && <Check className="size-[13px]" strokeWidth={3} />}
      </span>
    </button>
  );
}

/**
 * Closing screen. It hands the visitor the line to call and everything they
 * told us, so the call opens where the funnel left off rather than at "so what
 * do you do?". It promises no callback, because nothing was sent anywhere.
 */
/**
 * First name for the greeting, skipping a leading title. Titles are kept with
 * the name that follows ("Dr. Reyes") rather than greeting someone as "Dr.",
 * and the trailing period is dropped so a title never doubles it up.
 */
const TITLES = new Set(['dr', 'dr.', 'mr', 'mr.', 'mrs', 'mrs.', 'ms', 'ms.', 'prof', 'prof.']);

function greetingName(full: string): string {
  const parts = full.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '';
  if (parts.length > 1 && TITLES.has(parts[0].toLowerCase())) {
    return `${parts[0].replace(/\.$/, '')}. ${parts[parts.length - 1]}`;
  }
  return parts[0];
}

function Brief({ answers }: { answers: Answers }) {
  const rows = [
    answers.plan && { label: 'Plan', value: answers.plan },
    answers.practice && { label: 'Practice', value: answers.practice },
    answers.practiceType && { label: 'Type', value: answers.practiceType },
    answers.missedCalls && { label: 'Missed calls', value: answers.missedCalls },
    answers.bestTime && { label: 'Best time', value: answers.bestTime },
  ].filter(Boolean) as { label: string; value: string }[];

  return (
    <div className="animate-pop">
      <div className="mb-5 inline-flex items-center gap-2 rounded-pill bg-accent-soft px-[13px] py-1.5 text-[12px] font-semibold text-accent-deep">
        <Check className="size-[14px]" strokeWidth={3} />
        Brief ready
      </div>

      <h1 className="mb-2 font-serif text-[32px] font-medium leading-[1.12] tracking-[-0.01em] text-ink md:text-[36px]">
        {greetingName(answers.name)
          ? `You're set, ${greetingName(answers.name)}.`
          : "You're set."}
      </h1>
      <p className="mb-7 text-[15px] leading-[1.6] text-ink2">
        Call the line below and we'll pick up on the first ring — the same way your patients will.
        Everything you just told us is here, so you won't repeat a word of it.
      </p>

      <a
        href={SALES_PHONE_HREF}
        className="rx-press grad-primary mb-4 flex h-[64px] items-center justify-center gap-3 rounded-button text-white shadow-cta transition-opacity hover:opacity-90"
      >
        <Phone className="size-[18px]" />
        <span className="font-mono text-[19px] font-semibold tracking-[-0.01em]">
          {SALES_PHONE_DISPLAY}
        </span>
      </a>

      {rows.length > 0 && (
        <div className="mb-5 overflow-hidden rounded-panel border border-border bg-surface shadow-card">
          <div className="border-b border-border2 bg-surface2 px-[18px] py-3 text-[11px] font-semibold uppercase tracking-[0.09em] text-ink3">
            Your call brief
          </div>
          {rows.map((row) => (
            <div
              key={row.label}
              className="flex items-center justify-between gap-4 border-b border-border2 px-[18px] py-3.5 last:border-b-0"
            >
              <span className="text-[12.5px] font-semibold text-ink3">{row.label}</span>
              <span className="text-right text-[13.5px] font-semibold text-ink">{row.value}</span>
            </div>
          ))}
        </div>
      )}

      {/* The page footer already carries "Back to home". */}
      <div className="text-center text-[13px] font-semibold">
        <Link to="/signup" className="text-primary hover:underline">
          Or start the 3-day trial →
        </Link>
      </div>
    </div>
  );
}
