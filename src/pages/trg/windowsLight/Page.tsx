import { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { TRG_PAGE_IDS } from '../../../App.Config';
import { TRG_PAGE_LIST, type TrgPageId } from '../../../trgCore/trgRouting';
import {
  BottomBarNoticeModel,
  FloatingCardNoticeModel,
  MainDialogTrgPopup,
  resolveWindowsLightBackground,
  TopBannerTrgPopup,
} from '../../../components/trgpages/windowsLight';
import {
  WINDOWS_LIGHT_PAGE_CONFIG,
  type WindowsLightPageConfig,
} from '../../../components/trgpages/windowsLight/page.config';

export const WINDOWS_LIGHT_TRG_PAGE_ID = TRG_PAGE_IDS.windowsLight;

export interface WindowsLightPageProps {
  onBackToEntry: () => void;
  onSelectTrgPage?: (id: TrgPageId) => void;
  pageConfig?: WindowsLightPageConfig;
}

const LOCAL_BG_MODULES: Record<string, string> =
  typeof import.meta.glob === 'function'
    ? (import.meta.glob(
        '/src/globalAsset/trgpages/windowsLight/{,photos/}bg.{webp,avif,png,jpg,jpeg,gif,svg}',
        { eager: true, query: '?url', import: 'default' }
      ) as Record<string, string>)
    : {};

export function WindowsLightPage({
  onBackToEntry,
  onSelectTrgPage,
  pageConfig = WINDOWS_LIGHT_PAGE_CONFIG,
}: WindowsLightPageProps) {
  const [isTopBannerOpen, setIsTopBannerOpen] = useState(true);
  const [isMainDialogOpen, setIsMainDialogOpen] = useState(true);
  const [isFloatingNoticeOpen, setIsFloatingNoticeOpen] = useState(true);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  const secondaryTarget = useMemo(
    () =>
      TRG_PAGE_LIST.find(
        (target) => target.componentPageId !== WINDOWS_LIGHT_TRG_PAGE_ID
      ),
    []
  );

  const resolvedBg = useMemo(
    () => resolveWindowsLightBackground(LOCAL_BG_MODULES),
    []
  );

  const hasAnyPopupOpen = isTopBannerOpen || isMainDialogOpen;

  const handleDecision = (decision: 'allow' | 'deny') => {
    setActionFeedback(
      decision === 'allow'
        ? pageConfig.mainDialogPopup.allowFeedback
        : pageConfig.mainDialogPopup.denyFeedback
    );
  };

  const handleReopenAll = () => {
    setIsTopBannerOpen(true);
    setIsMainDialogOpen(true);
    setIsFloatingNoticeOpen(true);
    setActionFeedback(null);
  };

  return (
    <main
      data-trg-page-id={WINDOWS_LIGHT_TRG_PAGE_ID}
      data-bg-source={resolvedBg.source}
      className="relative flex-1 min-h-0 w-full overflow-y-auto overflow-x-hidden bg-slate-900"
    >
      {/* Fixed Full-Viewport Background Layer (zero side cropping on desktop, clean top-cover on mobile) */}
      <img
        src={resolvedBg.src}
        alt=""
        aria-hidden="true"
        data-bg-layer="windows-light"
        className="fixed inset-0 w-full h-full object-cover object-top md:object-fill pointer-events-none select-none z-0"
      />

      {/* Translucent Overlay + Compact Stacked 2-TrgPopup Wrapper */}
      <div className="relative z-10 min-h-full w-full bg-black/35 flex flex-col items-center justify-center gap-2.5 px-3.5 pt-4 pb-16 sm:px-5">
        {hasAnyPopupOpen ? (
          <div className="w-full max-w-[460px] flex flex-col gap-2.5">
            <TopBannerTrgPopup
              isOpen={isTopBannerOpen}
              config={pageConfig.topBannerPopup}
              onClose={() => setIsTopBannerOpen(false)}
            />
            <MainDialogTrgPopup
              isOpen={isMainDialogOpen}
              overlapBanner={false}
              actionFeedback={actionFeedback}
              config={pageConfig.mainDialogPopup}
              onDeny={() => {
                void handleDecision('deny');
              }}
              onAllow={() => {
                void handleDecision('allow');
              }}
              onClose={() => setIsMainDialogOpen(false)}
            />
          </div>
        ) : (
          <div className="w-full max-w-[360px] bg-white border border-[#dadce0] rounded-[4px] px-4 py-3 flex items-center justify-between gap-3">
            <span className="text-[12.5px] text-[#202124] font-normal">
              {pageConfig.emptyState.closedMessage}
            </span>
            <button
              type="button"
              onClick={handleReopenAll}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] bg-[#0078d4] hover:bg-[#006cbd] text-white text-[12px] font-medium whitespace-nowrap cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {pageConfig.emptyState.reopenLabel}
            </button>
          </div>
        )}

        {/* NoticeModel #1: Compact Floating Notice Card (in-flow on <lg, fixed bottom-right on lg+) */}
        <FloatingCardNoticeModel
          isOpen={isFloatingNoticeOpen}
          config={pageConfig.floatingCardNotice}
          onClose={() => setIsFloatingNoticeOpen(false)}
        />
      </div>

      {/* NoticeModel #2: Fixed Bottom Status Bar */}
      <BottomBarNoticeModel
        isOpen={true}
        config={pageConfig.bottomBarNotice}
        secondaryTargetLabel={
          onSelectTrgPage && secondaryTarget ? secondaryTarget.category : undefined
        }
        onSelectSecondaryTarget={
          onSelectTrgPage && secondaryTarget
            ? () => onSelectTrgPage(secondaryTarget.id)
            : undefined
        }
        onBackToEntry={onBackToEntry}
      />
    </main>
  );
}

export default WindowsLightPage;
