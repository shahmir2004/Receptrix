import { useCallback, useEffect, useRef, useState } from 'react';
import { getErrorMessage, publicRequest } from '@/lib/api';

export type WebCallStatus = 'idle' | 'connecting' | 'live' | 'ending' | 'error';

export interface TranscriptLine {
  role: string;
  text: string;
}

interface VapiInstance {
  on(event: string, callback: (...args: any[]) => void): void;
  start(assistantId: string, assistantOverrides?: Record<string, unknown>): Promise<void> | void;
  stop(): void;
}

type VapiConstructor = new (
  publicKey: string,
  apiBaseUrl?: string,
  dailyCallConfig?: { avoidEval?: boolean; alwaysIncludeMicInPermissionPrompt?: boolean },
  dailyCallObject?: { audioSource?: boolean; startAudioOff?: boolean }
) => VapiInstance;

type VapiModule = {
  default?: VapiConstructor | { default?: VapiConstructor };
  'module.exports'?: { default?: VapiConstructor };
};

interface WebCallConfig {
  public_key: string;
  assistant_id: string;
  business_id: string;
  assistant_overrides: Record<string, unknown>;
}

interface UseVapiWebCallOptions {
  onCallEnd?: () => void;
  /** Keep only the last N transcript lines; omit for an unbounded transcript. */
  transcriptLimit?: number;
  /** Fail before starting if the web-call config targets a different business. */
  expectedBusinessId?: string;
}

function resolveVapiConstructor(module: VapiModule): VapiConstructor {
  if (typeof module.default === 'function') {
    return module.default;
  }

  if (module.default && typeof module.default === 'object' && typeof module.default.default === 'function') {
    return module.default.default;
  }

  if (typeof module['module.exports']?.default === 'function') {
    return module['module.exports'].default;
  }

  throw new Error('Vapi web SDK did not expose a constructor.');
}

export function useVapiWebCall(options: UseVapiWebCallOptions = {}) {
  const vapiRef = useRef<VapiInstance | null>(null);
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const [status, setStatus] = useState<WebCallStatus>('idle');
  const [message, setMessage] = useState('');
  const [assistantSpeaking, setAssistantSpeaking] = useState(false);
  const [volume, setVolume] = useState(0);
  const [transcript, setTranscript] = useState<TranscriptLine[]>([]);

  useEffect(() => {
    return () => {
      vapiRef.current?.stop();
      vapiRef.current = null;
    };
  }, []);

  const start = useCallback(async () => {
    if (!window.isSecureContext) {
      setStatus('error');
      setMessage('Live demo requires a secure (HTTPS) connection. Open this page over HTTPS on your phone.');
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus('error');
      setMessage('This browser does not support microphone access. Try Safari or Chrome (not an in-app browser).');
      return;
    }

    let micPromise: Promise<MediaStream>;
    try {
      micPromise = navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
      console.error('Vapi web call: getUserMedia threw synchronously', err);
      setStatus('error');
      setMessage('Unable to request microphone access on this device.');
      return;
    }

    setStatus('connecting');
    setMessage('Allow microphone access to start the live call.');
    setTranscript([]);

    function attachVapiEvents(vapi: VapiInstance) {
      vapi.on('call-start-progress', (event: Record<string, unknown>) => {
        if (event.status !== 'started' || typeof event.stage !== 'string') return;
        if (event.stage === 'web-call-creation') setMessage('Creating a secure demo room...');
        if (event.stage === 'daily-call-object-creation') setMessage('Preparing browser audio...');
        if (event.stage === 'daily-call-join') setMessage('Joining the live voice room...');
      });

      vapi.on('call-start', () => {
        setStatus('live');
        setMessage('Live call is connected.');
      });

      vapi.on('call-end', () => {
        setStatus('idle');
        setAssistantSpeaking(false);
        setVolume(0);
        setMessage('Call ended.');
        vapiRef.current = null;
        optionsRef.current.onCallEnd?.();
      });

      vapi.on('speech-start', () => setAssistantSpeaking(true));
      vapi.on('speech-end', () => setAssistantSpeaking(false));
      vapi.on('volume-level', (level: number) => setVolume(Math.max(0, Math.min(1, level || 0))));

      vapi.on('message', (event: Record<string, unknown>) => {
        if (event.type !== 'transcript' || event.transcriptType !== 'final' || typeof event.transcript !== 'string') {
          return;
        }
        const role = typeof event.role === 'string' ? event.role : 'assistant';
        const text = event.transcript.trim();
        if (!text) return;
        setTranscript((current) => {
          const next = [...current, { role, text }];
          const limit = optionsRef.current.transcriptLimit;
          return limit && next.length > limit ? next.slice(-limit) : next;
        });
      });

      vapi.on('error', (error: unknown) => {
        console.error('Vapi web call error', error);
        setStatus('error');
        setAssistantSpeaking(false);
        setMessage('Unable to start the web call. Check microphone permission and Vapi demo settings.');
        vapiRef.current = null;
      });
    }

    let vapi: VapiInstance | null = null;

    try {
      let micStream: MediaStream;
      try {
        micStream = await micPromise;
      } catch (err) {
        console.error('Vapi web call: microphone permission denied', err);
        const name = err instanceof Error ? err.name : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          throw new Error('Microphone permission was blocked. Enable mic access for this site in your browser settings, then reload.');
        }
        if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
          throw new Error('No microphone was found on this device.');
        }
        if (name === 'NotReadableError' || name === 'TrackStartError') {
          throw new Error('Another app is using the microphone. Close it and try again.');
        }
        throw new Error(`Microphone permission is required to start the live call${name ? ` (${name})` : ''}.`);
      }
      micStream.getTracks().forEach((track) => track.stop());

      const { response, data } = await publicRequest<WebCallConfig>('/demo/web-call-config', { method: 'GET' });
      if (!response.ok) {
        throw new Error(getErrorMessage(data as unknown as Record<string, unknown>, 'Demo voice is not configured yet.'));
      }

      const expectedBusinessId = optionsRef.current.expectedBusinessId;
      if (expectedBusinessId && data.business_id !== expectedBusinessId) {
        throw new Error('Demo call configuration targets a different business. Check VAPI_DEMO_BUSINESS_ID.');
      }

      const Vapi = resolveVapiConstructor(await import('@vapi-ai/web') as VapiModule);
      vapi = new Vapi(data.public_key, undefined, { alwaysIncludeMicInPermissionPrompt: true });
      attachVapiEvents(vapi);
      vapiRef.current = vapi;

      await vapi.start(data.assistant_id, data.assistant_overrides);
    } catch (error) {
      vapi?.stop();
      vapiRef.current?.stop();
      vapiRef.current = null;
      setStatus('error');
      setMessage(error instanceof Error ? error.message : 'Unable to start the web call.');
    }
  }, []);

  const stop = useCallback(() => {
    setStatus('ending');
    vapiRef.current?.stop();
  }, []);

  return { status, message, transcript, volume, assistantSpeaking, start, stop };
}
