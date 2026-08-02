import { createContext, useContext } from 'react';

interface DashboardRefreshContextValue {
  /** Bumps a key every dashboard view watches, forcing a refetch. */
  refreshDashboard: () => void;
  refreshKey: number;
}

export const DashboardRefreshContext = createContext<DashboardRefreshContextValue | null>(null);

export function useDashboardRefresh() {
  const ctx = useContext(DashboardRefreshContext);
  if (!ctx) throw new Error('useDashboardRefresh must be used within the dashboard shell');
  return ctx;
}
