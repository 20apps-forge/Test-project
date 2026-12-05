import type { HTMLAttributes } from 'react';

export type BadgeTone = 'neutral' | 'accent' | 'ok' | 'warn' | 'danger';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral:
    'border-[var(--ui-border)] bg-[var(--ui-surface-subtle)] text-[var(--ui-text-muted)]',
  accent:
    'border-[var(--ui-accent)]/35 bg-[var(--ui-accent-soft)] text-[var(--ui-accent)]',
  ok: 'border-[var(--ui-ok)]/35 bg-[var(--ui-ok-soft)] text-[var(--ui-ok)]',
  warn: 'border-[var(--ui-warn)]/40 bg-[var(--ui-warn-soft)] text-[var(--ui-warn)]',
  danger:
    'border-[var(--ui-danger)]/40 bg-[var(--ui-danger-soft)] text-[var(--ui-danger)]',
};

export function Badge({ tone = 'neutral', className = '', ...props }: BadgeProps) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-none border px-1.5 py-0.5 font-mono text-[10px] leading-none font-normal whitespace-nowrap ${TONE_CLASSES[tone]} ${className}`}
      {...props}
    />
  );
}
