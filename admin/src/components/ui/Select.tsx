import type { SelectHTMLAttributes } from 'react';

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  compact?: boolean;
  autoWidth?: boolean;
}

export function Select({
  compact = false,
  autoWidth = false,
  className = '',
  ...props
}: SelectProps) {
  return (
    <select
      className={`${
        autoWidth ? 'w-auto' : 'w-full'
      } min-w-0 rounded-none border border-[var(--ui-border)] bg-[var(--ui-surface)] text-xs text-[var(--ui-text)] focus:border-[var(--ui-accent)] focus:outline-none disabled:opacity-60 ${
        compact ? 'h-7 px-2' : 'h-8 px-2.5'
      } ${className}`}
      {...props}
    />
  );
}
