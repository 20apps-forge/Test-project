import { AlertTriangle } from 'lucide-react';
import { Button } from './ui';

interface ConfirmBarProps {
  message: string;
  confirmLabel?: string;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmBar({
  message,
  confirmLabel = 'Confirm',
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmBarProps) {
  return (
    <div
      role="alertdialog"
      aria-label="Confirmation"
      className="flex flex-wrap items-center justify-between gap-2.5 rounded-none border border-[var(--ui-warn)]/45 bg-[var(--ui-warn-soft)] px-3 py-2 text-xs text-[var(--ui-warn)]"
    >
      <div className="flex min-w-0 flex-1 items-center gap-2 font-medium">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
        <span className="min-w-0 break-words">{message}</span>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <Button variant="secondary" size="xs" disabled={busy} onClick={onCancel}>
          Cancel
        </Button>
        <Button
          variant="danger"
          size="xs"
          disabled={busy}
          onClick={onConfirm}
          className="border-[var(--ui-danger)] bg-[var(--ui-danger)] text-white hover:bg-[var(--ui-danger)]/90"
        >
          {busy ? 'Working...' : confirmLabel}
        </Button>
      </div>
    </div>
  );
}
