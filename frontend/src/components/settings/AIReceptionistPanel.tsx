import { useEffect, useState, type FormEvent } from 'react';
import { Bot, CreditCard, PhoneCall, Save, Stethoscope } from 'lucide-react';
import { authedRequest } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useToast } from '@/lib/toast-context';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';

interface SubscriptionPlan {
  id: string;
  name: string;
  price_cents: number;
  currency?: string;
  interval?: string;
}

interface Subscription {
  status: string;
  voice_features_enabled?: boolean;
  plan?: SubscriptionPlan;
}

function formatPlanPrice(plan?: SubscriptionPlan) {
  if (!plan) return '$299.99/mo';
  const amount = (plan.price_cents / 100).toFixed(2);
  return `$${amount}/${plan.interval === 'month' ? 'mo' : plan.interval || 'mo'}`;
}

interface VoiceState {
  phone_number?: string | null;
  area_code?: string | null;
  status?: string;
  vapi_assistant_id?: string;
  vapi_phone_number_id?: string;
}

interface AiSettings {
  greeting: string;
  tone: string;
  appointment_duration_minutes: number;
  appointment_buffer_minutes: number;
  transfer_phone: string;
  emergency_escalation_text: string;
}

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

interface VoiceResponse {
  success: boolean;
  voice: VoiceState | null;
  subscription: Subscription;
  entitlement?: Entitlement;
  settings: AiSettings;
}

const defaultSettings: AiSettings = {
  greeting: 'Thank you for calling. How may I help you today?',
  tone: 'warm, calm, and professional',
  appointment_duration_minutes: 30,
  appointment_buffer_minutes: 0,
  transfer_phone: '',
  emergency_escalation_text: 'If this is a medical emergency, please hang up and call 911.',
};

// Fallback only, for a backend that predates the entitlement payload. The client
// must not be the authority on billing state: this list was missing 'on_trial' -
// the exact status Lemon Squeezy sends while trialing - which left trial customers
// staring at an "Activate Billing" button and a disabled Assign-number button.
function isActive(status?: string) {
  return ['active', 'paid', 'trialing', 'on_trial'].includes((status || '').toLowerCase());
}

