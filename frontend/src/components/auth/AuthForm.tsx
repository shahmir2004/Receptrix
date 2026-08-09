import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { useToast } from '@/lib/toast-context';
import { publicRequest } from '@/lib/api';
import { Field, FieldHint, FieldLabel, SelectInput, TextInput } from '@/components/ui/field';
import { cn } from '@/lib/utils';

export type AuthMode = 'signin' | 'signup';

const RESEND_COOLDOWN = 30;

/** Matches the business_type values the /auth/signup endpoint accepts. */
const PRACTICE_TYPES = [
  { value: 'dental_clinic', label: 'Dental clinic' },
  { value: 'medical_clinic', label: 'Medical clinic' },
  { value: 'urgent_care', label: 'Urgent care' },
  { value: 'specialist_practice', label: 'Specialist practice' },
  { value: 'mental_health', label: 'Mental health practice' },
  { value: 'other_healthcare', label: 'Other healthcare' },
  { value: 'general_business', label: 'General business' },
];

function validatePassword(pw: string): string | null {
  if (pw.length < 8) return 'Password must be at least 8 characters.';
  if (!/[A-Z]/.test(pw)) return 'Password must contain an uppercase letter.';
  if (!/[a-z]/.test(pw)) return 'Password must contain a lowercase letter.';
  if (!/\d/.test(pw)) return 'Password must contain a number.';
  return null;
}

/**
 * Sign in / create account, plus the verification-sent and email-not-verified
 * states. The parent remounts this on route change, so switching tabs resets
 * every field and transient state.
 */
