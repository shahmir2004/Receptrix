import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, Phone } from 'lucide-react';
import { Logo } from '@/components/ui/logo';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import ContactFunnel, { type Answers } from '@/components/contact/ContactFunnel';
import ContactShowcase from '@/components/contact/ContactShowcase';
import { SALES_PHONE_DISPLAY, SALES_PHONE_HREF } from '@/lib/contact';

const EMPTY: Answers = {
  plan: '',
  practiceType: '',
  missedCalls: '',
  name: '',
  practice: '',
  phone: '',
  email: '',
  bestTime: '',
};

/**
 * Where "Book now" lands. The pricing cards pass the plan they were clicked on
 * through router state so the funnel opens already knowing it.
 */
export default function ContactPage() {
  const { state } = useLocation() as { state: { plan?: string } | null };
  const plan = state?.plan;
  const [answers, setAnswers] = useState<Answers>({ ...EMPTY, plan: plan ?? '' });

  const handleAnswers = useCallback((next: Answers) => setAnswers(next), []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="grid min-h-screen md:grid-cols-2">
      <div className="flex flex-col bg-surface px-5 pb-8 pt-7 md:px-8 lg:px-12">
        <div className="flex items-center justify-between">
          <Link to="/" aria-label="Receptrix home">
            <Logo size={28} wordmarkClassName="text-[18px]" />
          </Link>
          <div className="flex items-center gap-3">
            {/* On a phone this is the fastest path off the page — keep it in
                the header at every width, not just desktop. */}
            <a
              href={SALES_PHONE_HREF}
              className="rx-press inline-flex items-center gap-1.5 rounded-pill border border-border bg-surface2 px-3 py-2 font-mono text-[12.5px] font-semibold text-primary md:border-0 md:bg-transparent md:px-0 md:py-0 md:text-[13.5px] md:hover:underline"
            >
              <Phone className="size-[13px] md:hidden" />
              {SALES_PHONE_DISPLAY}
            </a>
            <ThemeToggle />
          </div>
        </div>

        <div className="flex flex-1 flex-col justify-center py-10">
          <div className="mx-auto w-full max-w-[440px]">
            <ContactFunnel plan={plan} onAnswersChange={handleAnswers} />
          </div>
        </div>

        <Link
          to="/"
          className="mx-auto inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-ink3 transition-colors hover:text-ink"
        >
          <ArrowLeft className="size-[13px]" />
          Back to home
        </Link>
      </div>

      <ContactShowcase answers={answers} />
    </div>
  );
}
