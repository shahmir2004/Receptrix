import { useEffect, useRef } from 'react';
import { Headset, Loader2, Mic, PhoneOff, Volume2 } from 'lucide-react';
import { useVapiWebCall } from '@/hooks/use-vapi-web-call';
import { DEMO_BUSINESS_ID } from '@/lib/demo';
import { useDashboardRefresh } from '@/lib/dashboard-refresh';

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
    <div className="rounded-xl bg-white/[0.03] border border-white/[0.07] backdrop-blur-sm">
      {/* Header */}
      <div className="flex items-center gap-2.5 border-b border-white/[0.07] px-5 py-4">
        <div className="h-4 w-1 rounded-full bg-indigo-500" />
        <Headset className="h-4 w-4 text-indigo-400" />
        <h3 className="text-sm font-semibold text-white">Bright Smile Dental &middot; Live Call</h3>
        <span className="relative ml-1 flex h-2 w-2">
          {(isLive || isConnecting) && (
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-60" />
          )}
          <span className={`relative inline-flex rounded-full h-2 w-2 ${isLive ? 'bg-green-400' : 'bg-white/25'}`} />
        </span>
        <span className="ml-auto inline-flex items-center gap-1 text-xs text-white/25 font-mono">
          <Volume2 className="h-3.5 w-3.5" />
          {Math.round(volume * 100)}%
        </span>
      </div>

      {/* Content */}
      <div className="p-5 space-y-4">
        <p className="text-sm text-white/50">
          Talk to the demo receptionist right in your browser. Ask to book a cleaning, check office
          hours, or look up an appointment you booked earlier. Bookings land in the Appointments tab.
        </p>

        <div
          ref={transcriptRef}
          className="min-h-[160px] max-h-80 overflow-y-auto rounded-lg bg-white/[0.04] border border-white/[0.05] px-4 py-3"
        >
          {transcript.length ? (
            <div className="space-y-2">
              {transcript.map((line, index) => (
                <p key={`${line.role}-${index}`} className="text-sm text-white/70 leading-relaxed">
                  <span className="text-white/35">{line.role === 'user' ? 'You' : 'Receptrix'}: </span>
                  {line.text}
                </p>
              ))}
            </div>
          ) : (
            <p className="text-sm text-white/40 leading-relaxed">
              {assistantSpeaking
                ? 'The dental front desk is speaking now.'
                : 'Start a call and the live transcript will appear here.'}
            </p>
          )}
        </div>

        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={isLive ? stop : start}
            disabled={isConnecting}
            className="inline-flex h-11 min-w-[180px] items-center justify-center gap-2 rounded-lg bg-indigo-500 px-5 text-sm font-semibold text-white transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:bg-white/[0.08] disabled:text-white/35"
          >
            {status === 'connecting' ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : isLive ? (
              <PhoneOff className="h-4 w-4" />
            ) : (
              <Mic className="h-4 w-4" />
            )}
            {status === 'connecting' ? 'Opening mic...' : isLive ? 'End Call' : 'Start Call'}
          </button>

          {message && (
            <p className={`text-sm ${status === 'error' ? 'text-rose-300' : 'text-white/45'}`}>
              {message}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
