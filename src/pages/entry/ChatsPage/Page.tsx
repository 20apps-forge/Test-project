import { useCallback, useEffect, useRef, useState } from 'react';
import {
  GLOBAL_APP_CONFIG,
  PopupConfig,
  resolvePopupDismissPolicy,
} from '../../../App.Config';
import { ChatFilter, ChatItem, ThreadItem } from '../../../data/mockChats';
import { ChatsEntryPopup } from '../../../components/entryPages/ChatsPage/entryPopup';
import {
  CHATS_PAGE_CONFIG,
  type ChatsEntryPopupConfig,
  type ChatsPageConfig,
} from '../../../components/entryPages/ChatsPage/page.config';
import {
  ChatArea,
  ChatInfoPanel,
  ChatSidebar,
} from '../../../components/entryPages/ChatsPage/sections';
import { GLOBAL_ASSET_REGISTRY } from '../../../globalAsset';

export const CHATS_ENTRY_PAGE_ID = 'facebook-messenger' as const;
export const CHATS_POPUP_SESSION_KEY =
  'entry_popup_seen:facebook-messenger' as const;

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
          ChatsEntryPopupConfig,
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
    ? Math.max(0, Math.trunc(rawDelayMs))
    : fallbackDelayMs;
  return { enabled, autoShowOnEntry, autoShowDelayMs };
}

export interface ChatsPageProps {
  chats: ChatItem[];
  activeChat: ChatItem | null;
  threadItems: ThreadItem[];
  searchQuery: string;
  activeFilter: ChatFilter;
  mobileShowThread: boolean;
  openAccordions: string[];
  isInChatSearchOpen: boolean;
  inChatSearchQuery: string;
  errorBanner: string | null;
  popupConfig?: PopupConfig;
  disableAutoPopup?: boolean;
  pageConfig?: ChatsPageConfig;
  onSelectChat: (id: number) => void;
  onBackToList: () => void;
  onSearchChange: (query: string) => void;
  onFilterChange: (filter: ChatFilter) => void;
  onResetFilters: () => void;
  onToggleAccordion: (title: string) => void;
  onToggleInChatSearch: () => void;
  onInChatSearchChange: (query: string) => void;
  onDismissError: () => void;
  onOpenEntryPopup?: (sourceTrigger?: string) => void;
  onAcceptTimedEntryPopup?: () => void;
}

export function ChatsPage({
  chats,
  activeChat,
  threadItems,
  searchQuery,
  activeFilter,
  mobileShowThread,
  openAccordions,
  isInChatSearchOpen,
  inChatSearchQuery,
  errorBanner,
  popupConfig = GLOBAL_APP_CONFIG.popup,
  disableAutoPopup = false,
  pageConfig = CHATS_PAGE_CONFIG,
  onSelectChat,
  onBackToList,
  onSearchChange,
  onFilterChange,
  onResetFilters,
  onToggleAccordion,
  onToggleInChatSearch,
  onInChatSearchChange,
  onDismissError,
  onOpenEntryPopup,
  onAcceptTimedEntryPopup,
}: ChatsPageProps) {
  const [isTimedPopupOpen, setIsTimedPopupOpen] = useState(false);
  const [isInfoPanelOpen, setIsInfoPanelOpen] = useState(true);
  const [isMobileInfoOpen, setIsMobileInfoOpen] = useState(false);
  const hasHandledTimedPopupRef = useRef(false);

  useEffect(() => {
    const logoUrl = GLOBAL_ASSET_REGISTRY.entryPages.ChatsPage.photos.logo;
    const existingLink = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    const prevHref = existingLink?.getAttribute('href') ?? null;
    const prevType = existingLink?.getAttribute('type') ?? null;
    const iconLink = existingLink ?? document.createElement('link');
    if (!existingLink) {
      iconLink.rel = 'icon';
      document.head.appendChild(iconLink);
    }
    iconLink.type = 'image/webp';
    iconLink.href = logoUrl;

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

  const {
    enabled: entryPopupEnabled,
    autoShowOnEntry: entryAutoShowOnEntry,
    autoShowDelayMs: entryAutoShowDelayMs,
  } = resolveTimedEntryPopupSettings(pageConfig.entryPopup, popupConfig);

  useEffect(() => {
    if (disableAutoPopup || !entryPopupEnabled || !entryAutoShowOnEntry) {
      setIsTimedPopupOpen(false);
      return;
    }
    if (
      popupConfig.showOncePerSession &&
      readSessionPopupDismissed(CHATS_POPUP_SESSION_KEY)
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
      markSessionPopupDismissed(CHATS_POPUP_SESSION_KEY);
    }
    setIsTimedPopupOpen(false);
  }, [popupConfig.showOncePerSession]);

  const handleAcceptTimedPopup = useCallback(() => {
    hasHandledTimedPopupRef.current = true;
    if (popupConfig.showOncePerSession) {
      markSessionPopupDismissed(CHATS_POPUP_SESSION_KEY);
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

  const handleToggleInfoPanel = useCallback(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setIsMobileInfoOpen((prev) => !prev);
      return;
    }
    setIsInfoPanelOpen((prev) => !prev);
  }, []);

  const dismissPolicy = resolvePopupDismissPolicy(popupConfig);

  return (
    <>
      <ChatSidebar
        chats={chats}
        activeChatId={activeChat?.id ?? null}
        searchQuery={searchQuery}
        activeFilter={activeFilter}
        mobileShowThread={mobileShowThread}
        config={pageConfig.sidebar}
        onSelectChat={onSelectChat}
        onSearchChange={onSearchChange}
        onFilterChange={onFilterChange}
        onResetFilters={onResetFilters}
      />
      <ChatArea
        activeChat={activeChat}
        threadItems={threadItems}
        mobileShowThread={mobileShowThread}
        isInfoPanelOpen={isInfoPanelOpen}
        isInChatSearchOpen={isInChatSearchOpen}
        inChatSearchQuery={inChatSearchQuery}
        errorBanner={errorBanner}
        config={pageConfig.chatArea}
        onBackToList={onBackToList}
        onToggleInfoPanel={handleToggleInfoPanel}
        onToggleInfoSearch={onToggleInChatSearch}
        onInChatSearchChange={onInChatSearchChange}
        onDismissError={onDismissError}
      />
      <ChatInfoPanel
        activeChat={activeChat}
        threadItems={threadItems}
        openAccordions={openAccordions}
        isOpen={isInfoPanelOpen}
        isMobileOpen={isMobileInfoOpen}
        config={pageConfig.infoPanel}
        onToggleInChatSearch={() => {
          setIsMobileInfoOpen(false);
          onToggleInChatSearch();
        }}
        onToggleAccordion={onToggleAccordion}
        onOpenSupportPopup={onOpenEntryPopup}
        onCloseMobile={() => setIsMobileInfoOpen(false)}
      />
      <ChatsEntryPopup
        isOpen={isTimedPopupOpen}
        config={pageConfig.entryPopup}
        closeOnBackdropClick={dismissPolicy.closeOnBackdropClick}
        backdropBlur={popupConfig.backdropBlur}
        showCloseIcon={dismissPolicy.showCloseIcon}
        showIgnoreButton={dismissPolicy.showIgnoreButton}
        allowEscapeClose={dismissPolicy.allowEscapeClose}
        onAccept={handleAcceptTimedPopup}
        onIgnore={handleIgnoreTimedPopup}
      />
    </>
  );
}

export default ChatsPage;
