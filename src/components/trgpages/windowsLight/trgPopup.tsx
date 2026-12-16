import { useEffect, useRef } from 'react';
import { GLOBAL_ASSET_REGISTRY } from '../../../globalAsset';
import {
  WINDOWS_LIGHT_PAGE_CONFIG,
  type WindowsLightPageConfig,
} from './page.config';

const WINDOWS_LIGHT_PHOTOS = GLOBAL_ASSET_REGISTRY.trgpages.windowsLight.photos;

export type WindowsLightTrgPopupId = 'top-banner-popup' | 'main-dialog-popup';

export interface WindowsLightTrgPopupMeta {
  id: WindowsLightTrgPopupId;
  label: string;
}

export const WINDOWS_LIGHT_TRG_POPUPS: Record<
  WindowsLightTrgPopupId,
  WindowsLightTrgPopupMeta
> = {
  'top-banner-popup': {
    id: 'top-banner-popup',
    label: 'Top Blue Banner Popup',
  },
  'main-dialog-popup': {
    id: 'main-dialog-popup',
    label: 'Primary White Dialog Popup',
  },
};

export interface TopBannerTrgPopupProps {
  isOpen: boolean;
  onClose?: () => void;
  showCloseIcon?: boolean;
  config?: WindowsLightPageConfig['topBannerPopup'];
}

/**
 * TrgPopup #1: Compact top blue accent banner aligned cleanly above the primary modal.
 */
export function TopBannerTrgPopup({
  isOpen,
  onClose,
  showCloseIcon = true,
  config = WINDOWS_LIGHT_PAGE_CONFIG.topBannerPopup,
}: TopBannerTrgPopupProps) {
  if (!isOpen) return null;

  return (
    <section
      aria-label="Top mockup banner popup"
      data-trg-popup-id="top-banner-popup"
      className="relative w-full bg-[#1a73e8] text-white text-left px-4 py-3 sm:px-4.5 sm:py-3.5 rounded-[4px] border border-[#155ec2]"
    >
      <div className="flex items-start justify-between gap-2 mb-1.5">
        <div className="flex items-center gap-2 min-w-0">
          <img
            src={WINDOWS_LIGHT_PHOTOS.icon}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            data-global-asset="icon"
            className="w-3.5 h-3.5 object-contain flex-shrink-0"
          />
          <h2 className="text-[13px] sm:text-[13.5px] font-medium leading-snug tracking-[-0.01em] text-white">
            {config.title}
          </h2>
        </div>
        {onClose && showCloseIcon && (
          <button
            type="button"
            onClick={onClose}
            aria-label={config.closeAriaLabel}
            className="w-6 h-6 -mt-0.5 -mr-1 rounded-[4px] flex-shrink-0 flex items-center justify-center text-white/80 hover:text-white hover:bg-white/15 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
          >
            <img
              src={WINDOWS_LIGHT_PHOTOS.closeIcon}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              data-global-asset="closeIcon"
              className="w-3.5 h-3.5 object-contain invert"
            />
          </button>
        )}
      </div>
      <p className="text-[12px] leading-[1.5] text-white/95 mb-1">
        {config.paragraph1}
      </p>
      <p className="text-[12px] leading-[1.5] text-white/85">
        {config.paragraph2}
      </p>
    </section>
  );
}

export interface MainDialogTrgPopupProps {
  isOpen: boolean;
  overlapBanner?: boolean;
  actionFeedback: string | null;
  showCloseIcon?: boolean;
  showIgnoreButton?: boolean;
  allowEscapeClose?: boolean;
  onDeny: () => void;
  onAllow: () => void;
  onClose: () => void;
  config?: WindowsLightPageConfig['mainDialogPopup'];
}

/**
 * TrgPopup #2: Compact primary white dialog modal with icons & logo loaded from globalAsset.
 */
