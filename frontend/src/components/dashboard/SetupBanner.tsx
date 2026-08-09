import { Link } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';

export function SetupBanner() {
  return (
    <div className="flex flex-col gap-4 rounded-panel border border-warn-border bg-warn-soft p-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 size-5 shrink-0 text-warn" />
        <div>
          <h3 className="text-[14px] font-bold text-ink">Finish setup to start taking calls</h3>
          <p className="mt-1 text-[13px] leading-[1.55] text-ink2">
            You are signed in, but no business is linked yet. Create one in Settings to unlock
            appointments, call logs, and your front desk line.
          </p>
        </div>
      </div>
      <Link
        to="/dashboard/settings"
        className="rx-press grad-primary flex min-h-[46px] shrink-0 items-center justify-center rounded-control px-4 text-center text-btn text-white shadow-btn-primary hover:opacity-90"
      >
        Go to Settings
      </Link>
    </div>
  );
}
