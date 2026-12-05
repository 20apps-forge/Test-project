import type { HTMLAttributes, TableHTMLAttributes, TdHTMLAttributes, ThHTMLAttributes } from 'react';

export function TableWrap({ className = '', ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`min-w-0 overflow-x-auto rounded-none border border-[var(--ui-border)] bg-[var(--ui-surface)] ${className}`}
      {...props}
    />
  );
}

export function Table({ className = '', ...props }: TableHTMLAttributes<HTMLTableElement>) {
  return <table className={`w-full border-collapse text-left text-xs ${className}`} {...props} />;
}

export function Th({ className = '', ...props }: ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      className={`border-b border-[var(--ui-border)] bg-[var(--ui-surface-subtle)] px-2.5 py-2 text-[11px] font-medium tracking-wide text-[var(--ui-text-muted)] uppercase whitespace-nowrap ${className}`}
      {...props}
    />
  );
}

export function Td({ className = '', ...props }: TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td
      className={`border-b border-[var(--ui-border)] px-2.5 py-1.5 align-middle text-[var(--ui-text)] ${className}`}
      {...props}
    />
  );
}

export function TableEmptyRow({ colSpan, message }: { colSpan: number; message: string }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-3 py-5 text-center text-xs text-[var(--ui-text-muted)]">
        {message}
      </td>
    </tr>
  );
}
