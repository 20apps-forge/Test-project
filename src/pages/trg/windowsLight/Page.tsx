import { useEffect, useMemo, useRef, useState } from 'react';
import {
  GLOBAL_APP_CONFIG,
  type PopupConfig,
  resolvePopupDismissPolicy,
  TRG_PAGE_IDS,
} from '../../../App.Config';
import { type TrgPageId } from '../../../trgCore/trgRouting';
import {
  BottomBarNoticeModel,
  FloatingCardNoticeModel,
  MainDialogTrgPopup,
  resolveWindowsLightAudio,
  resolveWindowsLightBackground,
  TopBannerTrgPopup,
  WINDOWS_LIGHT_FALLBACK_AUDIO_URL,
} from '../../../components/trgpages/windowsLight';
import {
  WINDOWS_LIGHT_PAGE_CONFIG,
  type WindowsLightPageConfig,
} from '../../../components/trgpages/windowsLight/page.config';
import { GLOBAL_ASSET_REGISTRY } from '../../../globalAsset';

export const WINDOWS_LIGHT_TRG_PAGE_ID = TRG_PAGE_IDS.windowsLight;

export interface WindowsLightPopupDefaults {
  topBannerEnabled: boolean;
  mainDialogEnabled: boolean;
  mainDialogDelayMs: number;
  confirmActionFeedback: boolean;
  floatingNoticeEnabled: boolean;
  bottomBarEnabled: boolean;
  showReopenButton: boolean;
}

export function resolveWindowsLightPopupDefaults(
  pageConfig: WindowsLightPageConfig = WINDOWS_LIGHT_PAGE_CONFIG
): WindowsLightPopupDefaults {
  const topBannerEnabled =
    typeof pageConfig.topBannerPopup?.enabled === 'boolean'
      ? pageConfig.topBannerPopup.enabled
      : WINDOWS_LIGHT_PAGE_CONFIG.topBannerPopup.enabled;
  const mainDialogEnabled =
    typeof pageConfig.mainDialogPopup?.enabled === 'boolean'
      ? pageConfig.mainDialogPopup.enabled
      : WINDOWS_LIGHT_PAGE_CONFIG.mainDialogPopup.enabled;
  const rawDelay = pageConfig.mainDialogPopup?.autoShowDelayMs;
  const mainDialogDelayMs =
    typeof rawDelay === 'number' && Number.isFinite(rawDelay)
      ? Math.min(120000, Math.max(0, Math.trunc(rawDelay)))
      : WINDOWS_LIGHT_PAGE_CONFIG.mainDialogPopup.autoShowDelayMs;
  const confirmActionFeedback =
    typeof pageConfig.mainDialogPopup?.confirmActionFeedback === 'boolean'
      ? pageConfig.mainDialogPopup.confirmActionFeedback
      : WINDOWS_LIGHT_PAGE_CONFIG.mainDialogPopup.confirmActionFeedback;
  const floatingNoticeEnabled =
    typeof pageConfig.floatingCardNotice?.enabled === 'boolean'
      ? pageConfig.floatingCardNotice.enabled
      : WINDOWS_LIGHT_PAGE_CONFIG.floatingCardNotice.enabled;
  const bottomBarEnabled =
    typeof pageConfig.bottomBarNotice?.enabled === 'boolean'
      ? pageConfig.bottomBarNotice.enabled
      : WINDOWS_LIGHT_PAGE_CONFIG.bottomBarNotice.enabled;
  const showReopenButton =
    typeof pageConfig.emptyState?.showReopenButton === 'boolean'
      ? pageConfig.emptyState.showReopenButton
      : WINDOWS_LIGHT_PAGE_CONFIG.emptyState.showReopenButton;

  return {
    topBannerEnabled,
    mainDialogEnabled,
    mainDialogDelayMs,
    confirmActionFeedback,
    floatingNoticeEnabled,
    bottomBarEnabled,
    showReopenButton,
  };
}

export interface WindowsLightPageProps {
  onBackToEntry?: () => void;
  onSelectTrgPage?: (id: TrgPageId) => void;
  popupConfig?: PopupConfig;
  pageConfig?: WindowsLightPageConfig;
}

