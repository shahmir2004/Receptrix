import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useToast } from '@/lib/toast-context';
import { formatTime } from '@/lib/format';
import { deleteAppointment, setAppointmentStatus, type Appointment } from '@/lib/appointments';

interface DeleteAppointmentDialogProps {
  appointment: Appointment | null;
  onOpenChange: (open: boolean) => void;
  onDone: () => void;
}

/**
 * Deleting removes the row for good. Cancelling is offered alongside it because it
 * is almost always what someone wants: the booking stays on the record as cancelled.
 */
export function DeleteAppointmentDialog({
  appointment,
  onOpenChange,
  onDone,
}: DeleteAppointmentDialogProps) {
  const toast = useToast();
  const [busy, setBusy] = useState<'delete' | 'cancel' | null>(null);

  async function run(action: 'delete' | 'cancel') {
    if (!appointment || busy) return;
    setBusy(action);
    try {
      if (action === 'delete') {
        await deleteAppointment(appointment.id);
        toast.show('Appointment deleted', 'info');
      } else {
        await setAppointmentStatus(appointment.id, 'cancelled');
        toast.show('Appointment cancelled', 'info');
      }
      onOpenChange(false);
      onDone();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to update appointment';
      toast.show(message, 'error');
    } finally {
      setBusy(null);
    }
  }

  return (
    <Dialog open={Boolean(appointment)} onOpenChange={onOpenChange}>
      <DialogContent className="border-border bg-surface text-ink sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-ink">Delete this appointment?</DialogTitle>
          <DialogDescription className="text-ink3">
            {appointment && (
              <>
                <span className="font-semibold text-ink2">{appointment.caller_name}</span> ·{' '}
                {appointment.service_name} on {appointment.appointment_date} at{' '}
                {formatTime(appointment.appointment_time)}.
              </>
            )}
          </DialogDescription>
        </DialogHeader>

        <p className="text-[13px] leading-[1.6] text-ink2">
          Deleting removes the booking permanently and frees the slot. If you only want it off the
          schedule while keeping the record, cancel it instead.
        </p>

        <DialogFooter className="border-t-border2 bg-transparent">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={busy !== null}
            className="border-border text-ink hover:bg-surface2"
          >
            Keep it
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => run('cancel')}
            disabled={busy !== null || appointment?.status === 'cancelled'}
            className="border-border text-ink hover:bg-surface2"
          >
            {busy === 'cancel' ? <Loader2 className="size-4 animate-spin" /> : null}
            Cancel instead
          </Button>
          <Button
            type="button"
            onClick={() => run('delete')}
            disabled={busy !== null}
            className="bg-warn text-white hover:opacity-90"
          >
            {busy === 'delete' ? <Loader2 className="size-4 animate-spin" /> : null}
            Delete
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
