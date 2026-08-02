export type PillTone = 'ok' | 'info' | 'warn' | 'muted';

/** Maps the API's appointment/call status strings onto pill tones. */
export function statusTone(status: string): PillTone {
  switch (status?.toLowerCase()) {
    case 'confirmed':
    case 'completed':
      return 'ok';
    case 'scheduled':
    case 'pending':
    case 'in-progress':
      return 'info';
    case 'cancelled':
    case 'missed':
    case 'failed':
      return 'warn';
    default:
      return 'muted';
  }
}