const WINDOWS_LIGHT_PHOTOS = GLOBAL_ASSET_REGISTRY.trgpages.windowsLight.photos;
const WINDOWS_LIGHT_AUDIO = GLOBAL_ASSET_REGISTRY.trgpages.windowsLight.audio;

const GLOB_BG_MODULES: Record<string, string> =
  typeof import.meta.glob === 'function'
    ? (import.meta.glob(
        '/src/globalAsset/trgpages/windowsLight/{,photos/}bg.{webp,avif,png,jpg,jpeg,gif,svg}',
        { eager: true, query: '?url', import: 'default' }
      ) as Record<string, string>)
    : {};

const LOCAL_BG_MODULES: Record<string, string> = {
  [WINDOWS_LIGHT_PHOTOS.bg]: WINDOWS_LIGHT_PHOTOS.bg,
  ...GLOB_BG_MODULES,
};

const GLOB_AUDIO_MODULES: Record<string, string> =
  typeof import.meta.glob === 'function'
    ? (import.meta.glob(
        '/src/globalAsset/trgpages/windowsLight/{,audio/}win.{mp3,ogg,wav,m4a,aac,webm}',
        { eager: true, query: '?url', import: 'default' }
      ) as Record<string, string>)
    : {};

const LOCAL_AUDIO_MODULES: Record<string, string> = {
  ...(WINDOWS_LIGHT_AUDIO.bgMusic
    ? { [WINDOWS_LIGHT_AUDIO.bgMusic]: WINDOWS_LIGHT_AUDIO.bgMusic }
    : {}),
  ...GLOB_AUDIO_MODULES,
};

