import {
  CalendarDays,
  Columns3,
  Headset,
  LayoutGrid,
  PenLine,
  Phone,
  RefreshCw,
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
      { to: '/dashboard/schedule', label: 'Chair schedule', icon: Columns3, needsBusiness: true },
      { to: '/dashboard/appointments', label: 'Appointments', icon: CalendarDays, needsBusiness: true },
      { to: '/dashboard/calls', label: 'Call logs', icon: Phone, needsBusiness: true },
      { to: '/dashboard/call-agent', label: 'Call agent', icon: Headset, demoOnly: true },
    ],
  },
  {
    heading: 'Growth',
    items: [{ to: '/dashboard/recall', label: 'Recall & reviews', icon: RefreshCw, needsBusiness: true }],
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
  { to: '/dashboard/schedule', label: 'Chairs', icon: Columns3 },
  { to: '/dashboard/calls', label: 'Calls', icon: Phone },
  { to: '/dashboard/recall', label: 'Recall', icon: RefreshCw },
  { to: '/dashboard/settings', label: 'More', icon: Settings },
];

interface ViewMeta {
  title: string;
  sub: string;
}

const VIEW_META: Record<string, ViewMeta> = {
  '/dashboard': {
    title: 'Today',
    sub: 'Everything your front desk handled while you were chairside.',
  },
  '/dashboard/schedule': {
    title: 'Chair schedule',
    sub: 'Your operatories, hour by hour.',
  },
  '/dashboard/call-agent': {
    title: 'Call agent',
    sub: 'Talk to your front desk in the browser and watch bookings land.',
  },
  '/dashboard/appointments': {
    title: 'Appointments',
    sub: 'Every booking, with insurance status at a glance.',
  },
  '/dashboard/calls': { title: 'Call logs', sub: 'Every call answered, with the outcome.' },
  '/dashboard/recall': {
    title: 'Recall, recovery & reviews',
    sub: 'Bring patients back and keep chairs full.',
  },
  '/dashboard/front-desk': {
    title: 'Front desk setup',
    sub: 'How Receptrix greets, books, and escalates.',
  },
  '/dashboard/settings': { title: 'Settings', sub: 'Practice, providers, and plan.' },
};

export function viewMeta(pathname: string, practiceName?: string | null): ViewMeta {
  const meta = VIEW_META[pathname] ?? VIEW_META['/dashboard'];
  if (pathname === '/dashboard' && practiceName) {
    return { ...meta, title: `Today at ${practiceName}` };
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
