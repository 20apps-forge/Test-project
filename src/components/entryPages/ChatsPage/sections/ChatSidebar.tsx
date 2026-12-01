import { Edit, MoreHorizontal } from 'lucide-react';
import { ChatFilter, ChatItem } from '../../../../data/mockChats';
import { IconButton, PillTab, SearchInput } from '../ui';
import { ChatListItem } from './ChatListItem';

const FILTERS: ChatFilter[] = ['All', 'Unread', 'Groups', 'Communities'];

export interface ChatSidebarProps {
  chats: ChatItem[];
  activeChatId: number | null;
  searchQuery: string;
  activeFilter: ChatFilter;
  mobileShowThread?: boolean;
  onSelectChat: (id: number) => void;
  onSearchChange: (query: string) => void;
  onFilterChange: (filter: ChatFilter) => void;
  onResetFilters?: () => void;
  onOpenWorkspace?: () => void;
}

export function ChatSidebar({
  chats,
  activeChatId,
  searchQuery,
  activeFilter,
  mobileShowThread = false,
  onSelectChat,
  onSearchChange,
  onFilterChange,
  onResetFilters,
  onOpenWorkspace,
}: ChatSidebarProps) {
  return (
    <aside
      aria-label="Chats sidebar"
      className={`${
        mobileShowThread ? 'hidden md:flex' : 'flex'
      } w-full md:w-[360px] bg-white border-r border-gray-200 flex-col flex-shrink-0`}
    >
      <div className="p-4 pb-2 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Chats</h1>
          <div className="flex gap-2">
            <IconButton
              size="md"
              variant="neutral"
              aria-label="Chat options"
              onClick={onOpenWorkspace}
            >
              <MoreHorizontal className="w-5 h-5" />
            </IconButton>
            <IconButton size="md" variant="neutral" aria-label="New message">
              <Edit className="w-5 h-5" />
            </IconButton>
          </div>
        </div>

        <SearchInput
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search Messenger"
          aria-label="Search Messenger"
        />

        <div className="flex gap-2 text-sm font-semibold overflow-x-auto">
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

      <div id="chat-list" className="flex-1 overflow-y-auto px-2 pb-4">
        {chats.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center px-4 py-10 gap-3">
            <p className="text-sm text-gray-500">
              No conversations match your filter.
            </p>
            {onResetFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="px-4 py-1.5 rounded-full bg-fb-active text-blue-600 text-xs font-semibold hover:bg-blue-100 cursor-pointer transition-colors"
              >
                Reset filters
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
