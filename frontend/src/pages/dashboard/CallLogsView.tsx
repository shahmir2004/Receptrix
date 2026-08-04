import { useEffect, useState } from 'react';
import { authedRequest } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useDashboardRefresh } from '@/lib/dashboard-refresh';
import { formatPhoneNumber, formatDuration } from '@/lib/format';
import { Panel, PanelHeader } from '@/components/ui/panel';
import { Pill, type PillProps } from '@/components/ui/pill';
import { Cell, TableEmpty, TableHead, TableRow } from '@/components/ui/data-table';

interface Call {
  id: number;
  caller_phone: string;
  call_status: string;
  started_at: string;
  ended_at?: string | null;
  duration_seconds?: number | null;
  appointment_created?: boolean;
}

/** Time · Caller · Reason · Outcome · Length */
const GRID = 'md:grid-cols-[96px_1.2fr_1.35fr_1.3fr_.7fr]';
const COLUMNS = ['Time', 'Caller', 'Reason', 'Outcome', 'Length'];

/**
 * Outcome and reason are derived from status flags. Clinic lines run
 * HIPAA-aware with transcripts off, so no call content is displayed.
 */
function outcomeOf(call: Call): { label: string; tone: PillProps['tone']; reason: string } {
  if (call.appointment_created) {
    return { label: 'Booked', tone: 'ok', reason: 'Appointment request' };
  }
  switch (call.call_status?.toLowerCase()) {
    case 'completed':
      return { label: 'Answered', tone: 'info', reason: 'Handled by front desk' };
    case 'missed':
      return { label: 'Missed', tone: 'warn', reason: 'No answer' };
    case 'failed':
      return { label: 'Failed', tone: 'warn', reason: 'Call did not connect' };
    default:
      return { label: 'In progress', tone: 'muted', reason: 'Live now' };
  }
}

function timeOf(startedAt: string) {
  if (!startedAt) return '—';
  return new Date(startedAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

function dateOf(startedAt: string) {
  if (!startedAt) return '';
  return new Date(startedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

/** compliancePlan.hipaaEnabled is only set for clinic assistants (vapi_agent.py). */
const CLINIC_TYPES = ['medical_clinic', 'dental_clinic'];

export default function CallLogsView() {
  const { hasActiveBusinessContext, businessMemberships, currentBusinessId } = useAuth();
  const { refreshKey } = useDashboardRefresh();
  const hasBusiness = hasActiveBusinessContext();
  const [fetched, setFetched] = useState<Call[] | null>(null);

  const businessType = businessMemberships.find(
    (b) => b.business_id === currentBusinessId
  )?.business_type;
  const isClinic = CLINIC_TYPES.includes(businessType ?? '');

  useEffect(() => {
    if (!hasBusiness) return;
    let cancelled = false;
    authedRequest<{ calls: Call[] }>('/calls?limit=100')
      .then((data) => {
        if (!cancelled) setFetched(data.calls || []);
      })
      .catch((error) => {
        console.error('Failed to load call logs:', error);
        if (!cancelled) setFetched([]);
      });
    return () => {
      cancelled = true;
    };
  }, [hasBusiness, refreshKey]);

  const calls = hasBusiness ? (fetched ?? []) : [];
  const loading = hasBusiness && fetched === null;

  const booked = calls.filter((call) => call.appointment_created).length;
  const withDuration = calls.filter((call) => (call.duration_seconds ?? 0) > 0);
  const avgSeconds = withDuration.length
    ? Math.round(
        withDuration.reduce((sum, call) => sum + (call.duration_seconds ?? 0), 0) /
          withDuration.length
      )
    : 0;

  const kpis = [
    { label: 'Calls logged', value: String(calls.length), delta: 'All time' },
    {
      label: 'Booked from calls',
      value: String(booked),
      delta: calls.length ? `${Math.round((booked / calls.length) * 100)}% of calls` : '—',
      positive: booked > 0,
    },
    {
      label: 'Avg. handle time',
      value: avgSeconds ? formatDuration(avgSeconds) : '—',
      delta: `${withDuration.length} timed calls`,
    },
  ];

  return (
    <div className="flex flex-col gap-[18px]">
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-3">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-card border border-border bg-surface p-[18px] shadow-card"
          >
            <div className="text-[12px] font-medium text-ink3">{kpi.label}</div>
            <div className="mb-1 mt-[5px] text-kpi-sm font-bold text-ink lg:text-[28px]">
              {kpi.value}
            </div>
            <div
              className={
                kpi.positive
                  ? 'text-[11.5px] font-semibold text-accent-deep'
                  : 'text-[11.5px] font-semibold text-ink3'
              }
            >
              {kpi.delta}
            </div>
          </div>
        ))}
      </div>

      <Panel className="overflow-hidden">
        <PanelHeader
          title="Call log"
          action={
            <div className="flex shrink-0 items-center gap-2 text-[11.5px] font-medium text-ink3">
              <span className="size-[7px] rounded-full bg-accent" />
              <span className="hidden sm:inline">
                {isClinic ? 'HIPAA-aware mode · recordings off' : 'Recordings and transcripts off'}
              </span>
              <span className="sm:hidden">Recordings off</span>
            </div>
          }
        />

        <TableHead columns={COLUMNS} className={GRID} />

        {loading ? (
          <TableEmpty>Loading…</TableEmpty>
        ) : calls.length === 0 ? (
          <TableEmpty>No calls logged yet.</TableEmpty>
        ) : (
          calls.map((call) => {
            const outcome = outcomeOf(call);
            return (
              <TableRow key={call.id} className={GRID}>
                <Cell label="Time">
                  <div className="font-mono text-[11.5px] font-semibold text-ink3">
                    {timeOf(call.started_at)}
                  </div>
                  <div className="text-[10.5px] font-medium text-ink3">
                    {dateOf(call.started_at)}
                  </div>
                </Cell>
                <Cell label="Caller">
                  <div className="truncate font-mono text-[12px] font-medium text-ink">
                    {formatPhoneNumber(call.caller_phone) || 'Unknown'}
                  </div>
                </Cell>
                <Cell label="Reason">
                  <span className="text-[12.5px] font-medium text-ink2">{outcome.reason}</span>
                </Cell>
                <Cell label="Outcome">
                  <Pill tone={outcome.tone}>{outcome.label}</Pill>
                </Cell>
                <Cell label="Length">
                  <span className="font-mono text-[11.5px] font-semibold text-ink3">
                    {call.duration_seconds ? formatDuration(call.duration_seconds) : '—'}
                  </span>
                </Cell>
              </TableRow>
            );
          })
        )}
      </Panel>
    </div>
  );
}
