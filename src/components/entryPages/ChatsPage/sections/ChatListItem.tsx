import { ChatItem } from '../../../../data/mockChats';
import { Avatar } from '../ui';

export interface ChatListItemProps {
  chat: ChatItem;
  isSelected: boolean;
  onSelect: (id: number) => void;
}

export function ChatListItem({ chat, isSelected, onSelect }: ChatListItemProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(chat.id)}
      aria-current={isSelected ? 'true' : undefined}
      className={`w-full text-left flex items-center gap-2 xl:gap-3 p-1.5 xl:p-2 rounded-xl cursor-pointer transition-colors relative ${
        isSelected ? 'bg-fb-active' : 'hover:bg-[#f2f2f2]'
      }`}
    >
      <Avatar
        src={chat.avatar}
        fallbackSrc={chat.fallbackAvatar}
        alt={chat.name}
        size="md"
        isOnline={chat.isUnread}
      />
      <div className="flex-1 min-w-0">
        <h3
          className={`text-[13px] lg:text-[14px] xl:text-[15px] truncate ${
            chat.isUnread
              ? 'font-semibold text-[#050505]'
              : 'font-medium text-[#050505]'
          }`}
        >
          {chat.name}
        </h3>
        <div className="flex items-center text-[11px] lg:text-[12px] xl:text-[13px] text-[#65676b] gap-1">
          <span
            className={`truncate ${
              chat.isMissedCall ? 'text-red-500 font-medium' : ''
            }`}
          >
            {chat.lastMsg}
          </span>
          <span className="flex-shrink-0">· {chat.time}</span>
        </div>
      </div>
      {chat.hasBlueDot && (
        <div className="w-2.5 h-2.5 bg-[#0084ff] rounded-full flex-shrink-0 mr-1 xl:mr-1.5" />
      )}
    </button>
  );
}
