import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/lib/theme';
import { cn } from '@/lib/utils';

/**
 * v2 icon button: 46×46 on mobile, 42×42 from md, radius 14–16 with the small
 * elevation tier. Used in the landing nav, dashboard header and auth header.
 * Shows ☾ in light mode and ☀ in dark.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, toggleTheme } = useTheme();
  const nextTheme = resolvedTheme === 'dark' ? 'light' : 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${nextTheme} theme`}
      title={`Switch to ${nextTheme} theme`}
      className={cn(
        'inline-flex size-[46px] items-center justify-center rounded-control border border-border',
        'bg-surface text-ink shadow-card transition-colors hover:bg-surface2',
        'focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-primary-soft focus-visible:outline-none',
        'md:size-[42px] md:rounded-chip',
        className
      )}
    >
      {resolvedTheme === 'dark' ? <Sun className="size-[17px]" /> : <Moon className="size-[17px]" />}
    </button>
  );
}
