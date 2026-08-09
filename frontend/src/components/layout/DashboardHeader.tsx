import { useLocation } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { viewMeta } from '@/lib/dashboard-nav';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { LogoMark } from '@/components/ui/logo';

const DATE_FORMAT: Intl.DateTimeFormatOptions = {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
};

export function DashboardHeader({ onNewAppointment }: { onNewAppointment: () => void }) {
  const { pathname } = useLocation();
  const { businessMemberships, currentBusinessId, hasActiveBusinessContext } = useAuth();

  const activeBusiness =
    businessMemberships.find((b) => b.business_id === currentBusinessId) ??
    businessMemberships[0] ??
    null;

  const { title, sub } = viewMeta(pathname, activeBusiness?.business_name);
  const today = new Date().toLocaleDateString('en-US', DATE_FORMAT);

  return (
    <header className="sticky top-0 z-20 flex items-center gap-4 border-b border-border2 bg-bg px-5 py-4 md:px-[30px] md:py-5">
      {/* The sidebar is hidden below lg, so the mark carries the brand there. */}
      <LogoMark size={26} className="lg:hidden" />

      <div className="min-w-0 flex-1">
        <h1 className="truncate text-page-title font-bold text-ink">{title}</h1>
        <p className="mt-[3px] hidden truncate text-[13px] text-ink3 sm:block">{sub}</p>
      </div>

      <div className="flex items-center gap-2.5">
        <div className="hidden rounded-chip border border-border bg-surface px-[13px] py-[11px] text-[12.5px] font-medium text-ink2 shadow-card md:block">
          {today}
        </div>
        <ThemeToggle />
        {hasActiveBusinessContext() && (
          <button
            type="button"
            onClick={onNewAppointment}
            className="grad-primary inline-flex h-[46px] items-center gap-1.5 rounded-control px-[17px] text-btn text-white shadow-btn-primary transition-opacity hover:opacity-90 md:h-[42px] md:rounded-chip"
          >
            <Plus className="size-4" />
            <span className="hidden sm:inline">New appointment</span>
          </button>
        )}
      </div>
    </header>
  );
}
