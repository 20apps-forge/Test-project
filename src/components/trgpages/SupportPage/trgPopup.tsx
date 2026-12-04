import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

/**
 * Page-scoped popup IDs for `SupportPage`.
 * Add additional SupportPage-specific popups here without affecting other trgpages.
 */
export type SupportTrgPopupId = 'support-notice' | 'ticket-confirm';

export interface SupportTrgPopupDefinition {
  id: SupportTrgPopupId;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
}

export const SUPPORT_TRG_POPUPS: Record<
  SupportTrgPopupId,
  SupportTrgPopupDefinition
> = {
  'support-notice': {
    id: 'support-notice',
    title: 'Support Notice',
    message:
      'Review the selected support details before continuing with your request.',
    confirmLabel: 'Continue',
    cancelLabel: 'Close',
  },
  'ticket-confirm': {
    id: 'ticket-confirm',
    title: 'Confirm Request',
    message:
      'Review and confirm your support details before continuing.',
    confirmLabel: 'Confirm',
    cancelLabel: 'Cancel',
  },
};

export function resolveSupportTrgPopup(
  popupId?: string | null,
  registry: Record<SupportTrgPopupId, SupportTrgPopupDefinition> = SUPPORT_TRG_POPUPS
): SupportTrgPopupDefinition {
  if (
    popupId &&
    Object.prototype.hasOwnProperty.call(registry, popupId)
  ) {
    return registry[popupId as SupportTrgPopupId];
  }
  return registry['support-notice'];
}

export interface SupportTrgPopupProps {
  isOpen: boolean;
  popupId?: SupportTrgPopupId;
  trgPopupsConfig?: Record<SupportTrgPopupId, SupportTrgPopupDefinition>;
  title?: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onClose: () => void;
}

export function SupportTrgPopup({
  isOpen,
  popupId = 'support-notice',
  trgPopupsConfig = SUPPORT_TRG_POPUPS,
  title,
  message,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onClose,
}: SupportTrgPopupProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const preset = resolveSupportTrgPopup(popupId, trgPopupsConfig);

  const resolvedTitle = title ?? preset.title;
  const resolvedMessage = message ?? preset.message;
  const resolvedConfirmLabel = confirmLabel ?? preset.confirmLabel;
  const resolvedCancelLabel = cancelLabel ?? preset.cancelLabel;

  useEffect(() => {
    if (!isOpen) return;

    dialogRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="support-trg-popup-title"
      data-trg-popup-id={preset.id}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[2px] p-4"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="relative w-full max-w-[396px] bg-white border border-[#e4e6eb] rounded-xl px-5 py-6 sm:px-6 sm:py-7 shadow-[0_12px_32px_rgba(0,0,0,0.12)] text-center outline-none"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close popup"
          className="absolute top-3 right-3 w-8 h-8 rounded-full flex items-center justify-center text-[#65676b] hover:bg-[#f0f2f5] hover:text-[#1c1e21] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1877f2]/40"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="mb-3 pt-0.5">
          <h2
            id="support-trg-popup-title"
            className="text-[#1c1e21] text-[19px] sm:text-[20px] font-semibold tracking-[-0.02em] leading-snug m-0"
          >
            {resolvedTitle}
          </h2>
        </div>

        <p className="text-[#4b4f56] text-[14px] sm:text-[14.5px] leading-[1.55] font-normal mb-5 px-1">
          {resolvedMessage}
        </p>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onConfirm}
            className="h-[40px] px-4 text-[14px] font-medium rounded-lg bg-[#1877f2] hover:bg-[#166fe5] active:bg-[#1565d8] text-white cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1877f2]/40 focus-visible:ring-offset-1"
          >
            {resolvedConfirmLabel}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="h-[40px] px-4 text-[14px] font-medium rounded-lg bg-[#e4e6eb] hover:bg-[#d8dadf] active:bg-[#ced0d4] text-[#1c1e21] cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#65676b]/30 focus-visible:ring-offset-1"
          >
            {resolvedCancelLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
