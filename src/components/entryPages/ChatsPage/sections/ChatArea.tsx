import { useEffect, useRef } from 'react';
import {
  ArrowLeft,
  Info,
  MoreHorizontal,
  Phone,
  PhoneMissed,
  Video,
  X,
} from 'lucide-react';
import { ChatItem, ThreadItem } from '../../../../data/mockChats';
import { Avatar, Card, IconButton, SearchInput } from '../ui';
import { ChatComposer } from './ChatComposer';

export interface ChatAreaProps {
  activeChat: ChatItem | null;
  threadItems: ThreadItem[];
  messageDraft: string;
  mobileShowThread?: boolean;
  isInChatSearchOpen?: boolean;
  inChatSearchQuery?: string;
  errorBanner?: string | null;
  onMessageDraftChange: (value: string) => void;
  onSendMessage: (text: string) => void;
  onSendLike: () => void;
  onBackToList?: () => void;
  onToggleInfoSearch?: () => void;
  onInChatSearchChange?: (query: string) => void;
  onDismissError?: () => void;
}

export function ChatArea({
  activeChat,
  threadItems,
  messageDraft,
  mobileShowThread = false,
  isInChatSearchOpen = false,
  inChatSearchQuery = '',
  errorBanner = null,
  onMessageDraftChange,
  onSendMessage,
  onSendLike,
  onBackToList,
  onToggleInfoSearch,
  onInChatSearchChange,
  onDismissError,
}: ChatAreaProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const prevCountRef = useRef<{ chatId: number | null; count: number }>({
    chatId: activeChat?.id ?? null,
    count: threadItems.length,
  });

  useEffect(() => {
    const currentId = activeChat?.id ?? null;
    const prev = prevCountRef.current;
    if (
      currentId === prev.chatId &&
      threadItems.length > prev.count &&
      scrollContainerRef.current
    ) {
      scrollContainerRef.current.scrollTop =
        scrollContainerRef.current.scrollHeight;
    }
    prevCountRef.current = { chatId: currentId, count: threadItems.length };
  }, [activeChat?.id, threadItems.length]);

  if (!activeChat) {
    return (
      <main
        className={`${
          mobileShowThread ? 'flex' : 'hidden md:flex'
        } flex-1 items-center justify-center bg-white min-w-0 p-6`}
      >
        <p className="text-sm text-gray-500">
          Select a conversation to view messages.
        </p>
      </main>
    );
  }

  const normalizedInChat = inChatSearchQuery.trim().toLowerCase();
  const visibleItems = normalizedInChat
    ? threadItems.filter((item) => {
        const text = item.text ?? 'Missed audio call';
        return (
          text.toLowerCase().includes(normalizedInChat) ||
          item.date.toLowerCase().includes(normalizedInChat)
        );
      })
    : threadItems;

  return (
    <main
      className={`${
        mobileShowThread ? 'flex' : 'hidden md:flex'
      } flex-1 flex-col bg-white min-w-0`}
    >
      {/* Chat Header */}
      <header className="h-[52px] xl:h-[60px] border-b border-gray-200 flex items-center justify-between px-2.5 md:px-3 xl:px-4 shadow-sm z-10 flex-shrink-0 gap-2">
        <div className="flex items-center gap-1 min-w-0">
          {onBackToList && (
            <IconButton
              size="auto"
              variant="ghost"
              aria-label="Back to chats"
              onClick={onBackToList}
              className="md:hidden text-blue-600"
            >
              <ArrowLeft className="w-5 h-5" />
            </IconButton>
          )}
          <button
            type="button"
            className="flex items-center gap-2 xl:gap-3 cursor-pointer p-1 rounded-md hover:bg-gray-100 transition-colors text-left min-w-0"
          >
            <Avatar src={activeChat.avatar} alt={activeChat.name} size="sm" />
            <div className="min-w-0">
              <h2 className="text-[14px] lg:text-[15px] xl:text-[17px] font-semibold text-gray-900 truncate">
                {activeChat.name}
              </h2>
            </div>
          </button>
        </div>
        <div className="flex items-center gap-1 lg:gap-2 xl:gap-4 text-call-accent flex-shrink-0">
          <IconButton size="auto" variant="ghost" aria-label="Start a voice call">
            <Phone className="w-4 h-4 xl:w-5 xl:h-5" />
          </IconButton>
          <IconButton size="auto" variant="ghost" aria-label="Start a video call">
            <Video className="w-5 h-5 xl:w-6 xl:h-6" />
          </IconButton>
          <IconButton
            size="auto"
            variant="ghost"
            aria-label="Conversation information"
            onClick={onToggleInfoSearch}
          >
            <Info className="w-[18px] h-[18px] xl:w-[22px] xl:h-[22px]" />
          </IconButton>
        </div>
      </header>

      {isInChatSearchOpen && (
        <div className="px-3 xl:px-4 py-1.5 xl:py-2 border-b border-gray-100 bg-white flex items-center gap-2">
          <SearchInput
            wrapperClassName="flex-1"
            value={inChatSearchQuery}
            onChange={(e) => onInChatSearchChange?.(e.target.value)}
            placeholder="Search in conversation"
            aria-label="Search in conversation"
          />
          <IconButton
            size="md"
            variant="neutral"
            aria-label="Close conversation search"
            onClick={onToggleInfoSearch}
          >
            <X className="w-4 h-4" />
          </IconButton>
        </div>
      )}

      {errorBanner && (
        <div
          role="alert"
          className="px-3 xl:px-4 py-1.5 xl:py-2 bg-red-50 border-b border-red-200 text-red-700 text-xs font-medium flex items-center justify-between"
        >
          <span>{errorBanner}</span>
          {onDismissError && (
            <button
              type="button"
              onClick={onDismissError}
              className="underline cursor-pointer"
            >
              Dismiss
            </button>
          )}
        </div>
      )}

      {/* Chat Messages Area */}
      <div
        id="chat-messages"
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto p-3 xl:p-4 flex flex-col gap-4 xl:gap-6"
      >
        <div className="text-center mt-2 mb-1 xl:mt-4 xl:mb-2">
          <Avatar
            src={activeChat.avatar}
            alt={activeChat.name}
            size="lg"
            className="mx-auto mb-1.5 xl:mb-2"
          />
          <h3 className="text-base xl:text-lg font-bold">{activeChat.name}</h3>
        </div>

        {visibleItems.length === 0 ? (
          <p className="text-center text-xs xl:text-sm text-gray-500 py-6">
            No matching messages in this conversation.
          </p>
        ) : (
          visibleItems.map((item) => {
            const isOutgoing = item.kind === 'text' && item.sender === 'me';

            return (
              <div key={item.id} className="flex flex-col">
                <div className="text-center text-[11px] xl:text-xs font-semibold text-gray-500 mb-3 mt-2 xl:mb-6 xl:mt-4">
                  {item.date}
                </div>
                {isOutgoing ? (
                  <div className="flex items-end justify-end gap-2">
                    <div className="bg-blue-600 text-white rounded-2xl rounded-br-sm py-1.5 px-3 xl:py-2 xl:px-4 max-w-[260px] lg:max-w-xs xl:max-w-sm">
                      <p className="text-[13px] xl:text-[15px]">{item.text}</p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-end gap-1.5 xl:gap-2 group">
                    <Avatar
                      src={activeChat.avatar}
                      alt={activeChat.name}
                      size="xs"
                      className="mb-1"
                    />
                    {item.kind === 'call' ? (
                      <Card variant="bubble">
                        <div className="w-8 h-8 xl:w-10 xl:h-10 bg-red-50 rounded-full flex items-center justify-center flex-shrink-0">
                          <div className="w-6 h-6 xl:w-8 xl:h-8 bg-red-500 rounded-full flex items-center justify-center text-white">
                            <PhoneMissed className="w-3.5 h-3.5 xl:w-4 xl:h-4" strokeWidth={2.5} />
                          </div>
                        </div>
                        <div className="min-w-0">
                          <p className="text-[13px] xl:text-[15px] font-medium text-gray-900">
                            Missed audio call
                          </p>
                          <p className="text-[11px] xl:text-[13px] text-gray-500">
                            {item.time}
                          </p>
                        </div>
                      </Card>
                    ) : (
                      <Card variant="bubble">
                        <div className="min-w-0">
                          <p className="text-[13px] xl:text-[15px] text-gray-900 break-all">
                            {item.text}
                          </p>
                          <p className="text-[11px] xl:text-[12px] text-gray-500 mt-0.5">
                            {item.time}
                          </p>
                        </div>
                      </Card>
                    )}
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity flex gap-2 ml-1 xl:ml-2 self-center text-gray-400">
                      <button
                        type="button"
                        aria-label={`More options for item at ${item.time}`}
                        className="cursor-pointer hover:text-gray-600"
                      >
                        <MoreHorizontal className="w-4 h-4 xl:w-[18px] xl:h-[18px]" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      <ChatComposer
        messageDraft={messageDraft}
        onMessageDraftChange={onMessageDraftChange}
        onSendMessage={onSendMessage}
        onSendLike={onSendLike}
      />
    </main>
  );
}
