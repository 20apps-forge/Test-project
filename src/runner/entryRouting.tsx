import { ChatFilter, ChatItem, ThreadItem } from '../data/mockChats';
import { CHATS_ENTRY_PAGE_ID, ChatsPage } from '../entryPages/ChatsPage';
import {
  INSTAGRAM_ENTRY_PAGE_ID,
  InstagramEntryPage,
} from '../entryPages/InstagramEntryPage';

export type EntryPageId =
  | typeof CHATS_ENTRY_PAGE_ID
  | typeof INSTAGRAM_ENTRY_PAGE_ID;

export interface EntryPageMeta {
  id: EntryPageId;
  providerName: string;
  label: string;
  description: string;
}

/**
 * Configure which provider entry page loads by default.
 * Change this ID to switch between Facebook Messenger and Instagram Direct mockups.
 */
export const ACTIVE_ENTRY_PAGE_ID: EntryPageId = CHATS_ENTRY_PAGE_ID;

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

export function resolveEntryPageId(requestedId?: string | null): EntryPageId {
  if (requestedId && requestedId in ENTRY_PAGE_REGISTRY) {
    return requestedId as EntryPageId;
  }
  return ACTIVE_ENTRY_PAGE_ID;
}

export function getEntryPageMeta(entryPageId?: string | null): EntryPageMeta {
  return ENTRY_PAGE_REGISTRY[resolveEntryPageId(entryPageId)];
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
        onSelectChat={props.onSelectChat}
        onBackToList={props.onBackToList}
        onSearchChange={props.onSearchChange}
        onResetFilters={props.onResetFilters}
        onMessageDraftChange={props.onMessageDraftChange}
        onSendMessage={props.onSendMessage}
        onSendLike={props.onSendLike}
        onOpenWorkspace={props.onOpenWorkspace}
        onOpenEntryPopup={props.onOpenEntryPopup}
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
    />
  );
}
