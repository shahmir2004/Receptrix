import { NavLink } from 'react-router-dom';
import { MOBILE_TABS } from '@/lib/dashboard-nav';
import { cn } from '@/lib/utils';

/** Replaces the sidebar below lg. The 22px bottom pad is home-indicator clearance. */
export function MobileTabBar() {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-border2 bg-surface px-1.5 pb-[22px] pt-2 lg:hidden">
      {MOBILE_TABS.map((tab) => {
        const Icon = tab.icon;
        return (
          <NavLink
            key={tab.to}
            to={tab.to}
            end={tab.end}
            className={({ isActive }) =>
              cn(
                'flex min-w-12 flex-1 flex-col items-center gap-1 rounded-field py-1.5 transition-colors',
                isActive ? 'bg-primary-soft text-primary' : 'text-ink3'
              )
            }
          >
            <Icon className="size-[17px]" />
            <span className="text-[10.5px] font-semibold">{tab.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}
