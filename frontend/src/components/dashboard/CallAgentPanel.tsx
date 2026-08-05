import { useEffect, useRef } from 'react';
import { Headset, Loader2, Mic, PhoneOff, Volume2 } from 'lucide-react';
import { useVapiWebCall } from '@/hooks/use-vapi-web-call';
import { DEMO_BUSINESS_ID } from '@/lib/demo';
import { useDashboardRefresh } from '@/lib/dashboard-refresh';
import { Panel } from '@/components/ui/panel';
import { PulseDot } from '@/components/ui/pulse-dot';
import { cn } from '@/lib/utils';

/**
 * Built for the dark landing page originally, so every colour was a literal
 * white/N — which rendered white-on-white and invisible once this moved into the
 * themed dashboard. Uses theme tokens now, like every other dashboard panel.
 */
export function CallAgentPanel() {
  const { refreshDashboard } = useDashboardRefresh();
  const refreshTimerRef = useRef<number | null>(null);
  const transcriptRef = useRef<HTMLDivElement | null>(null);

  const { status, message, transcript, volume, assistantSpeaking, start, stop } = useVapiWebCall({
    expectedBusinessId: DEMO_BUSINESS_ID,
    onCallEnd: () => {
      refreshDashboard();
      // The end-of-call report (call log) arrives via webhook a moment later.
      refreshTimerRef.current = window.setTimeout(refreshDashboard, 2500);
    },
  });

  useEffect(() => {
    return () => {
      if (refreshTimerRef.current !== null) window.clearTimeout(refreshTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const pane = transcriptRef.current;
    if (pane) pane.scrollTop = pane.scrollHeight;
  }, [transcript]);

  const isConnecting = status === 'connecting' || status === 'ending';
  const isLive = status === 'live';

  return (
    <Panel className="overflow-hidden">
      <div className="flex items-center gap-2.5 border-b border-border2 px-5 py-4">
        <Headset className="size-4 shrink-0 text-primary" />
        <h2 className="text-panel-title font-bold text-ink">Bright Smile Dental · live call</h2>
        <PulseDot
          size={8}
          color={isLive ? 'var(--accent)' : 'var(--ink3)'}
          pulsing={isLive || isConnecting}
        />
        <span className="ml-auto inline-flex shrink-0 items-center gap-1.5 font-mono text-[11.5px] font-medium text-ink3">
          <Volume2 className="size-3.5" />
          {Math.round(volume * 100)}%
        </span>
      </div>

      <div className="flex flex-col gap-4 p-5">
        <p className="text-[13px] leading-[1.6] text-ink2">
          Talk to the demo receptionist right in your browser. Ask to book a cleaning, check office
          hours, or look up an appointment you booked earlier. Bookings land in Appointments and on
          the Calendar.
        </p>

        <div
          ref={transcriptRef}
          className="max-h-80 min-h-[160px] overflow-y-auto rounded-control border border-border2 bg-surface2 px-4 py-3"
        >
          {transcript.length ? (
            <div className="flex flex-col gap-2">
              {transcript.map((line, index) => (
                <p key={`${line.role}-${index}`} className="text-[13px] leading-relaxed text-ink2">
                  <span className="font-semibold text-ink3">
                    {line.role === 'user' ? 'You: ' : 'Receptrix: '}
                  </span>
                  {line.text}
                </p>
              ))}
            </div>
          ) : (
            <p className="text-[13px] leading-relaxed text-ink3">
              {assistantSpeaking
                ? 'The front desk is speaking now.'
                : 'Start a call and the live transcript will appear here.'}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={isLive ? stop : start}
            disabled={isConnecting}
            className={cn(
              'inline-flex h-11 min-w-[180px] items-center justify-center gap-2 rounded-field px-5',
              'text-btn text-white transition-opacity',
              isLive ? 'bg-warn hover:opacity-90' : 'bg-primary-strong hover:opacity-90',
              isConnecting && 'cursor-not-allowed opacity-60'
            )}
          >
            {status === 'connecting' ? (
              <Loader2 className="size-4 animate-spin" />
            ) : isLive ? (
              <PhoneOff className="size-4" />
            ) : (
              <Mic className="size-4" />
            )}
            {status === 'connecting' ? 'Opening mic…' : isLive ? 'End call' : 'Start call'}
          </button>

          {message && (
            <p className={cn('text-[13px]', status === 'error' ? 'font-medium text-warn' : 'text-ink3')}>
              {message}
            </p>
          )}
        </div>
      </div>
    </Panel>
  );
}
