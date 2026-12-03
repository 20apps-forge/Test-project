import { useEffect, useRef } from 'react';
import {
  ArrowLeft,
  MoreHorizontal,
  Phone,
  PhoneMissed,
  Video,
  X,
} from 'lucide-react';
import { ChatItem, ThreadItem } from '../../../../data/mockChats';
import { CHATS_PAGE_CONFIG, type ChatsPageConfig } from '../page.config';
import { Avatar, Card, IconButton, SearchInput } from '../ui';
import { ChatComposer } from './ChatComposer';

export interface ChatAreaProps {
  activeChat: ChatItem | null;
  threadItems: ThreadItem[];
  messageDraft: string;
  mobileShowThread?: boolean;
  isInfoPanelOpen?: boolean;
  isInChatSearchOpen?: boolean;
  inChatSearchQuery?: string;
  errorBanner?: string | null;
  config?: ChatsPageConfig['chatArea'];
  composerConfig?: ChatsPageConfig['composer'];
  onMessageDraftChange: (value: string) => void;
  onSendMessage: (text: string) => void;
  onSendLike: () => void;
  onBackToList?: () => void;
  onToggleInfoPanel?: () => void;
  onToggleInfoSearch?: () => void;
  onInChatSearchChange?: (query: string) => void;
  onDismissError?: () => void;
}

export function ChatArea({
  activeChat,
  threadItems,
  messageDraft,
  mobileShowThread = false,
  isInfoPanelOpen = true,
  isInChatSearchOpen = false,
  inChatSearchQuery = '',
  errorBanner = null,
  config = CHATS_PAGE_CONFIG.chatArea,
  composerConfig,
  onMessageDraftChange,
  onSendMessage,
  onSendLike,
  onBackToList,
  onToggleInfoPanel,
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
          {config.emptySelectionMessage}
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
      } flex-1 flex-col bg-white min-w-0 md:my-2.5 md:mx-2.5 md:rounded-xl md:border md:border-gray-200/75 overflow-hidden`}
    >
      {/* Chat Header */}
      <header className="h-[52px] xl:h-[58px] border-b border-gray-200/75 flex items-center justify-between px-2.5 md:px-3 xl:px-4 z-10 flex-shrink-0 gap-2">
        <div className="flex items-center gap-1 min-w-0">
          {onBackToList && (
            <IconButton
              size="auto"
              variant="ghost"
              aria-label="Back to chats"
              onClick={onBackToList}
              className="md:hidden text-[#0084ff]"
            >
              <ArrowLeft className="w-5 h-5" />
            </IconButton>
          )}
          <button
            type="button"
            onClick={onToggleInfoPanel ?? onToggleInfoSearch}
            className="flex items-center gap-2 xl:gap-2.5 cursor-pointer p-1 rounded-lg hover:bg-[#f2f2f2] transition-colors text-left min-w-0"
          >
            <Avatar
              src={activeChat.avatar}
              fallbackSrc={activeChat.fallbackAvatar}
              alt={activeChat.name}
              size="sm"
            />
            <div className="min-w-0">
              <h2 className="text-[14px] lg:text-[15px] xl:text-[16px] font-semibold text-[#050505] truncate">
                {activeChat.name}
              </h2>
            </div>
          </button>
        </div>
        <div className="flex items-center gap-0.5 lg:gap-1 xl:gap-1.5 text-call-accent flex-shrink-0">
          <IconButton
            size="md"
            variant="ghost"
            aria-label="Start a voice call"
            title="Voice call (Demo — logs a simulated call message)"
            onClick={() => onSendMessage('📞 Started a voice call')}
            className="text-call-accent hover:bg-[#f2f2f2]"
          >
            <Phone className="w-[18px] h-[18px] xl:w-5 xl:h-5 fill-current" strokeWidth={1.5} />
          </IconButton>
          <IconButton
            size="md"
            variant="ghost"
            aria-label="Start a video call"
            title="Video call (Demo — logs a simulated video call message)"
            onClick={() => onSendMessage('📹 Started a video call')}
            className="text-call-accent hover:bg-[#f2f2f2]"
          >
            <Video className="w-[19px] h-[19px] xl:w-[21px] xl:h-[21px] fill-current" strokeWidth={1.5} />
          </IconButton>
          <IconButton
            size="md"
            variant="ghost"
            aria-label="Conversation information"
            aria-pressed={isInfoPanelOpen}
            onClick={onToggleInfoPanel ?? onToggleInfoSearch}
            className="text-call-accent hover:bg-[#f2f2f2]"
          >
            <svg
              viewBox="0 0 24 24"
              fill="currentColor"
              className="w-[19px] h-[19px] xl:w-[21px] xl:h-[21px]"
              aria-hidden="true"
            >
              <path d="M12 2a10 10 0 1 0 10 10A10.011 10.011 0 0 0 12 2Zm0 4.5a1.25 1.25 0 1 1-1.25 1.25A1.25 1.25 0 0 1 12 6.5Zm1.5 11h-3a.75.75 0 0 1 0-1.5h.75v-4.25h-.5a.75.75 0 0 1 0-1.5h1.25a.75.75 0 0 1 .75.75V16h.75a.75.75 0 0 1 0 1.5Z" />
            </svg>
          </IconButton>
        </div>
      </header>

      {isInChatSearchOpen && (
        <div className="px-3 xl:px-4 py-1.5 xl:py-2 border-b border-gray-100 bg-white flex items-center gap-2">
          <SearchInput
            wrapperClassName="flex-1"
            value={inChatSearchQuery}
            onChange={(e) => onInChatSearchChange?.(e.target.value)}
            placeholder={config.inChatSearchPlaceholder}
            aria-label={config.inChatSearchPlaceholder}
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
              {config.dismissErrorLabel}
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
            fallbackSrc={activeChat.fallbackAvatar}
            alt={activeChat.name}
            size="lg"
            className="mx-auto mb-1.5 xl:mb-2"
          />
          <h3 className="text-base xl:text-[17px] font-semibold text-[#050505]">
            {activeChat.name}
          </h3>
        </div>

        {visibleItems.length === 0 ? (
          <p className="text-center text-xs xl:text-sm text-gray-500 py-6">
            {config.emptyInChatSearchMessage}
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
                      fallbackSrc={activeChat.fallbackAvatar}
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
                        onClick={() => {
                          const quoteText = item.text ?? 'Missed audio call';
                          onMessageDraftChange(`Replying to "${quoteText}": `);
                        }}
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
        config={composerConfig}
        onMessageDraftChange={onMessageDraftChange}
        onSendMessage={onSendMessage}
        onSendLike={onSendLike}
      />
    </main>
  );
}