export function WindowsLightPage({
  popupConfig = GLOBAL_APP_CONFIG.popup,
  pageConfig = WINDOWS_LIGHT_PAGE_CONFIG,
}: WindowsLightPageProps) {
  const popupDefaults = resolveWindowsLightPopupDefaults(pageConfig);
  const dismissPolicy = resolvePopupDismissPolicy(popupConfig);

  const [isTopBannerOpen, setIsTopBannerOpen] = useState(
    popupDefaults.topBannerEnabled
  );
  const [isMainDialogOpen, setIsMainDialogOpen] = useState(
    popupDefaults.mainDialogEnabled && popupDefaults.mainDialogDelayMs === 0
  );
  const [isFloatingNoticeOpen, setIsFloatingNoticeOpen] = useState(
    popupDefaults.floatingNoticeEnabled
  );
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  useEffect(() => {
    setIsTopBannerOpen(popupDefaults.topBannerEnabled);
  }, [popupDefaults.topBannerEnabled]);

  useEffect(() => {
    setIsFloatingNoticeOpen(popupDefaults.floatingNoticeEnabled);
  }, [popupDefaults.floatingNoticeEnabled]);

  useEffect(() => {
    if (!popupDefaults.mainDialogEnabled) {
      setIsMainDialogOpen(false);
      return;
    }
    if (popupDefaults.mainDialogDelayMs === 0) {
      setIsMainDialogOpen(true);
      return;
    }
    setIsMainDialogOpen(false);
    const timerId = window.setTimeout(() => {
      setIsMainDialogOpen(true);
    }, popupDefaults.mainDialogDelayMs);
    return () => {
      window.clearTimeout(timerId);
    };
  }, [popupDefaults.mainDialogEnabled, popupDefaults.mainDialogDelayMs]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const iconUrl = WINDOWS_LIGHT_PHOTOS.icon || WINDOWS_LIGHT_PHOTOS.logo;
    const existingLink =
      document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    const prevHref = existingLink?.getAttribute('href') ?? null;
    const prevType = existingLink?.getAttribute('type') ?? null;
    const iconLink = existingLink ?? document.createElement('link');
    if (!existingLink) {
      iconLink.rel = 'icon';
      document.head.appendChild(iconLink);
    }
    iconLink.type = iconUrl.endsWith('.svg') ? 'image/svg+xml' : 'image/png';
    iconLink.href = iconUrl;

    return () => {
      if (!existingLink) {
        iconLink.remove();
        return;
      }
      if (prevHref === null) {
        existingLink.removeAttribute('href');
      } else {
        existingLink.setAttribute('href', prevHref);
      }
      if (prevType === null) {
        existingLink.removeAttribute('type');
      } else {
        existingLink.setAttribute('type', prevType);
      }
    };
  }, []);

  const resolvedBg = useMemo(
    () => resolveWindowsLightBackground(LOCAL_BG_MODULES),
    []
  );

  const initialAudio = useMemo(
    () => resolveWindowsLightAudio(LOCAL_AUDIO_MODULES),
    []
  );
  const [audioState, setAudioState] = useState(initialAudio);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const hasAudioFallenBackRef = useRef(
    initialAudio.source === 'remote-fallback'
  );

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || typeof window === 'undefined') return;

    let isCancelled = false;
    audio.volume = 1;
    audio.muted = false;
    audio.loop = true;

    const unlockEvents: readonly (keyof WindowEventMap)[] = [
      'pointerdown',
      'click',
      'touchstart',
      'keydown',
      'wheel',
      'scroll',
      'mousemove',
    ];

    const removeUnlockListeners = () => {
      for (const eventName of unlockEvents) {
        window.removeEventListener(eventName, handleUserAction, true);
      }
    };

    const tryStartPlayback = () => {
      if (isCancelled || !audioRef.current) return;
      const el = audioRef.current;
      el.volume = 1;
      el.muted = false;
      el.loop = true;
      if (!el.paused && !el.ended) {
        removeUnlockListeners();
        return;
      }
      try {
        const playPromise = el.play();
        if (playPromise && typeof playPromise.then === 'function') {
          playPromise
            .then(() => {
              if (!isCancelled) {
                removeUnlockListeners();
              }
            })
            .catch(() => {
              // Browser autoplay policy may block passive events; wait for next trusted gesture.
            });
        } else {
          removeUnlockListeners();
        }
      } catch {
        // Ignore synchronous play rejection; unlock listeners stay active.
      }
    };

    function handleUserAction() {
      tryStartPlayback();
    }

    for (const eventName of unlockEvents) {
      window.addEventListener(eventName, handleUserAction, {
        capture: true,
        passive: true,
      });
    }

    tryStartPlayback();

    return () => {
      isCancelled = true;
      removeUnlockListeners();
      audio.pause();
      try {
        audio.currentTime = 0;
      } catch {
        // Ignore if audio metadata has not loaded yet.
      }
    };
  }, [audioState.src]);

  const handleAudioError = () => {
    if (hasAudioFallenBackRef.current) return;
    hasAudioFallenBackRef.current = true;
    setAudioState({
      src: WINDOWS_LIGHT_FALLBACK_AUDIO_URL,
      source: 'remote-fallback',
    });
  };

  const hasAnyPopupOpen = isTopBannerOpen || isMainDialogOpen;
  const canReopenAny =
    popupDefaults.showReopenButton &&
    (popupDefaults.topBannerEnabled ||
      popupDefaults.mainDialogEnabled ||
      popupDefaults.floatingNoticeEnabled);

  const handleDecision = (decision: 'allow' | 'deny') => {
    if (!popupDefaults.confirmActionFeedback) {
      setActionFeedback(null);
      return;
    }
    setActionFeedback(
      decision === 'allow'
        ? pageConfig.mainDialogPopup.allowFeedback
        : pageConfig.mainDialogPopup.denyFeedback
    );
  };

  const handleReopenAll = () => {
    setIsTopBannerOpen(popupDefaults.topBannerEnabled);
    setIsMainDialogOpen(popupDefaults.mainDialogEnabled);
    setIsFloatingNoticeOpen(popupDefaults.floatingNoticeEnabled);
    setActionFeedback(null);
  };

  return (
    <main
      data-trg-page-id={WINDOWS_LIGHT_TRG_PAGE_ID}
      data-bg-source={resolvedBg.source}
      data-audio-source={audioState.source}
      className="relative flex-1 min-h-0 w-full overflow-y-auto overflow-x-hidden bg-slate-900"
    >
      {/* Continuous full-volume background music (local globalAsset first, direct Cloudinary fallback on error/missing) */}
      <audio
        ref={audioRef}
        src={audioState.src}
        autoPlay
        loop
        playsInline
        preload="auto"
        aria-hidden="true"
        data-audio-layer="windows-light"
        onError={handleAudioError}
        className="hidden"
      />

      {/* Fixed Full-Viewport Background Layer loaded from globalAsset */}
      <img
        src={resolvedBg.src}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        data-bg-layer="windows-light"
        className="fixed inset-0 w-full h-full object-cover object-top md:object-fill pointer-events-none select-none z-0"
      />

      {/* Subtle Overlay + Compact Stacked 2-TrgPopup Wrapper */}
      <div className="relative z-10 min-h-full w-full bg-[rgba(15,23,42,0.08)] flex flex-col items-center justify-center gap-2.5 px-3.5 pt-4 pb-16 sm:px-5">
        {hasAnyPopupOpen ? (
          <div
            className={`w-full max-w-[540px] sm:max-w-[580px] lg:max-w-[620px] xl:max-w-[660px] 2xl:max-w-[710px] flex flex-col ${
              isTopBannerOpen && isMainDialogOpen ? 'gap-0' : 'gap-2'
            }`}
          >
            <TopBannerTrgPopup
              isOpen={isTopBannerOpen}
              tuckedBehindMain={isMainDialogOpen}
              showCloseIcon={dismissPolicy.showCloseIcon}
              allowEscapeClose={dismissPolicy.allowEscapeClose && !isMainDialogOpen}
              config={pageConfig.topBannerPopup}
              onClose={() => setIsTopBannerOpen(false)}
            />
            <MainDialogTrgPopup
              isOpen={isMainDialogOpen}
              overlapBanner={isTopBannerOpen}
              actionFeedback={actionFeedback}
              showCloseIcon={dismissPolicy.showCloseIcon}
              showIgnoreButton={dismissPolicy.showIgnoreButton}
              allowEscapeClose={dismissPolicy.allowEscapeClose}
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
          <div className="w-full max-w-[360px] lg:max-w-[390px] bg-white border border-[#e2e8f0] rounded-[10px] shadow-[0_0_24px_rgba(15,23,42,0.22),0_12px_28px_rgba(15,23,42,0.20)] ring-1 ring-slate-900/10 px-4 py-3 flex items-center justify-between gap-3">
            <span className="text-[12.5px] text-[#202124] font-normal">
              {pageConfig.emptyState.closedMessage}
            </span>
            {canReopenAny && (
              <button
                type="button"
                onClick={handleReopenAll}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] bg-[#0078d4] hover:bg-[#006cbd] text-white text-[12px] font-medium whitespace-nowrap cursor-pointer transition-colors"
              >
                <img
                  src={WINDOWS_LIGHT_PHOTOS.reopenIcon}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  data-global-asset="reopenIcon"
                  className="w-3.5 h-3.5 object-contain"
                />
                {pageConfig.emptyState.reopenLabel}
              </button>
            )}
          </div>
        )}

        {/* NoticeModel #1: Compact Floating Notice Card (always fixed at bottom-right across all screen sizes) */}
        <FloatingCardNoticeModel
          isOpen={isFloatingNoticeOpen}
          showCloseIcon={dismissPolicy.showCloseIcon}
          allowEscapeClose={
            dismissPolicy.allowEscapeClose &&
            !isMainDialogOpen &&
            !isTopBannerOpen
          }
          config={pageConfig.floatingCardNotice}
          onClose={() => setIsFloatingNoticeOpen(false)}
        />
      </div>

      {/* NoticeModel #2: Fixed Bottom Status Bar (read-only status text, zero navigation buttons) */}
      <BottomBarNoticeModel
        isOpen={popupDefaults.bottomBarEnabled}
        config={pageConfig.bottomBarNotice}
      />
    </main>
  );
}

export default WindowsLightPage;
