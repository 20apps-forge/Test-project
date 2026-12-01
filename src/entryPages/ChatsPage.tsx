import { ChatFilter, ChatItem, ThreadItem } from '../data/mockChats';
import { ChatArea, ChatInfoPanel, ChatSidebar } from '../components/sections';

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
}: ChatsPageProps) {
  return (
    <>
      <ChatSidebar
        chats={chats}
        activeChatId={activeChat?.id ?? null}
        searchQuery={searchQuery}
        activeFilter={activeFilter}
        mobileShowThread={mobileShowThread}
        onSelectChat={onSelectChat}
        onSearchChange={onSearchChange}
        onFilterChange={onFilterChange}
        onResetFilters={onResetFilters}
        onOpenWorkspace={onOpenWorkspace}
      />
      <ChatArea
        activeChat={activeChat}
        threadItems={threadItems}
        messageDraft={messageDraft}
        mobileShowThread={mobileShowThread}
        isInChatSearchOpen={isInChatSearchOpen}
        inChatSearchQuery={inChatSearchQuery}
        errorBanner={errorBanner}
        onMessageDraftChange={onMessageDraftChange}
        onSendMessage={onSendMessage}
        onSendLike={onSendLike}
        onBackToList={onBackToList}
        onToggleInfoSearch={onToggleInChatSearch}
        onInChatSearchChange={onInChatSearchChange}
        onDismissError={onDismissError}
      />
      <ChatInfoPanel
        activeChat={activeChat}
        threadItems={threadItems}
        openAccordions={openAccordions}
        onToggleMute={onToggleMute}
        onToggleInChatSearch={onToggleInChatSearch}
        onToggleAccordion={onToggleAccordion}
        onOpenWorkspace={onOpenWorkspace}
        onOpenSupportPopup={onOpenEntryPopup}
      />
    </>
  );
}
