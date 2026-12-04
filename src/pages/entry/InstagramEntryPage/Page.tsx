import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  BellOff,
  Camera,
  Heart,
  Info,
  LifeBuoy,
  Phone,
  SendHorizontal,
  Video,
} from 'lucide-react';
import { GLOBAL_APP_CONFIG, PopupConfig } from '../../../App.Config';
import { ChatFilter, ChatItem, ThreadItem } from '../../../data/mockChats';
import { InstagramEntryPopup } from '../../../components/entryPages/InstagramEntryPage/entryPopup';
import {
  Avatar,
  IconButton,
  SearchInput,
} from '../../../components/entryPages/InstagramEntryPage/ui';
import {
  INSTAGRAM_PAGE_CONFIG,
  type InstagramPageConfig,
} from '../../../components/entryPages/InstagramEntryPage/page.config';

export const INSTAGRAM_ENTRY_PAGE_ID = 'instagram-direct' as const;

export interface InstagramEntryPageProps {
  chats: ChatItem[];
  activeChat: ChatItem | null;
  threadItems: ThreadItem[];
  searchQuery: string;
  activeFilter?: ChatFilter;
  messageDraft: string;
  mobileShowThread: boolean;
  errorBanner?: string | null;
  popupConfig?: PopupConfig;
  disableAutoPopup?: boolean;
  onSelectChat: (id: number) => void;
  onBackToList: () => void;
  onSearchChange: (query: string) => void;
  onResetFilters: () => void;
  onMessageDraftChange: (draft: string) => void;
  onSendMessage: (text: string) => void;
  onSendLike: () => void;
  onToggleMute?: (chatId: number) => void;
  onDismissError?: () => void;
  onOpenWorkspace: () => void;
  onOpenEntryPopup?: (sourceTrigger?: string) => void;
  onAcceptTimedEntryPopup?: () => void;
  pageConfig?: InstagramPageConfig;
}

