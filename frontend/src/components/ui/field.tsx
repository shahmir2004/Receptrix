import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * Form field primitives for the dental theme. v2 raises inputs to 54px on
 * mobile; they settle to 46px and the 13.5px desktop spec at md.
 */

export function Field({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('flex flex-col', className)}>{children}</div>;
}

export function FieldLabel({ className, ...props }: ComponentProps<'label'>) {
  return (
    <label
      className={cn('mb-[7px] block text-field-label text-ink3', className)}
      {...props}
    />
  );
}

export function FieldHint({ className, ...props }: ComponentProps<'p'>) {
  return <p className={cn('mt-2 text-[11.5px] leading-[1.5] text-ink3', className)} {...props} />;
}

const controlClasses =
  'w-full rounded-field border border-border bg-surface2 text-ink outline-none ' +
  'transition-[border-color,box-shadow] duration-150 ' +
  'placeholder:font-normal placeholder:text-ink3 ' +
  'focus:border-primary focus:shadow-[0_0_0_3px_var(--primary-soft)] ' +
  'disabled:cursor-not-allowed disabled:opacity-55';

export function TextInput({ className, ...props }: ComponentProps<'input'>) {
  return (
    <input
      className={cn(
        controlClasses,
        'min-h-[54px] px-[15px] py-[13px] text-[14px] font-medium md:min-h-[46px] md:py-3 md:text-field',
        className
      )}
      {...props}
    />
  );
}

export function SelectInput({ className, children, ...props }: ComponentProps<'select'>) {
  return (
    <select
      className={cn(
        controlClasses,
        'min-h-[54px] cursor-pointer px-[13px] py-[13px] text-[14px] font-medium md:min-h-[46px] md:py-3 md:text-field',
        className
      )}
      {...props}
    >
      {children}
    </select>
  );
}
