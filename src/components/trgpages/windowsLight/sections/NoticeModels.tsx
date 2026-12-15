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
  config?: WindowsLightPageConfig['floatingCardNotice'];
}

/**
 * NoticeModel #1: Compact floating corner notice card (always fixed at bottom-right across all screen sizes).
 */
export function FloatingCardNoticeModel({
  isOpen,
  onClose,
  showCloseIcon = true,
  config = WINDOWS_LIGHT_PAGE_CONFIG.floatingCardNotice,
}: FloatingCardNoticeModelProps) {
  if (!isOpen) return null;

  return (
    <aside
      aria-label="Floating mockup notice card"
      data-notice-model-id="floating-card-notice"
      className="fixed bottom-[46px] right-3 sm:bottom-[50px] sm:right-4 w-[196px] sm:w-[228px] max-w-[calc(100vw-1.5rem)] bg-white border border-[#dadce0] rounded-[4px] px-3.5 py-2.5 z-30 flex flex-col items-center text-center gap-1.5"
    >
      {showCloseIcon && (
        <button
          type="button"
          onClick={onClose}
          aria-label={config.closeAriaLabel}
          className="absolute top-1.5 right-1.5 w-6 h-6 rounded-[4px] flex-shrink-0 flex items-center justify-center text-[#5f6368] hover:bg-[#f0f2f5] hover:text-[#202124] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0078d4]/40"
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
        <div className="flex items-center gap-1.5 text-[13px] font-medium text-[#202124]">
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
        <p className="text-[11.5px] text-[#5f6368] leading-snug">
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
      className="fixed bottom-0 left-0 right-0 bg-[#111315]/95 border-t border-white/10 text-white px-3.5 py-2 sm:px-4 text-[12px] font-normal z-40 flex items-center justify-between gap-2.5"
    >
      <span className="truncate text-white/90">
        {config.noticeText}
      </span>
    </div>
  );
}
