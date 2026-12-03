import { Edit, MoreHorizontal } from 'lucide-react';
import { ChatFilter, ChatItem } from '../../../../data/mockChats';
import { CHATS_PAGE_CONFIG, type ChatsPageConfig } from '../page.config';
import { IconButton, PillTab, SearchInput } from '../ui';
import { ChatListItem } from './ChatListItem';

const FILTERS: ChatFilter[] = ['All', 'Unread', 'Groups', 'Communities'];

export interface ChatSidebarProps {
  chats: ChatItem[];
  activeChatId: number | null;
  searchQuery: string;
  activeFilter: ChatFilter;
  mobileShowThread?: boolean;
  config?: ChatsPageConfig['sidebar'];
  onSelectChat: (id: number) => void;
  onSearchChange: (query: string) => void;
  onFilterChange: (filter: ChatFilter) => void;
  onResetFilters?: () => void;
  onOpenWorkspace?: () => void;
  onNewMessageClick?: () => void;
}

export function ChatSidebar({
  chats,
  activeChatId,
  searchQuery,
  activeFilter,
  mobileShowThread = false,
  config = CHATS_PAGE_CONFIG.sidebar,
  onSelectChat,
  onSearchChange,
  onFilterChange,
  onResetFilters,
  onOpenWorkspace,
  onNewMessageClick,
}: ChatSidebarProps) {
  return (
    <aside
      aria-label="Chats sidebar"
      className={`${
        mobileShowThread ? 'hidden md:flex' : 'flex'
      } w-full md:w-[232px] lg:w-[276px] xl:w-[340px] 2xl:w-[360px] bg-white border-r border-gray-200/80 flex-col flex-shrink-0`}
    >
      <div className="p-2 pb-1.5 lg:p-3 lg:pb-2 xl:p-4 xl:pb-2 flex flex-col gap-2.5 lg:gap-3 xl:gap-3.5">
        <div className="flex items-center justify-between gap-1 px-0.5">
          <h1 className="text-lg lg:text-xl xl:text-[22px] font-semibold text-[#050505]">
            {config.title}
          </h1>
          <div className="flex gap-1.5 xl:gap-2">
            <IconButton
              size="md"
              variant="neutral"
              aria-label="Chat options"
              onClick={onOpenWorkspace}
            >
              <MoreHorizontal className="w-4 h-4 xl:w-5 xl:h-5" />
            </IconButton>
            <IconButton
              size="md"
              variant="neutral"
              aria-label="New message"
              onClick={onNewMessageClick}
            >
              <Edit className="w-4 h-4 xl:w-5 xl:h-5" />
            </IconButton>
          </div>
        </div>

        <SearchInput
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={config.searchPlaceholder}
          aria-label={config.searchPlaceholder}
        />

        <div className="flex items-center gap-0.5 lg:gap-1 xl:gap-1.5 text-[11px] lg:text-xs xl:text-sm font-semibold overflow-x-auto pb-0.5">
          {FILTERS.map((filter) => (
            <PillTab
              key={filter}
              active={activeFilter === filter}
              onClick={() => onFilterChange(filter)}
            >
              {filter}
            </PillTab>
          ))}
        </div>
      </div>

      <div id="chat-list" className="flex-1 overflow-y-auto px-1.5 xl:px-2 pb-4">
        {chats.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center px-4 py-10 gap-3">
            <p className="text-sm text-gray-500">
              {config.emptyFilterMessage}
            </p>
            {onResetFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="px-4 py-1.5 rounded-full bg-fb-active text-blue-600 text-xs font-semibold hover:bg-blue-100 cursor-pointer transition-colors"
              >
                {config.resetFiltersLabel}
              </button>
            )}
          </div>
        ) : (
          chats.map((chat) => (
            <ChatListItem
              key={chat.id}
              chat={chat}
              isSelected={chat.id === activeChatId}
              onSelect={onSelectChat}
            />
          ))
        )}
      </div>
    </aside>
  );
}
