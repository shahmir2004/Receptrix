import { cn } from '@/lib/utils';

interface ToggleSwitchProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  disabled?: boolean;
}

/** v2 track: 48×29 with a 23px knob, one size at every width. */
export function ToggleSwitch({ checked, onChange, label, disabled }: ToggleSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'flex h-[29px] w-12 shrink-0 items-center rounded-full p-[3px]',
        'transition-colors duration-[280ms] ease-[cubic-bezier(.4,0,.2,1)]',
        checked ? 'bg-accent' : 'bg-border',
        checked ? 'justify-end' : 'justify-start',
        disabled ? 'cursor-not-allowed opacity-55' : 'cursor-pointer'
      )}
    >
      <span className="block size-[23px] rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,.3)]" />
    </button>
  );
}
