import { useEffect, useState } from 'react';
import { authedRequest } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useDashboardRefresh } from '@/lib/dashboard-refresh';
import { PreviewBadge } from '@/components/ui/panel';
import { cn } from '@/lib/utils';

interface Stats {
  total_appointments: number;
  today_appointments: number;
  total_calls: number;
  completed_calls: number;
}

const EMPTY: Stats = {
  total_appointments: 0,
  today_appointments: 0,
  total_calls: 0,
  completed_calls: 0,
};

interface Kpi {
  label: string;
  value: string;
  delta: string;
  positive?: boolean;
  /** True while no endpoint backs this figure. */
  sample?: boolean;
  /** Why it is still a preview, shown on hover. */
  note?: string;
}

function buildKpis(stats: Stats): Kpi[] {
  const answered = stats.total_calls;
  const completionRate = answered > 0 ? Math.round((stats.completed_calls / answered) * 100) : 0;

  return [
    {
      label: 'Calls answered',
      value: String(answered),
      delta: answered > 0 ? `${completionRate}% completed` : 'No calls yet',
      positive: completionRate === 100 && answered > 0,
    },
    {
      label: 'Booked from calls',
      value: String(stats.total_appointments),
      delta:
        stats.today_appointments > 0
          ? `${stats.today_appointments} today`
          : 'None booked today',
      positive: stats.today_appointments > 0,
    },
    // Chair occupancy needs operatory data the API does not model yet.
    {
      label: 'Chairs filled',
      value: '92%',
      delta: '2 open slots left',
      sample: true,
      note: 'needs operatory data on appointments',
    },
    // Recovered revenue needs procedure fees tied to booked calls.
    {
      label: 'Revenue recovered',
      value: '$8.4k',
      delta: 'this month',
      sample: true,
      note: 'needs procedure fees tied to booked calls',
    },
  ];
}

export function KpiCards() {
  const { hasActiveBusinessContext } = useAuth();
  const { refreshKey } = useDashboardRefresh();
  const hasBusiness = hasActiveBusinessContext();
  const [fetched, setFetched] = useState<Stats | null>(null);

  useEffect(() => {
    if (!hasBusiness) return;
    let cancelled = false;
    authedRequest<Stats>('/stats', { method: 'GET' })
      .then((data) => {
        if (!cancelled) setFetched(data);
      })
      .catch((error) => console.error('Failed to load stats:', error));
    return () => {
      cancelled = true;
    };
  }, [hasBusiness, refreshKey]);

  const stats = hasBusiness ? (fetched ?? EMPTY) : EMPTY;

  return (
    <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
      {buildKpis(stats).map((kpi) => (
        <div
          key={kpi.label}
          className="rounded-card border border-border bg-surface p-[18px] shadow-card"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="text-[12px] font-medium text-ink3">{kpi.label}</div>
            {kpi.sample && <PreviewBadge note={kpi.note} />}
          </div>
          <div className="mb-1 mt-[5px] text-kpi-sm font-bold text-ink lg:text-kpi">
            {kpi.value}
          </div>
          <div
            className={cn(
              'text-[11.5px] font-semibold',
              kpi.positive ? 'text-accent-deep' : 'text-ink3'
            )}
          >
            {kpi.delta}
          </div>
        </div>
      ))}
    </div>
  );
}
