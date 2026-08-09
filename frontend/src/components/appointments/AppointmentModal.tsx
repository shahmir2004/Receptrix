import { useState, useEffect, useCallback } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { authedRequest } from '@/lib/api';
import { useToast } from '@/lib/toast-context';
import { formatTime } from '@/lib/format';
import { todayIso, type Appointment, type Service } from '@/lib/appointments';
import { Loader2 } from 'lucide-react';

interface AppointmentModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
  /** Present in edit mode; the modal PATCHes instead of POSTing. */
  appointment?: Appointment | null;
  /** Pre-fills the date in create mode, e.g. the day picked on the calendar. */
  defaultDate?: string;
}

export function AppointmentModal({
  open,
  onOpenChange,
  onSaved,
  appointment = null,
  defaultDate,
}: AppointmentModalProps) {
  const toast = useToast();
  const isEdit = Boolean(appointment);

  const [services, setServices] = useState<Service[]>([]);
  const [slots, setSlots] = useState<string[]>([]);
  const [loadingServices, setLoadingServices] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Form state
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [service, setService] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [notes, setNotes] = useState('');

  const today = todayIso();

  const seedForm = useCallback(() => {
    setCustomerName(appointment?.caller_name ?? '');
    setCustomerPhone(appointment?.caller_phone ?? '');
    setService(appointment?.service_name ?? '');
    setDate(appointment?.appointment_date ?? defaultDate ?? '');
    setTime(appointment?.appointment_time ?? '');
    setNotes(appointment?.notes ?? '');
    setSlots([]);
  }, [appointment, defaultDate]);

  // Load services when modal opens
  useEffect(() => {
    if (!open) return;
    seedForm();
    let cancelled = false;

    async function loadServices() {
      setLoadingServices(true);
      try {
        const data = await authedRequest<{ services: Service[] }>('/services');
        if (!cancelled) setServices(data.services ?? []);
      } catch (err) {
        console.error('Error loading services:', err);
        if (!cancelled) toast.show('Failed to load services', 'error');
      } finally {
        if (!cancelled) setLoadingServices(false);
      }
    }

    loadServices();
    return () => { cancelled = true; };
  }, [open, seedForm, toast]);

  // Fetch availability when date or service changes
  useEffect(() => {
    if (!date || !open) return;
    let cancelled = false;

    async function loadAvailability() {
      setLoadingSlots(true);
      try {
        const params = new URLSearchParams({ date });
        if (service) params.set('service', service);
        // Keeps the slot this appointment already holds selectable while editing.
        if (appointment) params.set('exclude_appointment_id', String(appointment.id));

        const data = await authedRequest<{
          slots?: string[];
          available_slots?: string[];
        }>(`/appointments/availability?${params.toString()}`);

        if (cancelled) return;

        // The API may return either `slots` or `available_slots`
        const availableSlots = data.available_slots ?? data.slots ?? [];
        setSlots(availableSlots);
        // Drop a previously chosen time only once we know it is gone.
        setTime((current) => (current && availableSlots.includes(current) ? current : ''));
      } catch (err) {
        console.error('Error loading availability:', err);
        if (!cancelled) {
          toast.show('Failed to load available time slots', 'error');
          setSlots([]);
        }
      } finally {
        if (!cancelled) setLoadingSlots(false);
      }
    }

    loadAvailability();
    return () => { cancelled = true; };
  }, [date, service, open, appointment, toast]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    try {
      if (appointment) {
        await authedRequest(`/appointments/${appointment.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            caller_name: customerName,
            service_name: service,
            appointment_date: date,
            appointment_time: time,
            notes: notes || null,
          }),
        });
        toast.show('Appointment updated', 'success');
      } else {
        await authedRequest('/appointments', {
          method: 'POST',
          body: JSON.stringify({
            caller_name: customerName,
            caller_phone: customerPhone,
            service_name: service,
            appointment_date: date,
            appointment_time: time,
            notes: notes || undefined,
          }),
        });
        toast.show('Appointment created', 'success');
      }

      onOpenChange(false);
      onSaved();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to save appointment';
      toast.show(message, 'error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-border bg-surface text-ink sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-ink">
            {isEdit ? 'Edit appointment' : 'New appointment'}
          </DialogTitle>
          <DialogDescription className="text-ink3">
            {isEdit
              ? 'Change the service, date, or time. Availability is re-checked on save.'
              : 'Fill in the details to schedule an appointment.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {/* Customer Name */}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="apt-name" className="text-ink2">
              Customer name
            </Label>
            <Input
              id="apt-name"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Enter customer name"
              required
              className="border-border bg-surface2 text-ink placeholder:text-ink3"
            />
          </div>

          {/* Phone — immutable in edit mode: it identifies the caller record. */}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="apt-phone" className="text-ink2">
              Phone
            </Label>
            <Input
              id="apt-phone"
              type="tel"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="+1 415 555 0147"
              required
              disabled={isEdit}
              className="border-border bg-surface2 text-ink placeholder:text-ink3 disabled:opacity-60"
            />
            {isEdit && (
              <p className="text-[11.5px] text-ink3">
                Phone identifies the customer record and cannot be changed here.
              </p>
            )}
          </div>

          {/* Service */}
          <div className="flex flex-col gap-1.5">
            <Label className="text-ink2">Service</Label>
            {loadingServices ? (
              <div className="flex h-8 items-center gap-2 text-sm text-ink3">
                <Loader2 className="size-4 animate-spin" />
                Loading services...
              </div>
            ) : (
              <Select value={service} onValueChange={(value) => setService(value ?? '')} required>
                <SelectTrigger className="w-full border-border bg-surface2 text-ink">
                  <SelectValue placeholder="Select a service" />
                </SelectTrigger>
                <SelectContent className="border-border bg-surface">
                  {services.map((s) => (
                    <SelectItem key={s.id ?? s.name} value={s.name} className="text-ink">
                      {s.name} · {s.duration} min
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {/* Date */}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="apt-date" className="text-ink2">
              Date
            </Label>
            <Input
              id="apt-date"
              type="date"
              // Editing an appointment that has already passed must not be blocked.
              min={isEdit ? undefined : today}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              className="border-border bg-surface2 text-ink"
            />
          </div>

          {/* Time */}
          <div className="flex flex-col gap-1.5">
            <Label className="text-ink2">Time</Label>
            {loadingSlots ? (
              <div className="flex h-8 items-center gap-2 text-sm text-ink3">
                <Loader2 className="size-4 animate-spin" />
                Loading available slots...
              </div>
            ) : !date ? (
              <p className="flex h-8 items-center text-sm text-ink3">Select a date first</p>
            ) : slots.length === 0 ? (
              <p className="flex h-8 items-center text-sm text-ink3">
                No slots available on this date
              </p>
            ) : (
              <Select value={time} onValueChange={(value) => setTime(value ?? '')} required>
                <SelectTrigger className="w-full border-border bg-surface2 text-ink">
                  <SelectValue placeholder="Select a time" />
                </SelectTrigger>
                <SelectContent className="max-h-48 border-border bg-surface">
                  {slots.map((slot) => (
                    <SelectItem key={slot} value={slot} className="text-ink">
                      {formatTime(slot)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {/* Notes */}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="apt-notes" className="text-ink2">
              Notes <span className="text-ink3">(optional)</span>
            </Label>
            <Textarea
              id="apt-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any additional notes..."
              rows={3}
              className="border-border bg-surface2 text-ink placeholder:text-ink3"
            />
          </div>

          <DialogFooter className="border-t-border2 bg-transparent">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="border-border text-ink hover:bg-surface2"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting || !customerName || !customerPhone || !service || !date || !time}
              className="grad-primary text-white shadow-btn-primary hover:opacity-90"
            >
              {submitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Saving...
                </>
              ) : isEdit ? (
                'Save changes'
              ) : (
                'Create appointment'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
