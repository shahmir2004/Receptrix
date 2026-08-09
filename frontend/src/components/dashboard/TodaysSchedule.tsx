import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/lib/auth-context';
import { useDashboardRefresh } from '@/lib/dashboard-refresh';
import { fetchAppointmentsForDate, todayIso, type Appointment } from '@/lib/appointments';
import { splitTime, capitalize } from '@/lib/format';
import { initialsOf } from '@/lib/dashboard-nav';
import { statusTone } from '@/lib/status-tone';
import { Panel, PanelHeader } from '@/components/ui/panel';
import { Pill } from '@/components/ui/pill';

export function TodaysSchedule() {
  const { hasActiveBusinessContext } = useAuth();
  const { refreshKey } = useDashboardRefresh();
  const hasBusiness = hasActiveBusinessContext();
  // null means "not fetched yet" — keeps loading state out of the effect body.
  const [fetched, setFetched] = useState<Appointment[] | null>(null);

  useEffect(() => {
    if (!hasBusiness) return;

    let cancelled = false;

    fetchAppointmentsForDate(todayIso())
      .then((items) => {
        if (!cancelled) setFetched(items);
      })
      .catch((error) => {
        console.error("Failed to load today's schedule:", error);
        if (!cancelled) setFetched([]);
      });

    return () => {
      cancelled = true;
    };
  }, [hasBusiness, refreshKey]);

  const appointments = hasBusiness ? (fetched ?? []) : [];
  const loading = hasBusiness && fetched === null;

  return (
    <Panel>
      <PanelHeader
        title="Today's schedule"
        action={
          <Link
            to="/dashboard/calendar"
            className="shrink-0 text-[12.5px] font-semibold text-primary hover:opacity-80"
          >
            Calendar →
          </Link>
        }
      />

      <div className="px-2.5 pb-3.5 pt-2">
        {loading ? (
          <p className="px-3 py-8 text-center text-[13px] text-ink3">Loading…</p>
        ) : appointments.length === 0 ? (
          <p className="px-3 py-8 text-center text-[13px] text-ink3">
            Nothing on the books for today.
          </p>
        ) : (
          appointments.map((appointment, index) => {
            const { time, meridiem } = splitTime(appointment.appointment_time);
            return (
            <div
              key={appointment.id ?? index}
              className="flex min-h-[60px] items-center gap-3.5 rounded-card p-3 transition-colors hover:bg-surface2"
            >
              {/* v2 stacks the meridiem under the clock rather than running
                  "9:00 AM" inline — narrower column, easier to scan down. */}
              <span className="flex w-[46px] shrink-0 flex-col items-start leading-none">
                <span className="font-mono text-[13px] font-bold text-primary">{time}</span>
                <span className="mt-[3px] font-mono text-[10px] font-semibold text-ink3">
                  {meridiem}
                </span>
              </span>
              <div className="flex size-9 shrink-0 items-center justify-center rounded-chip border border-border2 bg-surface2 text-[11px] font-bold text-ink2">
                {initialsOf(appointment.caller_name)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13.5px] font-semibold text-ink">
                  {appointment.caller_name}
                </div>
                <div className="truncate text-[12px] font-medium text-ink3">
                  {appointment.service_name}
                  {appointment.duration_minutes ? ` · ${appointment.duration_minutes} min` : ''}
                </div>
              </div>
              <Pill tone={statusTone(appointment.status)}>{capitalize(appointment.status)}</Pill>
            </div>
            );
          })
        )}
      </div>
    </Panel>
  );
}
