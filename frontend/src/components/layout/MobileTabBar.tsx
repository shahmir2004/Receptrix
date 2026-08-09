import { NavLink } from 'react-router-dom';
import { useAuth } from '@/lib/auth-context';
import { DEMO_BUSINESS_ID } from '@/lib/demo';
import { mobileTabs } from '@/lib/dashboard-nav';
import { cn } from '@/lib/utils';

/**
 * Replaces the sidebar below lg. v2 floats it: inset 14px from the edges over
 * a blurred glass panel rather than pinning a flat strip to the bottom. The
 * outer bottom offset clears the home indicator.
 */
export function MobileTabBar() {
  const { currentBusinessId } = useAuth();
  const tabs = mobileTabs(currentBusinessId === DEMO_BUSINESS_ID);

  return (
    <nav className="fixed inset-x-[14px] bottom-[max(14px,env(safe-area-inset-bottom))] z-30 lg:hidden">
      <div className="flex rounded-feature border border-border bg-glass px-1.5 py-[7px] shadow-float backdrop-blur-[20px]">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.end}
              className={({ isActive }) =>
                cn(
                  // min-w-0 so six tabs still share the row on a narrow phone
                  // instead of overflowing it.
                  'flex min-h-[50px] min-w-0 flex-1 flex-col items-center justify-center gap-[5px]',
                  'rounded-[19px] px-0.5 py-[9px]',
                  'transition-[background-color,color] duration-[250ms] ease-[cubic-bezier(.4,0,.2,1)]',
                  isActive ? 'bg-primary-soft text-primary shadow-hair' : 'text-ink3'
                )
              }
            >
              <Icon className="size-[17px] shrink-0" />
              <span className="max-w-full truncate text-[10.5px] font-semibold">{tab.label}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
