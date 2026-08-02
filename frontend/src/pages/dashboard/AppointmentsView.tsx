import { useCallback, useEffect, useState } from 'react';
import { Check, Loader2, X } from 'lucide-react';
import { authedRequest } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useToast } from '@/lib/toast-context';
import { useDashboardRefresh } from '@/lib/dashboard-refresh';
import { formatTime, formatPhoneNumber, capitalize } from '@/lib/format';
import { statusTone } from '@/lib/status-tone';
import { Panel, PreviewBadge } from '@/components/ui/panel';
import { Pill } from '@/components/ui/pill';
import { Cell, TableEmpty, TableHead, TableRow } from '@/components/ui/data-table';
import { cn } from '@/lib/utils';

interface Appointment {
  id: number;
  caller_name: string;
  caller_phone: string;
  service_name: string;
  appointment_date: string;
  appointment_time: string;
  duration_minutes?: number;
  status: string;
}

type FilterId = 'today' | 'week' | 'all';

const FILTERS: { id: FilterId; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'week', label: 'This week' },
  { id: 'all', label: 'All upcoming' },
];

/** Time · Patient · Procedure · Chair · Insurance · Status */
const GRID = 'md:grid-cols-[88px_1.3fr_1.25fr_.95fr_1.1fr_.85fr]';
const COLUMNS = ['Time', 'Patient', 'Procedure', 'Chair', 'Insurance', 'Status'];

function isoDate(date: Date) {
  return date.toISOString().split('T')[0];
}

function withinWeek(dateStr: string) {
  const today = new Date();
  const end = new Date();
  end.setDate(today.getDate() + 7);
  return dateStr >= isoDate(today) && dateStr <= isoDate(end);
}

