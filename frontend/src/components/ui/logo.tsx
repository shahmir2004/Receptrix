import { useId } from 'react';
import { cn } from '@/lib/utils';

/**
 * The Rx mark, recolored teal → blue for the dental identity.
 * Gradient stops #5FE3D3 → #12A9A0 (50%) → #1C6BD8 along x1=5,y1=5 → x2=64,y2=67.
 */
export function LogoMark({ size = 30, className }: { size?: number; className?: string }) {
  // useId() emits characters that are not valid in a url(#…) reference.
  const gradientId = `rx-logo-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 72 72"
      fill="none"
      aria-hidden="true"
      className={cn('shrink-0', className)}
    >
      <defs>
        <linearGradient id={gradientId} x1="5" y1="5" x2="64" y2="67" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#5FE3D3" />
          <stop offset="0.5" stopColor="#12A9A0" />
          <stop offset="1" stopColor="#1C6BD8" />
        </linearGradient>
      </defs>
      <path
        d="M17 54V18c0-5.5 4.5-10 10-10h15c11.6 0 21 9.4 21 21s-9.4 21-21 21H29"
        stroke={`url(#${gradientId})`}
        strokeWidth="8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M33 34l29 25"
        stroke={`url(#${gradientId})`}
        strokeWidth="8"
        strokeLinecap="round"
      />
      <path
        d="M46 18c7.7 3.8 12.6 11.3 12.6 19.6"
        stroke="#7FD8CF"
        strokeWidth="3.5"
        strokeLinecap="round"
        opacity="0.85"
      />
    </svg>
  );
}

interface LogoProps {
  /** Mark size in px — 30 in the landing nav, 28 in the sidebar and auth header. */
  size?: number;
  className?: string;
  wordmarkClassName?: string;
}

/** Mark plus the "Receptrix" wordmark set in DM Sans, as used in nav, sidebar and auth. */
export function Logo({ size = 30, className, wordmarkClassName }: LogoProps) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark size={size} />
      <span className={cn('font-bold text-[20px] tracking-[-0.01em] text-ink', wordmarkClassName)}>
        Receptrix
      </span>
    </span>
  );
}
