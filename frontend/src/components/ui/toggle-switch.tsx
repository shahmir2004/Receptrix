import { cn } from '@/lib/utils';

interface ToggleSwitchProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  disabled?: boolean;
}

/** 44×26 track on mobile for the tap-target minimum, 40×23 from md as designed. */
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
        'flex h-[26px] w-11 shrink-0 items-center rounded-full p-[3px] transition-colors duration-[180ms] md:h-[23px] md:w-10',
        checked ? 'bg-accent' : 'bg-border',
        checked ? 'justify-end' : 'justify-start',
        disabled ? 'cursor-not-allowed opacity-55' : 'cursor-pointer'
      )}
    >
      <span className="block size-5 rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,.3)] md:size-[17px]" />
    </button>
  );
}
