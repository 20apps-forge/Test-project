import { useEffect } from 'react';
import { X } from 'lucide-react';
import {
  VID_OXO_01_PAGE_CONFIG,
  type VidOxo01PageConfig,
} from './page.config';

export interface VidOxoEntryPopupProps {
  isOpen: boolean;
  onAccept: () => void;
  onIgnore: () => void;
  config?: VidOxo01PageConfig['entryPopup'];
  theme?: VidOxo01PageConfig['theme'];
  closeOnBackdropClick?: boolean;
  backdropBlur?: boolean;
  showCloseIcon?: boolean;
  showIgnoreButton?: boolean;
  allowEscapeClose?: boolean;
}

export function VidOxoEntryPopup({
  isOpen,
  onAccept,
  onIgnore,
  config = VID_OXO_01_PAGE_CONFIG.entryPopup,
  theme = VID_OXO_01_PAGE_CONFIG.theme,
  closeOnBackdropClick = false,
  backdropBlur = false,
  showCloseIcon = true,
  showIgnoreButton = true,
  allowEscapeClose = true,
}: VidOxoEntryPopupProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (allowEscapeClose) {
          onIgnore();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isOpen, allowEscapeClose, onIgnore]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="vidoxo-entry-popup-logo"
      onClick={(event) => {
        if (closeOnBackdropClick && event.target === event.currentTarget) {
          onIgnore();
        }
      }}
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/60 ${
        backdropBlur ? 'backdrop-blur-[2px] ' : ''
      }p-4`}
    >
      <div
        className="relative w-full max-w-[520px] px-6 py-8 sm:px-[30px] sm:py-[40px] rounded-[16px] shadow-[0_12px_36px_rgba(0,0,0,0.55)] border border-white/10 text-center box-border"
        style={{ backgroundColor: theme.headerBg, color: theme.textColor }}
      >
        {showCloseIcon && (
          <button
            type="button"
            onClick={onIgnore}
            aria-label={config.closeAriaLabel || 'Close notice'}
            className="absolute top-3 right-3 w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/10 transition-colors cursor-pointer border-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff9900]"
            style={{ color: theme.mutedTextColor }}
          >
            <X className="w-4 h-4" />
          </button>
        )}

        <div
          className="inline-block px-[20px] py-[8px] rounded-[8px] mb-[22px] border border-white/10"
          style={{ backgroundColor: theme.topBarBg }}
        >
          <h2
            id="vidoxo-entry-popup-logo"
            className="text-[28px] font-extrabold tracking-[-0.5px] m-0 leading-none"
            style={{ color: theme.accentColor }}
          >
            {config.brandTitle}
          </h2>
        </div>

        <p
          className="text-[16px] sm:text-[18px] leading-[1.55] mb-[28px] px-2 sm:px-[15px]"
          style={{ color: theme.textColor }}
        >
          {config.message}
        </p>

        <div className="flex justify-center gap-[15px]">
          <button
            type="button"
            onClick={onAccept}
            className="px-[34px] py-[12px] text-[15px] font-bold border-0 rounded-[8px] cursor-pointer transition-opacity hover:opacity-90"
            style={{
              backgroundColor: theme.accentColor,
              color: theme.accentTextColor,
            }}
          >
            {config.acceptLabel}
          </button>
          {showIgnoreButton && (
            <button
              type="button"
              onClick={onIgnore}
              className="px-[34px] py-[12px] text-[15px] font-bold border border-white/15 rounded-[8px] cursor-pointer transition-opacity hover:opacity-90"
              style={{
                backgroundColor: theme.searchBg,
                color: theme.textColor,
              }}
            >
              {config.ignoreLabel}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
