import { NavLink } from 'react-router-dom';
import { useAuth } from '@/lib/auth-context';
import { DEMO_BUSINESS_ID } from '@/lib/demo';
import { mobileTabs } from '@/lib/dashboard-nav';
import { cn } from '@/lib/utils';

/** Replaces the sidebar below lg. The 22px bottom pad is home-indicator clearance. */
export function MobileTabBar() {
  const { currentBusinessId } = useAuth();
  const tabs = mobileTabs(currentBusinessId === DEMO_BUSINESS_ID);

  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-border2 bg-surface px-1.5 pb-[22px] pt-2 lg:hidden">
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
                'flex min-w-0 flex-1 flex-col items-center gap-1 rounded-field px-0.5 py-1.5 transition-colors',
                isActive ? 'bg-primary-soft text-primary' : 'text-ink3'
              )
            }
          >
            <Icon className="size-[17px] shrink-0" />
            <span className="max-w-full truncate text-[10.5px] font-semibold">{tab.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}
