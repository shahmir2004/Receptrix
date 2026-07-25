import { Panel, SampleBadge } from '@/components/ui/panel';

/**
 * Stand-in for the chair schedule and recall views, which land in the next
 * step of the redesign. Deliberately says so rather than showing invented data.
 */
export function PlaceholderView({ title, body }: { title: string; body: string }) {
  return (
    <Panel className="p-8 text-center">
      <div className="mx-auto flex max-w-[420px] flex-col items-center gap-3">
        <SampleBadge />
        <h2 className="text-panel-title font-bold text-ink">{title}</h2>
        <p className="text-[13px] leading-[1.6] text-ink2">{body}</p>
      </div>
    </Panel>
  );
}

export function ScheduleView() {
  return (
    <PlaceholderView
      title="Chair schedule is being built"
      body="The operatory grid arrives with the next step of the redesign. It needs chair and provider fields on appointments, which the API does not model yet."
    />
  );
}

export function RecallView() {
  return (
    <PlaceholderView
      title="Recall & reviews is being built"
      body="Recall lists, no-show recovery and review requests arrive with the next step. None of them have backing endpoints yet."
    />
  );
}
