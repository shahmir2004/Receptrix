import { useEffect, useState } from 'react';
import { Loader2, Mic, Square } from 'lucide-react';
import { useVapiWebCall } from '@/hooks/use-vapi-web-call';
import { PulseDot } from '@/components/ui/pulse-dot';
import { cn } from '@/lib/utils';
import { SectionHeading } from './SectionHeading';

/** Matches the seeded demo business in supabase/migrations/019_demo_dental_business.sql. */
const DEMO_PRACTICE = 'Bright Smile Dental';

/** Staggered delays from the design, so the bars never move in lockstep. */
const WAVE_DELAYS = [0, 0.12, 0.24, 0.36, 0.48, 0.6, 0.72, 0.84, 0.96, 0.3, 0.54, 0.66];

function formatTimer(secs: number) {
  const mm = String(Math.floor(secs / 60)).padStart(2, '0');
  const ss = String(secs % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export default function LiveDemo() {
  const { status, message, transcript, volume, start, stop } = useVapiWebCall({
    transcriptLimit: 6,
  });
  const [secs, setSecs] = useState(0);

  const isLive = status === 'live';
  const isBusy = status === 'connecting' || status === 'ending';

  useEffect(() => {
    if (!isLive) return;
    const id = setInterval(() => setSecs((prev) => prev + 1), 1000);
    return () => clearInterval(id);
  }, [isLive]);

  // Reset the clock as a new call starts rather than when the last one ends,
  // so the final duration stays on screen after hanging up.
  function handleStart() {
    setSecs(0);
    start();
  }

  const statusLabel =
    status === 'connecting'
      ? 'Connecting…'
      : status === 'live'
        ? 'Live call'
        : status === 'ending'
          ? 'Ending…'
          : status === 'error'
            ? "Couldn't connect"
            : 'Ready';

  const statusColor = isLive
    ? 'var(--accent)'
    : isBusy
      ? 'var(--gold)'
      : status === 'error'
        ? 'var(--warn)'
        : 'var(--ink3)';

  return (
    <section id="demo" className="border-y border-border2 bg-bg2">
      <div className="mx-auto max-w-[1180px] px-5 py-16 md:px-8 wide:py-24">
        <SectionHeading
          className="mb-12"
          eyebrow="Hear it for yourself"
          title="Listen to a call get booked"
          sub={`Press play to talk to the ${DEMO_PRACTICE} front desk in your browser — book a cleaning, ask about hours, or test an emergency.`}
        />

        <div className="mx-auto max-w-[460px]">
          <div className="animate-pop rounded-hero border border-border bg-surface p-[22px] shadow-panel">
            <div className="flex items-center gap-3 border-b border-border2 pb-[18px]">
              <div className="flex size-11 items-center justify-center rounded-chip bg-accent-soft">
                <PulseDot size={10} color={statusColor} pulsing={isLive || isBusy} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[14px] font-bold text-ink">
                  Receptrix · {DEMO_PRACTICE}
                </div>
                <div className="text-[12px] font-medium text-ink3">{statusLabel}</div>
              </div>
              {status !== 'idle' && (
                <div className="font-mono text-[13px] font-semibold text-accent-deep">
                  {formatTimer(secs)}
                </div>
              )}
            </div>

            {isLive && (
              <div
                className="flex h-[38px] items-end gap-1 pb-3.5 pt-4 transition-transform duration-150"
                // The bars keep the design's rxwave motion; caller volume scales the whole band.
                style={{ transform: `scaleY(${0.35 + Math.min(1, volume) * 0.65})`, transformOrigin: 'bottom' }}
                aria-hidden="true"
              >
                {WAVE_DELAYS.map((delay, index) => (
                  <span
                    key={index}
                    className="h-full flex-1 origin-bottom rounded-[3px] bg-[linear-gradient(var(--accent-deep),var(--accent))] animate-rxwave"
                    style={{ animationDelay: `${delay}s` }}
                  />
                ))}
              </div>
            )}

            <div className="flex min-h-[150px] flex-col gap-[9px] pb-1 pt-4">
              {transcript.length === 0 ? (
                <p className="px-2.5 py-6 text-center text-[13.5px] font-medium leading-[1.5] text-ink3">
                  Press <strong className="text-ink2">Start live demo</strong> and ask about booking
                  a cleaning, your office hours, or a call handoff.
                </p>
              ) : (
                transcript.map((line, index) => {
                  const fromReceptrix = line.role !== 'user';
                  return (
                    <div
                      key={`${line.role}-${index}`}
                      className={cn(
                        // v2 bubbles: 18px with a 6px tail corner, each popping
                        // in on its own rather than the list sliding as one.
                        'animate-pop max-w-[84%] border border-border2 px-[13px] py-[9px] text-[13px] font-medium leading-[1.45] [animation-duration:400ms]',
                        fromReceptrix
                          ? 'self-end rounded-[18px_18px_6px_18px] bg-accent-soft text-accent-deep'
                          : 'self-start rounded-[18px_18px_18px_6px] bg-surface2 text-ink2'
                      )}
                    >
                      {line.text}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="mt-[26px] text-center">
            <button
              type="button"
              onClick={isLive ? stop : handleStart}
              disabled={isBusy}
              className={cn(
                'inline-flex h-[56px] min-w-[220px] items-center justify-center gap-2 rounded-button',
                'grad-primary px-7 text-[15px] font-semibold text-white shadow-cta',
                isBusy ? 'cursor-default opacity-60' : 'hover:opacity-90'
              )}
            >
              {status === 'connecting' ? (
                <Loader2 className="size-4 animate-spin" />
              ) : isLive ? (
                <Square className="size-4 fill-current" />
              ) : (
                <Mic className="size-4" />
              )}
              {status === 'connecting'
                ? 'Opening mic…'
                : status === 'ending'
                  ? 'Ending…'
                  : isLive
                    ? 'End demo'
                    : 'Start live demo'}
            </button>

            <p
              className={cn(
                'mt-3.5 text-[12.5px]',
                status === 'error' ? 'font-medium text-warn' : 'text-ink3'
              )}
            >
              {message || `Live call · you talk to the real ${DEMO_PRACTICE} front desk`}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
