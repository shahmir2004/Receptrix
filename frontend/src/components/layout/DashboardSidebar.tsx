import { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { authedRequest } from '@/lib/api';
import { DEMO_BUSINESS_ID } from '@/lib/demo';
import { NAV_GROUPS, initialsOf } from '@/lib/dashboard-nav';
import { Logo } from '@/components/ui/logo';
import { PulseDot } from '@/components/ui/pulse-dot';
import { cn } from '@/lib/utils';

interface VoiceResponse {
  voice?: { phone_number?: string | null } | null;
}

/** Live line for the pinned status card — null until a Vapi number is provisioned. */
function useVoiceNumber(enabled: boolean) {
  const [fetched, setFetched] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    authedRequest<VoiceResponse>('/business/voice', { method: 'GET' })
      .then((data) => {
        if (!cancelled) setFetched(data.voice?.phone_number || null);
      })
      .catch(() => {
        /* the status card just stays in its not-live state */
      });
    return () => {
      cancelled = true;
    };
  }, [enabled]);

  return enabled ? fetched : null;
}

export function DashboardSidebar({ className }: { className?: string }) {
  const { currentUser, businessMemberships, currentBusinessId, logout, hasActiveBusinessContext } =
    useAuth();

  const hasBusiness = hasActiveBusinessContext();
  const phone = useVoiceNumber(hasBusiness);
  const isDemoBusiness = currentBusinessId === DEMO_BUSINESS_ID;

  const activeBusiness =
    businessMemberships.find((b) => b.business_id === currentBusinessId) ??
    businessMemberships[0] ??
    null;

  return (
    <aside
      className={cn(
        // Pinned so the live-status card and user row stay visible however
        // long the view scrolls.
        'flex flex-col border-r border-border2 bg-surface px-3.5 py-5',
        'lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto',
        className
      )}
    >
      <NavLink to="/" className="px-2 pb-[22px] pt-1" aria-label="Receptrix home">
        <Logo size={28} wordmarkClassName="text-[18px]" />
      </NavLink>

      <nav className="flex flex-col">
        {NAV_GROUPS.map((group) => {
          const items = group.items.filter((item) => !item.demoOnly || isDemoBusiness);
          if (items.length === 0) return null;

          return (
            <div key={group.heading} className="contents">
              <div className="px-2 pb-[9px] pt-5 text-nav-heading uppercase text-ink3 first:pt-0">
                {group.heading}
              </div>
              {items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      cn(
                        'mb-0.5 flex min-h-[42px] items-center gap-2.5 rounded-control px-[11px] py-[9px] text-nav',
                        'transition-[background-color,color] duration-[250ms] ease-[cubic-bezier(.4,0,.2,1)]',
                        isActive
                          ? 'bg-primary-soft text-primary shadow-hair'
                          : 'text-ink2 hover:bg-surface2 hover:text-ink'
                      )
                    }
                  >
                    <span className="flex w-[18px] justify-center">
                      <Icon className="size-[15px]" />
                    </span>
                    {item.label}
                  </NavLink>
                );
              })}
            </div>
          );
        })}
      </nav>

      <div className="flex-1" />

      <div
        className={cn(
          'rounded-card border border-border2 p-3.5 shadow-card',
          phone ? 'bg-accent-soft' : 'bg-surface2'
        )}
      >
        <div className="mb-[7px] flex items-center gap-2">
          <PulseDot
            size={8}
            color={phone ? 'var(--accent)' : 'var(--ink3)'}
            pulsing={Boolean(phone)}
          />
          <span
            className={cn('text-[12px] font-bold', phone ? 'text-accent-deep' : 'text-ink2')}
          >
            {phone ? 'Answering calls' : 'No line yet'}
          </span>
        </div>
        <p className="text-[11.5px] leading-[1.5] text-ink2">
          {phone
            ? `Front desk is live on ${phone}.`
            : 'Assign a number in Front desk setup to go live.'}
        </p>
      </div>

      <div className="mt-3.5 flex items-center gap-2.5 p-2">
        <div className="grad-primary flex size-9 shrink-0 items-center justify-center rounded-chip text-[12px] font-bold text-white shadow-btn-primary">
          {initialsOf(currentUser?.full_name)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[12.5px] font-semibold text-ink">
            {currentUser?.full_name || 'Signed in'}
          </div>
          <div className="truncate text-[11px] font-medium text-ink3">
            {activeBusiness?.business_name || 'No business linked'}
          </div>
        </div>
        <button
          type="button"
          onClick={logout}
          aria-label="Log out"
          title="Log out"
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-chip text-ink3 transition-colors hover:bg-surface2 hover:text-ink"
        >
          <LogOut className="size-[15px]" />
        </button>
      </div>
    </aside>
  );
}
