export type ChatCategory = 'direct' | 'group' | 'community';

export interface ChatItem {
  id: number;
  name: string;
  avatar: string;
  lastMsg: string;
  time: string;
  isUnread: boolean;
  chatCategory?: ChatCategory;
  isActive?: boolean;
  isMissedCall?: boolean;
  hasBlueDot?: boolean;
  isMuted?: boolean;
  fallbackAvatar?: string;
}

export interface CallHistoryItem {
  id: number;
  date: string;
  time: string;
}

export interface ThreadItem {
  id: number;
  kind: 'call' | 'text';
  date: string;
  time: string;
  text?: string;
  sender?: 'me' | 'them';
}

export const ACTIVE_CONTACT_AVATAR = 'https://i.pravatar.cc/150?u=ahmed';
export const CURRENT_USER_AVATAR = 'https://i.pravatar.cc/150?u=current';

export const CHAT_LIST: ChatItem[] = [
  {
    id: 1,
    name: 'Hesham Qarawi',
    avatar: 'https://i.pravatar.cc/150?u=hesham',
    lastMsg: 'https://serji.com/aR/?n=Soma-So...',
    time: '17w',
    isUnread: false,
    chatCategory: 'direct',
  },
  {
    id: 2,
    name: 'Omaran Koji',
    avatar: 'https://i.pravatar.cc/150?u=omaran',
    lastMsg: 'You missed a call from Omaran.',
    time: '19w',
    isUnread: false,
    chatCategory: 'direct',
  },
  {
    id: 3,
    name: 'Wafaa Qarawi',
    avatar: 'https://i.pravatar.cc/150?u=wafaa',
    lastMsg: 'You missed a call from Wafaa.',
    time: '1y',
    isUnread: false,
    chatCategory: 'direct',
  },
  {
    id: 4,
    name: 'Ahmed Mahmoud HAmmad',
    avatar: ACTIVE_CONTACT_AVATAR,
    lastMsg: 'You missed a call from Ahmed.',
    time: '1y',
    isUnread: false,
    chatCategory: 'direct',
    isActive: true,
  },
  {
    id: 5,
    name: 'عيلة 7 نجوم 🥰🥰😂',
    avatar: 'https://i.pravatar.cc/150?u=family',
    lastMsg: 'Message unavailable',
    time: '2y',
    isUnread: true,
    chatCategory: 'group',
    hasBlueDot: true,
  },
  {
    id: 6,
    name: 'Hani Karawi',
    avatar: 'https://i.pravatar.cc/150?u=hani',
    lastMsg: 'Missed call',
    time: '3y',
    isUnread: true,
    chatCategory: 'direct',
    isMissedCall: true,
    hasBlueDot: true,
  },
  {
    id: 7,
    name: 'Refaat Alfar',
    avatar: 'https://i.pravatar.cc/150?u=refaat',
    lastMsg: 'Missed call',
    time: '3y',
    isUnread: true,
    chatCategory: 'direct',
    isMissedCall: true,
    hasBlueDot: true,
  },
  {
    id: 8,
    name: 'اشرف الفقي',
    avatar: 'https://i.pravatar.cc/150?u=ashraf',
    lastMsg: 'https://m.facebook.com/groups...',
    time: '3y',
    isUnread: true,
    chatCategory: 'community',
    hasBlueDot: true,
  },
  {
    id: 9,
    name: 'سمير عسال',
    avatar: 'https://i.pravatar.cc/150?u=samir',
    lastMsg: 'Missed call',
    time: '4y',
    isUnread: true,
    chatCategory: 'direct',
    isMissedCall: true,
    hasBlueDot: true,
  },
];

export const CALL_HISTORY: CallHistoryItem[] = [
  { id: 1, date: '5/3/21, 10:06 AM', time: '10:06 AM' },
  { id: 2, date: '5/3/21, 2:39 PM', time: '2:39 PM' },
  { id: 3, date: '3/25/24, 2:51 PM', time: '2:51 PM' },
  { id: 4, date: '4/6/24, 1:39 AM', time: '1:39 AM' },
  { id: 5, date: '2/15/25, 1:56 AM', time: '1:56 AM' },
  { id: 6, date: '2/15/25, 3:57 AM', time: '3:57 AM' },
];

export const THREAD_ITEMS_BY_CHAT_ID: Record<number, ThreadItem[]> = {
  1: [
    {
      id: 1,
      kind: 'text',
      date: '17 weeks ago',
      time: '4:15 PM',
      text: 'https://serji.com/aR/?n=Soma-So...',
      sender: 'them',
    },
  ],
  2: [
    {
      id: 1,
      kind: 'call',
      date: '19 weeks ago',
      time: '8:20 PM',
    },
  ],
  3: [
    {
      id: 1,
      kind: 'call',
      date: '1 year ago',
      time: '6:10 PM',
    },
  ],
  4: CALL_HISTORY.map((call) => ({
    id: call.id,
    kind: 'call',
    date: call.date,
    time: call.time,
  })),
  5: [
    {
      id: 1,
      kind: 'text',
      date: '2 years ago',
      time: '9:30 PM',
      text: 'Message unavailable',
      sender: 'them',
    },
  ],
  6: [
    {
      id: 1,
      kind: 'call',
      date: '3 years ago',
      time: '11:45 AM',
    },
  ],
  7: [
    {
      id: 1,
      kind: 'call',
      date: '3 years ago',
      time: '7:05 PM',
    },
  ],
  8: [
    {
      id: 1,
      kind: 'text',
      date: '3 years ago',
      time: '3:18 PM',
      text: 'https://m.facebook.com/groups...',
      sender: 'them',
    },
  ],
  9: [
    {
      id: 1,
      kind: 'call',
      date: '4 years ago',
      time: '12:02 PM',
    },
  ],
};

export const ACCORDION_TITLES = [
  'Chat info',
  'Customize chat',
  'Media, files and links',
  'Privacy & support',
] as const;

export type ChatFilter = 'All' | 'Unread' | 'Groups' | 'Communities';

export function filterChats(
  chats: ChatItem[],
  query: string,
  filter: ChatFilter
): ChatItem[] {
  const normalizedQuery = query.trim().toLowerCase();
  return chats.filter((chat) => {
    if (filter === 'Unread' && !chat.isUnread) return false;
    if (filter === 'Groups' && chat.chatCategory !== 'group') return false;
    if (filter === 'Communities' && chat.chatCategory !== 'community') {
      return false;
    }
    if (normalizedQuery && !chat.name.toLowerCase().includes(normalizedQuery)) {
      return false;
    }
    return true;
  });
}

export function getActiveChat(
  chats: ChatItem[],
  activeChatId: number
): ChatItem | null {
  if (chats.length === 0) return null;
  return (
    chats.find((chat) => chat.id === activeChatId) ??
    chats.find((chat) => chat.isActive) ??
    chats[0] ??
    null
  );
}

export function getThreadItems(
  chatId: number | null | undefined,
  threadsByChatId: Record<number, ThreadItem[]> = THREAD_ITEMS_BY_CHAT_ID
): ThreadItem[] {
  if (!chatId) return [];
  return threadsByChatId[chatId] ?? [];
}