export default function AppointmentsView() {
  const { hasActiveBusinessContext } = useAuth();
  const { refreshKey } = useDashboardRefresh();
  const toast = useToast();

  const hasBusiness = hasActiveBusinessContext();
  const [fetched, setFetched] = useState<Appointment[] | null>(null);
  const [filter, setFilter] = useState<FilterId>('today');
  const [search, setSearch] = useState('');
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const load = useCallback(async () => {
    if (!hasBusiness) return;
    try {
      const data = await authedRequest<{ appointments: Appointment[] }>('/appointments?limit=200');
      setFetched(data.appointments || []);
    } catch (error) {
      console.error('Failed to load appointments:', error);
      setFetched([]);
    }
  }, [hasBusiness]);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  async function updateStatus(id: number, status: 'confirmed' | 'cancelled') {
    setUpdatingId(id);
    try {
      await authedRequest(`/appointments/${id}/status?status=${status}`, { method: 'PATCH' });
      toast.show(`Appointment ${status}`, status === 'confirmed' ? 'success' : 'info');
      await load();
    } catch (error) {
      console.error('Error updating appointment:', error);
      toast.show('Failed to update appointment', 'error');
    } finally {
      setUpdatingId(null);
    }
  }

  const all = hasBusiness ? (fetched ?? []) : [];
  const loading = hasBusiness && fetched === null;
  const today = isoDate(new Date());

  const rows = all
    .filter((appointment) => {
      if (filter === 'today') return appointment.appointment_date === today;
      if (filter === 'week') return withinWeek(appointment.appointment_date);
      return appointment.appointment_date >= today;
    })
    .filter((appointment) => {
      if (!search.trim()) return true;
      const needle = search.trim().toLowerCase();
      return (
        appointment.caller_name?.toLowerCase().includes(needle) ||
        appointment.caller_phone?.includes(needle) ||
        appointment.service_name?.toLowerCase().includes(needle)
      );
    })
    .sort((a, b) =>
      `${a.appointment_date} ${a.appointment_time}`.localeCompare(
        `${b.appointment_date} ${b.appointment_time}`
      )
    );

  return (
    <Panel className="overflow-hidden">
      <div className="flex flex-wrap items-center gap-2.5 border-b border-border2 px-5 py-4">
        {FILTERS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFilter(item.id)}
            className={cn(
              'rounded-chip px-3 py-2 text-[12.5px] font-semibold transition-colors',
              filter === item.id
                ? 'bg-primary-strong text-white'
                : 'border border-border bg-surface2 text-ink2 hover:text-ink'
            )}
          >
            {item.label}
          </button>
        ))}
        <div className="flex-1" />
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search patients…"
          aria-label="Search patients"
          className="w-full rounded-chip border border-border bg-surface2 px-3 py-2 text-[12.5px] font-medium text-ink outline-none transition-[border-color,box-shadow] focus:border-primary focus:shadow-[0_0_0_3px_var(--primary-soft)] sm:w-[200px]"
        />
      </div>

      <TableHead columns={COLUMNS} className={GRID} />

      {loading ? (
        <TableEmpty>Loading…</TableEmpty>
      ) : rows.length === 0 ? (
        <TableEmpty>No appointments match this filter.</TableEmpty>
      ) : (
        rows.map((appointment) => (
          <TableRow key={appointment.id} className={GRID}>
            <Cell label="Time">
              <div className="font-mono text-[12px] font-bold text-primary">
                {formatTime(appointment.appointment_time)}
              </div>
              <div className="text-[10.5px] font-medium text-ink3">
                {appointment.appointment_date}
              </div>
            </Cell>

            <Cell label="Patient">
              <div className="truncate text-[13px] font-semibold text-ink">
                {appointment.caller_name}
              </div>
              <div className="truncate text-[11.5px] font-medium text-ink3">
                {formatPhoneNumber(appointment.caller_phone)}
              </div>
            </Cell>

            <Cell label="Procedure">
              <div className="truncate text-[12.5px] font-medium text-ink">
                {appointment.service_name}
              </div>
              <div className="text-[11px] font-medium text-ink3">
                {appointment.duration_minutes ? `${appointment.duration_minutes} min` : '—'}
              </div>
            </Cell>

            {/* Operatory assignment is not stored on appointments yet. */}
            <Cell label="Chair">
              <span className="text-[12.5px] font-medium text-ink3">Unassigned</span>
            </Cell>

            {/* Insurance is the main dental addition and has no backing field yet. */}
            <Cell label="Insurance">
              <div className="flex items-center gap-1.5">
                <Pill tone="muted">Unverified</Pill>
                <PreviewBadge note="chair and insurance fields ship with the scheduling release" />
              </div>
            </Cell>

            <Cell label="Status">
              <div className="flex items-center gap-2">
                <Pill tone={statusTone(appointment.status)}>{capitalize(appointment.status)}</Pill>
                {appointment.status !== 'cancelled' && appointment.status !== 'completed' && (
                  <span className="flex gap-1">
                    {appointment.status !== 'confirmed' && (
                      <button
                        type="button"
                        onClick={() => updateStatus(appointment.id, 'confirmed')}
                        disabled={updatingId === appointment.id}
                        aria-label="Confirm appointment"
                        title="Confirm"
                        className="inline-flex size-7 items-center justify-center rounded-chip border border-border bg-surface text-accent-deep hover:bg-accent-soft disabled:opacity-50"
                      >
                        {updatingId === appointment.id ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          <Check className="size-3.5" />
                        )}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => updateStatus(appointment.id, 'cancelled')}
                      disabled={updatingId === appointment.id}
                      aria-label="Cancel appointment"
                      title="Cancel"
                      className="inline-flex size-7 items-center justify-center rounded-chip border border-border bg-surface text-warn hover:bg-warn-soft disabled:opacity-50"
                    >
                      <X className="size-3.5" />
                    </button>
                  </span>
                )}
              </div>
            </Cell>
          </TableRow>
        ))
      )}
    </Panel>
  );
}
