import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Info, PhoneMissed, RefreshCw } from 'lucide-react';
import { authedRequest } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useDashboardRefresh } from '@/lib/dashboard-refresh';
import { formatPhoneNumber, formatDuration } from '@/lib/format';
import { Panel, PanelHeader } from '@/components/ui/panel';

interface Call {
  id?: number;
  caller_phone: string;
  call_status: string;
  started_at: string;
  duration_seconds?: number | null;
  appointment_created?: boolean;
}

/**
 * Outcome is derived from status flags rather than the call summary — clinic
 * lines run HIPAA-aware, so no call content is surfaced here.
 */
function outcomeOf(call: Call) {
  if (call.appointment_created) {
    return { icon: Check, label: 'Booked an appointment', tone: 'bg-accent-soft text-accent-deep' };
  }
  switch (call.call_status?.toLowerCase()) {
    case 'completed':
      return { icon: Info, label: 'Answered', tone: 'bg-surface2 text-ink2' };
    case 'missed':
    case 'failed':
      return { icon: PhoneMissed, label: 'Not completed', tone: 'bg-warn-soft text-warn' };
    default:
      return { icon: RefreshCw, label: 'In progress', tone: 'bg-primary-soft text-primary' };
  }
}

function callTime(startedAt: string) {
  if (!startedAt) return '';
  return new Date(startedAt).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function RecentCalls() {
  const { hasActiveBusinessContext } = useAuth();
  const { refreshKey } = useDashboardRefresh();
  const hasBusiness = hasActiveBusinessContext();
  // null means "not fetched yet" — keeps loading state out of the effect body.
  const [fetched, setFetched] = useState<Call[] | null>(null);

  useEffect(() => {
    if (!hasBusiness) return;

    let cancelled = false;
    authedRequest<{ calls: Call[] }>('/calls?limit=4', { method: 'GET' })
      .then((data) => {
        if (!cancelled) setFetched(data.calls || []);
      })
      .catch((error) => {
        console.error('Failed to load recent calls:', error);
        if (!cancelled) setFetched([]);
      });

    return () => {
      cancelled = true;
    };
  }, [hasBusiness, refreshKey]);

  const calls = hasBusiness ? (fetched ?? []) : [];
  const loading = hasBusiness && fetched === null;

  return (
    <Panel>
      <PanelHeader
        title="Recent calls"
        action={
          <Link
            to="/dashboard/calls"
            className="shrink-0 text-[12.5px] font-semibold text-primary hover:opacity-80"
          >
            All →
          </Link>
        }
      />

      <div className="px-2.5 pb-3.5 pt-2">
        {loading ? (
          <p className="px-3 py-8 text-center text-[13px] text-ink3">Loading…</p>
        ) : calls.length === 0 ? (
          <p className="px-3 py-8 text-center text-[13px] text-ink3">No calls yet.</p>
        ) : (
          calls.map((call, index) => {
            const outcome = outcomeOf(call);
            const Icon = outcome.icon;
            return (
              <div
                key={call.id ?? index}
                className="flex items-center gap-3 rounded-control px-3 py-[11px] transition-colors hover:bg-surface2"
              >
                <div
                  className={`flex size-[34px] shrink-0 items-center justify-center rounded-chip ${outcome.tone}`}
                >
                  <Icon className="size-[14px]" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] font-semibold text-ink">{outcome.label}</div>
                  <div className="truncate text-[11.5px] font-medium text-ink3">
                    {callTime(call.started_at)}
                    {call.caller_phone ? ` · ${formatPhoneNumber(call.caller_phone)}` : ''}
                  </div>
                </div>
                <span className="shrink-0 font-mono text-[11px] font-semibold text-ink3">
                  {call.duration_seconds ? formatDuration(call.duration_seconds) : '—'}
                </span>
              </div>
            );
          })
        )}
      </div>
    </Panel>
  );
}
