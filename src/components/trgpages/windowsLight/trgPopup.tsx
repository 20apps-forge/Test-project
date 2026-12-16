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
  tuckedBehindMain?: boolean;
  onClose?: () => void;
  showCloseIcon?: boolean;
  allowEscapeClose?: boolean;
  config?: WindowsLightPageConfig['topBannerPopup'];
}

/**
 * TrgPopup #1: Compact top blue accent banner aligned cleanly above (and optionally tucked behind) the primary modal.
 */
export function TopBannerTrgPopup({
  isOpen,
  tuckedBehindMain = false,
  onClose,
  showCloseIcon = true,
  allowEscapeClose = false,
  config = WINDOWS_LIGHT_PAGE_CONFIG.topBannerPopup,
}: TopBannerTrgPopupProps) {
  useEffect(() => {
    if (!isOpen || !allowEscapeClose || !onClose) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [allowEscapeClose, isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <section
      aria-label="Top mockup banner popup"
      data-trg-popup-id="top-banner-popup"
      className={`relative z-10 bg-[#1a73e8] text-white text-left px-4 sm:px-5 rounded-[10px] border border-[#155ec2] shadow-[0_0_26px_rgba(15,23,42,0.26),0_12px_32px_rgba(15,23,42,0.24)] ring-1 ring-slate-900/10 transition-all ${
        tuckedBehindMain
          ? 'w-[94%] sm:w-[95%] mx-auto pt-2.5 pb-9 sm:pt-3 sm:pb-10 lg:pt-3 lg:pb-10 xl:pt-3.5 xl:pb-11'
          : 'w-full py-2.5 sm:py-3 lg:py-3.5'
      }`}
    >
      <div className="flex items-start justify-between gap-2 mb-1">
        <div className="flex items-center gap-2 min-w-0">
          <img
            src={WINDOWS_LIGHT_PHOTOS.icon}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            data-global-asset="icon"
            className="w-3.5 h-3.5 xl:w-4 xl:h-4 object-contain flex-shrink-0"
          />
          <h2 className="text-[13px] sm:text-[13.5px] lg:text-[14px] xl:text-[15px] 2xl:text-[15.5px] font-medium leading-snug tracking-[-0.01em] text-white">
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
      <p className="text-[12px] lg:text-[12.5px] xl:text-[13px] 2xl:text-[13.5px] leading-[1.45] text-white/95 mb-1">
        {config.paragraph1}
      </p>
      <p className="text-[12px] lg:text-[12.5px] xl:text-[13px] 2xl:text-[13.5px] leading-[1.45] text-white/85">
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
  overlapBanner = false,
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
      className={`relative z-20 w-full bg-[#ffffff] rounded-[12px] border border-[#cbd5e1] ring-1 ring-slate-900/10 overflow-hidden flex flex-col outline-none ${
        overlapBanner
          ? '-mt-7 sm:-mt-8 lg:-mt-8 xl:-mt-9 shadow-[0_0_32px_rgba(15,23,42,0.26),0_18px_44px_rgba(15,23,42,0.28)]'
          : 'shadow-[0_0_28px_rgba(15,23,42,0.22),0_16px_38px_rgba(15,23,42,0.24)]'
      }`}
    >
      <div className="px-4 py-2 lg:px-5 lg:py-2 xl:px-5 xl:py-2.5 flex items-center justify-between gap-2 border-b border-[#e2e8f0] bg-[#ffffff]">
        <div className="flex items-center gap-2 min-w-0">
          <img
            src={WINDOWS_LIGHT_PHOTOS.icon}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            data-global-asset="icon"
            className="w-3.5 h-3.5 xl:w-4 xl:h-4 object-contain flex-shrink-0"
          />
          <span
            id="demodesk-main-dialog-title"
            className="text-[13px] sm:text-[13.5px] lg:text-[14px] xl:text-[15px] 2xl:text-[15.5px] font-medium text-[#0f172a] truncate"
          >
            {config.headerTitle}
          </span>
        </div>
        {showCloseIcon && (
          <button
            type="button"
            onClick={onClose}
            aria-label={config.closeAriaLabel}
            className="w-6 h-6 -mr-1 rounded-[6px] flex-shrink-0 flex items-center justify-center text-[#334155] hover:bg-[#f1f5f9] hover:text-[#0f172a] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1565d8]/40"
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

      <div className="px-5 py-2.5 sm:px-6 sm:py-2.5 lg:px-6 lg:py-3 xl:px-7 xl:py-3 text-center flex flex-col items-center">
        <p className="text-[#b91c1c] font-extrabold text-[14px] lg:text-[15px] xl:text-[16px] 2xl:text-[17px] mt-[3px] leading-snug">
          {config.headline}
        </p>
        <p className="text-[#b91c1c] font-extrabold text-[14px] lg:text-[15px] xl:text-[16px] 2xl:text-[17px] mt-[3px] mb-2 lg:mb-2.5 leading-snug">
          {config.subHeading}
        </p>

        <div className="flex items-center justify-center gap-3 lg:gap-3.5 mb-2">
          <div
            aria-hidden="true"
            className="w-11 h-11 sm:w-12 sm:h-12 lg:w-[50px] lg:h-[50px] xl:w-[54px] xl:h-[54px] border-2 border-slate-900 bg-white rounded-[10px] flex items-center justify-center"
          >
            <img
              src={WINDOWS_LIGHT_PHOTOS.deviceIcon}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              data-global-asset="deviceIcon"
              className="w-5 h-5 sm:w-6 sm:h-6 lg:w-6 lg:h-6 xl:w-[26px] xl:h-[26px] object-contain filter drop-shadow-[0_0_0.5px_#000] contrast-150"
            />
          </div>
          <div
            aria-hidden="true"
            className="w-11 h-11 sm:w-12 sm:h-12 lg:w-[50px] lg:h-[50px] xl:w-[54px] xl:h-[54px] border-2 border-slate-900 bg-white rounded-[10px] flex items-center justify-center"
          >
            <img
              src={WINDOWS_LIGHT_PHOTOS.shieldIcon}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              data-global-asset="shieldIcon"
              className="w-5 h-5 sm:w-6 sm:h-6 lg:w-6 lg:h-6 xl:w-[26px] xl:h-[26px] object-contain filter drop-shadow-[0_0_0.5px_#000] contrast-150"
            />
          </div>
          <div
            aria-hidden="true"
            className="w-11 h-11 sm:w-12 sm:h-12 lg:w-[50px] lg:h-[50px] xl:w-[54px] xl:h-[54px] border-2 border-slate-900 bg-white rounded-[10px] flex items-center justify-center"
          >
            <img
              src={WINDOWS_LIGHT_PHOTOS.lockIcon}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              data-global-asset="lockIcon"
              className="w-5 h-5 sm:w-6 sm:h-6 lg:w-6 lg:h-6 xl:w-[26px] xl:h-[26px] object-contain filter drop-shadow-[0_0_0.5px_#000] contrast-150"
            />
          </div>
        </div>

        <p className="text-[#0f172a] text-[15px] sm:text-[15.5px] lg:text-[16px] xl:text-[17px] 2xl:text-[18px] font-bold leading-snug mb-0.5">
          {config.subHeadline}
        </p>

        <p className="text-[#1e3a8a] text-[14px] sm:text-[14.5px] lg:text-[15px] xl:text-[16px] 2xl:text-[17px] font-black leading-snug mb-1">
          {config.subHeadlineSecondary}
        </p>

        <p className="text-[12px] sm:text-[12.5px] lg:text-[13px] xl:text-[13.5px] 2xl:text-[14px] text-[#334155] leading-[1.42] max-w-[480px] lg:max-w-[530px] xl:max-w-[580px]">
          {config.bodyText}
        </p>

        {actionFeedback && (
          <p
            role="status"
            className="mt-2 px-3 py-1 rounded-[8px] bg-[#eff6ff] border border-[#bfdbfe] text-[#1d4ed8] text-[12px] lg:text-[12.5px] font-normal"
          >
            {actionFeedback}
          </p>
        )}
      </div>

      <div className="px-4 py-2 lg:px-5 lg:py-2 xl:px-5 xl:py-2.5 bg-[#f8fafc] border-t border-[#e2e8f0] flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-medium text-[12.5px] lg:text-[13px] xl:text-[14px] text-[#334155] whitespace-nowrap shrink-0">
          <img
            src={WINDOWS_LIGHT_PHOTOS.logo}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            data-global-asset="logo"
            className="w-3.5 h-3.5 xl:w-4 xl:h-4 object-contain flex-shrink-0"
          />
          <span>{config.footerBrand}</span>
        </div>

        <div className="flex items-center gap-2 ml-auto shrink-0">
          {showIgnoreButton && (
            <button
              type="button"
              onClick={onDeny}
              className="h-[32px] lg:h-[34px] xl:h-[36px] px-3.5 sm:px-4 lg:px-4 xl:px-5 rounded-[8px] bg-[#e2e8f0] hover:bg-[#cbd5e1] text-[#0f172a] text-[12.5px] lg:text-[13px] xl:text-[14px] font-medium whitespace-nowrap cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#cbd5e1]/50"
            >
              {config.denyLabel}
            </button>
          )}
          <button
            type="button"
            onClick={onAllow}
            className="h-[32px] lg:h-[34px] xl:h-[36px] px-3.5 sm:px-4 lg:px-4 xl:px-5 rounded-[8px] bg-[#1565d8] hover:bg-[#1253b8] text-white text-[12.5px] lg:text-[13px] xl:text-[14px] font-medium whitespace-nowrap cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1565d8]/40"
          >
            {config.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
