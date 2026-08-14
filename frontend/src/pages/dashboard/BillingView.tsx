import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, CreditCard, Loader2, Phone, ShieldCheck, TriangleAlert } from 'lucide-react';
import { authedRequest } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useToast } from '@/lib/toast-context';
import { openCheckoutOverlay, preloadCheckout } from '@/lib/lemonsqueezy';
import { Panel } from '@/components/ui/panel';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface Entitlement {
  allowed: boolean;
  state: string;
  reason: string;
  trial_ends_at: string | null;
  trial_seconds_remaining: number | null;
  included_minutes: number;
  used_minutes: number;
  hipaa_enabled: boolean;
  subscription_status: string | null;
}

interface Usage {
  period_start: string;
  period_end: string;
  included_minutes: number;
  used_minutes: number;
  remaining_minutes: number;
  overage_minutes: number;
  overage_cents: number;
}

interface PlanTerms {
  name: string;
  price_cents: number;
  currency: string;
  interval: string;
  included_minutes: number;
  overage_cents_per_minute: number;
  has_contract: boolean;
}

interface OnboardingFee {
  amount_cents: number;
  gross_cents: number;
  discount_cents: number;
  status: string;
}

interface ProviderInfo {
  name: string;
  supports_hosted_checkout: boolean;
  customer_portal_url: string | null;
}

interface ManualInvoice {
  id: string;
  kind: string;
  amount_cents: number;
  status: string;
  description: string;
  issued_at: string;
  due_at: string | null;
  paid_at: string | null;
}

interface PayInstructions {
  method: string;
  payable_to: string;
  email: string;
  detail: string;
  amount_cents: number;
  currency: string;
  reference: string;
  due_at: string;
  note: string;
}

interface CheckoutSession {
  kind: string;
  provider: string;
  amount_cents: number;
  is_hosted: boolean;
  checkout_url?: string;
  reference?: string;
  instructions?: PayInstructions;
}

interface BillingOverview {
  success: boolean;
  subscription: { status?: string | null } | null;
  entitlement: Entitlement;
  usage: Usage;
  plan: PlanTerms;
  onboarding_fee: OnboardingFee;
  provider: ProviderInfo;
  invoices: ManualInvoice[];
}

