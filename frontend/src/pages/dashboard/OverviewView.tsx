import { useAuth } from '@/lib/auth-context';
import { KpiCards } from '@/components/dashboard/KpiCards';
import { TodaysSchedule } from '@/components/dashboard/TodaysSchedule';
import { RecentCalls } from '@/components/dashboard/RecentCalls';
import { NeedsAttention } from '@/components/dashboard/NeedsAttention';
import { SetupBanner } from '@/components/dashboard/SetupBanner';

export default function OverviewView() {
  const { hasActiveBusinessContext } = useAuth();

  return (
    <div className="flex flex-col gap-[22px]">
      {!hasActiveBusinessContext() && <SetupBanner />}

      <KpiCards />

      {/* minmax(0,…) so a long row inside a panel cannot widen its column —
          an auto grid column sizes to max-content and truncate does not stop it. */}
      <div className="grid items-start gap-3.5 grid-cols-[minmax(0,1fr)] xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <TodaysSchedule />
        <div className="flex flex-col gap-3.5">
          <RecentCalls />
          <NeedsAttention />
        </div>
      </div>
    </div>
  );
}
