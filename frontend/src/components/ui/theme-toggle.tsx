import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/lib/theme';
import { cn } from '@/lib/utils';

/**
 * 38×38 (42×42 on mobile) toggle used in the landing nav, dashboard header and
 * auth header. Shows ☾ in light mode and ☀ in dark, matching the design.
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
        'inline-flex size-[42px] items-center justify-center rounded-field border border-border',
        'bg-surface text-ink transition-colors hover:bg-surface2',
        'focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-primary-soft focus-visible:outline-none',
        'md:size-[38px]',
        className
      )}
    >
      {resolvedTheme === 'dark' ? <Sun className="size-[17px]" /> : <Moon className="size-[17px]" />}
    </button>
  );
}
