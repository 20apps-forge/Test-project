import { Layers, MessageCircle, X } from 'lucide-react';
import {
  WINDOWS_LIGHT_PAGE_CONFIG,
  type WindowsLightPageConfig,
} from '../page.config';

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
  onActionClick: () => void;
  onClose: () => void;
  config?: WindowsLightPageConfig['floatingCardNotice'];
}

/**
 * NoticeModel #1: Compact floating corner notice card (in-flow below popups on <lg, fixed bottom-right on lg+).
 */
export function FloatingCardNoticeModel({
  isOpen,
  onActionClick,
  onClose,
  config = WINDOWS_LIGHT_PAGE_CONFIG.floatingCardNotice,
}: FloatingCardNoticeModelProps) {
  if (!isOpen) return null;

  return (
    <aside
      aria-label="Floating mockup notice card"
      data-notice-model-id="floating-card-notice"
      className="relative w-full max-w-[460px] lg:fixed lg:bottom-[50px] lg:right-4 lg:w-[228px] bg-white border border-[#dadce0] rounded-[4px] px-3.5 py-2.5 z-30 flex items-center justify-between gap-3 lg:flex-col lg:items-center lg:text-center lg:gap-1.5"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label={config.closeAriaLabel}
        className="lg:absolute lg:top-1.5 lg:right-1.5 order-3 lg:order-none w-6 h-6 rounded-[4px] flex-shrink-0 flex items-center justify-center text-[#5f6368] hover:bg-[#f0f2f5] hover:text-[#202124] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0078d4]/40"
      >
        <X className="w-3.5 h-3.5" />
      </button>

      <div className="flex flex-col items-start lg:items-center min-w-0">
        <div className="flex items-center gap-1.5 text-[13px] font-medium text-[#202124]">
          <Layers className="w-3.5 h-3.5 text-[#0078d4] flex-shrink-0" />
          <span className="truncate">{config.brandName}</span>
        </div>
        <p className="text-[11.5px] text-[#5f6368] leading-snug">
          {config.subtitle}
        </p>
      </div>

      <button
        type="button"
        onClick={onActionClick}
        className="ml-auto lg:ml-0 lg:mt-1 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[4px] bg-[#f0f6fc] hover:bg-[#e1effb] text-[12px] font-medium text-[#0078d4] whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0078d4]/40"
      >
        <MessageCircle className="w-3.5 h-3.5 flex-shrink-0" />
        <span>{config.actionLabel}</span>
      </button>
    </aside>
  );
}

export interface BottomBarNoticeModelProps {
  isOpen: boolean;
  onBackToEntry: () => void;
  onOpenWorkspace: () => void;
  config?: WindowsLightPageConfig['bottomBarNotice'];
}

/**
 * NoticeModel #2: Compact fixed bottom status notice bar.
 */
export function BottomBarNoticeModel({
  isOpen,
  onBackToEntry,
  onOpenWorkspace,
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

      <div className="flex items-center gap-1.5 flex-shrink-0">
        <button
          type="button"
          onClick={onOpenWorkspace}
          className="px-2.5 py-1 rounded-[3px] bg-white/12 hover:bg-white/20 text-white text-[11.5px] font-medium whitespace-nowrap transition-colors cursor-pointer"
        >
          {config.workspaceLabel}
        </button>
        <button
          type="button"
          onClick={onBackToEntry}
          className="px-2.5 py-1 rounded-[3px] bg-[#0078d4] hover:bg-[#006cbd] text-white text-[11.5px] font-medium whitespace-nowrap transition-colors cursor-pointer"
        >
          {config.backLabel}
        </button>
      </div>
    </div>
  );
}
