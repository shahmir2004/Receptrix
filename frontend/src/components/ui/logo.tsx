import { useId } from 'react';
import { cn } from '@/lib/utils';

/**
 * The Rx mark. Path data is `public/logo-icon.svg` verbatim — it must not be
 * redrawn at this size; an earlier hand-traced copy had the wrong bowl radius
 * and stroke weight. The viewBox is cropped to the ink (`115 68 342 342`)
 * because the original `0 0 512 512` box was sized for a plate this lockup
 * does not use, leaving ~38% dead space around the glyph.
 *
 * Gradient stops #5FE3D3 → #12A9A0 (50%) → #1C6BD8 along x1=132,y1=96 →
 * x2=392,y2=408, shared by all three paths; the accent arc takes it at .85.
 */
export function LogoMark({ size = 30, className }: { size?: number; className?: string }) {
  // useId() emits characters that are not valid in a url(#…) reference.
  const gradientId = `rx-logo-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="115 68 342 342"
      fill="none"
      aria-hidden="true"
      className={cn('shrink-0', className)}
    >
      <defs>
        <linearGradient
          id={gradientId}
          x1="132"
          y1="96"
          x2="392"
          y2="408"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0" stopColor="#5FE3D3" />
          <stop offset="0.5" stopColor="#12A9A0" />
          <stop offset="1" stopColor="#1C6BD8" />
        </linearGradient>
      </defs>
      <path
        d="M150 360V156c0-31 25-56 56-56h80c66 0 120 54 120 120s-54 120-120 120h-68"
        stroke={`url(#${gradientId})`}
        strokeWidth="44"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M238 260l136 118"
        stroke={`url(#${gradientId})`}
        strokeWidth="44"
        strokeLinecap="round"
      />
      <path
        d="M292 142c44 22 72 64 72 112"
        stroke={`url(#${gradientId})`}
        strokeWidth="18"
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
