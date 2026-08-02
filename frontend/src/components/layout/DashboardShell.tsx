import { useCallback, useMemo, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { DashboardRefreshContext } from '@/lib/dashboard-refresh';
import { AppointmentModal } from '@/components/appointments/AppointmentModal';
import { DashboardSidebar } from './DashboardSidebar';
import { DashboardHeader } from './DashboardHeader';
import { MobileTabBar } from './MobileTabBar';

export function DashboardShell() {
  const [refreshKey, setRefreshKey] = useState(0);
  const [newAppointmentOpen, setNewAppointmentOpen] = useState(false);

  const refreshDashboard = useCallback(() => setRefreshKey((key) => key + 1), []);
  const refreshValue = useMemo(
    () => ({ refreshDashboard, refreshKey }),
    [refreshDashboard, refreshKey]
  );

  return (
    <DashboardRefreshContext.Provider value={refreshValue}>
      <div className="min-h-screen bg-bg lg:grid lg:grid-cols-[236px_1fr]">
        <DashboardSidebar className="hidden lg:flex" />

        <div className="flex min-w-0 flex-col">
          <DashboardHeader onNewAppointment={() => setNewAppointmentOpen(true)} />
          {/* pb-24 clears the fixed tab bar below lg. */}
          <div className="px-5 pb-24 pt-5 md:px-[30px] lg:pb-11 lg:pt-[26px]">
            <Outlet />
          </div>
        </div>

        <MobileTabBar />
      </div>

      <AppointmentModal
        open={newAppointmentOpen}
        onOpenChange={setNewAppointmentOpen}
        onCreated={refreshDashboard}
      />
    </DashboardRefreshContext.Provider>
  );
}
