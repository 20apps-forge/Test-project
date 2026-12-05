import type { InputHTMLAttributes } from 'react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  compact?: boolean;
  invalid?: boolean;
  autoWidth?: boolean;
}

export function Input({
  compact = false,
  invalid = false,
  autoWidth = false,
  className = '',
  ...props
}: InputProps) {
  return (
    <input
      className={`${
        autoWidth ? 'w-auto' : 'w-full'
      } min-w-0 rounded-none border bg-[var(--ui-surface)] text-xs text-[var(--ui-text)] placeholder:text-[var(--ui-text-muted)]/75 focus:outline-none disabled:opacity-60 ${
        compact ? 'h-7 px-2' : 'h-8 px-2.5'
      } ${
        invalid
          ? 'border-[var(--ui-danger)]'
          : 'border-[var(--ui-border)] focus:border-[var(--ui-accent)]'
      } ${className}`}
      {...props}
    />
  );
}
