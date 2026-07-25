import { Panel, PreviewBadge } from '@/components/ui/panel';
import { Pill } from '@/components/ui/pill';
import { AIReceptionistPanel, ServicesEditor, WorkingHoursForm } from '@/components/settings';

/**
 * Greeting, voice and escalation live in AIReceptionistPanel; the procedure
 * catalog is the real services editor; office hours is the real hours form.
 * Only the escalation rules and the HIPAA explainer are static.
 */

const ESCALATION = [
  { rule: 'Caller reports severe pain or swelling', action: 'Transfer', tone: 'warn' as const },
  { rule: 'Knocked-out or fractured tooth', action: 'Transfer', tone: 'warn' as const },
  { rule: 'Lost crown or filling, no pain', action: 'Book', tone: 'info' as const },
];

export default function FrontDeskView() {
  return (
    <div className="grid items-start gap-3.5 grid-cols-[minmax(0,1fr)] xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <div className="flex flex-col gap-3.5">
        <AIReceptionistPanel />
        <ServicesEditor />
      </div>

      <div className="flex flex-col gap-3.5">
        <Panel className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-panel-title font-bold text-ink">Emergency handling</h2>
              <p className="mt-1 text-[12px] text-ink3">
                What Receptrix does when a call sounds urgent.
              </p>
            </div>
            <PreviewBadge note="escalation rules become editable in a later release" />
          </div>
          <div className="mt-4 flex flex-col gap-2.5">
            {ESCALATION.map((item) => (
              <div
                key={item.rule}
                className="flex items-center gap-3 rounded-control border border-border2 bg-surface2 px-3 py-3"
              >
                <span className="min-w-0 flex-1 text-[12.5px] font-medium text-ink">
                  {item.rule}
                </span>
                <Pill tone={item.tone}>{item.action}</Pill>
              </div>
            ))}
          </div>
          <p className="mt-3.5 text-[11.5px] leading-[1.5] text-ink3">
            Transfers go to the on-call number set in Settings.
          </p>
        </Panel>

        <WorkingHoursForm />

        <Panel className="p-5">
          <h2 className="text-panel-title font-bold text-ink">HIPAA-aware mode</h2>
          <p className="mt-2 text-[13px] leading-[1.6] text-ink2">
            Clinic lines run with recordings and transcripts disabled. Calls are logged with the
            outcome only — no call content is stored, and none of it reaches this dashboard.
          </p>
          <p className="mt-3 text-[11.5px] leading-[1.5] text-ink3">
            Outside your office hours Receptrix still answers, books, and escalates true
            emergencies.
          </p>
        </Panel>
      </div>
    </div>
  );
}
