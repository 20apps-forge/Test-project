import { Bell, BellOff, Search, User } from 'lucide-react';
import { ACCORDION_TITLES, ChatItem, ThreadItem } from '../../../../data/mockChats';
import { Accordion, Avatar } from '../ui';

export interface ChatInfoPanelProps {
  activeChat: ChatItem | null;
  threadItems?: ThreadItem[];
  openAccordions?: string[];
  onToggleMute?: (chatId: number) => void;
  onToggleInChatSearch?: () => void;
  onToggleAccordion?: (title: string) => void;
  onOpenWorkspace?: () => void;
  onOpenSupportPopup?: (sourceTrigger?: string) => void;
}

export function ChatInfoPanel({
  activeChat,
  threadItems = [],
  openAccordions = [],
  onToggleMute,
  onToggleInChatSearch,
  onToggleAccordion,
  onOpenWorkspace,
  onOpenSupportPopup,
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
            <span>Theme accent: Classic Blue</span>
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
              <span>No shared media or links yet.</span>
            ) : (
              links.map((item) => (
                <span key={item.id} className="truncate text-blue-600">
                  {item.text}
                </span>
              ))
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
                onClick={() => onOpenSupportPopup('privacy-support')}
                className="w-full py-1.5 rounded-md bg-white border border-gray-200 text-blue-600 font-semibold hover:bg-gray-50 cursor-pointer transition-colors"
              >
                Open Support Center
              </button>
            )}
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <aside
      aria-label="Chat information"
      className="w-[340px] bg-white border-l border-gray-200 flex-col flex-shrink-0 overflow-y-auto hidden lg:flex"
    >
      <div className="flex flex-col items-center pt-6 pb-4">
        <Avatar
          src={activeChat.avatar}
          alt={activeChat.name}
          size="xl"
          className="mb-3"
          imgClassName="shadow-sm"
        />
        <h2 className="text-lg font-bold text-gray-900">{activeChat.name}</h2>
      </div>

      <div className="flex justify-center gap-6 px-4 py-2 mb-4">
        <button
          type="button"
          onClick={() => onToggleAccordion?.('Chat info')}
          className="flex flex-col items-center gap-1 cursor-pointer group"
        >
          <div className="w-9 h-9 bg-gray-100 group-hover:bg-gray-200 rounded-full flex items-center justify-center text-gray-800 transition-colors">
            <User className="w-5 h-5" />
          </div>
          <span className="text-xs font-medium text-gray-600">Profile</span>
        </button>
        <button
          type="button"
          aria-pressed={isMuted}
          onClick={() => onToggleMute?.(activeChat.id)}
          className="flex flex-col items-center gap-1 cursor-pointer group"
        >
          <div
            className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
              isMuted
                ? 'bg-blue-50 text-blue-600'
                : 'bg-gray-100 group-hover:bg-gray-200 text-gray-800'
            }`}
          >
            {isMuted ? (
              <Bell className="w-5 h-5" />
            ) : (
              <BellOff className="w-5 h-5" />
            )}
          </div>
          <span className="text-xs font-medium text-gray-600">
            {isMuted ? 'Muted' : 'Mute'}
          </span>
        </button>
        <button
          type="button"
          onClick={onToggleInChatSearch}
          className="flex flex-col items-center gap-1 cursor-pointer group"
        >
          <div className="w-9 h-9 bg-gray-100 group-hover:bg-gray-200 rounded-full flex items-center justify-center text-gray-800 transition-colors">
            <Search className="w-5 h-5" />
          </div>
          <span className="text-xs font-medium text-gray-600">Search</span>
        </button>
      </div>

      <div className="flex flex-col px-2" id="accordion-container">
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