export function AIReceptionistPanel() {
  const { hasActiveBusinessContext, currentUser } = useAuth();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [billing, setBilling] = useState(false);
  const [provisioning, setProvisioning] = useState(false);
  const [testCalling, setTestCalling] = useState(false);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [entitlement, setEntitlement] = useState<Entitlement | null>(null);
  const [voice, setVoice] = useState<VoiceState | null>(null);
  const [settings, setSettings] = useState<AiSettings>(defaultSettings);
  const [areaCode, setAreaCode] = useState('');
  const [testPhone, setTestPhone] = useState('');

  const hasBusiness = hasActiveBusinessContext();
  // The backend owns this decision - it accounts for trials, paid-through
  // cancellations and grace periods that a status string alone cannot express.
  const billingActive = entitlement ? entitlement.allowed : isActive(subscription?.status);
  const trialing = entitlement?.state === 'trialing';
  const trialDaysLeft =
    entitlement?.trial_seconds_remaining != null
      ? Math.max(0, Math.ceil(entitlement.trial_seconds_remaining / 86400))
      : null;

  async function loadVoice() {
    if (!hasBusiness) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await authedRequest<VoiceResponse>('/business/voice', { method: 'GET' });
      setVoice(data.voice);
      setSubscription(data.subscription);
      setEntitlement(data.entitlement ?? null);
      setSettings({ ...defaultSettings, ...(data.settings || {}) });
      setAreaCode(data.voice?.area_code || '');
    } catch (error) {
      toast.show(error instanceof Error ? error.message : 'Failed to load AI receptionist', 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadVoice();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasBusiness]);

  function updateSetting<K extends keyof AiSettings>(key: K, value: AiSettings[K]) {
    setSettings((prev) => ({ ...prev, [key]: value }));
  }

  async function startCheckout() {
    setBilling(true);
    try {
      const data = await authedRequest<{ checkout_url?: string }>('/billing/checkout', {
        method: 'POST',
        body: JSON.stringify({ email: currentUser?.email || '' }),
      });
      if (data.checkout_url) {
        window.location.href = data.checkout_url;
      } else {
        toast.show('Checkout URL was not returned.', 'error');
      }
    } catch (error) {
      toast.show(error instanceof Error ? error.message : 'Unable to start checkout', 'error');
    } finally {
      setBilling(false);
    }
  }

  async function saveSettings(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const data = await authedRequest<{ settings: AiSettings }>('/business/ai-settings', {
        method: 'PATCH',
        body: JSON.stringify(settings),
      });
      setSettings({ ...defaultSettings, ...(data.settings || {}) });
      toast.show('AI receptionist settings saved.', 'success');
    } catch (error) {
      toast.show(error instanceof Error ? error.message : 'Failed to save AI settings', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function provisionNumber() {
    if (!areaCode.trim()) {
      toast.show('Enter a US area code first.', 'error');
      return;
    }
    setProvisioning(true);
    try {
      const data = await authedRequest<{ voice: VoiceState }>('/business/voice/provision', {
        method: 'POST',
        body: JSON.stringify({ area_code: areaCode }),
      });
      setVoice(data.voice);
      toast.show('Vapi number assigned.', 'success');
    } catch (error) {
      toast.show(error instanceof Error ? error.message : 'Unable to provision Vapi number', 'error');
    } finally {
      setProvisioning(false);
    }
  }

  async function startTestCall() {
    if (!testPhone.trim()) {
      toast.show('Enter the phone number to call.', 'error');
      return;
    }
    setTestCalling(true);
    try {
      await authedRequest('/business/voice/test-call', {
        method: 'POST',
        body: JSON.stringify({ customer_phone: testPhone }),
      });
      toast.show('Vapi test call started.', 'success');
    } catch (error) {
      toast.show(error instanceof Error ? error.message : 'Unable to start test call', 'error');
    } finally {
      setTestCalling(false);
    }
  }

  if (!hasBusiness) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-6 text-ink3">
        Create your business before configuring the AI receptionist.
      </div>
    );
  }

  if (loading) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-6 text-ink3">
        Loading AI receptionist...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="rounded-2xl border border-border bg-surface p-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-ink">
              <CreditCard className="h-5 w-5 text-primary" />
              <h3 className="font-semibold">Billing</h3>
            </div>
            <Badge className={billingActive ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/15 text-warn'}>
              {entitlement?.state || subscription?.status || 'pending'}
            </Badge>
          </div>
          <p className="text-2xl font-bold text-ink">{formatPlanPrice(subscription?.plan)}</p>
          <p className="mt-1 text-sm text-ink3">{subscription?.plan?.name || 'Practice plan'}</p>
          {trialing && trialDaysLeft !== null && (
            <p className="mt-2 text-sm text-warn">
              {trialDaysLeft === 0
                ? 'Trial ends today.'
                : `Trial ends in ${trialDaysLeft} day${trialDaysLeft === 1 ? '' : 's'}.`}
            </p>
          )}
          {entitlement?.state === 'degraded' && (
            <p className="mt-2 text-sm text-warn">
              Your trial has ended. Calls are being answered with a take-a-message
              greeting until you activate billing.
            </p>
          )}
          {(!billingActive || trialing) && (
            <Button onClick={startCheckout} disabled={billing} className="mt-4 w-full grad-primary text-white shadow-btn-primary hover:opacity-90">
              {billing ? 'Opening...' : trialing ? 'Activate Billing Now' : 'Activate Billing'}
            </Button>
          )}
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5 xl:col-span-2">
          <div className="mb-4 flex items-center gap-2 text-ink">
            <PhoneCall className="h-5 w-5 text-primary" />
            <h3 className="font-semibold">Vapi Number</h3>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-[140px_1fr_auto]">
            <div>
              <Label htmlFor="area-code" className="text-ink2">Area code</Label>
              <Input id="area-code" value={areaCode} onChange={(e) => setAreaCode(e.target.value)} placeholder="415" maxLength={3} />
            </div>
            <div>
              <Label className="text-ink2">Assigned number</Label>
              <div className="flex h-10 items-center rounded-lg border border-border bg-surface px-3 font-mono text-sm text-ink">
                {voice?.phone_number || 'Not assigned'}
              </div>
            </div>
            <div className="flex items-end">
              <Button onClick={provisionNumber} disabled={provisioning || !billingActive} className="w-full grad-primary text-white shadow-btn-primary hover:opacity-90 md:w-auto">
                {provisioning ? 'Assigning...' : voice?.phone_number ? 'Update' : 'Assign'}
              </Button>
            </div>
          </div>
        </div>
      </div>

      <form onSubmit={saveSettings} className="rounded-2xl border border-border bg-surface p-6">
        <div className="mb-5 flex items-center gap-2 text-ink">
          <Bot className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold">AI Receptionist</h3>
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="space-y-2 lg:col-span-2">
            <Label htmlFor="ai-greeting" className="text-ink2">Greeting</Label>
            <Textarea id="ai-greeting" value={settings.greeting} onChange={(e) => updateSetting('greeting', e.target.value)} rows={3} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ai-tone" className="text-ink2">Tone</Label>
            <Input id="ai-tone" value={settings.tone} onChange={(e) => updateSetting('tone', e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="transfer-phone" className="text-ink2">Transfer phone</Label>
            <Input id="transfer-phone" value={settings.transfer_phone} onChange={(e) => updateSetting('transfer_phone', e.target.value)} placeholder="+14155551212" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="duration" className="text-ink2">Appointment duration</Label>
            <Input id="duration" type="number" min={5} step={5} value={settings.appointment_duration_minutes} onChange={(e) => updateSetting('appointment_duration_minutes', Number(e.target.value) || 30)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="buffer" className="text-ink2">Buffer minutes</Label>
            <Input id="buffer" type="number" min={0} step={5} value={settings.appointment_buffer_minutes} onChange={(e) => updateSetting('appointment_buffer_minutes', Number(e.target.value) || 0)} />
          </div>
          <div className="space-y-2 lg:col-span-2">
            <Label htmlFor="emergency" className="text-ink2">Emergency escalation</Label>
            <Textarea id="emergency" value={settings.emergency_escalation_text} onChange={(e) => updateSetting('emergency_escalation_text', e.target.value)} rows={2} />
          </div>
        </div>
        <Button type="submit" disabled={saving} className="mt-5 grad-primary text-white shadow-btn-primary hover:opacity-90">
          <Save className="mr-2 h-4 w-4" />
          {saving ? 'Saving...' : 'Save AI Settings'}
        </Button>
      </form>

      <div className="rounded-2xl border border-border bg-surface p-6">
        <div className="mb-4 flex items-center gap-2 text-ink">
          <Stethoscope className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold">Test Appointment Call</h3>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_auto]">
          <Input value={testPhone} onChange={(e) => setTestPhone(e.target.value)} placeholder="+14155551212" />
          <Button onClick={startTestCall} disabled={testCalling || !voice?.phone_number || !billingActive} className="grad-primary text-white shadow-btn-primary hover:opacity-90">
            {testCalling ? 'Calling...' : 'Start Test Call'}
          </Button>
        </div>
      </div>
    </div>
  );
}
