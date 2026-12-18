import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  GLOBAL_APP_CONFIG,
  PopupConfig,
  resolvePopupDismissPolicy,
} from '../../../App.Config';
import {
  buildVidOxoStyleVars,
  resolveVidOxo01PageConfig,
  VidOxoCategoryNavBar,
  VidOxoEntryPopup,
  VidOxoMainHeader,
  VidOxoScopedStyles,
  VidOxoTopThinBar,
  VidOxoVideoGrid,
  type PartialVidOxo01PageConfig,
  type VidOxo01EntryPopupConfig,
  type VidOxo01NavBarItem,
  type VidOxo01VideoItem,
  type VidOxoPreferenceFilter,
} from '../../../components/entryPages/VidOxo01EntryPage';

export const VID_OXO_01_ENTRY_PAGE_ID = 'vid-oxo-01' as const;
export const VID_OXO_01_POPUP_SESSION_KEY =
  'entry_popup_seen:vid-oxo-01' as const;

const FAVORITE_VIDEO_IDS = new Set([
  'v01',
  'v02',
  'v04',
  'v06',
  'v09',
  'v10',
  'v12',
  'v23',
]);

export function readSessionPopupDismissed(
  storageKey: string,
  storage?: Pick<Storage, 'getItem'> | null
): boolean {
  try {
    const target =
      storage !== undefined
        ? storage
        : typeof window !== 'undefined'
        ? window.sessionStorage
        : null;
    if (!target) return false;
    return target.getItem(storageKey) === '1';
  } catch {
    return false;
  }
}

export function markSessionPopupDismissed(
  storageKey: string,
  storage?: Pick<Storage, 'setItem'> | null
): void {
  try {
    const target =
      storage !== undefined
        ? storage
        : typeof window !== 'undefined'
        ? window.sessionStorage
        : null;
    target?.setItem(storageKey, '1');
  } catch {
    // Ignore storage errors in private/restricted browsers
  }
}

export function resolveTimedEntryPopupSettings(
  entryPopup:
    | Partial<
        Pick<
          VidOxo01EntryPopupConfig,
          'enabled' | 'autoShowOnEntry' | 'autoShowDelayMs'
        >
      >
    | undefined,
  popupConfig: PopupConfig
): { enabled: boolean; autoShowOnEntry: boolean; autoShowDelayMs: number } {
  const enabled = popupConfig.enabled && (entryPopup?.enabled ?? true);
  const autoShowOnEntry =
    entryPopup?.autoShowOnEntry ?? popupConfig.autoShowOnEntry;
  const rawDelayMs = entryPopup?.autoShowDelayMs ?? popupConfig.autoShowDelayMs;
  const fallbackDelayMs = Number.isFinite(popupConfig.autoShowDelayMs)
    ? Math.max(0, Math.trunc(popupConfig.autoShowDelayMs))
    : 0;
  const autoShowDelayMs = Number.isFinite(rawDelayMs)
    ? Math.min(120000, Math.max(0, Math.trunc(rawDelayMs)))
    : fallbackDelayMs;
  return { enabled, autoShowOnEntry, autoShowDelayMs };
}

export interface VidOxo01EntryPageProps {
  errorBanner?: string | null;
  popupConfig?: PopupConfig;
  disableAutoPopup?: boolean;
  onDismissError?: () => void;
  onOpenEntryPopup?: (sourceTrigger?: string) => void;
  onAcceptTimedEntryPopup?: () => void;
  pageConfig?: PartialVidOxo01PageConfig;
}

