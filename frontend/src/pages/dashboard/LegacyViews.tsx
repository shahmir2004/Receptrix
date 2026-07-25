import { AppointmentsTable } from '@/components/appointments/AppointmentsTable';
import { CallLogsTable } from '@/components/calls/CallLogsTable';
import { CallAgentPanel } from '@/components/dashboard/CallAgentPanel';
import {
  ProfileForm,
  PasswordForm,
  BusinessInfoForm,
  WorkingHoursForm,
  ServicesEditor,
  AIReceptionistPanel,
} from '@/components/settings';

/**
 * Views still on their pre-redesign components. They keep working inside the
 * new shell; the next steps of the redesign restyle each one.
 */

export function AppointmentsView() {
  return <AppointmentsTable />;
}

export function CallLogsView() {
  return <CallLogsTable />;
}

export function CallAgentView() {
  return <CallAgentPanel />;
}

/** Hosts the real Vapi provisioning and clinic behaviour controls. */
export function FrontDeskView() {
  return <AIReceptionistPanel />;
}

export function SettingsView() {
  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
      <ProfileForm />
      <PasswordForm />
      <BusinessInfoForm />
      <WorkingHoursForm />
      <ServicesEditor />
    </div>
  );
}
