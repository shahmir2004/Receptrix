export function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-PK', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function formatTime(timeStr: string | null | undefined): string {
  if (!timeStr) return '';
  const [hours, minutes] = timeStr.split(':');
  const hour = parseInt(hours);
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 || 12;
  return `${hour12}:${minutes} ${ampm}`;
}

/**
 * Same clock value as formatTime, split so a schedule row can stack `9:00`
 * over `AM` in its own column — v2 drops the inline "9:00 AM" string, which
 * made the time column wide and the rows harder to scan down.
 */
export function splitTime(timeStr: string | null | undefined): {
  time: string;
  meridiem: string;
} {
  const formatted = formatTime(timeStr);
  if (!formatted) return { time: '', meridiem: '' };
  const [time, meridiem = ''] = formatted.split(' ');
  return { time, meridiem };
}

export function formatDateTime(isoStr: string | null | undefined): string {
  if (!isoStr) return '';
  const date = new Date(isoStr);
  return date.toLocaleString('en-PK', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
}

export function formatPhoneNumber(phone: string | null | undefined): string {
  if (!phone) return '';
  return phone.replace(/^\+92/, '+92 ').replace(/(\d{3})(\d{7})$/, '$1 $2');
}

export function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}
