import { useEffect, useState } from 'react';
import { authedRequest } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useDashboardRefresh } from '@/lib/dashboard-refresh';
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
}

/** Every card reads a field GET /stats actually returns. */
function buildKpis(stats: Stats): Kpi[] {
  const completionRate =
    stats.total_calls > 0 ? Math.round((stats.completed_calls / stats.total_calls) * 100) : 0;

  return [
    {
      label: 'Calls answered',
      value: String(stats.total_calls),
      delta: stats.total_calls > 0 ? `${stats.completed_calls} completed` : 'No calls yet',
      positive: stats.total_calls > 0,
    },
    {
      label: 'Appointments today',
      value: String(stats.today_appointments),
      delta: stats.today_appointments > 0 ? 'On the books' : 'Nothing booked yet',
      positive: stats.today_appointments > 0,
    },
    {
      label: 'Total appointments',
      value: String(stats.total_appointments),
      delta: 'All time',
    },
    {
      label: 'Call completion',
      value: stats.total_calls > 0 ? `${completionRate}%` : '—',
      delta: `${stats.total_calls} calls logged`,
      positive: completionRate === 100 && stats.total_calls > 0,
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
    <div className="rx-stagger grid grid-cols-2 gap-3.5 lg:grid-cols-4">
      {buildKpis(stats).map((kpi) => (
        <div
          key={kpi.label}
          className="rounded-card border border-border bg-surface p-[18px] shadow-card"
        >
          <div className="text-[12px] font-medium text-ink3">{kpi.label}</div>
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
