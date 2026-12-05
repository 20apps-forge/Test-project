import type { HTMLAttributes, ReactNode } from 'react';

export function Card({ className = '', ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`min-w-0 rounded-none border border-[var(--ui-border)] bg-[var(--ui-surface)] ${className}`}
      {...props}
    />
  );
}

export interface CardHeaderProps {
  title: ReactNode;
  trailing?: ReactNode;
  className?: string;
}

export function CardHeader({ title, trailing, className = '' }: CardHeaderProps) {
  return (
    <div
      className={`flex min-w-0 items-center justify-between gap-2 border-b border-[var(--ui-border)] bg-[var(--ui-surface-subtle)]/55 px-3 py-2 ${className}`}
    >
      <div className="min-w-0 truncate text-xs font-medium text-[var(--ui-text)]">{title}</div>
      {trailing && <div className="shrink-0">{trailing}</div>}
    </div>
  );
}

export function CardBody({ className = '', ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={`min-w-0 p-3 ${className}`} {...props} />;
}
