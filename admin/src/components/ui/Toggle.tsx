export interface ToggleProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label?: string;
  disabled?: boolean;
  ariaLabel?: string;
}

export function Toggle({
  checked,
  onChange,
  label,
  disabled = false,
  ariaLabel,
}: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel || label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="inline-flex cursor-pointer items-center gap-2 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
    >
      <span
        className={`relative inline-flex h-5 w-9 shrink-0 items-center border transition-colors ${
          checked
            ? 'border-[var(--ui-accent)] bg-[var(--ui-accent)]'
            : 'border-[var(--ui-border)] bg-[var(--ui-surface-subtle)]'
        }`}
      >
        <span
          className={`inline-block h-3.5 w-3.5 bg-white transition-transform ${
            checked ? 'translate-x-[17px]' : 'translate-x-[2px]'
          }`}
        />
      </span>
      <span className="text-xs text-[var(--ui-text-muted)]">
        {label ?? (checked ? 'On' : 'Off')}
      </span>
    </button>
  );
}
