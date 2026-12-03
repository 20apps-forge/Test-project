import {
  AppPagesConfig,
  ENTRY_PAGE_IDS,
  GLOBAL_APP_CONFIG,
  PopupConfig,
  ProviderEntryPageId,
} from '../App.Config';
import { ChatFilter, ChatItem, ThreadItem } from '../data/mockChats';
import { CHATS_ENTRY_PAGE_ID, ChatsPage } from '../entryPages/ChatsPage';
import {
  INSTAGRAM_ENTRY_PAGE_ID,
  InstagramEntryPage,
} from '../entryPages/InstagramEntryPage';

export type EntryPageId = ProviderEntryPageId;

export const ALL_ENTRY_PAGE_IDS = ENTRY_PAGE_IDS;

export interface EntryPageMeta {
  id: EntryPageId;
  providerName: string;
  label: string;
  description: string;
}

/**
 * Default provider entry page ID sourced from `src/App.Config.ts`.
 */
export const ACTIVE_ENTRY_PAGE_ID: EntryPageId =
  GLOBAL_APP_CONFIG.routing.activeEntryPageId;

export const ENTRY_PAGE_REGISTRY: Record<EntryPageId, EntryPageMeta> = {
  [CHATS_ENTRY_PAGE_ID]: {
    id: CHATS_ENTRY_PAGE_ID,
    providerName: 'Facebook Messenger',
    label: 'Messenger Web UI',
    description: '3-column Messenger conversations, call history, and chat info panel.',
  },
  [INSTAGRAM_ENTRY_PAGE_ID]: {
    id: INSTAGRAM_ENTRY_PAGE_ID,
    providerName: 'Instagram Direct',
    label: 'Instagram Direct Mockup',
    description: 'Instagram Direct inbox and thread view connected to shared conversations.',
  },
};

export const ENTRY_PAGE_LIST: EntryPageMeta[] =
  Object.values(ENTRY_PAGE_REGISTRY);

export function resolveEntryPageId(
  requestedId?: string | null,
  fallbackId: EntryPageId = ACTIVE_ENTRY_PAGE_ID
): EntryPageId {
  if (
    requestedId &&
    Object.prototype.hasOwnProperty.call(ENTRY_PAGE_REGISTRY, requestedId)
  ) {
    return requestedId as EntryPageId;
  }
  return Object.prototype.hasOwnProperty.call(ENTRY_PAGE_REGISTRY, fallbackId)
    ? fallbackId
    : ACTIVE_ENTRY_PAGE_ID;
}

export function getEntryPageMeta(
  entryPageId?: string | null,
  fallbackId: EntryPageId = ACTIVE_ENTRY_PAGE_ID
): EntryPageMeta {
  return ENTRY_PAGE_REGISTRY[resolveEntryPageId(entryPageId, fallbackId)];
}

export interface EntryPageRendererProps {
  activeEntryPageId: EntryPageId;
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
  pagesConfig?: Pick<
    AppPagesConfig,
    typeof CHATS_ENTRY_PAGE_ID | typeof INSTAGRAM_ENTRY_PAGE_ID
  >;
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
  onOpenEntryPopup: (sourceTrigger?: string) => void;
  onAcceptTimedEntryPopup?: () => void;
}

export function EntryPageRenderer(props: EntryPageRendererProps) {
  const resolvedId = resolveEntryPageId(props.activeEntryPageId);

  if (resolvedId === INSTAGRAM_ENTRY_PAGE_ID) {
    return (
      <InstagramEntryPage
        chats={props.chats}
        activeChat={props.activeChat}
        threadItems={props.threadItems}
        searchQuery={props.searchQuery}
        messageDraft={props.messageDraft}
        mobileShowThread={props.mobileShowThread}
        errorBanner={props.errorBanner}
        popupConfig={props.popupConfig}
        pageConfig={props.pagesConfig?.[INSTAGRAM_ENTRY_PAGE_ID]}
        onSelectChat={props.onSelectChat}
        onBackToList={props.onBackToList}
        onSearchChange={props.onSearchChange}
        onResetFilters={props.onResetFilters}
        onMessageDraftChange={props.onMessageDraftChange}
        onSendMessage={props.onSendMessage}
        onSendLike={props.onSendLike}
        onToggleMute={props.onToggleMute}
        onDismissError={props.onDismissError}
        onOpenWorkspace={props.onOpenWorkspace}
        onOpenEntryPopup={props.onOpenEntryPopup}
        onAcceptTimedEntryPopup={props.onAcceptTimedEntryPopup}
      />
    );
  }

  return (
    <ChatsPage
      chats={props.chats}
      activeChat={props.activeChat}
      threadItems={props.threadItems}
      searchQuery={props.searchQuery}
      activeFilter={props.activeFilter}
      messageDraft={props.messageDraft}
      mobileShowThread={props.mobileShowThread}
      openAccordions={props.openAccordions}
      isInChatSearchOpen={props.isInChatSearchOpen}
      inChatSearchQuery={props.inChatSearchQuery}
      errorBanner={props.errorBanner}
      popupConfig={props.popupConfig}
      disableAutoPopup={props.disableAutoPopup}
      pageConfig={props.pagesConfig?.[CHATS_ENTRY_PAGE_ID]}
      onSelectChat={props.onSelectChat}
      onBackToList={props.onBackToList}
      onSearchChange={props.onSearchChange}
      onFilterChange={props.onFilterChange}
      onResetFilters={props.onResetFilters}
      onMessageDraftChange={props.onMessageDraftChange}
      onSendMessage={props.onSendMessage}
      onSendLike={props.onSendLike}
      onToggleMute={props.onToggleMute}
      onToggleAccordion={props.onToggleAccordion}
      onToggleInChatSearch={props.onToggleInChatSearch}
      onInChatSearchChange={props.onInChatSearchChange}
      onDismissError={props.onDismissError}
      onOpenWorkspace={props.onOpenWorkspace}
      onOpenEntryPopup={props.onOpenEntryPopup}
      onAcceptTimedEntryPopup={props.onAcceptTimedEntryPopup}
    />
  );
}
