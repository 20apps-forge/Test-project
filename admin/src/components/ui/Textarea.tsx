import type { TextareaHTMLAttributes } from 'react';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean;
}

export function Textarea({ invalid = false, className = '', ...props }: TextareaProps) {
  return (
    <textarea
      className={`w-full min-w-0 resize-y rounded-none border bg-[var(--ui-surface)] px-2.5 py-2 text-xs leading-relaxed text-[var(--ui-text)] placeholder:text-[var(--ui-text-muted)]/75 focus:outline-none disabled:opacity-60 ${
        invalid
          ? 'border-[var(--ui-danger)]'
          : 'border-[var(--ui-border)] focus:border-[var(--ui-accent)]'
      } ${className}`}
      {...props}
    />
  );
}
