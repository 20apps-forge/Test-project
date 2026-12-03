import { useCallback, useEffect, useRef, useState } from 'react';
import { GLOBAL_APP_CONFIG, PopupConfig } from '../../../App.Config';
import { ChatFilter, ChatItem, ThreadItem } from '../../../data/mockChats';
import { ChatsEntryPopup } from '../../../components/entryPages/ChatsPage/entryPopup';
import {
  CHATS_PAGE_CONFIG,
  type ChatsPageConfig,
} from '../../../components/entryPages/ChatsPage/page.config';
import {
  ChatArea,
  ChatInfoPanel,
  ChatSidebar,
} from '../../../components/entryPages/ChatsPage/sections';
import { GLOBAL_ASSET_REGISTRY } from '../../../globalAsset';

export const CHATS_ENTRY_PAGE_ID = 'facebook-messenger' as const;

export interface ChatsPageProps {
  chats: ChatItem[];
  activeChat: ChatItem | null;
  threadItems: ThreadItem[];
  searchQuery: string;
  activeFilter: ChatFilter;
  messageDraft: string;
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
  onMessageDraftChange: (draft: string) => void;
  onSendMessage: (text: string) => void;
  onSendLike: () => void;
  onToggleMute: (chatId: number) => void;
  onToggleAccordion: (title: string) => void;
  onToggleInChatSearch: () => void;
  onInChatSearchChange: (query: string) => void;
  onDismissError: () => void;
  onOpenWorkspace: () => void;
  onOpenEntryPopup?: (sourceTrigger?: string) => void;
  onAcceptTimedEntryPopup?: () => void;
}

export function ChatsPage({
  chats,
  activeChat,
  threadItems,
  searchQuery,
  activeFilter,
  messageDraft,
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
  onMessageDraftChange,
  onSendMessage,
  onSendLike,
  onToggleMute,
  onToggleAccordion,
  onToggleInChatSearch,
  onInChatSearchChange,
  onDismissError,
  onOpenWorkspace,
  onOpenEntryPopup,
  onAcceptTimedEntryPopup,
}: ChatsPageProps) {
  const [isTimedPopupOpen, setIsTimedPopupOpen] = useState(false);
  const [isInfoPanelOpen, setIsInfoPanelOpen] = useState(true);
  const [isMobileInfoOpen, setIsMobileInfoOpen] = useState(false);
  const hasHandledTimedPopupRef = useRef(false);

  useEffect(() => {
    const logoUrl = GLOBAL_ASSET_REGISTRY.entryPages.ChatsPage.photos.logo;
    let iconLink = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!iconLink) {
      iconLink = document.createElement('link');
      iconLink.rel = 'icon';
      document.head.appendChild(iconLink);
    }
    iconLink.type = 'image/webp';
    iconLink.href = logoUrl;
  }, []);

  useEffect(() => {
    if (
      disableAutoPopup ||
      !popupConfig.enabled ||
      !popupConfig.autoShowOnEntry
    ) {
      setIsTimedPopupOpen(false);
      return;
    }
    if (hasHandledTimedPopupRef.current || isTimedPopupOpen) {
      return;
    }

    const delayMs = Math.max(0, popupConfig.autoShowDelayMs);
    const timerId = window.setTimeout(() => {
      if (!hasHandledTimedPopupRef.current) {
        setIsTimedPopupOpen(true);
      }
    }, delayMs);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [
    disableAutoPopup,
    popupConfig.enabled,
    popupConfig.autoShowOnEntry,
    popupConfig.autoShowDelayMs,
    isTimedPopupOpen,
  ]);

  const handleIgnoreTimedPopup = useCallback(() => {
    hasHandledTimedPopupRef.current = true;
    setIsTimedPopupOpen(false);
  }, []);

  const handleAcceptTimedPopup = useCallback(() => {
    hasHandledTimedPopupRef.current = true;
    setIsTimedPopupOpen(false);
    if (onAcceptTimedEntryPopup) {
      onAcceptTimedEntryPopup();
      return;
    }
    onOpenEntryPopup?.('manual');
  }, [onAcceptTimedEntryPopup, onOpenEntryPopup]);

  const handleToggleInfoPanel = useCallback(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setIsMobileInfoOpen((prev) => !prev);
      return;
    }
    setIsInfoPanelOpen((prev) => !prev);
  }, []);

  const handleNewMessageClick = useCallback(() => {
    if (activeChat) {
      onSelectChat(activeChat.id);
    } else if (chats.length > 0) {
      onSelectChat(chats[0].id);
    }
    window.setTimeout(() => {
      document
        .querySelector<HTMLInputElement>('input[aria-label="Message"]')
        ?.focus();
    }, 0);
  }, [activeChat, chats, onSelectChat]);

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
        onOpenWorkspace={onOpenWorkspace}
        onNewMessageClick={handleNewMessageClick}
      />
      <ChatArea
        activeChat={activeChat}
        threadItems={threadItems}
        messageDraft={messageDraft}
        mobileShowThread={mobileShowThread}
        isInfoPanelOpen={isInfoPanelOpen}
        isInChatSearchOpen={isInChatSearchOpen}
        inChatSearchQuery={inChatSearchQuery}
        errorBanner={errorBanner}
        config={pageConfig.chatArea}
        composerConfig={pageConfig.composer}
        onMessageDraftChange={onMessageDraftChange}
        onSendMessage={onSendMessage}
        onSendLike={onSendLike}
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
        onToggleMute={onToggleMute}
        onToggleInChatSearch={() => {
          setIsMobileInfoOpen(false);
          onToggleInChatSearch();
        }}
        onToggleAccordion={onToggleAccordion}
        onOpenWorkspace={onOpenWorkspace}
        onOpenSupportPopup={onOpenEntryPopup}
        onCloseMobile={() => setIsMobileInfoOpen(false)}
      />
      <ChatsEntryPopup
        isOpen={isTimedPopupOpen}
        config={pageConfig.entryPopup}
        onAccept={handleAcceptTimedPopup}
        onIgnore={handleIgnoreTimedPopup}
      />
    </>
  );
}

export default ChatsPage;
