import {
  CalendarDays,
  CalendarRange,
  Headset,
  LayoutGrid,
  PenLine,
  Phone,
  Settings,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Only match this exact path, for parent routes like /dashboard. */
  end?: boolean;
  /** Requires a linked business — otherwise the route bounces to /settings. */
  needsBusiness?: boolean;
  /** Only shown while the demo business is active. */
  demoOnly?: boolean;
}

export interface NavGroup {
  heading: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    heading: 'Today',
    items: [
      { to: '/dashboard', label: 'Overview', icon: LayoutGrid, end: true },
      { to: '/dashboard/calendar', label: 'Calendar', icon: CalendarRange, needsBusiness: true },
      { to: '/dashboard/appointments', label: 'Appointments', icon: CalendarDays, needsBusiness: true },
      { to: '/dashboard/calls', label: 'Call logs', icon: Phone, needsBusiness: true },
      { to: '/dashboard/call-agent', label: 'Call agent', icon: Headset, demoOnly: true },
    ],
  },
  {
    heading: 'Configure',
    items: [
      { to: '/dashboard/front-desk', label: 'Front desk setup', icon: PenLine, needsBusiness: true },
      { to: '/dashboard/settings', label: 'Settings', icon: Settings },
    ],
  },
];

/** The five bottom-tab destinations below lg. "More" lands on Settings. */
export const MOBILE_TABS: NavItem[] = [
  { to: '/dashboard', label: 'Today', icon: LayoutGrid, end: true },
  { to: '/dashboard/calendar', label: 'Calendar', icon: CalendarRange },
  { to: '/dashboard/appointments', label: 'Bookings', icon: CalendarDays },
  { to: '/dashboard/calls', label: 'Calls', icon: Phone },
  { to: '/dashboard/settings', label: 'More', icon: Settings },
];

interface ViewMeta {
  title: string;
  sub: string;
}

const VIEW_META: Record<string, ViewMeta> = {
  '/dashboard': {
    title: 'Today',
    sub: 'Everything your front desk handled while you were busy.',
  },
  '/dashboard/calendar': {
    title: 'Calendar',
    sub: 'Every booking, month by month and hour by hour.',
  },
  '/dashboard/call-agent': {
    title: 'Call agent',
    sub: 'Talk to your front desk in the browser and watch bookings land.',
  },
  '/dashboard/appointments': {
    title: 'Appointments',
    sub: 'Add, edit, and cancel bookings.',
  },
  '/dashboard/calls': { title: 'Call logs', sub: 'Every call answered, with the outcome.' },
  '/dashboard/front-desk': {
    title: 'Front desk setup',
    sub: 'How Receptrix greets, books, and escalates.',
  },
  '/dashboard/settings': { title: 'Settings', sub: 'Business, account, and plan.' },
};

export function viewMeta(pathname: string, businessName?: string | null): ViewMeta {
  const meta = VIEW_META[pathname] ?? VIEW_META['/dashboard'];
  if (pathname === '/dashboard' && businessName) {
    return { ...meta, title: `Today at ${businessName}` };
  }
  return meta;
}

export function initialsOf(name: string | null | undefined, fallback = '—'): string {
  if (!name) return fallback;
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return fallback;
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
