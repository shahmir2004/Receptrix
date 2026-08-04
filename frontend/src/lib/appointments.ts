import { authedRequest } from './api';

/** Mirrors the Appointment model in models.py. */
export interface Appointment {
  id: number;
  caller_id?: number | null;
  caller_name: string;
  caller_phone: string;
  service_name: string;
  /** YYYY-MM-DD */
  appointment_date: string;
  /** HH:MM */
  appointment_time: string;
  duration_minutes?: number;
  status: string;
  notes?: string | null;
}

export interface Service {
  id?: number;
  name: string;
  price: number;
  duration: number;
}

/**
 * YYYY-MM-DD in the *local* timezone.
 *
 * `toISOString()` converts to UTC first, so east-of-UTC users get yesterday's
 * date before their UTC offset has elapsed — which silently dropped the first
 * hours of every day from "today" filters.
 */
export function isoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function todayIso(): string {
  return isoDate(new Date());
}

/** Parses YYYY-MM-DD as a local date — `new Date('2026-08-05')` parses as UTC. */
export function parseIsoDate(value: string): Date {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, (month || 1) - 1, day || 1);
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

/** Sorts by date then time, both zero-padded strings, so lexical order is chronological. */
export function byDateTime(a: Appointment, b: Appointment): number {
  return `${a.appointment_date} ${a.appointment_time}`.localeCompare(
    `${b.appointment_date} ${b.appointment_time}`
  );
}

export function fetchAppointmentsInRange(from: string, to: string) {
  return authedRequest<{ appointments: Appointment[] }>(
    `/appointments?from_date=${from}&to_date=${to}`
  ).then((data) => data.appointments || []);
}

export function fetchAppointmentsForDate(date: string) {
  return authedRequest<{ appointments: Appointment[] }>(`/appointments?date=${date}`).then(
    (data) => data.appointments || []
  );
}

export function deleteAppointment(id: number) {
  return authedRequest(`/appointments/${id}`, { method: 'DELETE' });
}

export function setAppointmentStatus(id: number, status: 'confirmed' | 'cancelled' | 'completed') {
  return authedRequest(`/appointments/${id}/status?status=${status}`, { method: 'PATCH' });
}
