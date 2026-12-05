import { AlertCircle, CheckCircle2, X } from 'lucide-react';

export interface ToastProps {
  type: 'ok' | 'error';
  message: string;
  onDismiss: () => void;
}

export function Toast({ type, message, onDismiss }: ToastProps) {
  const isOk = type === 'ok';
  return (
    <div
      role="alert"
      aria-live={isOk ? 'polite' : 'assertive'}
      className={`fixed right-4 bottom-4 z-50 flex max-w-[calc(100vw-2rem)] items-start gap-2.5 rounded-none border px-3 py-2.5 text-xs sm:max-w-md ${
        isOk
          ? 'border-[var(--ui-ok)]/45 bg-[var(--ui-ok-soft)] text-[var(--ui-ok)]'
          : 'border-[var(--ui-danger)]/50 bg-[var(--ui-danger-soft)] text-[var(--ui-danger)]'
      }`}
    >
      {isOk ? (
        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
      ) : (
        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
      )}
      <span className="min-w-0 flex-1 break-words leading-snug">{message}</span>
      <button
        type="button"
        aria-label="Dismiss"
        onClick={onDismiss}
        className="shrink-0 cursor-pointer p-0.5 opacity-75 transition-opacity hover:opacity-100"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