export function MainDialogTrgPopup({
  isOpen,
  actionFeedback,
  showCloseIcon = true,
  showIgnoreButton = true,
  allowEscapeClose = true,
  onDeny,
  onAllow,
  onClose,
  config = WINDOWS_LIGHT_PAGE_CONFIG.mainDialogPopup,
}: MainDialogTrgPopupProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    dialogRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (allowEscapeClose) {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isOpen, allowEscapeClose, onClose]);

  if (!isOpen) return null;

  return (
    <div
      ref={dialogRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="false"
      aria-labelledby="demodesk-main-dialog-title"
      data-trg-popup-id="main-dialog-popup"
      className="w-full bg-white rounded-[4px] border border-[#dadce0] overflow-hidden flex flex-col outline-none"
    >
      <div className="px-4 py-2.5 flex items-center justify-between gap-2 border-b border-[#e8eaed] bg-[#fafafa]">
        <div className="flex items-center gap-2 min-w-0">
          <img
            src={WINDOWS_LIGHT_PHOTOS.icon}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            data-global-asset="icon"
            className="w-3.5 h-3.5 object-contain flex-shrink-0"
          />
          <span
            id="demodesk-main-dialog-title"
            className="text-[13px] sm:text-[13.5px] font-medium text-[#202124] truncate"
          >
            {config.headerTitle}
          </span>
        </div>
        {showCloseIcon && (
          <button
            type="button"
            onClick={onClose}
            aria-label={config.closeAriaLabel}
            className="w-6 h-6 -mr-1 rounded-[4px] flex-shrink-0 flex items-center justify-center text-[#5f6368] hover:bg-[#e8eaed] hover:text-[#202124] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0078d4]/40"
          >
            <img
              src={WINDOWS_LIGHT_PHOTOS.closeIcon}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              data-global-asset="closeIcon"
              className="w-3.5 h-3.5 object-contain opacity-70"
            />
          </button>
        )}
      </div>

      <div className="px-4 py-4 sm:px-5 sm:py-5 text-center flex flex-col items-center">
        <p className="text-[#202124] text-[13.5px] sm:text-[14px] font-medium mb-3.5">
          {config.headline}
        </p>

        <div className="flex items-center justify-center gap-2.5 mb-3.5">
          <div
            aria-hidden="true"
            className="w-11 h-11 sm:w-12 sm:h-12 border border-[#dadce0] bg-[#f8f9fa] rounded-[4px] flex items-center justify-center text-[#3c4043]"
          >
            <img
              src={WINDOWS_LIGHT_PHOTOS.deviceIcon}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              data-global-asset="deviceIcon"
              className="w-[18px] h-[18px] sm:w-5 sm:h-5 object-contain"
            />
          </div>
          <div
            aria-hidden="true"
            className="w-11 h-11 sm:w-12 sm:h-12 border border-[#dadce0] bg-[#f8f9fa] rounded-[4px] flex items-center justify-center text-[#3c4043]"
          >
            <img
              src={WINDOWS_LIGHT_PHOTOS.shieldIcon}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              data-global-asset="shieldIcon"
              className="w-[18px] h-[18px] sm:w-5 sm:h-5 object-contain"
            />
          </div>
          <div
            aria-hidden="true"
            className="w-11 h-11 sm:w-12 sm:h-12 border border-[#dadce0] bg-[#f8f9fa] rounded-[4px] flex items-center justify-center text-[#3c4043]"
          >
            <img
              src={WINDOWS_LIGHT_PHOTOS.lockIcon}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              data-global-asset="lockIcon"
              className="w-[18px] h-[18px] sm:w-5 sm:h-5 object-contain"
            />
          </div>
        </div>

        <p className="text-[#202124] text-[13px] font-medium mb-1">
          {config.subHeadline}
        </p>

        <p className="text-[12px] sm:text-[12.5px] text-[#5f6368] leading-[1.5] max-w-[380px]">
          {config.bodyText}
        </p>

        {actionFeedback && (
          <p
            role="status"
            className="mt-3 px-3 py-1.5 rounded-[4px] bg-[#eff6ff] border border-[#bfdbfe] text-[#1d4ed8] text-[12px] font-normal"
          >
            {actionFeedback}
          </p>
        )}
      </div>

      <div className="px-4 py-2.5 bg-[#f8f9fa] border-t border-[#e8eaed] flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-medium text-[12.5px] text-[#5f6368] whitespace-nowrap shrink-0">
          <img
            src={WINDOWS_LIGHT_PHOTOS.logo}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            data-global-asset="logo"
            className="w-3.5 h-3.5 object-contain flex-shrink-0"
          />
          <span>{config.footerBrand}</span>
        </div>

        <div className="flex items-center gap-2 ml-auto shrink-0">
          {showIgnoreButton && (
            <button
              type="button"
              onClick={onDeny}
              className="h-[32px] px-3.5 sm:px-4 rounded-[4px] bg-[#e4e6eb] hover:bg-[#d8dadf] text-[#202124] text-[12.5px] font-medium whitespace-nowrap cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5f6368]/30"
            >
              {config.denyLabel}
            </button>
          )}
          <button
            type="button"
            onClick={onAllow}
            className="h-[32px] px-3.5 sm:px-4 rounded-[4px] bg-[#0078d4] hover:bg-[#006cbd] text-white text-[12.5px] font-medium whitespace-nowrap cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0078d4]/40"
          >
            {config.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
