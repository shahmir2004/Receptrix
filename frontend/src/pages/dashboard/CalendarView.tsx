import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Pencil, Plus, Trash2 } from 'lucide-react';
import { authedRequest } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useDashboardRefresh } from '@/lib/dashboard-refresh';
import { useAppointmentActions } from '@/lib/appointment-actions';
import {
  fetchAppointmentsInRange,
  isoDate,
  parseIsoDate,
  todayIso,
  byDateTime,
  type Appointment,
} from '@/lib/appointments';
import { formatTime } from '@/lib/format';
import { Panel } from '@/components/ui/panel';
import { cn } from '@/lib/utils';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** Fallback window when the day is closed or its hours cannot be parsed. */
const FALLBACK_HOURS: [number, number] = [8, 17];

interface WorkingHours {
  [day: string]: string;
}

/** Colour by status only — the API has no procedure category. */
function toneOf(status: string) {
  if (status === 'cancelled') return 'bg-warn-soft text-warn border-l-warn';
  if (status === 'confirmed') return 'bg-accent-soft text-accent-deep border-l-accent';
  if (status === 'completed') return 'bg-surface2 text-ink3 border-l-border';
  return 'bg-primary-soft text-primary border-l-primary';
}

/** "9:00 AM - 6:00 PM" → [9, 18], rounded outward to whole hours. */
function parseWorkingHours(value: string | undefined): [number, number] | null {
  if (!value || value.trim().toLowerCase() === 'closed') return null;
  const parts = value.split('-').map((part) => part.trim());
  if (parts.length !== 2) return null;

  const toHour = (text: string, roundUp: boolean): number | null => {
    const match = text.match(/^(\d{1,2}):(\d{2})\s*(am|pm)?$/i);
    if (!match) return null;
    let hour = parseInt(match[1], 10);
    const minutes = parseInt(match[2], 10);
    const meridiem = match[3]?.toLowerCase();
    if (meridiem === 'pm' && hour !== 12) hour += 12;
    if (meridiem === 'am' && hour === 12) hour = 0;
    return roundUp && minutes > 0 ? hour + 1 : hour;
  };

  const start = toHour(parts[0], false);
  const end = toHour(parts[1], true);
  if (start === null || end === null || end <= start) return null;
  return [start, end];
}

/** The 6×7 grid the month view renders, Monday-first, including adjacent-month days. */
function monthGridDays(cursor: Date): Date[] {
  const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
  // getDay() is Sunday-first; shift so Monday is column 0.
  const leading = (first.getDay() + 6) % 7;
  const start = new Date(first);
  start.setDate(first.getDate() - leading);

  return Array.from({ length: 42 }, (_, index) => {
    const day = new Date(start);
    day.setDate(start.getDate() + index);
    return day;
  });
}