export function InstagramEntryPage({
  chats,
  activeChat,
  threadItems,
  searchQuery,
  activeFilter = 'All',
  messageDraft,
  mobileShowThread,
  errorBanner = null,
  popupConfig = GLOBAL_APP_CONFIG.popup,
  disableAutoPopup = false,
  onSelectChat,
  onBackToList,
  onSearchChange,
  onResetFilters,
  onMessageDraftChange,
  onSendMessage,
  onSendLike,
  onToggleMute,
  onDismissError,
  onOpenWorkspace,
  onOpenEntryPopup,
  onAcceptTimedEntryPopup,
  pageConfig = INSTAGRAM_PAGE_CONFIG,
}: InstagramEntryPageProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isTimedPopupOpen, setIsTimedPopupOpen] = useState(false);
  const hasHandledTimedPopupRef = useRef(false);
  const hasDraft = messageDraft.trim().length > 0;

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
    onOpenEntryPopup?.('instagram-support');
  }, [onAcceptTimedEntryPopup, onOpenEntryPopup]);

  const handleAttachPhoto = () => {
    const prefix =
      messageDraft.length > 0 && !messageDraft.endsWith(' ')
        ? `${messageDraft} `
        : messageDraft;
    onMessageDraftChange(`${prefix}[📷 Photo]`);
    inputRef.current?.focus();
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!hasDraft) return;
    onSendMessage(messageDraft);
  };

  return (
    <div className="flex flex-1 overflow-hidden bg-white">
      {/* Left: Instagram Direct Thread List */}
      <aside
        aria-label="Instagram Direct inbox"
        className={`${
          mobileShowThread ? 'hidden md:flex' : 'flex'
        } w-full md:w-[360px] border-r border-neutral-200 flex-col flex-shrink-0 bg-white`}
      >
        <div className="px-5 pt-5 pb-3 flex flex-col gap-3 border-b border-neutral-100">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h1 className="text-xl font-bold text-neutral-900 tracking-tight">
                {pageConfig.inbox.title}
              </h1>
              <p className="text-xs text-neutral-500">
                Instagram Entry · {chats.length} conversations
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              {onOpenEntryPopup && (
                <button
                  type="button"
                  onClick={() => onOpenEntryPopup('instagram-support')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-xs font-semibold text-neutral-800 cursor-pointer whitespace-nowrap transition-colors"
                >
                  <LifeBuoy className="w-3.5 h-3.5" />
                  {pageConfig.inbox.supportButtonLabel}
                </button>
              )}
            </div>
          </div>

          <SearchInput
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={pageConfig.inbox.searchPlaceholder}
            aria-label={pageConfig.inbox.searchPlaceholder}
          />
          {activeFilter !== 'All' && (
            <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-neutral-100 text-xs text-neutral-700">
              <span>
                Filtered: <strong className="font-semibold text-neutral-900">{activeFilter}</strong>
              </span>
              <button
                type="button"
                onClick={onResetFilters}
                className="text-blue-600 hover:text-blue-700 font-semibold cursor-pointer"
              >
                Show all
              </button>
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto px-2 py-2">
          {chats.length === 0 ? (
            <div className="flex flex-col items-center justify-center text-center px-4 py-10 gap-3">
              <p className="text-sm text-neutral-500">
                {pageConfig.inbox.emptySearchMessage}
              </p>
              <button
                type="button"
                onClick={onResetFilters}
                className="px-4 py-1.5 rounded-lg bg-neutral-100 text-neutral-800 text-xs font-semibold hover:bg-neutral-200 cursor-pointer transition-colors"
              >
                {pageConfig.inbox.resetSearchLabel}
              </button>
            </div>
          ) : (
            chats.map((chat) => {
              const isSelected = chat.id === activeChat?.id;
              return (
                <button
                  key={chat.id}
                  type="button"
                  onClick={() => onSelectChat(chat.id)}
                  className={`w-full text-left flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer transition-colors ${
                    isSelected ? 'bg-neutral-100' : 'hover:bg-neutral-50'
                  }`}
                >
                  <Avatar
                    src={chat.avatar}
                    fallbackSrc={chat.fallbackAvatar}
                    alt={chat.name}
                    size="md"
                    isOnline={chat.isActive}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-sm truncate ${
                          chat.isUnread
                            ? 'font-semibold text-neutral-900'
                            : 'font-medium text-neutral-800'
                        }`}
                      >
                        {chat.name}
                      </span>
                      <span className="text-xs text-neutral-400 flex-shrink-0 tabular-nums">
                        {chat.time}
                      </span>
                    </div>
                    <p
                      className={`text-xs truncate mt-0.5 ${
                        chat.isMissedCall
                          ? 'text-red-500 font-medium'
                          : chat.isUnread
                          ? 'text-neutral-900 font-medium'
                          : 'text-neutral-500'
                      }`}
                    >
                      {chat.lastMsg}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Center: Instagram Direct Thread */}
      {activeChat ? (
        <main
          className={`${
            mobileShowThread ? 'flex' : 'hidden md:flex'
          } flex-1 flex-col bg-white min-w-0`}
        >
          <header className="h-[64px] border-b border-neutral-200 px-4 flex items-center justify-between gap-3 flex-shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <IconButton
                size="auto"
                variant="ghost"
                aria-label="Back to chats"
                onClick={onBackToList}
                className="md:hidden text-neutral-800"
              >
                <ArrowLeft className="w-5 h-5" />
              </IconButton>
              <Avatar
                src={activeChat.avatar}
                fallbackSrc={activeChat.fallbackAvatar}
                alt={activeChat.name}
                size="sm"
              />
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-neutral-900 truncate">
                  {activeChat.name}
                </h2>
                <p className="text-xs text-neutral-500 truncate">
                  {activeChat.isActive
                    ? pageConfig.thread.activeSubtitle
                    : pageConfig.thread.inactiveSubtitle}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-shrink-0">
              {onOpenEntryPopup && (
                <button
                  type="button"
                  onClick={() => onOpenEntryPopup('instagram-support')}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-200 hover:bg-neutral-50 text-xs font-semibold text-neutral-800 cursor-pointer whitespace-nowrap transition-colors"
                >
                  <LifeBuoy className="w-3.5 h-3.5" />
                  {pageConfig.thread.supportCenterLabel}
                </button>
              )}
              {onToggleMute && (
                <IconButton
                  size="auto"
                  variant="ghost"
                  aria-label={
                    activeChat.isMuted
                      ? 'Unmute notifications'
                      : 'Mute notifications'
                  }
                  aria-pressed={Boolean(activeChat.isMuted)}
                  onClick={() => onToggleMute(activeChat.id)}
                >
                  {activeChat.isMuted ? (
                    <BellOff className="w-5 h-5 text-blue-600" />
                  ) : (
                    <Bell className="w-5 h-5 text-neutral-700" />
                  )}
                </IconButton>
              )}
              <IconButton
                size="auto"
                variant="ghost"
                aria-label="Voice call"
                title="Voice call (Demo — logs a simulated call message)"
                onClick={() => onSendMessage('📞 Started a voice call')}
              >
                <Phone className="w-5 h-5 text-neutral-700" />
              </IconButton>
              <IconButton
                size="auto"
                variant="ghost"
                aria-label="Video call"
                title="Video call (Demo — logs a simulated video call message)"
                onClick={() => onSendMessage('📹 Started a video call')}
              >
                <Video className="w-5 h-5 text-neutral-700" />
              </IconButton>
              <IconButton
                size="auto"
                variant="ghost"
                aria-label="Open Workspace"
                onClick={onOpenWorkspace}
              >
                <Info className="w-5 h-5 text-neutral-700" />
              </IconButton>
            </div>
          </header>

          {errorBanner && (
            <div
              role="alert"
              className="px-4 py-2 bg-red-50 border-b border-red-200 text-red-700 text-xs font-medium flex items-center justify-between"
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

          <div className="flex-1 overflow-y-auto p-4 md:p-6 flex flex-col gap-4">
            <div className="flex flex-col items-center text-center py-4 gap-2">
              <Avatar
                src={activeChat.avatar}
                fallbackSrc={activeChat.fallbackAvatar}
                alt={activeChat.name}
                size="lg"
              />
              <h3 className="text-base font-bold text-neutral-900">
                {activeChat.name}
              </h3>
              <p className="text-xs text-neutral-500">
                {pageConfig.thread.inactiveSubtitle} · {threadItems.length} messages
              </p>
            </div>

            {threadItems.map((item) =>
              item.sender === 'me' ? (
                <div key={item.id} className="flex justify-end">
                  <div className="bg-neutral-900 text-white rounded-2xl px-4 py-2 text-sm max-w-[72%]">
                    {item.text}
                  </div>
                </div>
              ) : (
                <div key={item.id} className="flex items-end gap-2 max-w-[75%]">
                  <Avatar
                    src={activeChat.avatar}
                    fallbackSrc={activeChat.fallbackAvatar}
                    alt={activeChat.name}
                    size="xs"
                  />
                  <div className="bg-neutral-100 text-neutral-900 rounded-2xl px-4 py-2 text-sm">
                    <p>{item.text ?? 'Missed audio call'}</p>
                    <span className="text-[11px] text-neutral-500 block mt-0.5">
                      {item.time}
                    </span>
                  </div>
                </div>
              )
            )}
          </div>

          <form
            onSubmit={handleSubmit}
            className="p-3 md:p-4 border-t border-neutral-100 flex items-center gap-2"
          >
            <div className="flex-1 flex items-center gap-2 border border-neutral-200 rounded-full px-3 py-2">
              <button
                type="button"
                aria-label="Attach photo"
                title="Attach photo (Demo — inserts a text placeholder)"
                onClick={handleAttachPhoto}
                className="text-neutral-500 hover:text-neutral-800 cursor-pointer flex-shrink-0"
              >
                <Camera className="w-5 h-5" />
              </button>
              <input
                ref={inputRef}
                type="text"
                value={messageDraft}
                onChange={(e) => onMessageDraftChange(e.target.value)}
                placeholder={pageConfig.thread.composerPlaceholder}
                aria-label="Instagram Direct message"
                className="flex-1 bg-transparent text-sm focus:outline-none placeholder-neutral-500"
              />
              {hasDraft ? (
                <button
                  type="submit"
                  aria-label="Send message"
                  className="text-sm font-semibold text-blue-600 hover:text-blue-700 cursor-pointer inline-flex items-center gap-1"
                >
                  <SendHorizontal className="w-4 h-4" />
                  {pageConfig.thread.sendLabel}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onSendLike}
                  aria-label="Send heart"
                  className="text-neutral-700 hover:text-red-500 cursor-pointer"
                >
                  <Heart className="w-5 h-5" />
                </button>
              )}
            </div>
          </form>
        </main>
      ) : (
        <main className="hidden md:flex flex-1 items-center justify-center p-6">
          <p className="text-sm text-neutral-500">
            {pageConfig.thread.emptySelectionMessage}
          </p>
        </main>
      )}
      <InstagramEntryPopup
        isOpen={isTimedPopupOpen}
        config={pageConfig.entryPopup}
        onAccept={handleAcceptTimedPopup}
        onIgnore={handleIgnoreTimedPopup}
      />
    </div>
  );
}

export default InstagramEntryPage;
