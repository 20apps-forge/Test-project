import { Bell, BellOff, Search, User, X } from 'lucide-react';
import { ACCORDION_TITLES, ChatItem, ThreadItem } from '../../../../data/mockChats';
import { CHATS_PAGE_CONFIG, type ChatsPageConfig } from '../page.config';
import { Accordion, Avatar, IconButton } from '../ui';

export interface ChatInfoPanelProps {
  activeChat: ChatItem | null;
  threadItems?: ThreadItem[];
  openAccordions?: string[];
  isOpen?: boolean;
  isMobileOpen?: boolean;
  config?: ChatsPageConfig['infoPanel'];
  onToggleMute?: (chatId: number) => void;
  onToggleInChatSearch?: () => void;
  onToggleAccordion?: (title: string) => void;
  onOpenWorkspace?: () => void;
  onOpenSupportPopup?: (sourceTrigger?: string) => void;
  onCloseMobile?: () => void;
}

export function ChatInfoPanel({
  activeChat,
  threadItems = [],
  openAccordions = [],
  isOpen = true,
  isMobileOpen = false,
  config = CHATS_PAGE_CONFIG.infoPanel,
  onToggleMute,
  onToggleInChatSearch,
  onToggleAccordion,
  onOpenWorkspace,
  onOpenSupportPopup,
  onCloseMobile,
}: ChatInfoPanelProps) {
  if (!activeChat) return null;

  const isMuted = Boolean(activeChat.isMuted);
  const links = threadItems.filter(
    (item) => item.text && item.text.includes('http')
  );

  const renderAccordionContent = (title: string) => {
    switch (title) {
      case 'Chat info':
        return (
          <div className="text-xs text-gray-600 bg-fb-bg rounded-lg p-3 flex flex-col gap-1">
            <span>Category: {activeChat.chatCategory ?? 'direct'}</span>
            <span>Messages/Calls: {threadItems.length}</span>
            <span>Notifications: {isMuted ? 'Muted' : 'Active'}</span>
          </div>
        );
      case 'Customize chat':
        return (
          <div className="text-xs text-gray-600 bg-fb-bg rounded-lg p-3 flex items-center justify-between">
            <span>{config.themeAccentText}</span>
            {onOpenWorkspace && (
              <button
                type="button"
                onClick={onOpenWorkspace}
                className="text-blue-600 font-semibold hover:underline cursor-pointer"
              >
                Workspace Tasks
              </button>
            )}
          </div>
        );
      case 'Media, files and links':
        return (
          <div className="text-xs text-gray-600 bg-fb-bg rounded-lg p-3 flex flex-col gap-1">
            {links.length === 0 ? (
              <span>{config.emptyMediaText}</span>
            ) : (
              links.map((item) => {
                let safeHref: string | null = null;
                try {
                  const parsed = new URL((item.text ?? '').trim());
                  if (
                    parsed.protocol === 'http:' ||
                    parsed.protocol === 'https:'
                  ) {
                    safeHref = parsed.toString();
                  }
                } catch {
                  safeHref = null;
                }
                return safeHref ? (
                  <a
                    key={item.id}
                    href={safeHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="truncate text-blue-600 hover:underline"
                  >
                    {item.text}
                  </a>
                ) : (
                  <span key={item.id} className="truncate text-blue-600">
                    {item.text}
                  </span>
                );
              })
            )}
          </div>
        );
      case 'Privacy & support':
        return (
          <div className="text-xs text-gray-600 bg-fb-bg rounded-lg p-3 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span>{isMuted ? 'Notifications muted' : 'Notifications on'}</span>
              {onToggleMute && (
                <button
                  type="button"
                  onClick={() => onToggleMute(activeChat.id)}
                  className="text-blue-600 font-semibold hover:underline cursor-pointer"
                >
                  {isMuted ? 'Unmute' : 'Mute'}
                </button>
              )}
            </div>
            {onOpenSupportPopup && (
              <button
                type="button"
                onClick={() => {
                  onCloseMobile?.();
                  onOpenSupportPopup('privacy-support');
                }}
                className="w-full py-1.5 rounded-md bg-white border border-gray-200 text-blue-600 font-semibold hover:bg-gray-50 cursor-pointer transition-colors"
              >
                {config.openSupportLabel}
              </button>
            )}
          </div>
        );
      default:
        return null;
    }
  };

  if (!isOpen && !isMobileOpen) {
    return null;
  }

  return (
    <aside
      aria-label="Chat information"
      className={`${
        isMobileOpen
          ? 'fixed inset-0 z-40 flex w-full bg-white md:static'
          : 'hidden'
      } ${
        isOpen ? 'md:flex' : 'md:hidden'
      } md:w-[204px] lg:w-[244px] xl:w-[310px] 2xl:w-[340px] bg-white md:my-2.5 md:mr-2.5 md:rounded-xl md:border md:border-gray-200/75 flex-col flex-shrink-0 overflow-y-auto`}
    >
      {isMobileOpen && onCloseMobile && (
        <div className="flex items-center justify-between px-3 py-2.5 border-b border-gray-200/75 md:hidden">
          <span className="text-sm font-semibold text-[#050505]">
            Conversation details
          </span>
          <IconButton
            size="md"
            variant="neutral"
            aria-label="Close conversation information"
            onClick={onCloseMobile}
          >
            <X className="w-4 h-4" />
          </IconButton>
        </div>
      )}
      <div className="flex flex-col items-center pt-4 pb-2.5 xl:pt-6 xl:pb-3.5 px-2.5 text-center">
        <Avatar
          src={activeChat.avatar}
          fallbackSrc={activeChat.fallbackAvatar}
          alt={activeChat.name}
          size="xl"
          className="mb-2 xl:mb-2.5"
        />
        <h2 className="text-sm lg:text-[15px] xl:text-[17px] font-semibold text-[#050505] leading-snug break-words w-full">
          {activeChat.name}
        </h2>
      </div>

      <div className="flex justify-center gap-3 lg:gap-4 xl:gap-6 px-2 xl:px-4 py-1.5 xl:py-2 mb-2 xl:mb-3">
        <button
          type="button"
          onClick={() => onToggleAccordion?.('Chat info')}
          className="flex flex-col items-center gap-1 cursor-pointer group"
        >
          <div className="w-8 h-8 xl:w-9 xl:h-9 bg-[#e4e6eb] group-hover:bg-[#d8dadf] rounded-full flex items-center justify-center text-[#050505] transition-colors">
            <User className="w-4 h-4 xl:w-[18px] xl:h-[18px] fill-current" strokeWidth={1.8} />
          </div>
          <span className="text-[11px] xl:text-[12px] font-normal text-[#050505]">
            {config.profileLabel}
          </span>
        </button>
        <button
          type="button"
          aria-pressed={isMuted}
          onClick={() => onToggleMute?.(activeChat.id)}
          className="flex flex-col items-center gap-1 cursor-pointer group"
        >
          <div
            className={`w-8 h-8 xl:w-9 xl:h-9 rounded-full flex items-center justify-center transition-colors ${
              isMuted
                ? 'bg-blue-50 text-[#0084ff]'
                : 'bg-[#e4e6eb] group-hover:bg-[#d8dadf] text-[#050505]'
            }`}
          >
            {isMuted ? (
              <BellOff className="w-4 h-4 xl:w-[18px] xl:h-[18px]" strokeWidth={2} />
            ) : (
              <Bell className="w-4 h-4 xl:w-[18px] xl:h-[18px] fill-current" strokeWidth={1.8} />
            )}
          </div>
          <span className="text-[11px] xl:text-[12px] font-normal text-[#050505]">
            {isMuted ? config.mutedLabel : config.muteLabel}
          </span>
        </button>
        <button
          type="button"
          onClick={onToggleInChatSearch}
          className="flex flex-col items-center gap-1 cursor-pointer group"
        >
          <div className="w-8 h-8 xl:w-9 xl:h-9 bg-[#e4e6eb] group-hover:bg-[#d8dadf] rounded-full flex items-center justify-center text-[#050505] transition-colors">
            <Search className="w-4 h-4 xl:w-[18px] xl:h-[18px]" strokeWidth={2.2} />
          </div>
          <span className="text-[11px] xl:text-[12px] font-normal text-[#050505]">
            {config.searchLabel}
          </span>
        </button>
      </div>

      <div className="flex flex-col px-1.5 xl:px-2 pb-3" id="accordion-container">
        {ACCORDION_TITLES.map((title) => (
          <Accordion
            key={title}
            title={title}
            isOpen={openAccordions.includes(title)}
            onToggle={() => onToggleAccordion?.(title)}
          >
            {renderAccordionContent(title)}
          </Accordion>
        ))}
      </div>
    </aside>
  );
}
