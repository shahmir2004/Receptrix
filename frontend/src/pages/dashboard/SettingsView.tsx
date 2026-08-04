import { useEffect, useState } from 'react';
import { authedRequest } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { Panel } from '@/components/ui/panel';
import { SetupBanner } from '@/components/dashboard/SetupBanner';
import { ProfileForm, PasswordForm, BusinessInfoForm } from '@/components/settings';

interface Subscription {
  plan_name?: string | null;
  status?: string | null;
}

const PLAN_PRICES: Record<string, string> = {
  dental_clinic: '$399.99/mo',
  medical_clinic: '$299.99/mo',
  general_business: '$199.99/mo',
};

export default function SettingsView() {
  const { hasActiveBusinessContext, businessMemberships, currentBusinessId } = useAuth();
  const hasBusiness = hasActiveBusinessContext();
  const [subscription, setSubscription] = useState<Subscription | null>(null);

  const activeBusiness =
    businessMemberships.find((b) => b.business_id === currentBusinessId) ??
    businessMemberships[0] ??
    null;

  useEffect(() => {
    if (!hasBusiness) return;
    let cancelled = false;
    authedRequest<{ subscription?: Subscription }>('/business/voice')
      .then((data) => {
        if (!cancelled) setSubscription(data.subscription ?? null);
      })
      .catch(() => {
        /* plan card falls back to the business type */
      });
    return () => {
      cancelled = true;
    };
  }, [hasBusiness]);

  const businessType = activeBusiness?.business_type ?? 'general_business';
  const planLabel = subscription?.plan_name ?? businessType.replace(/_/g, ' ');
  const planPrice = PLAN_PRICES[businessType] ?? '—';

  return (
    <div className="flex flex-col gap-3.5">
      {!hasBusiness && <SetupBanner />}

      <div className="grid items-start gap-3.5 grid-cols-[minmax(0,1fr)] xl:grid-cols-2">
        <div className="flex flex-col gap-3.5">
          <BusinessInfoForm />
          <ProfileForm />
          <PasswordForm />
        </div>

        <div className="flex flex-col gap-3.5">
          <Panel className="p-5">
            <h2 className="text-panel-title font-bold text-ink">Plan</h2>
            <p className="mt-1.5 text-[13px] font-semibold capitalize text-ink2">
              {planLabel} · {planPrice}
            </p>
            {subscription?.status && (
              <p className="mt-1 text-[12px] capitalize text-ink3">
                Billing status: {subscription.status}
              </p>
            )}
            <p className="mt-4 text-[11.5px] leading-[1.5] text-ink3">
              Includes one US phone number and 500 voice minutes a month.
            </p>
          </Panel>
        </div>
      </div>
    </div>
  );
}
