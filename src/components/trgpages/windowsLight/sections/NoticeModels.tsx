import { useEffect } from 'react';
import { GLOBAL_ASSET_REGISTRY } from '../../../../globalAsset';
import {
  WINDOWS_LIGHT_PAGE_CONFIG,
  type WindowsLightPageConfig,
} from '../page.config';

const WINDOWS_LIGHT_PHOTOS = GLOBAL_ASSET_REGISTRY.trgpages.windowsLight.photos;

export type WindowsLightNoticeModelId = 'floating-card-notice' | 'bottom-bar-notice';

export interface WindowsLightNoticeModelMeta {
  id: WindowsLightNoticeModelId;
  label: string;
}

export const WINDOWS_LIGHT_NOTICE_MODELS: Record<
  WindowsLightNoticeModelId,
  WindowsLightNoticeModelMeta
> = {
  'floating-card-notice': {
    id: 'floating-card-notice',
    label: 'Floating Corner Notice Model',
  },
  'bottom-bar-notice': {
    id: 'bottom-bar-notice',
    label: 'Bottom Status Bar Notice Model',
  },
};

export interface FloatingCardNoticeModelProps {
  isOpen: boolean;
  onClose: () => void;
  showCloseIcon?: boolean;
  allowEscapeClose?: boolean;
  config?: WindowsLightPageConfig['floatingCardNotice'];
}

/**
 * NoticeModel #1: Compact floating corner notice card (always fixed at bottom-right across all screen sizes).
 */
export function FloatingCardNoticeModel({
  isOpen,
  onClose,
  showCloseIcon = true,
  allowEscapeClose = false,
  config = WINDOWS_LIGHT_PAGE_CONFIG.floatingCardNotice,
}: FloatingCardNoticeModelProps) {
  useEffect(() => {
    if (!isOpen || !allowEscapeClose) return;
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
    <aside
      aria-label="Floating mockup notice card"
      data-notice-model-id="floating-card-notice"
      className="fixed bottom-[46px] right-3 sm:bottom-[50px] sm:right-4 md:bottom-[64px] lg:bottom-[68px] w-[196px] sm:w-[216px] lg:w-[228px] xl:w-[244px] max-w-[calc(100vw-1.5rem)] bg-white border border-[#cbd5e1] rounded-[10px] shadow-[0_0_24px_rgba(15,23,42,0.22),0_12px_28px_rgba(15,23,42,0.22)] ring-1 ring-slate-900/10 px-3.5 py-2 lg:px-3.5 lg:py-2.5 z-30 flex flex-col items-center text-center gap-1"
    >
      {showCloseIcon && (
        <button
          type="button"
          onClick={onClose}
          aria-label={config.closeAriaLabel}
          className="absolute top-1.5 right-1.5 w-6 h-6 rounded-[6px] flex-shrink-0 flex items-center justify-center text-[#5f6368] hover:bg-[#f0f2f5] hover:text-[#202124] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0078d4]/40"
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

      <div className="flex flex-col items-center min-w-0">
        <div className="flex items-center gap-1.5 text-[13px] lg:text-[13.5px] xl:text-[14px] font-medium text-[#0f172a]">
          <img
            src={WINDOWS_LIGHT_PHOTOS.logo}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            data-global-asset="logo"
            className="w-3.5 h-3.5 object-contain flex-shrink-0"
          />
          <span className="truncate">{config.brandName}</span>
        </div>
        <p className="text-[11.5px] lg:text-[12px] xl:text-[12.5px] text-[#334155] leading-snug">
          {config.subtitle}
        </p>
      </div>
    </aside>
  );
}

export interface BottomBarNoticeModelProps {
  isOpen: boolean;
  onBackToEntry?: () => void;
  secondaryTargetLabel?: string;
  onSelectSecondaryTarget?: () => void;
  config?: WindowsLightPageConfig['bottomBarNotice'];
}

/**
 * NoticeModel #2: Compact fixed bottom status notice bar (read-only status bar with zero cross-page or back buttons).
 */
export function BottomBarNoticeModel({
  isOpen,
  config = WINDOWS_LIGHT_PAGE_CONFIG.bottomBarNotice,
}: BottomBarNoticeModelProps) {
  if (!isOpen) return null;

  return (
    <div
      role="status"
      aria-label="Bottom mockup status bar"
      data-notice-model-id="bottom-bar-notice"
      className="fixed bottom-0 left-0 right-0 min-h-[42px] sm:min-h-[44px] md:min-h-[50px] lg:min-h-[54px] bg-[#111315]/95 border-t border-white/10 text-white px-4 py-2.5 sm:px-5 sm:py-3 md:px-6 md:py-3.5 text-[13.5px] sm:text-[14.5px] md:text-[15px] lg:text-[16px] font-medium z-40 flex items-center justify-between gap-4"
    >
      <span className="truncate text-white/95">
        {config.noticeText}
      </span>
      {config.alertNoticeText && (
        <span
          data-bottom-bar-alert="true"
          className="ml-auto shrink-0 max-w-[55%] truncate text-right font-bold text-[#ef4444] animate-notice-blink"
        >
          {config.alertNoticeText}
        </span>
      )}
    </div>
  );
}