export function VidOxo01EntryPage({
  errorBanner = null,
  popupConfig = GLOBAL_APP_CONFIG.popup,
  disableAutoPopup = false,
  onDismissError,
  onOpenEntryPopup,
  onAcceptTimedEntryPopup,
  pageConfig,
}: VidOxo01EntryPageProps) {
  const config = useMemo(
    () => resolveVidOxo01PageConfig(pageConfig),
    [pageConfig]
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [preferenceFilter, setPreferenceFilter] =
    useState<VidOxoPreferenceFilter>('all');

  const [isTimedPopupOpen, setIsTimedPopupOpen] = useState(false);
  const hasHandledTimedPopupRef = useRef(false);

  const {
    enabled: entryPopupEnabled,
    autoShowOnEntry: entryAutoShowOnEntry,
    autoShowDelayMs: entryAutoShowDelayMs,
  } = resolveTimedEntryPopupSettings(config.entryPopup, popupConfig);

  useEffect(() => {
    if (disableAutoPopup || !entryPopupEnabled || !entryAutoShowOnEntry) {
      setIsTimedPopupOpen(false);
      return;
    }
    if (
      popupConfig.showOncePerSession &&
      readSessionPopupDismissed(VID_OXO_01_POPUP_SESSION_KEY)
    ) {
      hasHandledTimedPopupRef.current = true;
      setIsTimedPopupOpen(false);
      return;
    }
    if (hasHandledTimedPopupRef.current || isTimedPopupOpen) {
      return;
    }
    const timerId = window.setTimeout(() => {
      if (!hasHandledTimedPopupRef.current) {
        setIsTimedPopupOpen(true);
      }
    }, entryAutoShowDelayMs);
    return () => {
      window.clearTimeout(timerId);
    };
  }, [
    disableAutoPopup,
    entryPopupEnabled,
    entryAutoShowOnEntry,
    entryAutoShowDelayMs,
    isTimedPopupOpen,
    popupConfig.showOncePerSession,
  ]);

  const handleIgnoreTimedPopup = useCallback(() => {
    hasHandledTimedPopupRef.current = true;
    if (popupConfig.showOncePerSession) {
      markSessionPopupDismissed(VID_OXO_01_POPUP_SESSION_KEY);
    }
    setIsTimedPopupOpen(false);
  }, [popupConfig.showOncePerSession]);

  const handleAcceptTimedPopup = useCallback(() => {
    hasHandledTimedPopupRef.current = true;
    if (popupConfig.showOncePerSession) {
      markSessionPopupDismissed(VID_OXO_01_POPUP_SESSION_KEY);
    }
    setIsTimedPopupOpen(false);
    if (onAcceptTimedEntryPopup) {
      onAcceptTimedEntryPopup();
      return;
    }
    onOpenEntryPopup?.('manual');
  }, [
    onAcceptTimedEntryPopup,
    onOpenEntryPopup,
    popupConfig.showOncePerSession,
  ]);

  const handleTrigger = useCallback(
    (trigger: string) => {
      onOpenEntryPopup?.(trigger || config.videoGrid.defaultTrigger);
    },
    [config.videoGrid.defaultTrigger, onOpenEntryPopup]
  );

  const handleSelectCategory = useCallback(
    (item: VidOxo01NavBarItem) => {
      if (item.trigger !== 'filter' && onOpenEntryPopup) {
        onOpenEntryPopup(item.trigger);
        return;
      }
      setActiveCategory(item.category);
    },
    [onOpenEntryPopup]
  );

  const handleSelectVideo = useCallback(
    (video: VidOxo01VideoItem) => {
      handleTrigger(video.trigger || config.videoGrid.defaultTrigger);
    },
    [config.videoGrid.defaultTrigger, handleTrigger]
  );

  const handleResetFilters = useCallback(() => {
    setSearchQuery('');
    setActiveCategory('all');
    setFavoritesOnly(false);
    setPreferenceFilter('all');
  }, []);

  const filteredVideos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return config.videoGrid.videos.filter((video) => {
      if (activeCategory !== 'all' && video.category !== activeCategory) {
        return false;
      }
      if (
        favoritesOnly &&
        !FAVORITE_VIDEO_IDS.has(video.id) &&
        video.category !== 'featured'
      ) {
        return false;
      }
      if (preferenceFilter === 'verified' && !video.verified) {
        return false;
      }
      if (
        preferenceFilter === 'popular' &&
        video.category !== 'featured' &&
        video.category !== 'trending'
      ) {
        return false;
      }
      if (
        q &&
        !video.title.toLowerCase().includes(q) &&
        !video.owner.toLowerCase().includes(q) &&
        !video.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [
    activeCategory,
    config.videoGrid.videos,
    favoritesOnly,
    preferenceFilter,
    searchQuery,
  ]);

  const styleVars = useMemo(
    () => buildVidOxoStyleVars(config.theme, config.layout),
    [config.layout, config.theme]
  );

  const dismissPolicy = resolvePopupDismissPolicy(popupConfig);

  return (
    <div
      className="vidoxo-root flex-1 min-w-0 h-full overflow-y-auto overflow-x-hidden flex flex-col"
      style={styleVars}
    >
      <VidOxoScopedStyles
        hideTopBarOnSmallDesktop={config.topBar.hideOnSmallDesktop}
      />

      <VidOxoTopThinBar
        config={config.topBar}
        mutedTextColor={config.theme.mutedTextColor}
        textColor={config.theme.textColor}
        onTrigger={handleTrigger}
      />

      <VidOxoMainHeader
        header={config.header}
        topBar={config.topBar}
        navBar={config.navBar}
        theme={config.theme}
        searchQuery={searchQuery}
        activeCategory={activeCategory}
        favoritesOnly={favoritesOnly}
        preferenceFilter={preferenceFilter}
        onSearchChange={setSearchQuery}
        onSelectCategory={handleSelectCategory}
        onToggleFavorites={() => setFavoritesOnly((prev) => !prev)}
        onChangePreference={setPreferenceFilter}
        onResetHome={handleResetFilters}
        onTrigger={handleTrigger}
      />

      <VidOxoCategoryNavBar
        config={config.navBar}
        theme={config.theme}
        activeCategory={activeCategory}
        onSelectCategory={handleSelectCategory}
      />

      {errorBanner && (
        <div
          role="alert"
          className="px-4 py-2.5 bg-red-950/80 border-b border-red-800 text-red-200 text-xs font-medium flex items-center justify-between"
        >
          <span>{errorBanner}</span>
          {onDismissError && (
            <button
              type="button"
              onClick={onDismissError}
              className="underline cursor-pointer bg-transparent border-0 text-red-100"
            >
              Dismiss
            </button>
          )}
        </div>
      )}

      <VidOxoVideoGrid
        videos={filteredVideos}
        config={config.videoGrid}
        theme={config.theme}
        onSelectVideo={handleSelectVideo}
        onResetFilters={handleResetFilters}
      />

      <VidOxoEntryPopup
        isOpen={isTimedPopupOpen}
        config={config.entryPopup}
        theme={config.theme}
        closeOnBackdropClick={dismissPolicy.closeOnBackdropClick}
        backdropBlur={popupConfig.backdropBlur}
        showCloseIcon={dismissPolicy.showCloseIcon}
        showIgnoreButton={dismissPolicy.showIgnoreButton}
        allowEscapeClose={dismissPolicy.allowEscapeClose}
        onAccept={handleAcceptTimedPopup}
        onIgnore={handleIgnoreTimedPopup}
      />
    </div>
  );
}

export default VidOxo01EntryPage;
