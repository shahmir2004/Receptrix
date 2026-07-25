import { Panel, PreviewBadge } from '@/components/ui/panel';

/**
 * Nothing backs this panel yet — there is no triage, waitlist or insurance
 * verification endpoint. Shown with sample rows so the layout is reviewable;
 * wire each row as its endpoint lands.
 */
const ITEMS = [
  {
    title: 'Priya Nair — emergency at 10:15',
    sub: 'Receptrix took the details; needs a chair confirmed.',
    action: 'Assign',
    dot: 'bg-warn',
  },
  {
    title: '2 open slots this afternoon',
    sub: 'Offer them to the 6-patient waitlist?',
    action: 'Offer',
    dot: 'bg-primary',
  },
  {
    title: 'Insurance unverified — M. Bell',
    sub: 'Crown prep at 11:00 · Delta Dental PPO',
    action: 'Verify',
    dot: 'bg-gold',
  },
];

export function NeedsAttention() {
  return (
    <Panel className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-panel-title font-bold text-ink">Needs your attention</h2>
          <p className="mt-1 text-[12.5px] text-ink3">Receptrix handled the rest.</p>
        </div>
        <PreviewBadge note="triage, waitlist and insurance checks ship later" />
      </div>

      <div className="mt-3.5 flex flex-col gap-2.5">
        {ITEMS.map((item) => (
          <div
            key={item.title}
            className="flex items-center gap-3 rounded-control border border-border2 bg-surface2 px-3 py-3"
          >
            <span className={`size-2 shrink-0 rounded-full ${item.dot}`} />
            <div className="min-w-0 flex-1">
              <div className="truncate text-[12.5px] font-semibold text-ink">{item.title}</div>
              <div className="truncate text-[11.5px] font-medium text-ink3">{item.sub}</div>
            </div>
            <button
              type="button"
              disabled
              title="Needs a backing endpoint"
              className="shrink-0 rounded-chip border border-border bg-surface px-[11px] py-1.5 text-[11.5px] font-semibold text-ink opacity-55"
            >
              {item.action}
            </button>
          </div>
        ))}
      </div>
    </Panel>
  );
}