export default function AuthForm({ mode }: { mode: AuthMode }) {
  const isSignUp = mode === 'signup';

  const [fullName, setFullName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [businessType, setBusinessType] = useState('dental_clinic');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [notVerified, setNotVerified] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const cooldownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const { login, signup, ensureActiveBusinessContext } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    return () => {
      if (cooldownRef.current) clearInterval(cooldownRef.current);
    };
  }, []);

  function startCooldown() {
    setCooldown(RESEND_COOLDOWN);
    cooldownRef.current = setInterval(() => {
      setCooldown((prev) => {
        if (prev <= 1) {
          if (cooldownRef.current) clearInterval(cooldownRef.current);
          cooldownRef.current = null;
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }

  async function handleSignIn() {
    try {
      await login(email, password);
      const hasBusiness = await ensureActiveBusinessContext();
      toast.show(
        hasBusiness
          ? 'Signed in successfully!'
          : 'Signed in. Add your practice from Settings to continue.',
        hasBusiness ? 'success' : 'info'
      );
      navigate('/dashboard');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sign in failed';
      if (message === 'EMAIL_NOT_VERIFIED') {
        setNotVerified(true);
      } else {
        toast.show(message, 'error');
        setPassword('');
      }
    }
  }

  async function handleSignUp() {
    try {
      const result = await signup(fullName, businessName, businessType, email, password);
      if (result.needsVerification) {
        setSent(true);
      } else {
        toast.show('Account created! Welcome to Receptrix.', 'success');
        navigate('/dashboard');
      }
    } catch (err) {
      toast.show(err instanceof Error ? err.message : 'Sign up failed', 'error');
      setPassword('');
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (loading) return;

    if (isSignUp) {
      const pwError = validatePassword(password);
      if (pwError) {
        toast.show(pwError, 'error');
        return;
      }
    }

    setLoading(true);
    setNotVerified(false);
    try {
      if (isSignUp) await handleSignUp();
      else await handleSignIn();
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    if (cooldown > 0 || resending) return;
    setResending(true);
    try {
      const { response, data } = await publicRequest<{ success: boolean }>(
        '/auth/resend-verification',
        { method: 'POST', body: JSON.stringify({ email }) }
      );
      if (response.ok && data.success) {
        toast.show('Verification email sent. Please check your inbox.', 'success');
        startCooldown();
      } else {
        toast.show('Failed to resend. Please try again later.', 'error');
      }
    } catch {
      toast.show('Failed to resend. Please try again later.', 'error');
    } finally {
      setResending(false);
    }
  }

  if (sent) {
    return (
      <div>
        <div className="mb-5 grad-featured animate-pop rounded-feature border border-accent p-[26px] text-center shadow-card">
          <div className="mx-auto mb-3.5 flex size-12 items-center justify-center rounded-chip bg-surface text-accent-deep shadow-card">
            <Mail className="size-[22px]" />
          </div>
          <p className="mb-2 text-[17px] font-bold text-ink">Check your inbox</p>
          <p className="text-[13.5px] leading-[1.6] text-ink2">
            A confirmation email has been sent to{' '}
            <span className="font-semibold text-ink">{email}</span>. Please verify your email before
            signing in.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/signin')}
          className="rx-press grad-primary flex min-h-[56px] w-full items-center justify-center rounded-button text-[14.5px] font-semibold text-white shadow-cta transition-opacity hover:opacity-90"
        >
          Go to sign in
        </button>
      </div>
    );
  }

  const resendDisabled = cooldown > 0 || resending;

  return (
    <div>
      <div
        role="tablist"
        aria-label="Authentication"
        className="mb-[30px] flex gap-1 rounded-panel border border-border2 bg-surface2 p-1"
      >
        {(['signin', 'signup'] as const).map((tab) => {
          const active = mode === tab;
          return (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => navigate(tab === 'signin' ? '/signin' : '/signup')}
              className={cn(
                // 44px minimum tap target on mobile; the 10px desktop padding at md.
                'flex-1 rounded-control px-2.5 py-[14px] text-[13px] font-semibold transition-colors md:py-2.5',
                active
                  ? 'bg-surface text-ink shadow-[0_2px_8px_-4px_rgba(12,37,52,.3)]'
                  : 'text-ink3 hover:text-ink2'
              )}
            >
              {tab === 'signin' ? 'Sign in' : 'Create account'}
            </button>
          );
        })}
      </div>

      <h1 className="mb-2.5 font-serif text-[34px] font-medium leading-[1.15] tracking-[-0.01em] text-ink">
        {isSignUp ? 'Create your account' : 'Welcome back'}
      </h1>
      <p className="mb-[26px] text-body text-ink2">
        {isSignUp
          ? 'Set up your services, hours, and greeting — then turn on your front desk line.'
          : 'Sign in to see the calls your front desk handled today.'}
      </p>

      {notVerified && (
        <div className="mb-5 flex flex-col gap-3 rounded-card border border-warn-border bg-warn-soft p-4 shadow-card">
          <p className="text-[13px] font-medium leading-[1.55] text-warn">
            Email not verified. Please check your inbox and click the confirmation link before
            signing in.
          </p>
          <button
            type="button"
            onClick={handleResend}
            disabled={resendDisabled}
            className={cn(
              'w-full min-h-[44px] rounded-field border border-warn-border bg-warn-soft px-3 py-2.5',
              'text-[12.5px] font-semibold text-warn transition-opacity md:min-h-0',
              resendDisabled ? 'cursor-default opacity-55' : 'hover:opacity-80'
            )}
          >
            {resending
              ? 'Sending…'
              : cooldown > 0
                ? `Resend in ${cooldown}s`
                : 'Resend verification email'}
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {isSignUp && (
          <>
            <Field>
              <FieldLabel htmlFor="full-name">Full name</FieldLabel>
              <TextInput
                id="full-name"
                type="text"
                autoComplete="name"
                placeholder="Jane Smith"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="business-name">Practice name</FieldLabel>
              <TextInput
                id="business-name"
                type="text"
                autoComplete="organization"
                placeholder="Green Valley Dental"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                required
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="business-type">Practice type</FieldLabel>
              <SelectInput
                id="business-type"
                value={businessType}
                onChange={(e) => setBusinessType(e.target.value)}
              >
                {PRACTICE_TYPES.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </SelectInput>
            </Field>
          </>
        )}

        <Field>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <TextInput
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="password">Password</FieldLabel>
          <TextInput
            id="password"
            type="password"
            autoComplete={isSignUp ? 'new-password' : 'current-password'}
            placeholder={isSignUp ? 'Min 8 chars, upper, lower & number' : 'Enter your password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          {isSignUp && (
            <FieldHint>
              Minimum 8 characters, with an uppercase letter, a lowercase letter, and a number.
            </FieldHint>
          )}
        </Field>

        <button
          type="submit"
          disabled={loading}
          className={cn(
            'grad-primary mt-1 flex min-h-[56px] w-full items-center justify-center rounded-button text-[14.5px] font-semibold text-white shadow-cta',
            loading ? 'cursor-default opacity-50' : 'transition-opacity hover:opacity-90'
          )}
        >
          {loading ? 'Please wait…' : isSignUp ? 'Create account' : 'Sign in'}
        </button>
      </form>

      <p className="mt-6 text-center text-[13px] font-medium text-ink2">
        {isSignUp ? 'Already have an account?' : "Don't have an account?"}{' '}
        <Link
          to={isSignUp ? '/signin' : '/signup'}
          className="font-bold text-primary hover:opacity-80"
        >
          {isSignUp ? 'Sign in' : 'Sign up'}
        </Link>
      </p>
      <p className="mt-3.5 text-center">
        <Link to="/" className="text-[12.5px] font-medium text-ink3 hover:text-ink2">
          Back to home
        </Link>
      </p>
    </div>
  );
}
