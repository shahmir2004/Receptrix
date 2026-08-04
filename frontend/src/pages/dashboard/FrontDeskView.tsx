import { useAuth } from '@/lib/auth-context';
import { Panel } from '@/components/ui/panel';
import { AIReceptionistPanel, ServicesEditor, WorkingHoursForm } from '@/components/settings';

/**
 * Every panel here writes to a real endpoint: the receptionist config
 * (greeting, tone, transfer number, emergency text, voice line), the service
 * catalog, and office hours.
 */

/** compliancePlan.hipaaEnabled is only set for clinic assistants (vapi_agent.py). */
const CLINIC_TYPES = ['medical_clinic', 'dental_clinic'];

export default function FrontDeskView() {
  const { businessMemberships, currentBusinessId } = useAuth();
  const businessType = businessMemberships.find(
    (b) => b.business_id === currentBusinessId
  )?.business_type;
  const isClinic = CLINIC_TYPES.includes(businessType ?? '');

  return (
    <div className="grid items-start gap-3.5 grid-cols-[minmax(0,1fr)] xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <div className="flex flex-col gap-3.5">
        <AIReceptionistPanel />
        <ServicesEditor />
      </div>

      <div className="flex flex-col gap-3.5">
        <WorkingHoursForm />

        <Panel className="p-5">
          <h2 className="text-panel-title font-bold text-ink">
            {isClinic ? 'HIPAA-aware mode' : 'Call privacy'}
          </h2>
          <p className="mt-2 text-[13px] leading-[1.6] text-ink2">
            {isClinic
              ? 'Clinic lines run with recordings and transcripts disabled. Calls are logged with the outcome only — no call content is stored, and none of it reaches this dashboard.'
              : 'Recordings and transcripts are disabled. Calls are logged with the outcome only — no call content is stored, and none of it reaches this dashboard.'}
          </p>
          <p className="mt-3 text-[11.5px] leading-[1.5] text-ink3">
            Outside your office hours Receptrix still answers, books, and transfers urgent calls to
            the number set above.
          </p>
        </Panel>
      </div>
    </div>
  );
}
