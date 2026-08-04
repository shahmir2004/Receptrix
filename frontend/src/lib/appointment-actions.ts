import { createContext, useContext } from 'react';
import type { Appointment } from './appointments';

interface AppointmentActionsValue {
  /** Opens the create modal, optionally pre-filled with a date. */
  createAppointment: (defaultDate?: string) => void;
  /** Opens the same modal in edit mode. */
  editAppointment: (appointment: Appointment) => void;
  /** Opens the delete/cancel confirmation. */
  confirmDelete: (appointment: Appointment) => void;
  /** True when the signed-in member may hard-delete (owner/admin), matching the RLS policy. */
  canDelete: boolean;
}

/**
 * The modal and confirm dialog live once in DashboardShell; every view triggers
 * them through this context so there is a single source of appointment state.
 */
export const AppointmentActionsContext = createContext<AppointmentActionsValue | null>(null);

export function useAppointmentActions() {
  const ctx = useContext(AppointmentActionsContext);
  if (!ctx) throw new Error('useAppointmentActions must be used within the dashboard shell');
  return ctx;
}