export default function CalendarView() {
  const { hasActiveBusinessContext } = useAuth();
  const { refreshKey } = useDashboardRefresh();
  const { createAppointment, editAppointment, confirmDelete, canDelete } = useAppointmentActions();
  const hasBusiness = hasActiveBusinessContext();

  const [cursor, setCursor] = useState(() => new Date());
  const [selected, setSelected] = useState(() => todayIso());
  // Tagged with the range it belongs to, so stepping months reads as loading
  // without resetting state from inside the effect.
  const [fetched, setFetched] = useState<{ range: string; items: Appointment[] } | null>(null);
  const [workingHours, setWorkingHours] = useState<WorkingHours | null>(null);

  const days = useMemo(() => monthGridDays(cursor), [cursor]);
  const rangeStart = isoDate(days[0]);
  const rangeEnd = isoDate(days[days.length - 1]);
  const rangeKey = `${rangeStart}..${rangeEnd}`;

  // One fetch covers the whole visible grid, day panel included.
  useEffect(() => {
    if (!hasBusiness) return;
    let cancelled = false;

    fetchAppointmentsInRange(rangeStart, rangeEnd)
      .then((items) => {
        if (!cancelled) setFetched({ range: rangeKey, items });
      })
      .catch((error) => {
        console.error('Failed to load calendar:', error);
        if (!cancelled) setFetched({ range: rangeKey, items: [] });
      });

    return () => {
      cancelled = true;
    };
  }, [hasBusiness, rangeStart, rangeEnd, rangeKey, refreshKey]);

  const monthAppointments = fetched?.range === rangeKey ? fetched.items : null;

  // Office hours drive the day panel's row range instead of a hardcoded 8–16.
  useEffect(() => {
    if (!hasBusiness) return;
    let cancelled = false;

    authedRequest<{ working_hours?: WorkingHours }>('/config')
      .then((data) => {
        if (!cancelled) setWorkingHours(data.working_hours ?? null);
      })
      .catch(() => {
        /* the day panel falls back to 8am–5pm */
      });

    return () => {
      cancelled = true;
    };
  }, [hasBusiness]);

  const byDay = useMemo(() => {
    const map = new Map<string, Appointment[]>();
    for (const appointment of monthAppointments ?? []) {
      const list = map.get(appointment.appointment_date);
      if (list) list.push(appointment);
      else map.set(appointment.appointment_date, [appointment]);
    }
    for (const list of map.values()) list.sort(byDateTime);
    return map;
  }, [monthAppointments]);

  const selectedDate = parseIsoDate(selected);
  const dayAppointments = byDay.get(selected) ?? [];
  const loading = hasBusiness && monthAppointments === null;
  const today = todayIso();

  const dayName = selectedDate.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
  const [startHour, endHour] =
    parseWorkingHours(workingHours?.[dayName]) ?? FALLBACK_HOURS;
  const hours = Array.from({ length: endHour - startHour }, (_, index) => startHour + index);
  const isClosed = Boolean(workingHours) && parseWorkingHours(workingHours?.[dayName]) === null;

  const shiftMonth = useCallback((months: number) => {
    setCursor((current) => new Date(current.getFullYear(), current.getMonth() + months, 1));
  }, []);

  function goToToday() {
    const now = new Date();
    setCursor(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelected(isoDate(now));
  }

  return (
    <div className="flex flex-col gap-3.5">
      <Panel className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border2 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label="Previous month"
              className="inline-flex size-[40px] items-center justify-center rounded-chip border border-border bg-surface text-ink shadow-card hover:bg-surface2"
            >
              <ChevronLeft className="size-4" />
            </button>
            <span className="min-w-[150px] text-center text-[13.5px] font-bold text-ink">
              {cursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
            </span>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label="Next month"
              className="inline-flex size-[40px] items-center justify-center rounded-chip border border-border bg-surface text-ink shadow-card hover:bg-surface2"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={goToToday}
            className="rounded-chip border border-border bg-surface2 px-3 py-1.5 text-[12px] font-semibold text-ink2 hover:text-ink"
          >
            Today
          </button>
        </div>

        <div className="grid grid-cols-7 border-b border-border2 bg-surface2">
          {WEEKDAYS.map((day) => (
            <div
              key={day}
              className="px-2 py-2.5 text-center text-[11px] font-semibold uppercase tracking-[0.06em] text-ink3"
            >
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7">
          {days.map((day) => {
            const key = isoDate(day);
            const items = byDay.get(key) ?? [];
            const inMonth = day.getMonth() === cursor.getMonth();
            const isToday = key === today;
            const isSelected = key === selected;

            return (
              <button
                key={key}
                type="button"
                onClick={() => setSelected(key)}
                aria-label={`${day.toDateString()}, ${items.length} appointments`}
                aria-pressed={isSelected}
                className={cn(
                  'flex min-h-[92px] flex-col gap-1 border-b border-r border-border2 p-1.5 text-left transition-colors',
                  'last-of-type:border-r-0 hover:bg-surface2',
                  !inMonth && 'opacity-45',
                  isSelected && 'bg-primary-soft hover:bg-primary-soft'
                )}
              >
                <span
                  className={cn(
                    'inline-flex size-[22px] shrink-0 items-center justify-center rounded-full text-[11.5px] font-semibold',
                    isToday ? 'bg-primary-strong text-white' : 'text-ink2'
                  )}
                >
                  {day.getDate()}
                </span>

                <span className="flex min-w-0 flex-col gap-[3px]">
                  {items.slice(0, 2).map((appointment) => (
                    <span
                      key={appointment.id}
                      className={cn(
                        'truncate rounded-[6px] border-l-2 px-1 py-[2px] text-[10px] font-medium',
                        toneOf(appointment.status)
                      )}
                    >
                      {formatTime(appointment.appointment_time)} {appointment.caller_name}
                    </span>
                  ))}
                  {items.length > 2 && (
                    <span className="px-1 text-[10px] font-semibold text-ink3">
                      +{items.length - 2} more
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </Panel>

      <Panel className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border2 px-5 py-4">
          <div>
            <h2 className="text-panel-title font-bold text-ink">
              {selectedDate.toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
              })}
            </h2>
            <p className="mt-0.5 text-[12px] text-ink3">
              {isClosed
                ? 'Closed on this day.'
                : `${dayAppointments.length} ${dayAppointments.length === 1 ? 'booking' : 'bookings'}`}
            </p>
          </div>

          <button
            type="button"
            onClick={() => createAppointment(selected)}
            className="grad-primary inline-flex h-[40px] items-center gap-1.5 rounded-chip px-3.5 text-[12.5px] font-semibold text-white shadow-btn-primary transition-opacity hover:opacity-90"
          >
            <Plus className="size-3.5" />
            New
          </button>
        </div>

        {loading ? (
          <p className="px-5 py-12 text-center text-[13px] text-ink3">Loading…</p>
        ) : (
          hours.map((hour) => {
            const slot = dayAppointments.filter(
              (appointment) => parseInt(appointment.appointment_time.split(':')[0], 10) === hour
            );
            const clock = `${hour % 12 || 12}:00`;
            const meridiem = hour >= 12 ? 'PM' : 'AM';
            const label = `${clock} ${meridiem}`;

            return (
              <div
                key={hour}
                className="grid min-h-[62px] grid-cols-[62px_1fr] border-b border-border2 last:border-b-0 md:grid-cols-[72px_1fr]"
              >
                {/* v2 stacks the meridiem under the clock instead of one
                    inline string, which narrows the column. */}
                <div className="flex flex-col items-end px-3 py-2.5 leading-none">
                  <span className="font-mono text-[12px] font-semibold text-ink2">{clock}</span>
                  <span className="mt-[3px] font-mono text-[10px] font-semibold text-ink3">
                    {meridiem}
                  </span>
                </div>
                <div className="flex flex-col gap-1 border-l border-border2 p-[5px]">
                  {slot.length === 0 ? (
                    <button
                      type="button"
                      onClick={() => createAppointment(selected)}
                      aria-label={`Add an appointment at ${label}`}
                      className="h-full min-h-[52px] rounded-chip border border-dashed border-border2 transition-colors hover:border-primary hover:bg-primary-soft/40"
                    />
                  ) : (
                    slot.map((appointment) => (
                      <div
                        key={appointment.id}
                        className={cn(
                          'flex min-h-[52px] items-center gap-2 rounded-chip border-l-[3px] px-2.5 py-2',
                          toneOf(appointment.status)
                        )}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-[12px] font-bold">
                            {appointment.caller_name}
                          </div>
                          <div className="truncate text-[11px] font-medium opacity-[0.78]">
                            {formatTime(appointment.appointment_time)} · {appointment.service_name}
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => editAppointment(appointment)}
                            aria-label={`Edit ${appointment.caller_name}'s appointment`}
                            title="Edit"
                            className="inline-flex size-7 items-center justify-center rounded-chip border border-border bg-surface text-ink2 hover:text-ink"
                          >
                            <Pencil className="size-3.5" />
                          </button>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => confirmDelete(appointment)}
                              aria-label={`Delete ${appointment.caller_name}'s appointment`}
                              title="Delete"
                              className="inline-flex size-7 items-center justify-center rounded-chip border border-border bg-surface text-warn hover:bg-warn-soft"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })
        )}

        {/* A closed day still shows any booking that exists on it. */}
        {!loading && isClosed && dayAppointments.length === 0 && (
          <p className="px-5 py-12 text-center text-[13px] text-ink3">
            Closed — no hours set for this day.
          </p>
        )}
      </Panel>
    </div>
  );
}
