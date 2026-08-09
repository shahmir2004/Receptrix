import { useCallback, useMemo, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { DashboardRefreshContext } from '@/lib/dashboard-refresh';
import { AppointmentActionsContext } from '@/lib/appointment-actions';
import { useAuth } from '@/lib/auth-context';
import type { Appointment } from '@/lib/appointments';
import { AppointmentModal } from '@/components/appointments/AppointmentModal';
import { DeleteAppointmentDialog } from '@/components/appointments/DeleteAppointmentDialog';
import { DashboardSidebar } from './DashboardSidebar';
import { DashboardHeader } from './DashboardHeader';
import { MobileTabBar } from './MobileTabBar';

export function DashboardShell() {
  const { businessMemberships, currentBusinessId } = useAuth();
  const [refreshKey, setRefreshKey] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Appointment | null>(null);
  const [defaultDate, setDefaultDate] = useState<string | undefined>(undefined);
  const [deleting, setDeleting] = useState<Appointment | null>(null);

  const refreshDashboard = useCallback(() => setRefreshKey((key) => key + 1), []);
  const refreshValue = useMemo(
    () => ({ refreshDashboard, refreshKey }),
    [refreshDashboard, refreshKey]
  );

  // Mirrors the "appointments: owner/admin delete" RLS policy and the
  // require_business_admin dependency on DELETE /appointments/{id}.
  const role = businessMemberships.find((b) => b.business_id === currentBusinessId)?.role;
  const canDelete = role === 'owner' || role === 'admin';

  const actionsValue = useMemo(
    () => ({
      createAppointment: (date?: string) => {
        setEditing(null);
        setDefaultDate(date);
        setModalOpen(true);
      },
      editAppointment: (appointment: Appointment) => {
        setEditing(appointment);
        setDefaultDate(undefined);
        setModalOpen(true);
      },
      confirmDelete: (appointment: Appointment) => setDeleting(appointment),
      canDelete,
    }),
    [canDelete]
  );

  return (
    <DashboardRefreshContext.Provider value={refreshValue}>
      <AppointmentActionsContext.Provider value={actionsValue}>
        <div className="min-h-screen bg-bg lg:grid lg:grid-cols-[236px_1fr]">
          <DashboardSidebar className="hidden lg:flex" />

          <div className="flex min-w-0 flex-col">
            <DashboardHeader onNewAppointment={() => actionsValue.createAppointment()} />
            {/* Clears the floating tab bar below lg — it stands 14px off the
                bottom edge and is ~64px tall. */}
            <div className="px-5 pb-[112px] pt-5 md:px-[30px] lg:pb-11 lg:pt-[26px]">
              <Outlet />
            </div>
          </div>

          <MobileTabBar />
        </div>

        <AppointmentModal
          open={modalOpen}
          onOpenChange={setModalOpen}
          onSaved={refreshDashboard}
          appointment={editing}
          defaultDate={defaultDate}
        />

        <DeleteAppointmentDialog
          appointment={deleting}
          onOpenChange={(open) => !open && setDeleting(null)}
          onDone={refreshDashboard}
        />
      </AppointmentActionsContext.Provider>
    </DashboardRefreshContext.Provider>
  );
}
