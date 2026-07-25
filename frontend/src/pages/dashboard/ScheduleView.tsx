import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { authedRequest } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useDashboardRefresh } from '@/lib/dashboard-refresh';
import { formatTime } from '@/lib/format';
import { Panel, PreviewBadge } from '@/components/ui/panel';

interface Appointment {
  id: number;
  caller_name: string;
  service_name: string;
  appointment_time: string;
  duration_minutes?: number;
  status: string;
}

/** 8:00 through 4:00, matching the design's nine rows. */
const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16];

const LEGEND = [
  { label: 'Hygiene', className: 'bg-accent' },
  { label: 'Restorative', className: 'bg-primary' },
  { label: 'Consult', className: 'bg-ink3' },
  { label: 'Urgent', className: 'bg-warn' },
];

/** Categorises a procedure by name, since the API has no procedure category. */
function categoryOf(service: string, status: string) {
  const name = (service || '').toLowerCase();
  if (status === 'cancelled') return 'bg-warn-soft text-warn border-l-warn';
  if (/clean|hygiene|prophy|recall/.test(name)) {
    return 'bg-accent-soft text-accent-deep border-l-accent';
  }
  if (/crown|filling|restor|root|extract|prep/.test(name)) {
    return 'bg-primary-soft text-primary border-l-primary';
  }
  if (/emergency|urgent|pain|ache/.test(name)) return 'bg-warn-soft text-warn border-l-warn';
  return 'bg-surface2 text-ink2 border-l-border';
}

function isoDate(date: Date) {
  return date.toISOString().split('T')[0];
}

function hourOf(time: string) {
  return parseInt((time || '').split(':')[0], 10);
}

export default function ScheduleView() {
  const { hasActiveBusinessContext } = useAuth();
  const { refreshKey } = useDashboardRefresh();
  const hasBusiness = hasActiveBusinessContext();

  const [date, setDate] = useState(() => new Date());
  // Tagged with the date it belongs to, so stepping days reads as loading
  // without resetting state from inside the effect.
  const [fetched, setFetched] = useState<{ date: string; items: Appointment[] } | null>(null);

  const dateKey = isoDate(date);

  useEffect(() => {
    if (!hasBusiness) return;
    let cancelled = false;
    authedRequest<{ appointments: Appointment[] }>(`/appointments?date=${dateKey}`)
      .then((data) => {
        if (!cancelled) setFetched({ date: dateKey, items: data.appointments || [] });
      })
      .catch((error) => {
        console.error('Failed to load schedule:', error);
        if (!cancelled) setFetched({ date: dateKey, items: [] });
      });
    return () => {
      cancelled = true;
    };
  }, [hasBusiness, dateKey, refreshKey]);

  const current = fetched?.date === dateKey ? fetched.items : null;
  const appointments = hasBusiness && current ? current : [];
  const loading = hasBusiness && current === null;

  function shiftDay(days: number) {
    setDate((current) => {
      const next = new Date(current);
      next.setDate(next.getDate() + days);
      return next;
    });
  }

  return (
    <Panel className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border2 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => shiftDay(-1)}
            aria-label="Previous day"
            className="inline-flex size-[30px] items-center justify-center rounded-chip border border-border bg-surface2 text-ink hover:bg-surface"
          >
            <ChevronLeft className="size-4" />
          </button>
          <span className="text-[13.5px] font-bold text-ink">
            {date.toLocaleDateString('en-US', {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
            })}
          </span>
          <button
            type="button"
            onClick={() => shiftDay(1)}
            aria-label="Next day"
            className="inline-flex size-[30px] items-center justify-center rounded-chip border border-border bg-surface2 text-ink hover:bg-surface"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          {LEGEND.map((item) => (
            <div key={item.label} className="flex items-center gap-1.5">
              <span className={`size-[9px] rounded-[3px] ${item.className}`} />
              <span className="text-[11.5px] font-medium text-ink2">{item.label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-2 border-b border-border2 bg-surface2 px-5 py-3">
        <PreviewBadge note="operatory assignment ships with the scheduling release" />
        <p className="text-[11.5px] text-ink3">
          One column until appointments carry an operatory. Times and patients below are real.
        </p>
      </div>

      <div className="grid grid-cols-[64px_1fr] border-b border-border2 bg-surface2 md:grid-cols-[76px_1fr]">
        <div />
        <div className="border-l border-border2 px-3.5 py-[13px]">
          <div className="text-[13px] font-bold text-ink">All chairs</div>
          <div className="text-[11.5px] font-medium text-ink3">Whole practice</div>
        </div>
      </div>

      {loading ? (
        <p className="px-5 py-12 text-center text-[13px] text-ink3">Loading…</p>
      ) : (
        HOURS.map((hour) => {
          const slot = appointments.filter((a) => hourOf(a.appointment_time) === hour);
          // No AM/PM — it wraps in the 76px gutter, and the column runs 8am–4pm.
          const label = `${hour > 12 ? hour - 12 : hour}:00`;

          return (
            <div
              key={hour}
              className="grid min-h-[62px] grid-cols-[64px_1fr] border-b border-border2 last:border-b-0 md:grid-cols-[76px_1fr]"
            >
              <div className="px-3 py-2.5 text-right font-mono text-[11px] font-semibold text-ink3">
                {label}
              </div>
              <div className="flex flex-col gap-1 border-l border-border2 p-[5px]">
                {slot.length === 0 ? (
                  <div className="h-full min-h-[52px] rounded-chip border border-dashed border-border2" />
                ) : (
                  slot.map((appointment) => (
                    <div
                      key={appointment.id}
                      className={`min-h-[52px] rounded-chip border-l-[3px] px-2.5 py-2 ${categoryOf(
                        appointment.service_name,
                        appointment.status
                      )}`}
                    >
                      <div className="truncate text-[12px] font-bold">
                        {appointment.caller_name}
                      </div>
                      <div className="truncate text-[11px] font-medium opacity-[0.78]">
                        {formatTime(appointment.appointment_time)} · {appointment.service_name}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })
      )}
    </Panel>
  );
}