function money(cents: number): string {
  return `$${(cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

const STATE_TONE: Record<string, string> = {
  active: 'bg-emerald-500/15 text-emerald-300',
  trialing: 'bg-sky-500/15 text-sky-300',
  degraded: 'bg-amber-500/15 text-warn',
  suspended: 'bg-rose-500/15 text-rose-300',
  cancelled: 'bg-rose-500/15 text-rose-300',
  setup: 'bg-slate-500/15 text-ink3',
};

const STATE_LABEL: Record<string, string> = {
  active: 'Active',
  trialing: 'Trial running',
  degraded: 'Trial ended',
  suspended: 'Suspended',
  cancelled: 'Cancelled',
  setup: 'Not started',
};

export default function BillingView() {
  const { hasActiveBusinessContext } = useAuth();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [data, setData] = useState<BillingOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<'subscription' | 'onboarding' | null>(null);
  const [awaitingWebhook, setAwaitingWebhook] = useState(false);
  const [instructions, setInstructions] = useState<PayInstructions | null>(null);
  const pollTimer = useRef<number | null>(null);

  const hasBusiness = hasActiveBusinessContext();

  const load = useCallback(async () => {
    if (!hasBusiness) {
      setLoading(false);
      return null;
    }
    try {
      const next = await authedRequest<BillingOverview>('/billing/overview');
      setData(next);
      return next;
    } catch (error) {
      toast.show(error instanceof Error ? error.message : 'Could not load billing', 'error');
      return null;
    } finally {
      setLoading(false);
    }
  }, [hasBusiness, toast]);

  useEffect(() => {
    void load();
    preloadCheckout();
    return () => {
      if (pollTimer.current) window.clearTimeout(pollTimer.current);
    };
  }, [load]);

  /**
   * Payment confirms client-side before our webhook lands. Without this the client
   * pays, returns to a page still saying "inactive", and reasonably concludes it
   * failed. Poll until entitlement flips, then stop.
   */
  const pollUntilActive = useCallback(
    (attempt = 0) => {
      setAwaitingWebhook(true);
      pollTimer.current = window.setTimeout(async () => {
        const next = await load();
        const settled = next?.entitlement.state === 'active' || next?.onboarding_fee.status === 'paid';
        if (settled || attempt >= 19) {
          setAwaitingWebhook(false);
          if (!settled) {
            toast.show(
              'Payment received. Activation is taking a moment — refresh shortly if it does not update.',
              'info'
            );
          }
          return;
        }
        pollUntilActive(attempt + 1);
      }, 3000);
    },
    [load, toast]
  );

  // Returning from a hosted redirect (rather than the overlay) lands here.
  useEffect(() => {
    if (searchParams.get('checkout') === 'success') {
      searchParams.delete('checkout');
      setSearchParams(searchParams, { replace: true });
      pollUntilActive();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function startCheckout(kind: 'subscription' | 'onboarding') {
    setBusy(kind);
    try {
      const path = kind === 'onboarding' ? '/billing/onboarding-checkout' : '/billing/checkout';
      const session = await authedRequest<CheckoutSession>(path, {
        method: 'POST',
        body: JSON.stringify({}),
      });

      // An offline provider has no card form. Show where to send the money instead
      // of pretending a checkout exists.
      if (!session.is_hosted || !session.checkout_url) {
        setInstructions(session.instructions ?? null);
        void load();
        return;
      }

      const outcome = await openCheckoutOverlay(session.checkout_url);
      if (outcome === 'success') {
        toast.show('Payment received. Activating your account…', 'success');
        pollUntilActive();
      }
    } catch (error) {
      toast.show(error instanceof Error ? error.message : 'Could not start checkout', 'error');
    } finally {
      setBusy(null);
    }
  }

  if (!hasBusiness) {
    return <Panel className="p-6 text-ink3">Add your practice from Settings to manage billing.</Panel>;
  }

  if (loading) {
    return <Panel className="p-6 text-ink3">Loading billing…</Panel>;
  }

  if (!data) {
    return <Panel className="p-6 text-ink3">Billing is unavailable right now.</Panel>;
  }

  const { entitlement, usage, plan, onboarding_fee: fee } = data;
  const trialDays =
    entitlement.trial_seconds_remaining != null
      ? Math.max(0, Math.ceil(entitlement.trial_seconds_remaining / 86400))
      : null;
  const usedPct = usage.included_minutes
    ? Math.min(100, Math.round((usage.used_minutes / usage.included_minutes) * 100))
    : 0;
  const feeDue = fee.status === 'due' && fee.amount_cents > 0;
  const subscribed = entitlement.state === 'active';
  const hosted = data.provider.supports_hosted_checkout;
  const payCta = hosted ? 'Activate billing' : 'Get payment details';
  const openInvoices = (data.invoices ?? []).filter((i) => i.status === 'issued');

  return (
    <div className="space-y-6">
      {instructions && (
        <Panel className="border-primary/40 p-5">
          <div className="flex items-center gap-2 text-ink">
            <CreditCard className="h-5 w-5 text-primary" />
            <h3 className="font-semibold">Pay by {instructions.method}</h3>
          </div>
          <p className="mt-1 text-sm text-ink3">{instructions.note}</p>

          <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <dt className="text-xs uppercase tracking-wide text-ink3">Amount</dt>
              <dd className="text-lg font-semibold tabular-nums text-ink">
                {money(instructions.amount_cents)} {instructions.currency}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-ink3">Reference</dt>
              <dd className="font-mono text-lg font-semibold text-ink">{instructions.reference}</dd>
            </div>
            {instructions.payable_to && (
              <div>
                <dt className="text-xs uppercase tracking-wide text-ink3">Payable to</dt>
                <dd className="text-ink">{instructions.payable_to}</dd>
              </div>
            )}
            {instructions.email && (
              <div>
                <dt className="text-xs uppercase tracking-wide text-ink3">Account</dt>
                <dd className="break-all text-ink">{instructions.email}</dd>
              </div>
            )}
            {instructions.detail && (
              <div className="sm:col-span-2">
                <dt className="text-xs uppercase tracking-wide text-ink3">Details</dt>
                <dd className="whitespace-pre-wrap text-ink">{instructions.detail}</dd>
              </div>
            )}
            <div>
              <dt className="text-xs uppercase tracking-wide text-ink3">Due by</dt>
              <dd className="tabular-nums text-ink">{instructions.due_at}</dd>
            </div>
          </dl>

          <Button
            onClick={() => setInstructions(null)}
            className="mt-4 border border-border bg-transparent text-ink hover:bg-surface2"
          >
            Done
          </Button>
        </Panel>
      )}

      {!instructions && openInvoices.length > 0 && (
        <Panel className="border-amber-500/40 bg-amber-500/5 p-4">
          <p className="text-sm text-ink">
            <span className="font-semibold">
              {openInvoices.length} invoice{openInvoices.length === 1 ? '' : 's'} awaiting payment
            </span>{' '}
            — {money(openInvoices.reduce((sum, i) => sum + i.amount_cents, 0))} total. Your service
            continues while these are outstanding.
          </p>
        </Panel>
      )}

      {awaitingWebhook && (
        <Panel className="flex items-center gap-3 border-sky-500/40 p-4 text-sm text-ink2">
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-primary" />
          Confirming your payment with the provider. This usually takes a few seconds.
        </Panel>
      )}

      {entitlement.state === 'degraded' && (
        <Panel className="flex items-start gap-3 border-amber-500/40 bg-amber-500/5 p-4">
          <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0 text-warn" />
          <div className="text-sm">
            <p className="font-semibold text-ink">Your trial has ended</p>
            <p className="mt-1 text-ink2">
              Your line is still up, but callers now hear a take-a-message greeting instead of the
              full receptionist. Activate billing to restore booking.
            </p>
          </div>
        </Panel>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Plan */}
        <Panel className="p-5 lg:col-span-2">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div className="flex items-center gap-2 text-ink">
              <CreditCard className="h-5 w-5 text-primary" />
              <h3 className="font-semibold">{plan.name}</h3>
            </div>
            <Badge className={STATE_TONE[entitlement.state] ?? STATE_TONE.setup}>
              {STATE_LABEL[entitlement.state] ?? entitlement.state}
            </Badge>
          </div>

          <p className="text-3xl font-bold tabular-nums text-ink">
            {money(plan.price_cents)}
            <span className="ml-1 text-base font-normal text-ink3">/{plan.interval}</span>
          </p>
          <p className="mt-1 text-sm text-ink3">
            {plan.included_minutes.toLocaleString()} voice minutes included
            {plan.overage_cents_per_minute > 0 &&
              `, then ${money(plan.overage_cents_per_minute)}/min`}
          </p>

          {trialDays !== null && entitlement.state === 'trialing' && (
            <p className="mt-3 text-sm text-sky-300">
              {trialDays === 0
                ? 'Your trial ends today.'
                : `${trialDays} day${trialDays === 1 ? '' : 's'} left in your trial.`}
            </p>
          )}

          {!plan.has_contract && (
            <p className="mt-3 text-xs text-ink3">
              Showing default terms — your account has no negotiated plan on file yet.
            </p>
          )}

          <div className="mt-5 flex flex-wrap gap-3">
            <Button
              onClick={() => startCheckout('subscription')}
              disabled={busy !== null || awaitingWebhook}
              className="grad-primary text-white shadow-btn-primary hover:opacity-90"
            >
              {busy === 'subscription'
                ? 'Opening…'
                : subscribed && hosted
                  ? 'Update payment method'
                  : payCta}
            </Button>
            {data.provider.customer_portal_url && (
              <a
                href={data.provider.customer_portal_url}
                target="_blank"
                rel="noreferrer"
                className="self-center text-sm text-primary underline underline-offset-2"
              >
                Manage subscription
              </a>
            )}
            {subscribed && !data.provider.customer_portal_url && (
              <p className="self-center text-xs text-ink3">
                To cancel, contact support — your line stays live through the end of the period you
                have paid for.
              </p>
            )}
          </div>
        </Panel>

        {/* Usage */}
        <Panel className="p-5">
          <div className="mb-4 flex items-center gap-2 text-ink">
            <Phone className="h-5 w-5 text-primary" />
            <h3 className="font-semibold">This period</h3>
          </div>

          <p className="text-3xl font-bold tabular-nums text-ink">
            {usage.used_minutes.toLocaleString()}
            <span className="ml-1 text-base font-normal text-ink3">
              / {usage.included_minutes.toLocaleString()} min
            </span>
          </p>

          <div
            className="mt-3 h-2 w-full overflow-hidden rounded-full bg-border"
            role="progressbar"
            aria-valuenow={usedPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Voice minutes used this period"
          >
            <div
              className={usedPct >= 100 ? 'h-full bg-warn' : 'h-full grad-primary'}
              style={{ width: `${usedPct}%` }}
            />
          </div>

          <dl className="mt-4 space-y-1.5 text-sm">
            <div className="flex justify-between">
              <dt className="text-ink3">Remaining</dt>
              <dd className="tabular-nums text-ink">{usage.remaining_minutes.toLocaleString()} min</dd>
            </div>
            {usage.overage_minutes > 0 && (
              <div className="flex justify-between">
                <dt className="text-warn">Overage</dt>
                <dd className="tabular-nums text-warn">
                  {usage.overage_minutes.toLocaleString()} min · {money(usage.overage_cents)}
                </dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-ink3">Renews</dt>
              <dd className="tabular-nums text-ink">{usage.period_end}</dd>
            </div>
          </dl>
        </Panel>
      </div>

      {/* Onboarding fee */}
      {fee.gross_cents > 0 && (
        <Panel className="p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-ink">
                {fee.status === 'paid' ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                ) : (
                  <ShieldCheck className="h-5 w-5 text-primary" />
                )}
                <h3 className="font-semibold">Onboarding &amp; setup</h3>
              </div>
              <p className="mt-1 text-sm text-ink3">
                One-time. Number provisioning, receptionist configuration, your service catalogue and
                a guided go-live session.
              </p>
              {fee.discount_cents > 0 && (
                <p className="mt-1 text-sm text-emerald-300">
                  {money(fee.discount_cents)} discount applied.
                </p>
              )}
            </div>

            <div className="text-right">
              <p className="text-2xl font-bold tabular-nums text-ink">
                {fee.discount_cents > 0 && (
                  <span className="mr-2 text-base font-normal text-ink3 line-through">
                    {money(fee.gross_cents)}
                  </span>
                )}
                {money(fee.amount_cents)}
              </p>
              {fee.status === 'paid' ? (
                <Badge className="mt-2 bg-emerald-500/15 text-emerald-300">Paid</Badge>
              ) : fee.status === 'waived' ? (
                <Badge className="mt-2 bg-emerald-500/15 text-emerald-300">Waived</Badge>
              ) : (
                <Button
                  onClick={() => startCheckout('onboarding')}
                  disabled={busy !== null || awaitingWebhook || !feeDue}
                  className="mt-2 grad-primary text-white shadow-btn-primary hover:opacity-90"
                >
                  {busy === 'onboarding' ? 'Opening…' : hosted ? 'Pay setup fee' : 'Get payment details'}
                </Button>
              )}
            </div>
          </div>
        </Panel>
      )}

      <p className="text-xs text-ink3">
        {hosted
          ? 'Card payments are processed by our merchant of record. Card details are entered directly with them and never touch Receptrix servers.'
          : 'Invoices are settled by bank or Payoneer transfer. We never ask for card details by email — if you receive such a request, it is not from us.'}
      </p>
    </div>
  );
}
