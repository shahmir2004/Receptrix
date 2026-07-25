import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/auth-context';
import { Logo } from '@/components/ui/logo';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import AuthForm, { type AuthMode } from '@/components/auth/AuthForm';
import AuthShowcase from '@/components/auth/AuthShowcase';

/** Serves both /signin and /signup — the tab control routes between them. */
export default function AuthPage() {
  const { isAuthenticated, isLoading, isLoggingOut } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const mode: AuthMode = pathname === '/signup' ? 'signup' : 'signin';

  useEffect(() => {
    if (!isLoading && !isLoggingOut && isAuthenticated) {
      navigate('/dashboard', { replace: true });
    }
  }, [isAuthenticated, isLoading, isLoggingOut, navigate]);

  if (isLoading || isLoggingOut) {
    return <div className="min-h-screen bg-surface" />;
  }

  return (
    <div className="grid min-h-screen md:grid-cols-2">
      <div className="flex flex-col bg-surface px-5 pb-8 pt-7 md:px-8">
        <div className="flex items-center justify-between">
          <Logo size={28} wordmarkClassName="text-[18px]" />
          <ThemeToggle />
        </div>

        <div className="flex flex-1 flex-col justify-center py-8">
          {/* Remounts on route change so switching tabs clears every field. */}
          <div className="mx-auto w-full max-w-[392px]">
            <AuthForm key={mode} mode={mode} />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3.5 text-[11.5px] font-medium text-ink3">
          <span>HIPAA-aware</span>
          <span className="size-[3px] rounded-full bg-current" />
          <span>Encrypted in transit &amp; at rest</span>
          <span className="size-[3px] rounded-full bg-current" />
          <span>Security</span>
        </div>
      </div>

      <AuthShowcase mode={mode} />
    </div>
  );
}
