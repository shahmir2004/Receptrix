import { useState } from 'react';
import { initialsOf } from '@/lib/dashboard-nav';
import { Panel, PanelHeader, PreviewBadge } from '@/components/ui/panel';
import { Pill, type PillProps } from '@/components/ui/pill';
import { ToggleSwitch } from '@/components/ui/toggle-switch';

/**
 * Everything on this screen is illustrative. There is no recall, waitlist or
 * review endpoint yet, so each panel is badged and its actions are inert. The
 * automation switches are local-only until a config endpoint exists.
 */

const RECALLS: { name: string; last: string; tag: string; tone: PillProps['tone'] }[] = [
  { name: 'Daniel Okonkwo', last: 'Last visit 9 months ago', tag: '3 mo overdue', tone: 'warn' },
  { name: 'Hannah Levy', last: 'Last visit 8 months ago', tag: '2 mo overdue', tone: 'warn' },
  { name: 'Tomas Ruiz', last: 'Last visit 6 months ago', tag: 'Due now', tone: 'info' },
  { name: 'Amira Haddad', last: 'Last visit 6 months ago', tag: 'Due now', tone: 'info' },
  { name: 'Grace Mbeki', last: 'Called twice, no answer', tag: 'Retrying', tone: 'muted' },
];

const NO_SHOWS: { slot: string; title: string; sub: string; tag: string; tone: PillProps['tone'] }[] =
  [
    {
      slot: '11:00',
      title: 'Cancelled — crown seat',
      sub: 'Offered to 4 waitlist patients',
      tag: 'Refilled',
      tone: 'ok',
    },
    {
      slot: '2:30',
      title: 'No-show — hygiene',
      sub: 'Offer sent 12 minutes ago',
      tag: 'Offering',
      tone: 'info',
    },
    {
      slot: '4:00',
      title: 'Open slot — Op 3',
      sub: 'No waitlist match yet',
      tag: 'Open',
      tone: 'muted',
    },
  ];

const REVIEW_STATS = [
  { value: '41', label: 'Requests sent' },
  { value: '23', label: 'Reviews left' },
  { value: '4.8', label: 'Avg. rating' },
];

const FOLLOW_UPS: { name: string; detail: string; tag: string; tone: PillProps['tone'] }[] = [
  { name: 'Emma Carter', detail: 'Cleaning · Tue', tag: 'Reviewed', tone: 'ok' },
  { name: 'James Okafor', detail: 'Whitening consult · Tue', tag: 'Sent', tone: 'info' },
  { name: 'Marcus Bell', detail: 'Crown prep · Mon', tag: 'Sent', tone: 'info' },
  { name: 'Sofia Wu', detail: 'Hygiene recall · Mon', tag: 'No reply', tone: 'muted' },
];

const AUTOMATIONS = [
  { key: 'recall', title: 'Recall outreach', sub: 'Call patients due for a hygiene visit.' },
  { key: 'reminders', title: 'Appointment reminders', sub: 'Text the day before, call the morning of.' },
  { key: 'waitlist', title: 'Waitlist back-fill', sub: 'Offer cancelled slots automatically.' },
  { key: 'reviews', title: 'Review requests', sub: 'Ask for a review the evening after a visit.' },
];

export default function RecallView() {
  const [automations, setAutomations] = useState<Record<string, boolean>>({
    recall: true,
    reminders: true,
    waitlist: true,
    reviews: false,
  });

  return (
    <div className="grid items-start gap-3.5 grid-cols-[minmax(0,1fr)] xl:grid-cols-2">
      <div className="flex flex-col gap-3.5">
        <Panel>
          <PanelHeader
            title="Recall due"
            sub="Patients overdue for a hygiene visit."
            action={<PreviewBadge note="ships with the recall release" />}
          />
          <div className="px-2.5 pb-3.5 pt-2">
            {RECALLS.map((patient) => (
              <div
                key={patient.name}
                className="flex items-center gap-3 rounded-control px-3 py-[11px] transition-colors hover:bg-surface2"
              >
                <div className="flex size-8 shrink-0 items-center justify-center rounded-chip border border-border2 bg-surface2 text-[11px] font-bold text-ink2">
                  {initialsOf(patient.name)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] font-semibold text-ink">{patient.name}</div>
                  <div className="truncate text-[11.5px] font-medium text-ink3">{patient.last}</div>
                </div>
                <Pill tone={patient.tone}>{patient.tag}</Pill>
              </div>
            ))}
          </div>
        </Panel>

        <Panel className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-panel-title font-bold text-ink">No-show recovery</h2>
              <p className="mt-1 text-[12px] text-ink3">
                Open slots offered to your waitlist automatically.
              </p>
            </div>
            <PreviewBadge note="ships with the recall release" />
          </div>
          <div className="mt-4 flex flex-col gap-2.5">
            {NO_SHOWS.map((slot) => (
              <div
                key={slot.slot}
                className="flex items-center gap-3 rounded-control border border-border2 bg-surface2 px-3 py-3"
              >
                <span className="w-14 shrink-0 font-mono text-[11.5px] font-bold text-primary">
                  {slot.slot}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[12.5px] font-semibold text-ink">{slot.title}</div>
                  <div className="truncate text-[11.5px] font-medium text-ink3">{slot.sub}</div>
                </div>
                <Pill tone={slot.tone}>{slot.tag}</Pill>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <div className="flex flex-col gap-3.5">
        <Panel className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-panel-title font-bold text-ink">Post-visit follow-up</h2>
              <p className="mt-1 text-[12px] text-ink3">
                Sent automatically the evening after an appointment.
              </p>
            </div>
            <PreviewBadge note="ships with the recall release" />
          </div>

          <div className="my-[18px] grid grid-cols-3 gap-3">
            {REVIEW_STATS.map((stat) => (
              <div
                key={stat.label}
                className="rounded-button border border-border2 bg-surface2 p-3.5"
              >
                <div className="text-kpi-sm font-bold text-ink">{stat.value}</div>
                <div className="mt-0.5 text-[11px] font-medium text-ink3">{stat.label}</div>
              </div>
            ))}
          </div>

          <div className="flex flex-col">
            {FOLLOW_UPS.map((patient) => (
              <div
                key={patient.name}
                className="flex items-center gap-3 border-t border-border2 py-[11px]"
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[12.5px] font-semibold text-ink">
                    {patient.name}
                  </div>
                  <div className="truncate text-[11.5px] font-medium text-ink3">
                    {patient.detail}
                  </div>
                </div>
                <Pill tone={patient.tone}>{patient.tag}</Pill>
              </div>
            ))}
          </div>
        </Panel>

        <Panel className="p-5">
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-panel-title font-bold text-ink">Automations</h2>
            <PreviewBadge note="ships with the recall release" />
          </div>
          <div className="mt-4 flex flex-col gap-3">
            {AUTOMATIONS.map((automation) => (
              <div key={automation.key} className="flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-semibold text-ink">{automation.title}</div>
                  <div className="text-[11.5px] font-medium text-ink3">{automation.sub}</div>
                </div>
                <ToggleSwitch
                  label={automation.title}
                  checked={automations[automation.key]}
                  onChange={(next) =>
                    setAutomations((current) => ({ ...current, [automation.key]: next }))
                  }
                />
              </div>
            ))}
          </div>
          <p className="mt-4 text-[11px] text-ink3">
            Switches are local only — they persist once the practice config endpoint exists.
          </p>
        </Panel>
      </div>
    </div>
  );
}
